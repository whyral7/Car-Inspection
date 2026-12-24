// Draws the dial, radio and lamp artwork: node art.mjs (needs Playwright). Writes a PNG beside each SVG.
import fs from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const here = new URL(".", import.meta.url).pathname;
const browser = await chromium.launch();
for (const file of fs.readdirSync(here).filter((f) => f.endsWith(".svg"))) {
  const svg = fs.readFileSync(here + file, "utf8");
  const [, w, h] = svg.match(/width="(\d+)" height="(\d+)"/);
  const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) } });
  await page.setContent(`<body style="margin:0;background:transparent">${svg}`);
  await page.screenshot({ path: here + file.replace(".svg", ".png"), omitBackground: true });
}
await browser.close();
