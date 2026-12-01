// Which canvas context menu opens, and what it may offer — decided in ONE
// pure function so the rules can be tested without a canvas, an engine or a
// DOM.
//
// Keyed by the canonical sub-tool key from `features/tools/toolGroups.ts`
// (`create/brush`), never by the legacy tool id: Brush, Pen and Blur Brush all
// share the legacy `brush` tool, and the Eraser is legacy `ai`. The registry
// is not copied here — only the five keys that HAVE a compact menu are listed,
// and every other key falls back to the long-standing menu.
//
// Three inputs beyond the key, all captured when the menu is asked for:
//   - document readiness (no image, or mid-switch → the old menu, whose items
//     already disable themselves),
//   - the hit target (empty canvas, a shape on the active layer, or a point
//     outside the image — e.g. the gutter, or a keyboard invocation),
//   - the gesture in flight (a primary-button drag is a stroke or a pen drag
//     that must not be interrupted, so opening is DEFERRED until it ends).

/** The five Create tiles with a compact menu tonight (Night 1). */
export const COMPACT_TILES = {
  "create/brush": "brush",
  "create/pen": "pen",
  "create/clone-stamp": "clone-stamp",
  "create/blur-brush": "blur-brush",
  "create/eraser": "eraser",
} as const;

export type CompactTile = (typeof COMPACT_TILES)[keyof typeof COMPACT_TILES];

/** Where the right-click landed. */
export type CanvasHitTarget =
  /** Inside the image, on no shape. */
  | "canvas"
  /** On a shape on the active layer — its stacking moves apply. */
  | "shape"
  /** Outside the image: the workspace around it, or a keyboard invocation
   *  with no pointer. Point actions (sample, set source) have no pixel. */
  | "outside";

export interface CanvasMenuInput {
  /** Lit sub-tool key, e.g. "create/brush". Undefined before the store settles. */
  subToolKey: string | undefined;
  /** An image is loaded and no photo switch is in flight. */
  docReady: boolean;
  target: CanvasHitTarget;
  /** The primary button is held: a stroke, or a pen anchor/handle drag. */
  gestureActive: boolean;
  /** Pen only: the overlay's path in progress (penSession.ts). */
  pen?: { anchorCount: number; editing: boolean };
  /** Clone Stamp only: a source is set and armed. */
  cloneSourceSet?: boolean;
}

export type CanvasMenuResolution =
  /** Hold the menu until the gesture ends; opening now would interrupt it. */
  | { surface: "defer" }
  /** The long-standing Radix menu, unchanged. */
  | { surface: "fallback"; reason: "unsupported-tile" | "no-document" }
  | {
      surface: "compact";
      tile: CompactTile;
      /** The status line under the tool name. */
      status: string;
      /** A shape was hit: its stacking moves lead the menu (annotation target
       *  precedence — object actions come before tool actions). */
      objectActions: boolean;
      /** The captured point is a real image pixel. */
      pointActions: boolean;
      /** Tile commands, each `enabled` or carrying why it isn't. Commands that
       *  do not apply in this state (Pen's path actions while idle) are
       *  omitted, not disabled. */
      commands: CompactCommand[];
    };

export type CompactCommandId =
  | "sample-color"
  | "reset-brush"
  | "pen-finish"
  | "pen-close"
  | "pen-cancel"
  | "clone-set-source"
  | "clone-clear-source"
  | "reset-blur"
  | "reset-eraser"
  | "switch-to-brush";

export interface CompactCommand {
  id: CompactCommandId;
  label: string;
  /** Present exactly when the command is shown but cannot run. */
  disabledReason?: string;
}

const NO_PIXEL = "Right-click on the image to use this";

export function compactTileOf(key: string | undefined): CompactTile | undefined {
  if (!key) return undefined;
  return (COMPACT_TILES as Record<string, CompactTile>)[key];
}

