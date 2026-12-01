import { subToolByKey } from "@/features/tools/toolGroups";

// Which canvas context menu opens, and what it may offer — decided in ONE
// pure function so the rules can be tested without a canvas, an engine or a
// DOM.
//
// Keyed by the canonical sub-tool key from `features/tools/toolGroups.ts`
// (`create/brush`), never by the legacy tool id: Brush, Pen and Blur Brush all
// share the legacy `brush` tool, and the Eraser is legacy `ai`. The registry
// is not copied here — only the keys that HAVE a compact menu are listed (all
// 13 visible Create tiles since Night 2), and every other key — the other
// chapters, and Create's hidden Select objects — falls back to the
// long-standing menu.
//
// Three inputs beyond the key, all captured when the menu is asked for:
//   - document readiness (no image, or mid-switch → the old menu, whose items
//     already disable themselves),
//   - the hit target (empty canvas, a shape on the active layer, or a point
//     outside the image — e.g. the gutter, or a keyboard invocation),
//   - the gesture in flight (a primary-button drag is a stroke or a pen drag
//     that must not be interrupted, so opening is DEFERRED until it ends).
//
// NIGHT 4 — EVERY CHAPTER. Every live, visible tile of Enhance, Select, Edit
// and Batch resolves to ONE registry-driven adapter, tile "panel": its name
// and icon from the registry, a status line, the Tools panel's own one-click
// actions as that panel publishes them (features/tools/panelActions.ts), and
// "Open … settings" while the panel is shut. No per-tile component, no
// invented command: a tile whose panel publishes nothing offers the panel.
// Create's hidden Select objects, Coming Soon tiles and unknown keys still
// fall back to the long-standing menu.

/** The Create tiles with a compact menu: Night 1's five, then Night 2's eight
 *  — every visible Create tile. */
export const COMPACT_TILES = {
  "create/brush": "brush",
  "create/pen": "pen",
  "create/clone-stamp": "clone-stamp",
  "create/blur-brush": "blur-brush",
  "create/eraser": "eraser",
  "create/magic-eraser": "magic-eraser",
  "create/text": "text",
  "create/ocr": "ocr",
  "create/shapes": "shapes",
  "create/pins": "pins",
  "create/arrow": "arrow",
  "create/emoji": "emoji",
  "create/stamps": "stamps",
} as const;

/** The registry-driven adapter every non-Create tile shares (Night 4). */
export type CompactTile = (typeof COMPACT_TILES)[keyof typeof COMPACT_TILES] | "panel";

/** A Tools panel's published one-click action, as the resolver sees it. */
export interface PanelActionInfo {
  id: string;
  label: string;
  pro?: boolean;
  disabledReason?: string;
}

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
  /** A pasted image is being placed (its own bar owns Enter / Escape and a
   *  click away commits it). The compact menu stays out of its way: the
   *  long-standing menu opens, exactly as before. */
  pastePlacementActive?: boolean;
  /** Magic Eraser only: PatchMatch is on (not killed with `ih_patchmatch=0`). */
  magicEraserAvailable?: boolean;
  /** OCR only: the Tools panel's own OCR action, as published by it
   *  (features/tools/ocrSession.ts), and the account/online state it gates on. */
  ocr?: {
    /** The panel is mounted and has published its Extract Text. */
    panelReady: boolean;
    busy: boolean;
    online: boolean;
    /** "ok" signed in with a plan · "pending" tier not answered · "none". */
    plan: "ok" | "pending" | "none";
  };
  /** Shapes only: the shape the tile draws. A Line has no fill and its
   *  stroke is the shared stroke, so "Reset fill and stroke" is not offered. */
  shape?: string;
  /** Emoji only: an emoji is chosen (a click places it). */
  emoji?: string;
  /** Pins only: the next label (e.g. "3" or "C"), and whether Renumber can
   *  close a gap right now. */
  pins?: { next: string; canRenumber: boolean };
  /** The Tools panel is showing (where the pickers that don't fit a compact
   *  row live: the emoji picker, the 30 diagram shapes, OCR's result). */
  toolsPanelOpen?: boolean;
  /** Night 4, "panel" tiles: what this tile's Tools panel published. */
  panelActions?: readonly PanelActionInfo[];
  /** Select: the live selection, already worded ("Selected 18% · 2.1 MP"),
   *  or undefined when nothing is selected. */
  selection?: string;
  /** Batch: photos in the gallery. */
  photoCount?: number;
}

