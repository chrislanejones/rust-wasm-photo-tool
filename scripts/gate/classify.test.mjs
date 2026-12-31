// The classifier's own tests.   node --test scripts/gate/classify.test.mjs
//
// The rule they pin: a test file takes the lane of the area it tests. A test
// beside one feature is that feature's lane; a test of an L3 area (the
// feature-registration contract, undo, persistence) stays L3.
//
// The case that started it (day log 12-05, #573): adding Zoom, a feature with
// a shortcut, meant adding a row to `BOUND_TO` in the L3 `registry.test.ts`,
// so a UI change ran the full 33-minute suite. A feature's shortcut proof now
// lives in its own `*.feature.ts` (`boundTo`), and the last test below keeps
// per-feature rows out of the L3 registry files for good.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { classify, laneOf, plan } from "./classify.mjs";
import { ROOT, git } from "./fingerprint.mjs";

const REGISTRY_DIR = "app/src/features/registry/";

/** What a shortcut feature like Zoom touches: its definition, the surfaces
 *  that show it, their test, its browser spec. Real paths, so a rename here
 *  fails loudly instead of testing a path nobody uses. */
const SHORTCUT_FEATURE_CHANGE = [
  "app/src/features/canvas/zoom.feature.ts",
  "app/src/features/canvas/canvasMenu/menuControls.tsx",
  "app/src/features/canvas/canvasMenu/FallbackCanvasMenu.test.tsx",
  "e2e/canvas-menu-appwide-row.spec.ts",
];

const tracked = (glob) => git(["ls-files", "-z", "--", glob]).split("\0").filter(Boolean);

test("the example paths exist", () => {
  for (const p of SHORTCUT_FEATURE_CHANGE) assert.ok(existsSync(join(ROOT, p)), p);
});

test("a new feature with a shortcut is L1: definition, surfaces, their tests", () => {
  const c = classify({ files: SHORTCUT_FEATURE_CHANGE });
  assert.equal(c.lane, "L1", JSON.stringify(c.files.filter((f) => f.lane !== "L1")));
});

test("the shared registration contract stays L3, and so does its test", () => {
  assert.equal(laneOf(`${REGISTRY_DIR}defineFeature.ts`).lane, "L3");
  assert.equal(laneOf(`${REGISTRY_DIR}registry.test.ts`).lane, "L3");
  assert.equal(classify({ files: [...SHORTCUT_FEATURE_CHANGE, `${REGISTRY_DIR}registry.test.ts`] }).lane, "L3");
});

test("a test file follows its area's lane", () => {
  const cases = [
    ["app/src/features/canvas/canvasMenu/FallbackCanvasMenu.test.tsx", "L1"],
    [tracked("app/src/lib/engine/*.test.ts")[0], "L2"],
    [tracked("app/src/lib/dexie/*.test.ts")[0], "L3"],
    [tracked("app/src/lib/oplog*.test.ts")[0], "L3"],
    [tracked("app/src/lib/undo*.test.ts")[0], "L3"],
  ];
  for (const [path, lane] of cases) {
    assert.ok(path, `no tracked test for an expected ${lane} case`);
    assert.equal(laneOf(path).lane, lane, path);
  }
});

test("Mouse Companion alone is L0 and starts no Image Horse build or browser", () => {
  const files = tracked("mouse-companion/**");
  assert.ok(files.length > 0, "no tracked files under mouse-companion/");
  const c = classify({ files });
  assert.equal(c.lane, "L0", JSON.stringify(c.files.filter((f) => f.lane !== "L0")));
  const p = plan(c);
  assert.deepEqual([p.rust, p.wasm, p.appBuild, p.e2e.mode, p.unit], [false, false, false, "none", "none"]);
});

test("Mouse Companion does not lower the lane of a change beside it", () => {
  assert.equal(classify({ files: ["mouse-companion/src/app.cpp", "src/ops.rs"] }).lane, "L3");
  assert.equal(laneOf("mouse-companion-other/x.cpp").lane, "L3");
});

test("the L3 registry files key nothing by one feature's id (its proof lives in its *.feature.ts)", () => {
  const ids = new Set();
  for (const file of tracked("app/src/**/*.feature.ts"))
    for (const m of readFileSync(join(ROOT, file), "utf8").matchAll(/\bid:\s*["']([^"']+)["']/g)) ids.add(m[1]);
  assert.ok(ids.size > 0, "found no feature ids: the *.feature.ts scan is broken");
  const rows = [];
  for (const file of tracked(`${REGISTRY_DIR}**`)) {
    const src = readFileSync(join(ROOT, file), "utf8");
    for (const id of ids)
      if (new RegExp(`["'\`]${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'\`]\\s*:`).test(src)) rows.push(`${file}: "${id}":`);
  }
  assert.deepEqual(rows, [], "a per-feature row in an L3 registry file makes every such feature an L3 change");
});
