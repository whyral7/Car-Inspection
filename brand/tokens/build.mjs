#!/usr/bin/env node
// The one place Treadmark's design tokens are defined. Writes, beside this file:
//   treadmark-tokens.css       every CSS variable: raw values, meanings per theme, component tokens
//   treadmark-tailwind-v4.css  the Tailwind utilities that read them (bg-surface, type-label, ...)
//   design-tokens.json         the same values for design tools (W3C design tokens format)
// and stops with an error if any text or control colour pair falls below its contrast floor.
//
// Run after an edit:  node brand/tokens/build.mjs
// Then copy a changed colour to lib/report/colors.ts (PDF, link previews) and lib/config.ts (browser chrome);
// lib/report/colors.test.ts fails while they differ.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUT = path.dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------- raw values
// Plate Yellow and Tyre Black are the brand. Every neutral is Tyre Black thinned towards white, so greys
// sit with the yellow without turning blue or cream.
export const color = {
  white: "#FFFFFF", black: "#000000",
  "tyre-50": "#F5F5F2", "tyre-100": "#EBEBE6", "tyre-200": "#DCDCD5", "tyre-300": "#C3C3BB",
  "tyre-400": "#A3A39A", "tyre-500": "#7C7C74", "tyre-600": "#5C5C55", "tyre-700": "#44443F",
  "tyre-750": "#33332F", "tyre-800": "#292926", "tyre-850": "#1F1F1C", "tyre-900": "#141412", "tyre-950": "#0D0D0C", "tyre-1000": "#060605",
  "yellow-50": "#FFF7DB", "yellow-100": "#FFEFB8", "yellow-200": "#FFE285", "yellow-300": "#FFD64D",
  "yellow-400": "#FFC917", "yellow-500": "#F0B800", "yellow-700": "#8A6700", "yellow-950": "#2E2608",
  "green-50": "#E1F3E9", "green-300": "#5BD69A", "green-700": "#0B6B41", "green-950": "#0F2A1D",
  "orange-50": "#FDEBDD", "orange-300": "#FF9F57", "orange-700": "#A34200", "orange-950": "#36200D",
  "red-50": "#FCE7E7", "red-300": "#FF8F8F", "red-700": "#B3142A", "red-950": "#3B1519",
};
const px = (names) => Object.fromEntries(Object.entries(names).map(([k, v]) => [k, `${v}px`]));
const size = {
  space: { 0: "0", ...px({ "0-5": 2, 1: 4, "1-5": 6, 2: 8, "2-5": 10, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48, 16: 64, 24: 96 }) },
  radius: px({ "2xs": 2, xs: 4, sm: 6, md: 10, lg: 14, xl: 20, full: 9999 }),
  border: px({ 1: 1, "1-5": 1.5, 2: 2 }),
  icon: px({ xs: 14, sm: 16, md: 18, lg: 20, xl: 24 }),
};

// ---------------------------------------------------------------- meanings, per theme
const c = (name) => `var(--${name})`;
const themes = {
  // Black on white: a private car's plate.
  light: {
    bg: "tyre-50", surface: "white", "surface-raised": "white", "surface-sunken": "tyre-100", border: "tyre-200", "border-control": "tyre-500",
    text: "tyre-900", "text-muted": "tyre-600", "text-subtle": "tyre-600",
    accent: "tyre-900", "accent-hover": "tyre-750", "accent-tint": "yellow-100", "on-accent": "yellow-400", "focus-ring": "tyre-900",
    highlight: "yellow-400", "on-highlight": "tyre-900",
    pass: "green-700", "pass-tint": "green-50", "on-pass": "white",
    attention: "orange-700", "attention-tint": "orange-50", "on-attention": "white",
    fail: "red-700", "fail-tint": "red-50", "on-fail": "white",
  },
  // Yellow on black: a self-drive rental's plate.
  dark: {
    bg: "tyre-950", surface: "tyre-850", "surface-raised": "tyre-800", "surface-sunken": "tyre-1000", border: "tyre-750", "border-control": "tyre-500",
    text: "tyre-50", "text-muted": "tyre-300", "text-subtle": "tyre-400",
    accent: "yellow-400", "accent-hover": "yellow-300", "accent-tint": "yellow-950", "on-accent": "tyre-900", "focus-ring": "yellow-400",
    highlight: "yellow-400", "on-highlight": "tyre-900",
    pass: "green-300", "pass-tint": "green-950", "on-pass": "tyre-950",
    attention: "orange-300", "attention-tint": "orange-950", "on-attention": "tyre-950",
    fail: "red-300", "fail-tint": "red-950", "on-fail": "tyre-950",
  },
  // Black on yellow: a taxi's plate. A ground for one block (data-theme="signal"), never a whole app screen,
  // and never behind a rating: the rating colours are not defined to sit on yellow.
  signal: {
    bg: "yellow-400", surface: "yellow-300", "surface-raised": "yellow-300", "surface-sunken": "yellow-500", border: "yellow-500", "border-control": "tyre-900",
    text: "tyre-900", "text-muted": "tyre-750", "text-subtle": "tyre-750",
    accent: "tyre-900", "accent-hover": "tyre-750", "accent-tint": "yellow-300", "on-accent": "yellow-400", "focus-ring": "tyre-900",
    highlight: "tyre-900", "on-highlight": "yellow-400",
    pass: "green-700", "pass-tint": "green-50", "on-pass": "white",
    attention: "orange-700", "attention-tint": "orange-50", "on-attention": "white",
    fail: "red-700", "fail-tint": "red-50", "on-fail": "white",
  },
};

