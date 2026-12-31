// The glossary check on lines made up to break it.   node --test scripts/i18n/glossary.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { disagreements, judge } from "./glossary-rules.mjs";

const GLOSSARY = {
  layer: { en: ["layer", "layers"], where: "", es: { word: "capa", forms: ["capa", "capas"] }, fr: { word: "calque", forms: ["calque", "calques"] } },
};
const line = (key, en, es, fr) => ({ surface: "editor", file: "demo", key, en, es, fr });
const found = (...lines) => disagreements(GLOSSARY, lines);

test("a line that names the term another way is found", () => {
  const planted = found(line("add", "Add a layer", "Añadir nivel", "Ajouter un calque"));
  assert.deepEqual(planted.map((f) => [f.term, f.locale, f.id]), [["layer", "es", "editor/demo/add"]]);
  assert.equal(judge(planted, []).unknown.length, 1);
});

test("the glossary's word passes in any case, plural or after an apostrophe", () => {
  assert.deepEqual(found(line("a", "Layers", "CAPAS", "Pas d’calque"), line("b", { one: "{n} layer", other: "{n} layers" }, "{n} capas", "{n} calques")), []);
});

test("a word that only contains the term's word does not count as it", () => {
  assert.equal(found(line("a", "Layer", "Capataz", "Calque")).length, 1);
});

test("variables, tags and file names are not words", () => {
  assert.deepEqual(found(line("a", "Open {layer} in src/layer.rs", "Abrir", "Ouvrir")), []);
});

test("an allowed line passes, counted by whether it uses another word", () => {
  const planted = found(line("a", "Layer", "Nivel", "Calque"), line("b", "On the layer above", "Arriba", "Calque"));
  const verdict = judge(planted, [
    { term: "layer", locale: "es", says: "nivel", lines: ["editor/demo/a"] },
    { term: "layer", locale: "es", because: "Reworded.", lines: ["editor/demo/b"] },
  ]);
  assert.deepEqual([verdict.unknown.length, verdict.unused.length, verdict.other.length, verdict.reworded.length], [0, 0, 1, 1]);
});

test("an allowed line that now agrees must leave the list", () => {
  assert.equal(judge([], [{ term: "layer", locale: "es", says: "nivel", lines: ["editor/demo/a"] }]).unused.length, 1);
});
