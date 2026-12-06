// `pnpm create:feature` (scripts/create-feature.mjs): what it refuses, that a
// dry run writes nothing, that it never overwrites, and that its output is
// exactly the committed example in src/dev/example-panel/ — which the gate
// typechecks, lints and tests on every run, so the templates cannot rot.
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
// @ts-expect-error: a plain .mjs script, no types
import { createFeature, nameProblem, panelFiles } from "../../../scripts/create-feature.mjs";

const temps: string[] = [];
function tempRepo(): string {
  const repo = mkdtempSync(join(tmpdir(), "create-feature-"));
  mkdirSync(join(repo, "app", "src", "features"), { recursive: true });
  temps.push(repo);
  return repo;
}
afterEach(() => {
  for (const d of temps.splice(0)) rmSync(d, { recursive: true, force: true });
});
const tree = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name).slice(dir.length + 1))
    .sort();

describe("names", () => {
  it.each([
    ["", /required/],
    ["../escape", /not a feature name/],
    ["a/b", /not a feature name/],
    ["/abs", /not a feature name/],
    ["Color-Balance", /not a feature name/],
    ["color_balance", /not a feature name/],
    ["-x", /not a feature name/],
    ["x-", /not a feature name/],
    ["a--b", /not a feature name/],
    ["1st", /not a feature name/],
    ["x".repeat(41), /longer than 40/],
    ["registry", /existing area/],
  ])("refuses %j", (name, why) => {
    expect(nameProblem(name)).toMatch(why);
    const repo = tempRepo();
    expect(() => createFeature({ name, type: "panel", repo })).toThrow(why);
    expect(tree(repo)).toEqual([]);
  });

  it("accepts lowercase hyphenated words", () => {
    expect(nameProblem("color-balance")).toBeNull();
    expect(nameProblem("levels2")).toBeNull();
  });
});

it("refuses a type it cannot generate, naming the ones it can", () => {
  expect(() => createFeature({ name: "soft-glow", type: "brush", repo: tempRepo() })).toThrow(/supported: panel/);
});

it("--dry-run lists the files and writes nothing", () => {
  const repo = tempRepo();
  const r = createFeature({ name: "color-balance", type: "panel", dryRun: true, repo });
  expect(r.files).toEqual([
    "app/src/features/color-balance/color-balance.feature.ts",
    "app/src/features/color-balance/ColorBalancePanel.tsx",
    "app/src/features/color-balance/ColorBalancePanel.test.tsx",
  ]);
  expect(tree(repo)).toEqual([]);
});

it("writes the three files once, then refuses to touch them", () => {
  const repo = tempRepo();
  createFeature({ name: "color-balance", type: "panel", repo });
  const dir = join(repo, "app", "src", "features", "color-balance");
  expect(tree(dir)).toEqual(["ColorBalancePanel.test.tsx", "ColorBalancePanel.tsx", "color-balance.feature.ts"]);
  writeFileSync(join(dir, "ColorBalancePanel.tsx"), "// my work");
  expect(() => createFeature({ name: "color-balance", type: "panel", repo })).toThrow(/already exists/);
  expect(readFileSync(join(dir, "ColorBalancePanel.tsx"), "utf8")).toBe("// my work");
});

it("refuses an id another definition already uses, writing nothing", () => {
  const repo = tempRepo();
  mkdirSync(join(repo, "app", "src", "elsewhere"), { recursive: true });
  writeFileSync(join(repo, "app", "src", "elsewhere", "x.feature.ts"), 'defineFeature({ id: "panel.color-balance" })');
  expect(() => createFeature({ name: "color-balance", type: "panel", repo })).toThrow(/already defined in app\/src\/elsewhere/);
  expect(tree(join(repo, "app", "src", "features"))).toEqual([]);
});

it("generates exactly the committed example (src/dev/example-panel)", () => {
  const files = panelFiles("example-panel") as Record<string, string>;
  const dir = join(__dirname, "example-panel");
  expect(tree(dir)).toEqual(Object.keys(files).sort());
  for (const [file, body] of Object.entries(files)) {
    expect(readFileSync(join(dir, file), "utf8"), `${file} differs from the generator's output`).toBe(body);
  }
});
