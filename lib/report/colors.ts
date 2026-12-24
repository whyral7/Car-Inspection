// Hex colours for the PDF and the link preview images, which can't read CSS variables.
// They are the brand tokens resolved for the light theme (brand/tokens/build.mjs). Change a colour there
// first, then here; colors.test.ts fails while the two differ.
import type { ChecklistResult, Severity } from "@/lib/supabase/database.types";

export const C = {
  page: "#F7F6F4",
  white: "#FFFFFF",
  ink: "#171614",
  muted: "#635F58",
  border: "#E4E0D9",
  sunken: "#EFECE7",
  lime: "#E9E4DB",
  /** The painting's pigments, inner track to outer. */
  art: ["#CF9A4C", "#B25B40", "#2F3A4A"],
} as const;

export type Verdict = "pass" | "attention" | "fail" | "na";
type Chip = { fg: string; bg: string; glyph: Verdict };

export const VERDICT_COLORS: Record<Verdict, { fg: string; bg: string }> = {
  pass: { fg: "#1B6B4A", bg: "#E4F0E9" },
  attention: { fg: "#8A4B0B", bg: "#F8EDDD" },
  fail: { fg: "#A3262F", bg: "#F9E9E7" },
  na: { fg: C.muted, bg: C.sunken },
};

export const SEVERITY_COLORS: Record<Severity, Chip> = {
  minor: { ...VERDICT_COLORS.attention, glyph: "attention" },
  moderate: { ...VERDICT_COLORS.attention, glyph: "attention" },
  major: { ...VERDICT_COLORS.fail, glyph: "fail" },
};

export const RESULT_COLORS: Record<ChecklistResult, Chip> = {
  ok: { ...VERDICT_COLORS.pass, glyph: "pass" },
  attention: { ...VERDICT_COLORS.attention, glyph: "attention" },
  fail: { ...VERDICT_COLORS.fail, glyph: "fail" },
  na: { ...VERDICT_COLORS.na, glyph: "na" },
};
