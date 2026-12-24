// Edits to the canvas asked for in WORDS instead of with a pointer: "draw a
// red circle in the top left", "write hello", "make it bigger" (docs/19 Day 3).
//
// Two halves share this file. The voice grammar (features/voice/voiceCanvas.ts)
// turns a phrase into one `CanvasCommand`; the canvas side
// (app/session/useCanvasCommands.ts) runs it on the engine. Everything here is
// pure: the command's shape, where a new thing goes, and how big it is.
import type { PlacementCell } from "@/components/PlacementGrid";
import type { ShapeName } from "@/lib/types";

/** What a phrase can draw: a shape, or an arrow (its own engine kind). */
export type DrawName = ShapeName | "rectangle" | "arrow" | "doubleArrow";

export type Direction = "left" | "right" | "up" | "down";
export type DrawSize = "small" | "medium" | "large";

/** Which annotation an edit means. `any`: "it", the selected one. `shape` and
 *  `text`: the same, but only that kind. A `names` list: "the circle". */
export type CanvasTarget = { of: "any" | "shape" | "text" } | { of: "named"; word: string; names: readonly DrawName[] };

export type CanvasCommand =
  | {
      do: "draw";
      /** Null: "a shape", so the Shapes panel's own pick. */
      shape: DrawName | null;
      size: DrawSize;
      color?: string;
      /** "a circle outline", "an empty square": no fill. */
      outline?: boolean;
      cell?: PlacementCell;
      /** Arrows and lines only. */
      direction?: Direction;
    }
  | { do: "write"; text: string }
  | { do: "recolor"; target: CanvasTarget; color: string }
  | { do: "scale"; target: CanvasTarget; by: number }
  /** `px` absent: a tenth of the photo's shorter side. */
  | { do: "move"; target: CanvasTarget; direction: Direction; px?: number }
  | { do: "place"; target: CanvasTarget; cell: PlacementCell }
  | { do: "delete"; target: CanvasTarget }
  | { do: "duplicate"; target: CanvasTarget };

/** Null: done. A string: why nothing changed, for the bubble. */
export type CanvasCommandOutcome = string | null;

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The middle of a cell of the 3×3 grid over `r`. */
export function cellCenter(cell: PlacementCell, r: Rect): { x: number; y: number } {
  const col = cell.endsWith("left") ? 1 : cell.endsWith("right") ? 5 : 3;
  const row = cell.startsWith("top") ? 1 : cell.startsWith("bottom") ? 5 : 3;
  return { x: r.x + (r.width * col) / 6, y: r.y + (r.height * row) / 6 };
}

/** The nearest center that keeps a `w` × `h` box inside `r`. */
export function keepInside(c: { x: number; y: number }, w: number, h: number, r: Rect): { x: number; y: number } {
  const clamp = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));
  return {
    x: clamp(c.x, r.x + w / 2, r.x + r.width - w / 2),
    y: clamp(c.y, r.y + h / 2, r.y + r.height - h / 2),
  };
}

/** A new shape's box as a share of the photo's shorter side. */
const SIZE_SHARE: Record<DrawSize, number> = { small: 0.15, medium: 0.3, large: 0.6 };

/** Width over height, for the shapes that aren't as wide as they are tall. */
const ASPECT: Partial<Record<DrawName, number>> = {
  rectangle: 1.6, oval: 1.6, cloud: 1.5, callout: 1.4, terminator: 2, blockArrow: 1.6, database: 0.8,
};

/** Where `draw` puts a new shape: its two drag points, as the Shapes tool
 *  would have taken them. `taken`: boxes already there, so a second circle
 *  drawn in the same spot steps aside instead of hiding the first. */
export function drawBox(
  cmd: Extract<CanvasCommand, { do: "draw" }>,
  name: DrawName,
  photo: Rect,
  taken: readonly { x0: number; y0: number; x1: number; y1: number }[] = [],
): { x0: number; y0: number; x1: number; y1: number } {
  const side = Math.max(8, Math.min(photo.width, photo.height) * SIZE_SHARE[cmd.size]);
  const segment = name === "line" || name === "arrow" || name === "doubleArrow";
  const upright = segment && (cmd.direction === "up" || cmd.direction === "down");
  const aspect = ASPECT[name] ?? 1;
  // Wide shapes keep the area's feel: the longer side grows, the shorter gives.
  const w = segment ? (upright ? 0 : side) : side * Math.sqrt(aspect);
  const h = segment ? (upright ? side : 0) : side / Math.sqrt(aspect);
  const at = keepInside(cellCenter(cmd.cell ?? "center", photo), w, h, photo);
  const step = Math.max(4, Math.min(photo.width, photo.height) * 0.05);
  const box = (n: number) => {
    const c = keepInside({ x: at.x + n * step, y: at.y + n * step }, w, h, photo);
    return {
      x0: Math.round(c.x - w / 2), y0: Math.round(c.y - h / 2),
      x1: Math.round(c.x + w / 2), y1: Math.round(c.y + h / 2),
    };
  };
  const same = (a: ReturnType<typeof box>) =>
    taken.some(
      (t) =>
        Math.abs(Math.min(t.x0, t.x1) - a.x0) < 2 && Math.abs(Math.min(t.y0, t.y1) - a.y0) < 2 &&
        Math.abs(Math.max(t.x0, t.x1) - a.x1) < 2 && Math.abs(Math.max(t.y0, t.y1) - a.y1) < 2,
    );
  let b = box(0);
  for (let n = 1; n <= 12 && same(b); n++) b = box(n);
  // An arrow points where its second point is.
  if (cmd.direction === "left" || cmd.direction === "up") return { x0: b.x1, y0: b.y1, x1: b.x0, y1: b.y0 };
  return b;
}

/** "left", 40 → (-40, 0). */
export function directionDelta(d: Direction, px: number): [number, number] {
  return d === "left" ? [-px, 0] : d === "right" ? [px, 0] : d === "up" ? [0, -px] : [0, px];
}
