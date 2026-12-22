// The report as buyers see it. Built once from database rows and rendered by the public page, the
// dealer's preview, the PDF and the link preview image, so all four always agree.
import { z } from "zod";
import { isFuel, isTransmission } from "@/lib/cars";
import { CHECKLIST_GROUPS, type ChecklistGroupKey, type ChecklistKey } from "@/lib/checklist";
import { formatDate, formatDateTime, formatInrShort, formatTimestamp, carTitle, isPastDate } from "@/lib/format";
import { adjustedRange, type Comparable } from "@/lib/price/estimate";
import { FEATURE_GROUPS, type CarSpecs, type FeatureGroup, type SpecsSource } from "@/lib/specs/schema";
import { ANGLES, isAngleKey, type AngleKey } from "@/lib/photos/angles";
import { conditionScore, formatScore, scoreBand, type ScoreBand } from "@/lib/score";
import { en, type Strings } from "@/lib/strings";
import type { CarRow, ChecklistResult, FindingRow, FindingType, Severity, UserType } from "@/lib/supabase/database.types";
import { displayName } from "@/lib/user-type";

export const REPORT_SECTIONS = ["photos", "findings", "checklist", "documents", "price", "specs"] as const;
export type ReportSection = (typeof REPORT_SECTIONS)[number];

/** Hidden sections sent by the dealer: known names only, no repeats, always in section order. */
export const hiddenSectionsSchema = z
  .array(z.enum(REPORT_SECTIONS))
  .max(REPORT_SECTIONS.length)
  .transform((list) => REPORT_SECTIONS.filter((s) => list.includes(s)));

/** hidden_sections from the database, ignoring anything unknown. */
export function parseHiddenSections(value: readonly string[] | null | undefined): ReportSection[] {
  return REPORT_SECTIONS.filter((s) => value?.includes(s));
}

export type ReportInput = {
  slug: string | null;
  /** The report ID, "TM-2611-04821"; null until the first publish. */
  code: string | null;
  publishedAt: string | null;
  /** The profile that shared the report: a dealer, a car owner or a buyer. */
  dealer: {
    user_type: UserType | null;
    business_name: string | null;
    owner_name: string | null;
    phone: string | null;
    city: string | null;
    address: string | null;
    logoUrl: string | null;
  };
  car: Pick<CarRow, "reg_number" | "make" | "model" | "variant" | "fuel" | "transmission" | "year" | "owners" | "insurance_valid_upto" | "odometer_km" | "status"> & {
    fromRc: boolean;
  };
  /** Photos with a working link; `thumbUrl` is the small copy when there is an up-to-date one. */
  photos: readonly { id: string; angle_key: string; url: string; thumbUrl: string | null; takenAt?: string | null }[];
  findings: readonly Pick<FindingRow, "type" | "location" | "severity" | "note" | "accepted" | "photo_id">[];
  checklist: readonly { item_key: string; result: ChecklistResult; note: string | null }[];
  /** The latest market estimate (Claude + web search), or null if none was run. */
  price: { market_low_inr: number; market_high_inr: number; summary: string | null; comparables: readonly Comparable[]; searched_at: string } | null;
  /** Published specs stored for this car's make, model, variant and year, or null if not looked up. */
  specs?: { model: string; variant: string | null; matched_variant: string | null; year: number; specs: CarSpecs; sources: readonly SpecsSource[]; researched_at: string } | null;
};

export type ReportSpecs = {
  /** "Swift VXI AMT (2019)": what the figures describe. */
  carText: string;
  groups: { key: "engine" | "size" | "safety"; title: string; rows: DetailRow[] }[];
  features: { key: FeatureGroup; title: string; items: string[] }[];
  sources: { title: string; url: string; host: string }[];
  researchedOn: string;
};

export type ReportPrice = {
  /** Adjusted for this car's condition score, e.g. "₹4.6 lakh – ₹5.1 lakh". */
  rangeText: string;
  lowText: string;
  highText: string;
  /** The market range before the condition adjustment. */
  marketRangeText: string;
  /** e.g. "+2%" or "−4%", or null when the score matches an average car. */
  adjustmentText: string | null;
  /** false until the inspection is finished: a draft's score means nothing yet, so the range isn't adjusted. */
  adjusted: boolean;
  summary: string | null;
  comparables: { title: string; url: string; host: string; priceText: string | null; detail: string | null }[];
  searchedOn: string;
};