export type CanvasMenuResolution =
  /** Hold the menu until the gesture ends; opening now would interrupt it. */
  | { surface: "defer" }
  /** The long-standing Radix menu, unchanged. */
  | { surface: "fallback"; reason: "unsupported-tile" | "no-document" | "paste-placement" }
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
      /** The tile's setting rows show. False only where the tile cannot run
       *  (Magic Eraser with PatchMatch off): no controls for a tool that
       *  won't act on them. */
      settings: boolean;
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
  | "switch-to-brush"
  | "reset-magic-eraser"
  | "reset-text"
  | "ocr-extract"
  | "open-tools-panel"
  | "reset-shape-style"
  | "pins-renumber"
  | "reset-stamp"
  /** A Tools panel's own action (panelActions.ts), by its id. */
  | `panel:${string}`;

export interface CompactCommand {
  id: CompactCommandId;
  label: string;
  /** A Paid / online action: the gold key badge (the v9.85 key-icon design).
   *  It stays pressable; the action itself says why it can't run. */
  pro?: boolean;
  /** Present exactly when the command is shown but cannot run. */
  disabledReason?: string;
}

const NO_PIXEL = "Right-click on the image to use this";

/** "Open <what>" — only while the Tools panel is shut. Open, the panel is
 *  already on screen and the command would do nothing. */
function openPanel(label: string, input: CanvasMenuInput): CompactCommand[] {
  return input.toolsPanelOpen ? [] : [{ id: "open-tools-panel", label }];
}

export function compactTileOf(key: string | undefined): CompactTile | undefined {
  if (!key) return undefined;
  // Own keys only: "toString" and friends are inherited, not tiles.
  if (Object.prototype.hasOwnProperty.call(COMPACT_TILES, key)) return (COMPACT_TILES as Record<string, CompactTile>)[key];
  // Every other chapter: a live tile the rail shows. Create's own keys never
  // reach here — its hidden Select objects keeps the long-standing menu.
  const t = subToolByKey(key);
  if (!t || t.group.id === "create" || t.subTool.comingSoon || t.subTool.hiddenFromRail) return undefined;
  return "panel";
}

