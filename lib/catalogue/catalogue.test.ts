import { describe, expect, it } from "vitest";
import { FUELS, MIN_CAR_YEAR, TRANSMISSIONS } from "@/lib/cars";
import { CATALOGUE, findMake, findModel, findVariant, impliedSpecs, makesInText, matchRc, nameKey, searchMakes, searchModels, soldInYear, splitRcModel } from ".";

describe("catalogue data", () => {
  it("has unique make names and aliases", () => {
    // Spellings that only differ in case or punctuation count once.
    const keys = CATALOGUE.flatMap((m) => [...new Set([m.name, ...m.aliases].map(nameKey))]);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("has unique model names and aliases within each make", () => {
    for (const make of CATALOGUE) {
      const keys = make.models.flatMap((m) => [...new Set([m.name, ...(m.aliases ?? [])].map(nameKey))]);
      expect(new Set(keys).size, make.name).toBe(keys.length);
    }
  });

  it("has sane years, fuels, gearboxes and variants", () => {
    const thisYear = new Date().getFullYear();
    for (const make of CATALOGUE) {
      expect(make.models.length, make.name).toBeGreaterThan(0);
      for (const m of make.models) {
        const label = `${make.name} ${m.name}`;
        expect(m.from, label).toBeGreaterThanOrEqual(1950);
        expect(m.from, label).toBeLessThanOrEqual(thisYear + 1);
        if (m.to !== null) expect(m.to, label).toBeGreaterThanOrEqual(m.from);
        // Cars that left the market before our earliest year can't be added, so they shouldn't be listed.
        expect(m.to ?? thisYear, label).toBeGreaterThanOrEqual(MIN_CAR_YEAR);
        expect(m.fuels.length, label).toBeGreaterThan(0);
        expect(m.fuels.every((f) => (FUELS as readonly string[]).includes(f)), label).toBe(true);
        expect(m.transmissions.length, label).toBeGreaterThan(0);
        expect(m.transmissions.every((t) => (TRANSMISSIONS as readonly string[]).includes(t)), label).toBe(true);
        const variants = m.variants.map(nameKey);
        expect(new Set(variants).size, label).toBe(variants.length);
        // Names fit the car form's 60-character fields.
        for (const text of [m.name, ...m.variants]) expect(text.length, label).toBeLessThanOrEqual(60);
      }
    }
  });

  it("lists electric cars as automatic only", () => {
    for (const make of CATALOGUE) for (const m of make.models) if (m.fuels.length === 1 && m.fuels[0] === "electric") expect(m.transmissions, m.name).toEqual(["automatic"]);
  });
});

describe("lookups", () => {
  it("finds makes and models by name or alias, ignoring case and punctuation", () => {
    expect(findMake("maruti")?.name).toBe("Maruti Suzuki");
    expect(findMake("Citroen")?.name).toBe("Citroën");
    expect(findMake("Ashok Leyland")).toBeNull();
    const maruti = findMake("Maruti Suzuki");
    expect(findModel(maruti, "wagonr")?.name).toBe("Wagon R");
    expect(findModel(maruti, "Swift Dzire")?.name).toBe("Dzire");
    expect(findModel(maruti, "Nexon")).toBeNull();
  });

  it("finds a variant's catalogue spelling", () => {
    const swift = findModel(findMake("Maruti Suzuki"), "Swift");
    expect(findVariant(swift, "zxi+")).toBe("ZXI Plus");
    expect(findVariant(swift, "VXI")).toBe("VXI");
    expect(findVariant(swift, "Sport")).toBeNull();
  });

  it("searches makes by prefix first, then by contained text", () => {
    expect(searchMakes("")[0].name).toBe("Maruti Suzuki");
    expect(searchMakes("hy")[0].name).toBe("Hyundai");
    expect(searchMakes("rover").map((m) => m.name)).toContain("Land Rover");
  });

  it("puts models on sale before discontinued ones", () => {
    const { current, past } = searchModels(findMake("Hyundai")!, "");
    expect(current.every((m) => m.to === null)).toBe(true);
    expect(past.every((m) => m.to !== null)).toBe(true);
    expect(current.map((m) => m.name)).toContain("Creta");
    expect(past.map((m) => m.name)).toContain("Santro");
  });

  it("knows roughly when a model was sold", () => {
    const nano = findModel(findMake("Tata"), "Nano")!;
    expect(soldInYear(nano, 2012)).toBe(true);
    expect(soldInYear(nano, 2007)).toBe(true);
    expect(soldInYear(nano, 2022)).toBe(false);
  });
});

describe("impliedSpecs", () => {
  it("fills fuel and gearbox only when the model leaves one choice", () => {
    expect(impliedSpecs(findModel(findMake("Tata"), "Nexon EV"))).toEqual({ fuel: "electric", transmission: "automatic" });
    expect(impliedSpecs(findModel(findMake("Maruti Suzuki"), "Swift"))).toEqual({ fuel: null, transmission: null });
    expect(impliedSpecs(findModel(findMake("Mahindra"), "Bolero"))).toEqual({ fuel: "diesel", transmission: "manual" });
  });

  it("reads AMT, CVT and CNG from the variant name", () => {
    const swift = findModel(findMake("Maruti Suzuki"), "Swift");
    expect(impliedSpecs(swift, "VXI AMT")).toEqual({ fuel: null, transmission: "automatic" });
    expect(impliedSpecs(swift, "VXI CNG")).toEqual({ fuel: "petrol_cng", transmission: null });
    expect(impliedSpecs(null, "1.5 CVT")).toEqual({ fuel: null, transmission: "automatic" });
  });
});

describe("RC text", () => {
  const maruti = findMake("Maruti Suzuki");

  it("splits the RC's model text into model and variant", () => {
    expect(splitRcModel(maruti, "SWIFT VXI")).toMatchObject({ model: { name: "Swift" }, variant: "VXI" });
    expect(splitRcModel(maruti, "NEW SWIFT DZIRE VDI")).toMatchObject({ model: { name: "Dzire" }, variant: "VDI" });
    expect(splitRcModel(maruti, "WAGONR VXI AMT")).toMatchObject({ model: { name: "Wagon R" }, variant: "VXI" });
    expect(splitRcModel(maruti, "WAGON R ZXI+")).toMatchObject({ model: { name: "Wagon R" }, variant: "ZXI Plus" });
    expect(splitRcModel(maruti, "MARUTI ALTO K10 VXI")).toMatchObject({ model: { name: "Alto K10" }, variant: "VXI" });
    expect(splitRcModel(maruti, "VITARA BREZZA ZDI+")).toMatchObject({ model: { name: "Brezza" }, variant: "ZDI Plus" });
    expect(splitRcModel(findMake("Hyundai"), "CRETA 1.6 SX(O)")).toMatchObject({ model: { name: "Creta" }, variant: "SX (O)" });
  });

  it("keeps the rest as the variant when it isn't a listed trim", () => {
    expect(splitRcModel(findMake("Toyota"), "INNOVA CRYSTA 2.4 7STR")).toMatchObject({ model: { name: "Innova Crysta" }, variant: "2.4 7STR" });
    expect(splitRcModel(maruti, "SWIFT")).toMatchObject({ model: { name: "Swift" }, variant: null });
  });

  it("doesn't take a longer model name for a shorter one", () => {
    expect(splitRcModel(findMake("Mahindra"), "SCORPIO NEW S11")).toMatchObject({ model: { name: "Scorpio" } });
    expect(splitRcModel(findMake("Mahindra"), "SCORPIO N Z8")).toMatchObject({ model: { name: "Scorpio-N" }, variant: "Z8" });
    expect(splitRcModel(maruti, "SWIFTY")).toBeNull();
  });

  it("finds the make in the maker text, including joint makers", () => {
    expect(makesInText("MARUTI SUZUKI INDIA LTD").map((m) => m.name)).toEqual(["Maruti Suzuki"]);
    expect(makesInText("TATA MOTORS PASSENGER VEHICLES LTD").map((m) => m.name)).toEqual(["Tata"]);
    expect(makesInText("MAHINDRA & MAHINDRA LTD").map((m) => m.name)).toEqual(["Mahindra"]);
    expect(makesInText("SKODA AUTO VOLKSWAGEN INDIA PVT LTD").map((m) => m.name)).toEqual(["Skoda", "Volkswagen"]);
  });

  it("matches a joint maker's car to the right make", () => {
    expect(matchRc("SKODA AUTO VOLKSWAGEN INDIA PVT LTD", "POLO 1.0 TSI GT")).toMatchObject({ make: { name: "Volkswagen" }, model: { name: "Polo" }, variant: "GT" });
    expect(matchRc("SKODA AUTO VOLKSWAGEN INDIA PVT LTD", "KUSHAQ STYLE 1.5")).toMatchObject({ make: { name: "Skoda" }, model: { name: "Kushaq" }, variant: "Style" });
    expect(matchRc("ASHOK LEYLAND LTD", "STILE")).toBeNull();
  });
});

describe("mock RC provider", () => {
  it("only invents cars the catalogue knows, with listed variants", async () => {
    const { mockRcDetails } = await import("@/lib/rc/mock");
    for (let i = 0; i < 300; i++) {
      const d = mockRcDetails(`MH12AB${String(1000 + i)}`);
      const make = findMake(d.make);
      const model = findModel(make, d.model);
      expect(model, `${d.make} ${d.model}`).not.toBeNull();
      expect(findVariant(model, d.variant), `${d.model} ${d.variant}`).toBe(d.variant);
    }
  });
});
