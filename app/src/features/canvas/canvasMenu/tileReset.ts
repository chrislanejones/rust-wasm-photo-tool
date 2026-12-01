// "Reset <tile> settings" — one tile's fields back to their defaults.
import type { ToolSettings } from "@/lib/types";
import { defaultToolSettings } from "@/lib/defaultToolSettings";

/** Reset scopes. Each names ONLY its own tile's fields — the stabilizer is
 *  shared by every brush, so no tile's reset touches it. */
const BRUSH_FIELDS = ["brushColor", "brushSize", "brushOpacity", "brushHardness"] as const;
const BLUR_FIELDS = ["blurMode", "blurSize", "blurIntensity", "pixelSize", "redactColor"] as const;
const ERASER_FIELDS = ["eraserSize", "eraserOpacity", "eraserHardness"] as const;

const RESET_FIELDS = {
  brush: BRUSH_FIELDS,
  "blur-brush": BLUR_FIELDS,
  eraser: ERASER_FIELDS,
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
