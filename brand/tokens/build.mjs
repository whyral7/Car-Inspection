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
// Ink on limewash. Every neutral is the same warm stone, so greys sit with the photographs of the wall.
// The three pigments (ochre, terra, indigo) belong to the wall painting and the logo and nothing else.
export const color = {
  white: "#FFFFFF", black: "#000000",
  "stone-50": "#F7F6F4", "stone-100": "#EFECE7", "stone-200": "#E4E0D9", "stone-300": "#CBC6BD",
  "stone-400": "#A8A298", "stone-500": "#7F7A71", "stone-600": "#635F58", "stone-700": "#4B4842",
  "stone-750": "#383530", "stone-800": "#2C2A26", "stone-850": "#211F1C", "stone-900": "#171614", "stone-950": "#0F0E0D", "stone-1000": "#090807",
  "lime-100": "#F2EEE7", "lime-200": "#E9E4DB", "lime-300": "#DDD6C9", "lime-500": "#BDB4A4",
  ochre: "#CF9A4C", terra: "#B25B40", indigo: "#2F3A4A",
  "green-50": "#E4F0E9", "green-300": "#7CCBA0", "green-700": "#1B6B4A", "green-950": "#14261D",
  "amber-50": "#F8EDDD", "amber-300": "#E8AE66", "amber-700": "#8A4B0B", "amber-950": "#30220F",
  "red-50": "#F9E9E7", "red-300": "#F29A93", "red-700": "#A3262F", "red-950": "#351A19",
};
const px = (names) => Object.fromEntries(Object.entries(names).map(([k, v]) => [k, `${v}px`]));
const size = {
  space: { 0: "0", ...px({ "0-5": 2, 1: 4, "1-5": 6, 2: 8, "2-5": 10, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48, 16: 64, 24: 96 }) },
  radius: px({ "2xs": 2, xs: 4, sm: 6, md: 8, lg: 12, xl: 20, full: 9999 }),
  border: px({ 1: 1, "1-5": 1.5, 2: 2 }),
  icon: px({ xs: 14, sm: 16, md: 18, lg: 20, xl: 24 }),
};

// ---------------------------------------------------------------- meanings, per theme
const c = (name) => `var(--${name})`;
const themes = {
  light: {
    bg: "stone-50", surface: "white", "surface-raised": "white", "surface-sunken": "stone-100", border: "stone-200", "border-control": "stone-500",
    text: "stone-900", "text-muted": "stone-600", "text-subtle": "stone-600",
    accent: "stone-900", "accent-hover": "stone-750", "accent-tint": "stone-100", "on-accent": "white", "focus-ring": "stone-900",
    highlight: "lime-300", "on-highlight": "stone-900", "art-1": "ochre", "art-2": "terra", "art-3": "indigo",
    pass: "green-700", "pass-tint": "green-50", "on-pass": "white",
    attention: "amber-700", "attention-tint": "amber-50", "on-attention": "white",
    fail: "red-700", "fail-tint": "red-50", "on-fail": "white",
  },
  dark: {
    bg: "stone-950", surface: "stone-850", "surface-raised": "stone-850", "surface-sunken": "stone-1000", border: "stone-750", "border-control": "stone-500",
    text: "stone-50", "text-muted": "stone-300", "text-subtle": "stone-400",
    accent: "stone-50", "accent-hover": "stone-200", "accent-tint": "stone-800", "on-accent": "stone-900", "focus-ring": "stone-50",
    highlight: "lime-300", "on-highlight": "stone-900", "art-1": "ochre", "art-2": "terra", "art-3": "lime-300",
    pass: "green-300", "pass-tint": "green-950", "on-pass": "stone-950",
    attention: "amber-300", "attention-tint": "amber-950", "on-attention": "stone-950",
    fail: "red-300", "fail-tint": "red-950", "on-fail": "stone-950",
  },
  // The limewashed wall, for a block that holds the painting or a photograph of it (data-theme="lime"). It
  // stays pale in dark mode, like the photographs, and never sits behind a rating.
  lime: {
    bg: "lime-200", surface: "lime-100", "surface-raised": "lime-100", "surface-sunken": "lime-300", border: "lime-500", "border-control": "stone-600",
    text: "stone-900", "text-muted": "stone-700", "text-subtle": "stone-700",
    accent: "stone-900", "accent-hover": "stone-750", "accent-tint": "lime-100", "on-accent": "white", "focus-ring": "stone-900",
    highlight: "stone-900", "on-highlight": "white", "art-1": "ochre", "art-2": "terra", "art-3": "indigo",
    pass: "green-700", "pass-tint": "green-50", "on-pass": "white",
    attention: "amber-700", "attention-tint": "amber-50", "on-attention": "white",
    fail: "red-700", "fail-tint": "red-50", "on-fail": "white",
  },
};

