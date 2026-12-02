// The Perspective tool's LAYER scope: one quad over everything on the active
// layer — its pixels, its text, its shapes — warped together, with the text
// and the shapes left EDITABLE.
//
// WHY THIS IS COMPOSITION AND NOT A NEW ENGINE OP. The engine already has
// both halves: `perspective_warp_region` for pixels, and a NORMALIZED quad
// stored on each text and shape (`set_text_perspective` /
// `set_shape_perspective`) that it re-renders through. A layer warp is one
// homography H (the layer frame → the dragged quad), and a homography is fixed
// by four point pairs. So for each object:
//
//     its current warp G : own box → its stored corners
//     the new warp        : own box → H(stored corners)
//
// is EXACTLY H∘G — the unique homography through those four pairs — and it is
// written back as an ordinary per-object quad. Nothing is rasterised, the
// words stay words, and replay needs no new `Op`: the op log records the same
// `PerspectiveWarp` / `TextPerspective` / `ShapePerspective` it always has,
// joined into one undo step with `continue_step` (ADR-088).
//
// The one approximation is a text's or shape's STROKE and font hinting, which
// are re-rendered rather than resampled — which is the point: a resampled word
// is a picture of a word.

import {
  fromFlat,
  isIdentity,
  isValidQuad,
  unitSquareTo,
  IDENTITY_QUAD,
  type Pt,
  type Quad,
} from "@/lib/perspective";
import { basisOfShape } from "@/lib/perspectiveTarget";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A text annotation as the layer warp needs it. `frame` is its CURRENT
 *  (possibly already warped) tile box in image px — `x + tile_offset_x`, the
 *  same box the canvas hover draws. `quad` is its stored normalized quad. */
export interface LayerText {
  id: number;
  frame: Rect;
  quad: Quad;
}

/** A shape as the layer warp needs it: its basis (the bbox, never moved by a
 *  warp — see `basisOfShape`) and its stored normalized quad. */
export interface LayerShape {
  id: number;
  basis: Rect;
  quad: Quad;
}

/** Everything on the active layer the quad will move. */
export interface LayerContents {
  /** The layer's pixel box, or null for a layer with no pixels. */
  raster: Rect | null;
  texts: LayerText[];
  shapes: LayerShape[];
}

/** One object's new quad, normalized over its own basis, ready to commit. */
export interface ObjectWarp {
  kind: "text" | "shape";
  id: number;
  quad: Quad;
}

/** What Apply sends to the engine, decided up front so a refusal changes
 *  nothing: either every part is valid or none is sent. */
export interface LayerWarpPlan {
  /** The integer source rect for `perspective_warp_region`, or null to skip
   *  the pixel warp (no pixels on the layer). */
  raster: Rect | null;
  objects: ObjectWarp[];
}

/** The unwarped rect a TEXT quad was normalized against, from its warped
 *  bounds — the warped tile box IS the bbox of the stored quad, so the
 *  original falls out of the two. (Moved here from `usePerspectiveTool`,
 *  which still uses it for the reselect seed.) */
export function unwarpedBase(frame: Rect, stored: Quad): Rect {
  const xs = stored.map((p) => p.x);
  const ys = stored.map((p) => p.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const spanX = Math.max(...xs) - minX || 1;
  const spanY = Math.max(...ys) - minY || 1;
  const baseW = frame.w / spanX;
  const baseH = frame.h / spanY;
  return {
    x: frame.x - minX * baseW,
    y: frame.y - minY * baseH,
    w: baseW,
    h: baseH,
  };
}

/** A shape's DRAWN corners in image px: its basis pushed through its quad. */
function shapeCorners(s: LayerShape): Quad {
  return s.quad.map((p) => ({
    x: s.basis.x + p.x * s.basis.w,
    y: s.basis.y + p.y * s.basis.h,
  })) as Quad;
}

/** A text's DRAWN corners in image px: its unwarped base through its quad. */
function textCorners(t: LayerText): { base: Rect; corners: Quad } {
  const base = isIdentity(t.quad) ? t.frame : unwarpedBase(t.frame, t.quad);
  const corners = t.quad.map((p) => ({
    x: base.x + p.x * base.w,
    y: base.y + p.y * base.h,
  })) as Quad;
  return { base, corners };
}

/**
 * The frame the layer quad starts on: the smallest INTEGER rect holding the
 * layer's pixels and every object's drawn corners. Null for an empty layer.
 *
 * Integer because it doubles as the pixel warp's source rect, and the objects
 * must be mapped through the very same H the pixels are — a frame that the
 * engine rounded differently would shear the text off the photo by a pixel.
 */
export function layerFrame(c: LayerContents): Rect | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const add = (p: Pt) => {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  };
  if (c.raster) {
    add({ x: c.raster.x, y: c.raster.y });
    add({ x: c.raster.x + c.raster.w, y: c.raster.y + c.raster.h });
  }
  for (const t of c.texts) textCorners(t).corners.forEach(add);
  for (const s of c.shapes) shapeCorners(s).forEach(add);
  if (!Number.isFinite(minX)) return null;
  const x = Math.floor(minX);
  const y = Math.floor(minY);
  const w = Math.ceil(maxX) - x;
  const h = Math.ceil(maxY) - y;
  return w >= 1 && h >= 1 ? { x, y, w, h } : null;
}