export type DetailRow = { label: string; value: string; warn?: boolean };
export type ReportPhoto = { key: AngleKey; label: string; url: string; thumbUrl: string; /** "29 Oct 2026, 2:14 pm" (upload time). */ takenAt: string | null };
export type ReportFinding = {
  type: FindingType;
  typeLabel: string;
  severity: Severity;
  severityLabel: string;
  location: string | null;
  note: string | null;
  photoLabel: string | null;
  /** The photo the damage was seen in, so a red flag can show its evidence. */
  photoKey: AngleKey | null;
};
export type ReportCheckItem = { key: ChecklistKey; label: string; result: ChecklistResult; resultLabel: string; note: string | null };
export type ReportCheckGroup = { key: ChecklistGroupKey; label: string; items: ReportCheckItem[] };

export type ReportView = {
  slug: string | null;
  /** The report ID shown in mono, "TM-2611-04821"; null until the first publish. */
  code: string | null;
  /** "19 Oct 2026", or null before the first publish. */
  publishedOn: string | null;
  /** Date and 24-hour time for the printed report's header: "9 Nov 2026 · 11:42". */
  publishedStamp: string | null;
  /**
   * Whoever shared the report. `name` is a dealer's business name, otherwise the person's name, and
   * `ownerName` is set only when it differs from `name`. Address and logo are for dealers only.
   */
  dealer: {
    userType: UserType;
    name: string;
    ownerName: string | null;
    city: string | null;
    address: string | null;
    phone: string | null;
    logoUrl: string | null;
  };
  car: {
    regNumber: string;
    title: string;
    details: DetailRow[];
    /** The one-line facts under the car's name: fuel, transmission, odometer (a reading, set in mono), owners. */
    facts: { text: string; reading?: boolean }[];
  };
  score: number;
  /** Always one decimal, e.g. "8.0". */
  scoreText: string;
  band: ScoreBand;
  hidden: ReportSection[];
  /** Each section is null when the dealer has hidden it. */
  photos: ReportPhoto[] | null;
  findings: ReportFinding[] | null;
  checklist: { groups: ReportCheckGroup[]; counts: Record<ChecklistResult, number> } | null;
  documents: { rows: DetailRow[]; items: ReportCheckItem[] } | null;
  price: ReportPrice | null;
  specs: ReportSpecs | null;
};

const SEVERITY_RANK: Record<Severity, number> = { major: 0, moderate: 1, minor: 2 };
const ANGLE_ORDER = new Map<string, number>(ANGLES.map((a, i) => [a.key, i]));


function checkItem(t: Strings, key: ChecklistKey, row: ReportInput["checklist"][number]): ReportCheckItem {
  return { key, label: t.checklist.items[key].label, result: row.result, resultLabel: t.checklist.results[row.result], note: row.note || null };
}

/**
 * Builds the full report and then drops the hidden sections. The score always counts every accepted
 * note and checklist answer, hidden or not. Notes the dealer hasn't accepted never appear.
 */
