// ELM327 command layer: sends one AT or OBD command at a time, waits for the ">" prompt, and turns the
// reply into whole OBD messages (multi-frame CAN replies joined). No browser APIs here.

import { TransportError, type ObdTransport } from "./transport";

export const ELM_ERRORS = [
  "UNABLE TO CONNECT",
  "CAN ERROR",
  "BUS ERROR",
  "BUS BUSY",
  "BUS INIT: ...ERROR",
  "FB ERROR",
  "DATA ERROR",
  "<RX ERROR",
  "<DATA ERROR",
  "BUFFER FULL",
  "LV RESET",
  "ACT ALERT",
  "STOPPED",
  "ERROR",
] as const;

export type ElmErrorReason = "timeout" | "no_car" | "adapter" | "lost";

export class ElmError extends Error {
  constructor(
    readonly reason: ElmErrorReason,
    message?: string,
  ) {
    super(message ?? reason);
    this.name = "ElmError";
  }
}

export type ElmInfo = {
  /** "ELM327 v1.5" or whatever the adapter answers to ATI. Clones often claim a version they don't have. */
  version: string;
  /** ATDPN: "6" or "A6" (auto, found 6). */
  protocol: string;
  /** CAN protocols (6 to C) put a DTC count byte after the Mode 03 header and use ISO-TP framing. */
  isCan: boolean;
};

const TIMEOUT = { at: 2_000, reset: 6_000, obd: 6_000, firstObd: 15_000 } as const;

/**
 * One adapter session. Commands queue behind each other; the adapter can only do one at a time.
 * Call init() first, then query().
 */
export class Elm327 {
  private buffer = "";
  private pending: { resolve: (text: string) => void; reject: (e: Error) => void; timer: ReturnType<typeof setTimeout> } | null = null;
  private chain: Promise<unknown> = Promise.resolve();
  private closed = false;
  private lostListeners: (() => void)[] = [];
  info: ElmInfo | null = null;

  constructor(private readonly transport: ObdTransport) {
    transport.onData((chunk) => this.receive(chunk));
    transport.onClose(() => {
      const wasOpen = !this.closed;
      this.closed = true;
      this.fail(new ElmError("lost"));
      if (wasOpen) for (const l of this.lostListeners) l();
    });
  }

  /** Called when the link drops by itself, not when close() is called. */
  onLost(listener: () => void) {
    this.lostListeners.push(listener);
  }

  get transportKind() {
    return this.transport.kind;
  }

  get adapterName() {
    return this.transport.name;
  }

  get isClosed() {
    return this.closed;
  }

  private receive(chunk: string) {
    this.buffer += chunk;
    const end = this.buffer.indexOf(">");
    if (end === -1 || !this.pending) return;
    const text = this.buffer.slice(0, end);
    this.buffer = this.buffer.slice(end + 1);
    const { resolve, timer } = this.pending;
    clearTimeout(timer);
    this.pending = null;
    resolve(text);
  }

  private fail(error: Error) {
    if (!this.pending) return;
    clearTimeout(this.pending.timer);
    const { reject } = this.pending;
    this.pending = null;
    reject(error);
  }

  /** Sends one command and returns the reply's lines, without the echo, prompt or "SEARCHING...". */
  send(command: string, timeoutMs: number = command.startsWith("AT") ? TIMEOUT.at : TIMEOUT.obd): Promise<string[]> {
    const run = async () => {
      if (this.closed) throw new ElmError("lost");
      this.buffer = "";
      const reply = new Promise<string>((resolve, reject) => {
        const timer = setTimeout(() => {
          this.pending = null;
          reject(new ElmError("timeout", `No reply to ${command}`));
        }, timeoutMs);
        this.pending = { resolve, reject, timer };
      });
      try {
        await this.transport.write(`${command}\r`);
      } catch (e) {
        this.fail(e instanceof TransportError ? new ElmError("lost") : new ElmError("adapter", String(e)));
      }
      return cleanLines(await reply, command);
    };
    const next = this.chain.then(run, run);
    this.chain = next.catch(() => undefined);
    return next;
  }