// Cards are flat: a hairline ring, no lift. Only things that float over the page have a shadow.
const shadows = {
  light: { "shadow-1": "0 0 0 1px var(--border)", "shadow-2": "0 -1px 0 var(--border)", "shadow-3": "0 16px 40px rgba(23,22,20,0.22), 0 2px 6px rgba(23,22,20,0.10)" },
  dark: { "shadow-1": "0 0 0 1px var(--border)", "shadow-2": "0 -1px 0 var(--border)", "shadow-3": "0 16px 40px rgba(0,0,0,0.6)" },
  lime: { "shadow-1": "none", "shadow-2": "none", "shadow-3": "0 16px 40px rgba(23,22,20,0.22)" },
};

// ---------------------------------------------------------------- component colours
const component = {
  "button-primary-bg": "accent", "button-primary-bg-hover": "accent-hover", "button-primary-fg": "on-accent",
  "button-secondary-bg": "surface", "button-secondary-bg-hover": "surface-sunken", "button-secondary-fg": "text", "button-secondary-border": "border-control",
  "button-ghost-fg": "text", "button-ghost-bg-hover": "surface-sunken", "button-ghost-mark": "border-control",
  "button-danger-bg": "surface", "button-danger-bg-hover": "fail-tint", "button-danger-fg": "fail", "button-danger-border": "fail",
  "input-bg": "surface", "input-fg": "text", "input-placeholder": "text-subtle", "input-border": "border-control", "input-border-hover": "text-muted",
  "input-border-focus": "accent", "input-border-error": "fail", "input-label": "text", "input-help": "text-subtle", "input-error": "fail",
  "input-disabled-bg": "surface-sunken", "input-unit": "text-subtle",
  "verdict-pass-bg": "pass-tint", "verdict-pass-fg": "pass", "verdict-attention-bg": "attention-tint", "verdict-attention-fg": "attention",
  "verdict-fail-bg": "fail-tint", "verdict-fail-fg": "fail", "verdict-na-bg": "surface-sunken", "verdict-na-fg": "text-muted",
  "highlight-badge-bg": "highlight", "highlight-badge-fg": "on-highlight",
  "score-fg": "text", "score-sub": "text-muted", "score-bar": "border", "score-bar-on": "accent",
  "check-bg": "surface", "check-divider": "border", "check-hint": "text-subtle", "check-evidence": "fail",
  "seg-bg": "surface", "seg-fg": "text-muted", "seg-border": "border-control", "seg-divider": "border", "seg-na-bg-on": "surface-sunken", "seg-na-fg-on": "text",
  "photo-bg": "surface", "photo-border": "border-control", "photo-fg": "text-muted", "photo-busy": "accent", "photo-track": "border", "photo-fallback": "stone-500",
  "photo-scrim-top": "scrim-0", "photo-scrim-bottom": "scrim-75", "on-photo": "white", "photo-ok-bg": "pass", "photo-ok-fg": "on-pass", "photo-retake-bg": "fail-tint", "photo-retake-fg": "fail",
  "flag-fail-bg": "fail-tint", "flag-fail-icon": "fail", "flag-attention-bg": "attention-tint", "flag-attention-icon": "attention", "flag-title": "text", "flag-body": "text-muted",
  "bottombar-bg": "surface-raised", "bottombar-border": "border", "bottombar-step": "text-subtle",
  "progress-track": "border", "progress-fill": "accent",
  "report-bg": "surface", "report-divider": "border", "report-facts": "text-muted", "report-id": "text-subtle",
  "plate-bg": "white", "plate-fg": "stone-900", "plate-border": "stone-500",
};

