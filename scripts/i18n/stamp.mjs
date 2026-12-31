#!/usr/bin/env node
// pnpm i18n:stamp — records which English each translation was checked against,
// in shared/i18n/hashes.json. `pnpm i18n:stale` lists what has moved since.
//
//   pnpm i18n:stamp                     new lines only, and drops the removed ones
//   pnpm i18n:stamp <line…>             these too, once their translations are right again
//   pnpm i18n:stamp <line…> --locale es only that language's (es, fr, gb)
//   pnpm i18n:stamp --all               every line: only after reading all of them
//
// A <line> is what the stale check prints (`editor/account/account.shared.title`).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { allLines, idOf, voiceLines } from "./lines.mjs";
import { LOCALES, compare, pack, restamp, unpack } from "./stale-rules.mjs";

const FILE = new URL("../../shared/i18n/hashes.json", import.meta.url);
const args = process.argv.slice(2);
const at = args.indexOf("--locale");
const locale = at < 0 ? null : args.splice(at, 2)[1];
const all = args.includes("--all");
const named = new Set(args.filter((a) => !a.startsWith("--")));

const lines = [...(await allLines()), ...(await voiceLines())];
const ids = new Set(lines.map(idOf));
const unknown = [...named].filter((id) => !ids.has(id));
if (unknown.length || (at >= 0 && !LOCALES.includes(locale))) {
  for (const id of unknown) console.error(`No line is called ${id}.`);
  if (at >= 0 && !LOCALES.includes(locale)) console.error("--locale is es, fr or gb.");
  process.exit(1);
}
const stamps = existsSync(FILE) ? unpack(JSON.parse(readFileSync(FILE, "utf8"))) : {};
const next = restamp(lines, stamps, (id, l) => (all || named.has(id)) && (!locale || l === locale));
writeFileSync(FILE, `${JSON.stringify(pack(next), null, 1)}\n`);
const left = compare(lines, next).stale.length;
console.log(`Stamped. ${Object.keys(next).length} lines, ${left} still stale${left ? " (pnpm i18n:stale)" : ""}.`);
