#!/usr/bin/env node
// Sample report photos: node brand/photos/render/samples.mjs <folder with s_*.png renders>
// Adds the two marks the sample report describes and writes public/sample/*.webp.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const from = process.argv[2] ?? ".";
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../../public/sample");
const line = (d, color, width, opacity) => `<path d="${d}" stroke="${color}" stroke-width="${width}" stroke-opacity="${opacity}" fill="none" stroke-linecap="round"/>`;

// Drawn over the 800 x 600 render.
const MARKS = {
  // Rear bumper, lower left, about 8 cm
  rear: line("M248 441 L259 437.5 L271 435", "#b9b3aa", 1.3, 0.8) + line("M252 443.5 L265 439.5", "#a9a39a", 0.8, 0.6),
  // Front-left door by the handle, about 5 cm
  front_left: line("M484 303 L491 306 L497 307.5", "#6f6a63", 1.1, 0.7) + line("M486 306 L494 309", "#8a857d", 0.8, 0.55),
};

// The cabin is much darker than the yard, as it is through a phone: lift it.
const LIFT = { dashboard: 1.7, front_seats: 1.35, rear_seats: 1.7, odometer: 1.3, boot: 1.12, spare: 1.2 };

for (const file of fs.readdirSync(from)) {
  const key = file.match(/^s_(front|left|right|rear|front_left|front_right|rear_left|rear_right|engine|chassis|odometer|dashboard|front_seats|rear_seats|boot|spare|tyre_(?:fl|fr|rl|rr))\.png$/)?.[1];
  if (!key) continue;
  let img = sharp(path.join(from, file));
  if (LIFT[key]) img = img.gamma(1, LIFT[key]);
  if (MARKS[key]) img = img.composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600">${MARKS[key]}</svg>`) }]);
  const { size } = await img.webp({ quality: 76, effort: 6 }).toFile(path.join(out, `${key}.webp`));
  console.log(`${key}: ${Math.round(size / 1024)} KB`);
}
