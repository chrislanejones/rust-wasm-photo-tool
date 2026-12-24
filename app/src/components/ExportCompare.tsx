// Export › Compare Edited and Export (Night 2, web optimization). Opened from
// the "Under N KB" result (ExportSizeLimit): the measured file the next
// Download writes, decoded, against the pixels it was encoded from.
//
//   Edited  — the search's capture (store `render`), matted like the encoder
//             matted it (lib/exportCompare `editedPixels`).
//   Export  — store `outcome.blob`, decoded by the browser the way a viewer
//             would: its orientation, its color profile, into an sRGB canvas.
//
// The canvas's own A/B compare (features/canvas/CompareSlider) is untouched:
// it still shows the ORIGINAL upload against the live canvas. This window
// reuses its divider look (CompareDividerChrome) and adds what inspecting a
// file needs — 100%, a keyboard divider, a Show toggle for touch, and an
// on-demand Difference of a small visible region.
//
// Nothing here writes to the engine, History or the stored images, and no
// object URL is made: both halves are canvases, and every ImageBitmap is
// closed whether its decode is used, superseded or the window has closed.
import * as React from "react";
import { Diff, FileImage, Minimize2, Pencil, Scan, SplitSquareHorizontal } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ToggleButtonGroup } from "@/components/ui/toggle-button-group";
import { CompareChip, CompareDividerChrome } from "@/features/canvas/CompareDividerChrome";
import {
  DIFF_GAIN,
  amplifiedDifference,
  differenceRegion,
  dividerInStage,
  editedPixels,
  fitSize,
  stageOffset,
  stepDivider,
  visibleWindow,
  type Difference,
  type ImageRegion,
} from "@/lib/exportCompare";
import type { ExportFormat } from "@/lib/exportImage";
import { formatNumber, useT } from "@/lib/i18n";
import type { LimitOutcome } from "@/lib/exportUnderLimit";
import { useExportLimitStore } from "@/stores/useExportLimitStore";

type View = "split" | "edited" | "export" | "difference";
type Zoom = "fit" | "100";

/** Difference waits for the view to settle (a scroll, a resize) before it
 *  reads pixels. */
const DIFF_SETTLE_MS = 120;

const NOTE = "text-2xs leading-relaxed text-theme-muted-foreground";

export function ExportCompare({
  open,
  onOpenChange,
  asked,
  summary,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The format asked for: decides the Edited half's matte, as it decided the encoder's. */
  asked: ExportFormat;
  /** The result line, e.g. "149 KB · WebP · Quality 19"; null while it is measured. */
  summary: string | null;
}) {
  const t = useT();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="xl"
        data-testid="export-compare"
        className="flex h-[calc(100dvh-2rem)] max-h-[56rem] flex-col"
      >
        <DialogHeader>
          <DialogTitle>{t("exportCompare.title")}</DialogTitle>
          <DialogDescription className="text-xs">
            {summary === null ? t("exportCompare.body.measuring") : t("exportCompare.body", { summary })}
          </DialogDescription>
        </DialogHeader>
        <CompareBody asked={asked} />
      </DialogContent>
    </Dialog>
  );
}

/** What the Export canvas holds. */
type Decoded =
  | { state: "ready"; outcome: LimitOutcome }
  | { state: "mismatch"; outcome: LimitOutcome; fileWidth: number; fileHeight: number }
  | { state: "failed"; outcome: LimitOutcome };

