// The full-screen gallery. Two views, like a photo library:
//
//   GRID   every photo in the gallery at once, edge to edge. What it opens on.
//          Pick photos here (each tile's own check), narrow to Selected (N),
//          choose a preview size, and Export (N) the picks.
//   PHOTO  one photo, as large as the window allows, after you click it; the
//          others a click, an arrow key or a swipe away, with a filmstrip.
//          Fit / 100% to check sharpness, and Select for this photo.
//
// Esc goes back a step: photo → grid, grid → closed. The ✕ always closes.
//
// THREE STATES THAT ARE NOT THE SAME (Night 3, 12-20-2026):
//   · CURRENT   the photo you last looked at (on open: the canvas photo). The
//               grid marks it with the inner ring; nothing else follows it.
//   · FOCUS     where the keyboard is: the dashed outline, nothing else.
//   · SELECTED  the gallery's ticks, shared with the dock BY PHOTO ID
//               (useGalleryStore.selectedIds via GalleryBar's handlers): the
//               tick and the outer ring. Becoming current never selects.
//   Browsing never touches the canvas: only Open in Editor switches photo, and
//   Export (N) hands over to the app's own Export (useExportActions), which may
//   open a single ticked photo exactly as the dock's Export does.
//
// While Batch is open the ticks are its Exceptions, and while Compare is
// picking they are its picks: either way they are not "the photos I want", so
// the viewer stays a viewer and draws no selection controls at all. Each
// selection action checks that again when it runs, not only when it drew.
//
// Built on what the phone viewer already proved (features/mobile):
// `useViewerOriginal` reads the STORED file from IndexedDB and decodes it
// off-screen, so the <img> never paints half a photo and a result only counts
// for the photo it was read for. What this adds is the desktop shape: the
// whole window (ui/dialog's `fullscreen`, so focus trap, Escape and focus
// restore are the dialog's), the thumbnail standing in while the original
// decodes, the grid, the filmstrip and zoom. The grid only ever reads
// thumbnails: no original is decoded until you open one.
//
// Not wrapping at the ends on purpose: "3 of 24" plus a disabled arrow says
// where you are; a wrap from the last photo to the first reads as a jump.
//
// Keys live on the dialog, not the window (dialog.contract.test.ts rule 2):
// in the photo view ← → step and Home / End jump to the ends, Shift+arrows
// pan a zoomed photo while the stage has focus; Escape is Radix's,
// intercepted in the photo view to mean "back to the grid".
import { useCallback, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { toast } from "@/components/ui/sonner";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useScreenshotCompareStore } from "@/stores/useScreenshotCompareStore";
import { useToolStore } from "@/stores/useToolStore";
import type { PhotoEntry } from "./GalleryBar";
import { GridView, type Density } from "./GalleryViewerGrid";
import { PhotoView, type StageKeys } from "./GalleryViewerPhoto";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  photos: PhotoEntry[];
  /** The canvas photo: the grid marks it "Open" and starts on it. Falls back
   *  to the first. */
  startId: string | null;
  /** "Open in editor": make this the canvas photo. The viewer closes after. */
  onOpenInEditor: (entry: PhotoEntry) => void;
  /** The gallery's ticks, the same set the dock shows. Without a toggle
   *  handler the viewer draws no selection controls. */
  selectedIds?: ReadonlySet<string>;
  onToggleSelect?: (id: string) => void;
  /** Add a run of IDs (Shift+click), as the dock does. */
  onSelectRange?: (ids: string[]) => void;
  onClearSelection?: () => void;
  /** The dock's Export (the app's `openExport`). Called once the viewer has
   *  closed and put focus back, so Export's dialog takes focus once. */
  onExportSelected?: () => void;
  /** Photos with edits on the canvas that the stored file does not have. */
  modifiedPhotos?: ReadonlySet<string>;
  reduceMotion?: boolean;
  /** Fixture seam for the playground's Gallery lab, which never opens
   *  IndexedDB. The app leaves it out: the stored original is read. */
  readOriginal?: (key: string) => Promise<string | null>;
}

const NONE: ReadonlySet<string> = new Set();

/** Same set of IDs, order ignored. */
function sameIds(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return b.every((id) => set.has(id));
}

/** Batch's Exceptions and Compare's picks are not "my selection". Read at the
 *  moment of use as well as at render. */
function selectionEligibleNow(): boolean {
  return useToolStore.getState().activeTool !== "emoji" && !useScreenshotCompareStore.getState().picking;
}

