#!/usr/bin/env node
// Make the web files for the photographs: node brand/scripts/build-photos.mjs
// Reads brand/photos/*.jpg (the masters) and writes public/photos/*.{avif,webp}, small enough for slow 4G,
// then the small copies of the sample report's photos (public/sample/small).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const OUT = path.join(ROOT, "public", "photos");

// name: [master, width, AVIF quality, crop as [left, top, width, height] of the master]
const SHOTS = {
  hero: ["wall-phone", 960, 60],
  "hero-wide": ["wall-wide", 1920, 60],
  detail: ["detail", 900, 50],
  wall: ["wall-detail", 900, 60, [0, 60, 1200, 600]],
};

fs.mkdirSync(OUT, { recursive: true });
for (const [name, [master, width, quality, crop]] of Object.entries(SHOTS)) {
  let img = sharp(path.join(ROOT, "brand", "photos", `${master}.jpg`));
  if (crop) img = img.extract({ left: crop[0], top: crop[1], width: crop[2], height: crop[3] });
  img = img.resize({ width, withoutEnlargement: true });
  const [avif, webp] = await Promise.all([img.clone().avif({ quality, effort: 6 }).toFile(path.join(OUT, `${name}.avif`)), img.clone().webp({ quality: quality + 14, effort: 6 }).toFile(path.join(OUT, `${name}.webp`))]);
  console.log(`${name}: ${avif.width}x${avif.height}, avif ${Math.round(avif.size / 1024)} KB, webp ${Math.round(webp.size / 1024)} KB`);
}

const SAMPLE = path.join(ROOT, "public", "sample");
fs.mkdirSync(path.join(SAMPLE, "small"), { recursive: true });
let total = 0;
for (const file of fs.readdirSync(SAMPLE).filter((f) => f.endsWith(".webp"))) {
  const { size } = await sharp(path.join(SAMPLE, file)).resize({ width: 400 }).webp({ quality: 70, effort: 6 }).toFile(path.join(SAMPLE, "small", file));
  total += size;
}
console.log(`sample thumbnails: ${Math.round(total / 1024)} KB in all`);
