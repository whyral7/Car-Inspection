#!/usr/bin/env node
// Example pictures for the photo guide: node brand/photos/render/guide.mjs <folder with s_*.png renders>
// Writes public/guide/*.webp (every angle), and public/sample for the angles nobody has shot on the real car yet.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const from = process.argv[2] ?? ".";
const pub = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../../public");
const NOT_SHOT = ["engine", "chassis", "boot", "spare"];
fs.mkdirSync(path.join(pub, "guide"), { recursive: true });

for (const file of fs.readdirSync(from)) {
  const key = file.match(/^s_(.+)\.png$/)?.[1];
  if (!key) continue;
  const img = sharp(path.join(from, file));
  const { size } = await img.clone().webp({ quality: 72, effort: 6 }).toFile(path.join(pub, "guide", `${key}.webp`));
  if (NOT_SHOT.includes(key)) await img.clone().webp({ quality: 78, effort: 6 }).toFile(path.join(pub, "sample", `${key}.webp`));
  console.log(`${key}: ${Math.round(size / 1024)} KB`);
}