export function GalleryViewer(props: Props) {
  const { open, onOpenChange, photos } = props;
  // Export (N): the IDs it was pressed for, waiting for the viewer to close.
  const handoff = useRef<string[] | null>(null);
  const latest = useRef(props);
  latest.current = props;

  // What opened the viewer, read before anything inside it moves focus. A
  // layout effect, so it runs ahead of the grid's arrival effect, which
  // focuses the canvas photo's tile: ui/dialog records "where focus was" in
  // its own (later) effect, so it recorded that TILE, and on close put focus
  // back on a removed node, i.e. on <body>. Measured in the playground's
  // Gallery Lab, ✕, Esc and Export alike.
  const opener = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (open) opener.current = document.activeElement as HTMLElement | null;
  }, [open]);

  // Runs once the viewer has unmounted: focus goes back to what opened it,
  // then any Export handoff runs, so Export's dialog takes focus from there,
  // once, and returns it there when it closes. The ticks are checked again
  // first: if they emptied or changed in between, nothing is exported,
  // because with no ticks Export would offer the open canvas photo instead.
  const onClosed = useCallback(() => {
    const back = opener.current;
    opener.current = null;
    if (back?.isConnected) back.focus({ preventScroll: true });
    const ids = handoff.current;
    handoff.current = null;
    if (!ids) return;
    const { photos: list, selectedIds = NONE, onExportSelected } = latest.current;
    const live = list.filter((p) => selectedIds.has(p.id)).map((p) => p.id);
    if (!onExportSelected || !selectionEligibleNow() || live.length === 0) {
      toast("Nothing is selected, so nothing was exported.");
      return;
    }
    if (!sameIds(live, ids)) {
      toast("The selection changed, so nothing was exported. Choose Export again.");
      return;
    }
    onExportSelected();
  }, []);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && photos.length > 0 && (
        <ViewerContent
          {...props}
          onOpenInEditor={(entry) => {
            props.onOpenInEditor(entry);
            onOpenChange(false);
          }}
          onExport={
            props.onExportSelected
              ? (ids) => {
                  handoff.current = ids;
                  onOpenChange(false);
                }
              : undefined
          }
          onClosed={onClosed}
        />
      )}
    </Dialog>
  );
}

