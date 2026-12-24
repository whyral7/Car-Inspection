import { CHECKLIST_KEYS, type ChecklistKey } from "@/lib/checklist";
import { ANGLE_KEYS, type AngleKey } from "@/lib/photos/angles";
import type { ScanResult } from "@/lib/obd/scan";
import { en, type Strings } from "@/lib/strings";
import { buildReportView, forPublic, type ReportInput } from "./view";

// Made-up report for the landing page's "See a sample report". Built through the same buildReportView
// as real reports, so it always matches what buyers get. The photos are of a real Skoda Octavia with its number
// plate covered; the four angles nobody has shot yet are renders (brand/photos). The reading on the dials, the
// three notes and the photos belong together: change one and the others have to follow.

export const samplePhoto = (key: AngleKey) => `/sample/${key}.webp`;
/** The small copy, for grids and lists. */
export const sampleThumb = (key: AngleKey) => `/sample/small/${key}.webp`;

/** A healthy car's scan, so the sample shows the section. Made up, like the owner and the price. */
const SCAN: ScanResult = {
  version: 1,
  scannedAt: "2026-10-18T06:20:00.000Z",
  demo: false,
  adapter: { kind: "serial", name: null, version: "ELM327 v1.5", protocol: "6" },
  vin: null,
  readiness: {
    milOn: false,
    dtcCount: 0,
    ignition: "spark",
    monitors: (["misfire", "fuel_system", "components", "catalyst", "evap", "o2_sensor", "o2_heater", "egr_vvt"] as const).map((key) => ({ key, status: "complete" as const })),
  },
  codes: [],
  freezeFrame: null,
  history: [
    { key: "warmups_since_clear", value: 214 },
    { key: "distance_since_clear", value: 6_420 },
  ],
  snapshot: [{ key: "module_voltage", value: 14.1 }],
  batteryVoltage: 14.1,
  supportedPids: [],
};

// The sample's own words (notes, places on the car) come from the strings, so a Hindi reader sees a Hindi sample.
const sampleInput = (t: Strings): ReportInput => {
  const d = t.sampleReport.data;
  const notOk: Partial<Record<ChecklistKey, { result: "attention" | "fail" | "na"; note: string | null }>> = {
    spare_key: { result: "fail", note: d.spareKey },
  };
  return {
    slug: null,
    code: null,
    publishedAt: "2026-10-18T06:30:00.000Z",
    dealer: {
      user_type: "dealer",
      business_name: "Sharma Motors",
      owner_name: "Rajesh Sharma",
      phone: null, // no contact buttons on the sample
      city: "Pune",
      address: "Baner Road, Pune",
      logoUrl: null,
    },
    car: {
      reg_number: "MH12AB1234",
      make: "Skoda",
      model: "Octavia",
      variant: "L&K",
      fuel: "petrol",
      transmission: "automatic",
      year: 2019,
      owners: 1,
      insurance_valid_upto: "2027-03-31",
      odometer_km: 1_08_513,
      status: "published",
      fromRc: true,
    },
    photos: ANGLE_KEYS.map((key) => ({ id: `sample-${key}`, angle_key: key, url: samplePhoto(key), thumbUrl: sampleThumb(key), takenAt: "2026-10-18T06:05:00.000Z" })),
    findings: [
      { type: "scratch", ...d.scratchRear, severity: "minor", accepted: true, photo_id: "sample-tyre_rl" },
      { type: "dent", ...d.dentDoor, severity: "minor", accepted: true, photo_id: "sample-left" },
      { type: "other", ...d.warningLight, severity: "minor", accepted: true, photo_id: "sample-odometer" },
    ],
    price: {
      market_low_inr: 14_50_000,
      market_high_inr: 16_50_000,
      summary: d.price,
      comparables: [],
      searched_at: "2026-10-18T06:30:00.000Z",
    },
    scan: SCAN,
    checklist: CHECKLIST_KEYS.map((key) => ({ item_key: key, result: notOk[key]?.result ?? "ok", note: notOk[key]?.note ?? null })),
  };
};

export function sampleReportView(t: Strings = en) {
  return forPublic(buildReportView(sampleInput(t), [], undefined, t));
}
