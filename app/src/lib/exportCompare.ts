// Export › Compare Edited and Export (Night 2, web optimization): the pure
// parts of the comparison window (components/ExportCompare.tsx).
//
// LEFT of the divider is the EDITED image: the exact pixels the export was
// encoded from (useExportSizeLimit's capture), matted the way the encoder
// matted them. RIGHT is the EXPORT: the measured file Download writes, decoded
// by the browser. Same size, same matte, same orientation, same color path —
// so what differs between the halves is what the encoder changed.
//
// Geometry is in CSS px. The "stage" is the image's box inside the scrolling
// viewport; at 100% it can be larger than the viewport, so the divider sits in
// the VISIBLE part of the image (`visibleWindow`), not in the middle of the
// whole picture — dragging it never has to chase an offscreen line.
import { formatCarriesAlpha, matteOntoOpaque, type ExportFormat } from "@/lib/exportImage";
import type { ScreenRect } from "@/lib/comparePhotoRect";

/** Difference is computed for at most this many image px a side: a small
 *  visible region, on demand, never the whole picture. */
const DIFF_MAX_SIDE = 512;
/** A change of 1 in 255 shows as 8 — visible, but still proportional. */
export const DIFF_GAIN = 8;

/**
 * The pre-encode pixels as the encoder saw them. A format with no alpha
 * channel (JPEG) is matted onto the same color `encodeRgba` uses, or the
 * Edited half would show a hole where the Export shows white — a difference
 * the encoder did not make. Never mutates `rgba` (the search's capture).
 */
export function editedPixels(rgba: Uint8Array, format: ExportFormat): Uint8ClampedArray<ArrayBuffer> {
  const copy = new Uint8ClampedArray(rgba.length);
  copy.set(rgba);
  if (!formatCarriesAlpha(format)) matteOntoOpaque(copy);
  return copy;
}

/** Contain `w`×`h` in `boxW`×`boxH`, never enlarged past 100%. */
export function fitSize(w: number, h: number, boxW: number, boxH: number): { width: number; height: number } {
  if (w <= 0 || h <= 0 || boxW <= 0 || boxH <= 0) return { width: 0, height: 0 };
  const s = Math.min(boxW / w, boxH / h, 1);
  return { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)) };
}

/** Where the stage sits in the scroll content: centered while smaller than
 *  the viewport, at the origin once it overflows. */
export function stageOffset(stage: number, viewport: number): number {
  return Math.max(0, Math.floor((viewport - stage) / 2));
}

/** The part of the stage the viewport shows, in viewport coordinates. Empty
 *  (zero width or height) when none of it is visible. */
export function visibleWindow(viewport: ScreenRect, stage: ScreenRect): ScreenRect {
  const left = Math.max(viewport.left, stage.left);
  const top = Math.max(viewport.top, stage.top);
  const right = Math.min(viewport.left + viewport.width, stage.left + stage.width);
  const bottom = Math.min(viewport.top + viewport.height, stage.top + stage.height);
  return { left, top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}

/** The divider's x inside the stage (CSS px) for `position` 0..1 across the
 *  visible window. The Edited layer is clipped to the left of it. */
export function dividerInStage(win: ScreenRect, stage: ScreenRect, position: number): number {
  return win.left - stage.left + position * win.width;
}

/** Arrow keys move the divider 1% of the visible width (Shift: 10%), Page
 *  keys 10%, Home and End to either edge. Null: not a divider key. */
export function stepDivider(position: number, key: string, shift = false): number | null {
  const small = shift ? 0.1 : 0.01;
  const next =
    key === "ArrowLeft" || key === "ArrowDown" ? position - small
    : key === "ArrowRight" || key === "ArrowUp" ? position + small
    : key === "PageDown" ? position - 0.1
    : key === "PageUp" ? position + 0.1
    : key === "Home" ? 0
    : key === "End" ? 1
    : null;
  if (next === null) return null;
  return Math.round(Math.max(0, Math.min(1, next)) * 1000) / 1000;
}

export interface ImageRegion {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * The image px under the visible window, capped to `max` a side around its
 * center. `imgW` px span `stage.width` CSS px. Null when nothing is visible.
 */
export function differenceRegion(
  win: ScreenRect,
  stage: ScreenRect,
  imgW: number,
  imgH: number,
  max = DIFF_MAX_SIDE,
): ImageRegion | null {
  if (win.width <= 0 || win.height <= 0 || stage.width <= 0 || stage.height <= 0) return null;
  const sx = imgW / stage.width;
  const sy = imgH / stage.height;
  const x0 = Math.max(0, Math.floor((win.left - stage.left) * sx));
  const y0 = Math.max(0, Math.floor((win.top - stage.top) * sy));
  const x1 = Math.min(imgW, Math.ceil((win.left + win.width - stage.left) * sx));
  const y1 = Math.min(imgH, Math.ceil((win.top + win.height - stage.top) * sy));
  let [x, y, w, h] = [x0, y0, x1 - x0, y1 - y0];
  if (w <= 0 || h <= 0) return null;
  if (w > max) {
    x += Math.floor((w - max) / 2);
    w = max;
  }
  if (h > max) {
    y += Math.floor((h - max) / 2);
    h = max;
  }
  return { x, y, w, h };
}

export interface Difference {
  /** Opaque RGBA: black where the pixels match, brighter the more they differ. */
  data: Uint8ClampedArray<ArrayBuffer>;
  /** Pixels with any channel different, alpha included. */
  changed: number;
  /** The largest single-channel change, 0..255. */
  largest: number;
}

/**
 * |edited − export| per channel, times `gain`, clamped. A change in alpha
 * shows in every color channel, so a transparency the encoder lost is not
 * invisible. `a` and `b` are RGBA of the same region.
 */
export function amplifiedDifference(
  a: Uint8ClampedArray,
  b: Uint8ClampedArray,
  gain = DIFF_GAIN,
): Difference {
  const n = Math.min(a.length, b.length);
  const data = new Uint8ClampedArray(n);
  let changed = 0;
  let largest = 0;
  for (let i = 0; i < n; i += 4) {
    const da = Math.abs(a[i + 3]! - b[i + 3]!);
    let any = da;
    for (let c = 0; c < 3; c++) {
      const d = Math.max(Math.abs(a[i + c]! - b[i + c]!), da);
      data[i + c] = d * gain;
      if (d > any) any = d;
    }
    data[i + 3] = 255;
    if (any > 0) changed++;
    if (any > largest) largest = any;
  }
  return { data, changed, largest };
}
