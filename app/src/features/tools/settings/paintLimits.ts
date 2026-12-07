// The Brush panel's slider ranges, written once: PaintSettings' sliders and
// voice's "brush size 20" / "opacity 50" (features/voice, docs/19 2c) both
// read them, so a number said aloud lands where the slider could put it.
export const PAINT_LIMITS = {
  brushSize: { min: 1, max: 50 },
  blurSize: { min: 4, max: 128 },
  brushOpacity: { min: 1, max: 100 },
} as const;
