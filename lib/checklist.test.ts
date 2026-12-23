import { describe, expect, it } from "vitest";
import { CHECKLIST_KEYS, MUST_ANSWER_KEYS, checklistProgress, hasNote, isChecklistKey, isMustAnswer, missingNotes, needsNote, usuallyNotApplicable } from "./checklist";

// Must match the item_key check constraint in supabase/migrations/20261019000000_init.sql.
const DB_KEYS = [
  "engine_start", "engine_noise", "exhaust_smoke", "ac_cooling", "power_windows", "brakes",
  "clutch_gearbox", "steering", "suspension_noise", "lights", "horn", "battery", "rc_original",
  "insurance_valid", "puc_valid", "service_history", "flood_signs", "accident_signs", "spare_key",
];

describe("checklist", () => {
  it("covers every item in CLAUDE.md exactly once", () => {
    expect([...CHECKLIST_KEYS].sort()).toEqual([...DB_KEYS].sort());
    expect(new Set(CHECKLIST_KEYS).size).toBe(CHECKLIST_KEYS.length);
  });

  it("recognises item keys", () => {
    expect(isChecklistKey("brakes")).toBe(true);
    expect(isChecklistKey("sunroof")).toBe(false);
  });

  it("counts answered items and ignores unknown keys", () => {
    expect(checklistProgress([])).toEqual({ done: 0, total: 19, complete: false });
    expect(checklistProgress(["brakes", "horn", "sunroof"])).toEqual({ done: 2, total: 19, complete: false });
    expect(checklistProgress(DB_KEYS)).toEqual({ done: 19, total: 19, complete: true });
  });
});

describe("must-answer checks", () => {
  it("covers the safety and legal checks, all real checklist items", () => {
    expect(MUST_ANSWER_KEYS).toEqual(expect.arrayContaining(["brakes", "flood_signs", "accident_signs", "rc_original"]));
    for (const key of MUST_ANSWER_KEYS) expect(CHECKLIST_KEYS).toContain(key);
    expect(isMustAnswer("horn")).toBe(false);
  });
});

describe("required notes", () => {
  it("asks for a note under Attention and Fail only", () => {
    expect(needsNote("attention")).toBe(true);
    expect(needsNote("fail")).toBe(true);
    expect(needsNote("ok")).toBe(false);
    expect(needsNote("na")).toBe(false);
    expect(needsNote(null)).toBe(false);
  });

  it("doesn't count blank or token notes", () => {
    expect(hasNote(null)).toBe(false);
    expect(hasNote("   ")).toBe(false);
    expect(hasNote(" . ")).toBe(false);
    expect(hasNote("ok")).toBe(false);
    expect(hasNote(" Worn ")).toBe(true);
    expect(hasNote("जंग")).toBe(true);
    expect(hasNote("घिसा")).toBe(true);
  });

  it("lists the items still missing a note, in checklist order", () => {
    expect(
      missingNotes([
        { item_key: "spare_key", result: "fail", note: null },
        { item_key: "brakes", result: "attention", note: "  " },
        { item_key: "horn", result: "fail", note: "Doesn't work." },
        { item_key: "lights", result: "ok", note: null },
        { item_key: "battery", result: "na", note: null },
      ]),
    ).toEqual(["brakes", "spare_key"]);
    expect(missingNotes([])).toEqual([]);
  });
});

describe("usuallyNotApplicable", () => {
  it("flags exhaust, PUC and clutch for electric cars only", () => {
    expect(Object.keys(usuallyNotApplicable({ fuel: "electric" })).sort()).toEqual(["clutch_gearbox", "exhaust_smoke", "puc_valid"]);
    expect(usuallyNotApplicable({ fuel: "hybrid" })).toEqual({});
    expect(usuallyNotApplicable({ fuel: null })).toEqual({});
  });

  it("never flags a must-answer item", () => {
    for (const key of Object.keys(usuallyNotApplicable({ fuel: "electric" }))) expect(MUST_ANSWER_KEYS).not.toContain(key);
  });
});