/** `t` picks the language; the PDF and share image always use English. */
export function buildReportView(input: ReportInput, hidden: readonly ReportSection[] = [], now = new Date(), t: Strings = en): ReportView {
  const { car, dealer } = input;
  // Everyone who signed up before user types existed was a dealer.
  const userType = dealer.user_type ?? "dealer";
  const isDealer = userType === "dealer";
  const name = displayName({ ...dealer, user_type: userType });

  const photos: ReportPhoto[] = input.photos
    .filter((p): p is typeof p & { angle_key: AngleKey } => isAngleKey(p.angle_key))
    .sort((a, b) => ANGLE_ORDER.get(a.angle_key)! - ANGLE_ORDER.get(b.angle_key)!)
    .map((p) => ({ key: p.angle_key, label: t.photos.angles[p.angle_key].label, url: p.url, thumbUrl: p.thumbUrl ?? p.url, takenAt: p.takenAt ? formatTimestamp(p.takenAt) : null }));

  const angleByPhotoId = new Map(input.photos.map((p) => [p.id, p.angle_key]));
  const photoRank = (photoId: string | null) => ANGLE_ORDER.get(angleByPhotoId.get(photoId ?? "") ?? "") ?? ANGLES.length;
  const accepted = input.findings.filter((f) => f.accepted);
  const findings: ReportFinding[] = [...accepted]
    .sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] || photoRank(a.photo_id) - photoRank(b.photo_id))
    .map((f) => {
      const angle = angleByPhotoId.get(f.photo_id ?? "");
      return {
        type: f.type,
        typeLabel: t.findings.types[f.type],
        severity: f.severity,
        severityLabel: t.findings.severities[f.severity],
        location: f.location || null,
        note: f.note || null,
        photoLabel: angle && isAngleKey(angle) ? t.photos.angles[angle].label : null,
        photoKey: angle && isAngleKey(angle) ? angle : null,
      };
    });

  const answers = new Map(input.checklist.map((c) => [c.item_key, c]));
  const groupItems = (keys: readonly ChecklistKey[]) =>
    keys.flatMap((key) => {
      const row = answers.get(key);
      return row ? [checkItem(t, key, row)] : [];
    });
  const groups: ReportCheckGroup[] = CHECKLIST_GROUPS.filter((g) => g.key !== "documents")
    .map((g) => ({ key: g.key, label: t.checklist.groups[g.key], items: groupItems(g.items) }))
    .filter((g) => g.items.length > 0);
  const counts: Record<ChecklistResult, number> = { ok: 0, attention: 0, fail: 0, na: 0 };
  for (const g of groups) for (const item of g.items) counts[item.result]++;

  const documentKeys = CHECKLIST_GROUPS.find((g) => g.key === "documents")?.items ?? [];
  const insuranceExpired = car.insurance_valid_upto ? isPastDate(car.insurance_valid_upto, now) : false;
  const documentRows: DetailRow[] = [{ label: t.publicReport.rcSource, value: car.fromRc ? t.publicReport.rcVerified : t.publicReport.rcManual[userType] }];
  if (car.insurance_valid_upto) {
    documentRows.push({
      label: t.publicReport.insurance,
      value: `${formatDate(car.insurance_valid_upto)}${insuranceExpired ? ` (${t.publicReport.expired})` : ""}`,
      warn: insuranceExpired,
    });
  }

  const detailCandidates: { label: string; value: string | null }[] = [
    { label: t.cars.fuel, value: isFuel(car.fuel) ? t.cars.fuels[car.fuel] : car.fuel },
    { label: t.cars.transmission, value: isTransmission(car.transmission) ? t.cars.transmissions[car.transmission] : car.transmission },
    { label: t.cars.year, value: car.year?.toString() ?? null },
    { label: t.cars.owners, value: car.owners ? t.cars.ownerOrdinal(car.owners) : null },
    { label: t.car.odometer, value: car.odometer_km !== null ? t.car.km(car.odometer_km) : null },
  ];
  const details = detailCandidates.filter((row): row is DetailRow => Boolean(row.value));
  const facts = [
    { text: isFuel(car.fuel) ? t.cars.fuels[car.fuel] : car.fuel },
    { text: isTransmission(car.transmission) ? t.cars.transmissions[car.transmission] : car.transmission },
    { text: car.odometer_km !== null ? t.car.km(car.odometer_km) : null, reading: true },
    { text: car.owners ? t.cars.ownerOrdinal(car.owners) : null },
  ].filter((f): f is { text: string; reading?: boolean } => Boolean(f.text));

  const score = conditionScore({ findings: input.findings, checklist: input.checklist });
  const price = input.price ? buildPrice(t, input.price, score, car.status !== "draft") : null;
  const specs = input.specs ? buildSpecs(t, input.specs) : null;

  const full: ReportView = {
    slug: input.slug,
    code: input.code,
    publishedOn: input.publishedAt ? formatDateTime(input.publishedAt) : null,
    publishedStamp: input.publishedAt ? formatTimestamp(input.publishedAt).replace(", ", " · ") : null,
    dealer: {
      userType,
      name,
      ownerName: dealer.owner_name && dealer.owner_name !== name ? dealer.owner_name : null,
      city: dealer.city,
      address: isDealer ? dealer.address : null,
      phone: dealer.phone,
      logoUrl: isDealer ? dealer.logoUrl : null,
    },
    car: { regNumber: car.reg_number, title: carTitle(car), details, facts },
    score,
    scoreText: formatScore(score),
    band: scoreBand(score),
    hidden: [],
    photos,
    findings,
    checklist: { groups, counts },
    documents: { rows: documentRows, items: groupItems(documentKeys) },
    price,
    specs,
  };
  return applyHidden(full, hidden);
}

