// The full-screen gallery's PHOTO view (GalleryViewer.tsx has the whole
// picture): one stored photo, Fit or zoomed, the arrows in gutters of their
// own beside it, and the filmstrip under it.
//
// ZOOM (viewerZoom.ts has the rules). Only once the stored file has decoded:
// until then the thumbnail stands in and nothing zooms, because the zoom
// measures against the decoded image's own pixels. Zoom and pan only resize
// and move the one `<img>`: no second decode, ever.
//
// GESTURES on the stage, by pointer events so mouse, pen and touch share one
// path:
//   · zoomed in: drag pans (the stage takes pointer capture);
//   · at Fit: a horizontal touch or pen swipe flips;
//   · a pan, a second finger, or a cancelled gesture never flips;
//   · double-click toggles Fit and 100% around the pointer.
// The stage takes focus when clicked, and Tab reaches it while the photo can
// pan; then Shift+arrows pan, and plain ← → still flip.
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MutableRefObject,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Minus,
  PanelBottom,
  Plus,
  Scan,
  Square,
  SquareCheck,
  SquarePen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DecodedImage } from "@/components/ui/decoded-image";
import { DialogTitle } from "@/components/ui/dialog";
import { useViewerOriginal, viewerBox } from "@/features/mobile/useViewerOriginal";
import { formatBytes } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { BUTTON_PILL } from "@/lib/styles";
import { cn } from "@/lib/utils";
import type { PhotoEntry } from "./GalleryBar";
import type { ViewerSelection } from "./GalleryViewer";
import { CloseButton, Rule, TickChip } from "./viewerParts";
import { fitScale, useViewerZoom, type Size } from "./viewerZoom";

/** A horizontal drag longer than this on the stage is a swipe. */
const SWIPE_PX = 48;
/** Shift+arrow pans this far. */
const PAN_STEP_PX = 80;

/** Keys the stage handles, called from the dialog's key handler. */
export interface StageKeys {
  /** Shift+arrow: pan, if the stage has focus and the photo can pan. True
   *  when it did. */
  pan: (key: string) => boolean;
}

/** Labels that give way to icons in a narrow header; still the name. */
const LABEL = "sr-only @[56rem]:not-sr-only @[56rem]:whitespace-nowrap";
/** The filled call to action (Open in Editor, Export (N)). */
const PRIMARY = "border-theme-primary bg-theme-primary text-theme-primary-foreground hover:border-theme-primary";