/** The homography taking the frame rect onto `quad`, as a point map. */
export function frameToQuad(frame: Rect, quad: Quad): ((p: Pt) => Pt) | null {
  if (frame.w <= 0 || frame.h <= 0 || !isValidQuad(quad)) return null;
  const m = unitSquareTo(quad);
  if (!m) return null;
  return (p) => m((p.x - frame.x) / frame.w, (p.y - frame.y) / frame.h);
}

/** Close enough that the engine would store the same f32s — skipping these
 *  keeps every engine call in the plan a REAL change, so each one snaps and
 *  consumes its `continue_step` (a no-op setter leaves the join armed). */
function sameQuad(a: Quad, b: Quad): boolean {
  return a.every((p, i) => Math.abs(p.x - b[i].x) < 1e-5 && Math.abs(p.y - b[i].y) < 1e-5);
}

/**
 * Plan a layer warp: map every object's drawn corners through H and express
 * them back in its own basis. Null when any part would be refused — the quad
 * is invalid, or an object would fold — so Apply never half-lands.
 */
export function planLayerWarp(
  contents: LayerContents,
  frame: Rect,
  quad: Quad,
): LayerWarpPlan | null {
  const map = frameToQuad(frame, quad);
  if (!map) return null;
  const objects: ObjectWarp[] = [];
  const push = (kind: "text" | "shape", id: number, base: Rect, corners: Quad, old: Quad) => {
    if (base.w <= 0 || base.h <= 0) return true; // nothing to warp
    const next = corners.map((p) => {
      const q = map(p);
      return { x: (q.x - base.x) / base.w, y: (q.y - base.y) / base.h };
    }) as Quad;
    if (!next.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))) return false;
    if (!isValidQuad(next)) return false;
    if (!sameQuad(next, old)) objects.push({ kind, id, quad: next });
    return true;
  };
  for (const t of contents.texts) {
    const { base, corners } = textCorners(t);
    if (!push("text", t.id, base, corners, t.quad)) return null;
  }
  for (const s of contents.shapes) {
    if (!push("shape", s.id, s.basis, shapeCorners(s), s.quad)) return null;
  }
  return { raster: contents.raster ? frame : null, objects };
}

/** Parse the engine's `get_text_annotations` / `get_shape_annotations` JSON
 *  plus `active_layer_content_bounds` into {@link LayerContents}. Pure, so the
 *  field mapping is tested without an engine. */
export function readLayerContents(
  bounds: ArrayLike<number> | null | undefined,
  textsJson: string,
  shapesJson: string,
): LayerContents {
  const raster =
    bounds && bounds.length === 4 && bounds[2] > 0 && bounds[3] > 0
      ? { x: bounds[0], y: bounds[1], w: bounds[2], h: bounds[3] }
      : null;
  const texts: LayerText[] = [];
  for (const a of safeParse(textsJson)) {
    const frame = {
      x: num(a.x) + num(a.tile_offset_x),
      y: num(a.y) + num(a.tile_offset_y),
      w: num(a.tile_w),
      h: num(a.tile_h),
    };
    if (frame.w < 1 || frame.h < 1) continue;
    texts.push({ id: num(a.id), frame, quad: quadOf(a.perspective) });
  }
  const shapes: LayerShape[] = [];
  for (const s of safeParse(shapesJson)) {
    const basis = basisOfShape({ x0: num(s.x0), y0: num(s.y0), x1: num(s.x1), y1: num(s.y1) });
    // Same rule the object picker uses: a degenerate box has no basis to
    // normalise against, and the engine refuses its warp for that reason.
    if (basis.w < 1 || basis.h < 1) continue;
    shapes.push({ id: num(s.id), basis, quad: quadOf(s.perspective) });
  }
  return { raster, texts, shapes };
}

type Json = Record<string, unknown>;

function safeParse(s: string): Json[] {
  try {
    const v: unknown = JSON.parse(s);
    return Array.isArray(v) ? (v as Json[]) : [];
  } catch {
    return [];
  }
}

function num(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

/** The JSON quad is FLAT, `[x0,y0,…,x3,y3]` (the crate's `quad_to_json`); an
 *  all-zero or missing quad means "unwarped" (`ops.rs` reads zero as identity
 *  too). */
function quadOf(v: unknown): Quad {
  const q = Array.isArray(v) ? fromFlat(v as number[]) : null;
  return q && q.some((p) => p.x !== 0 || p.y !== 0) ? q : IDENTITY_QUAD;
}