/** Drops hidden sections. Used on the server for buyers, and in the browser for the live preview. */
export function applyHidden(view: ReportView, hidden: readonly ReportSection[]): ReportView {
  const isHidden = (s: ReportSection) => hidden.includes(s);
  return {
    ...view,
    hidden: REPORT_SECTIONS.filter(isHidden),
    photos: isHidden("photos") ? null : view.photos,
    findings: isHidden("findings") ? null : view.findings,
    checklist: isHidden("checklist") ? null : view.checklist,
    documents: isHidden("documents") ? null : view.documents,
    price: isHidden("price") ? null : view.price,
    specs: isHidden("specs") ? null : view.specs,
  };
}

/** Every checklist answer the report shows, the document checks included. */
export function shownChecks(view: ReportView): ReportCheckItem[] {
  return [...(view.checklist?.groups.flatMap((g) => g.items) ?? []), ...(view.documents?.items ?? [])];
}

/** Counts across every shown answer, so a summary can never leave out a document "Problem". */
export function checkCounts(view: ReportView): Record<ChecklistResult, number> {
  const counts: Record<ChecklistResult, number> = { ok: 0, attention: 0, fail: 0, na: 0 };
  for (const item of shownChecks(view)) counts[item.result]++;
  return counts;
}

/**
 * What a buyer must see before the score (brand rule): major damage and failed checks in red, then
 * checks that need attention in amber. Only from sections the reader can see.
 */
export type ReportFlag = {
  key: string;
  tone: "fail" | "attention";
  title: string;
  body: string | null;
  /** Evidence: the photo the damage was seen in. */
  photoKey: AngleKey | null;
  /** For a checklist flag with no note: the rating word, so the flag still states a fact. */
  rated: string | null;
};

export function redFlags(view: ReportView): ReportFlag[] {
  const findings = (view.findings ?? [])
    .filter((f) => f.severity === "major")
    .map((f, i) => ({ key: `f${i}`, tone: "fail" as const, title: [f.typeLabel, f.location].filter(Boolean).join(" · "), body: f.note, photoKey: f.photoKey, rated: null }));
  const checks = shownChecks(view);
  const flag = (result: "fail" | "attention") =>
    checks.filter((item) => item.result === result).map((item) => ({ key: `c${item.key}`, tone: result, title: item.label, body: item.note, photoKey: null, rated: item.resultLabel }));
  return [...findings, ...flag("fail"), ...flag("attention")];
}

/** Address and city on one line, without saying the city twice when the address already ends with it. */
export function dealerPlace(dealer: { address: string | null; city: string | null }) {
  const { address, city } = dealer;
  if (address && city && address.toLowerCase().includes(city.toLowerCase())) return address;
  return [address, city].filter(Boolean).join(", ");
}

/**
 * Hides the middle of a registration number for anyone but the owner: MH12AB1234 -> MH12AB••34
 * (brand book, ReportHeader). Enough is left to tell cars apart; the full number stays with the owner.
 */
export function maskReg(reg: string) {
  return reg.length >= 6 ? `${reg.slice(0, -4)}••${reg.slice(-2)}` : reg;
}

/** The report as anyone with the link sees it: the public page, the PDF and the link preview. */
export function forPublic(view: ReportView): ReportView {
  return { ...view, car: { ...view.car, regNumber: maskReg(view.car.regNumber) } };
}

/** The answers a buyer most needs to see, named: what needs attention and what failed. */
export function flaggedChecks(view: ReportView): { attention: string[]; fail: string[] } {
  const items = shownChecks(view);
  return { attention: items.filter((i) => i.result === "attention").map((i) => i.label), fail: items.filter((i) => i.result === "fail").map((i) => i.label) };
}

