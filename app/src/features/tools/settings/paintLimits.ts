// The Brush panel's slider ranges, written once: PaintSettings' sliders and
// voice's "brush size 20" / "opacity 50" (features/voice, docs/19 2c) both
// read them, so a number said aloud lands where the slider could put it.
export const PAINT_LIMITS = {
  brushSize: { min: 1, max: 50 },
  blurSize: { min: 4, max: 128 },
  brushOpacity: { min: 1, max: 100 },
  /** The Brush's Hardness slider. */
  brushHardness: { min: 0, max: 100 },
  // The Eraser's: the canvas menu's Eraser rows (tileSettings.tsx) and the
  // Eraser panel's size slider (AISettings.tsx) use the same numbers. Voice's
  // "eraser size 30" reads these (docs/19 Day 2).
  eraserSize: { min: 1, max: 100 },
  eraserOpacity: { min: 1, max: 100 },
  eraserHardness: { min: 0, max: 100 },
} as const;
