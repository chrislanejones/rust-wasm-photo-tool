#!/usr/bin/env node
// pnpm i18n:glossary — one word per concept (shared/i18n/glossary.ts).
//
// Fails on a Spanish or French line that doesn't use the glossary's word and
// isn't in shared/i18n/glossaryAllowed.ts, and on an entry there that no line
// needs. scripts/guardrails.sh runs it, so `pnpm gate` and CI both do.
//   --list   every known disagreement, for the native reader
import "./resolve-ts.mjs";
import { allLines } from "./lines.mjs";
import { disagreements, judge } from "./glossary-rules.mjs";

const { GLOSSARY } = await import("../../shared/i18n/glossary.ts");
const { GLOSSARY_ALLOWED } = await import("../../shared/i18n/glossaryAllowed.ts");

const lines = await allLines();
const { unknown, unused, other, reworded } = judge(disagreements(GLOSSARY, lines), GLOSSARY_ALLOWED);
const short = (text) => (text.length > 100 ? `${text.slice(0, 100)}…` : text);

if (process.argv.includes("--list")) {
  for (const group of GLOSSARY_ALLOWED.filter((g) => g.says))
    console.log(`${group.term} (${group.locale}): “${GLOSSARY[group.term][group.locale].word}”, but “${group.says}” in ${group.lines.length}\n${group.lines.map((l) => `    ${l}`).join("\n")}`);
}
for (const f of unknown) {
  const word = GLOSSARY[f.term][f.locale];
  console.log(`FAIL i18n-glossary ${f.locale} ${f.id}`);
  console.log(`     “${f.term}” is “${word.word}” in the glossary, and this line doesn't say it.`);
  console.log(`     en: ${short(f.en)}`);
  console.log(`     ${f.locale}: ${short(f.text)}`);
}
if (unknown.length) console.log("     Use the glossary's word, or list the line in shared/i18n/glossaryAllowed.ts with the reason.");
for (const key of unused) console.log(`FAIL i18n-glossary glossaryAllowed.ts lists “${key.split("\t").join(" · ")}”, which needs no entry (or has two). Remove it.`);
if (unknown.length || unused.length) process.exit(1);
console.log(
  `  ok i18n-glossary (${Object.keys(GLOSSARY).length} terms, ${lines.length} lines; ${other.length} say it with another word, ${reworded.length} allowed for another reason)`,
);