// Cards are flat: a hairline ring, no lift. Only things that float over the page have a shadow.
const shadows = {
  light: { "shadow-1": "0 0 0 1px var(--border)", "shadow-2": "0 -1px 0 var(--border)", "shadow-3": "0 16px 40px rgba(20,20,18,0.22), 0 2px 6px rgba(20,20,18,0.10)" },
  dark: { "shadow-1": "0 0 0 1px var(--border)", "shadow-2": "0 -1px 0 var(--border)", "shadow-3": "0 16px 40px rgba(0,0,0,0.6)" },
  signal: { "shadow-1": "none", "shadow-2": "none", "shadow-3": "0 16px 40px rgba(20,20,18,0.22)" },
};

// ---------------------------------------------------------------- component colours
const component = {
  "button-primary-bg": "accent", "button-primary-bg-hover": "accent-hover", "button-primary-fg": "on-accent",
  "button-secondary-bg": "surface", "button-secondary-bg-hover": "surface-sunken", "button-secondary-fg": "text", "button-secondary-border": "text",
  "button-ghost-fg": "text", "button-ghost-bg-hover": "surface-sunken", "button-ghost-mark": "highlight",
  "button-danger-bg": "surface", "button-danger-bg-hover": "fail-tint", "button-danger-fg": "fail", "button-danger-border": "fail",
  "input-bg": "surface", "input-fg": "text", "input-placeholder": "text-subtle", "input-border": "border-control", "input-border-hover": "text-muted",
  "input-border-focus": "accent", "input-border-error": "fail", "input-label": "text", "input-help": "text-subtle", "input-error": "fail",
  "input-disabled-bg": "surface-sunken", "input-unit": "text-subtle",
  "verdict-pass-bg": "pass-tint", "verdict-pass-fg": "pass", "verdict-attention-bg": "attention-tint", "verdict-attention-fg": "attention",
  "verdict-fail-bg": "fail-tint", "verdict-fail-fg": "fail", "verdict-na-bg": "surface-sunken", "verdict-na-fg": "text-muted",
  "highlight-badge-bg": "highlight", "highlight-badge-fg": "on-highlight",
  "score-fg": "text", "score-sub": "text-muted", "score-bar": "border", "score-bar-on": "text",
  "check-bg": "surface", "check-divider": "border", "check-hint": "text-subtle", "check-evidence": "fail",
  "seg-bg": "surface", "seg-fg": "text-muted", "seg-border": "border-control", "seg-divider": "border", "seg-na-bg-on": "surface-sunken", "seg-na-fg-on": "text",
  "photo-bg": "surface", "photo-border": "border-control", "photo-fg": "text-muted", "photo-busy": "accent", "photo-track": "border", "photo-fallback": "tyre-500",
  "photo-scrim-top": "scrim-0", "photo-scrim-bottom": "scrim-75", "on-photo": "white", "photo-ok-bg": "pass", "photo-ok-fg": "on-pass", "photo-retake-bg": "fail-tint", "photo-retake-fg": "fail",
  "flag-fail-bg": "fail-tint", "flag-fail-icon": "fail", "flag-attention-bg": "attention-tint", "flag-attention-icon": "attention", "flag-title": "text", "flag-body": "text-muted",
  "bottombar-bg": "surface-raised", "bottombar-border": "border", "bottombar-step": "text-subtle",
  "progress-track": "border", "progress-fill": "accent",
  "report-bg": "surface", "report-divider": "border", "report-facts": "text-muted", "report-id": "text-subtle",
  "plate-bg": "white", "plate-fg": "tyre-900", "plate-border": "tyre-900",
};