// ---------------------------------------------------------------- type
// [weight, size, line height, family]. Display is a light cut set tight: size carries the headline, not weight.
const type = {
  "display-xl": [400, 72, 74, "display"], "display-lg": [400, 42, 46, "display"],
  "heading-1": [400, 30, 36, "display"], "heading-2": [400, 22, 28, "display"],
  "body-lg": [400, 18, 28, "sans"], body: [400, 16, 24, "sans"], "body-sm": [400, 14, 20, "sans"],
  "title-sm": [600, 16, 22, "sans"], label: [600, 15, 20, "sans"], caption: [400, 13, 18, "sans"], "caption-strong": [600, 13, 18, "sans"],
  overline: [400, 13, 18, "sans"], micro: [600, 11, 16, "sans"],
  reading: [600, 17, 22, "sans"], code: [600, 14, 20, "sans"], "code-strong": [600, 14, 20, "sans"], "code-sm": [600, 12, 16, "sans"],
};
// Figures that line up in columns.
const figures = new Set(["reading", "code", "code-strong", "code-sm"]);
const letterSpacing = { "display-xl": "-0.05em", "display-lg": "-0.045em", "heading-1": "-0.035em", "heading-2": "-0.025em" };
const font = (w, s, l, f) => `${w} ${s}px/${l === 1 ? 1 : `${l}px`} var(--font-stack-${f === "sans" ? "text" : f})`;

// ---------------------------------------------------------------- component sizes
const sizes = {
  "tap-min": "44px", gutter: c("space-4"), "stack-gap": c("space-3"), "section-gap": c("space-8"), "focus-ring-width": "2px", "focus-ring-offset": "2px",
  "tracking-plate": "0.06em", "opacity-disabled": "0.45", "scale-press": "0.98",
  "dur-fast": "120ms", "dur-base": "200ms", "dur-slow": "360ms", "dur-spin": "700ms",
  "button-height": "44px", "button-height-lg": "54px", "button-padding-x": "20px", "button-padding-x-lg": "24px", "button-font": font(600, 16, 20, "sans"), "button-font-lg": font(600, 17, 22, "sans"),
  "button-press-scale": c("scale-press"), "button-disabled-opacity": c("opacity-disabled"),
  "input-height": "50px", "input-padding-x": "14px", "input-font": font(400, 16, 24, "sans"), "input-plate-font": font(600, 21, 26, "sans"), "input-unit-font": font(600, 15, 1, "sans"), "field-gap": "6px",
  "verdict-height": "28px", "verdict-gap": "5px", "verdict-font": font(600, 13, 1, "sans"),
  "highlight-badge-height": "24px", "highlight-badge-padding-x": "8px", "highlight-badge-font": font(600, 12, 1, "sans"),
  "score-font": font(400, 66, 60, "display"), "score-unit-font": font(400, 17, 1, "sans"), "score-font-sm": font(600, 16, 20, "sans"),
  "score-gap": "16px", "score-bar-gap": "4px", "score-bar-height": "3px",
  "seg-height": "46px", "seg-font": font(600, 15, 20, "sans"),
  "photo-padding": "8px", "photo-gap": "8px", "photo-border-width": "1px", "photo-min": "104px", "photo-font": font(600, 12, 16, "sans"),
  "flag-padding": "16px", "flag-gap": "12px", "bottombar-padding-y": "12px", "bottombar-padding-x": "16px",
  "track-height": "3px", "progress-height": "3px", "report-padding": "16px", "logo-height-header": "28px",
  "plate-font-sm": font(600, 13, 18, "sans"), "plate-font-md": font(600, 15, 20, "sans"), "plate-font-lg": font(600, 22, 28, "sans"),
};

