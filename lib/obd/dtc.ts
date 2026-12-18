// Trouble codes (Modes 03, 07, 0A and 04) and the readiness monitors (Mode 01 PID 01).

export type DtcStatus = "stored" | "pending" | "permanent";
export type Dtc = { code: string; status: DtcStatus };

export const DTC_MODES: Record<DtcStatus, string> = { stored: "03", pending: "07", permanent: "0A" };

const LETTERS = ["P", "C", "B", "U"] as const;

/** Two bytes to a code: the top two bits pick P/C/B/U, the next two the first digit, then three hex digits. */
export function decodeDtc(a: number, b: number): string | null {
  if (a === 0 && b === 0) return null;
  const letter = LETTERS[a >> 6];
  const first = (a >> 4) & 0x3;
  const rest = ((a & 0x0f) << 8) | b;
  return `${letter}${first}${rest.toString(16).toUpperCase().padStart(3, "0")}`;
}

/**
 * Codes in one Mode 03/07/0A reply. On CAN the byte after the mode is the number of codes; older
 * protocols send three code slots per line, padded with 0000.
 */
export function parseDtcMessage(message: Uint8Array, isCan: boolean): string[] {
  const codes: string[] = [];
  let start = 1;
  let end = message.length;
  if (isCan) {
    const count = message[1] ?? 0;
    start = 2;
    end = Math.min(message.length, start + count * 2);
  }
  for (let i = start; i + 1 < end; i += 2) {
    const code = decodeDtc(message[i], message[i + 1]);
    if (code) codes.push(code);
  }
  return codes;
}

/** Codes from every ECU's reply, without repeats. */
export function collectDtcs(messages: Uint8Array[], isCan: boolean, status: DtcStatus): Dtc[] {
  const seen = new Set<string>();
  for (const m of messages) for (const code of parseDtcMessage(m, isCan)) seen.add(code);
  return [...seen].map((code) => ({ code, status }));
}

export type MonitorKey =
  | "misfire"
  | "fuel_system"
  | "components"
  | "catalyst"
  | "heated_catalyst"
  | "evap"
  | "secondary_air"
  | "ac_refrigerant"
  | "o2_sensor"
  | "o2_heater"
  | "egr_vvt"
  | "nmhc_catalyst"
  | "nox_scr"
  | "boost_pressure"
  | "exhaust_sensor"
  | "pm_filter";

export type MonitorStatus = "complete" | "incomplete" | "unsupported";
export type Monitor = { key: MonitorKey; status: MonitorStatus };

export type Readiness = {
  milOn: boolean;
  /** Codes the ECU says it has stored (can differ from what Mode 03 lists on some cars). */
  dtcCount: number;
  ignition: "spark" | "compression";
  monitors: Monitor[];
};

const SPARK: (MonitorKey | null)[] = ["catalyst", "heated_catalyst", "evap", "secondary_air", "ac_refrigerant", "o2_sensor", "o2_heater", "egr_vvt"];
const COMPRESSION: (MonitorKey | null)[] = ["nmhc_catalyst", "nox_scr", null, "boost_pressure", null, "exhaust_sensor", "pm_filter", "egr_vvt"];

/** Decodes 41 01 A B C D. A bit set in the "incomplete" byte means the self-test hasn't finished. */
export function decodeReadiness(message: Uint8Array): Readiness | null {
  if (message[0] !== 0x41 || message[1] !== 0x01 || message.length < 6) return null;
  const [a, b, c, d] = message.slice(2, 6);
  const status = (supported: boolean, incomplete: boolean): MonitorStatus => (!supported ? "unsupported" : incomplete ? "incomplete" : "complete");
  const monitors: Monitor[] = [
    { key: "misfire", status: status(Boolean(b & 0x01), Boolean(b & 0x10)) },
    { key: "fuel_system", status: status(Boolean(b & 0x02), Boolean(b & 0x20)) },
    { key: "components", status: status(Boolean(b & 0x04), Boolean(b & 0x40)) },
  ];
  const ignition = b & 0x08 ? "compression" : "spark";
  (ignition === "spark" ? SPARK : COMPRESSION).forEach((key, bit) => {
    if (key) monitors.push({ key, status: status(Boolean(c & (1 << bit)), Boolean(d & (1 << bit))) });
  });
  return { milOn: Boolean(a & 0x80), dtcCount: a & 0x7f, ignition, monitors };
}
