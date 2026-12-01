import { describe, expect, it } from "vitest";
import { FILL_COLORS, OPACITY_STEPS, TEXT_COLORS, tintsAndShades, withAlpha } from "./colors";
import { contrast, parseRgba, swatchInk } from "./swatchInk";

// styles.css `.checkerboard`: its base (--bg-primary) and its squares (--bg-tertiary).
const THEMES = { light: ["#f3efe8", "#e9e3d8"], dark: ["#121212", "#222222"] } as const;
const BASES = [...new Set([...FILL_COLORS, ...TEXT_COLORS])].filter((c) => c.startsWith("#"));

describe("swatchInk — the number and the original's dashes read in both themes", () => {
  it("WCAG math: black on white is 21:1, a color on itself 1:1", () => {
    expect(contrast(parseRgba("#000")!, parseRgba("#fff")!)).toBeCloseTo(21, 5);
    expect(contrast(parseRgba("#3b82f6")!, parseRgba("#3b82f6")!)).toBeCloseTo(1, 5);
  });

  it("light mode: a pale tint gets BLACK ink (white numbers were the light-mode bug)", () => {
    expect(swatchInk("#e2ecfd", THEMES.light).ink).toBe("#000000");
    expect(swatchInk("#1e3a8a", THEMES.light).ink).toBe("#ffffff");
  });

  it("a see-through step is scored over what shows through it, per theme", () => {
    // 10% black is nearly the panel itself: dark ink in light mode, light in dark.
    expect(swatchInk(withAlpha("#000000", 10), THEMES.light).ink).toBe("#000000");
    expect(swatchInk(withAlpha("#000000", 10), THEMES.dark).ink).toBe("#ffffff");
    expect(swatchInk("transparent", THEMES.dark).ink).toBe("#ffffff");
  });

  for (const [theme, backdrops] of Object.entries(THEMES)) {
    it(`${theme}: every tint and shade of every palette color clears 4.5:1 (text) — and so 3:1 (border)`, () => {
      for (const base of BASES) {
        for (const c of tintsAndShades(base)) {
          expect(swatchInk(c, backdrops).ratio, c).toBeGreaterThanOrEqual(4.5);
        }
      }
    });

    // The step NUMBER: measured worst case 4.29:1 (dark, white at 40%: a
    // mid-gray composite neither ink can beat), and the number also wears a
    // halo in the other ink. 4.25 is that measurement, not a wish.
    it(`${theme}: every opacity step clears 3:1 for the dashes and 4.25:1 for its number (plus a halo)`, () => {
      for (const base of BASES) {
        for (const n of OPACITY_STEPS) {
          const r = swatchInk(withAlpha(base, n), backdrops).ratio;
          expect(r, `${base} @ ${n}%`).toBeGreaterThanOrEqual(3);
          expect(r, `${base} @ ${n}%`).toBeGreaterThanOrEqual(4.25);
        }
      }
    });
  }
});
