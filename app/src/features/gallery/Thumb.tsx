import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Shrink, Trash2, ImageOff, GitCompareArrows, Copy, ClipboardPaste } from "lucide-react";
import { springPop, thumbEnter, hoverPop, fadeIn } from "@/lib/animations";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "@/components/ui/context-menu";
import { useScreenshotCompareStore } from "@/stores/useScreenshotCompareStore";
import { copyLook, useLookStore } from "@/stores/useLookStore";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusMark } from "@/components/ui/status-mark";
import { formatBytes } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { sizeDeltaPercent } from "@/lib/sizeDelta";
import { useThumbImage } from "./useThumbImage";
import { useGalleryTile } from "./useGalleryLoading";
import { BatchCropThumbShade } from "./BatchCropThumbShade";
import { useToolStore } from "@/stores/useToolStore";
import type { PhotoEntry } from "./GalleryBar";

export interface ThumbProps {
  entry: PhotoEntry;
  index: number;
  isActive: boolean;
  onSelect: () => void;
  onRemove: () => void;
  progress?: number;
  savings?: { savingsPercent: number };
  isModified?: boolean;
  /** Whether this thumb is checked in the multi-select. */
  selected: boolean;
  /** True once at least one photo is selected — keeps checkboxes always visible. */
  selectionActive: boolean;
  /** Toggle this thumb's checkbox. */
  onToggleSelect: (shiftKey: boolean) => void;
  /** Compare mode (features/canvas/comparePick): the checkbox picks this photo
   *  for the comparison instead of selecting it, and `selected` is the pick.
   *  `full`: two others are picked, so this one cannot be until one is not. */
  comparePick?: { full: boolean };
  /** Vertical gallery: fill the grid column (square) instead of the fixed 96px. */
  vertical?: boolean;
  /** Report whether this tile still has no pixels, for the gallery's one `aria-busy`. */
  onPendingChange: (id: string, pending: boolean) => void;
  /**
   * This is the photo you asked for, and its pixels are not in the engine yet.
   * Distinct from `isActive`, which goes true the instant you click: the ring
   * says "this is the one", the mark says "it is still coming".
   */
  loading?: boolean;
}

