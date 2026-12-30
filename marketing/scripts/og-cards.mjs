// The share card of a translated page: /og/<language>/<page>.png, drawn while the
// site is built.
//
// The English cards are pictures in public/og, made by gen-og-images.mjs with a
// browser and committed, because a deploy should not download one. A hundred more
// of those would have to be redrawn by hand after every change to a title. These
// say the page's own title, so they are drawn from it, by a small SVG renderer
// with no browser. The design is gen-og-images.mjs's route card: change both.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { Resvg } from "@resvg/resvg-js";

const here = dirname(fileURLToPath(import.meta.url));
// Geist 500 and 700, cut from public/fonts/geist-latin-v5.woff2 (same license):
// the renderer reads neither woff2 nor a variable weight.
const font = {
  fontFiles: [500, 700].map((weight) => join(here, "og-fonts", `geist-${weight}.ttf`)),
  loadSystemFonts: false,
  defaultFontFamily: "Geist",
};
const LOGO = readFileSync(join(here, "..", "public", "Image-Horse-Logo.svg")).toString("base64");

const W = 1200;
const H = 630;
const PAD = 80;
const MAX_LINES = 4;
// tokens.css, as sRGB: the renderer has no oklch.
const INK = "#0d0504";
const PAPER = "#f3ede7";
const QUIET = "#bfb5ae";
const AMBER = "#fe860f";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const text = (s, { x = 0, y = 0, size, weight = 700, fill = PAPER, track = 0 }) =>
  `<text xml:space="preserve" x="${x}" y="${y}" font-family="Geist" font-size="${size}" font-weight="${weight}" letter-spacing="${track}" fill="${fill}">${esc(s)}</text>`;
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}">${body}</svg>`;

function widthOf(s, style) {
  const box = new Resvg(svg(text(s, { ...style, y: 200 })), { font }).getBBox();
  return box ? box.x + box.width : 0;
}

/** The title in as few lines as fit, and those as even as they can be: the
 *  narrowest column that needs no more lines (CSS's text-wrap: balance). */
function wrap(title, style, column) {
  // A no-break space stays inside its word, as French punctuation needs.
  const words = title.split(" ");
  const widths = words.map((w) => widthOf(w, style));
  const space = widthOf("n n", style) - widthOf("nn", style);
  const fill = (max) => {
    const lines = [];
    let used = Infinity;
    words.forEach((word, i) => {
      if (used + space + widths[i] > max) {
        lines.push(word);
        used = widths[i];
      } else {
        lines[lines.length - 1] += ` ${word}`;
        used += space + widths[i];
      }
    });
    return lines;
  };
  const fewest = fill(column);
  let narrow = Math.max(...widths);
  while (narrow < column && fill(narrow).length > fewest.length) narrow += 8;
  return { lines: narrow < column ? fill(narrow) : fewest, fits: Math.max(...widths) <= column };
}

/** The card as a PNG. `title` is the page's, `kicker` its name in the menu. */
export function shareCard({ title, kicker }) {
  let size = title.length > 52 ? 68 : 80;
  let set = wrap(title, { size, track: -0.03 * size }, 900);
  while (set.lines.length > MAX_LINES || !set.fits) {
    size -= 4;
    if (size < 40) throw new Error(`og-cards: this title does not fit its card: ${title}`);
    set = wrap(title, { size, track: -0.03 * size }, 900);
  }
  const leading = size * 1.04;
  const block = leading * set.lines.length;
  const top = 132 + (H - 132 - 102 - block - 33) / 2;
  const url = "imagehorse.app";
  const foot = { y: H - 78, size: 25, weight: 500 };
  const body = [
    `<defs><radialGradient id="glow"><stop offset="0" stop-color="#ff7400" stop-opacity=".28"/><stop offset=".68" stop-color="#ff7400" stop-opacity="0"/></radialGradient></defs>`,
    `<rect width="${W}" height="${H}" fill="${INK}"/>`,
    `<circle cx="930" cy="201" r="552" fill="url(#glow)"/>`,
    `<image x="${PAD}" y="72" width="60" height="60" xlink:href="data:image/svg+xml;base64,${LOGO}"/>`,
    text("Image Horse", { x: PAD + 80, y: 113, size: 30, track: -0.3 }),
    `<rect x="${PAD}" y="${top}" width="104" height="5" rx="2.5" fill="${AMBER}"/>`,
    ...set.lines.map((line, i) => text(line, { x: PAD, y: top + 33 + leading * (i + 0.8), size, track: -0.03 * size })),
    text(url, { x: PAD, ...foot, fill: AMBER }),
    text(kicker, { x: PAD + widthOf(url, foot) + 18, ...foot, fill: QUIET }),
  ].join("");
  return new Resvg(svg(body), { font }).render().asPng();
}
