// Mode 01 parameters (SAE J1979) the scanner reads, with their formulas. Labels live in lib/strings.ts
// under obd.pids, keyed by `key`.

export type PidKey =
  | "engine_load"
  | "coolant_temp"
  | "stft_b1"
  | "ltft_b1"
  | "stft_b2"
  | "ltft_b2"
  | "fuel_pressure"
  | "map"
  | "rpm"
  | "speed"
  | "timing_advance"
  | "intake_temp"
  | "maf"
  | "throttle"
  | "o2_b1s1"
  | "o2_b1s2"
  | "run_time"
  | "distance_mil"
  | "fuel_rail_pressure"
  | "fuel_level"
  | "warmups_since_clear"
  | "distance_since_clear"
  | "baro"
  | "catalyst_temp_b1s1"
  | "module_voltage"
  | "ambient_temp"
  | "time_with_mil"
  | "time_since_clear"
  | "oil_temp"
  | "fuel_rate";

export type Unit = "percent" | "celsius" | "kpa" | "rpm" | "kmh" | "degrees" | "gs" | "volts" | "seconds" | "minutes" | "km" | "count" | "lh";

export type PidDef = {
  pid: number;
  key: PidKey;
  unit: Unit;
  /** Data bytes after the mode and PID. */
  bytes: number;
  decode: (d: Uint8Array) => number;
  /** Digits after the point when shown. */
  decimals: number;
  /** Shown in live data by default. */
  live?: boolean;
  /** Read for the freeze frame. */
  freeze?: boolean;
};

const word = (d: Uint8Array) => d[0] * 256 + d[1];
const pct = (d: Uint8Array) => (d[0] * 100) / 255;
const temp = (d: Uint8Array) => d[0] - 40;
const trim = (d: Uint8Array) => ((d[0] - 128) * 100) / 128;

export const PIDS: readonly PidDef[] = [
  { pid: 0x04, key: "engine_load", unit: "percent", bytes: 1, decode: pct, decimals: 0, live: true, freeze: true },
  { pid: 0x05, key: "coolant_temp", unit: "celsius", bytes: 1, decode: temp, decimals: 0, live: true, freeze: true },
  { pid: 0x06, key: "stft_b1", unit: "percent", bytes: 1, decode: trim, decimals: 1, live: true, freeze: true },
  { pid: 0x07, key: "ltft_b1", unit: "percent", bytes: 1, decode: trim, decimals: 1, live: true, freeze: true },
  { pid: 0x08, key: "stft_b2", unit: "percent", bytes: 1, decode: trim, decimals: 1, freeze: true },
  { pid: 0x09, key: "ltft_b2", unit: "percent", bytes: 1, decode: trim, decimals: 1, freeze: true },
  { pid: 0x0a, key: "fuel_pressure", unit: "kpa", bytes: 1, decode: (d) => d[0] * 3, decimals: 0 },
  { pid: 0x0b, key: "map", unit: "kpa", bytes: 1, decode: (d) => d[0], decimals: 0, live: true, freeze: true },
  { pid: 0x0c, key: "rpm", unit: "rpm", bytes: 2, decode: (d) => word(d) / 4, decimals: 0, live: true, freeze: true },
  { pid: 0x0d, key: "speed", unit: "kmh", bytes: 1, decode: (d) => d[0], decimals: 0, live: true, freeze: true },
  { pid: 0x0e, key: "timing_advance", unit: "degrees", bytes: 1, decode: (d) => d[0] / 2 - 64, decimals: 1, freeze: true },
  { pid: 0x0f, key: "intake_temp", unit: "celsius", bytes: 1, decode: temp, decimals: 0, live: true, freeze: true },
  { pid: 0x10, key: "maf", unit: "gs", bytes: 2, decode: (d) => word(d) / 100, decimals: 1, live: true, freeze: true },
  { pid: 0x11, key: "throttle", unit: "percent", bytes: 1, decode: pct, decimals: 0, live: true, freeze: true },
  { pid: 0x14, key: "o2_b1s1", unit: "volts", bytes: 2, decode: (d) => d[0] / 200, decimals: 2, live: true },
  { pid: 0x15, key: "o2_b1s2", unit: "volts", bytes: 2, decode: (d) => d[0] / 200, decimals: 2, live: true },
  { pid: 0x1f, key: "run_time", unit: "seconds", bytes: 2, decode: word, decimals: 0 },
  { pid: 0x21, key: "distance_mil", unit: "km", bytes: 2, decode: word, decimals: 0 },
  { pid: 0x23, key: "fuel_rail_pressure", unit: "kpa", bytes: 2, decode: (d) => word(d) * 10, decimals: 0, live: true, freeze: true },
  { pid: 0x2f, key: "fuel_level", unit: "percent", bytes: 1, decode: pct, decimals: 0, live: true },
  { pid: 0x30, key: "warmups_since_clear", unit: "count", bytes: 1, decode: (d) => d[0], decimals: 0 },
  { pid: 0x31, key: "distance_since_clear", unit: "km", bytes: 2, decode: word, decimals: 0 },
  { pid: 0x33, key: "baro", unit: "kpa", bytes: 1, decode: (d) => d[0], decimals: 0 },
  { pid: 0x3c, key: "catalyst_temp_b1s1", unit: "celsius", bytes: 2, decode: (d) => word(d) / 10 - 40, decimals: 0, live: true },
  { pid: 0x42, key: "module_voltage", unit: "volts", bytes: 2, decode: (d) => word(d) / 1000, decimals: 1, live: true, freeze: true },
  { pid: 0x46, key: "ambient_temp", unit: "celsius", bytes: 1, decode: temp, decimals: 0 },
  { pid: 0x4d, key: "time_with_mil", unit: "minutes", bytes: 2, decode: word, decimals: 0 },
  { pid: 0x4e, key: "time_since_clear", unit: "minutes", bytes: 2, decode: word, decimals: 0 },
  { pid: 0x5c, key: "oil_temp", unit: "celsius", bytes: 1, decode: temp, decimals: 0, live: true },
  { pid: 0x5e, key: "fuel_rate", unit: "lh", bytes: 2, decode: (d) => word(d) / 20, decimals: 1, live: true },
];

