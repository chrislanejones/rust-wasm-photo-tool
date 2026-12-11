// The full-screen gallery. Two views, like a photo library:
//
//   GRID   every photo in the gallery at once, edge to edge. What it opens on.
//   PHOTO  one photo, as large as the window allows, after you click it; the
//          others a click, an arrow key or a swipe away, with a filmstrip.
//
// Esc goes back a step: photo → grid, grid → closed. The ✕ always closes.
//
// Built on what the phone viewer already proved (features/mobile):
// `useViewerOriginal` reads the STORED file from IndexedDB and decodes it
// off-screen, so the <img> never paints half a photo and a result only counts
// for the photo it was read for; `viewerBox` reserves the photo's own box.
// What this adds is the desktop shape: the whole window (ui/dialog's
// `fullscreen`, so focus trap, Escape and focus restore are the dialog's), the
// thumbnail standing in for the photo while the original decodes (flipping
// shows SOMETHING at once, then sharpens), the grid, and the filmstrip. The
// grid only ever reads thumbnails: no original is decoded until you open one.
//
// Not wrapping at the ends on purpose: "3 of 24" plus a disabled arrow says
// where you are; a wrap from the last photo to the first reads as a jump.
//
// Keys live on the dialog, not the window (dialog.contract.test.ts rule 2):
// in the photo view ← → step and Home / End jump to the ends; Escape is
// Radix's, intercepted in the photo view to mean "back to the grid".
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, ImageOff, SquarePen, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DecodedImage } from "@/components/ui/decoded-image";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useViewerOriginal, viewerBox } from "@/features/mobile/useViewerOriginal";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PhotoEntry } from "./GalleryBar";

/** A horizontal drag longer than this on the stage is a swipe. */
const SWIPE_PX = 48;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  photos: PhotoEntry[];
  /** The photo the grid marks and scrolls to on open (the canvas photo).
   *  Falls back to the first. */
  startId: string | null;
  /** "Open in editor": make this the canvas photo. The viewer closes after. */
  onOpenInEditor: (entry: PhotoEntry) => void;
}

export function GalleryViewer({ open, onOpenChange, photos, startId, onOpenInEditor }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && photos.length > 0 && (
        <ViewerContent
          photos={photos}
          startId={startId}
          onOpenInEditor={(entry) => {
            onOpenInEditor(entry);
            onOpenChange(false);
          }}
        />
      )}
    </Dialog>
  );
}

function ViewerContent({
  photos,
  startId,
  onOpenInEditor,
}: Omit<Props, "open" | "onOpenChange">) {
  const [view, setView] = useState<"grid" | "photo">("grid");
  // Tracked by ID, not index: a photo deleted or added elsewhere must not
  // silently swap the one on screen. If the current one goes away, the photo
  // that took its place (same index, clamped) is shown. In the grid, "current"
  // is the photo marked and scrolled to: the canvas photo on open, then the
  // last one you looked at.
  const [current, setCurrent] = useState<{ id: string | null; index: number }>(() => ({
    id: startId,
    index: Math.max(0, photos.findIndex((p) => p.id === startId)),
  }));
  const found = photos.findIndex((p) => p.id === current.id);
  const index = found >= 0 ? found : Math.min(current.index, photos.length - 1);

  const goto = useCallback(
    (to: number) => {
      const i = Math.max(0, Math.min(photos.length - 1, to));
      const next = photos[i];
      if (next) setCurrent({ id: next.id, index: i });
    },
    [photos],
  );

  // The photo view's keys, on the dialog itself: a click on the stage leaves
  // focus on the dialog, so a handler inside the view would stop hearing them.
  const onKeyDown = (e: KeyboardEvent) => {
    // Every key stays in here. The editor's shortcuts listen on the window, so
    // Enter would apply a crop and Ctrl+Z undo on a canvas you can't see. Esc
    // still closes (Radix hears it in the capture phase).
    e.stopPropagation();
    if (view !== "photo" || e.altKey || e.ctrlKey || e.metaKey) return;
    const to =
      e.key === "ArrowRight" ? index + 1
      : e.key === "ArrowLeft" ? index - 1
      : e.key === "Home" ? 0
      : e.key === "End" ? photos.length - 1
      : null;
    if (to === null) return;
    e.preventDefault();
    goto(to);
  };

  return (
    <DialogContent
      size="fullscreen"
      aria-describedby={undefined}
      onKeyDown={onKeyDown}
      // Esc in the photo view is "back", not "close".
      onEscapeKeyDown={(e) => {
        if (view !== "photo") return;
        e.preventDefault();
        setView("grid");
      }}
      data-gallery-viewer=""
      data-view={view}
    >
      {view === "grid" ? (
        <GridView
          photos={photos}
          index={index}
          onOpen={(i) => {
            goto(i);
            setView("photo");
          }}
        />
      ) : (
        <PhotoView
          photos={photos}
          index={index}
          goto={goto}
          onBack={() => setView("grid")}
          onOpenInEditor={onOpenInEditor}
        />
      )}
    </DialogContent>
  );
}

