import { describe, expect, it } from "vitest";
import { storedCodes, type ScanResult } from "@/lib/obd/scan";
import { en } from "@/lib/strings";
import { hi } from "@/lib/strings.hi";
import { sampleInput, sampleReportView } from "./sample";
import { buildReportScan } from "./scan";
import { applyHidden, buildReportView, forPublic, redFlags, type ReportSection } from "./view";

const scan = (over: Partial<ScanResult> = {}): ScanResult => ({
  version: 1,
  scannedAt: "2026-12-24T06:00:00.000Z",
  demo: false,
  adapter: { kind: "serial", name: null, version: "ELM327 v1.5", protocol: "6" },
  vin: "TMBXXXXXXXX123456".replace(/X/g, "A"),
  readiness: { milOn: false, dtcCount: 0, ignition: "spark", monitors: [{ key: "misfire", status: "complete" }, { key: "evap", status: "incomplete" }, { key: "egr_vvt", status: "unsupported" }] },
  codes: [],
  freezeFrame: null,
  history: [{ key: "distance_since_clear", value: 6_420 }],
  snapshot: [],
  batteryVoltage: 12.6,
  supportedPids: [],
  ...over,
});

describe("buildReportScan", () => {
  it("passes a car with nothing stored and states the facts", () => {
    const s = buildReportScan(en, scan());
    expect(s).toMatchObject({ verdict: "pass", headline: "No trouble codes", light: "Check engine light is off", cleared: null });
    expect(s.rows.map((r) => r.value)).toEqual(["1 of 2 complete", "6,420 km", "12.6 V"]);
  });

  it("never carries the VIN", () => {
    expect(JSON.stringify(buildReportScan(en, scan()))).not.toContain(scan().vin);
  });

  it("fails a stored code and lists each code once, with its worst status", () => {
    const s = buildReportScan(en, scan({ codes: [{ code: "P0420", status: "permanent" }, { code: "P0171", status: "pending" }, { code: "P0420", status: "stored" }] }));
    expect(s.verdict).toBe("fail");
    expect(s.codes.map((c) => [c.code, c.status])).toEqual([["P0420", "stored"], ["P0171", "pending"]]);
  });

  it("warns, not fails, on a pending code or codes wiped a short drive ago", () => {
    expect(buildReportScan(en, scan({ codes: [{ code: "P0171", status: "pending" }] })).verdict).toBe("attention");
    const wiped = buildReportScan(en, scan({ history: [{ key: "distance_since_clear", value: 12 }] }));
    expect(wiped).toMatchObject({ verdict: "attention", cleared: { title: "Codes were cleared 12 km ago" } });
  });

  it("explains each code and gives the buyer a question", () => {
    const [known, unknown] = buildReportScan(en, scan({ codes: [{ code: "P0444", status: "stored" }, { code: "U1123", status: "stored" }] })).codes;
    expect(known).toMatchObject(en.obd.codeHelp.evap_valve);
    expect(unknown).toMatchObject(en.obd.codeHelp.network);
  });

  it("speaks Hindi", () => {
    expect(buildReportScan(hi, scan()).headline).toBe(hi.obd.noCodes);
  });
});

describe("the scan on a report", () => {
  const view = { ...forPublic(sampleReportView()), scan: buildReportScan(en, scan()) };
  it("adds a flag only when there is something to check", () => {
    expect(redFlags(view).some((f) => f.key === "scan")).toBe(false);
    const bad = { ...view, scan: buildReportScan(en, scan({ codes: [{ code: "P0420", status: "stored" }] })) };
    expect(redFlags(bad)[0]).toMatchObject({ key: "scan", tone: "fail", title: "1 trouble code" });
    expect(redFlags(bad)[0].body).toContain("P0420");
  });

  it("counts in the score, hidden or not", () => {
    const score = (codes: ScanResult["codes"], hidden: ReportSection[] = []) => buildReportView({ ...sampleInput(en), findings: [], scan: scan({ codes }) }, hidden).score;
    expect(score([])).toBe(10);
    expect(score([{ code: "P0420", status: "stored" }])).toBe(9);
    expect(score([{ code: "P0420", status: "stored" }], ["scan"])).toBe(9);
    // The same fault, stored and permanent, counts once.
    expect(score([{ code: "P0420", status: "permanent" }, { code: "P0420", status: "stored" }, { code: "P0171", status: "pending" }])).toBe(8.7);
  });

  it("disappears with its flag when the owner hides it", () => {
    const hidden = applyHidden({ ...view, scan: buildReportScan(en, scan({ codes: [{ code: "P0420", status: "stored" }] })) }, ["scan"]);
    expect(hidden.scan).toBeNull();
    expect(redFlags(hidden).some((f) => f.key === "scan")).toBe(false);
  });
});

describe("storedCodes", () => {
  it("reads the codes of a saved scan, and none from anything else", () => {
    expect(storedCodes([{ code: "P0420", status: "permanent" }, { code: "P0420", status: "stored" }])).toEqual([{ code: "P0420", status: "stored" }]);
    expect(storedCodes(null)).toEqual([]);
    expect(storedCodes([{ code: "nope", status: "stored" }])).toEqual([]);
  });
});
