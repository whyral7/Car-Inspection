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
const YELLOW = color["yellow-400"], DEEP = color["yellow-500"], INK = color["tyre-900"];

const art = Object.fromEntries([...fs.readFileSync(at("lib/brand/artwork.ts"), "utf8").matchAll(/^export const (\w+) = (.*) as const;$/gm)].map((m) => [m[1], JSON.parse(m[2])]));
const logo = (name) => fs.readFileSync(at("brand/logos", `treadmark-${name}.svg`), "utf8").replace(/^<svg[^>]*>|<\/svg>\s*$/g, "");

/** The bare ribs centred in a w x h canvas, `size` wide. */
const ribs = (w, h, size, fill) => {
  const k = size / art.RIBS.width;
  return `<path fill="${fill}" transform="translate(${w / 2 - size / 2 - size * 0.006} ${h / 2 - (art.RIBS.height * k) / 2}) scale(${k})" d="${art.RIBS.d}"/>`;
};
/** The tread pattern over a rectangle, tone on tone. */
const tread = (x, y, w, h, scale, fill) =>
  `<defs><pattern id="t${x}" width="${art.TREAD.width}" height="${art.TREAD.height}" patternUnits="userSpaceOnUse" patternTransform="translate(${x} ${y}) scale(${scale})"><path fill="${fill}" d="${art.TREAD.d}"/></pattern></defs><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#t${x})"/>`;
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

const tile = svg(100, 100, logo("mark"));
const tileSmall = svg(100, 100, logo("mark-small"));
const square = (share) => svg(100, 100, ribs(100, 100, share, INK), YELLOW);
const round = svg(100, 100, `<circle cx="50" cy="50" r="50" fill="${YELLOW}"/>${ribs(100, 100, 58, INK)}`);

// Web app
fs.writeFileSync(at("public/favicon.svg"), svg(100, 100, logo("mark-small")));
for (const s of [16, 32, 48]) png(`public/icons/favicon-${s}.png`, tileSmall, s);
png("public/icons/icon-192.png", tile, 192);
png("public/icons/icon-512.png", tile, 512);
png("public/icons/apple-touch-icon.png", square(66), 180, 180, { flat: true });
png("public/icons/maskable-512.png", square(56), 512, 512, { flat: true });
png("public/icons/icon-monochrome-512.png", svg(100, 100, ribs(100, 100, 62, INK)), 512);
for (const name of ["lockup-on-light", "lockup-on-dark"]) fs.copyFileSync(at("brand/logos", `treadmark-${name}.svg`), at("public/brand", `treadmark-${name}.svg`));

// Android: legacy, round and adaptive launcher icons, then the splash
const res = "android/app/src/main/res";
for (const [dpi, k] of [["mdpi", 1], ["hdpi", 1.5], ["xhdpi", 2], ["xxhdpi", 3], ["xxxhdpi", 4]]) {
  png(`${res}/mipmap-${dpi}/ic_launcher.png`, tile, 48 * k);
  png(`${res}/mipmap-${dpi}/ic_launcher_round.png`, round, 48 * k);
  png(`${res}/mipmap-${dpi}/ic_launcher_foreground.png`, svg(108, 108, ribs(108, 108, 44, INK)), 108 * k);
}
const splash = (file, w, h) => png(file, svg(w, h, ribs(w, h, Math.min(w, h) * 0.3, INK), YELLOW), w, h, { flat: true });
splash(`${res}/drawable/splash.png`, 480, 320);
for (const [dpi, long, short] of [["mdpi", 480, 320], ["hdpi", 800, 480], ["xhdpi", 1280, 720], ["xxhdpi", 1600, 960], ["xxxhdpi", 1920, 1280]]) {
  splash(`${res}/drawable-land-${dpi}/splash.png`, long, short);
  splash(`${res}/drawable-port-${dpi}/splash.png`, short, long);
}

// Store and social
png("brand/marketing/play-store-icon-512.png", square(66), 512, 512, { flat: true });
png("brand/marketing/icon-1024.png", square(66), 1024, 1024, { flat: true });
png("brand/marketing/profile-picture-640.png", square(54), 640, 640, { flat: true });
const lockup = (name, x, y, h) => `<g transform="translate(${x} ${y}) scale(${h / 100})">${logo(name)}</g>`;
png("brand/marketing/play-feature-graphic.png", svg(1024, 500, tread(0, 0, 1024, 500, 1.5, DEEP) + `<rect x="0" y="0" width="1024" height="500" fill="${YELLOW}" opacity="0.35"/>` + lockup("lockup-on-yellow", 512 - (art.WORD.x + art.WORD.width) * 0.7, 180, 140), YELLOW), 1024, 500, { flat: true });
png("brand/marketing/pattern-yellow.png", svg(1600, 900, tread(0, 0, 1600, 900, 2, DEEP), YELLOW), 1600, 900, { flat: true });
png("brand/marketing/pattern-black.png", svg(1600, 900, tread(0, 0, 1600, 900, 2, color["tyre-800"]), INK), 1600, 900, { flat: true });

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
