import { describe, expect, it } from "vitest";
import { en } from "@/lib/strings";
import { hi } from "@/lib/strings.hi";
import { codeHelpKey } from "./code-help";
import { dtcCategory, titledCodes } from "./dtc-codes";

describe("codeHelpKey", () => {
  it("explains every powertrain code in our list by its part, not just its system", () => {
    const vague = titledCodes().filter((c) => c[0] === "P" && codeHelpKey(c) === dtcCategory(c));
    expect(vague).toEqual([]);
  });

  it("picks the right part", () => {
    const cases = { P0444: "evap_valve", P0420: "catalyst", P0302: "misfire", P0171: "lean", P0524: "oil_low", P0520: "oil_sensor", P0457: "fuel_cap", P0128: "thermostat", P0705: "gear_position", P0730: "gearbox", P0133: "o2_sensor", P242F: "dpf", p0217: "overheat" };
    for (const [code, key] of Object.entries(cases)) expect([code, codeHelpKey(code)]).toEqual([code, key]);
  });

  it("falls back to the system for a code we don't know", () => {
    expect([codeHelpKey("U1123"), codeHelpKey("P1234"), codeHelpKey("C0035"), codeHelpKey("B0001"), codeHelpKey("P0A80")]).toEqual(["network", "manufacturer", "chassis", "body", "hybrid"]);
  });

  it("uses every explanation, and keeps each short enough for a phone", () => {
    const used = new Set([...titledCodes(), "P1234", "P02FF", "P03FF", "P04FF", "P05FF", "P06FF", "P0A80", "C0035", "B0001"].map(codeHelpKey));
    expect(Object.keys(en.obd.codeHelp).filter((k) => !used.has(k as keyof typeof en.obd.codeHelp))).toEqual([]);
    for (const t of [en, hi]) for (const h of Object.values(t.obd.codeHelp)) expect(h.means.length + h.ask.length).toBeLessThan(300);
  });
});
