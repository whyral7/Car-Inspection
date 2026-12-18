// A simulated ELM327 adapter plugged into a petrol hatchback with a misfire. Used by the tests and by
// "Try a demo car", so the whole flow can be seen without a scanner. It speaks the same text protocol
// as a real adapter (echo off, spaces off, headers off), on CAN or on the older ISO 9141 protocol.

import type { ObdTransport } from "./transport";

type Protocol = "can" | "iso";

export type DemoOptions = {
  protocol?: Protocol;
  /** Reply delay in ms, to feel like a real adapter. 0 in tests. */
  latencyMs?: number;
  /** The adapter answers but the car doesn't (ignition off). */
  ignitionOff?: boolean;
};

const DEMO_VIN = "TMDEM0CAR00000001";

const hex = (bytes: number[]) => bytes.map((b) => b.toString(16).toUpperCase().padStart(2, "0")).join("");
const dtcBytes = (code: string) => {
  const letter = "PCBU".indexOf(code[0]);
  const n = parseInt(code.slice(1), 16);
  return [(letter << 6) | (n >> 8), n & 0xff];
};

export class DemoCar {
  stored = ["P0302", "P0420"];
  pending = ["P0171"];
  permanent = ["P0302"];
  freezeCode: string | null = "P0302";
  milOn = true;
  kmSinceClear = 3120;
  warmupsSinceClear = 214;
  monitorsDone = true;
  private started = Date.now();

  clear() {
    this.stored = [];
    this.pending = [];
    this.freezeCode = null;
    this.milOn = false;
    this.kmSinceClear = 0;
    this.warmupsSinceClear = 0;
    this.monitorsDone = false;
  }

  /** Raw data bytes for a Mode 01 PID, or null if the car doesn't support it. */
  pid(pid: number, frozen = false): number[] | null {
    const t = frozen ? 0 : (Date.now() - this.started) / 1000;
    const wobble = (amp: number, period: number) => Math.round(amp * Math.sin((t * 2 * Math.PI) / period));
    const rpm = (frozen ? 2350 : 780 + wobble(40, 3)) * 4;
    switch (pid) {
      case 0x01: {
        const codes = this.stored.length;
        // Spark ignition; misfire, fuel and components supported. Catalyst, evap, O2 and O2 heater supported.
        const b = 0x07 | (this.monitorsDone ? 0x00 : 0x70);
        const c = 0x01 | 0x04 | 0x20 | 0x40;
        const d = this.monitorsDone ? 0x04 : c;
        return [(this.milOn ? 0x80 : 0) | codes, b, c, d];
      }
      case 0x04:
        return [frozen ? 120 : 52 + wobble(4, 5)];
      case 0x05:
        return [frozen ? 128 : 130 + wobble(1, 20)];
      case 0x06:
        return [frozen ? 150 : 140 + wobble(6, 2)];
      case 0x07:
        return [frozen ? 152 : 151];
      case 0x0b:
        return [frozen ? 62 : 34 + wobble(2, 3)];
      case 0x0c:
        return [rpm >> 8, rpm & 0xff];
      case 0x0d:
        return [frozen ? 46 : 0];
      case 0x0e:
        return [frozen ? 150 : 138 + wobble(3, 4)];
      case 0x0f:
        return [frozen ? 75 : 78];
      case 0x10: {
        const maf = frozen ? 1210 : 290 + wobble(15, 3);
        return [maf >> 8, maf & 0xff];
      }
      case 0x11:
        return [frozen ? 46 : 33];
      case 0x14:
        return [Math.max(10, 90 + wobble(80, 1.5)), 0xff];
      case 0x15:
        return [140 + wobble(4, 6), 0xff];
      case 0x1f: {
        const s = Math.round(t) + 420;
        return [s >> 8, s & 0xff];
      }
      case 0x21:
        return [0, this.milOn ? 184 : 0];
      case 0x2f:
        return [96];
      case 0x30:
        return [Math.min(255, this.warmupsSinceClear)];
      case 0x31:
        return [this.kmSinceClear >> 8, this.kmSinceClear & 0xff];
      case 0x33:
        return [99];
      case 0x42: {
        const mv = 14_100 + wobble(60, 7);
        return [mv >> 8, mv & 0xff];
      }
      default:
        return null;
    }
  }

  supported(): number[] {
    const out: number[] = [];
    for (let pid = 1; pid < 0x60; pid++) if (this.pid(pid, true)) out.push(pid);
    return out;
  }
}

function bitmap(base: number, supported: number[]): number[] {
  const out = [0, 0, 0, 0];
  for (const pid of supported) {
    const i = pid - base - 1;
    if (i >= 0 && i < 32) out[i >> 3] |= 0x80 >> (i & 7);
  }
  // Bit 32: "the next range has PIDs too".
  if (supported.some((p) => p > base + 0x20)) out[3] |= 0x01;
  return out;
}

/** Splits a payload into an ISO-TP style reply the way an ELM327 prints it with headers off. */
function canReply(payload: number[]): string[] {
  if (payload.length <= 7) return [hex(payload)];
  const lines = [payload.length.toString(16).toUpperCase().padStart(3, "0")];
  lines.push(`0:${hex(payload.slice(0, 6))}`);
  for (let i = 6, n = 1; i < payload.length; i += 7, n++) lines.push(`${(n % 16).toString(16).toUpperCase()}:${hex(payload.slice(i, i + 7))}`);
  return lines;
}

