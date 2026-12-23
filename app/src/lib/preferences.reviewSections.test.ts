import { describe, it, expect } from "vitest";
import { DEFAULT_PREFERENCES, parsePreferences, serializePreferences } from "./preferences";

// What Review opens with (Settings › General) is a saved preference.
const read = (reviewSections: unknown) =>
  parsePreferences(JSON.stringify({ reviewSections }))?.reviewSections;

describe("the Review sections preference", () => {
  it("is History, Reselect, Layers for a new user and for a blob saved before it existed", () => {
    expect(DEFAULT_PREFERENCES.reviewSections).toEqual(["history", "reselect", "layers"]);
    expect(parsePreferences("{}")?.reviewSections).toEqual(["history", "reselect", "layers"]);
  });

  it("keeps the order chosen through a round trip, and an empty list stays empty", () => {
    for (const reviewSections of [["combine", "history"], []] as const) {
      const blob = serializePreferences({ ...DEFAULT_PREFERENCES, reviewSections: [...reviewSections] });
      expect(parsePreferences(blob)?.reviewSections).toEqual(reviewSections);
    }
  });

  it("holds a stored list to known sections, once each, three at most", () => {
    expect(read(["layers", "layers", "brushes", 4, "history"])).toEqual(["layers", "history"]);
    expect(read(["combine", "histogram", "layers", "history"])).toEqual(["combine", "histogram", "layers"]);
    expect(read("history")).toEqual(["history", "reselect", "layers"]);
  });
});
