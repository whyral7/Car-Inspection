// Treadmark fonts via next/font/local: self-hosted from brand/fonts/web, so builds never depend on Google
// Fonts. One family, Anek (Ek Type, Mumbai), drawn for Latin and Devanagari together, at four settings cut by
// brand/scripts/build-fonts.py: text, strong, display (condensed headlines and scores) and reading (plates and
// readings). SIL Open Font License (brand/fonts/OFL-Anek.txt).
//
// Each is split by script and loaded with a unicode-range: an English page fetches about 60 KB, and the
// Hindi files load only where a page shows Hindi. brand/tokens/treadmark-base.css joins the parts.
//
// In app/layout.tsx: <html className={fontVariables}>
import localFont from "next/font/local";

// next/font needs every value written out, so the ranges are repeated per font. Keep them in step with
// brand/scripts/build-fonts.py. The "ext" range is wider than the glyph list; a character the Latin file
// already has is found there first.

const textLatin = localFont({
  src: [
    { path: "../fonts/web/text-latin.woff2", weight: "400", style: "normal" },
    { path: "../fonts/web/strong-latin.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-text-latin",
  display: "swap",
  declarations: [{ prop: "unicode-range", value: "U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2009-200A,U+2010-2015,U+2018-2026,U+2030,U+2032-2033,U+2039-203A,U+2044,U+20AC,U+20B9,U+2122,U+2190-2193,U+2212,U+2215,U+25CF,U+2713" }],
});

const displayLatin = localFont({
  src: [{ path: "../fonts/web/display-latin.woff2", weight: "800", style: "normal" }],
  variable: "--font-display-latin",
  display: "swap",
  declarations: [{ prop: "unicode-range", value: "U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2009-200A,U+2010-2015,U+2018-2026,U+2030,U+2032-2033,U+2039-203A,U+2044,U+20AC,U+20B9,U+2122,U+2190-2193,U+2212,U+2215,U+25CF,U+2713" }],
});

const readingLatin = localFont({
  src: [{ path: "../fonts/web/reading-latin.woff2", weight: "600", style: "normal" }],
  variable: "--font-reading-latin",
  display: "swap",
  declarations: [{ prop: "unicode-range", value: "U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2009-200A,U+2010-2015,U+2018-2026,U+2030,U+2032-2033,U+2039-203A,U+2044,U+20AC,U+20B9,U+2122,U+2190-2193,U+2212,U+2215,U+25CF,U+2713" }],
});

const textDevanagari = localFont({
  src: [
    { path: "../fonts/web/text-devanagari.woff2", weight: "400", style: "normal" },
    { path: "../fonts/web/strong-devanagari.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-text-devanagari",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0900-097F,U+200C-200D,U+25CC" }],
});

const displayDevanagari = localFont({
  src: [{ path: "../fonts/web/display-devanagari.woff2", weight: "800", style: "normal" }],
  variable: "--font-display-devanagari",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0900-097F,U+200C-200D,U+25CC" }],
});

// The header's language switch: "हिंदी" only, 1.4 KB, so English pages don't fetch a Hindi font for one word.
const textToggle = localFont({
  src: [{ path: "../fonts/web/strong-toggle.woff2", weight: "600", style: "normal" }],
  variable: "--font-text-toggle",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0902,U+0926,U+0939,U+093F,U+0940" }],
});

const textExt = localFont({
  src: [
    { path: "../fonts/web/text-latin-ext.woff2", weight: "400", style: "normal" },
    { path: "../fonts/web/strong-latin-ext.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-text-ext",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0100-02BA,U+02C7,U+02C9,U+02D8-02D9,U+02DB,U+02DD,U+1E00-1EFF,U+2070-209F,U+20A0-20AB,U+20AD-20B8,U+2100-2121,U+2123-218F,U+2194-2211" }],
});

export const fontVariables = [textLatin, displayLatin, readingLatin, textDevanagari, displayDevanagari, textToggle, textExt].map((f) => f.variable).join(" ");