export function Thumb({ entry, index, isActive, onSelect, onRemove, progress, savings, isModified, selected, selectionActive, onToggleSelect, comparePick, vertical, onPendingChange, loading = false }: ThumbProps) {
  const t = useT();
  const imgRef = useRef<HTMLImageElement>(null);
  const hasLook = useLookStore((st) => st.copied !== null);
  // A thumbnail is either a placeholder or the photo — never a gray photo.
  // The object URL, the decode and the grace period all live in the hook.
  const thumb = useThumbImage(entry.thumbBlob);
  // What the tile DRAWS also depends on the card: while the gallery is loading
  // an empty tile is a skeleton at once (GalleryLoadingRegion).
  const view = useGalleryTile(thumb);
  // Batch: the checkbox means "exception — treat this one differently". Same
  // checkbox, same selection; only its name and badge change.
  const batchMode = useToolStore((s) => s.activeTool === "emoji") && !comparePick;
  const checkTitle = comparePick
    ? selected
      ? t("gallery.thumb.unpick")
      : comparePick.full
        ? t("gallery.thumb.pick.full")
        : t("gallery.thumb.pick")
    : batchMode
    ? selected
      ? t("gallery.thumb.exception.back")
      : t("gallery.thumb.exception.tooltip")
    : selected
      ? t("gallery.thumb.deselect")
      : t("gallery.thumb.select");

  // One `aria-busy` belongs to the gallery, not to thirty tiles, so each tile
  // reports whether it has pixels yet and the container sums them. Cleared on
  // unmount: a tile removed mid-decode must not leave the gallery busy for ever.
  useEffect(() => {
    onPendingChange(entry.id, thumb.pending);
  }, [onPendingChange, entry.id, thumb.pending]);
  useEffect(() => () => onPendingChange(entry.id, false), [onPendingChange, entry.id]);

  const isCompressing = progress !== undefined && progress >= 0 && progress < 100;
  const isDone = progress === 100;
  const isError = progress === -1;
  // `savingsPercent` is SIGNED: positive = smaller than the upload, negative =
  // bigger. Both are worth showing — the badge used to require > 0, so a photo
  // that GREW (an upscale, or a quality raised past the original) showed no
  // badge at all and looked untouched. Growth is unbounded and routinely passes
  // 100%: a file 2.5x the upload reads "+150%".
  //
  // Read from the entry's own sizes first. The separate `savings` map used to
  // be the only source, and it drifted: Auto Compress measured against the
  // CURRENT file rather than the upload (so a second run reset the badge), and
  // Apply Compression flashed an area×quality guess. The map is kept only as a
  // fallback for an entry with no recorded upload size.
  const sizeDelta = sizeDeltaPercent(entry) ?? savings?.savingsPercent ?? 0;
  const hasSavings = sizeDelta !== 0;
  const grew = sizeDelta < 0;

  const dims =
    entry.origWidth && entry.origHeight
      ? `${entry.origWidth}×${entry.origHeight}`
      : null;
  const meta = [formatBytes(entry.byteSize), dims].filter(Boolean).join(" · ");

  return (
    // Right-click: "Compare with this" (Night 10-23) — the open photo against
    // this one, so not on the open photo itself. The open photo offers "Copy
    // look" instead, and every other photo "Paste look to selected…" (Night
    // 11-02, lib/look.ts).
    <ContextMenu>
    <Tooltip>
      <TooltipTrigger asChild>
        <ContextMenuTrigger asChild>
        <motion.div
          data-id={entry.id}
          whileHover="hover"
          role="button"
          tabIndex={0}
          aria-label={t("gallery.thumb.open", { name: entry.name })}
          aria-pressed={isActive}
          className={`photo-thumb group/tile ${isActive ? "active" : ""} ${selected ? "selected" : ""} ${vertical ? "photo-thumb-grid" : ""} relative`}
          onClick={onSelect}
          onKeyDown={(e) => {
            // Nested action buttons keep their native Enter/Space activation.
            if (e.target !== e.currentTarget) return;
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelect();
            }
          }}
          {...(vertical ? {} : thumbEnter(index))}
          style={vertical ? { width: "100%", height: "auto" } : undefined}
        >
      {/* Unconditional. It used to be gated on the SOURCE file's mime being
          png/webp/svg, which tested the wrong thing twice over: the thumbnail
          is re-encoded to WebP for every photo (makeThumbnailFromPixels), so
          the source format says nothing about the pixels being drawn, and a
          JPEG that gained transparency from the artboard or the eraser still
          got no checker while a fully opaque PNG always did.

          No gate is needed to hide it, either — this div is BEHIND the image
          in paint order, so a thumb that fills its tile occludes it. In the
          strip that leaves the letterbox bars on non-square photos, which is
          the intended look; in the vertical grid (object-fit: cover) the image
          fills the tile and nothing shows but real alpha.

          THAT SECOND HALF WAS ASSERTED IN v7.72 AND WAS FALSE AT THE TIME.
          The grid's tiles were stretching to fill a flex-1 panel, so the image
          was 108px inside a 300px tile and this div — `absolute inset-0` —
          filled the rest: 188px of bare checkerboard under every thumbnail,
          every format. The layout bug predates v7.72; deleting the mime gate
          is what made it visible. Fixed by `items-start` on the grid container
          below, where the reasoning lives. The claim is true now; it was not
          when it was written. */}
      {/* Only once there is a picture. Rendered unconditionally it shows
          THROUGH the placeholder, which is a checkerboard where a photo is
          supposed to be arriving — the exact "failed image load" reading the
          comment above spent twenty lines fixing. */}
      {view.src && <div className="absolute inset-0 checkerboard rounded-lg" />}

      {/* ⚠️ EVERY BRANCH HERE IS IN FLOW AT THE SAME SIZE, and that is
          load-bearing rather than tidy. The vertical grid is `items-start
          content-start` (see the container below), so a tile's row height
          comes from its in-flow child. An absolutely-positioned placeholder
          leaves the tile with no in-flow content, the row collapses, and every
          tile under it jumps when the photo lands. `w-full aspect-square` is
          also exactly right in the strip, whose tile is a fixed 96×96.

          The image pops inside the clipped card — hoverPop from
          lib/animations.ts, the same definition the tool tiles use. There is no
          develop any more: a thumbnail is a placeholder or the photo. */}
      {view.src ? (
        <motion.img
          ref={imgRef}
          variants={hoverPop}
          src={view.src}
          alt={entry.name}
          draggable={false}
          decoding="async"
        />
      ) : view.failed ? (
        <div
          className="flex w-full aspect-square flex-col items-center justify-center gap-1 rounded-md bg-bg-elevated px-1 text-center"
          role="img"
          aria-label={t("gallery.photo.notShown", { name: entry.name })}
        >
          <ImageOff className="h-5 w-5 text-text-muted" aria-hidden="true" />
          <span className="line-clamp-2 break-all text-2xs text-text-muted">{entry.name}</span>
        </div>
      ) : (
        /* Inside the grace period `loading={false}` renders the child instead —
           an invisible box of the same size, so a fast decode shows nothing at
           all and the tile never changes size on the way. */
        <Skeleton variant="tile" decorative loading={view.showSkeleton} className="w-full">
          <div className="w-full aspect-square" aria-hidden="true" />
        </Skeleton>
      )}
      <BatchCropThumbShade entry={entry} isActive={isActive} cover={Boolean(vertical)} />

      {/* Selected vs still-loading. The ring alone cannot tell them apart, and
          on a slow switch the gallery otherwise lights a photo the canvas is
          not showing yet — which is the thing that reads as a bug.

          top-right is the one free corner: top-left carries the size badge and
          both bottom corners are Remove and Select. The pill is there so the ↻
          survives a light photo underneath it. `StatusMark` spins only under
          motion-safe, so Reduce Motion gets a still mark rather than nothing. */}
      {batchMode && selected && !loading && (
        <span className="pointer-events-none absolute top-1 right-1 z-20 rounded-md bg-black/70 px-1.5 py-0.5 text-2xs font-semibold text-on-photo">
          {t("gallery.thumb.exception")}
        </span>
      )}

      {loading && (
        <span className="absolute top-1 right-1 z-20 flex items-center rounded-md bg-black/70 p-0.5 pointer-events-none">
          <StatusMark kind="working" label={t("gallery.photo.loading", { name: entry.name })} className="text-on-photo" />
        </span>
      )}

      <AnimatePresence>
        {isCompressing && (
          <motion.div
            key="compressing"
            variants={fadeIn}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-lg overflow-hidden"
          >
            <div
              className="absolute inset-0 bg-black/60 transition-all duration-300 ease-out"
              style={{ clipPath: `inset(0 0 ${100 - (progress ?? 0)}% 0)` }}
            />
            <div
              className="absolute inset-0 bg-emerald-500/20 transition-all duration-300 ease-out"
              style={{ clipPath: `inset(0 0 ${100 - (progress ?? 0)}% 0)` }}
            />
            <span className="relative z-20 text-on-photo text-lg font-bold font-mono drop-shadow-lg tabular-nums">
              {progress}%
            </span>
          </motion.div>
        )}

        {isDone && (
          <motion.div
            key="done"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={springPop}
            className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-emerald-500/30"
          >
            <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg">
              <Check className="h-3.5 w-3.5 text-on-photo" />
            </div>
          </motion.div>
        )}

        {isError && (
          <motion.div
            key="error"
            variants={fadeIn}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-red-500/30"
          >
            <span className="text-on-photo text-xs font-bold">!</span>
          </motion.div>
        )}
      </AnimatePresence>

      {hasSavings && (
        <div
          className={`absolute top-1 left-1 z-20 flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-on-photo text-2xs font-bold font-mono shadow-lg pointer-events-none ${
            grew ? "bg-amber-500/90" : "bg-emerald-500/90"
          }`}
          title={
            grew
              ? t("gallery.thumb.larger", { percent: Math.abs(sizeDelta) })
              : t("gallery.thumb.smaller", { percent: sizeDelta })
          }
        >
          <Shrink className="h-2.5 w-2.5" />
          {grew ? "+" : "-"}
          {Math.abs(sizeDelta)}%
        </div>
      )}

      {isModified && (
        <div className="photo-thumb-modified" />
      )}

      {/* Remove — bottom-left, same rounded-square shape as the checkbox, red.
          Shown on hover only — hover of THIS tile: the group is named
          (`group/tile`) because a bare group-hover matches any `.group`
          ancestor, and the bar's wrapper was one, so hovering the bar's
          padding lit all 24 buttons of 12 tiles (Night 10-07). */}
      <button
        onClick={(e) => { e.stopPropagation(); onRemove(); }}
        aria-label={t("gallery.thumb.remove.name")}
        title={t("gallery.thumb.remove")}
        // focus-visible:opacity-100 — this button is opacity-0 until hover, so a
        // keyboard user tabbing through the gallery landed on it completely
        // INVISIBLE: opacity 0, and opacity hides an element's outline too, so
        // the global button:focus-visible ring could not show (WCAG 2.4.7,
        // measured in QC 09-27-2026). The Select toggle beside it gets the same.
        className="absolute bottom-1 left-1 z-30 flex h-5 w-5 items-center justify-center rounded-md bg-red-600/90 text-on-photo opacity-0 group-hover/tile:opacity-100 focus-visible:opacity-100 transition-all"
      >
        <Trash2 className="h-3 w-3" />
      </button>

      {/* Multi-select checkbox — bottom-right; shows on hover, and stays
          visible for every thumb once a selection has started. */}
      <button
        onClick={(e) => { e.stopPropagation(); onToggleSelect(e.shiftKey); }}
        // A toggle: a stable name, with aria-pressed saying which way it is.
        // The only name used to be this flipping title.
        aria-label={comparePick ? t("gallery.compare") : batchMode ? t("gallery.thumb.exception") : t("gallery.thumb.select.name")}
        aria-pressed={selected}
        // Compare mode with two picked: the rest can't be picked until one is
        // unticked. aria-disabled (not disabled) keeps it focusable, and its
        // title says why.
        aria-disabled={comparePick?.full ? true : undefined}
        title={checkTitle}
        /* ⚠️ `bg-accent` IS NOT THE BROWN, and that was the bug. Tailwind's
           `accent` maps to `--accent-ui` — a pale cream SURFACE (#ece6db light,
           #2b2b2b dark) — while the brand brown is `--accent` / `--primary`,
           which has no `accent` utility. A white check on #ece6db measures
           1.24:1: invisible in light mode. It survived because the same class
           gives 14.16:1 in dark, so the bug only existed for half the users.

           A BROWN CHIP WITH A DARK TICK was the obvious fix and measures
           worse where it matters. The tick is fine (4.54:1 light), but the
           CHIP is only 2.81:1 against a white card — so on the checkerboard
           behind a transparent thumbnail the chip itself disappears, which is
           the complaint this started from. A control you cannot find is not
           improved by the tick inside it being legible.

           So: `theme-primary-foreground` (#3a3128) as the CHIP with a white
           tick. 12.73:1 for the tick AND 12.73:1 for the chip against the card,
           and — because that token is the same value in both themes — the
           control looks identical in light and dark instead of flipping. The
           border stays `theme-primary` so the chip still echoes the brown ring
           that marks a selected thumbnail.

           ⚠️ Using a *-foreground token as a background is deliberate, not a
           slip. This chip sits on an arbitrary PHOTO, so it needs a color that
           does not follow the panel — and that token is the only theme-stable
           dark the palette has.

           The unselected state stays a scrim-plus-border rather than a theme
           color: it sits on an arbitrary photo, so it needs to work against
           unknown pixels rather than against the panel. The border is stronger
           now, and the tick is faintly present instead of fully transparent so
           the control reads as a checkbox before you hover it. */
        className={`absolute bottom-1 right-1 z-30 flex h-5 w-5 items-center justify-center rounded-md border transition-all ${
          selected
            ? "bg-theme-primary-foreground border-theme-primary text-on-photo opacity-100"
            : "bg-black/55 border-on-photo/80 text-on-photo/45"
        } ${
          // Compare mode with two picked: the rest are dimmed, not hidden.
          comparePick?.full && !selected
            ? "opacity-40"
            : selectionActive || batchMode
              ? "opacity-100"
              : "opacity-0 group-hover/tile:opacity-100 focus-visible:opacity-100"
        }`}
      >
        <Check className="h-3 w-3" />
      </button>
        </motion.div>
        </ContextMenuTrigger>
      </TooltipTrigger>
      <TooltipContent side="top" className="text-xs leading-snug">
        <p className="font-semibold">{entry.name}</p>
        {meta && <p className="text-text-muted">{meta}</p>}
      </TooltipContent>
    </Tooltip>
    <ContextMenuContent>
      {isActive ? (
        <ContextMenuItem onSelect={copyLook}>
          <Copy aria-hidden className="size-4" /> {t("gallery.look.copy")}
        </ContextMenuItem>
      ) : (
        <>
          <ContextMenuItem onSelect={() => useScreenshotCompareStore.getState().start(entry.id)}>
            <GitCompareArrows aria-hidden className="size-4" /> {t("gallery.thumb.compareWith")}
          </ContextMenuItem>
          <ContextMenuItem disabled={!hasLook} onSelect={() => useLookStore.getState().openPaste()}>
            <ClipboardPaste aria-hidden className="size-4" /> {t("gallery.look.paste")}
          </ContextMenuItem>
        </>
      )}
    </ContextMenuContent>
    </ContextMenu>
  );
}
