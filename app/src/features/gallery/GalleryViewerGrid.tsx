// The full-screen gallery's GRID view (GalleryViewer.tsx has the whole
// picture). Every tile is TWO sibling controls with their own names and Tab
// stops: the photo (opens it in the viewer) and its check (ticks it, and
// leaves the grid exactly where it was). Only thumbnails are read here, at
// every preview size.
//
// The tile's marks follow the dock's ring vocabulary (styles.css, "THUMB RING
// VOCABULARY"): CURRENT is the inner ring, SELECTED the outer ring plus the
// tick, FOCUS the dashed outline. In `var(--accent)`, the brand color, not
// Tailwind's `accent` (that one is `--accent-ui`, a pale surface).
import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import { Download, Grid2x2, Grid3x3, Grip, LayoutGrid, SquareX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DecodedImage } from "@/components/ui/decoded-image";
import { DialogTitle } from "@/components/ui/dialog";
import { ToggleButtonGroup } from "@/components/ui/toggle-button-group";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { PhotoEntry } from "./GalleryBar";
import type { ViewerSelection } from "./GalleryViewer";
import { SelectByMenu } from "./SelectByMenu";
import { CloseButton, Rule, TickChip } from "./viewerParts";

export type Density = "small" | "medium" | "large";

/** Column floor per size; `auto-fill` (not `auto-fit`) keeps a tile the same
 *  size when the list gets short, as in Selected (3). Medium is the grid the
 *  viewer always had. Large is landscape, about 3:2. */
const GRID: Record<Density, string> = {
  small: "grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2",
  medium: "grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-x-3 gap-y-4",
  large: "grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] gap-3",
};

/** Selected: a background-colored spacer, then the accent, outside the tile
 *  (the dock's `.photo-thumb.selected`). Current: inset, on top of the photo. */
const OUTER_RING: CSSProperties = { boxShadow: "0 0 0 2px var(--bg-primary), 0 0 0 4px var(--accent)" };
const INNER_RING: CSSProperties = { boxShadow: "inset 0 0 0 3px var(--accent)" };

interface Props {
  photos: PhotoEntry[];
  /** What the grid shows: all photos, or the selected ones. */
  visible: PhotoEntry[];
  /** The current photo (inner ring), if it is in `visible`. */
  markId: string | null;
  /** The photo open on the canvas: marked "Open". */
  canvasId: string | null;
  showing: "all" | "selected";
  onShow: (next: "all" | "selected") => void;
  density: Density;
  onDensity: (next: Density) => void;
  /** Null: no selection controls (none wired, or Batch / Compare). */
  selection: ViewerSelection | null;
  /** Clear the ticks; gets the ID of the tile that had focus. */
  onClear?: (focusId: string | null) => void;
  onExport?: () => void;
  focusReq: { id: string; target: "open" | "check"; n: number } | null;
  onOpen: (index: number) => void;
}