export function resolveCanvasMenu(input: CanvasMenuInput): CanvasMenuResolution {
  const tile = compactTileOf(input.subToolKey);
  if (!tile) return { surface: "fallback", reason: "unsupported-tile" };
  if (!input.docReady) return { surface: "fallback", reason: "no-document" };
  if (input.pastePlacementActive) return { surface: "fallback", reason: "paste-placement" };
  if (input.gestureActive) return { surface: "defer" };

  const objectActions = input.target === "shape";
  const pointActions = input.target !== "outside";
  const at = (cmd: CompactCommand, ok: boolean, why: string): CompactCommand =>
    ok ? cmd : { ...cmd, disabledReason: why };

  let status: string;
  let commands: CompactCommand[];
  let settings = true;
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
    case "magic-eraser":
      // Local PatchMatch, never a network model. Killed (or a build without
      // the export): say so, and offer nothing that implies it works.
      if (input.magicEraserAvailable === false) {
        status = "Not available in this version";
        settings = false;
        commands = [];
      } else {
        status = "Canvas · removal ready";
        commands = [{ id: "reset-magic-eraser", label: "Reset brush settings" }];
      }
      break;
    // Text, Shapes, Pins, Arrows, Emoji and Stamps place with their OWN
    // canvas click or drag — there is no "place at this point" command to
    // call, and a synthesized pointer event would be a fake. So the status
    // line says what a click does; the menu sets what it will place.
    case "text":
      status = "Click the image to place text";
      commands = [{ id: "reset-text", label: "Reset text style" }];
      break;
    case "ocr": {
      const o = input.ocr;
      status = !o?.online
        ? "Online features off"
        : !o.panelReady
          ? "Open OCR settings to read text"
          : o.plan === "pending"
          ? "Checking your plan"
          : o.plan === "none"
            ? "Paid plan · online required"
            : o.busy
              ? "Reading text…"
              : "Ready to read text";
      // Pressable whatever the account (v9.85): pressing explains, through
      // the panel's own toast, why it can't run. Off only mid-job, or when
      // the panel that owns the job (and shows its result) isn't mounted.
      const extract: CompactCommand = { id: "ocr-extract", label: "Extract Text", pro: true };
      commands = [
        !o?.panelReady
          ? { ...extract, disabledReason: "Open OCR settings first" }
          : o.busy
            ? { ...extract, disabledReason: "Reading text…" }
            : extract,
        ...openPanel("Open OCR settings", input),
      ];
      break;
    }
    case "shapes":
      status = "Drag on the image to draw a shape";
      commands = input.shape === "line" ? [] : [{ id: "reset-shape-style", label: "Reset fill and stroke" }];
      break;
    case "pins": {
      const next = input.pins?.next;
      status = next ? `Click the image to drop pin ${next}` : "Click the image to drop a pin";
      commands = [
        at({ id: "pins-renumber", label: "Renumber pins" }, input.pins?.canRenumber ?? false, "No gaps to close"),
      ];
      break;
    }
    case "arrow":
      status = "Drag on the image to draw";
      commands = openPanel("Open shape library", input);
      break;
    case "emoji":
      status = input.emoji ? `Click the image to place ${input.emoji}` : "No emoji chosen yet";
      commands = openPanel("Choose emoji", input);
      break;
    case "stamps":
      status = "Click the image to place a stamp";
      commands = [{ id: "reset-stamp", label: "Reset stamp" }];
      break;
    case "panel": {
      const resolved = input.subToolKey ? subToolByKey(input.subToolKey) : undefined;
      const group = resolved?.group.id;
      const label = resolved?.subTool.label ?? "tool";
      // Batch NEVER runs from here: one click must not rename, strip or
      // re-encode every photo. Its panel has the review-then-apply flow; the
      // menu only points at it (and its footer is this image's, as ever).
      if (group === "batch") {
        const n = input.photoCount ?? 0;
        status = `${n} photo${n === 1 ? "" : "s"} · runs from the Batch panel`;
        settings = false;
        commands = openPanel(`Open ${label} settings`, input);
        break;
      }
      status =
        group === "select"
          ? (input.selection ?? "Nothing selected")
          : (resolved?.subTool.description ?? label);
      // Select keeps one row (Combine); the others' settings stay in the panel.
      settings = group === "select";
      commands = [
        ...(input.panelActions ?? []).map(
          (a): CompactCommand => ({
            id: `panel:${a.id}`,
            label: a.label,
            ...(a.pro ? { pro: true } : {}),
            ...(a.disabledReason !== undefined ? { disabledReason: a.disabledReason } : {}),
          }),
        ),
        ...openPanel(`Open ${label} settings`, input),
      ];
      break;
    }
  }
  // A shape under the pointer names the target — unless a pen path is in
  // progress, which is the more urgent thing for the line to say.
  // Nor when Magic Eraser is unavailable: that is what the line must say.
  const keepStatus =
    (tile === "pen" && commands.length > 0) || (tile === "magic-eraser" && input.magicEraserAvailable === false);
  if (objectActions && !keepStatus) status = "Shape under pointer";
  return { surface: "compact", tile, status, objectActions, pointActions, settings, commands };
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
