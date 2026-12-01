// What the pending paste's action bar carries, and where it hangs. Shared by
// the bar under the box (PastePlacementBar), the head of Tools › Layers
// (PastePlacementPanel) and the paste flow that picks between them
// (session/usePasteActions). Kept out of the component file so it stays
// components-only (fast refresh).
import { boxCorners, type PastePlacementRect } from "@/hooks/usePastePlacementTool";
import { openArea } from "./panelYield";

/** The pending paste's actions, shared by the bar and the Layers panel block. */
export interface PastePlacementActions {
  /** Size of the bytes behind the box; null for Resize Layer (nothing to compress). */
  sourceSize: { w: number; h: number } | null;
  canCompress: boolean;
  onCompress: () => void;
  /** The box covers the canvas, so the size button offers Fit, not Fill. */
  filled: boolean;
  onFitFill: () => void;
  /** Send the paste to the gallery as its own photo. Absent when there is no
   *  file behind it. */
  onNewImage?: () => void;
  onDelete: () => void;
  onPlace: () => void;
}

/** Gap between the box's lowest corner and the bar, in SCREEN px. */
const GAP_PX = 12;
/** The bar's height plus the margin CanvasActionBar keeps from an edge. */
const BAR_ROOM_PX = 36 + 8;

/** Where the bar hangs (SCREEN px), and whether it fits there: below the box,
 *  above the bottom of the window area no closable panel covers. */
export function pasteBarPlacement(
  rect: PastePlacementRect,
  canvas: HTMLCanvasElement,
): { x: number; y: number; fits: boolean; maxY: number } {
  const r = canvas.getBoundingClientRect();
  const sx = r.width / canvas.width;
  const sy = r.height / canvas.height;
  const corners = boxCorners(rect).map((p) => ({ x: r.left + p.x * sx, y: r.top + p.y * sy }));
  const xs = corners.map((p) => p.x);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2;
  const y = Math.max(...corners.map((p) => p.y)) + GAP_PX;
  const area = openArea({ l: 0, t: 0, r: window.innerWidth, b: window.innerHeight });
  const maxY = area.b - BAR_ROOM_PX;
  return { x, y, fits: y <= maxY, maxY };
}
