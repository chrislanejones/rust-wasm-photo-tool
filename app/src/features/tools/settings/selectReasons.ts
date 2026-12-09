// What each Select mode uses, and the one-line gesture hint for the modes
// that use no setting at all.
//
// UI Refinement Day 2 (12-09-2026) reversed the earlier policy here. Both
// sliders used to be on screen in every mode, the ones a mode ignored drawn
// disabled with a reason underneath, so the panel never changed height. That
// spent two full slider rows (and two reason lines) on Magnetic Lasso,
// Rectangle and Ellipse, which have no setting, to say so. Now a mode shows
// only what it uses: Tolerance (Magic Wand, Color Range), Tolerance and Edge
// threshold (Edge-aware), or a one-line hint on how the gesture works (Lasso,
// Rectangle, Ellipse). What keeps the panel from jumping is the order instead:
// the mode's title and the selection readout sit ABOVE these controls and do
// not move on a mode switch (SelectSettings, ToolModeToggle's `status`).
//
// Its own module so the panel file exports only components (react-refresh)
// and the tests can import it.
import type { SelectionKind } from "@/stores/useToolStore";
import { isMarqueeKind } from "@/stores/useToolStore";

export interface SelectApplicability {
  /** Tolerance (0–120): how close a color must be to the clicked one. */
  tolerance: boolean;
  /** Edge threshold (10–255): the Sobel strength that walls the fill in. */
  edge: boolean;
  /** For a mode with no setting: how to make the gesture. `null` otherwise. */
  hint: string | null;
}

export function selectApplicability(kind: SelectionKind): SelectApplicability {
  if (kind === "lasso") {
    return {
      tolerance: false,
      edge: false,
      hint: "Click to drop anchors; the wire follows the edge between them. Double-click closes, Esc cancels.",
    };
  }
  if (isMarqueeKind(kind)) {
    return {
      tolerance: false,
      edge: false,
      hint:
        kind === "ellipse"
          ? "Press, drag and release: the ellipse fills the box you drag. A click alone selects nothing."
          : "Press, drag and release to draw the rectangle. A click alone selects nothing.",
    };
  }
  return { tolerance: true, edge: kind === "edge", hint: null };
}
