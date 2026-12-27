import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readIhorse } from "./read";
import { projectPrivacyNotes } from "./format";

// The committed sample projects, each one this version of the format still reads.
//
// "Gifts at the Manger" (`pnpm sample:ihorse nativity`) is the one people open:
// from Settings › "Explore a sample project" and on the site's /ihorse page. The
// two deploy apart, so each has a copy. The small drawn landscape
// (`pnpm sample:ihorse`) is the end-to-end tests' project.
const ROOT = join(__dirname, "..", "..", "..", "..");
const SAMPLE = "gifts-at-the-manger.ihorse";
const APP_SAMPLE = join(ROOT, "app", "public", "samples", SAMPLE);
const NATIVITY = join(ROOT, "marketing", "public", "samples", SAMPLE);
const LANDSCAPE = join(ROOT, "e2e", "fixtures", "sample-project.ihorse");

describe("the sample project in the editor", () => {
  it("is Gifts at the Manger, the same file as the site's", () => {
    expect(readFileSync(APP_SAMPLE).equals(readFileSync(NATIVITY)), "rerun pnpm sample:ihorse nativity").toBe(true);
    const pane = readFileSync(join(ROOT, "app", "src", "components", "ExportPane.tsx"), "utf8");
    expect(pane, "Settings opens it").toContain(`samples/${SAMPLE}`);
  });
});

describe("the small sample the end-to-end tests drop", () => {
  it("is a current project with something of each kind to show", async () => {
    const p = await readIhorse(new Blob([readFileSync(LANDSCAPE)]));
    const m = p.manifest;
    expect(m.layers.map((l) => l.name)).toEqual(["Canvas", "Photo", "Warm tone", "Notes", "Private notes"]);
    expect(m.layers.reduce((n, l) => n + l.texts.length, 0)).toBe(3);
    expect(m.layers.flatMap((l) => l.shapes).map((s) => s.kind)).toEqual([4, 5, 5]); // an arrow, two pins
    expect(m.layers.filter((l) => l.mask)).toHaveLength(1);
    expect(m.layers.filter((l) => l.overlay)).toHaveLength(1);
    expect(projectPrivacyNotes(m)).toEqual(expect.arrayContaining([expect.stringMatching(/1 hidden layer/)]));
    expect((await p.mergedPng()).length).toBeGreaterThan(1000);
  });
});

describe("Gifts at the Manger", () => {
  it("is the home page's 15-layer scene, with something of each kind to show", async () => {
    const p = await readIhorse(new Blob([readFileSync(NATIVITY)]));
    const m = p.manifest;
    expect([m.width, m.height]).toEqual([1536, 1024]);
    const names = m.layers.map((l) => l.name);
    expect(names).toHaveLength(18);
    expect(names.slice(0, 2)).toEqual(["Bethlehem at midnight", "Warm tone"]);
    expect(names.slice(-3)).toEqual(["Gilded corners", "Notes", "Private notes"]);
    expect(m.layers.reduce((n, l) => n + l.texts.length, 0)).toBe(3);
    expect(m.layers.flatMap((l) => l.shapes).map((s) => s.kind)).toEqual([4, 5, 5]); // an arrow, two pins
    expect(m.layers.filter((l) => l.mask)).toHaveLength(1);
    expect(m.layers.filter((l) => l.overlay)).toHaveLength(1);
    expect(projectPrivacyNotes(m)).toEqual(expect.arrayContaining([expect.stringMatching(/1 hidden layer/)]));
  });
});
