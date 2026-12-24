#!/usr/bin/env node
// Render every raster the brand needs from the logo files: web app icons, favicons, Android launcher icons
// and splash screens, and the store and social images. Run after brand/scripts/build-logo.py:
//   node brand/scripts/build-icons.mjs
// Uses sharp, which Next.js already installs.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { color } from "../tokens/build.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const at = (...p) => path.join(ROOT, ...p);
const LIME = color["lime-200"], INK = color["stone-900"], PAGE = color["stone-50"];
const PAINT = [color.ochre, color.terra, color.indigo];

const art = Object.fromEntries([...fs.readFileSync(at("lib/brand/artwork.ts"), "utf8").matchAll(/^export const (\w+) = (.*) as const;$/gm)].map((m) => [m[1], JSON.parse(m[2])]));
const logo = (name) => fs.readFileSync(at("brand/logos", `treadmark-${name}.svg`), "utf8").replace(/^<svg[^>]*>|<\/svg>\s*$/g, "");

/** The three tracks (or the two-track small cut) centred in a w x h canvas, `size` wide. */
const tracks = (w, h, size, fills = PAINT, cut = art.MARK) =>
  `<g transform="translate(${(w - size) / 2} ${h / 2 - (50 * size) / cut.width}) scale(${size / cut.width})">${cut.tracks.map((d, i) => `<path fill="${fills[i]}" d="${d}"/>`).join("")}</g>`;
/** The wall painting, `scale` pixels per unit, its turn at x, y. */
const wall = (x, y, scale) => `<g transform="translate(${x} ${y}) scale(${scale})">${art.WALL.map((d, i) => `<path fill="${PAINT[i]}" d="${d}"/>`).join("")}</g>`;
const svg = (w, h, body, bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${bg ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : ""}${body}</svg>`;

const jobs = [];
/** Render `source` at w x h. `flat` drops the alpha channel (stores and iOS refuse transparent icons). */
function png(file, source, w, h = w, { flat = false } = {}) {
  const viewW = Number(source.match(/viewBox="0 0 ([\d.]+)/)[1]);
  let img = sharp(Buffer.from(source), { density: Math.min(2400, Math.max(72, (72 * w * 2) / viewW)) }).resize(w, h, { fit: "fill" });
  if (flat) img = img.removeAlpha();
  fs.mkdirSync(path.dirname(at(file)), { recursive: true });
  jobs.push(img.png({ compressionLevel: 9, palette: !flat && w <= 512 }).toFile(at(file)));
}

const tile = svg(100, 100, `<rect width="100" height="100" rx="23" fill="${LIME}"/>${tracks(100, 100, 74)}`);
const tileSmall = svg(100, 100, `<rect width="100" height="100" rx="23" fill="${LIME}"/>${tracks(100, 100, 84, PAINT.slice(1), art.MARK_SMALL)}`);
const square = (share) => svg(100, 100, tracks(100, 100, share), LIME);
const round = svg(100, 100, `<circle cx="50" cy="50" r="50" fill="${LIME}"/>${tracks(100, 100, 62)}`);

// Web app
fs.writeFileSync(at("public/favicon.svg"), tileSmall);
for (const s of [16, 32, 48]) png(`public/icons/favicon-${s}.png`, tileSmall, s);
png("public/icons/icon-192.png", tile, 192);
png("public/icons/icon-512.png", tile, 512);
png("public/icons/apple-touch-icon.png", square(72), 180, 180, { flat: true });
png("public/icons/maskable-512.png", square(58), 512, 512, { flat: true });
png("public/icons/icon-monochrome-512.png", svg(100, 100, tracks(100, 100, 66, [INK, INK, INK])), 512);
for (const name of ["lockup-on-light", "lockup-on-dark"]) fs.copyFileSync(at("brand/logos", `treadmark-${name}.svg`), at("public/brand", `treadmark-${name}.svg`));

// Android: legacy, round and adaptive launcher icons, then the splash
const res = "android/app/src/main/res";
for (const [dpi, k] of [["mdpi", 1], ["hdpi", 1.5], ["xhdpi", 2], ["xxhdpi", 3], ["xxxhdpi", 4]]) {
  png(`${res}/mipmap-${dpi}/ic_launcher.png`, tile, 48 * k);
  png(`${res}/mipmap-${dpi}/ic_launcher_round.png`, round, 48 * k);
  png(`${res}/mipmap-${dpi}/ic_launcher_foreground.png`, svg(108, 108, tracks(108, 108, 50)), 108 * k);
}
const splash = (file, w, h) => png(file, svg(w, h, tracks(w, h, Math.min(w, h) * 0.34), LIME), w, h, { flat: true });
splash(`${res}/drawable/splash.png`, 480, 320);
for (const [dpi, long, short] of [["mdpi", 480, 320], ["hdpi", 800, 480], ["xhdpi", 1280, 720], ["xxhdpi", 1600, 960], ["xxxhdpi", 1920, 1280]]) {
  splash(`${res}/drawable-land-${dpi}/splash.png`, long, short);
  splash(`${res}/drawable-port-${dpi}/splash.png`, short, long);
}

// Store and social
png("brand/marketing/play-store-icon-512.png", square(72), 512, 512, { flat: true });
png("brand/marketing/icon-1024.png", square(72), 1024, 1024, { flat: true });
png("brand/marketing/profile-picture-640.png", square(60), 640, 640, { flat: true });
const lockup = (name, x, y, h) => `<g transform="translate(${x} ${y}) scale(${h / 100})">${logo(name)}</g>`;
png("brand/marketing/play-feature-graphic.png", svg(1024, 500, wall(760, 340, 0.9) + lockup("lockup-on-light", 60, 218, 64), LIME), 1024, 500, { flat: true });
png("brand/marketing/wall-lime.png", svg(1600, 900, wall(900, 620, 1.3), LIME), 1600, 900, { flat: true });
png("brand/marketing/wall-white.png", svg(1600, 900, wall(900, 620, 1.3), PAGE), 1600, 900, { flat: true });

await Promise.all(jobs);

// favicon.ico: the three small PNGs in one file (ICO has allowed PNG entries since Windows Vista).
const entries = [16, 32, 48].map((s) => ({ s, data: fs.readFileSync(at(`public/icons/favicon-${s}.png`)) }));
const head = Buffer.alloc(6 + 16 * entries.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(entries.length, 4);
let offset = head.length;
entries.forEach(({ s, data }, i) => {
  const o = 6 + 16 * i;
  head.writeUInt8(s, o); head.writeUInt8(s, o + 1); head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(data.length, o + 8); head.writeUInt32LE(offset, o + 12);
  offset += data.length;
});
fs.writeFileSync(at("public/favicon.ico"), Buffer.concat([head, ...entries.map((e) => e.data)]));
console.log(`${jobs.length} images and favicon.ico written.`);
