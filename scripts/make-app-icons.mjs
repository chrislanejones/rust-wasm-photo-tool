#!/usr/bin/env node
// Draw the editor's install icons (ADR-123) from app/public/favicon.svg:
//
//   pnpm icons:app      PW_CHROMIUM_PATH=… to use another Chromium.
//
//   icon-192.png, icon-512.png   the favicon as it is, round corners and all
//   icon-maskable-512.png        the square to its edges and the horse smaller:
//                                a round Android mask keeps only the middle 80 %
//   apple-touch-icon.png         180 px and opaque: iOS ignores the manifest,
//                                rounds the corners itself, and paints
//                                transparent ones black
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), "../app/public");
const favicon = readFileSync(join(PUBLIC, "favicon.svg"), "utf8");
const swap = (svg, from, to) => {
  if (!svg.includes(from)) throw new Error(`favicon.svg changed: ${from} is not in it`);
  return svg.replace(from, to);
};
const square = swap(favicon, ' rx="220"', "");
const inset = swap(square, 'x="70" y="70" width="860" height="860"', 'x="180" y="180" width="640" height="640"');

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH || undefined });
for (const [name, size, svg] of [
  ["icon-192", 192, favicon],
  ["icon-512", 512, favicon],
  ["icon-maskable-512", 512, inset],
  ["apple-touch-icon", 180, square],
]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg:first-of-type{display:block}body>svg{width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({ path: join(PUBLIC, `${name}.png`), omitBackground: true });
  await page.close();
  console.log(`wrote app/public/${name}.png`);
}
await browser.close();