// ---------------------------------------------------------------- contrast floors
const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const pairs = (lime) => [
  ...["text", "text-muted", "text-subtle"].flatMap((t) => ["bg", "surface", "surface-raised", "surface-sunken", "accent-tint"].map((g) => [t, g, 4.5])),
  ["on-accent", "accent", 4.5], ["on-accent", "accent-hover", 4.5], ["on-highlight", "highlight", 4.5],
  ...["bg", "surface", "surface-sunken"].flatMap((g) => [["border-control", g, 3], ["focus-ring", g, 3], ["accent", g, 3]]),
  ...(lime ? [] : ["pass", "attention", "fail"].flatMap((v) => [[v, `${v}-tint`, 4.5], [v, "surface", 4.5], [v, "bg", 4.5], [`on-${v}`, v, 4.5], ["text", `${v}-tint`, 4.5], ["text-muted", `${v}-tint`, 4.5]])),
];
let low = 0;
for (const [name, theme] of Object.entries(themes)) for (const [fg, bg, floor] of pairs(name === "lime")) {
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
   data-theme="dark" | "light" | "lime" sets the ground for one block. */

:root {
${lines(color)}
  --scrim-0: rgba(23,22,20,0);
  --scrim-75: rgba(23,22,20,0.78);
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

/* After the dark rule, so a wall stays pale in dark mode. */
[data-theme="lime"] {
${semantic("lime")}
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
  /* Tailwind spacing is already a 4px step (p-4 = 16px = space-4), so it is left as is. */
${lines(Object.fromEntries(Object.entries(size.radius).filter(([k]) => k !== "full").map(([k, v]) => [`radius-${k}`, v])))}
  --shadow-card: var(--shadow-1);
  --shadow-bar: var(--shadow-2);
  --shadow-sheet: var(--shadow-3);
}

${Object.keys(type).map((k) => `@utility type-${k} { font: var(--type-${k});${letterSpacing[k] ? ` letter-spacing: ${letterSpacing[k]};` : ""}${figures.has(k) ? " font-variant-numeric: tabular-nums;" : ""} }`).join("\n")}
`;

const token = (v, t) => ({ $value: v, $type: t });
const refs = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, token(isRaw(v) ? `{primitive.color.${v}}` : `{semantic.${v}}`, "color")]));
const json = {
  $schema: "https://design-tokens.org/schema.json",
  primitive: { color: Object.fromEntries(Object.entries(color).map(([k, v]) => [k, token(v, "color")])), ...Object.fromEntries(Object.entries(size).map(([g, o]) => [g, Object.fromEntries(Object.entries(o).map(([k, v]) => [k, token(v, "dimension")]))])) },
  semantic: refs(themes.light), dark: refs(themes.dark), lime: refs(themes.lime), component: refs(component),
  type: Object.fromEntries(Object.entries(type).map(([k, [fontWeight, s, l, f]]) => [k, { $type: "typography", $value: { fontFamily: `Treadmark ${f === "display" ? "Display" : fontWeight === 600 ? "Strong" : "Text"}`, fontWeight, fontSize: `${s}px`, lineHeight: `${l}px` } }])),
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.writeFileSync(path.join(OUT, "treadmark-tokens.css"), css);
  fs.writeFileSync(path.join(OUT, "treadmark-tailwind-v4.css"), utilities);
  fs.writeFileSync(path.join(OUT, "design-tokens.json"), `${JSON.stringify(json, null, 2)}\n`);
  console.log(`${Object.keys(color).length} colours, ${Object.keys(type).length} type styles, all contrast floors met.`);
}
