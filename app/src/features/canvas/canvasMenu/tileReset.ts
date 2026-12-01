// "Reset <tile> settings" — one tile's fields back to their defaults.
import type { ToolSettings } from "@/lib/types";
import { defaultToolSettings } from "@/lib/defaultToolSettings";

/** Reset scopes. Each names ONLY its own tile's fields — the stabilizer is
 *  shared by every brush, so no tile's reset touches it. Pins and Arrows have
 *  no reset: their color and width are the shared `strokeColor` /
 *  `strokeWidth`, and resetting them from one tile would quietly change the
 *  Pen's and the line's too. */
const BRUSH_FIELDS = ["brushColor", "brushSize", "brushOpacity", "brushHardness"] as const;
const BLUR_FIELDS = ["blurMode", "blurSize", "blurIntensity", "pixelSize", "redactColor"] as const;
const ERASER_FIELDS = ["eraserSize", "eraserOpacity", "eraserHardness"] as const;
/** Magic Eraser's brush IS the Eraser's (AISettings), size and hardness only. */
const MAGIC_ERASER_FIELDS = ["eraserSize", "eraserHardness"] as const;
/** What the Text menu shows. Background / stroke / shadow detail stays. */
const TEXT_FIELDS = ["textFontId", "fontFamily", "fontSize", "textColor", "fontWeight", "bgKind"] as const;
/** The Shapes tab's own fill and stroke — not `strokeColor`/`strokeWidth`,
 *  which the line, the Pen, Pins and Arrows share. */
const SHAPE_FIELDS = ["shapeFillMode", "shapeFillColor", "shapeStrokeColor", "shapeStrokeWidth"] as const;
const STAMP_FIELDS = ["stampLabel", "stampColor", "stampSize"] as const;

const RESET_FIELDS = {
  brush: BRUSH_FIELDS,
  "blur-brush": BLUR_FIELDS,
  eraser: ERASER_FIELDS,
  "magic-eraser": MAGIC_ERASER_FIELDS,
  text: TEXT_FIELDS,
  shapes: SHAPE_FIELDS,
  stamps: STAMP_FIELDS,
} as const;

/** Put one tile's fields back to their defaults, leaving every other field —
 *  and the shared stabilizer — as it is. */
export function resetTileSettings(
  s: ToolSettings,
  tile: keyof typeof RESET_FIELDS,
): ToolSettings {
  const next: ToolSettings = { ...s };
  for (const f of RESET_FIELDS[tile]) {
    (next as unknown as Record<string, unknown>)[f] = defaultToolSettings[f];
  }
  return next;
}
