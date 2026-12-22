// Brochure specs: the shape Claude submits, its validation, and the key specs are cached under.
// Pure functions, unit-tested; the report page, the preview and the PDF all read through here.
import { z } from "zod";
import { findMake, findModel, nameKey } from "@/lib/catalogue";

const int = (description: string) => ({ type: ["integer", "null"], description });
const text = (description: string) => ({ type: ["string", "null"], description });
const list = (description: string) => ({ type: "array", items: { type: "string" }, description });

export const FEATURE_GROUPS = ["safety", "comfort", "infotainment", "exterior"] as const;
export type FeatureGroup = (typeof FEATURE_GROUPS)[number];

/** JSON schema for the submit_car_specs tool (strict tool use: every field required, no extras). */
export const SUBMIT_SPECS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["found", "matched_variant", "engine", "transmission_text", "drivetrain", "mileage_text", "battery_kwh", "range_text", "dimensions", "seats", "tyre_size", "airbags", "safety_rating", "features", "sources"],
  properties: {
    found: { type: "boolean", description: "false if no reliable published specs were found for this model and year." },
    matched_variant: text("The variant name exactly as the sources give it, e.g. \"VXI AMT\". null if specs are for the model in general."),
    engine: {
      type: "object",
      additionalProperties: false,
      required: ["displacement_cc", "cylinders", "power_text", "torque_text"],
      properties: {
        displacement_cc: int("Engine size in cc. null for electric cars."),
        cylinders: int("Number of cylinders. null for electric cars."),
        power_text: text("Maximum power as published, e.g. \"89 bhp @ 6000 rpm\" or \"82 kW\"."),
        torque_text: text("Maximum torque as published, e.g. \"113 Nm @ 4400 rpm\"."),
      },
    },
    transmission_text: text("Gearbox as published, e.g. \"5-speed manual\", \"6-speed torque converter automatic\", \"CVT\"."),
    drivetrain: text("FWD, RWD, AWD or 4WD."),
    mileage_text: text("Certified (ARAI) fuel economy as published, e.g. \"22.4 km/l\". null for electric cars."),
    battery_kwh: { type: ["number", "null"], description: "Usable battery capacity in kWh. Electric and plug-in cars only." },
    range_text: text("Certified (MIDC/ARAI) range as published, e.g. \"465 km (MIDC)\". Electric cars only."),
    dimensions: {
      type: "object",
      additionalProperties: false,
      required: ["length_mm", "width_mm", "height_mm", "wheelbase_mm", "ground_clearance_mm", "boot_litres", "fuel_tank_litres", "kerb_weight_kg"],
      properties: {
        length_mm: int("Length in mm."),
        width_mm: int("Width in mm."),
        height_mm: int("Height in mm."),
        wheelbase_mm: int("Wheelbase in mm."),
        ground_clearance_mm: int("Ground clearance in mm."),
        boot_litres: int("Boot space in litres."),
        fuel_tank_litres: int("Fuel tank in litres. null for electric cars."),
        kerb_weight_kg: int("Kerb weight in kg."),
      },
    },
    seats: int("Number of seats."),
    tyre_size: text("Tyre size as published, e.g. \"185/65 R15\"."),
    airbags: int("Number of airbags on this variant."),
    safety_rating: text("Crash test result with the programme and year, e.g. \"Global NCAP: 4 stars adult (2022)\". null if not tested."),
    features: {
      type: "object",
      additionalProperties: false,
      required: [...FEATURE_GROUPS],
      properties: {
        safety: list("Safety features on this variant: ABS with EBD, ESP, rear parking sensors, ISOFIX. Short names, up to 15."),
        comfort: list("Comfort and convenience: automatic climate control, keyless entry, push-button start, rear AC vents. Up to 15."),
        infotainment: list("Screen size, Android Auto, Apple CarPlay, speakers, connected-car app. Up to 15."),
        exterior: list("Alloy wheels and size, LED headlamps, sunroof, roof rails. Up to 15."),
      },
    },
    sources: {
      type: "array",
      description: "The spec pages or brochures used, copied exactly from the search or fetch results. Up to 5.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "url"],
        properties: { title: { type: "string" }, url: { type: "string", description: "Exact URL from a search or fetch result." } },
      },
    },
  },
} as const;

