// Rebuilds data/emoji.tsv from the emojibase-data npm package (MIT).
//   npm pack emojibase-data && tar xzf emojibase-data-*.tgz
//   node tools/make-emoji.mjs package > data/emoji.tsv
// Columns: emoji, group, name, search words, five skin tones (space separated).
import { readFileSync } from "node:fs";

const root = process.argv[2];
const read = (file) => JSON.parse(readFileSync(`${root}/en/${file}`, "utf8"));
const shortcodes = read("shortcodes/emojibase.json");

const rows = read("data.json")
  .filter((e) => e.group !== undefined && e.group !== 2)
  .sort((a, b) => a.order - b.order)
  .map((e) => {
    const codes = [shortcodes[e.hexcode] ?? []].flat();
    const words = [...new Set([...(e.tags ?? []), ...codes.map((c) => c.replaceAll("_", " "))])];
    const tones = (e.skins ?? []).filter((s) => typeof s.tone === "number");
    const skins = tones.length === 5 ? tones.sort((a, b) => a.tone - b.tone).map((s) => s.emoji) : [];
    return [e.emoji, e.group, e.label, words.join(", "), skins.join(" ")].join("\t");
  });
console.log(rows.join("\n"));
