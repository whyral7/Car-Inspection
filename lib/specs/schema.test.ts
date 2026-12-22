import { describe, expect, it } from "vitest";
import { SUBMIT_SPECS_SCHEMA, carSpecsSchema, specKey, specsFactCount, submittedSpecsSchema, verifiedSources } from "./schema";

const submitted = {
  found: true,
  matched_variant: "VXI AMT",
  engine: { displacement_cc: 1197, cylinders: 4, power_text: "89 bhp @ 6000 rpm", torque_text: "113 Nm @ 4400 rpm" },
  transmission_text: "5-speed AMT",
  drivetrain: "FWD",
  mileage_text: "22.56 km/l",
  battery_kwh: null,
  range_text: null,
  dimensions: { length_mm: 3845, width_mm: 1735, height_mm: 1530, wheelbase_mm: 2450, ground_clearance_mm: 163, boot_litres: 268, fuel_tank_litres: 37, kerb_weight_kg: 890 },
  seats: 5,
  tyre_size: "165/80 R14",
  airbags: 2,
  safety_rating: "Global NCAP: 2 stars adult (2021)",
  features: {
    safety: ["ABS with EBD", "Rear parking sensors", "ABS with EBD", " "],
    comfort: ["Manual AC", "Power windows (front and rear)"],
    infotainment: ["7-inch touchscreen", "Android Auto", "Apple CarPlay"],
    exterior: ["Body-coloured bumpers"],
  },
  sources: [
    { title: "Swift VXI AMT specs", url: "https://www.example-specs.in/maruti/swift/vxi-amt" },
    { title: "Made up", url: "https://invented.example/swift" },
  ],
};

describe("submitted specs", () => {
  it("parses a full submission and tidies feature lists", () => {
    const parsed = submittedSpecsSchema.parse(submitted);
    expect(parsed.engine.displacement_cc).toBe(1197);
    expect(parsed.features.safety).toEqual(["ABS with EBD", "Rear parking sensors"]);
  });

  it("drops measurements outside sane ranges instead of failing", () => {
    const parsed = submittedSpecsSchema.parse({ ...submitted, dimensions: { ...submitted.dimensions, length_mm: 0, boot_litres: 26800 }, airbags: 40 });
    expect(parsed.dimensions.length_mm).toBeNull();
    expect(parsed.dimensions.boot_litres).toBeNull();
    expect(parsed.airbags).toBeNull();
  });

  it("turns blank text into null", () => {
    expect(submittedSpecsSchema.parse({ ...submitted, tyre_size: "  " }).tyre_size).toBeNull();
  });

  it("counts facts", () => {
    const parsed = submittedSpecsSchema.parse(submitted);
    expect(specsFactCount(parsed)).toBeGreaterThan(20);
    const empty = carSpecsSchema.parse({
      ...submitted,
      engine: { displacement_cc: null, cylinders: null, power_text: null, torque_text: null },
      transmission_text: null,
      drivetrain: null,
      mileage_text: null,
      dimensions: Object.fromEntries(Object.keys(submitted.dimensions).map((k) => [k, null])),
      seats: null,
      tyre_size: null,
      airbags: null,
      safety_rating: null,
      features: { safety: [], comfort: [], infotainment: [], exterior: [] },
    });
    expect(specsFactCount(empty)).toBe(0);
  });

  it("lists every property as required, as strict tool use needs", () => {
    expect([...SUBMIT_SPECS_SCHEMA.required].sort()).toEqual(Object.keys(SUBMIT_SPECS_SCHEMA.properties).sort());
    for (const nested of [SUBMIT_SPECS_SCHEMA.properties.engine, SUBMIT_SPECS_SCHEMA.properties.dimensions, SUBMIT_SPECS_SCHEMA.properties.features]) {
      expect([...nested.required].sort()).toEqual(Object.keys(nested.properties).sort());
    }
  });
});

describe("verifiedSources", () => {
  it("keeps only links seen in the results, once each", () => {
    const seen = new Set(["https://www.example-specs.in/maruti/swift/vxi-amt/"]);
    const out = verifiedSources([...submitted.sources, submitted.sources[0]], seen);
    expect(out.map((s) => s.url)).toEqual(["https://www.example-specs.in/maruti/swift/vxi-amt"]);
  });
});

describe("specKey", () => {
  const base = { make: "Maruti Suzuki", model: "Dzire", variant: "VXI", year: 2019, fuel: "petrol", transmission: "manual" };

  it("is the same for catalogue aliases and spelling", () => {
    expect(specKey({ ...base, make: "maruti", model: "Swift Dzire", variant: "vxi" })).toBe(specKey(base));
  });

  it("changes with year, fuel, gearbox and variant", () => {
    const k = specKey(base);
    expect(specKey({ ...base, year: 2020 })).not.toBe(k);
    expect(specKey({ ...base, fuel: "petrol_cng" })).not.toBe(k);
    expect(specKey({ ...base, transmission: "automatic" })).not.toBe(k);
    expect(specKey({ ...base, variant: "ZXI" })).not.toBe(k);
    expect(specKey({ ...base, variant: null })).not.toBe(k);
  });

  it("works for cars the catalogue doesn't know", () => {
    expect(specKey({ ...base, make: "Ashok Leyland", model: "Stile", variant: null })).toBe("ASHOKLEYLAND|STILE||2019|petrol|manual");
  });
});
