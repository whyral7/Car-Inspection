import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { MARK, WALL, WORD } from "@/lib/brand/artwork";
import { C } from "./colors";

// Brand fonts and artwork for the PDF and the link preview images. The three cuts (Geist and Noto Sans
// Devanagari in one file each, SIL Open Font License, assets/fonts/OFL-*.txt) are read from assets/, which
// next.config.ts traces into the serverless bundle. The logo and the painting come from lib/brand/artwork.ts.

const font = (name: string) => join(process.cwd(), "assets", "fonts", name);

export const FONT_FILES = {
  text: font("Treadmark-Text.ttf"),
  strong: font("Treadmark-Strong.ttf"),
  display: font("Treadmark-Display.ttf"),
} as const;

/** Fonts for next/og ImageResponse. */
export async function ogFonts() {
  const [text, strong, display] = await Promise.all([FONT_FILES.text, FONT_FILES.strong, FONT_FILES.display].map((f) => readFile(f)));
  return [
    { name: "Text", data: text, weight: 400 as const, style: "normal" as const },
    { name: "Text", data: strong, weight: 600 as const, style: "normal" as const },
    { name: "Display", data: display, weight: 400 as const, style: "normal" as const },
  ];
}

const uri = (width: number, height: number, body: string) =>
  `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${body}</svg>`).toString("base64")}`;

const tracks = (paths: readonly string[]) => paths.map((d, i) => `<path fill="${C.art[i]}" d="${d}"/>`).join("");
const lockupWidth = WORD.x + WORD.width;

/** SVG artwork as data URIs for next/og (Satori draws SVG images directly). `lockupRatio` is width over height. */
export const OG_ART = {
  lockupRatio: lockupWidth / 100,
  lockup: uri(lockupWidth, 100, `${tracks(MARK.tracks)}<path fill="${C.ink}" transform="translate(${WORD.x} ${WORD.baseline})" d="${WORD.d}"/>`),
} as const;

/** The wall painting in a box of this size: `scale` is pixels per unit, `x` and `y` place the turn. */
export function ogTracks(width: number, height: number, scale: number, x: number, y: number) {
  return uri(width, height, `<g transform="translate(${x} ${y}) scale(${scale})">${tracks(WALL)}</g>`);
}
