/**
 * The score's five ribs as SVG paths, for the PDF and link previews (the app draws the same shape in CSS:
 * components/score-meter.tsx). Each rib is taller than the last, with the logo's slanted cut on top.
 */
const W = 14, GAP = 4, MIN = 24, STEP = 11, CUT = 12;

export const SCORE_RIBS = {
  width: 5 * W + 4 * GAP,
  height: MIN + 4 * STEP,
  paths: Array.from({ length: 5 }, (_, i) => {
    const x = i * (W + GAP), top = (4 - i) * STEP, bottom = MIN + 4 * STEP;
    return `M${x} ${top + CUT}L${x + W} ${top}V${bottom}H${x}Z`;
  }),
} as const;