const shortText = z.string().trim().min(1).max(120);
const nullableText = z.preprocess((v) => (typeof v === "string" && !v.trim() ? null : v), shortText.nullable());
/** A measurement in range, else null: a stray 0 or a typo never reaches the report. */
const measure = (min: number, max: number) => z.number().nullable().transform((n) => (n !== null && Number.isFinite(n) && n >= min && n <= max ? Math.round(n) : null));
const featureList = z
  .array(z.string())
  .transform((items) => [...new Set(items.map((i) => i.trim().replace(/\s+/g, " ")).filter((i) => i.length > 0 && i.length <= 80))].slice(0, 15));

export const specsSourceSchema = z.object({ title: z.string().trim().min(1).max(200), url: z.url({ protocol: /^https?$/ }) });
export type SpecsSource = z.infer<typeof specsSourceSchema>;

/** The stored specs (everything but `found` and `sources`). Also used to re-check rows on the way out. */
export const carSpecsSchema = z.object({
  engine: z.object({
    displacement_cc: measure(500, 8000),
    cylinders: measure(1, 16),
    power_text: nullableText,
    torque_text: nullableText,
  }),
  transmission_text: nullableText,
  drivetrain: nullableText,
  mileage_text: nullableText,
  battery_kwh: z
    .number()
    .nullable()
    .transform((n) => (n !== null && n >= 5 && n <= 250 ? Math.round(n * 10) / 10 : null)),
  range_text: nullableText,
  dimensions: z.object({
    length_mm: measure(2500, 6500),
    width_mm: measure(1300, 2500),
    height_mm: measure(1000, 2500),
    wheelbase_mm: measure(1800, 4000),
    ground_clearance_mm: measure(80, 400),
    boot_litres: measure(20, 3000),
    fuel_tank_litres: measure(10, 200),
    kerb_weight_kg: measure(400, 4000),
  }),
  seats: measure(2, 10),
  tyre_size: nullableText,
  airbags: measure(0, 12),
  safety_rating: nullableText,
  features: z.object({ safety: featureList, comfort: featureList, infotainment: featureList, exterior: featureList }),
});
export type CarSpecs = z.infer<typeof carSpecsSchema>;

export const submittedSpecsSchema = carSpecsSchema.extend({
  found: z.boolean(),
  matched_variant: nullableText,
  sources: z.array(specsSourceSchema).max(10),
});
export type SubmittedSpecs = z.infer<typeof submittedSpecsSchema>;

/** How many facts the specs hold. Too few, and the lookup counts as not found. */
export function specsFactCount(specs: CarSpecs) {
  const values = [
    ...Object.values(specs.engine),
    specs.transmission_text,
    specs.drivetrain,
    specs.mileage_text,
    specs.battery_kwh,
    specs.range_text,
    ...Object.values(specs.dimensions),
    specs.seats,
    specs.tyre_size,
    specs.airbags,
    specs.safety_rating,
  ];
  const features = FEATURE_GROUPS.reduce((n, g) => n + specs.features[g].length, 0);
  return values.filter((v) => v !== null).length + features;
}

/** Keeps only sources whose URL really appeared in the search or fetch results, so links are never invented. */
export function verifiedSources(sources: readonly SpecsSource[], seenUrls: ReadonlySet<string>, max = 5): SpecsSource[] {
  const norm = (u: string) => u.replace(/#.*$/, "").replace(/\/+$/, "");
  const seen = new Set([...seenUrls].map(norm));
  const out: SpecsSource[] = [];
  for (const s of sources) if (seen.has(norm(s.url)) && !out.some((o) => norm(o.url) === norm(s.url))) out.push(s);
  return out.slice(0, max);
}

export type SpecsCar = { make: string; model: string; variant: string | null; year: number; fuel: string | null; transmission: string | null };

/**
 * The cache key for a car's specs: make, model, variant, year, fuel and gearbox, in the catalogue's
 * spelling when it knows the car, so "Swift Dzire" and "Dzire" share one entry.
 */
export function specKey(car: SpecsCar) {
  const make = findMake(car.make);
  const model = findModel(make, car.model);
  return [nameKey(make?.name ?? car.make), nameKey(model?.name ?? car.model), nameKey(car.variant ?? ""), String(car.year), car.fuel ?? "", car.transmission ?? ""].join("|");
}