export function PhotoView({
  photos,
  index,
  showing,
  goto,
  onBack,
  onOpenInEditor,
  selection,
  modified,
  stripShown,
  onStripShown,
  stageKeys,
  reduceMotion,
  readOriginal,
}: {
  /** The set being browsed: every photo, or the selected ones. */
  photos: PhotoEntry[];
  index: number;
  showing: "all" | "selected";
  goto: (to: number) => void;
  onBack: () => void;
  onOpenInEditor: (entry: PhotoEntry) => void;
  selection: ViewerSelection | null;
  modified: ReadonlySet<string>;
  stripShown: boolean;
  onStripShown: (shown: boolean) => void;
  stageKeys: MutableRefObject<StageKeys | null>;
  reduceMotion: boolean;
  readOriginal?: (key: string) => Promise<string | null>;
}) {
  const t = useT();
  const photo = photos[index]!;
  const original = useViewerOriginal(photo.originalKey, readOriginal);

  // Keep the filmstrip's lit tile in view as you flip.
  const stripRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const tile = stripRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(photo.id)}"]`);
    tile?.scrollIntoView?.({ behavior: reduceMotion ? "auto" : "smooth", inline: "center", block: "nearest" });
  }, [photo.id, stripShown, reduceMotion]);

  // The grid tile that opened this view is gone from the page, so focus moves
  // to Back: still inside the dialog, and the way you came.
  const backRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    backRef.current?.focus({ preventScroll: true });
  }, []);

  // ── The stage, measured: Fit and the pan limits are worked out from it ──
  const stageRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Size | null>(null);
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => {
      const r = entry?.contentRect;
      if (r) setStage({ w: r.width, h: r.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const decoded: Size | null = original.src && original.width > 0 ? { w: original.width, h: original.height } : null;
  const zoom = useViewerZoom(photo.id, decoded, stage);
  const single = photos.length < 2;
  const showStrip = !single && stripShown;

  stageKeys.current = {
    pan: (key) => {
      if (!zoom.pannable || document.activeElement !== stageRef.current) return false;
      const d =
        key === "ArrowLeft" ? [PAN_STEP_PX, 0]
        : key === "ArrowRight" ? [-PAN_STEP_PX, 0]
        : key === "ArrowUp" ? [0, PAN_STEP_PX]
        : key === "ArrowDown" ? [0, -PAN_STEP_PX]
        : null;
      if (!d) return false;
      zoom.panBy(d[0]!, d[1]!);
      return true;
    },
  };

  // ── Pointer: pan when zoomed, swipe at Fit, never both ──
  const gesture = useRef<{
    id: number;
    type: string;
    startX: number;
    startY: number;
    x: number;
    y: number;
    cancelled: boolean;
  } | null>(null);
  const pointers = useRef(new Set<number>());
  const [dragging, setDragging] = useState(false);
  const endGesture = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return null;
    gesture.current = null;
    setDragging(false);
    return g;
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.add(e.pointerId);
    if (pointers.current.size > 1) {
      // A second finger: a pinch, not a swipe or a pan.
      if (gesture.current) gesture.current.cancelled = true;
      return;
    }
    if (e.pointerType === "mouse" && e.button !== 0) return;
    gesture.current = {
      id: e.pointerId,
      type: e.pointerType,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      cancelled: false,
    };
    if (zoom.pannable) {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      setDragging(true);
    }
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId || g.cancelled) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    g.x = e.clientX;
    g.y = e.clientY;
    if (zoom.pannable) zoom.panBy(dx, dy);
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const g = endGesture(e);
    if (!g || g.cancelled) return;
    // Zoomed in, a drag was a pan: it never flips.
    if (!zoom.atFit || zoom.pannable) return;
    if (g.type === "mouse") return;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) goto(dx < 0 ? index + 1 : index - 1);
  };

  // ── Header metadata ──
  const w = decoded?.w ?? photo.origWidth;
  const h = decoded?.h ?? photo.origHeight;
  const dims = w && h ? `${w} × ${h}` : null;
  // What the stored file is, where that could be misread: the viewer shows the
  // stored file, not the canvas, so edits are not in it, and after Apply
  // Compression it is the compressed copy, not the upload.
  const stored = modified.has(photo.id) || (!!photo.uploadKey && photo.uploadKey !== photo.originalKey);
  const meta = [dims, formatBytes(photo.byteSize)].filter(Boolean).join(" · ");
  const atStart = index === 0;
  const atEnd = index === photos.length - 1;
  const selected = !!selection?.ids.has(photo.id);

  // The photo's box: measured once the stage is, else the CSS-only fit.
  const boxSize = decoded ?? (photo.origWidth && photo.origHeight ? { w: photo.origWidth, h: photo.origHeight } : null);
  const boxScale = decoded ? zoom.scale : fitScale(boxSize, stage);
  const box: CSSProperties =
    stage && boxSize
      ? {
          width: boxSize.w * boxScale,
          height: boxSize.h * boxScale,
          transform: `translate(calc(-50% + ${zoom.pan.x}px), calc(-50% + ${zoom.pan.y}px))`,
        }
      : { ...viewerBox(photo.origWidth, photo.origHeight), transform: "translate(-50%, -50%)" };

  return (
    <>
      {/* ── Top bar: back, what you're looking at, zoom, the ways out ──
          One row while it fits; narrower, labels become icons (their names
          stay); narrower still, zoom takes a row of its own. */}
      <div className="@container shrink-0 border-b border-border">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3 @[40rem]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @[48rem]:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              ref={backRef}
              variant="ghost"
              onClick={onBack}
              title={showing === "selected" ? t("gallery.single.back.selected.tooltip") : t("gallery.single.back.all.tooltip")}
              className="shrink-0 px-2"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className={LABEL}>{showing === "selected" ? t("gallery.single.back.selected") : t("gallery.single.back.all")}</span>
            </Button>
            <Rule />
            <div className="min-w-0">
              <DialogTitle className="truncate text-sm font-semibold text-text-primary" title={photo.name}>
                {photo.name}
              </DialogTitle>
              <p className="truncate text-xs text-text-muted" data-testid="gallery-viewer-position">
                {t("gallery.photo.position", { place: index + 1, total: photos.length })}
                {meta ? ` · ${meta}` : ""}
                {stored && (
                  <span title={t("gallery.single.stored.tooltip")}>
                    {` · ${t("gallery.single.stored")}`}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="col-span-2 row-start-2 justify-self-center @[40rem]:col-span-1 @[40rem]:col-start-2 @[40rem]:row-start-1">
            <ZoomControls zoom={zoom} ready={!!decoded} />
          </div>

          <div className="col-start-2 row-start-1 flex items-center justify-end gap-2 @[40rem]:col-start-3">
            {selection && (
              <Button
                aria-pressed={selected}
                onClick={() => selection.toggle(photo.id, false, "photo")}
                title={selected ? t("gallery.single.selected.tooltip") : t("gallery.single.select.tooltip")}
                className={cn(selected && "border-theme-primary/50 bg-theme-primary/15")}
              >
                {selected ? <SquareCheck className="h-3.5 w-3.5" /> : <Square className="h-3.5 w-3.5" />}
                <span className={LABEL}>{selected ? t("gallery.single.selected") : t("gallery.single.select")}</span>
              </Button>
            )}
            <Button onClick={() => onOpenInEditor(photo)} title={t("gallery.single.openInEditor.tooltip")} className={PRIMARY}>
              <SquarePen className="h-3.5 w-3.5" />
              <span className={LABEL}>{t("gallery.single.openInEditor")}</span>
            </Button>
            <Rule />
            <CloseButton />
          </div>
        </div>
      </div>

      {/* ── Stage: ‹ photo › ──
          Arrows in their own columns, so they never sit on the picture. */}
      <div className="grid min-h-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-2 py-3 @container sm:gap-3 sm:px-3">
        <Gutter>
          <Button
            size="large"
            variant="secondary"
            onClick={() => goto(index - 1)}
            disabled={atStart}
            aria-label={t("gallery.photo.previous")}
            title={t("gallery.single.previous.tooltip")}
            className={cn("h-11 w-11 rounded-full px-0 [&_svg]:size-5", single && "invisible")}
          >
            <ChevronLeft />
          </Button>
        </Gutter>

        <div
          ref={stageRef}
          data-testid="gallery-viewer-stage"
          role="group"
          aria-label={zoom.pannable ? t("gallery.single.pan", { name: photo.name, percent: zoom.percent }) : photo.name}
          tabIndex={zoom.pannable ? 0 : -1}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={(e) => endGesture(e)}
          onLostPointerCapture={(e) => endGesture(e)}
          onDoubleClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            zoom.toggleAt({ x: e.clientX - (r.left + r.width / 2), y: e.clientY - (r.top + r.height / 2) });
          }}
          className="relative h-full min-w-0 select-none overflow-hidden rounded-sm [container-type:size] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-dashed focus-visible:outline-[var(--focus-ring)]"
          style={{
            touchAction: zoom.pannable ? "none" : "pan-y pinch-zoom",
            cursor: zoom.pannable ? (dragging ? "grabbing" : "grab") : decoded && zoom.canZoomIn ? "zoom-in" : undefined,
          }}
        >
          {original.failed ? (
            <div
              role="img"
              aria-label={t("gallery.photo.notShown", { name: photo.name })}
              className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-text-muted"
            >
              <ImageOff className="h-8 w-8" aria-hidden="true" />
              <p className="text-sm">{t("gallery.photo.notLoaded")}</p>
            </div>
          ) : (
            // The photo's own box. The thumbnail fills it at once (keyed by
            // photo, so a flip never shows the previous picture), and the
            // decoded original replaces it.
            <div className="absolute left-1/2 top-1/2" style={box} data-testid="gallery-viewer-photo-box">
              {original.src ? (
                <img
                  src={original.src}
                  alt={photo.name}
                  draggable={false}
                  className="absolute inset-0 size-full object-contain"
                />
              ) : (
                <>
                  <DecodedImage
                    key={photo.id}
                    source={photo.thumbBlob}
                    alt=""
                    className="absolute inset-0 size-full object-contain"
                  />
                  <span role="status" className="sr-only">
                    {t("gallery.photo.loading", { name: photo.name })}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        <Gutter>
          <Button
            size="large"
            variant="secondary"
            onClick={() => goto(index + 1)}
            disabled={atEnd}
            aria-label={t("gallery.photo.next")}
            title={t("gallery.single.next.tooltip")}
            className={cn("h-11 w-11 rounded-full px-0 [&_svg]:size-5", single && "invisible")}
          >
            <ChevronRight />
          </Button>
        </Gutter>
      </div>

      {/* ── Filmstrip: the set you are browsing, the current one outlined,
          the ticked ones ticked. Hidden, its row keeps only "Show filmstrip".
          One photo: neither. ── */}
      {!single && (
        <div className="@container flex min-h-11 shrink-0 items-center gap-2 border-t border-border px-3">
          {/* Balances the toggle's column, so the strip centres on the window. */}
          <div aria-hidden="true" className="hidden w-36 shrink-0 @[40rem]:block" />
          {showStrip ? (
            <div
              ref={stripRef}
              role="group"
              aria-label={t("gallery.single.filmstrip")}
              className="flex min-w-0 flex-1 gap-2 overflow-x-auto py-3"
              style={{ scrollbarWidth: "none" }}
            >
              {/* `mx-auto` on the first and last centers a short strip and still
                  scrolls a long one from its start (justify-center would clip it). */}
              {photos.map((p, i) => {
                const sel = !!selection?.ids.has(p.id);
                return (
                  <Button
                    key={p.id}
                    variant="ghost"
                    data-id={p.id}
                    onClick={() => goto(i)}
                    aria-label={t(sel ? "gallery.viewer.photo.selected" : "gallery.viewer.photo", {
                      name: p.name,
                      place: i + 1,
                      total: photos.length,
                    })}
                    aria-current={i === index ? "true" : undefined}
                    title={p.name}
                    className={cn(
                      "relative h-14 w-16 shrink-0 overflow-hidden rounded-md border-2 p-0 first:ml-auto last:mr-auto",
                      i === index ? "border-[var(--accent)]" : "border-transparent hover:border-border-active",
                    )}
                  >
                    <DecodedImage source={p.thumbBlob} alt="" loading="lazy" />
                    {sel && <TickChip on size="sm" className="absolute left-1 top-1" />}
                  </Button>
                );
              })}
            </div>
          ) : (
            <div className="flex-1" />
          )}
          <div className="flex shrink-0 justify-end @[40rem]:w-36">
            <Button
              variant="ghost"
              onClick={() => onStripShown(!stripShown)}
              title={stripShown ? t("gallery.single.filmstrip.hide.tooltip") : t("gallery.single.filmstrip.show.tooltip")}
            >
              <PanelBottom className="h-3.5 w-3.5" />
              <span className="sr-only @[40rem]:not-sr-only @[40rem]:whitespace-nowrap">
                {stripShown ? t("gallery.single.filmstrip.hide") : t("gallery.single.filmstrip.show")}
              </span>
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

function Gutter({ children }: { children: ReactNode }) {
  return <div className="flex items-center justify-center">{children}</div>;
}

/** − Fit 100% +. Fit and 100% are lit when they are what you see; between
 *  stops the percentage shows the actual zoom. */
function ZoomControls({ zoom, ready }: { zoom: ReturnType<typeof useViewerZoom>; ready: boolean }) {
  const t = useT();
  const seg =
    "h-8 gap-1.5 rounded-md px-3 py-0 aria-pressed:bg-bg-elevated aria-pressed:text-text-primary disabled:opacity-60";
  const between = ready && !zoom.atFit && !zoom.atActual;
  return (
    <div role="group" aria-label={t("gallery.single.zoom")} className={cn(BUTTON_PILL, "flex items-center")}>
      <Button variant="ghost" className={cn(seg, "w-8 px-0")} onClick={zoom.zoomOut} disabled={!zoom.canZoomOut} aria-label={t("gallery.single.zoom.out")} title={t("gallery.single.zoom.out")}>
        <Minus className="h-3.5 w-3.5" />
      </Button>
      <Button
        variant="ghost"
        className={seg}
        onClick={zoom.toFit}
        disabled={!ready}
        aria-pressed={ready ? zoom.atFit : undefined}
        title={t("gallery.single.zoom.fit.tooltip")}
      >
        <Scan className="h-3.5 w-3.5" aria-hidden="true" />
        {t("gallery.single.zoom.fit")}
      </Button>
      <Button
        variant="ghost"
        className={cn(seg, "min-w-14 tabular-nums")}
        onClick={zoom.toActual}
        disabled={!ready}
        aria-pressed={ready ? zoom.atActual : undefined}
        title={between ? t("gallery.single.zoom.between.tooltip", { percent: zoom.percent }) : t("gallery.single.zoom.actual.tooltip")}
      >
        {between ? `${zoom.percent}%` : "100%"}
      </Button>
      <Button variant="ghost" className={cn(seg, "w-8 px-0")} onClick={zoom.zoomIn} disabled={!zoom.canZoomIn} aria-label={t("gallery.single.zoom.in")} title={t("gallery.single.zoom.in")}>
        <Plus className="h-3.5 w-3.5" />
      </Button>
      <span className="sr-only" aria-live="polite">
        {ready && !zoom.atFit ? t("gallery.single.zoom.said", { percent: zoom.percent }) : ""}
      </span>
    </div>
  );
}