// ---------------------------------------------------------------- type
// [weight, size, line height, family]. Display is condensed, so it runs larger than a normal headline would.
const type = {
  "display-xl": [800, 72, 68, "display"], "display-lg": [800, 48, 46, "display"],
  "heading-1": [800, 34, 36, "display"], "heading-2": [800, 25, 28, "display"],
  "body-lg": [400, 18, 28, "sans"], body: [400, 16, 24, "sans"], "body-sm": [400, 14, 20, "sans"],
  "title-sm": [600, 16, 22, "sans"], label: [600, 15, 20, "sans"], caption: [400, 13, 18, "sans"], "caption-strong": [600, 13, 18, "sans"],
  overline: [600, 12, 16, "reading"], micro: [600, 11, 16, "sans"],
  reading: [600, 17, 22, "reading"], code: [600, 14, 20, "reading"], "code-strong": [600, 14, 20, "reading"], "code-sm": [600, 12, 16, "reading"],
};
// Figures that line up in columns, and a slashed zero so O and 0 can't be confused in a chassis number.
const figures = new Set(["reading", "code", "code-strong", "code-sm"]);
const letterSpacing = { "display-xl": "-0.015em", "display-lg": "-0.01em", "heading-1": "-0.005em" };
const font = (w, s, l, f) => `${w} ${s}px/${l === 1 ? 1 : `${l}px`} var(--font-stack-${f === "sans" ? "text" : f})`;

// ---------------------------------------------------------------- component sizes
const sizes = {
  "tap-min": "44px", gutter: c("space-4"), "stack-gap": c("space-3"), "section-gap": c("space-8"), "focus-ring-width": "2px", "focus-ring-offset": "2px",
  "tracking-caps": "0.08em", "tracking-plate": "0.06em", "opacity-disabled": "0.45", "scale-press": "0.98",
  "dur-fast": "120ms", "dur-base": "200ms", "dur-slow": "360ms", "dur-spin": "700ms",
  "button-height": "44px", "button-height-lg": "54px", "button-padding-x": "20px", "button-padding-x-lg": "24px", "button-font": font(600, 16, 20, "sans"), "button-font-lg": font(600, 17, 22, "sans"),
  "button-press-scale": c("scale-press"), "button-disabled-opacity": c("opacity-disabled"),
  "input-height": "50px", "input-padding-x": "14px", "input-font": font(400, 16, 24, "sans"), "input-plate-font": font(600, 22, 26, "reading"), "input-unit-font": font(600, 15, 1, "reading"), "field-gap": "6px",
  "verdict-height": "28px", "verdict-gap": "5px", "verdict-font": font(600, 13, 1, "sans"),
  "highlight-badge-height": "24px", "highlight-badge-padding-x": "8px", "highlight-badge-font": font(600, 12, 1, "sans"),
  "score-font": font(800, 84, 72, "display"), "score-unit-font": font(800, 26, 1, "display"), "score-font-sm": font(800, 22, 22, "display"),
  "score-gap": "16px", "score-bar-width": "14px", "score-bar-gap": "4px", "score-bar-min": "24px", "score-bar-step": "11px", "score-bar-height": "calc(var(--score-bar-min) + 4 * var(--score-bar-step))",
  "seg-height": "46px", "seg-font": font(600, 15, 20, "sans"),
  "photo-padding": "8px", "photo-gap": "8px", "photo-border-width": "1.5px", "photo-min": "104px", "photo-font": font(600, 12, 16, "sans"),
  "flag-padding": "16px", "flag-gap": "12px", "bottombar-padding-y": "12px", "bottombar-padding-x": "16px",
  "track-height": "4px", "progress-height": "4px", "report-padding": "16px", "logo-height-header": "28px",
  "plate-font-sm": font(600, 15, 20, "reading"), "plate-font-md": font(600, 18, 22, "reading"), "plate-font-lg": font(600, 28, 32, "reading"),
};

// ---------------------------------------------------------------- contrast floors
const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const pairs = (signal) => [
  ...["text", "text-muted", "text-subtle"].flatMap((t) => ["bg", "surface", "surface-raised", "surface-sunken", "accent-tint"].map((g) => [t, g, 4.5])),
  ["on-accent", "accent", 4.5], ["on-accent", "accent-hover", 4.5], ["on-highlight", "highlight", 4.5],
  ...["bg", "surface", "surface-sunken"].flatMap((g) => [["border-control", g, 3], ["focus-ring", g, 3], ["accent", g, 3]]),
  ...(signal ? [] : ["pass", "attention", "fail"].flatMap((v) => [[v, `${v}-tint`, 4.5], [v, "surface", 4.5], [v, "bg", 4.5], [`on-${v}`, v, 4.5], ["text", `${v}-tint`, 4.5], ["text-muted", `${v}-tint`, 4.5]])),
];
let low = 0;
for (const [name, theme] of Object.entries(themes)) for (const [fg, bg, floor] of pairs(name === "signal")) {
  const r = ratio(color[theme[fg]], color[theme[bg]]);
  if (r < floor) { low++; console.error(`${name}: ${fg} on ${bg} is ${r.toFixed(2)}, needs ${floor}`); }
}
if (low) process.exit(1);