function CompareBody({ asked }: { asked: ExportFormat }) {
  const t = useT();
  const outcome = useExportLimitStore((s) => s.outcome);
  const render = useExportLimitStore((s) => s.render);
  const status = useExportLimitStore((s) => s.status);
  const [view, setView] = React.useState<View>("split");
  const [zoom, setZoom] = React.useState<Zoom>("fit");
  const [position, setPosition] = React.useState(0.5);
  const [decoded, setDecoded] = React.useState<Decoded | null>(null);
  const [viewport, setViewport] = React.useState({ w: 0, h: 0 });
  const [scroll, setScroll] = React.useState({ x: 0, y: 0 });
  const [diff, setDiff] = React.useState<(Difference & { region: ImageRegion }) | null>(null);
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const overlayRef = React.useRef<HTMLDivElement>(null);
  const editedRef = React.useRef<HTMLCanvasElement>(null);
  const exportRef = React.useRef<HTMLCanvasElement>(null);
  const diffRef = React.useRef<HTMLCanvasElement>(null);
  const dragging = React.useRef(false);
  const pan = React.useRef<{ x: number; y: number; left: number; top: number } | null>(null);

  const w = render?.width ?? 0;
  const h = render?.height ?? 0;
  // Only the outcome these canvases were drawn for is shown: a new search
  // (an undo, a new limit) clears `outcome` first, and a decode that lands
  // after its outcome was replaced is dropped below.
  const ready = decoded?.state === "ready" && decoded.outcome === outcome;

  // Draw both halves for this outcome. Edited is synchronous; Export decodes.
  React.useEffect(() => {
    setDecoded(null);
    const ec = editedRef.current;
    const xc = exportRef.current;
    if (!outcome || !render || !ec || !xc) return;
    let live = true;
    ec.getContext("2d")?.putImageData(new ImageData(editedPixels(render.rgba, asked), render.width, render.height), 0, 0);
    xc.getContext("2d")?.clearRect(0, 0, xc.width, xc.height);
    createImageBitmap(outcome.blob, { imageOrientation: "from-image", premultiplyAlpha: "none" }).then(
      (bmp) => {
        try {
          if (!live) return;
          if (bmp.width !== render.width || bmp.height !== render.height) {
            setDecoded({ state: "mismatch", outcome, fileWidth: bmp.width, fileHeight: bmp.height });
            return;
          }
          xc.getContext("2d")?.drawImage(bmp, 0, 0);
          setDecoded({ state: "ready", outcome });
        } finally {
          bmp.close();
        }
      },
      (err) => {
        if (!live) return;
        console.error("Compare: decoding the export failed", err);
        setDecoded({ state: "failed", outcome });
      },
    );
    return () => {
      live = false;
    };
  }, [outcome, render, asked]);

  // The viewport's inner size (scrollbars excluded) decides Fit and the window.
  React.useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => setViewport({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const stageSize = zoom === "fit" ? fitSize(w, h, viewport.w, viewport.h) : { width: w, height: h };
  const offset = { x: stageOffset(stageSize.width, viewport.w), y: stageOffset(stageSize.height, viewport.h) };
  const stage = { left: offset.x - scroll.x, top: offset.y - scroll.y, ...stageSize };
  const win = visibleWindow({ left: 0, top: 0, width: viewport.w, height: viewport.h }, stage);
  const divider = dividerInStage(win, stage, position);
  const scale = w > 0 ? stageSize.width / w : 1;

  // 100% opens on the middle of the picture, not its top-left corner.
  React.useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    el.scrollLeft = zoom === "100" ? Math.max(0, (w - el.clientWidth) / 2) : 0;
    el.scrollTop = zoom === "100" ? Math.max(0, (h - el.clientHeight) / 2) : 0;
    setScroll({ x: el.scrollLeft, y: el.scrollTop });
  }, [zoom, w, h]);

  // Difference: on demand, for the visible region only, once the view settles.
  const region = view === "difference" && ready ? differenceRegion(win, stage, w, h) : null;
  const regionKey = region ? `${region.x},${region.y},${region.w},${region.h}` : "";
  React.useEffect(() => {
    if (!regionKey || !region) {
      setDiff(null);
      return;
    }
    const timer = window.setTimeout(() => {
      const a = editedRef.current?.getContext("2d")?.getImageData(region.x, region.y, region.w, region.h);
      const b = exportRef.current?.getContext("2d")?.getImageData(region.x, region.y, region.w, region.h);
      if (a && b) setDiff({ ...amplifiedDifference(a.data, b.data), region });
    }, DIFF_SETTLE_MS);
    return () => window.clearTimeout(timer);
    // `regionKey` is `region`; `outcome` re-reads after a new decode.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regionKey, outcome]);
  React.useLayoutEffect(() => {
    const c = diffRef.current;
    if (!c || !diff) return;
    c.getContext("2d")?.putImageData(new ImageData(diff.data, diff.region.w, diff.region.h), 0, 0);
  }, [diff]);

  const positionAt = (clientX: number) => {
    const r = overlayRef.current?.getBoundingClientRect();
    return r && r.width > 0 ? Math.max(0, Math.min(1, (clientX - r.left) / r.width)) : position;
  };

  const waiting = !outcome || !render;
  const pixelated = zoom === "100" ? "pixelated" : "auto";
  const chip = (side: "left" | "right", text: string) => (
    <div
      className="absolute top-3 flex pointer-events-none"
      style={{ left: side === "left" ? win.left : undefined, right: side === "right" ? viewport.w - win.left - win.width : undefined }}
    >
      <CompareChip side={side}>{text}</CompareChip>
    </div>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2">
        <ToggleButtonGroup
          mode="select"
          aria-label={t("exportCompare.show")}
          items={[
            { key: "split", icon: SplitSquareHorizontal, label: t("exportCompare.split"), active: view === "split", onToggle: () => setView("split") },
            { key: "edited", icon: Pencil, label: t("exportCompare.edited"), active: view === "edited", onToggle: () => setView("edited") },
            { key: "export", icon: FileImage, label: t("exportCompare.export"), active: view === "export", onToggle: () => setView("export") },
            { key: "difference", icon: Diff, label: t("exportCompare.difference"), active: view === "difference", onToggle: () => setView("difference") },
          ]}
        />
        <ToggleButtonGroup
          mode="select"
          aria-label={t("exportCompare.zoom")}
          className="ml-auto"
          items={[
            { key: "fit", icon: Minimize2, label: t("exportCompare.fit"), active: zoom === "fit", onToggle: () => setZoom("fit") },
            { key: "100", icon: Scan, label: "100%", active: zoom === "100", onToggle: () => setZoom("100") },
          ]}
        />
      </div>

      <div className="relative min-h-0 flex-1 bg-bg-primary">
        <div
          ref={viewportRef}
          data-testid="export-compare-viewport"
          tabIndex={zoom === "100" ? 0 : -1}
          aria-label={zoom === "100" ? t("exportCompare.panHint") : undefined}
          className={`absolute inset-0 overflow-auto ${zoom === "100" ? "cursor-grab" : ""}`}
          onScroll={(e) => setScroll({ x: e.currentTarget.scrollLeft, y: e.currentTarget.scrollTop })}
          onPointerDown={(e) => {
            if (zoom !== "100" || e.pointerType !== "mouse" || e.button !== 0) return;
            if ((e.target as HTMLElement).closest("[role=slider]")) return;
            const el = e.currentTarget;
            pan.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop };
            el.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const p = pan.current;
            if (!p) return;
            e.currentTarget.scrollLeft = p.left - (e.clientX - p.x);
            e.currentTarget.scrollTop = p.top - (e.clientY - p.y);
          }}
          onPointerUp={() => (pan.current = null)}
          onPointerCancel={() => (pan.current = null)}
        >
          <div
            className="relative"
            style={{ width: Math.max(stageSize.width, viewport.w), height: Math.max(stageSize.height, viewport.h) }}
          >
            <div
              data-testid="export-compare-stage"
              data-ready={ready ? "true" : "false"}
              data-bytes={ready ? outcome?.bytes : undefined}
              className="checkerboard absolute"
              style={{ left: offset.x, top: offset.y, width: stageSize.width, height: stageSize.height, visibility: waiting ? "hidden" : "visible" }}
            >
              <canvas
                ref={exportRef}
                data-testid="export-compare-export"
                width={w}
                height={h}
                className="absolute inset-0 size-full"
                style={{
                  imageRendering: pixelated,
                  opacity: view === "difference" ? 0.3 : 1,
                  visibility: view === "edited" ? "hidden" : "visible",
                  // Split: Export only right of the divider, as Edited only
                  // left of it, so a partly transparent pixel is drawn once.
                  clipPath: view === "split" ? `inset(0 0 0 ${Math.max(0, divider)}px)` : undefined,
                }}
              />
              <canvas
                ref={editedRef}
                data-testid="export-compare-edited"
                width={w}
                height={h}
                className="absolute inset-0 size-full"
                style={{
                  imageRendering: pixelated,
                  visibility: view === "split" || view === "edited" ? "visible" : "hidden",
                  clipPath: view === "split" ? `inset(0 ${Math.max(0, stageSize.width - divider)}px 0 0)` : undefined,
                }}
              />
              {view === "difference" && diff && (
                <canvas
                  ref={diffRef}
                  data-testid="export-compare-difference"
                  width={diff.region.w}
                  height={diff.region.h}
                  className="absolute outline outline-2 outline-on-photo"
                  style={{
                    left: diff.region.x * scale,
                    top: diff.region.y * scale,
                    width: diff.region.w * scale,
                    height: diff.region.h * scale,
                    imageRendering: "pixelated",
                  }}
                />
              )}
            </div>
          </div>
        </div>

        {ready && view === "split" && win.width > 0 && (
          <div
            ref={overlayRef}
            data-testid="export-compare-overlay"
            className={`absolute select-none ${zoom === "fit" ? "cursor-col-resize" : "pointer-events-none"}`}
            style={{ left: win.left, top: win.top, width: win.width, height: win.height, touchAction: "none" }}
            onPointerDown={(e) => {
              e.preventDefault();
              dragging.current = true;
              setPosition(positionAt(e.clientX));
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => dragging.current && setPosition(positionAt(e.clientX))}
            onPointerUp={() => (dragging.current = false)}
            onPointerCancel={() => (dragging.current = false)}
          >
            <CompareDividerChrome position={position} width={win.width} left={t("exportCompare.edited")} right={t("exportCompare.export")} />
            <div
              role="slider"
              tabIndex={0}
              aria-label={t("exportCompare.divider")}
              aria-orientation="horizontal"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(position * 100)}
              aria-valuetext={t("exportCompare.divider.value", {
                edited: Math.round(position * 100),
                exported: 100 - Math.round(position * 100),
              })}
              className="pointer-events-auto absolute inset-y-0 w-6 -translate-x-1/2 cursor-col-resize rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-theme-primary"
              style={{ left: `${position * 100}%` }}
              onKeyDown={(e) => {
                const next = stepDivider(position, e.key, e.shiftKey);
                if (next === null) return;
                e.preventDefault();
                setPosition(next);
              }}
            >
              <span
                aria-hidden
                className="absolute left-1/2 top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-on-photo bg-black/60"
              />
            </div>
          </div>
        )}
        {ready && view === "edited" && chip("left", t("exportCompare.edited"))}
        {ready && view === "export" && chip("right", t("exportCompare.export"))}
        {ready && view === "difference" && chip("right", t("exportCompare.difference.gain", { gain: DIFF_GAIN }))}
      </div>

      <div role="status" aria-live="polite" data-testid="export-compare-status" className="space-y-1 border-t border-border px-4 py-2">
        {waiting ? (
          <p className={NOTE}>
            {status === "error" ? t("exportCompare.status.error") : t("exportCompare.status.measuring")}
          </p>
        ) : decoded?.state === "failed" && decoded.outcome === outcome ? (
          <p className="text-2xs text-destructive">{t("exportCompare.status.undecodable")}</p>
        ) : decoded?.state === "mismatch" && decoded.outcome === outcome ? (
          <p className="text-2xs text-destructive">
            {t("exportCompare.status.mismatch", {
              fileWidth: decoded.fileWidth,
              fileHeight: decoded.fileHeight,
              width: w,
              height: h,
            })}
          </p>
        ) : !ready ? (
          <p className={NOTE}>{t("exportCompare.status.decoding")}</p>
        ) : view === "difference" ? (
          diff ? (
            <p data-testid="export-compare-difference-note" className={`${NOTE} tabular-nums`}>
              {t("exportCompare.status.difference", {
                gain: DIFF_GAIN,
                width: diff.region.w,
                height: diff.region.h,
                changed: formatNumber(diff.changed),
                total: formatNumber(diff.region.w * diff.region.h),
                largest: diff.largest,
              })}
            </p>
          ) : (
            <p className={NOTE}>{t("exportCompare.status.differing")}</p>
          )
        ) : (
          <p className={NOTE}>
            {zoom === "fit"
              ? t("exportCompare.status.fit")
              : t("exportCompare.status.full")}
          </p>
        )}
      </div>
    </div>
  );
}
