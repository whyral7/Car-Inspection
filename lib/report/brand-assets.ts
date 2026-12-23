import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { MARK, TILE_RADIUS, TREAD, WORD } from "@/lib/brand/artwork";
import { C } from "./colors";

// Brand fonts and artwork for the PDF and the link preview images. The four Anek cuts (Latin and Devanagari,
// SIL Open Font License, assets/fonts/OFL-Anek.txt) are read from assets/, which next.config.ts traces into
// the serverless bundle. The logo comes from the outlines in lib/brand/artwork.ts.

const font = (name: string) => join(process.cwd(), "assets", "fonts", name);

export const FONT_FILES = {
  text: font("Anek-Text.ttf"),
  strong: font("Anek-Strong.ttf"),
  display: font("Anek-Display.ttf"),
  reading: font("Anek-Reading.ttf"),
} as const;

/** Fonts for next/og ImageResponse. */
export async function ogFonts() {
  const [text, strong, display, reading] = await Promise.all([FONT_FILES.text, FONT_FILES.strong, FONT_FILES.display, FONT_FILES.reading].map((f) => readFile(f)));
  return [
    { name: "Text", data: text, weight: 400 as const, style: "normal" as const },
    { name: "Text", data: strong, weight: 600 as const, style: "normal" as const },
    { name: "Display", data: display, weight: 800 as const, style: "normal" as const },
    { name: "Reading", data: reading, weight: 600 as const, style: "normal" as const },
  ];
}

const uri = (width: number, height: number, body: string) =>
  `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${body}</svg>`).toString("base64")}`;

const lockupWidth = WORD.x + WORD.width;
const lockup = (tile: string, ribs: string, word: string) =>
  uri(lockupWidth, 100, `<rect width="100" height="100" rx="${TILE_RADIUS}" fill="${tile}"/><path fill="${ribs}" d="${MARK}"/><path fill="${word}" transform="translate(${WORD.x} ${WORD.baseline})" d="${WORD.d}"/>`);

/** SVG artwork as data URIs for next/og (Satori draws SVG images directly). `lockupRatio` is width over height. */
export const OG_ART = {
  lockupRatio: lockupWidth / 100,
  lockupOnLight: lockup(C.yellow, C.ink, C.ink),
  lockupOnYellow: lockup(C.ink, C.yellow, C.ink),
  mark: uri(100, 100, `<rect width="100" height="100" rx="${TILE_RADIUS}" fill="${C.yellow}"/><path fill="${C.ink}" d="${MARK}"/>`),
} as const;

/** The tread pattern in the deeper yellow, for a yellow ground of this size. */
export function ogTread(width: number, height: number, scale: number) {
  return uri(
    width,
    height,
    `<defs><pattern id="t" width="${TREAD.width}" height="${TREAD.height}" patternUnits="userSpaceOnUse" patternTransform="scale(${scale})"><path fill="${C.yellowDeep}" d="${TREAD.d}"/></pattern></defs><rect width="${width}" height="${height}" fill="url(#t)"/>`,
  );
}