export function GridView({
  photos,
  visible,
  markId,
  canvasId,
  showing,
  onShow,
  density,
  onDensity,
  selection,
  onClear,
  onExport,
  focusReq,
  onOpen,
}: Props) {
  const t = useT();
  const gridRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const tile = (id: string) => gridRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`) ?? null;

  // On arrival, the current photo is in view and has keyboard focus: on open
  // that is the canvas photo, coming back from the photo view it is the one
  // you were looking at, so Enter reopens it and Tab carries on from there.
  // (On the very first open the dialog then takes focus itself, as every
  // dialog does; the scroll still lands.) Only on arrival: the grid does not
  // chase the current photo while you browse it.
  const arrival = useRef(markId);
  useEffect(() => {
    const t = arrival.current ? tile(arrival.current) : gridRef.current?.querySelector<HTMLElement>("[data-id]");
    t?.scrollIntoView?.({ block: "nearest" });
    t?.querySelector<HTMLElement>('[data-control="open"]')?.focus({ preventScroll: true });
  }, []);

  // Something moved the tile under the keyboard (an untick in Selected, Clear
  // selection, the last check going): put focus where GalleryViewer says.
  useEffect(() => {
    if (!focusReq) return;
    const t = tile(focusReq.id);
    const control =
      t?.querySelector<HTMLElement>(`[data-control="${focusReq.target}"]`) ??
      t?.querySelector<HTMLElement>('[data-control="open"]');
    control?.focus({ preventScroll: true });
    t?.scrollIntoView?.({ block: "nearest" });
  }, [focusReq]);

  // A new preview size keeps your place. The anchor is the tile the keyboard
  // was last on, if it is still in view (clicking the size control has just
  // taken focus off it), else the first tile in view; it stays where it was
  // on screen.
  const lastFocus = useRef<string | null>(null);
  const keep = useRef<{ id: string; top: number } | null>(null);
  const changeDensity = (next: Density) => {
    if (next === density) return;
    const scroller = scrollRef.current;
    if (scroller) {
      const view = scroller.getBoundingClientRect();
      const inView = (el: HTMLElement | null) => {
        const r = el?.getBoundingClientRect();
        return !!r && r.bottom > view.top && r.top < view.bottom;
      };
      const focused = lastFocus.current ? tile(lastFocus.current) : null;
      const first =
        (inView(focused) ? focused : null) ??
        [...(gridRef.current?.querySelectorAll<HTMLElement>("[data-id]") ?? [])].find(
          (el) => el.getBoundingClientRect().bottom > view.top,
        );
      if (first?.dataset.id) keep.current = { id: first.dataset.id, top: first.getBoundingClientRect().top - view.top };
    }
    onDensity(next);
  };
  useLayoutEffect(() => {
    const k = keep.current;
    keep.current = null;
    const scroller = scrollRef.current;
    const t = k ? tile(k.id) : null;
    if (!k || !scroller || !t) return;
    scroller.scrollTop += t.getBoundingClientRect().top - scroller.getBoundingClientRect().top - k.top;
  }, [density]);

  const count = selection?.count ?? 0;
  const many = photos.length > 1;

  return (
    <>
      {/* ── Header: what this is, which set, how big, what to do with it ── */}
      <div className="@container shrink-0 border-b border-border">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 @[48rem]:px-6">
          <div className="flex min-w-0 items-baseline gap-2">
            <LayoutGrid className="h-4 w-4 shrink-0 self-center text-theme-primary-strong" aria-hidden="true" />
            <DialogTitle className="text-lg font-semibold text-text-primary">{t("gallery.grid.title")}</DialogTitle>
            <span className="whitespace-nowrap text-xs text-text-muted" data-testid="gallery-viewer-position">
              {t("gallery.grid.count", { count: photos.length })}
            </span>
          </div>
          {selection && count > 0 && (
            <ToggleButtonGroup
              mode="select"
              aria-label={t("gallery.grid.show")}
              noIcons
              items={[
                { key: "all", icon: LayoutGrid, label: t("gallery.grid.show.all"), active: showing === "all", onToggle: () => onShow("all") },
                {
                  key: "selected",
                  icon: LayoutGrid,
                  label: t("gallery.grid.show.selected", { count }),
                  active: showing === "selected",
                  onToggle: () => onShow("selected"),
                },
              ]}
            />
          )}
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {selection && many && <SelectByMenu placement="down" lookActions={false} />}
            {many && (
              <ToggleButtonGroup
                mode="select"
                aria-label={t("gallery.grid.size")}
                compact
                items={[
                  { key: "small", icon: Grip, label: t("gallery.grid.size.small"), active: density === "small", onToggle: () => changeDensity("small") },
                  { key: "medium", icon: Grid3x3, label: t("gallery.grid.size.medium"), active: density === "medium", onToggle: () => changeDensity("medium") },
                  { key: "large", icon: Grid2x2, label: t("gallery.grid.size.large"), active: density === "large", onToggle: () => changeDensity("large") },
                ]}
              />
            )}
            {selection && count > 0 && (
              <>
                <Rule />
                {onClear && (
                  <Button
                    variant="ghost"
                    onClick={() => onClear(lastFocus.current)}
                    title={t("gallery.grid.clear.tooltip")}
                  >
                    <SquareX className="h-3.5 w-3.5 @[52rem]:hidden" aria-hidden="true" />
                    <span className="sr-only @[52rem]:not-sr-only @[52rem]:whitespace-nowrap">{t("gallery.grid.clear")}</span>
                  </Button>
                )}
                {onExport && (
                  <Button
                    onClick={onExport}
                    title={t("gallery.grid.export.tooltip", { count })}
                    className="whitespace-nowrap border-theme-primary bg-theme-primary text-theme-primary-foreground hover:border-theme-primary"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("gallery.action.exportSelected", { count })}
                  </Button>
                )}
              </>
            )}
            <Rule />
            <CloseButton />
          </div>
        </div>
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4 @container @[48rem]:px-6">
        <div
          ref={gridRef}
          role="group"
          aria-label={showing === "selected" ? t("gallery.grid.selected") : t("gallery.grid.all")}
          data-density={density}
          className={cn("grid", GRID[density])}
          onFocus={(e) => {
            const id = (e.target as HTMLElement).closest<HTMLElement>("[data-id]")?.dataset.id;
            if (id) lastFocus.current = id;
          }}
        >
          {visible.map((p, i) => (
            <Tile
              key={p.id}
              photo={p}
              index={i}
              total={visible.length}
              density={density}
              current={p.id === markId}
              onCanvas={p.id === canvasId}
              selection={selection}
              onOpen={() => onOpen(i)}
            />
          ))}
        </div>
      </div>
    </>
  );
}

function Tile({
  photo,
  index,
  total,
  density,
  current,
  onCanvas,
  selection,
  onOpen,
}: {
  photo: PhotoEntry;
  index: number;
  total: number;
  density: Density;
  current: boolean;
  onCanvas: boolean;
  selection: ViewerSelection | null;
  onOpen: () => void;
}) {
  const t = useT();
  const selected = !!selection?.ids.has(photo.id);
  const openId = `gv-open-${photo.id}`;
  const large = density === "large";
  const nameBelow = density === "medium";
  const openBadge = onCanvas && !nameBelow && (
    <span
      id={openId}
      className="pointer-events-none absolute right-2 top-2 rounded-sm bg-black/60 px-1.5 py-0.5 text-2xs font-semibold text-on-photo"
    >
      {t("gallery.grid.open")}
    </span>
  );
  return (
    <div data-id={photo.id} data-index={index} className="group/tile relative min-w-0">
      <div
        className="relative rounded-lg"
        data-selected={selected || undefined}
        style={selected ? OUTER_RING : undefined}
      >
        <Button
          variant="ghost"
          data-control="open"
          onClick={onOpen}
          aria-label={t("gallery.viewer.photo", { name: photo.name, place: index + 1, total })}
          aria-describedby={onCanvas ? openId : undefined}
          aria-current={current ? "true" : undefined}
          title={photo.name}
          className={cn(
            "relative block h-auto w-full overflow-hidden rounded-lg border-0 bg-bg-tertiary p-0 hover:brightness-110",
            large ? "aspect-[3/2]" : "aspect-square",
          )}
        >
          <DecodedImage source={photo.thumbBlob} alt="" loading="lazy" />
          {large && (
            // A scrim under the name, so it reads on a bright sky as well.
            <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3 pb-3 pt-8 text-left">
              <span className="block truncate text-sm font-semibold text-on-photo [text-shadow:0_1px_2px_rgb(0_0_0/0.6)]">
                {photo.name}
              </span>
            </span>
          )}
          {current && (
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-lg" style={INNER_RING} />
          )}
        </Button>
        {openBadge}
        {selection && (
          <Button
            variant="ghost"
            role="checkbox"
            aria-checked={selected}
            aria-label={t("gallery.grid.select", { name: photo.name })}
            data-control="check"
            title={selected ? t("gallery.grid.untick.tooltip") : t("gallery.grid.tick.tooltip")}
            onClick={(e) => selection.toggle(photo.id, e.shiftKey, "grid")}
            className={cn(
              // A 32px target around a 24px chip, in the corner.
              "absolute left-1 top-1 h-8 w-8 rounded-md border-0 bg-transparent p-0 transition-opacity hover:bg-transparent motion-reduce:transition-none",
              // Shown on hover or focus; always while any is ticked; always
              // where there is no hover (touch), so it can be reached at all.
              selected || selection.count > 0
                ? "opacity-100"
                : "opacity-0 focus-visible:opacity-100 group-hover/tile:opacity-100 [@media(hover:none)]:opacity-100",
            )}
          >
            <TickChip on={selected} />
          </Button>
        )}
      </div>
      {nameBelow && (
        <div className="mt-1.5 flex min-w-0 items-baseline gap-2 px-0.5">
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-text-primary" title={photo.name}>
            {photo.name}
          </span>
          {onCanvas && (
            <span id={openId} className="shrink-0 text-xs font-semibold text-theme-primary-strong">
              {t("gallery.grid.open")}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