/** The ✕, the same in both views: it always closes the whole viewer. */
function CloseButton() {
  return (
    <DialogClose asChild>
      <Button size="tiny" aria-label="Close full-screen gallery" title="Close">
        <X className="h-4 w-4" />
      </Button>
    </DialogClose>
  );
}

function GridView({
  photos,
  index,
  onOpen,
}: {
  photos: PhotoEntry[];
  index: number;
  onOpen: (index: number) => void;
}) {
  // On arrival, the marked photo is in view and has keyboard focus: on open
  // that is the canvas photo, coming back from the photo view it is the one
  // you were looking at, so Enter reopens it and Tab carries on from there.
  // (On the very first open the dialog then takes focus itself, as every
  // dialog does; the scroll still lands.)
  // Only on arrival: the grid does not chase `index` while you browse it.
  const gridRef = useRef<HTMLDivElement>(null);
  const arrival = useRef(index);
  useEffect(() => {
    const tile = gridRef.current?.querySelector<HTMLElement>(`[data-index="${arrival.current}"]`);
    tile?.scrollIntoView?.({ block: "nearest" });
    tile?.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <div className="flex shrink-0 items-center gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <DialogTitle className="truncate text-sm font-semibold text-text-primary">Gallery</DialogTitle>
          <p className="text-xs text-text-muted" data-testid="gallery-viewer-position">
            {photos.length} {photos.length === 1 ? "photo" : "photos"}
          </p>
        </div>
        <CloseButton />
      </div>

      {/* Square tiles, as many across as fit; the thumbnails are cropped to
          fill them (object-cover), the photo view shows the whole picture. */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
        <div
          ref={gridRef}
          role="group"
          aria-label="All photos"
          className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-1"
        >
          {photos.map((p, i) => (
            <Button
              key={p.id}
              variant="ghost"
              data-index={i}
              onClick={() => onOpen(i)}
              aria-label={`${p.name}, ${i + 1} of ${photos.length}`}
              aria-current={i === index ? "true" : undefined}
              title={p.name}
              className={cn(
                "relative aspect-square h-auto w-full overflow-hidden rounded-md border-2 p-0 hover:brightness-110",
                i === index ? "border-accent" : "border-transparent",
              )}
            >
              <DecodedImage source={p.thumbBlob} alt="" loading="lazy" />
            </Button>
          ))}
        </div>
      </div>
    </>
  );
}

function PhotoView({
  photos,
  index,
  goto,
  onBack,
  onOpenInEditor,
}: {
  photos: PhotoEntry[];
  index: number;
  goto: (to: number) => void;
  onBack: () => void;
  onOpenInEditor: (entry: PhotoEntry) => void;
}) {
  const photo = photos[index]!;
  const original = useViewerOriginal(photo.originalKey);

  // Keep the filmstrip's lit tile in view as you flip.
  const stripRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const tile = stripRef.current?.querySelector<HTMLElement>(`[data-id="${photo.id}"]`);
    tile?.scrollIntoView?.({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [photo.id]);

  // The grid tile that opened this view is gone from the page, so focus moves
  // to Back: still inside the dialog, and the way you came.
  const backRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    backRef.current?.focus({ preventScroll: true });
  }, []);

  const touchStartX = useRef<number | null>(null);

  const dims = photo.origWidth && photo.origHeight ? `${photo.origWidth}×${photo.origHeight}` : null;
  const meta = [dims, formatBytes(photo.byteSize)].filter(Boolean).join(" · ");
  const atStart = index === 0;
  const atEnd = index === photos.length - 1;
  // One photo: the arrows keep their columns (so the photo stays centered)
  // but are not drawn.
  const single = photos.length < 2;

  return (
    <>
      {/* ── Top bar: back to the grid, what you're looking at, the ways out ── */}
      <div className="flex shrink-0 items-center gap-3 px-4 py-3">
        <Button ref={backRef} size="default" onClick={onBack} title="Back to all photos (Esc)">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">All Photos</span>
        </Button>
        <div className="min-w-0 flex-1">
          <DialogTitle className="truncate text-sm font-semibold text-text-primary">{photo.name}</DialogTitle>
          <p className="text-xs text-text-muted" data-testid="gallery-viewer-position">
            {index + 1} of {photos.length}
            {meta ? ` · ${meta}` : ""}
          </p>
        </div>
        <Button size="default" onClick={() => onOpenInEditor(photo)} title="Open this photo on the canvas">
          <SquarePen className="h-3.5 w-3.5" />
          <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">Open in Editor</span>
        </Button>
        <CloseButton />
      </div>

      {/* ── Stage: ‹ photo › ──
          Arrows in their own columns, so they never sit on the picture. The
          middle cell is the size container `viewerBox` measures against. */}
      <div
        className="grid min-h-0 flex-1 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          const start = touchStartX.current;
          touchStartX.current = null;
          const end = e.changedTouches[0]?.clientX;
          if (start == null || end == null) return;
          const dx = end - start;
          if (Math.abs(dx) > SWIPE_PX) goto(dx < 0 ? index + 1 : index - 1);
        }}
      >
        <Button
          size="large"
          onClick={() => goto(index - 1)}
          disabled={atStart}
          aria-label="Previous photo"
          title="Previous (←)"
          className={cn("h-12 w-12 px-0 [&_svg]:size-6", single && "invisible")}
        >
          <ChevronLeft />
        </Button>

        <div className="flex h-full min-w-0 items-center justify-center [container-type:size]">
          {original.failed ? (
            <div
              role="img"
              aria-label={`${photo.name} could not be displayed`}
              className="flex flex-col items-center gap-2 px-6 text-center text-text-muted"
            >
              <ImageOff className="h-8 w-8" aria-hidden="true" />
              <p className="text-sm">This photo couldn't be loaded.</p>
            </div>
          ) : (
            // The photo's own box. The thumbnail fills it at once (keyed by
            // photo, so a flip never shows the previous picture), and the
            // decoded original replaces it.
            <div className="relative" style={viewerBox(photo.origWidth, photo.origHeight)}>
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
                    Loading {photo.name}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        <Button
          size="large"
          onClick={() => goto(index + 1)}
          disabled={atEnd}
          aria-label="Next photo"
          title="Next (→)"
          className={cn("h-12 w-12 px-0 [&_svg]:size-6", single && "invisible")}
        >
          <ChevronRight />
        </Button>
      </div>

      {/* ── Filmstrip: every photo, the current one lit ── */}
      {!single && (
        <div
          ref={stripRef}
          role="group"
          aria-label="Photos"
          className="flex shrink-0 gap-2 overflow-x-auto px-4 py-3"
          style={{ scrollbarWidth: "none" }}
        >
          {/* `mx-auto` on the first and last centers a short strip and still
              scrolls a long one from its start (justify-center would clip it). */}
          {photos.map((p, i) => (
            <Button
              key={p.id}
              variant="ghost"
              data-id={p.id}
              onClick={() => goto(i)}
              aria-label={`${p.name}, ${i + 1} of ${photos.length}`}
              aria-current={i === index ? "true" : undefined}
              className={cn(
                "relative h-14 w-14 shrink-0 overflow-hidden rounded-md border-2 p-0 transition-opacity first:ml-auto last:mr-auto",
                i === index
                  ? "border-accent opacity-100"
                  : "border-transparent opacity-60 hover:opacity-100",
              )}
            >
              <DecodedImage source={p.thumbBlob} alt="" loading="lazy" />
            </Button>
          ))}
        </div>
      )}
    </>
  );
}
