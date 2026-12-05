// The compact canvas menu: one tile's live settings, its context commands, and
// the app-wide footer every tile shares.
//
// WHY A NON-MODAL DIALOG AND NOT A MENU. This surface holds number boxes and a
// color well. An ARIA menu may only contain menu items, and focusable inputs
// inside a Radix menuitem fight its roving focus and typeahead (a typed "1"
// jumps to the item starting with "1"). So it is a dialog — Radix Dialog with
// `modal={false}`: labelled by the tool name, described by the status line,
// Escape and an outside click close it, focus moves in on open and back to
// the canvas on close, and Tab is not trapped.
//
// THE CATCHER. Non-modal means the dialog does not block the page, but the
// press that dismisses it must not ALSO paint: the long-standing Radix context
// menu swallows that press, and a brush stroke from "click away to close" is
// the bug this would otherwise ship. A transparent layer under the panel
// takes that one press and closes; a right-click on it reopens the menu there.
//
// KEYS STAY HERE. Every keydown inside the panel stops at the panel, so typing
// "5" into Size never switches to the Batch group, V never picks Select
// Objects, and Escape never reaches the Pen's own Escape (which commits the
// path). Escape itself is taken on window capture (see the effect below).
//
// NOTHING PENDING IS COMMITTED BY TOUCHING IT (Night 2). A live shape edit, an
// open text box and a pasted image each commit on a pointerdown "outside"
// themselves. The panel and the catcher carry the same markers the sidebar
// panels do — `data-draw-panel` (useDrawingTools) and `data-text-panel`
// (useTextTool) — so changing Fill or Font from here live-updates the shape
// or text in hand, exactly as the sidebar does, and a click away just closes.
// (Paste placement never gets this panel: resolveCanvasMenu falls back.)
import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from "react";
import type { ImageHorseTool } from "stamp_tool";
import {
  Archive,
  Check,
  Clipboard,
  Crop,
  FlipVertical,
  RotateCw,
  Scan,
  Scissors,
  Shrink,
  Sparkles,
  Command as CommandIcon,
  Copy,
  Download,
  FlipHorizontal,
  ListOrdered,
  MoreHorizontal,
  PanelLeftOpen,
  MousePointer2,
  Pipette,
  RotateCcw,
  ScanText,
  SlidersHorizontal,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { StampSettings } from "@/lib/types";
import { subToolByKey } from "@/features/tools/toolGroups";
import { activateTransform } from "@/features/tools/activateSubTool";
import { SHAPE_Z_MOVES } from "@/features/canvas/ShapeZOrderMenuItems";
import type { ShapeZOrderMenu } from "@/hooks/useShapeZOrderMenu";
import { MENU_GROUP_PILL, MenuCommand, MenuSection, MenuToolButton } from "./menuControls";
import { PrecisionContext } from "./precision";
import { NUMBER_DRAFT_ATTR, NUMBER_SCRUB_ATTR } from "@/lib/numberField";
import { TileSettings } from "./tileSettings";
import { commitAnnotationEdits } from "@/lib/annotationEdits";
import {
  clampMenuPosition,
  type CompactCommandId,
  type CanvasMenuResolution,
} from "./resolveCanvasMenu";
import { shortcutLabel } from "@/lib/platform";
import { redoFeature, undoFeature } from "@/features/history/undoRedo.feature";

/** The app-wide actions, the same callbacks and predicates the long-standing
 *  menu uses. Also what FallbackCanvasMenu renders. */
export interface CanvasMenuCommands {
  hasImage: boolean;
  canUndo: boolean;
  canRedo: boolean;
  hasActiveRegion: boolean;
  photoCount: number;
  activePhotoId: string | null;
  /** "PNG", "JPEG" … — the current export format, so the label follows it. */
  exportFormatLabel: string;
  undo: () => void;
  redo: () => void;
  /** Current zoom (1 = 100%) for the App-wide readout, as in the top bar.
   *  Optional: without it the row shows the buttons alone. */
  zoom?: number;
  zoomIn: () => void;
  zoomOut: () => void;
  copyRegion: () => void;
  copyToClipboard: () => void;
  exportImage: () => void;
  exportAll: () => void;
  activateEyedropper: () => void;
  selectObjects: () => void;
  flipHorizontal: () => void;
  openCommandPalette: () => void;
  /** Opens the existing Delete Image confirmation — never deletes directly. */
  requestDeleteImage: () => void;
}

type Compact = Extract<CanvasMenuResolution, { surface: "compact" }>;

const COMMAND_ICON: Record<Exclude<CompactCommandId, `panel:${string}`>, typeof Check> = {
  "sample-color": Pipette,
  "reset-brush": RotateCcw,
  "pen-finish": Check,
  "pen-close": Check,
  "pen-cancel": X,
  "clone-set-source": Check,
  "clone-clear-source": X,
  "reset-blur": RotateCcw,
  "reset-eraser": RotateCcw,
  "switch-to-brush": Check,
  "reset-magic-eraser": RotateCcw,
  "reset-text": RotateCcw,
  "ocr-extract": ScanText,
  "open-tools-panel": PanelLeftOpen,
  "reset-shape-style": RotateCcw,
  "pins-renumber": ListOrdered,
  "reset-stamp": RotateCcw,
};

/** Icons for a Tools panel's published actions (panelActions.ts), by id. */
const PANEL_ICON: Record<string, typeof Check> = {
  rembg: Scissors,
  inpaint: Sparkles,
  resize: Shrink,
  compress: Shrink,
  reset: RotateCcw,
  apply: Check,
  "apply-crop": Crop,
  "rot-cw": RotateCw,
  "rot-ccw": RotateCcw,
  "flip-h": FlipHorizontal,
  "flip-v": FlipVertical,
};

function commandIcon(id: CompactCommandId): typeof Check {
  if (id.startsWith("panel:")) return PANEL_ICON[id.slice("panel:".length)] ?? Check;
  return COMMAND_ICON[id as Exclude<CompactCommandId, `panel:${string}`>];
}

export function CompactCanvasMenu({
  open,
  anchor,
  subToolKey,
  resolution,
  commands,
  shapeZMenu,
  stampSettings,
  onStampSettingsChange,
  engineRef,
  onCommand,
  onClose,
  onReopenAt,
}: {
  open: boolean;
  anchor: { x: number; y: number };
  subToolKey: string;
  resolution: Compact;
  commands: CanvasMenuCommands;
  shapeZMenu: ShapeZOrderMenu;
  stampSettings: StampSettings;
  onStampSettingsChange: (s: StampSettings) => void;
  engineRef: MutableRefObject<ImageHorseTool | null>;
  onCommand: (id: CompactCommandId) => void;
  onClose: () => void;
  /** A right-click on the catcher: close here, open there. */
  onReopenAt: (e: React.MouseEvent) => void;
}) {
  const resolved = subToolByKey(subToolKey);
  const contentRef = useRef<HTMLDivElement | null>(null);
  // Radix mounts the content a render after this component (Presence), so a
  // plain ref is still null when the layout effect first runs. The element in
  // STATE re-runs the measurement the moment it exists.
  const [contentEl, setContentEl] = useState<HTMLDivElement | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  /** The visible viewport's size, so the panel never outgrows it (pinch zoom
   *  can show less than the 288px the classes allow). */
  const [fit, setFit] = useState<{ w: number; h: number } | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  // Precision mode (precision.ts). The toggle lives as long as the menu; Alt
  // is momentary and only counts while focus is IN the menu (its keydown
  // never leaves the panel, so Alt+click on the canvas, Alt+, and the OS's
  // own Alt keep working everywhere else); a focused slider keeps the
  // sliders up after Alt is released, until focus leaves it.
  const [precisionOn, setPrecisionOn] = useState(false);
  const [altHeld, setAltHeld] = useState(false);
  const [sliderFocused, setSliderFocused] = useState(false);
  const precise = precisionOn || altHeld || sliderFocused;
  useEffect(() => {
    if (!open) return;
    const reset = () => setAltHeld(false);
    window.addEventListener("blur", reset);
    return () => window.removeEventListener("blur", reset);
  }, [open]);

  // Measure, then clamp into the viewport with a 12px gutter (flipping at the
  // right/bottom edges). Re-measured when the content changes height — a
  // Pen path starting, Fill turning Solid, More opening.
  useLayoutEffect(() => {
    const el = contentEl;
    if (!open || !el) return;
    // The VISUAL viewport where there is one: pinch-zoomed or with an
    // on-screen keyboard up, the layout viewport is bigger than what shows.
    const vv = window.visualViewport;
    // Panned while zoomed, it also starts somewhere other than 0,0: clamp in
    // ITS coordinates, then add its origin back for `position: fixed`.
    const place = () => {
      const r = el.getBoundingClientRect();
      const vw = vv?.width ?? window.innerWidth;
      const vh = vv?.height ?? window.innerHeight;
      const ox = vv?.offsetLeft ?? 0;
      const oy = vv?.offsetTop ?? 0;
      const p = clampMenuPosition(anchor.x - ox, anchor.y - oy, r.width, r.height, vw, vh);
      setPos({ left: p.left + ox, top: p.top + oy });
      setFit((f) => (f && f.w === vw && f.h === vh ? f : { w: vw, h: vh }));
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    window.addEventListener("resize", place);
    vv?.addEventListener("resize", place);
    vv?.addEventListener("scroll", place);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", place);
      vv?.removeEventListener("resize", place);
      vv?.removeEventListener("scroll", place);
    };
  }, [open, contentEl, anchor.x, anchor.y]);

  // Escape is taken on WINDOW CAPTURE, ahead of everything. Left to Radix
  // (a document capture listener) the dialog unmounts mid-dispatch, the
  // panel's own stopPropagation never runs, and the Pen's window Escape —
  // which COMMITS the path in progress — hears the same keypress.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // A number row with an uncommitted edit, or a scrub in flight, takes
      // this Escape to cancel it (NUMBER_DRAFT_ATTR); the next one closes.
      // Still stopped here for the Pen's sake when the row is not focused —
      // the scrubbing row's own window listener does that.
      if (contentRef.current?.querySelector(`[${NUMBER_SCRUB_ATTR}]`)) return;
      if ((e.target as Element | null)?.closest?.(`[${NUMBER_DRAFT_ATTR}]`)) return;
      // A dialog opened FROM the menu (a color row's "+" picker) owns its
      // own Escape: it closes that dialog, not the whole menu. Radix closes
      // it on document capture and marks the event handled, and the Pen's
      // window Escape skips a handled key — so this Escape commits nothing.
      const inDialog = (e.target as Element | null)?.closest?.("[role=dialog]");
      if (inDialog && inDialog !== contentRef.current) return;
      e.preventDefault();
      e.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, onClose]);

  if (!resolved) return null;
  const showsSettings = resolution.settings && resolution.tile !== "ocr";
  const hasBody =
    (resolution.objectActions && shapeZMenu.targetId !== null) ||
    (showsSettings && !(resolution.tile === "panel" && !subToolKey.startsWith("select/"))) ||
    resolution.commands.length > 0;
  const { group, subTool } = resolved;
  const Icon = subTool.icon;
  /** Run an action and close — what a menu item does. Undo / Redo / Zoom keep
   *  the panel open instead: they are paired, repeatable controls. */
  const act = (fn: () => void) => () => {
    fn();
    onClose();
  };

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()} modal={false}>
      <Dialog.Portal>
        <div
          data-canvas-menu-catcher=""
          data-pen-keep-selection=""
          data-draw-panel=""
          data-text-panel=""
          aria-hidden
          className="fixed inset-0 z-[var(--z-dialog)]"
          onPointerDown={(e) => {
            e.preventDefault();
            onClose();
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            onReopenAt(e);
          }}
        />
        <Dialog.Content
          ref={(el) => {
            contentRef.current = el;
            setContentEl(el);
          }}
          data-canvas-menu=""
          data-pen-keep-selection=""
          data-draw-panel=""
          data-text-panel=""
          aria-describedby="canvas-menu-status"
          onOpenAutoFocus={(e) => {
            // Focus the panel itself, not its first field: a right-click should
            // not drop a caret into Color. Tab moves in from here.
            e.preventDefault();
            contentRef.current?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(e) => {
            // Back to the canvas, which is what opened it — as the Radix
            // context menu returns focus to its trigger.
            e.preventDefault();
            document.getElementById("main-canvas")?.focus({ preventScroll: true });
          }}
          // The catcher handles outside presses (and swallows them), so Radix
          // must not ALSO treat them as interactions to act on.
          onInteractOutside={(e) => e.preventDefault()}
          // Escape is the window-capture handler's alone (above). When that
          // handler stands aside for a number row's edit, Radix's own
          // document Escape must not close the dialog behind its back.
          onEscapeKeyDown={(e) => e.preventDefault()}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Alt" && !e.repeat) {
              // Inside the menu only: stops Windows from moving focus to the
              // browser's menu bar on a bare Alt. Never prevented elsewhere.
              e.preventDefault();
              setAltHeld(true);
            }
          }}
          onKeyUp={(e) => {
            e.stopPropagation();
            if (e.key === "Alt") setAltHeld(false);
          }}
          onFocus={(e) => setSliderFocused((e.target as Element).hasAttribute("data-precision-slider"))}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setSliderFocused(false);
              setAltHeld(false);
            }
          }}
          onContextMenu={(e) => e.preventDefault()}
          style={{
            left: pos?.left ?? anchor.x,
            top: pos?.top ?? anchor.y,
            visibility: pos ? "visible" : "hidden",
            ...(fit ? { maxWidth: Math.max(0, fit.w - 24), maxHeight: Math.max(0, fit.h - 24) } : {}),
          }}
          className={cn(
            // 288px (Compact 01's 288–306), shrinking on a narrow window. The
            // middle scrolls and the footer stays put; on a viewport too
            // short even for that, the whole panel scrolls instead.
            "fixed z-[var(--z-dialog)] flex max-h-[calc(100dvh-24px)] w-72 max-w-[calc(100vw-24px)] flex-col gap-2 overflow-y-auto",
            "rounded-lg border border-border bg-bg-secondary p-3 text-text-primary shadow-lg outline-none",
          )}
        >
          {/* Header: tool icon and name, its status below, the group marker. */}
          <div className="flex items-start gap-2">
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-theme-primary" />
            <div className="min-w-0 flex-1">
              <Dialog.Title className="text-sm font-semibold leading-tight">{subTool.label}</Dialog.Title>
              <p id="canvas-menu-status" className="text-2xs text-text-muted">
                {resolution.status}
              </p>
            </div>
            <span className="font-mono text-2xs uppercase tracking-wider text-text-muted">{group.label}</span>
          </div>

          <PrecisionContext.Provider value={precise}>
          {/* The scrolling middle. At least one row stays visible however short
              the window; nothing at all when there is nothing to show (a
              Batch tile with its panel open) rather than an empty band. */}
          {hasBody && (
          <div data-canvas-menu-body="" className="-mx-3 flex min-h-12 shrink flex-col gap-2 overflow-y-auto px-3">
          {/* Annotation target precedence: the shape's stacking moves lead. */}
          {resolution.objectActions && shapeZMenu.targetId !== null && (
            <MenuSection label="Shape">
              {SHAPE_Z_MOVES.map(({ dir, label, shortcut, Icon: MoveIcon, why }) => (
                <MenuCommand
                  key={dir}
                  icon={MoveIcon}
                  label={label}
                  shortcut={shortcut}
                  disabledReason={shapeZMenu.can(dir) ? undefined : why}
                  onSelect={act(() => shapeZMenu.move(dir))}
                />
              ))}
              {/* The shape under the pointer, straight into Perspective's
                  OBJECT scope — the same target the Pick handles set. */}
              <MenuCommand
                icon={Scan}
                label="Transform object"
                onSelect={act(() => {
                  const id = shapeZMenu.targetId;
                  if (id !== null) activateTransform({ kind: "shape", id });
                })}
              />
            </MenuSection>
          )}

          {resolution.settings && resolution.tile !== "ocr" && (
            <MenuSection>
              <TileSettings
                tile={resolution.tile}
                subToolKey={subToolKey}
                stampSettings={stampSettings}
                onStampSettingsChange={onStampSettingsChange}
                engineRef={engineRef}
              />
            </MenuSection>
          )}

          {resolution.commands.length > 0 && (
            <MenuSection>
              {resolution.commands.map((c) => (
                <MenuCommand
                  key={c.id}
                  icon={commandIcon(c.id)}
                  label={c.label}
                  pro={c.pro}
                  disabledReason={c.disabledReason}
                  onSelect={() => onCommand(c.id)}
                />
              ))}
            </MenuSection>
          )}

          {resolution.settings && resolution.tile !== "ocr" && resolution.tile !== "panel" && (
            <MenuSection>
              <Button
                variant="ghost"
                aria-pressed={precisionOn}
                onClick={() => setPrecisionOn((p) => !p)}
                className="min-h-7 w-full justify-start gap-2 rounded-md px-2 py-1 font-normal"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                Precision sliders
                <span aria-hidden className={cn("ml-auto font-mono text-2xs", precise ? "text-theme-primary" : "text-text-muted")}>
                  {precise ? "On" : `Off · ${shortcutLabel("Alt")}`}
                </span>
              </Button>
            </MenuSection>
          )}
          </div>
          )}
          </PrecisionContext.Provider>

          <AppWideFooter commands={commands} act={act} />

          {/* Everything the long-standing menu offered that the quick footer
              does not, kept one click away rather than dropped. */}
          <MenuSection>
            <Button
              variant="ghost"
              aria-expanded={moreOpen}
              aria-controls="canvas-menu-more"
              onClick={() => setMoreOpen((o) => !o)}
              className="min-h-7 w-full justify-start gap-2 rounded-md px-2 py-1 font-normal"
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
              More actions
            </Button>
            {moreOpen && (
              <div id="canvas-menu-more" className="flex flex-col gap-1">
                <MenuCommand
                  icon={Copy}
                  label="Copy Selection"
                  shortcut="Ctrl+C"
                  disabledReason={
                    !commands.hasImage ? "No image" : !commands.hasActiveRegion ? "Nothing selected" : undefined
                  }
                  onSelect={act(commands.copyRegion)}
                />
                {commands.photoCount > 1 && (
                  <MenuCommand icon={Archive} label="Export All (ZIP)" onSelect={act(commands.exportAll)} />
                )}
                <MenuCommand
                  icon={Pipette}
                  label="Activate Eyedropper"
                  disabledReason={commands.hasImage ? undefined : "No image"}
                  onSelect={act(commands.activateEyedropper)}
                />
                <MenuCommand
                  icon={FlipHorizontal}
                  label="Flip Horizontal"
                  disabledReason={commands.hasImage ? undefined : "No image"}
                  onSelect={act(commands.flipHorizontal)}
                />
                {/* Perspective publishes its own "Transform layer" to the
                    panel tile above; one entry per menu, not two. */}
                {!("tool" in subTool && subTool.tool === "perspective") && (
                  <MenuCommand
                    icon={Scan}
                    label="Transform Layer"
                    disabledReason={commands.hasImage ? undefined : "No image"}
                    onSelect={act(() => activateTransform())}
                  />
                )}
                <MenuCommand
                  icon={Trash2}
                  label="Delete image…"
                  destructive
                  disabledReason={commands.activePhotoId ? undefined : "No image"}
                  onSelect={act(commands.requestDeleteImage)}
                />
              </div>
            )}
          </MenuSection>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Commit an open text or shape edit, then run `fn`. Pressing in this menu
 *  never commits one (it carries `data-text-panel` / `data-draw-panel`), and
 *  the composite leaves an annotation under edit out — so without this a
 *  Copy or Export taken mid-edit would be missing it. */
