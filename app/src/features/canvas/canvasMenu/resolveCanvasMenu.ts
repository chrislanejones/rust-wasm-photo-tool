import { subToolByKey } from "@/features/tools/toolGroups";
import { t } from "@/lib/i18n";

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
interface PanelActionInfo {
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

interface CompactCommand {
  id: CompactCommandId;
  label: string;
  /** A Paid / online action: the gold key badge (the v9.85 key-icon design).
   *  It stays pressable; the action itself says why it can't run. */
  pro?: boolean;
  /** Present exactly when the command is shown but cannot run. */
  disabledReason?: string;
}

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

  const noPixel = t("canvas.menu.why.noPixel");

  let status: string;
  let commands: CompactCommand[];
  let settings = true;
  switch (tile) {
    case "brush":
      status = t("canvas.menu.status.brush");
      commands = [
        at({ id: "sample-color", label: t("canvas.menu.sampleColor") }, pointActions, noPixel),
        { id: "reset-brush", label: t("canvas.menu.resetBrush") },
      ];
      break;
    case "pen": {
      const anchors = input.pen?.anchorCount ?? 0;
      const editing = input.pen?.editing ?? false;
      commands = [];
      if (editing) {
        status = t("canvas.menu.status.penEditing");
        commands.push(
          at({ id: "pen-finish", label: t("canvas.menu.penFinish") }, anchors >= 2, t("canvas.menu.why.twoPoints")),
          { id: "pen-cancel", label: t("canvas.menu.penCancelEdit") },
        );
      } else if (anchors > 0) {
        status = t("canvas.menu.status.penDrawing");
        const two = anchors >= 2;
        commands.push(
          at({ id: "pen-finish", label: t("canvas.menu.penFinish") }, two, t("canvas.menu.why.twoPoints")),
          at({ id: "pen-close", label: t("canvas.menu.penClose") }, two, t("canvas.menu.why.twoPoints")),
          { id: "pen-cancel", label: t("canvas.menu.penCancel") },
        );
      } else {
        // Idle: no path, so no path actions at all.
        status = t("canvas.menu.status.penIdle");
      }
      break;
    }
    case "clone-stamp": {
      const has = input.cloneSourceSet ?? false;
      status = has ? t("canvas.menu.status.sourceSet") : t("canvas.menu.status.sourceNotSet");
      commands = [
        at({ id: "clone-set-source", label: t("canvas.menu.setSource") }, pointActions, noPixel),
        at({ id: "clone-clear-source", label: t("canvas.menu.clearSource") }, has, t("canvas.menu.why.noSource")),
      ];
      break;
    }
    case "blur-brush":
      status = t("canvas.menu.status.blur");
      commands = [{ id: "reset-blur", label: t("canvas.menu.resetBlur") }];
      break;
    case "eraser":
      status = t("canvas.menu.status.eraser");
      commands = [
        { id: "reset-eraser", label: t("canvas.menu.resetEraser") },
        { id: "switch-to-brush", label: t("canvas.menu.switchToBrush") },
      ];
      break;
    case "magic-eraser":
      // Local PatchMatch, never a network model. Killed (or a build without
      // the export): say so, and offer nothing that implies it works.
      if (input.magicEraserAvailable === false) {
        status = t("canvas.menu.status.unavailable");
        settings = false;
        commands = [];
      } else {
        status = t("canvas.menu.status.magicEraser");
        commands = [{ id: "reset-magic-eraser", label: t("canvas.menu.resetBrush") }];
      }
      break;
    // Text, Shapes, Pins, Arrows, Emoji and Stamps place with their OWN
    // canvas click or drag — there is no "place at this point" command to
    // call, and a synthesized pointer event would be a fake. So the status
    // line says what a click does; the menu sets what it will place.
    case "text":
      status = t("canvas.menu.status.text");
      commands = [{ id: "reset-text", label: t("canvas.menu.resetText") }];
      break;
    case "ocr": {
      const o = input.ocr;
      status = !o?.online
        ? t("canvas.menu.status.ocrOffline")
        : !o.panelReady
          ? t("canvas.menu.status.ocrClosed")
          : o.plan === "pending"
          ? t("canvas.menu.status.ocrChecking")
          : o.plan === "none"
            ? t("canvas.menu.status.ocrPlan")
            : o.busy
              ? t("canvas.menu.status.ocrBusy")
              : t("canvas.menu.status.ocrReady");
      // Pressable whatever the account (v9.85): pressing explains, through
      // the panel's own toast, why it can't run. Off only mid-job, or when
      // the panel that owns the job (and shows its result) isn't mounted.
      const extract: CompactCommand = { id: "ocr-extract", label: t("canvas.menu.extractText"), pro: true };
      commands = [
        !o?.panelReady
          ? { ...extract, disabledReason: t("canvas.menu.why.ocrClosed") }
          : o.busy
            ? { ...extract, disabledReason: t("canvas.menu.why.ocrBusy") }
            : extract,
        ...openPanel(t("canvas.menu.openOcr"), input),
      ];
      break;
    }
    case "shapes":
      status = t("canvas.menu.status.shapes");
      commands = input.shape === "line" ? [] : [{ id: "reset-shape-style", label: t("canvas.menu.resetShape") }];
      break;
    case "pins": {
      const next = input.pins?.next;
      status = next ? t("canvas.menu.status.pinNext", { pin: next }) : t("canvas.menu.status.pin");
      commands = [
        at({ id: "pins-renumber", label: t("canvas.menu.renumberPins") }, input.pins?.canRenumber ?? false, t("canvas.menu.why.noGaps")),
      ];
      break;
    }
    case "arrow":
      status = t("canvas.menu.status.arrow");
      commands = openPanel(t("canvas.menu.openShapes"), input);
      break;
    case "emoji":
      status = input.emoji ? t("canvas.menu.status.emoji", { emoji: input.emoji }) : t("canvas.menu.status.noEmoji");
      commands = openPanel(t("canvas.menu.chooseEmoji"), input);
      break;
    case "stamps":
      status = t("canvas.menu.status.stamps");
      commands = [{ id: "reset-stamp", label: t("canvas.menu.resetStamp") }];
      break;
    case "panel": {
      const resolved = input.subToolKey ? subToolByKey(input.subToolKey) : undefined;
      const group = resolved?.group.id;
      const label = resolved?.subTool.label ?? t("canvas.menu.unknownTool");
      // Batch NEVER runs from here: one click must not rename, strip or
      // re-encode every photo. Its panel has the review-then-apply flow; the
      // menu only points at it (and its footer is this image's, as ever).
      if (group === "batch") {
        status = t("canvas.menu.status.batch", { count: input.photoCount ?? 0 });
        settings = false;
        commands = openPanel(t("canvas.menu.openTool", { tool: label }), input);
        break;
      }
      status =
        group === "select"
          ? (input.selection ?? t("canvas.menu.status.nothingSelected"))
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
        ...openPanel(t("canvas.menu.openTool", { tool: label }), input),
      ];
      break;
    }
  }
  // A shape under the pointer names the target — unless a pen path is in
  // progress, which is the more urgent thing for the line to say.
  // Nor when Magic Eraser is unavailable: that is what the line must say.
  const keepStatus =
    (tile === "pen" && commands.length > 0) || (tile === "magic-eraser" && input.magicEraserAvailable === false);
  if (objectActions && !keepStatus) status = t("canvas.menu.status.shape");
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