/** The short summary used in the link preview and page description, e.g. ["20 photos.", "3 damage notes."]. */
export function summaryParts(view: ReportView, t: Strings = en): string[] {
  const s = t.publicReport.summary;
  const parts: string[] = [];
  if (view.photos?.length) parts.push(s.photos(view.photos.length));
  if (view.findings) parts.push(s.findings(view.findings.length));
  if (shownChecks(view).length > 0) {
    const c = checkCounts(view);
    parts.push(s.checklist(t.publicReport.checklistSummary(c.ok, c.attention, c.fail)));
  }
  return parts;
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** The estimate as shown: market range adjusted for the live condition score. */
function buildPrice(t: Strings, p: NonNullable<ReportInput["price"]>, score: number, adjust: boolean): ReportPrice {
  const { low, high, factor } = adjust ? adjustedRange(p.market_low_inr, p.market_high_inr, score) : { low: p.market_low_inr, high: p.market_high_inr, factor: 1 };
  const pct = Math.round((factor - 1) * 100);
  const range = (a: number, b: number) => (a === b ? formatInrShort(a) : `${formatInrShort(a)} – ${formatInrShort(b)}`);
  return {
    rangeText: range(low, high),
    lowText: formatInrShort(low),
    highText: formatInrShort(high),
    marketRangeText: range(p.market_low_inr, p.market_high_inr),
    adjustmentText: pct === 0 ? null : `${pct > 0 ? "+" : "−"}${Math.abs(pct)}%`,
    adjusted: adjust,
    summary: p.summary || null,
    comparables: p.comparables.map((c) => ({
      title: c.title,
      url: c.url,
      host: hostOf(c.url),
      priceText: c.price_inr ? formatInrShort(c.price_inr) : null,
      detail: [c.year?.toString(), c.km !== null ? t.car.km(c.km) : null].filter(Boolean).join(" · ") || null,
    })),
    searchedOn: formatDateTime(p.searched_at),
  };
}

const num = (n: number) => n.toLocaleString("en-IN");

/** The stored specs as rows and lists; anything the sources didn't state is left out. */
function buildSpecs(t: Strings, input: NonNullable<ReportInput["specs"]>): ReportSpecs | null {
  const r = t.publicReport.specs.rows;
  const { specs } = input;
  const e = specs.engine;
  const d = specs.dimensions;
  const row = (label: string, value: string | number | null, unit = ""): DetailRow | null =>
    value === null || value === "" ? null : { label, value: typeof value === "number" ? `${num(value)}${unit}` : value };
  const rows = (list: (DetailRow | null)[]) => list.filter((x): x is DetailRow => x !== null);

  const engineText = e.displacement_cc || e.cylinders ? t.publicReport.specs.engineText(e.displacement_cc ? num(e.displacement_cc) : null, e.cylinders) : null;
  const groups: ReportSpecs["groups"] = [
    {
      key: "engine" as const,
      title: t.publicReport.specs.groups.engine,
      rows: rows([
        row(r.engine, engineText),
        row(r.power, e.power_text),
        row(r.torque, e.torque_text),
        row(r.gearbox, specs.transmission_text),
        row(r.drivetrain, specs.drivetrain),
        row(r.mileage, specs.mileage_text),
        row(r.battery, specs.battery_kwh, " kWh"),
        row(r.range, specs.range_text),
      ]),
    },
    {
      key: "size" as const,
      title: t.publicReport.specs.groups.size,
      rows: rows([
        row(r.length, d.length_mm, " mm"),
        row(r.width, d.width_mm, " mm"),
        row(r.height, d.height_mm, " mm"),
        row(r.wheelbase, d.wheelbase_mm, " mm"),
        row(r.groundClearance, d.ground_clearance_mm, " mm"),
        row(r.boot, d.boot_litres, " L"),
        row(r.fuelTank, d.fuel_tank_litres, " L"),
        row(r.kerbWeight, d.kerb_weight_kg, " kg"),
        row(r.seats, specs.seats),
        row(r.tyres, specs.tyre_size),
      ]),
    },
    {
      key: "safety" as const,
      title: t.publicReport.specs.groups.safety,
      rows: rows([row(r.airbags, specs.airbags), row(r.crashTest, specs.safety_rating)]),
    },
  ].filter((g) => g.rows.length > 0);
  const features = FEATURE_GROUPS.map((key) => ({ key, title: t.publicReport.specs.features[key], items: specs.features[key] })).filter((f) => f.items.length > 0);
  if (groups.length === 0 && features.length === 0) return null;

  const variant = input.matched_variant ?? input.variant;
  return {
    carText: `${[input.model, variant].filter(Boolean).join(" ")} (${input.year})`,
    groups,
    features,
    sources: input.sources.map((s) => ({ title: s.title, url: s.url, host: hostOf(s.url) })),
    researchedOn: formatDateTime(input.researched_at),
  };
}