export const PID_BY_KEY = new Map(PIDS.map((p) => [p.key, p]));
const PID_BY_NUMBER = new Map(PIDS.map((p) => [p.pid, p]));

/** Read once per scan: how far the car is from its last code clear. Tells a buyer if codes were wiped recently. */
export const HISTORY_PIDS: readonly PidKey[] = ["distance_mil", "warmups_since_clear", "distance_since_clear", "time_with_mil", "time_since_clear", "run_time"];

export type Reading = { key: PidKey; value: number };

/** Decodes a Mode 01 reply (41 PID A B ...) or a Mode 02 reply (42 PID frame A B ...). */
export function decodeReading(message: Uint8Array): Reading | null {
  const mode = message[0];
  const offset = mode === 0x41 ? 2 : mode === 0x42 ? 3 : -1;
  if (offset === -1) return null;
  const def = PID_BY_NUMBER.get(message[1]);
  if (!def || message.length < offset + def.bytes) return null;
  const value = def.decode(message.slice(offset, offset + def.bytes));
  return Number.isFinite(value) ? { key: def.key, value: round(value, def.decimals) } : null;
}

export function round(value: number, decimals: number) {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
}

/**
 * The "PIDs supported" bitmaps (0100, 0120, 0140 ...): four bytes after 41 xx, most significant bit
 * first, bit 0 of the last byte meaning "the next range is supported too".
 */
export function supportedFromBitmap(base: number, data: Uint8Array): number[] {
  const out: number[] = [];
  for (let byte = 0; byte < 4; byte++) {
    for (let bit = 0; bit < 8; bit++) {
      if (data[byte] & (0x80 >> bit)) out.push(base + byte * 8 + bit + 1);
    }
  }
  return out;
}

export const pidHex = (pid: number) => pid.toString(16).toUpperCase().padStart(2, "0");
