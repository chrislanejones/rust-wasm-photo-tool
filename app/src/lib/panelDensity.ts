// Adaptive panel density (UI Refinement Day 6, 12-09-2026): which of the three
// densities a Tools panel uses, decided from the HEIGHT THE SETTINGS BODY
// ACTUALLY HAS — never from the screen, the device or a viewport breakpoint.
//
// The body is the Tools card's one scroll region (docs/06.1 §12.3). Its height
// is what is left of the card once the rail, the title, a pinned histogram and
// the photo footer have taken theirs, so it already answers "how much room do
// the settings get" for a tall window, a short one, 200% zoom and the docked
// box alike. It is a flex item sized by its column, not by its content, so a
// panel changing density cannot change the number that chose the density.
//
// Pure functions only; the measuring lives in `usePanelBudget`
// (components/ui/panel-density.tsx) and the one observer in ToolsSidebar.

export type PanelDensity = "compact" | "regular" | "comfortable";

/** Ordered short → tall, for "at least this density" comparisons. */
const DENSITY_RANK: Record<PanelDensity, number> = {
  compact: 0,
  regular: 1,
  comfortable: 2,
};

/**
 * The settings body's usable height (CSS px) at which a band starts, going UP.
 * Calibrated against the measured bodies (docs/06.1 §12.13): 1280×650 leaves
 * Resize & Compress 396px (compact), 1366×768 514px (the regular band, where
 * its regular layout does not fit and the fit check keeps it compact),
 * 1440×1200 946px (comfortable).
 */
export const DENSITY_THRESHOLDS = {
  regular: 480,
  comfortable: 720,
} as const;

/** A band is only left going DOWN once the body is this far under the floor
 *  that entered it, so a window dragged across a threshold — or a scrollbar
 *  appearing — cannot flip the layout back and forth. */
export const DENSITY_HYSTERESIS_PX = 32;

function band(budget: number, lower: number): PanelDensity {
  if (budget >= DENSITY_THRESHOLDS.comfortable - lower) return "comfortable";
  if (budget >= DENSITY_THRESHOLDS.regular - lower) return "regular";
  return "compact";
}

/**
 * The density for a settings body of `budget` px, given the density it has
 * now (`previous`; null on the first measurement). Up at the thresholds, down
 * only past the hysteresis. An unknown budget (not measured yet, or a zero
 * from a hidden box) keeps what there is, compact if nothing: the compact
 * layout is the one every panel was built and tested in.
 */
export function resolvePanelDensity(
  budget: number | null,
  previous: PanelDensity | null,
): PanelDensity {
  if (budget == null || !Number.isFinite(budget) || budget <= 0) return previous ?? "compact";
  const up = band(budget, 0);
  if (previous == null) return up;
  if (DENSITY_RANK[up] > DENSITY_RANK[previous]) return up;
  const down = band(budget, DENSITY_HYSTERESIS_PX);
  if (DENSITY_RANK[down] < DENSITY_RANK[previous]) return down;
  return previous;
}

/** True when `density` is at least `floor` (e.g. a disclosure that opens by
 *  default from `regular` up). */
export function atLeast(density: PanelDensity, floor: PanelDensity): boolean {
  return DENSITY_RANK[density] >= DENSITY_RANK[floor];
}
