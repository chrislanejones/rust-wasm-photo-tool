import { useCallback, useEffect, useRef, useState } from "react";
import type { Fingerprint } from "@/lib/duplicates";
import { ModeRing } from "@/components/ui/mode-ring";
import { motion } from "framer-motion";
import { slideFromBottom, slideFromLeft, springStandard, instantTransition } from "@/lib/animations";
import { Thumb } from "./Thumb";
import { usePhotoSwitching } from "@/hooks/usePhotoSwitching";
import { Shrink, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, Trash2, Download, SquareX } from "lucide-react";
import { PanelCloseButton } from "@/components/ui/panel-close-button";
import { Button } from "@/components/ui/button";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { GalleryCount } from "./GalleryCount";
import { GalleryCompareStatus } from "./GalleryCompareStatus";
import { SelectByMenu } from "./SelectByMenu";
import { InboxButton } from "@/features/transfer/InboxButton";
import { PairButton } from "@/features/pair/PairButton";
import { SendToPhoneButton } from "@/features/pair/SendToPhoneButton";
import { PendingImportTile } from "./PendingImportTile";
import { GalleryLoadingRegion } from "./GalleryLoadingRegion";
import { FullscreenGalleryButton } from "./FullscreenGalleryButton";
import { GalleryViewer } from "./GalleryViewer";
import { useGalleryLoading } from "./useGalleryLoading";
import { useActivityWhile } from "@/lib/activity";
import { useUIStore } from "@/stores/useUIStore";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useScreenshotCompareStore } from "@/stores/useScreenshotCompareStore";
import { COMPARE_PICKS, toggleComparePick } from "@/features/canvas/comparePick";
import { CompareModeTile } from "./CompareModeTile";
import { PANEL_OPEN_GUTTER } from "@/lib/layout";
import { MASTER_BAR_CONTENT_BOX } from "@/components/master-bar/constants";

export interface PhotoEntry {
  id: string;
  name: string;
  mimeType: string;
  byteSize: number;
  /** Immutable size at upload (bytes). `byteSize` may shrink after compress. */
  originalByteSize: number;
  origWidth: number;
  origHeight: number;
  workingWidth: number;
  workingHeight: number;
  /** WebP thumbnail blob for the gallery strip. */
  thumbBlob: Blob;
  /** SHA-256 hex key into IndexedDB for the untouched original bytes. */
  originalKey: string;
  /** Immutable key of the *upload* original — A/B compare baseline. Never
   *  replaced by Apply Compression or Auto Compress. */
  uploadKey?: string;
  /** Quality (1..100) the stored bytes were last LOSSY-encoded at, by Apply
   *  Compression or Auto Compress. Undefined for an untouched upload (its
   *  camera/encoder quality is unknown) and for a lossless PNG. Persisted with
   *  the gallery manifest, so it survives a reload for anonymous and signed-in
   *  sessions alike. Two readers: the Resize & Compress panel models a pending
   *  quality change RELATIVE to it (a file already at 75 does not shrink by
   *  25% again at 75), and "Apply Resize" re-encodes at it instead of at 100,
   *  which used to inflate an already-compressed photo several times over. */
  encodeQuality?: number;
  /** ADR-112. Find duplicates' fingerprint of the FIRST thumbnail, written
   *  once at import, so an edited photo still matches an untouched copy.
   *  Optional and not indexed (the gallery manifest is a structured-clone
   *  store, not Dexie): absent on photos imported before it, which then take
   *  their current fingerprint as original the first time they are hashed. */
  fingerprintOriginal?: Fingerprint;
  /** ADR-112. The fingerprint of `fingerprintThumb`; trusted only while that
   *  is the same Blob as `thumbBlob` (see features/gallery/photoFingerprints). */
  fingerprintCurrent?: Fingerprint;
  fingerprintThumb?: Blob;
  /** ADR-112. The uploaded file's `lastModified`, for `{date}` with no EXIF
   *  date. Absent on photos imported before it: `{date}` then falls through
   *  to today after a reload, as it always did. */
  fileDate?: number;
}