// ---------------------------------------------------------------- write
const lines = (obj, value = (v) => v, pad = "  ") => Object.entries(obj).map(([k, v]) => `${pad}--${k}: ${value(v)};`).join("\n");
const isRaw = (v) => v in color || v.startsWith("scrim");
const semantic = (t, pad) => `${lines(themes[t], c, pad)}\n${lines(shadows[t], undefined, pad)}`;
const byKey = (pick) => Object.fromEntries(Object.keys(size).flatMap((g) => Object.entries(size[g]).map(([k, v]) => pick(g, k, v))));

const css = `/* Treadmark design tokens. Written by brand/tokens/build.mjs: change them there, not here. */
/* Raw values -> meanings (per theme) -> component tokens. Light by default; dark follows the phone, or
   data-theme="dark" | "light" | "signal" sets the ground for one block. */

:root {
${lines(color)}
  --scrim-0: rgba(20,20,18,0);
  --scrim-75: rgba(20,20,18,0.78);
${lines(byKey((g, k, v) => [`${g}-${k}`, v]))}
${lines(sizes)}
${lines(Object.fromEntries(Object.entries(type).map(([k, v]) => [`type-${k}`, font(...v)])))}
}

:root, [data-theme="light"] {
${semantic("light")}
}

[data-theme="dark"] {
${semantic("dark")}
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
${semantic("dark", "    ")}
  }
}

/* After the dark rule, so a yellow block stays yellow in dark mode. */
[data-theme="signal"] {
${semantic("signal")}
}

:root, [data-theme] {
${lines(component, c)}
}
`;

const utilities = `/* Treadmark's Tailwind CSS v4 theme. Written by brand/tokens/build.mjs: change it there, not here.
   Utilities read the CSS variables, so themes switch by themselves. Tailwind's own palette is removed on
   purpose: only brand colours exist (bg-surface, text-text-muted, bg-button-primary-bg, text-pass ...). */
@theme inline {
  --color-*: initial;
${lines(Object.fromEntries([...Object.keys(color), ...Object.keys(themes.light), ...Object.keys(component)].map((k) => [`color-${k}`, k])), c)}
  --font-*: initial;
  --font-sans: var(--font-stack-text);
  --font-display: var(--font-stack-display);
  --font-reading: var(--font-stack-reading);
  /* Tailwind spacing is already a 4px step (p-4 = 16px = space-4), so it is left as is. */
${lines(Object.fromEntries(Object.entries(size.radius).filter(([k]) => k !== "full").map(([k, v]) => [`radius-${k}`, v])))}
  --shadow-card: var(--shadow-1);
  --shadow-bar: var(--shadow-2);
  --shadow-sheet: var(--shadow-3);
}

${Object.keys(type).map((k) => `@utility type-${k} { font: var(--type-${k});${letterSpacing[k] ? ` letter-spacing: ${letterSpacing[k]};` : ""}${figures.has(k) ? " font-variant-numeric: tabular-nums slashed-zero;" : ""} }`).join("\n")}
`;

const token = (v, t) => ({ $value: v, $type: t });
const refs = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, token(isRaw(v) ? `{primitive.color.${v}}` : `{semantic.${v}}`, "color")]));
const json = {
  $schema: "https://design-tokens.org/schema.json",
  primitive: { color: Object.fromEntries(Object.entries(color).map(([k, v]) => [k, token(v, "color")])), ...Object.fromEntries(Object.entries(size).map(([g, o]) => [g, Object.fromEntries(Object.entries(o).map(([k, v]) => [k, token(v, "dimension")]))])) },
  semantic: refs(themes.light), dark: refs(themes.dark), signal: refs(themes.signal), component: refs(component),
  type: Object.fromEntries(Object.entries(type).map(([k, [fontWeight, s, l, f]]) => [k, { $type: "typography", $value: { fontFamily: `Anek ${{ sans: fontWeight === 600 ? "Strong" : "Text", display: "Display", reading: "Reading" }[f]}`, fontWeight, fontSize: `${s}px`, lineHeight: `${l}px` } }])),
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.writeFileSync(path.join(OUT, "treadmark-tokens.css"), css);
  fs.writeFileSync(path.join(OUT, "treadmark-tailwind-v4.css"), utilities);
  fs.writeFileSync(path.join(OUT, "design-tokens.json"), `${JSON.stringify(json, null, 2)}\n`);
  console.log(`${Object.keys(color).length} colours, ${Object.keys(type).length} type styles, all contrast floors met.`);
}
