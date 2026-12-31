// The reviewer's files, from lines made up for it.   node --test scripts/i18n/pack.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { partsOf, review, whereOf } from "./pack-rules.mjs";

const line = (surface, file, key, en, es) => ({ surface, file, key, en, es });
const lines = [
  line("site", "faq", "q", "A question?", "¿Una pregunta?"),
  line("editor", "files", "odd", "A | b `c` {n}", { one: "Un <b>paso</b>", other: "{n} pasos de más allá" }),
  line("editor", "chrome", "topbar.export", "Export", "Expor\u00adtar"),
];
const places = [{ surface: "editor", place: "edit/crop", shot: "shots/es/editor-edit-crop.webp", words: ["Exportar", "3 pasos de más allá"] }];
const where = whereOf(lines, "es", places);

test("a line is found in a picture as a label, or by its fixed words; only on its own surface", () => {
  assert.deepEqual(lines.map((l) => where.get(`${l.surface}/${l.file}/${l.key}`).shot !== undefined), [false, true, true]);
});

test("every line is in the files once, the top bar first, and long lists are split", () => {
  const parts = partsOf(lines, where);
  assert.equal(parts[0][0].title, "The top bar");
  assert.deepEqual(parts.flat().flatMap((s) => s.lines).map((l) => l.key).sort(), ["odd", "q", "topbar.export"]);
  assert.equal(partsOf(lines, where, 1).length, 3);
});

test("what Markdown would eat is escaped, and each file links back to the first", () => {
  const files = review({ lang: "es", language: "Spanish", parts: partsOf(lines, where, 1), where, settle: [], committed: true });
  const text = files.join("\n");
  assert.ok(text.includes("A \\| b \\`c\\` {n}"));
  assert.ok(text.includes("Un \\<b>paso\\</b> \\| {n} pasos"));
  assert.ok(files.slice(1).every((f) => f.includes("(review-es.md)")));
  assert.ok(files[0].includes("(review-es-2.md)") && files[0].includes("(review-es-3.md)"));
});