interface Props {
  photos: PhotoEntry[];
  activeId: string | null;
  onSelect: (entry: PhotoEntry) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
  /** Show the hover-reveal close in the top-left corner. Wide desktop layout
   *  only — AppShell passes false whenever the dock, the narrow drawers or the
   *  compact top bar are in play, where the chrome owns open/close instead. */
  closable?: boolean;
  showTools: boolean;
  showHistory: boolean;
  /** Reduce Motion preference — when on, skip the margin-slide animation. */
  reduceMotion?: boolean;
  /** Narrow window — side panels overlay, so the gallery bar stays full-bleed. */
  narrow?: boolean;
  compressionProgress: Record<string, number>;
  compressionSavings?: Record<string, { savingsPercent: number }>;
  modifiedPhotos?: Set<string>;
  /** Per-tier gallery cap, shown next to the count (e.g. "3 / 12"). */
  maxPhotos?: number;
  /** Remove every photo from the gallery. */
  onDeleteAll?: () => void;
  /** Remove the currently-selected photos. */
  onDeleteSelected?: () => void;
  /** Export the currently-selected photos as a ZIP. */
  onExportSelected?: () => void;
  /** Auto Compress & Resize — the same handler the Resize panel calls, so the
   *  two surfaces cannot drift. "selected" means the active photo when nothing
   *  is selected. */
  onAutoCompress?: (scope: "selected" | "all") => void;
  /** Duplicate the currently-selected photos. */
  onDuplicateSelected?: () => void;
  /** Currently-selected photo ids (lifted to the parent). */
  selectedIds: Set<string>;
  /** Toggle a photo's selection. */
  onToggleSelect: (id: string) => void;
  /** Add a contiguous run of photo ids to the selection (shift+click range). */
  onSelectRange?: (ids: string[]) => void;
  /** Clear the entire selection (the "Unselect" action). */
  onClearSelection?: () => void;
  /** Vertical mode: the same gallery inverted for the compact master bar —
   *  self-positions as the master-bar content box, stacks thumbs in a column,
   *  and scrolls with up/down arrows (no scrollbar). */
  vertical?: boolean;
}


/**
 * The gallery's action bar.
 *
 * THREE ARRANGEMENTS, ONE FOR EACH SELECTION STATE, because the same button
 * means different things depending on what is selected and a label that says
 * "Delete Selected" when nothing is selected is how people delete the wrong
 * thing. The scope is in the button text, always:
 *
 *   nothing selected   (i) [Compress Image] [Compress All]
 *                      │ [Select ▾] │ [Export or Share Image] [⤢] │ [Delete All]
 *   one selected       (i) [Compress Selected]
 *                      │ [Select ▾] [Unselect] │ [Export or Share Image] [⤢] │ [Delete Image]
 *   many selected      (i) [Compress Selected]
 *                      │ [Select ▾] [Unselect] │ [Export or Share Images] [⤢] │ [Delete Selected]
 *
 * GROUPED BY INTENT (Adaptive Gallery, 12-19-2026): transfer (Inbox, Pair,
 * Send to phone — each draws nothing unless its Beta is on), select and
 * compare, output and the full-screen viewer, and Delete LAST, on its own
 * behind a rule, with the destructive icon color. Before, Delete sat between
 * Unselect and Export, one slip from the button people use most. Nothing
 * else moved: every handler, title and eligibility test is the one it was.
 *
 * [⤢] is the full-screen gallery (signed in only; signed out it opens
 * sign-in; a keyless build draws nothing).
 *
 * HOW MUCH OF EACH BUTTON SHOWS is CSS, never React, so a resize can never
 * remount a button, drop focus or close the Select menu (styles.css,
 * "ADAPTIVE GALLERY"):
 *   · the bottom strip shows labels when its card is 58.5rem or wider and is
 *     icon-only under that, with the label kept for screen readers and the
 *     title as the tooltip;
 *   · the docked column reads its OWN height: tall is icon-over-label tiles,
 *     normal is icon-beside-label rows, short is one row of icons.
 */
