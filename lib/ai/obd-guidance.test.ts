import { describe, expect, it } from "vitest";
import { DemoCar, DemoTransport } from "@/lib/obd/demo";
import { Elm327 } from "@/lib/obd/elm327";
import { runScan } from "@/lib/obd/scan";
import { buildGuidanceRequest, GUIDANCE_JSON_SCHEMA, parseGuidance, scanBrief } from "./obd-guidance";

async function demoScan() {
  const elm = new Elm327(new DemoTransport(new DemoCar()));
  await elm.init();
  return runScan(elm, undefined, true);
}

const valid = {
  urgency: "soon",
  summary: "Cylinder 2 is misfiring.",
  issues: [
    {
      codes: ["p0302"],
      title: "Misfire",
      meaning: "Cylinder 2 isn't firing every time.",
      likely_causes: [{ cause: "Worn spark plug", likelihood: "high" }],
      checks: ["Swap the coils of cylinders 2 and 3, then scan again."],
      diy: true,
      tell_mechanic: "P0302 with the coil swapped.",
    },
  ],
  after_repair: "Clear the codes and drive for 3 days.",
  buyer_note: null,
};

describe("scanBrief", () => {
  it("lists codes with titles, the freeze frame, readiness and what the owner notices", async () => {
    const brief = scanBrief(await demoScan(), "Shakes at idle", { make: "Maruti", model: "Swift", year: 2017, fuel: "petrol" });
    expect(brief).toContain("Car: 2017 Maruti Swift, petrol");
    expect(brief).toContain("P0302 (stored): Cylinder 2 misfire detected");
    expect(brief).toContain("P0171 (pending)");
    expect(brief).toContain("Freeze frame, saved when P0302 set: ");
    expect(brief).toContain("rpm=2350 rpm");
    expect(brief).toContain("Check engine light: on");
    expect(brief).toContain("What the owner notices: Shakes at idle");
  });
});

describe("buildGuidanceRequest", () => {
  it("asks in Hindi for a Hindi reader and pins the JSON schema", async () => {
    const req = buildGuidanceRequest("claude-test", await demoScan(), null, null, "hi");
    const content = req.messages[0].content as string;
    expect(content).toContain("Devanagari");
    expect(req.output_config?.format).toMatchObject({ type: "json_schema", schema: GUIDANCE_JSON_SCHEMA });
  });
});

describe("parseGuidance", () => {
  it("accepts the expected shape and normalises codes", () => {
    const r = parseGuidance("```json\n" + JSON.stringify(valid) + "\n```");
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.guidance.issues[0].codes).toEqual(["P0302"]);
  });

  it("rejects a wrong urgency and malformed JSON", () => {
    expect(parseGuidance(JSON.stringify({ ...valid, urgency: "maybe" })).ok).toBe(false);
    expect(parseGuidance("{not json").ok).toBe(false);
  });
});