function ViewerContent({
  photos,
  startId,
  onOpenInEditor,
  selectedIds = NONE,
  onToggleSelect,
  onSelectRange,
  onClearSelection,
  onExport,
  onClosed,
  modifiedPhotos = NONE,
  reduceMotion = false,
  readOriginal,
}: Omit<Props, "open" | "onOpenChange" | "onExportSelected"> & {
  onExport?: (ids: string[]) => void;
  onClosed: () => void;
}) {
  const [view, setView] = useState<"grid" | "photo">("grid");
  // Presentation only, and only for this opening of the viewer.
  const [filter, setFilter] = useState<"all" | "selected">("all");
  const [density, setDensity] = useState<Density>("medium");
  const [stripShown, setStripShown] = useState(true);
  // Where the grid should put focus next, and on which of a tile's two
  // controls. Set by whatever moved things from under the keyboard.
  const [focusReq, setFocusReq] = useState<{ id: string; target: "open" | "check"; n: number } | null>(null);
  const requestFocus = (id: string | undefined, target: "open" | "check") => {
    if (id) setFocusReq((r) => ({ id, target, n: (r?.n ?? 0) + 1 }));
  };

  const batch = useToolStore((s) => s.activeTool === "emoji");
  const comparing = useScreenshotCompareStore((s) => s.picking);
  const selectable = !!onToggleSelect && !batch && !comparing;
  const ticks = selectable ? selectedIds : NONE;
  const picked = photos.filter((p) => ticks.has(p.id));

  // The last check gone, or the selection controls gone (Batch opened): back
  // to All. During render, not in an effect, so no frame shows an empty grid.
  if (filter === "selected" && picked.length === 0) setFilter("all");
  const showing = filter === "selected" && picked.length > 0 ? "selected" : "all";
  // The set you browse: the grid's tiles, the arrows, "N of M", the filmstrip.
  const visible = showing === "selected" ? picked : photos;

  // Tracked by ID, not index: a photo deleted or added elsewhere must not
  // silently swap the one on screen. If the current one goes away, the photo
  // that took its place (same index, clamped) is shown.
  const [current, setCurrent] = useState<{ id: string | null; index: number }>(() => ({
    id: startId,
    index: Math.max(0, photos.findIndex((p) => p.id === startId)),
  }));
  const found = visible.findIndex((p) => p.id === current.id);
  const index = found >= 0 ? found : Math.max(0, Math.min(current.index, visible.length - 1));

  const goto = useCallback(
    (to: number) => {
      const i = Math.max(0, Math.min(visible.length - 1, to));
      const next = visible[i];
      if (next) setCurrent({ id: next.id, index: i });
    },
    [visible],
  );

  // Shift+click range anchor, by ID: the visible list changes under it.
  const anchor = useRef<string | null>(null);

  /** Tick or untick one photo; with Shift, add the visible run from the
   *  anchor (the dock's rule: additive, inclusive, anchor moves). */
  const toggle = (id: string, shift: boolean, from: "grid" | "photo") => {
    if (!onToggleSelect || !selectionEligibleNow()) return;
    const i = visible.findIndex((p) => p.id === id);
    const a = anchor.current ? visible.findIndex((p) => p.id === anchor.current) : -1;
    anchor.current = id;
    if (shift && onSelectRange && a >= 0 && i >= 0 && a !== i) {
      onSelectRange(visible.slice(Math.min(a, i), Math.max(a, i) + 1).map((p) => p.id));
      return;
    }
    const unticking = ticks.has(id);
    onToggleSelect(id);
    if (!unticking || showing !== "selected" || i < 0) return;
    // Unticked inside Selected: it leaves the set you are browsing.
    const rest = visible.filter((p) => p.id !== id);
    if (rest.length === 0) {
      // The last one: back to All, on the photo you just unticked.
      setFilter("all");
      if (from === "grid") requestFocus(id, "check");
      return;
    }
    const near = Math.min(i, rest.length - 1);
    if (from === "grid") requestFocus(rest[near]!.id, "check");
    else if (id === visible[index]?.id) setCurrent({ id: rest[near]!.id, index: near });
  };

  const clear = (focusId: string | null) => {
    if (!onClearSelection || !selectionEligibleNow()) return;
    const last = (focusId && ticks.has(focusId) ? focusId : null) ?? picked[picked.length - 1]?.id;
    onClearSelection();
    setFilter("all");
    requestFocus(last, "open");
  };

  const exportPicked = () => {
    if (!onExport || !selectionEligibleNow()) return;
    if (picked.length === 0) return;
    onExport(picked.map((p) => p.id));
  };

  // The photo view hands its stage's keys up, so they work wherever focus is
  // inside the dialog.
  const stageKeys = useRef<StageKeys | null>(null);

  // The photo view's keys, on the dialog itself: a click on the stage leaves
  // focus on the dialog, so a handler inside the view would stop hearing them.
  const onKeyDown = (e: KeyboardEvent) => {
    // Every key stays in here. The editor's shortcuts listen on the window, so
    // Enter would apply a crop and Ctrl+Z undo on a canvas you can't see. Esc
    // still closes (Radix hears it in the capture phase), and the browser's
    // own zoom keys are never prevented.
    e.stopPropagation();
    if (view !== "photo" || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.shiftKey && stageKeys.current?.pan(e.key)) {
      e.preventDefault();
      return;
    }
    const to =
      e.key === "ArrowRight" ? index + 1
      : e.key === "ArrowLeft" ? index - 1
      : e.key === "Home" ? 0
      : e.key === "End" ? visible.length - 1
      : null;
    if (to === null) return;
    e.preventDefault();
    goto(to);
  };

  const selection = selectable
    ? {
        ids: ticks,
        count: picked.length,
        toggle,
        canRange: !!onSelectRange,
      }
    : null;

  return (
    <DialogContent
      size="fullscreen"
      aria-describedby={undefined}
      onKeyDown={onKeyDown}
      onEscapeKeyDown={(e) => {
        // An open menu (Select ▾) closes itself first, with its own handler.
        if ((e.target as Element | null)?.closest?.('[role="menu"]')) {
          e.preventDefault();
          return;
        }
        // Radix hears Escape on the document, before the element it was
        // pressed on. Whatever it does here (back to the grid, or close)
        // unmounts that element, so the key handler above never runs for it
        // and the Escape went on to the window: the editor's Escape (cancel
        // a crop, drop a selection) fired under the viewer. Stopped here.
        e.stopPropagation();
        // Esc in the photo view is "back", not "close".
        if (view !== "photo") return;
        e.preventDefault();
        setView("grid");
      }}
      onCloseAutoFocus={onClosed}
      data-gallery-viewer=""
      data-view={view}
    >
      {view === "grid" ? (
        <GridView
          photos={photos}
          visible={visible}
          markId={found >= 0 ? visible[found]!.id : null}
          canvasId={startId}
          showing={showing}
          onShow={(next) => {
            if (!selectionEligibleNow()) return;
            setFilter(next);
          }}
          density={density}
          onDensity={setDensity}
          selection={selection}
          onClear={onClearSelection ? clear : undefined}
          onExport={onExport ? exportPicked : undefined}
          focusReq={focusReq}
          onOpen={(i) => {
            // A focus request is for the grid it was made in. Coming back
            // from the photo view, the arrival focus decides, not an old one.
            setFocusReq(null);
            goto(i);
            setView("photo");
          }}
        />
      ) : (
        <PhotoView
          photos={visible}
          index={index}
          showing={showing}
          goto={goto}
          onBack={() => setView("grid")}
          onOpenInEditor={onOpenInEditor}
          selection={selection}
          modified={modifiedPhotos}
          stripShown={stripShown}
          onStripShown={setStripShown}
          stageKeys={stageKeys}
          reduceMotion={reduceMotion}
          readOriginal={readOriginal}
        />
      )}
    </DialogContent>
  );
}

export interface ViewerSelection {
  ids: ReadonlySet<string>;
  count: number;
  toggle: (id: string, shift: boolean, from: "grid" | "photo") => void;
  canRange: boolean;
}
