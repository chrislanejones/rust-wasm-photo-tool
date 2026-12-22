import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readIhorse } from "./read";
import { projectPrivacyNotes } from "./format";

// The committed sample project (`pnpm sample:ihorse` writes it). Settings ›
// "Explore a sample project" opens the app's copy; the /ihorse page on the
// marketing site opens its own. They are the same file, and a project this
// version of the format still reads.
const ROOT = join(__dirname, "..", "..", "..", "..");
const APP_SAMPLE = join(ROOT, "app", "public", "samples", "sample-project.ihorse");
const SITE_SAMPLE = join(ROOT, "marketing", "public", "samples", "sample-project.ihorse");
// The site's viewers open the nativity instead (`pnpm sample:ihorse nativity`).
const NATIVITY = join(ROOT, "marketing", "public", "samples", "gifts-at-the-manger.ihorse");

describe("the sample project", () => {
  it("is one file, in the editor and on the site", () => {
    expect(readFileSync(SITE_SAMPLE).equals(readFileSync(APP_SAMPLE)), "rerun pnpm sample:ihorse").toBe(true);
  });

  it("is a current project with something of each kind to show", async () => {
    const p = await readIhorse(new Blob([readFileSync(APP_SAMPLE)]));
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

describe("the nativity sample on the site", () => {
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