export class DemoTransport implements ObdTransport {
  readonly kind = "demo" as const;
  readonly name = "Demo car";
  private listener: (chunk: string) => void = () => {};
  private closeListener: () => void = () => {};
  private line = "";
  private readonly protocol: Protocol;
  private readonly latency: number;
  private readonly ignitionOff: boolean;
  private searched = false;

  constructor(
    readonly car = new DemoCar(),
    options: DemoOptions = {},
  ) {
    this.protocol = options.protocol ?? "can";
    this.latency = options.latencyMs ?? 0;
    this.ignitionOff = options.ignitionOff ?? false;
  }

  onData(listener: (chunk: string) => void) {
    this.listener = listener;
  }

  onClose(listener: () => void) {
    this.closeListener = listener;
  }

  async write(text: string) {
    this.line += text;
    let end: number;
    while ((end = this.line.indexOf("\r")) !== -1) {
      const command = this.line.slice(0, end).trim().toUpperCase().replace(/\s/g, "");
      this.line = this.line.slice(end + 1);
      const reply = this.answer(command);
      const out = `${reply.join("\r")}\r\r>`;
      // Arrives in two chunks, like a Bluetooth link, to exercise the buffering.
      const half = Math.ceil(out.length / 2);
      const send = () => {
        this.listener(out.slice(0, half));
        this.listener(out.slice(half));
      };
      if (this.latency > 0) setTimeout(send, this.latency);
      else queueMicrotask(send);
    }
  }

  async close() {
    this.closeListener();
  }

  /** Simulates the link dropping (adapter pulled out). */
  drop() {
    this.closeListener();
  }

  private answer(cmd: string): string[] {
    if (cmd === "ATZ") return ["", "ELM327 v1.5"];
    if (cmd === "ATDPN") return [this.protocol === "can" ? "A6" : "A3"];
    if (cmd === "ATRV") return ["12.4V"];
    if (cmd === "ATI") return ["ELM327 v1.5"];
    if (cmd.startsWith("AT")) return ["OK"];
    if (!/^[0-9A-F]+$/.test(cmd) || cmd.length % 2 !== 0) return ["?"];

    const searching = this.searched ? [] : ["SEARCHING..."];
    this.searched = true;
    if (this.ignitionOff) return [...searching, "UNABLE TO CONNECT"];

    const mode = parseInt(cmd.slice(0, 2), 16);
    const pid = cmd.length >= 4 ? parseInt(cmd.slice(2, 4), 16) : null;
    const reply = this.payload(mode, pid);
    if (!reply) return [...searching, "NO DATA"];
    return [...searching, ...reply];
  }

  private payload(mode: number, pid: number | null): string[] | null {
    const car = this.car;
    const can = this.protocol === "can";
    switch (mode) {
      case 0x01: {
        if (pid === null) return null;
        if (pid % 0x20 === 0) {
          const supported = car.supported();
          if (pid > 0 && !supported.some((p) => p > pid && p <= pid + 0x20)) return null;
          return [hex([0x41, pid, ...bitmap(pid, supported)])];
        }
        const data = car.pid(pid);
        return data ? [hex([0x41, pid, ...data])] : null;
      }
      case 0x02: {
        if (pid === null || !car.freezeCode) return null;
        if (pid === 0x02) return [hex([0x42, 0x02, 0x00, ...dtcBytes(car.freezeCode)])];
        const data = car.pid(pid, true);
        return data ? [hex([0x42, pid, 0x00, ...data])] : null;
      }
      case 0x03:
      case 0x07:
      case 0x0a: {
        if (mode === 0x0a && !can) return null;
        const codes = mode === 0x03 ? car.stored : mode === 0x07 ? car.pending : car.permanent;
        const head = mode + 0x40;
        if (can) return canReply([head, codes.length, ...codes.flatMap(dtcBytes)]);
        // ISO 9141: three slots per line, padded with zeros; one line even when empty.
        const lines: string[] = [];
        for (let i = 0; i < Math.max(1, codes.length); i += 3) {
          const slots = codes.slice(i, i + 3).flatMap(dtcBytes);
          while (slots.length < 6) slots.push(0);
          lines.push(hex([head, ...slots]));
        }
        return lines;
      }
      case 0x04:
        car.clear();
        return ["44"];
      case 0x09: {
        if (pid !== 0x02) return null;
        const vin = [...DEMO_VIN].map((c) => c.charCodeAt(0));
        if (can) return canReply([0x49, 0x02, 0x01, ...vin]);
        const padded = [0, 0, 0, ...vin];
        return [0, 1, 2, 3, 4].map((i) => hex([0x49, 0x02, i + 1, ...padded.slice(i * 4, i * 4 + 4)]));
      }
      default:
        return null;
    }
  }
}

/** Exposed for tests: the codes the demo car starts with, as they decode. */
export const DEMO_START = { vin: DEMO_VIN, stored: ["P0302", "P0420"], pending: ["P0171"], permanent: ["P0302"] };