  /**
   * Resets the adapter and finds the car's protocol. Throws ElmError("no_car") when the adapter answers
   * but the car doesn't (ignition off, or a car that isn't OBD2).
   */
  async init(): Promise<ElmInfo> {
    // A half-sent command from an earlier app can leave the adapter mid-line, so the first ATZ may come
    // back as "?". A bare CR would repeat the adapter's last command instead, so it's never sent.
    let reset = await this.send("ATZ", TIMEOUT.reset).catch(() => [] as string[]);
    if (!reset.some((l) => /ELM|STN|OBD|v\d/i.test(l))) reset = await this.send("ATZ", TIMEOUT.reset);
    const version = reset.find((l) => /ELM|STN|OBD|v\d/i.test(l)) ?? reset.at(-1) ?? "ELM327";
    for (const cmd of ["ATE0", "ATL0", "ATS0", "ATH0", "ATAT1", "ATSP0"]) await this.send(cmd);

    // The first OBD request makes the adapter try each protocol, which can take 10 seconds.
    const first = await this.send("0100", TIMEOUT.firstObd);
    if (isNoData(first) || first.some(isElmError)) throw new ElmError("no_car", first.join(" "));
    const dpn = (await this.send("ATDPN"))[0] ?? "";
    const protocol = dpn.replace(/^A/, "");
    this.info = { version, protocol: dpn, isCan: /^[6-9A-C]$/.test(protocol) };
    return this.info;
  }

  /**
   * One OBD request, such as query("01", "0C"). Returns each ECU's reply as bytes, starting with the
   * response mode (0x41 for Mode 01). An empty list means the car has no data for it.
   */
  async query(mode: string, pid = ""): Promise<Uint8Array[]> {
    const lines = await this.send(`${mode}${pid}`);
    if (isNoData(lines)) return [];
    if (lines.some(isElmError)) {
      if (lines.some((l) => l.includes("UNABLE TO CONNECT"))) throw new ElmError("no_car", lines.join(" "));
      return [];
    }
    const responseMode = (parseInt(mode, 16) + 0x40) & 0xff;
    return parseMessages(lines).filter((m) => m[0] === responseMode);
  }

  /** Battery voltage read by the adapter itself (ATRV), so it works even when the ECU doesn't report it. */
  async batteryVoltage(): Promise<number | null> {
    const line = (await this.send("ATRV").catch(() => []))[0] ?? "";
    const v = parseFloat(line.replace(/[^\d.]/g, ""));
    return Number.isFinite(v) && v > 0 && v < 30 ? v : null;
  }

  async close() {
    this.closed = true;
    this.fail(new ElmError("lost"));
    await this.transport.close().catch(() => undefined);
  }
}

export function isElmError(line: string) {
  return line === "?" || ELM_ERRORS.some((e) => line.includes(e));
}

function isNoData(lines: string[]) {
  return lines.length === 0 || lines.every((l) => l === "NO DATA" || l === "OK" || l === "");
}

/** Splits a raw reply into lines and drops the echo, progress chatter and blanks. */
export function cleanLines(raw: string, command: string): string[] {
  const echo = command.replace(/\s/g, "").toUpperCase();
  return raw
    .split(/[\r\n]+/)
    .map((l) => l.trim())
    .filter((l) => l !== "" && l !== ">")
    .map((l) => l.replace(/^SEARCHING\.\.\.\s*/i, "").replace(/^BUS INIT:\s*\.*\s*OK\s*/i, ""))
    .filter((l) => l !== "" && l.replace(/\s/g, "").toUpperCase() !== echo);
}

const hexBytes = (hex: string) => {
  const clean = hex.replace(/\s/g, "");
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
};

/**
 * Turns reply lines (headers off, spaces off) into messages. A multi-frame CAN reply comes as a length
 * line ("014") then numbered frames ("0:490201...", "1:..."); those are joined and cut to the length.
 * Anything else is one message per line.
 */
export function parseMessages(lines: string[]): Uint8Array[] {
  const messages: Uint8Array[] = [];
  let multi: { length: number; hex: string } | null = null;
  const flush = () => {
    if (multi) messages.push(hexBytes(multi.hex).slice(0, multi.length));
    multi = null;
  };
  for (const raw of lines) {
    const line = raw.replace(/\s/g, "").toUpperCase();
    if (/^[0-9A-F]{3}$/.test(line)) {
      flush();
      multi = { length: parseInt(line, 16), hex: "" };
    } else if (/^[0-9A-F]:[0-9A-F]+$/.test(line)) {
      // A numbered frame without a length line first (some clones): treat the frames as one message.
      multi ??= { length: Number.MAX_SAFE_INTEGER, hex: "" };
      multi.hex += line.slice(2);
    } else if (/^([0-9A-F]{2})+$/.test(line)) {
      flush();
      messages.push(hexBytes(line));
    }
  }
  flush();
  return messages;
}
