// The stale check on lines made up to go stale.   node --test scripts/i18n/stale.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { compare, pack, restamp, unpack } from "./stale-rules.mjs";

const line = (key, en, rest) => ({ surface: "editor", file: "demo", key, en, ...rest });
const before = [line("a", "Save", { es: "Guardar", fr: "Enregistrer" }), line("b", "Color", { es: "Color", fr: "Couleur", gb: "Colour" })];
const stamps = restamp(before, {});
const after = [line("a", "Save now", { es: "Guardar", fr: "Enregistrer" }), before[1]];
const stale = (lines, s) => compare(lines, s).stale.map((x) => [x.id, x.locales.join()]);

test("nothing is stale right after a stamp", () => {
  assert.deepEqual(compare(before, stamps), { stale: [], fresh: [], gone: [] });
});

test("a line whose English changed is stale in every language it has", () => {
  assert.deepEqual(stale(after, stamps), [["editor/demo/a", "es,fr"]]);
});

test("a changed plural form counts", () => {
  const one = [line("n", { one: "{n} photo", other: "{n} photos" }, { es: "x" })];
  const two = [line("n", { one: "{n} photo", other: "{n} pictures" }, { es: "x" })];
  assert.equal(stale(two, restamp(one, {})).length, 1);
});

test("stamping without a name leaves a stale line stale", () => {
  assert.equal(stale(after, restamp(after, stamps)).length, 1);
});

test("one language can be stamped without the other", () => {
  const next = restamp(after, stamps, (id, l) => id === "editor/demo/a" && l === "es");
  assert.deepEqual(stale(after, next), [["editor/demo/a", "fr"]]);
  assert.deepEqual(stale(after, restamp(after, next, () => true)), []);
});

test("a new line asks for a stamp, and a removed one gives its up", () => {
  const moved = [before[0], line("c", "New", { es: "Nuevo" })];
  assert.deepEqual(compare(moved, stamps), { stale: [], fresh: ["editor/demo/c"], gone: ["editor/demo/b"] });
  assert.deepEqual(Object.keys(restamp(moved, stamps)), ["editor/demo/a", "editor/demo/c"]);
});

test("a line with no translation yet is not a stale one", () => {
  assert.deepEqual(compare([line("x", "Soon", {})], {}), { stale: [], fresh: [], gone: [] });
});

test("the file's shape loses nothing", () => {
  const odd = { "editor/demo/a/b.c": "1", "site/home/x": { es: "1", fr: "2" } };
  assert.deepEqual(unpack(pack(odd)), odd);
});
