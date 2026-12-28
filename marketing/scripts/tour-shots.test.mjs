// The tool pages show the home tour's screenshots, with the tour's own words
// (PARKING_LOT 12-16-2026). The older k_* set and s8 were car photos laid over
// fixture screenshots, some without a browser around them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { TOOL_PAGES } from "../src/data/toolPages.ts";
import { SHOTS } from "../src/data/shots.ts";

const OLD = /\/(k_\w+|s8)\.webp$/;
const publicFile = (src) => new URL(`../public${src}`, import.meta.url);

test("no tool page or timeline frame shows an old tool screenshot, and every file exists", () => {
  const all = [...TOOL_PAGES.map((p) => [p.slug, p.image.src]), ...SHOTS.map((s) => [s.id ?? s.src, s.src])];
  assert.deepEqual(all.filter(([, src]) => OLD.test(src)), []);
  assert.deepEqual(all.filter(([, src]) => !existsSync(publicFile(src))), []);
});

/** A locale's words, read from its source: the copy modules import the site's
 *  own code, which Node cannot load bare. `lang` falls back to US English. */
function said(lang, file, key) {
  for (const l of [lang, "en-US"]) {
    const path = new URL(`../src/i18n/${l}/${file}.ts`, import.meta.url);
    const found = new RegExp(`"${key.replaceAll(".", "\\.")}":\\s*("(?:[^"\\\\]|\\\\.)*")`).exec(readFileSync(path, "utf8"));
    if (found) return JSON.parse(found[1]);
  }
  throw new Error(`no ${key} in ${file}`);
}

test("a tour screenshot is described in the home tour's words, in every language", () => {
  const tour = TOOL_PAGES.map((p) => [p.slug.slice(1), /tour-(\w+)\.webp$/.exec(p.image.src)?.[1]]).filter(([, id]) => id);
  assert.equal(tour.length, 8);
  for (const lang of ["en-US", "en-GB", "es", "fr"]) {
    for (const [page, id] of tour) {
      assert.equal(said(lang, "toolPages", `${page}.image`), said(lang, "home", `tool.${id}.alt`), `${lang} ${page}`);
    }
  }
});
