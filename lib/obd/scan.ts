// One full scan: the order of requests and the saved result. The result is plain JSON (validated by
// scanResultSchema) so it can be kept on the phone, sent for fix guidance, and later attached to a report.

import { z } from "zod";
import { collectDtcs, decodeReadiness, DTC_MODES, type Dtc, type DtcStatus, type Readiness } from "./dtc";
import { decodeDtc } from "./dtc";
import { Elm327, ElmError } from "./elm327";
import { decodeReading, HISTORY_PIDS, PID_BY_KEY, PIDS, pidHex, supportedFromBitmap, type PidKey, type Reading } from "./pids";
import type { TransportKind } from "./transport";

export const SCAN_STEPS = ["connect", "codes", "readiness", "freeze", "live"] as const;
export type ScanStep = (typeof SCAN_STEPS)[number];

const PID_KEYS = PIDS.map((p) => p.key) as [PidKey, ...PidKey[]];
const reading = z.object({ key: z.enum(PID_KEYS), value: z.number().finite() });
const MONITOR_KEYS = [
  "misfire",
  "fuel_system",
  "components",
  "catalyst",
  "heated_catalyst",
  "evap",
  "secondary_air",
  "ac_refrigerant",
  "o2_sensor",
  "o2_heater",
  "egr_vvt",
  "nmhc_catalyst",
  "nox_scr",
  "boost_pressure",
  "exhaust_sensor",
  "pm_filter",
] as const;

export const scanResultSchema = z.object({
  version: z.literal(1),
  scannedAt: z.iso.datetime(),
  demo: z.boolean(),
  adapter: z.object({ kind: z.enum(["serial", "ble", "wifi", "demo"]), name: z.string().max(80).nullable(), version: z.string().max(80), protocol: z.string().max(8) }),
  vin: z.string().regex(/^[A-HJ-NPR-Z0-9]{17}$/).nullable(),
  readiness: z
    .object({
      milOn: z.boolean(),
      dtcCount: z.number().int().min(0).max(127),
      ignition: z.enum(["spark", "compression"]),
      monitors: z.array(z.object({ key: z.enum(MONITOR_KEYS), status: z.enum(["complete", "incomplete", "unsupported"]) })).max(20),
    })
    .nullable(),
  codes: z.array(z.object({ code: z.string().regex(/^[PCBU][0-3][0-9A-F]{3}$/), status: z.enum(["stored", "pending", "permanent"]) })).max(100),
  freezeFrame: z.object({ code: z.string().regex(/^[PCBU][0-3][0-9A-F]{3}$/).nullable(), readings: z.array(reading).max(40) }).nullable(),
  /** Since the last code clear, and with the light on. Low numbers mean codes were wiped recently. */
  history: z.array(reading).max(10),
  snapshot: z.array(reading).max(40),
  batteryVoltage: z.number().min(0).max(30).nullable(),
  supportedPids: z.array(z.number().int().min(0).max(255)).max(256),
});
export type ScanResult = z.infer<typeof scanResultSchema>;

export type ScanProgress = { step: ScanStep; done: number; total: number };

/** Reads which Mode 01 PIDs the car answers, following the 0100 → 0120 → 0140 chain. */
async function supportedPids(elm: Elm327): Promise<Set<number>> {
  const supported = new Set<number>();
  for (let base = 0; base <= 0xa0; base += 0x20) {
    if (base > 0 && !supported.has(base)) break;
    const replies = await elm.query("01", pidHex(base));
    if (replies.length === 0) break;
    // Several ECUs can answer; a PID any of them supports is worth asking for.
    for (const r of replies) for (const pid of supportedFromBitmap(base, r.slice(2, 6))) supported.add(pid);
  }
  return supported;
}

async function readPid(elm: Elm327, key: PidKey): Promise<Reading | null> {
  const def = PID_BY_KEY.get(key)!;
  const replies = await elm.query("01", pidHex(def.pid));
  for (const r of replies) {
    const value = decodeReading(r);
    if (value) return value;
  }
  return null;
}

/** Reads several PIDs one after another, skipping any the car doesn't answer. */
export async function readPids(elm: Elm327, keys: readonly PidKey[]): Promise<Reading[]> {
  const out: Reading[] = [];
  for (const key of keys) {
    const r = await readPid(elm, key);
    if (r) out.push(r);
  }
  return out;
}

export function livePidKeys(supported: Iterable<number>): PidKey[] {
  const set = new Set(supported);
  return PIDS.filter((p) => p.live && set.has(p.pid)).map((p) => p.key);
}

/** VIN from Mode 09 PID 02. CAN sends one multi-frame message; older protocols five lines of four bytes. */
export function parseVin(messages: Uint8Array[], isCan: boolean): string | null {
  let bytes: number[] = [];
  if (isCan) {
    const m = messages.find((x) => x[1] === 0x02);
    if (m) bytes = [...m.slice(3)];
  } else {
    const lines = messages.filter((x) => x[1] === 0x02).sort((a, b) => a[2] - b[2]);
    bytes = lines.flatMap((l) => [...l.slice(3)]);
  }
  const text = String.fromCharCode(...bytes.filter((b) => b >= 0x30 && b <= 0x5a));
  const vin = text.slice(-17);
  return /^[A-HJ-NPR-Z0-9]{17}$/.test(vin) ? vin : null;
}

