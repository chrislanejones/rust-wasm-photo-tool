// Where a Batch stamp lands, and the color parse, shared by Batch › Logo
// (BatchSettings.tsx) and Batch › Text (TextBatchPanel.tsx). Moved out of
// BatchSettings when Text moved to its own file (UI Refinement Day 5): the
// two panels place their stamp with the same arithmetic, so it lives once.
import type { PlacementCell } from "@/components/PlacementGrid";

/** Top-left of a `logoW`×`logoH` box placed at `pos` on a `workW`×`workH`
 *  photo, `margin` px in from the edges it touches. */
export function computeOffset(
  pos: PlacementCell,
  workW: number,
  workH: number,
  logoW: number,
  logoH: number,
  margin: number,
): { dx: number; dy: number } {
  const left = margin;
  const right = workW - logoW - margin;
  const midX = Math.round((workW - logoW) / 2);
  const top = margin;
  const bottom = workH - logoH - margin;
  const midY = Math.round((workH - logoH) / 2);
  switch (pos) {
    case "top-left":
      return { dx: left, dy: top };
    case "top-center":
      return { dx: midX, dy: top };
    case "top-right":
      return { dx: right, dy: top };
    case "middle-left":
      return { dx: left, dy: midY };
    case "center":
      return { dx: midX, dy: midY };
    case "middle-right":
      return { dx: right, dy: midY };
    case "bottom-left":
      return { dx: left, dy: bottom };
    case "bottom-center":
      return { dx: midX, dy: bottom };
    case "bottom-right":
    default:
      return { dx: right, dy: bottom };
  }
}

/** Parse a #rgb / #rrggbb hex string into [r, g, b] bytes. */
export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "").trim();
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6) || "ffffff", 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
