// Hex colours for the PDF and the link preview images, which can't read CSS variables.
// They are the brand tokens resolved for the light theme (brand/tokens/build.mjs). Change a colour there
// first, then here; colors.test.ts fails while the two differ.
import type { ChecklistResult, Severity } from "@/lib/supabase/database.types";

export const C = {
  page: "#F5F5F2",
  white: "#FFFFFF",
  ink: "#141412",
  muted: "#5C5C55",
  border: "#DCDCD5",
  sunken: "#EBEBE6",
  yellow: "#FFC917",
  /** The tread pattern and unfilled score ribs on yellow. */
  yellowDeep: "#F0B800",
} as const;

export type Verdict = "pass" | "attention" | "fail" | "na";
type Chip = { fg: string; bg: string; glyph: Verdict };

export const VERDICT_COLORS: Record<Verdict, { fg: string; bg: string }> = {
  pass: { fg: "#0B6B41", bg: "#E1F3E9" },
  attention: { fg: "#A34200", bg: "#FDEBDD" },
  fail: { fg: "#B3142A", bg: "#FCE7E7" },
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
