// The OBD2 scan as the report shows it. Plain facts from the car's computer: the check engine light, the
// trouble codes, the self-tests and how far the car has driven since codes were cleared. It never changes
// the condition score, and the VIN stays out of it.
import { formatDateTime } from "@/lib/format";
import type { DtcStatus } from "@/lib/obd/dtc";
import { dtcCategory, dtcTitle, isUrgentCode } from "@/lib/obd/dtc-codes";
import { formatReading } from "@/lib/obd/format";
import { activeCodeCount, summarise, type ScanResult } from "@/lib/obd/scan";
import type { Strings } from "@/lib/strings";

export type ReportScan = {
  /** pass: nothing stored. attention: a pending code, or codes cleared recently. fail: light on or a stored code. */
  verdict: "pass" | "attention" | "fail";
  /** "No trouble codes" or "2 trouble codes". */
  headline: string;
  light: string;
  codes: { code: string; title: string; status: DtcStatus; statusLabel: string }[];
  /** Set when codes were cleared a short drive ago, so a fault may still be hidden. */
  cleared: { title: string; body: string } | null;
  rows: { label: string; value: string }[];
  scannedOn: string;
};

const RANK: Record<DtcStatus, number> = { stored: 0, pending: 1, permanent: 2 };

export function buildReportScan(t: Strings, scan: ScanResult): ReportScan {
  const s = summarise(scan);
  const active = activeCodeCount(scan);
  const milOn = scan.readiness?.milOn ?? s.stored > 0;
  const urgent = scan.codes.some((c) => c.status !== "permanent" && isUrgentCode(c.code));
  const history = new Map(scan.history.map((r) => [r.key, r]));
  const km = history.get("distance_since_clear")?.value;

  // One row per code with its most serious status; a code is often stored and permanent at once.
  const worst = new Map<string, DtcStatus>();
  for (const c of scan.codes) {
    const seen = worst.get(c.code);
    if (!seen || RANK[c.status] < RANK[seen]) worst.set(c.code, c.status);
  }
  const codes = [...worst]
    .sort((a, b) => RANK[a[1]] - RANK[b[1]])
    .map(([code, status]) => ({ code, status, title: dtcTitle(code) ?? t.obd.categories[dtcCategory(code)], statusLabel: t.obd.status[status] }));

  const monitors = scan.readiness?.monitors.filter((m) => m.status !== "unsupported") ?? [];
  const rows: ReportScan["rows"] = [];
  if (monitors.length > 0) rows.push({ label: t.obd.readinessTitle, value: t.obd.readinessSummary(monitors.filter((m) => m.status === "complete").length, monitors.length) });
  for (const key of ["distance_since_clear", "distance_mil"] as const) {
    const r = history.get(key);
    // "Driven with the light on: 0 km" says nothing the line above it hasn't.
    if (r && (key !== "distance_mil" || r.value > 0)) rows.push({ label: t.obd.pids[key], value: formatReading(t, r) });
  }
  const volts = scan.snapshot.find((r) => r.key === "module_voltage") ?? (scan.batteryVoltage !== null ? { key: "module_voltage" as const, value: scan.batteryVoltage } : null);
  if (volts) rows.push({ label: t.publicReport.scan.battery, value: formatReading(t, volts) });

  return {
    verdict: milOn || s.stored > 0 || urgent ? "fail" : active > 0 || s.recentlyCleared ? "attention" : "pass",
    headline: active === 0 ? t.obd.noCodes : t.obd.codeCount(active),
    light: milOn ? t.obd.milOn : t.obd.milOff,
    codes,
    cleared: s.recentlyCleared
      ? { title: km === 0 ? t.obd.clearedJust : km !== undefined ? t.obd.clearedTitle(km) : t.obd.clearedWarmups(history.get("warmups_since_clear")?.value ?? 0), body: t.publicReport.scan.clearedBody }
      : null,
    rows,
    scannedOn: formatDateTime(scan.scannedAt),
  };
}
