import { expect, it } from "vitest";
import { COLOR_PRESETS } from "./colorPresets";

// The looks people know, number by number, in the engine's own units. Enhance ›
// Presets and voice both read this one table, so a changed number changes both.
it("holds the twelve looks, number by number", () => {
  expect(COLOR_PRESETS.map((p) => [p.id, p.brightness, p.contrast, p.saturation, p.shadows, p.highlights])).toEqual([
    ["Enhance", 0.08, 1.25, 1.05, 14, 6],
    ["Vivid", 0, 1.5, 1.35, 0, 10],
    ["Fade", 0.06, 0.72, 0.85, 18, 0],
    ["Dark", -0.12, 1.1, 1, -10, 14],
    ["Warm", 0.05, 1.12, 1.22, 8, 12],
    ["Cool", 0.02, 1.18, 0.78, 0, 8],
    ["Mono", 0.02, 1.2, 0, 10, 8],
    ["Noir", -0.05, 1.6, 0, -24, 18],
    ["Airy", 0.16, 0.9, 0.95, 30, -8],
    ["Moody", -0.1, 1.35, 1.15, -20, 20],
    ["Recover", 0, 1.05, 1.05, 12, 45],
    ["Lift", 0.1, 1.05, 1.05, 48, 6],
  ]);
});