export function resolveCanvasMenu(input: CanvasMenuInput): CanvasMenuResolution {
  const tile = compactTileOf(input.subToolKey);
  if (!tile) return { surface: "fallback", reason: "unsupported-tile" };
  if (!input.docReady) return { surface: "fallback", reason: "no-document" };
  if (input.gestureActive) return { surface: "defer" };

  const objectActions = input.target === "shape";
  const pointActions = input.target !== "outside";
  const at = (cmd: CompactCommand, ok: boolean, why: string): CompactCommand =>
    ok ? cmd : { ...cmd, disabledReason: why };

  let status: string;
  let commands: CompactCommand[];
  switch (tile) {
    case "brush":
      status = "Canvas · paint ready";
      commands = [
        at({ id: "sample-color", label: "Sample color here" }, pointActions, NO_PIXEL),
        { id: "reset-brush", label: "Reset brush settings" },
      ];
      break;
    case "pen": {
      const anchors = input.pen?.anchorCount ?? 0;
      const editing = input.pen?.editing ?? false;
      commands = [];
      if (editing) {
        status = "Editing path";
        commands.push(
          at({ id: "pen-finish", label: "Finish path" }, anchors >= 2, "A path needs two points"),
          { id: "pen-cancel", label: "Cancel edit" },
        );
      } else if (anchors > 0) {
        status = "Path in progress";
        const two = anchors >= 2;
        commands.push(
          at({ id: "pen-finish", label: "Finish path" }, two, "A path needs two points"),
          at({ id: "pen-close", label: "Close path" }, two, "A path needs two points"),
          { id: "pen-cancel", label: "Cancel path" },
        );
      } else {
        // Idle: no path, so no path actions at all.
        status = "Click to place the first point";
      }
      break;
    }
    case "clone-stamp": {
      const has = input.cloneSourceSet ?? false;
      status = has ? "Source set" : "Source not set";
      commands = [
        at({ id: "clone-set-source", label: "Set clone source here" }, pointActions, NO_PIXEL),
        at({ id: "clone-clear-source", label: "Clear clone source" }, has, "No source is set"),
      ];
      break;
    }
    case "blur-brush":
      status = "Canvas · blur ready";
      commands = [{ id: "reset-blur", label: "Reset blur settings" }];
      break;
    case "eraser":
      status = "Canvas · erase ready";
      commands = [
        { id: "reset-eraser", label: "Reset eraser settings" },
        { id: "switch-to-brush", label: "Switch to Brush" },
      ];
      break;
  }
  // A shape under the pointer names the target — unless a pen path is in
  // progress, which is the more urgent thing for the line to say.
  if (objectActions && !(tile === "pen" && commands.length > 0)) status = "Shape under pointer";
  return { surface: "compact", tile, status, objectActions, pointActions, commands };
}

/** Is a client point inside the image? `rect` is the canvas element's
 *  on-screen box and `w`/`h` its pixel size. Returns the image pixel, or
 *  null outside. Pure, so it can be tested; floor matches the engine's
 *  `getCanvasCoords`. */
export function imagePointAt(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  w: number,
  h: number,
): { x: number; y: number } | null {
  if (rect.width <= 0 || rect.height <= 0 || w <= 0 || h <= 0) return null;
  const x = Math.floor(((clientX - rect.left) * w) / rect.width);
  const y = Math.floor(((clientY - rect.top) * h) / rect.height);
  if (x < 0 || y < 0 || x >= w || y >= h) return null;
  return { x, y };
}

/** Where a panel of size `w`×`h` goes so it opens at the pointer but stays
 *  `pad` px inside the viewport, flipping left/up when it would overflow. */
export function clampMenuPosition(
  x: number,
  y: number,
  w: number,
  h: number,
  vw: number,
  vh: number,
  pad = 12,
): { left: number; top: number } {
  let left = x + w + pad > vw ? x - w : x;
  let top = y + h + pad > vh ? y - h : y;
  left = Math.max(pad, Math.min(left, vw - w - pad));
  top = Math.max(pad, Math.min(top, vh - h - pad));
  return { left, top };
}
