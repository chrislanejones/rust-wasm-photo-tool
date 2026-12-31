#!/usr/bin/env node
// pnpm i18n:stale — translations whose English changed after they were written.
//
// A warning, never a failure: a release can change English before anyone can
// check the Spanish. scripts/guardrails.sh runs it, and the gate shows its
// WARN lines. When a translation is right again: pnpm i18n:stamp <line>.
//   --all   every line, not the first ten
import { readFileSync } from "node:fs";
import { allLines, flat, voiceLines } from "./lines.mjs";
import { compare, unpack } from "./stale-rules.mjs";

const stamps = unpack(JSON.parse(readFileSync(new URL("../../shared/i18n/hashes.json", import.meta.url), "utf8")));
const lines = [...(await allLines()), ...(await voiceLines())];
const { stale, fresh, gone } = compare(lines, stamps);
const shown = process.argv.includes("--all") ? stale : stale.slice(0, 10);
const short = (m) => (flat(m).length > 90 ? `${flat(m).slice(0, 90)}…` : flat(m));

if (stale.length) console.log(`WARN i18n-stale: the English of ${stale.length} translated line${stale.length > 1 ? "s" : ""} changed.`);
for (const { id, locales, line } of shown) {
  console.log(`WARN   ${id} (${locales.map((l) => (l === "gb" ? "en-GB" : l)).join(", ")})`);
  console.log(`WARN     en: ${short(line.en)}`);
  for (const l of locales) console.log(`WARN     ${l}: ${short(line[l])}`);
}
if (stale.length > shown.length) console.log(`WARN   …and ${stale.length - shown.length} more: pnpm i18n:stale --all`);
if (stale.length) console.log("WARN   Right as they are, or fixed? pnpm i18n:stamp <line>");
if (fresh.length || gone.length) console.log(`WARN i18n-stale: ${fresh.length} new line(s) without a stamp, ${gone.length} stamp(s) without a line. Run pnpm i18n:stamp.`);
if (!stale.length && !fresh.length && !gone.length) console.log(`  ok i18n-stale (${lines.length} lines, none stale)`);