function GalleryActions({
  selectedCount,
  totalCount,
  vertical,
  onAutoCompress,
  onClearSelection,
  onDeleteAll,
  onDeleteSelected,
  onExportSelected,
  onOpenFullscreen,
  only,
}: {
  selectedCount: number;
  totalCount: number;
  vertical?: boolean;
  onAutoCompress?: (scope: "selected" | "all") => void;
  onClearSelection?: () => void;
  onDeleteAll?: () => void;
  onDeleteSelected?: () => void;
  onExportSelected?: () => void;
  /** Open the full-screen gallery. */
  onOpenFullscreen?: () => void;
  /** Render ONE half. The horizontal header places the compress block and the
   *  action block in separate grid columns, so it asks for them one at a time;
   *  compact renders both and stacks them. */
  only?: "compress" | "actions";
}) {
  const some = selectedCount > 0;
  const many = selectedCount > 1;
  // The WIDE row is a plain `Button size="default"` with nothing overridden
  // (Chris, 09-30-2026: "fix if not the standard ui buttons"). The docked
  // column's tiles, rows and icons are drawn by `.gallery-dock-actions` in
  // styles.css, by the column's height band; the tile count picks the columns
  // there too (`:has()`), so a Beta button that appears is counted.
  //
  // Labels. Docked: `gallery-action-label`, which only the short band hides
  // (visually; a screen reader still reads it). Wide: sr-only under a 58.5rem
  // card and shown from 58.5rem. `hidden` would take the name out of the
  // accessibility tree as well, which is why it is never used here.
  // WIDE LABELS NEVER WRAP. `not-sr-only` resets white-space to `normal`, so a
  // squeezed row broke "Delete All" and "Export or Share Image" onto two lines
  // and the buttons came out two different heights (Chris, 10-31-2026: "it
  // looks terrible").
  const label = vertical
    ? "gallery-action-label"
    : "sr-only @min-[58.5rem]:not-sr-only @min-[58.5rem]:whitespace-nowrap";
  // Destructive: the icon carries the color, not the button (DESIGN.md).
  const trash = <Trash2 className="h-3.5 w-3.5 text-destructive-strong" aria-hidden="true" />;

  const transfer = (
    <>
      {/* Inbox — photos sent from the phone (features/transfer, Beta
          `transfer`). Renders nothing unless some are waiting. */}
      <InboxButton labelClassName={label} />
      {/* Pair a phone — a QR code that connects a phone straight to this
          browser (features/pair, Beta `pair`). */}
      <PairButton labelClassName={label} />
      {/* Send to phone — while a phone is paired: the selection's originals. */}
      <SendToPhoneButton labelClassName={label} />
    </>
  );

  const selection = (
    <>
      {/* Select ▾ — tick by a rule (lib/selectBy.ts). Needs two photos to
          mean anything. */}
      {totalCount > 1 && <SelectByMenu labelClassName={label} tile={vertical} />}
      {/* Compare two photos — the compact layout's only way in; wide has
          the top bar's button (CompareModeTile says why it lives here). */}
      {vertical && totalCount > 1 && <CompareModeTile labelClassName={label} />}
      {some && onClearSelection && (
        <Button size="default" onClick={onClearSelection} title="Clear selection">
          <SquareX className="h-3.5 w-3.5" />
          <span className={label}>Unselect</span>
        </Button>
      )}
    </>
  );

  const output = (
    <>
      {onExportSelected && (
        <Button size="default" onClick={onExportSelected} title={many ? "Export or share images" : "Export or share image"}>
          <Download className="h-3.5 w-3.5" />
          <span className={label}>
            {vertical ? "Export" : many ? "Export or Share Images" : "Export or Share Image"}
          </span>
        </Button>
      )}
      {onOpenFullscreen && (
        <FullscreenGalleryButton onOpen={onOpenFullscreen} tile={vertical} labelClassName={label} />
      )}
    </>
  );

  const remove = some
    ? onDeleteSelected && (
        <Button size="default" onClick={onDeleteSelected} title={many ? "Delete selected images" : "Delete this image"}>
          {trash}
          <span className={label}>{many ? "Delete Selected" : vertical ? "Delete" : "Delete Image"}</span>
        </Button>
      )
    : onDeleteAll && (
        <Button size="default" onClick={onDeleteAll} title="Delete all images">
          {trash}
          <span className={label}>Delete All</span>
        </Button>
      );

  const actions = vertical ? (
    // Docked: one tile grid in intent order, then Delete on its own row (or,
    // in the short band, at the far end of the one icon row).
    <div className="gallery-dock-actions">
      <div className="gallery-dock-tiles" data-testid="gallery-action-tiles">
        {transfer}
        {selection}
        {output}
      </div>
      {remove && <div className="gallery-dock-danger">{remove}</div>}
    </div>
  ) : (
    // Wide: four groups in one row, a rule between each pair that both draw
    // something (`.gallery-action-group` in styles.css).
    <div className="gallery-strip-actions flex items-center justify-end gap-1">
      <div className="gallery-action-group">{transfer}</div>
      <div className="gallery-action-group">{selection}</div>
      <div className="gallery-action-group">{output}</div>
      <div className="gallery-action-group" data-group="danger">{remove}</div>
    </div>
  );

  const compress = (
    <>
      {/* ── Compress — moved here from Enhance › Resize & Compress ──
          Plain Buttons, matching Delete All and Export beside them. There is no
          heading: the lightbulb carries what "compress" means here, which is
          the no-permanent-paragraphs rule the tool panels already follow, and
          the button text says the scope so a title would only repeat it. */}
      {onAutoCompress && (
        <div className={vertical ? "gallery-dock-compress" : "flex items-center gap-1"}>
          <InfoTooltip
            label="Compress"
            info={
              <>
                One click, aiming at a web-ready file (~200&nbsp;KB): it re-encodes
                the photo, and if either side is over <strong>2500&nbsp;px</strong> it
                scales the image down as well.
                <br />
                <br />
                It stops at 1280&nbsp;px on the long edge, so it will never shrink a
                photo to mush chasing the target. The green badge on the thumbnail
                shows what you saved.
              </>
            }
          />
          {/* GRID, not a flex row: `auto-cols-fr` gives Compress Image and
              Compress All the SAME width whatever their labels measure, and
              `justify-center` centers the pair as a block. A flex row sized
              each button to its own text, so the two sat off-center and
              visibly mismatched.
              Docked, `.gallery-dock-compress-buttons` stacks them full width
              in the tall and normal bands and sets them side by side in the
              short one (styles.css). The compress labels are never hidden:
              both buttons share an icon and differ only in scope. */}
          <div
            className={
              vertical
                ? "gallery-dock-compress-buttons"
                : "grid grid-flow-col auto-cols-fr justify-center gap-1 [&>button]:w-full"
            }
          >
            {some ? (
              <Button size="default" onClick={() => onAutoCompress("selected")} title="Compress the selected photos">
                <Shrink className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">Compress Selected</span>
              </Button>
            ) : (
              <>
                <Button size="default" onClick={() => onAutoCompress("selected")} title="Compress the photo on the canvas">
                  <Shrink className="h-3.5 w-3.5" />
                  <span className="whitespace-nowrap">Compress Image</span>
                </Button>
                {/* Shrink, not the gallery icon. All three of these run the SAME
                    operation and differ only in scope, so the icon is the verb
                    ("compress") and the label is the scope — the gallery icon
                    made Compress All read as a different kind of action than
                    the button beside it. */}
                {totalCount > 1 && (
                  <Button size="default" onClick={() => onAutoCompress("all")} title="Compress every photo in the gallery">
                    <Shrink className="h-3.5 w-3.5" />
                    <span className="whitespace-nowrap">Compress All</span>
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );

  // One half only — the horizontal grid asks for each column separately.
  if (only === "compress") return compress;
  if (only === "actions") return actions;

  // Docked: the actions on top, the compress block under its rule.
  return (
    <div className="flex flex-col gap-[var(--gallery-rule)]">
      {actions}
      {compress}
    </div>
  );
}

export function GalleryBar({
  onClose,
  photos,
  activeId,
  onSelect,
  onRemove,
  showTools,
  showHistory,
  reduceMotion,
  narrow,
  closable = false,
  compressionProgress,
  compressionSavings,
  modifiedPhotos,
  maxPhotos,
  onDeleteAll,
  onDeleteSelected,
  onExportSelected,
  onAutoCompress,
  selectedIds,
  onToggleSelect,
  onSelectRange,
  onClearSelection,
  vertical = false,
}: Props) {
  const stripRef = useRef<HTMLDivElement>(null);
  // Compare mode (features/canvas/comparePick): the gallery lights up with the
  // drop ring, every checkbox shows, and they pick the two photos to compare —
  // their own list, so Batch's Exceptions (the selection) are left alone.
  const comparing = useScreenshotCompareStore((s) => s.picking);
  const comparePicks = useScreenshotCompareStore((s) => s.picks);
  // The selection's ticks are hidden in compare mode, so its actions go too:
  // Compress / Delete / Export Selected would act on photos you can't see
  // picked. The selection itself is kept and comes back when compare ends.
  const selectionActive = !comparing && selectedIds.size > 0;
  const selectedCount = comparing ? 0 : selectedIds.size;
  const selectionAction = <T,>(fn: T): T | undefined => (comparing ? undefined : fn);
  const openById = (id: string) => {
    const entry = photos.find((p) => p.id === id);
    if (entry) onSelect(entry);
  };
  // Shift+click range anchor: the index of the last checkbox the user
  // toggled without shift. Shift+clicking another checkbox selects the whole
  // run between the two (inclusive), like every file manager. Plain clicks
  // move the anchor; the anchor also moves to the end of a range so chained
  // shift-clicks extend from where you left off.
  const rangeAnchorRef = useRef<number | null>(null);

  // The full-screen gallery. Opens as a grid with the canvas photo marked;
  // "Open in Editor" in it is the same `onSelect` a thumbnail click calls.
  const [viewerOpen, setViewerOpen] = useState(false);
  const openViewer = () => setViewerOpen(true);

  // Overflow-aware arrow state. Each arrow is enabled only when the strip can
  // actually scroll that way. When all thumbs fit (e.g. desktop, ≤12 photos)
  // there's no overflow so both arrows disable; on narrow/mobile widths the
  // strip overflows and the arrows light up.
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = stripRef.current;
    if (!el) return;
    if (vertical) {
      setCanScrollLeft(el.scrollTop > 1);
      setCanScrollRight(el.scrollTop + el.clientHeight < el.scrollHeight - 1);
    } else {
      setCanScrollLeft(el.scrollLeft > 1);
      setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
    }
  }, [vertical]);

  // Reduce Motion: the chevrons and the follow-the-open-photo scroll jump
  // instead of gliding.
  const scrollBehavior: ScrollBehavior = reduceMotion ? "auto" : "smooth";

  useEffect(() => {
    if (!activeId || !stripRef.current) return;
    const el = stripRef.current.querySelector<HTMLElement>(`[data-id="${activeId}"]`);
    el?.scrollIntoView({ behavior: scrollBehavior, inline: "nearest", block: "nearest" });
    // Not on a Reduce Motion change: only a new photo or a new count scrolls.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, photos.length]);

  // SCROLL ANCHOR. The tiles change size with the window (styles.css,
  // "ADAPTIVE GALLERY"): 96px to 80px in a short window, and the docked
  // grid's gaps by its height. A scroll offset in pixels then points at a
  // different photo, so the strip remembers WHICH tile was first in view and
  // how far into it, and puts that tile back after a resize. Layout only:
  // nothing is re-selected, re-opened or re-decoded.
  const pendingCount = useGalleryStore((s) => s.pendingImports.length);
  const anchorRef = useRef<{ id: string; into: number } | null>(null);
  const readAnchor = useCallback(() => {
    const el = stripRef.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const start = vertical ? box.top : box.left;
    for (const tile of el.querySelectorAll<HTMLElement>("[data-id]")) {
      const r = tile.getBoundingClientRect();
      const [a, b] = vertical ? [r.top, r.bottom] : [r.left, r.right];
      if (b > start + 1) {
        anchorRef.current = { id: tile.dataset.id!, into: b > a ? Math.max(0, (start - a) / (b - a)) : 0 };
        return;
      }
    }
    anchorRef.current = null;
  }, [vertical]);
  const restoreAnchor = useCallback(() => {
    const el = stripRef.current;
    const anchor = anchorRef.current;
    if (!el || !anchor) return;
    // Nothing to keep while the strip is at its start: it stays at its start.
    if ((vertical ? el.scrollTop : el.scrollLeft) <= 1) return;
    const tile = el.querySelector<HTMLElement>(`[data-id="${CSS.escape(anchor.id)}"]`);
    if (!tile) return;
    const box = el.getBoundingClientRect();
    const r = tile.getBoundingClientRect();
    const delta = vertical
      ? r.top + anchor.into * r.height - box.top
      : r.left + anchor.into * r.width - box.left;
    if (Math.abs(delta) < 1) return;
    if (vertical) el.scrollTop += delta;
    else el.scrollLeft += delta;
  }, [vertical]);

  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;
    updateScrollState();
    readAnchor();
    const onScroll = () => {
      updateScrollState();
      readAnchor();
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    // The strip AND its last tile: a tile that changes size while the strip's
    // own box does not (a short window's 80px tiles in the same-width strip)
    // changes how far it can scroll, and the chevrons must follow.
    const ro = new ResizeObserver(() => {
      restoreAnchor();
      updateScrollState();
    });
    ro.observe(el);
    if (el.lastElementChild) ro.observe(el.lastElementChild);
    return () => {
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
    };
  }, [updateScrollState, readAnchor, restoreAnchor, photos.length, pendingCount, showTools, showHistory]);

  // True from the click until the requested photo's pixels are in the engine.
  // The gallery is the one surface that can show the gap, because it lights the
  // photo you asked for while the canvas still holds the previous one.
  const switching = usePhotoSwitching();
  const switchError = useUIStore((s) => s.photoSwitchError);

  // ONE busy flag for the gallery. Thirty tiles each announcing "Loading" is a
  // screen reader reading out a list of boxes, which is why the tile
  // placeholders are `decorative` and the strip's aria-busy plus the region's
  // one status are the only things that speak.
  // Files still being opened by an import — drawn as skeleton tiles after the
  // real ones, and part of the gallery's one aria-busy.
  const pendingImports = useGalleryStore((s) => s.pendingImports);
  // The card loads like Tools: past 300 ms with a tile in view still empty (or
  // an import in flight) the chrome goes skeleton in place and inert.
  const gallery = useGalleryLoading({
    itemIds: photos.map((p) => p.id),
    pendingImports: pendingImports.length,
  });
  // The status bar's loading indicator, while any tile is still decoding.
  useActivityWhile(gallery.busy);
  // The CHROME DOES NOT WAIT FOR THE PHOTOS (Chris, 12-01-2026: "make the
  // buttons load early and not wait for the photos"). The count, Compress,
  // Select / Delete All / Export and both chevrons are real and clickable from
  // the first frame: none of them needs a thumbnail to have decoded. Only the
  // tiles shimmer. `data-skeleton-skip` keeps the region's mute rule off each
  // chrome piece, and nothing here is ever `inert`.
  // The strip is both the scroll target (stripRef) and the observer root.
  const { setRoot } = gallery;
  const stripRefCallback = useCallback(
    (el: HTMLDivElement | null) => {
      stripRef.current = el;
      setRoot(el);
    },
    [setRoot],
  );

  if (photos.length === 0) return null;

  return (
    <motion.div
      variants={vertical ? slideFromLeft : slideFromBottom}
      initial="hidden"
      animate="visible"
      exit="exit"
      className={
        vertical
          ? // Master-bar content box: flush below the 48px chrome (top 56).
            MASTER_BAR_CONTENT_BOX
          : "fixed left-0 right-0 bottom-[var(--panel-bottom)] z-[var(--z-panel)] pointer-events-none"
      }
    >
      <motion.div
        animate={
          vertical
            ? undefined
            : {
                marginLeft: !narrow && showTools ? PANEL_OPEN_GUTTER : 12,
                marginRight: !narrow && showHistory ? PANEL_OPEN_GUTTER : 12,
              }
        }
        transition={reduceMotion ? instantTransition : springStandard}
        style={{ position: "relative" }}
        // While it can be closed, a pasted image dragged into it closes it.
        data-paste-yields={closable ? "gallery" : undefined}
        // Compare mode is picked here, so a click in the bar is not the
        // "click elsewhere" that ends it (comparePick's useCompareClickAway).
        data-compare-keep=""
        className={
          vertical
            ? // `gallery-dock` is a SIZE container: the column's own height
              // picks the tall / normal / short band (styles.css).
              "gallery-dock flex min-h-0 flex-1 flex-col overflow-hidden"
            : "group/bar pointer-events-auto bg-bg-secondary/90 backdrop-blur-sm rounded-xl shadow-2xl border border-border"
        }
      >
        {/* Hover the bar and a close appears top-left; the top bar's Gallery
            toggle brings it back. The docked (vertical) form is closed from the
            master bar's tabs instead. */}
        {closable && <PanelCloseButton label="Close Gallery" onClose={onClose} />}
        {/* Compare mode: the image-drop ring (styles.css, the same one a file
            dragged over the app gets) round the gallery. What to do is said
            in the header, where Compress was (GalleryCompareStatus). */}
        {comparing && (vertical ? <ModeRing radius="inherit" /> : <ModeRing inset={4} radius={16} />)}
        <GalleryLoadingRegion
          state={gallery}
          className={vertical ? "gallery-dock-card flex min-h-0 flex-1 flex-col" : "gallery-strip-card @container"}
        >
          <div
            data-gallery-chrome=""
            data-skeleton-skip=""
            className={
              vertical
                ? // Divider + padding so the photos never crowd the count/actions
                  // (the header grows when a selection appears). The space
                  // round the rule is the band's (styles.css).
                  "gallery-dock-chrome flex flex-col gap-2 border-b border-border"
                : // THREE COLUMNS: count · compress · actions. `1fr auto 1fr`
                  // rather than `grid-cols-3` so the middle is centered on the
                  // BAR, not on whatever width the other two happened to leave
                  // — with equal thirds the compress block drifted whenever the
                  // count grew ("Selected: 3 of 12") or an action appeared.
                  // Each side is at LEAST its content wide: a plain `1fr` gave
                  // the actions the same width as the short count, which was
                  // less than three buttons need, so their labels wrapped.
                  // With room to spare the sides still split evenly and the
                  // middle stays centered on the bar.
                  // ICONS BEFORE A SECOND ROW (Adaptive Gallery, 12-19-2026).
                  // Measured in Chromium with 12 photos, inside the card's
                  // padding (what a container query reads): the labelled row
                  // needs 932px, the icon row 661px. So under 58.5rem (936px)
                  // the actions drop their labels (kept for screen readers,
                  // titles as tooltips) and the header stays ONE row: a
                  // second row was 42px more card over the photo, at exactly
                  // the widths with the least canvas. Only under 41.5rem
                  // (664px), where even icons do not fit beside the count and
                  // Compress, do the count and actions share row 1 and
                  // Compress center on row 2. A CONTAINER query, not a
                  // viewport one, because the side panels change the bar's
                  // width without the window changing.
                  "grid grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)] items-center gap-x-3 @max-[41.5rem]:grid-cols-[auto_minmax(0,1fr)] @max-[41.5rem]:gap-y-2"
            }
          >
            {/* Horizontal: count far left. Vertical: it moves to a footer at
                the bottom of the bar (rendered below). */}
            {!vertical && (
              <div className="justify-self-start">
                <GalleryCount
                  selectionActive={selectionActive}
                  selectedCount={selectedCount}
                  total={photos.length}
                  maxPhotos={maxPhotos}
                />
              </div>
            )}
            {vertical && (
              <GalleryActions
                selectedCount={selectedCount}
                totalCount={photos.length}
                vertical
                onAutoCompress={selectionAction(onAutoCompress)}
                onClearSelection={selectionAction(onClearSelection)}
                onDeleteAll={onDeleteAll}
                onDeleteSelected={selectionAction(onDeleteSelected)}
                onExportSelected={selectionAction(onExportSelected)}
                onOpenFullscreen={openViewer}
              />
            )}
            {/* Compact: under the actions, where its compress block was. */}
            {vertical && comparing && <GalleryCompareStatus vertical />}
            {!vertical && (
              <>
                <div className="justify-self-center @max-[41.5rem]:col-span-2 @max-[41.5rem]:row-start-2">
                  {/* Compare mode takes the Compress buttons' place. */}
                  {comparing ? (
                    <GalleryCompareStatus />
                  ) : (
                    <GalleryActions
                      only="compress"
                      selectedCount={selectedCount}
                      totalCount={photos.length}
                      onAutoCompress={selectionAction(onAutoCompress)}
                    />
                  )}
                </div>
                <div className="justify-self-end @max-[41.5rem]:col-start-2 @max-[41.5rem]:row-start-1">
                  <GalleryActions
                    only="actions"
                    selectedCount={selectedCount}
                    totalCount={photos.length}
                    onClearSelection={selectionAction(onClearSelection)}
                    onDeleteAll={onDeleteAll}
                    onDeleteSelected={selectionAction(onDeleteSelected)}
                    onExportSelected={selectionAction(onExportSelected)}
                    onOpenFullscreen={openViewer}
                  />
                </div>
              </>
            )}
          </div>

          <div
            className={
              vertical
                ? // minmax(0,1fr) lets the strip row shrink below its content so
                  //  it scrolls (instead of squashing the tiles) when the header
                  //  grows with selection actions.
                  //  `gallery-dock-body`: in a very short column the whole card
                  //  scrolls instead (styles.css).
                  "gallery-dock-body grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)_auto] gap-2 justify-items-center"
                : "grid grid-cols-[auto_1fr_auto] gap-2 items-center"
            }
          >
            <Button
              size="tiny"
              data-gallery-chrome=""
              data-skeleton-skip=""
              onClick={() =>
                stripRef.current?.scrollBy(
                  vertical
                    ? { top: -220, behavior: scrollBehavior }
                    : { left: -220, behavior: scrollBehavior },
                )
              }
              disabled={!canScrollLeft}
              className="gallery-chevron flex-shrink-0"
              aria-label={vertical ? "Scroll up" : "Scroll left"}
            >
              {vertical ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </Button>

            <div
              ref={stripRefCallback}
              aria-busy={gallery.busy}
              data-skeleton-skip
              data-gallery-strip=""
              className={
                vertical
                  ? // Two thumbs per row, with breathing room between tiles + above.
                    //
                    // `items-start` is load-bearing, not cosmetic. This grid
                    // lives in a `flex-1` column, so without it the rows
                    // STRETCH to fill the panel: with four photos in a 640px
                    // panel each 108px thumbnail sat in a 300px tile. The
                    // image is unaffected (aspect-ratio 1 + object-fit cover),
                    // but the checkerboard behind it is `absolute inset-0` and
                    // filled the whole stretched tile — 188px of bare
                    // checkerboard under every thumbnail, reading as a failed
                    // image load.
                    //
                    // v7.72 made that visible: the checkerboard used to be
                    // gated on the source file's mime, so only PNG/WebP/SVG
                    // could show it. Removing the gate was right; this is the
                    // layout bug it uncovered, and it predates v7.72.
                    //
                    // `content-start` is the SECOND half, and the reason the
                    // two are here together is worth keeping.
                    //
                    // It was tried first, on its own, and measured as doing
                    // nothing — so an earlier version of this comment said it
                    // "does NOT fix it". That was true of the state it was
                    // measured in and wrong as a conclusion. While the items
                    // still stretched, they filled their tracks themselves and
                    // there was no free space for align-content to distribute,
                    // so it had nothing to do.
                    //
                    // Once `items-start` shrank the items, the leftover height
                    // moved somewhere else: `align-content` defaults to
                    // `stretch`, so the ROW TRACKS absorbed it instead. QC
                    // measured 99px tiles sitting in 215.7px tracks — ~117px of
                    // dead space per row, the checkerboard slab replaced by an
                    // empty one. Most obvious at tablet width.
                    //
                    // Two axes, two properties: items-start stops the ITEM
                    // stretching, content-start stops the TRACK stretching.
                    // ⚠️ GAPS, not padding. Reported as "images stacked together
                    // too closely" in compact. Measured before changing: 99px
                    // tiles with only 12px between columns and 16px between
                    // rows, and the tile's own hover ring is painted INSIDE its
                    // border, so nothing else was holding them apart. The
                    // selected/active ring needs somewhere to land, and two
                    // photos 12px apart read as one strip rather than two
                    // pictures. Now 20px both ways, with the side padding
                    // raised to match so the left column is not tighter to the
                    // panel edge than it is to its neighbour.
                    //
                    // `auto-rows-max` is the THIRD, and closes the overlap
                    // (Night 10-07). This grid's height is fixed by its
                    // minmax(0,1fr) row, and each tile is overflow-hidden, so
                    // its automatic minimum is 0: with 12 photos the plain
                    // `auto` rows were squeezed to fit the column (61px rows
                    // under 91px tiles, each row covering the one above)
                    // instead of overflowing into the scroll. max-content
                    // rows are sized by the tile and the grid scrolls.
                    //
                    // The gaps and padding are the band's, and a column too
                    // narrow for two usable tiles falls back to one:
                    // `.gallery-dock-grid` in styles.css (Adaptive Gallery).
                    "gallery-dock-grid grid w-full auto-rows-max content-start items-start overflow-y-auto"
                  : // Tile size and padding: `.gallery-strip-row` and the
                    // `--gallery-thumb` token in styles.css.
                    "gallery-strip-row flex gap-2 overflow-x-auto"
              }
              style={{ scrollbarWidth: "none" }}
            >
              {photos.map((entry, i) => (
                <Thumb
                  key={entry.id}
                  entry={entry}
                  onPendingChange={gallery.reportPending}
                  loading={switching && !switchError && entry.id === activeId}
                  index={i}
                  isActive={entry.id === activeId}
                  onSelect={() => onSelect(entry)}
                  onRemove={() => onRemove(entry.id)}
                  progress={compressionProgress?.[entry.id]}
                  savings={compressionSavings?.[entry.id]}
                  isModified={modifiedPhotos?.has(entry.id)}
                  selected={comparing ? comparePicks.includes(entry.id) : selectedIds.has(entry.id)}
                  selectionActive={selectionActive || comparing}
                  comparePick={
                    comparing
                      ? { full: comparePicks.length >= COMPARE_PICKS && !comparePicks.includes(entry.id) }
                      : undefined
                  }
                  onToggleSelect={(shiftKey) => {
                    if (comparing) {
                      toggleComparePick(entry.id, openById);
                      return;
                    }
                    if (
                      shiftKey &&
                      onSelectRange &&
                      rangeAnchorRef.current !== null &&
                      rangeAnchorRef.current !== i
                    ) {
                      const a = Math.min(rangeAnchorRef.current, i);
                      const b = Math.max(rangeAnchorRef.current, i);
                      onSelectRange(photos.slice(a, b + 1).map((p) => p.id));
                    } else {
                      onToggleSelect(entry.id);
                    }
                    rangeAnchorRef.current = i;
                  }}
                  vertical={vertical}
                />
              ))}
              {pendingImports.map((p) => (
                <PendingImportTile key={p.id} name={p.name} vertical={vertical} />
              ))}
            </div>

            <Button
              size="tiny"
              data-gallery-chrome=""
              data-skeleton-skip=""
              onClick={() =>
                stripRef.current?.scrollBy(
                  vertical
                    ? { top: 220, behavior: scrollBehavior }
                    : { left: 220, behavior: scrollBehavior },
                )
              }
              disabled={!canScrollRight}
              className="gallery-chevron flex-shrink-0"
              aria-label={vertical ? "Scroll down" : "Scroll right"}
            >
              {vertical ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </Button>
          </div>

          {/* Vertical (master bar): the count readout is pinned to the bottom. */}
          {vertical && (
            <div data-gallery-chrome="" data-skeleton-skip="" className="gallery-dock-footer flex justify-center border-t border-border">
              <GalleryCount
                selectionActive={selectionActive}
                selectedCount={selectedCount}
                total={photos.length}
                maxPhotos={maxPhotos}
              />
            </div>
          )}
        </GalleryLoadingRegion>
      </motion.div>
      <GalleryViewer
        open={viewerOpen}
        onOpenChange={setViewerOpen}
        photos={photos}
        startId={activeId}
        onOpenInEditor={onSelect}
      />
    </motion.div>
  );
}