async function readFreezeFrame(elm: Elm327, supported: Set<number>): Promise<ScanResult["freezeFrame"]> {
  const trigger = await elm.query("02", "0200");
  const t = trigger.find((m) => m[1] === 0x02 && m.length >= 5);
  const code = t ? decodeDtc(t[3], t[4]) : null;
  if (!code) return null;
  const readings: Reading[] = [];
  for (const def of PIDS) {
    if (!def.freeze || !supported.has(def.pid)) continue;
    for (const r of await elm.query("02", `${pidHex(def.pid)}00`)) {
      const value = decodeReading(r);
      if (value) {
        readings.push(value);
        break;
      }
    }
  }
  return { code, readings };
}

export async function readCodes(elm: Elm327): Promise<Dtc[]> {
  const isCan = elm.info?.isCan ?? true;
  const codes: Dtc[] = [];
  for (const status of Object.keys(DTC_MODES) as DtcStatus[]) {
    // Older cars don't know Mode 0A (permanent codes) and answer "?" or NO DATA; that's fine.
    const replies = await elm.query(DTC_MODES[status]).catch((e) => {
      if (e instanceof ElmError && e.reason === "lost") throw e;
      return [];
    });
    codes.push(...collectDtcs(replies, isCan, status));
  }
  return codes;
}

/**
 * Runs the whole scan on an adapter that has been init()ed. Each step reports progress, so the screen
 * can show where it is; a step the car doesn't support is skipped, not failed.
 */
export async function runScan(elm: Elm327, onProgress: (p: ScanProgress) => void = () => {}, demo = false): Promise<ScanResult> {
  const info = elm.info;
  if (!info) throw new Error("Call init() before runScan()");
  const total = SCAN_STEPS.length;
  const step = (s: ScanStep) => onProgress({ step: s, done: SCAN_STEPS.indexOf(s), total });

  step("connect");
  const supported = await supportedPids(elm);
  const vinReplies = await elm.query("09", "02").catch(() => []);
  const vin = parseVin(vinReplies, info.isCan);

  step("codes");
  const codes = await readCodes(elm);

  step("readiness");
  let readiness: Readiness | null = null;
  for (const r of await elm.query("01", "01")) readiness ??= decodeReadiness(r);
  const history = await readPids(
    elm,
    HISTORY_PIDS.filter((k) => supported.has(PID_BY_KEY.get(k)!.pid)),
  );

  step("freeze");
  const freezeFrame = codes.length > 0 || readiness?.milOn ? await readFreezeFrame(elm, supported).catch(() => null) : null;

  step("live");
  const snapshot = await readPids(elm, livePidKeys(supported));
  const batteryVoltage = await elm.batteryVoltage();
  onProgress({ step: "live", done: total, total });

  return {
    version: 1,
    scannedAt: new Date().toISOString(),
    demo,
    adapter: { kind: elm.transportKind as TransportKind, name: elm.adapterName, version: info.version.slice(0, 80), protocol: info.protocol.slice(0, 8) },
    vin,
    readiness,
    codes,
    freezeFrame,
    history,
    snapshot,
    batteryVoltage,
    supportedPids: [...supported].sort((a, b) => a - b),
  };
}

/** Mode 04: clears stored and pending codes, the freeze frame and the readiness monitors. Permanent codes stay. */
export async function clearCodes(elm: Elm327): Promise<boolean> {
  const replies = await elm.query("04");
  return replies.some((m) => m[0] === 0x44);
}

/** Distinct codes that are stored or pending: the faults that are live now. Permanent ones are history. */
export function activeCodeCount(scan: Pick<ScanResult, "codes">) {
  return new Set(scan.codes.filter((c) => c.status !== "permanent").map((c) => c.code)).size;
}

export type ScanSummary = {
  stored: number;
  pending: number;
  permanent: number;
  incompleteMonitors: number;
  /** Few kilometres or warm-ups since the last clear: someone may have wiped codes before a sale. */
  recentlyCleared: boolean;
};

export const RECENT_CLEAR = { km: 50, warmups: 5 } as const;

export function summarise(scan: ScanResult): ScanSummary {
  const count = (s: DtcStatus) => scan.codes.filter((c) => c.status === s).length;
  const h = new Map(scan.history.map((r) => [r.key, r.value]));
  const km = h.get("distance_since_clear");
  const warmups = h.get("warmups_since_clear");
  return {
    stored: count("stored"),
    pending: count("pending"),
    permanent: count("permanent"),
    incompleteMonitors: scan.readiness?.monitors.filter((m) => m.status === "incomplete").length ?? 0,
    recentlyCleared: (km !== undefined && km < RECENT_CLEAR.km) || (warmups !== undefined && warmups < RECENT_CLEAR.warmups),
  };
}

const STATUS_RANK: Record<DtcStatus, number> = { stored: 0, pending: 1, permanent: 2 };

/** Each code once, with its most serious status, worst first: a fault is often stored and permanent at the same time. */
export function uniqueCodes(codes: readonly Dtc[]): Dtc[] {
  const worst = new Map<string, DtcStatus>();
  for (const c of codes) {
    const seen = worst.get(c.code);
    if (!seen || STATUS_RANK[c.status] < STATUS_RANK[seen]) worst.set(c.code, c.status);
  }
  return [...worst].map(([code, status]) => ({ code, status })).sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status]);
}

/** The codes of a saved scan (`obd_scans.scan->codes`) for the score. Empty without a scan. */
export function storedCodes(value: unknown): Dtc[] {
  const parsed = scanResultSchema.shape.codes.safeParse(value);
  return parsed.success ? uniqueCodes(parsed.data) : [];
}
