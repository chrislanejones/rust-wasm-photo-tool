import { describe, expect, it } from "vitest";
import { HISTOGRAM_BASIS_TRIM_PX, histogramFits } from "./HistogramFooter";

// The footer stays pinned only while the settings body keeps the same 9rem
// floor the chart has (docs/06.1-UI-Consistency.md §12.3). Sizes are the
// column (card less its photo footer) and the Enhance rail, as measured.
const FLOOR = 144;

describe("histogramFits", () => {
  it("keeps the footer pinned at every measured window down to 1024×600 and the dock", () => {
    // card − 36px photo footer = column; Enhance rail 136 floating, 132 docked.
    for (const [card, rail] of [[840, 136], [740, 136], [708, 136], [590, 136], [540, 136], [564, 132]]) {
      expect(histogramFits(card - 36, rail, FLOOR), `card ${card}`).toBe(true);
    }
  });

  it("unpins it at 200% zoom, where pinned it left the settings a 22px window", () => {
    // 1280×800 at 2×: a 264px docked card with a 132px rail.
    expect(histogramFits(264 - 36, 132, FLOOR)).toBe(false);
  });

  it("flips exactly where the body would drop under the floor", () => {
    // Footer at its floor while a third less the trim is under it.
    const rail = 136;
    const edge = rail + FLOOR + FLOOR; // body == floor
    expect(edge / 3 - HISTOGRAM_BASIS_TRIM_PX).toBeLessThan(FLOOR);
    expect(histogramFits(edge, rail, FLOOR)).toBe(true);
    expect(histogramFits(edge - 1, rail, FLOOR)).toBe(false);
  });

  it("follows the floor in px when the root font size changes", () => {
    // 9rem at a 20px root is 180px: the same column no longer fits both.
    expect(histogramFits(424, 132, 144)).toBe(true);
    expect(histogramFits(424, 132, 180)).toBe(false);
  });
});