const afterEdits = (fn: () => void) => () => {
  void commitAnnotationEdits().then(fn);
};

/** The one footer every compact menu shares, in one fixed order: history and
 *  zoom as a paired row, then clipboard, select, export, palette. */
function AppWideFooter({
  commands,
  act,
}: {
  commands: CanvasMenuCommands;
  act: (fn: () => void) => () => void;
}) {
  const noImage = commands.hasImage ? undefined : "No image";
  return (
    <MenuSection label="App-wide">
      {/* Same two groups as the top bar's left cluster: Undo/Redo, then
          Zoom with its readout between the buttons. */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className={MENU_GROUP_PILL}>
          <MenuToolButton icon={undoFeature.icon} label={undoFeature.label} shortcut={undoFeature.shortcut} disabled={!commands.canUndo} onClick={commands.undo} />
          <MenuToolButton icon={redoFeature.icon} label={redoFeature.label} shortcut={redoFeature.shortcut} disabled={!commands.canRedo} onClick={commands.redo} />
        </div>
        <div className={MENU_GROUP_PILL}>
          <MenuToolButton
            icon={ZoomOut}
            label="Zoom out"
            shortcut="Alt+-"
            disabled={commands.zoom !== undefined && commands.zoom <= 0.25}
            onClick={commands.zoomOut}
          />
          {commands.zoom !== undefined && (
            <span className="w-12 text-center font-mono text-xs font-semibold tabular-nums text-text-primary">
              {Math.round(commands.zoom * 100)}%
            </span>
          )}
          <MenuToolButton
            icon={ZoomIn}
            label="Zoom in"
            shortcut="Alt+="
            disabled={commands.zoom !== undefined && commands.zoom >= 4}
            onClick={commands.zoomIn}
          />
        </div>
      </div>
      <MenuCommand
        icon={Clipboard}
        label="Copy to Clipboard"
        shortcut="Ctrl+Shift+C"
        disabledReason={noImage}
        onSelect={act(afterEdits(commands.copyToClipboard))}
      />
      <MenuCommand
        icon={MousePointer2}
        label="Select Objects"
        shortcut="V"
        disabledReason={noImage}
        onSelect={act(commands.selectObjects)}
      />
      <MenuCommand
        icon={Download}
        label={`Export ${commands.exportFormatLabel}`}
        disabledReason={noImage}
        onSelect={act(afterEdits(commands.exportImage))}
      />
      <MenuCommand
        icon={CommandIcon}
        label="Command Palette"
        shortcut="Alt+,"
        onSelect={act(commands.openCommandPalette)}
      />
    </MenuSection>
  );
}
