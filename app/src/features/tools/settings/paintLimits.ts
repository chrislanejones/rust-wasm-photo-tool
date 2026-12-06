// The Brush panel's slider bounds, written once. PaintSettings draws its
// sliders from these and voice commands ("brush size 40") check a spoken
// value against the same numbers, so the two cannot drift apart.
export const BRUSH_LIMITS = {
  /** Brush Size, px. */
  size: { min: 1, max: 50 },
  /** Opacity, %. */
  opacity: { min: 1, max: 100 },
  /** Hardness, %. */
  hardness: { min: 0, max: 100 },
} as const;
