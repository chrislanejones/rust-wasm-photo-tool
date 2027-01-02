// Export › Compare qualities: one detail of the edited image at four
// qualities, side by side at 100%, each with the size of its WHOLE file.
//
//   overview (click, drag or arrows)   50  | 70
//                                      80  | 90     two at a time when small
//   Cancel · Use quality 70
//
// The four files are the plain download's own encode (useExportSizeLimit's
// `prepare`): one capture, same size, matte and camera info. They are made one
// at a time and kept as files. Moving the detail only decodes that region
// again; no full-size canvas is kept, and every ImageBitmap is closed.
//
// All the tiles on screen are painted together, after the last one decodes, so
// they never show different regions while the detail is dragged.
//
// Nothing here downloads, or writes to the document, History or the quality
// setting. Use hands the chosen file to the dialog (DownloadDialog), which
// keeps it only while `inputKey` stays the same.
import * as React from "react";
import { Check } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PanelAction } from "@/components/ui/panel-action-bar";
import { Skeleton } from "@/components/ui/skeleton";
import { ToolButton } from "@/components/ui/tool-button";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { useRadioGroup } from "@/components/ui/use-radio-group";
import type { PrepareLimitedExport } from "@/components/ExportSizeLimit";
import { useDelayedFlag } from "@/hooks/usePhotoSwitching";
import type { CameraInfo } from "@/lib/exif/cameraInfo";
import { editedPixels, fitSize } from "@/lib/exportCompare";
import { queueExportEncode } from "@/lib/exportEncodeQueue";
import { formatName, type ExportFormat } from "@/lib/exportImage";
import { decimalKb } from "@/lib/exportUnderLimit";
import { formatNumber, useT } from "@/lib/i18n";
import { PROOF_QUALITIES, WrongFormatError, encodeCandidate, proofRegion, stepRegion, type ProofRegion } from "@/lib/qualityProof";
import { CONFIRM_AFFIRMATIVE } from "@/lib/styles";
import { cn } from "@/lib/utils";

/** A quality chosen here, with the measured file it stands for. */
export interface QualityPick {
  /** The inputs the file was made from; any change retires it. */
  key: string;
  format: ExportFormat;
  quality: number;
  blob: Blob;
}

type Candidate =
  | { state: "waiting" }
  | { state: "ok"; blob: Blob }
  | { state: "failed"; why: "encode" | "format" };
type Prepared = NonNullable<Awaited<ReturnType<PrepareLimitedExport>>>;

/** The overview's box, and the room around the tiles' pictures: border and
 *  padding both sides, and the caption line. */
const OVERVIEW = { w: 208, h: 156 };
const TILE_EDGE = 10;
const TILE_CAPTION = 24;
/** Under either of these, the sheet shows two tiles at a time. */
const FOUR_UP = { w: 560, h: 330 };
const NOTE = "text-2xs leading-relaxed text-theme-muted-foreground";
const PAIRS = [PROOF_QUALITIES.slice(0, 2), PROOF_QUALITIES.slice(2)] as const;
const WAITING: Record<number, Candidate> = Object.fromEntries(PROOF_QUALITIES.map((q) => [q, { state: "waiting" }]));

interface Props {
  /** Everything the files depend on: photo, edit, size, format, camera info. */
  inputKey: string;
  format: ExportFormat;
  cameraInfo: CameraInfo;
  /** The quality Download uses now: marked first, when it is one of the four. */
  quality: number;
  prepare: PrepareLimitedExport;
  onUse: (pick: QualityPick) => void;
}

export function QualityProof({ onOpenChange, ...props }: Props & { onOpenChange: (open: boolean) => void }) {
  const t = useT();
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent
        size="xl"
        data-testid="quality-proof"
        className="flex h-[calc(100dvh-2rem)] max-h-[48rem] w-[calc(100vw-2rem)] max-w-[960px] flex-col"
      >
        <DialogHeader>
          <DialogTitle>{t("exportProof.title")}</DialogTitle>
          <DialogDescription className="text-xs">
            {t("exportProof.body", { format: formatName(props.format) })}
          </DialogDescription>
        </DialogHeader>
        {/* New inputs start over: an undo with this open must not leave one
            old file on the sheet. */}
        <ProofBody key={props.inputKey} {...props} onCancel={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function ProofBody({ inputKey, format, cameraInfo, quality, prepare, onUse, onCancel }: Props & { onCancel: () => void }) {
  const t = useT();
  const [candidates, setCandidates] = React.useState(WAITING);
  const [failed, setFailed] = React.useState(false);
  const [size, setSize] = React.useState<{ w: number; h: number } | null>(null);
  const [center, setCenter] = React.useState({ x: 0.5, y: 0.5 });
  const [picked, setPicked] = React.useState(quality);
  const [pair, setPair] = React.useState<"0" | "1">(PAIRS[1].includes(quality) ? "1" : "0");
  const [area, setArea] = React.useState({ w: 0, h: 0 });
  const [box, setBox] = React.useState({ w: 0, h: 0 });
  const [painted, setPainted] = React.useState<readonly number[]>([]);
  const areaRef = React.useRef<HTMLDivElement>(null);
  const firstTile = React.useRef<HTMLDivElement>(null);
  const overviewRef = React.useRef<HTMLCanvasElement>(null);
  const canvases = React.useRef(new Map<number, HTMLCanvasElement>());

  // ── The files ──────────────────────────────────────────────────────────
  const prepared = React.useRef<Prepared | null>(null);
  const signal = React.useRef<AbortSignal | null>(null);
  const encodeOne = React.useCallback(
    async (q: number, stop: AbortSignal) => {
      const p = prepared.current;
      if (stop.aborted || !p) return;
      let next: Candidate;
      try {
        next = { state: "ok", blob: await encodeCandidate(p, format, q) };
      } catch (err) {
        if (!stop.aborted) console.error(`Compare qualities: quality ${q} failed`, err);
        next = { state: "failed", why: err instanceof WrongFormatError ? "format" : "encode" };
      }
      if (!stop.aborted) setCandidates((c) => ({ ...c, [q]: next }));
    },
    [format],
  );
  const start = React.useCallback(
    (stop: AbortSignal) =>
      queueExportEncode(async () => {
        if (stop.aborted) return;
        try {
          const p = await prepare(cameraInfo);
          if (stop.aborted) return;
          if (!p) throw new Error("nothing to export");
          prepared.current = p;
          // A small copy for the overview, matted as the encoder mattes it.
          const fit = fitSize(p.width, p.height, OVERVIEW.w, OVERVIEW.h);
          const bmp = await createImageBitmap(new ImageData(editedPixels(p.rgba, format), p.width, p.height), {
            resizeWidth: fit.width,
            resizeHeight: fit.height,
            resizeQuality: "high",
          });
          const c = overviewRef.current;
          if (c && !stop.aborted) {
            c.width = fit.width;
            c.height = fit.height;
            c.getContext("2d")?.drawImage(bmp, 0, 0);
            setSize({ w: p.width, h: p.height });
          }
          bmp.close();
        } catch (err) {
          if (stop.aborted) return;
          console.error("Compare qualities: reading the image failed", err);
          setFailed(true);
          return;
        }
        for (const q of PROOF_QUALITIES) await encodeOne(q, stop);
      }),
    // `prepare` moves with unrelated gallery state; `inputKey` (this body's
    // key) already covers what it reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [encodeOne, format, cameraInfo],
  );
  React.useEffect(() => {
    const ac = new AbortController();
    signal.current = ac.signal;
    start(ac.signal);
    return () => {
      ac.abort();
      prepared.current = null;
    };
  }, [start]);
  const retry = (q: number) => {
    const stop = signal.current;
    if (!stop) return;
    setCandidates((c) => ({ ...c, [q]: { state: "waiting" } }));
    queueExportEncode(() => encodeOne(q, stop));
  };

  // ── The layout ─────────────────────────────────────────────────────────
  const wide = area.w >= FOUR_UP.w;
  const fourUp = wide && area.h >= FOUR_UP.h;
  const shown = fourUp ? PROOF_QUALITIES : PAIRS[Number(pair)]!;
  const first = shown[0];
  // A tile that leaves takes its canvas along, so it comes back unpainted.
  if (painted.some((q) => !shown.includes(q))) setPainted(painted.filter((q) => shown.includes(q)));
  React.useLayoutEffect(() => {
    const a = areaRef.current;
    const b = firstTile.current;
    if (!a || !b) return;
    const measure = () => {
      setArea({ w: a.clientWidth, h: a.clientHeight });
      setBox({ w: b.clientWidth - TILE_EDGE, h: b.clientHeight - TILE_EDGE - TILE_CAPTION });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(a);
    ro.observe(b);
    return () => ro.disconnect();
  }, [first]);
  const region = size ? proofRegion(center, box.w, box.h, size.w, size.h) : null;

  // ── The pictures ───────────────────────────────────────────────────────
  // The latest request wins, but one being decoded finishes and paints, so a
  // long drag still shows where it is going.
  const wanted = React.useRef<{ region: ProofRegion; files: [number, Blob][] } | null>(null);
  const painting = React.useRef(false);
  const alive = React.useRef(true);
  React.useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      wanted.current = null;
    };
  }, []);
  const paint = React.useCallback(async () => {
    if (painting.current) return;
    painting.current = true;
    while (wanted.current) {
      const { region: r, files } = wanted.current;
      wanted.current = null;
      const made: [number, ImageBitmap][] = [];
      for (const [q, blob] of files) {
        if (!alive.current) break;
        try {
          made.push([
            q,
            await createImageBitmap(blob, r.x, r.y, r.w, r.h, { imageOrientation: "from-image", premultiplyAlpha: "none" }),
          ]);
        } catch (err) {
          console.error(`Compare qualities: decoding quality ${q} failed`, err);
          if (alive.current) setCandidates((c) => ({ ...c, [q]: { state: "failed", why: "encode" } }));
        }
      }
      const drawn: number[] = [];
      for (const [q, bmp] of made) {
        const c = alive.current ? canvases.current.get(q) : undefined;
        if (c) {
          c.width = r.w;
          c.height = r.h;
          c.getContext("2d")?.drawImage(bmp, 0, 0);
          c.dataset.region = `${r.x},${r.y},${r.w},${r.h}`;
          drawn.push(q);
        }
        bmp.close();
      }
      if (alive.current) setPainted(drawn);
    }
    painting.current = false;
  }, []);
  const regionKey = region ? `${region.x},${region.y},${region.w},${region.h}` : "";
  const shownKey = shown.join();
  React.useEffect(() => {
    if (!region) return;
    const files = shown.flatMap((q): [number, Blob][] => {
      const c = candidates[q]!;
      return c.state === "ok" ? [[q, c.blob]] : [];
    });
    if (files.length === 0) return;
    wanted.current = { region, files };
    void paint();
    // The two keys are `region` and `shown`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regionKey, shownKey, candidates, paint]);

  // ── The choice ─────────────────────────────────────────────────────────
  const chosen = candidates[picked];
  const ready = chosen?.state === "ok" ? chosen : null;
  const radio = useRadioGroup<string>({
    ids: shown.map(String),
    selected: ready && shown.includes(picked) ? String(picked) : undefined,
    isDisabled: (i) => candidates[shown[i]!]!.state !== "ok",
    onSelect: (id) => setPicked(Number(id)),
  });
  const done = PROOF_QUALITIES.filter((q) => candidates[q]!.state !== "waiting").length;
  const skeletons = useDelayedFlag(!failed && shown.some((q) => candidates[q]!.state !== "failed" && !painted.includes(q)));

  // ── The overview ───────────────────────────────────────────────────────
  const dragging = React.useRef(false);
  const point = (e: React.PointerEvent) => {
    const r = overviewRef.current?.getBoundingClientRect();
    if (!r || r.width <= 0 || r.height <= 0) return;
    const at = (v: number) => Math.max(0, Math.min(1, v));
    setCenter({ x: at((e.clientX - r.left) / r.width), y: at((e.clientY - r.top) / r.height) });
  };
  const pct = (v: number) => `${v * 100}%`;
  const hintId = React.useId();

  return (
    <>
      <div
        ref={areaRef}
        className={cn("flex min-h-0 flex-1 gap-4 overflow-auto px-5 py-4", wide ? "flex-row" : "flex-col")}
      >
        <div className={cn("flex shrink-0 gap-2", wide ? "flex-col" : "flex-row items-start")} style={{ width: wide ? OVERVIEW.w : undefined }}>
          <div
            data-testid="quality-proof-overview"
            role="group"
            aria-label={t("exportProof.overview")}
            aria-describedby={hintId}
            tabIndex={size ? 0 : -1}
            className="relative w-fit shrink-0 cursor-crosshair touch-none select-none"
            onPointerDown={(e) => {
              if (!size || e.button !== 0) return;
              dragging.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              point(e);
            }}
            onPointerMove={(e) => dragging.current && point(e)}
            onPointerUp={() => (dragging.current = false)}
            onPointerCancel={() => (dragging.current = false)}
            onKeyDown={(e) => {
              if (!region || !size || e.altKey || e.ctrlKey || e.metaKey) return;
              const next = stepRegion(region, e.key, e.shiftKey, size.w, size.h);
              if (!next) return;
              e.preventDefault();
              setCenter(next);
            }}
          >
            <canvas
              ref={overviewRef}
              width={OVERVIEW.w}
              height={OVERVIEW.h}
              className={cn("checkerboard block h-auto rounded-md", wide ? "max-w-full" : "max-h-24 w-auto", !size && "invisible")}
            />
            {region && size && (
              <span
                aria-hidden
                data-testid="quality-proof-box"
                className="pointer-events-none absolute rounded-sm border-2 border-on-photo bg-on-photo/10 outline outline-1 outline-black/60"
                style={{
                  left: pct(region.x / size.w),
                  top: pct(region.y / size.h),
                  width: pct(region.w / size.w),
                  height: pct(region.h / size.h),
                }}
              />
            )}
          </div>
          <div className="min-w-0 space-y-1">
            <p id={hintId} className={NOTE}>
              {t("exportProof.overview.hint")}
            </p>
            {region && size && (
              <p className={cn(NOTE, "tabular-nums")} aria-live="polite">
                {t("exportProof.overview.at", {
                  x: Math.round(((region.x + region.w / 2) / size.w) * 100),
                  y: Math.round(((region.y + region.h / 2) / size.h) * 100),
                })}
              </p>
            )}
          </div>
        </div>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
          {!fourUp && (
            <ToolButtonGroup<"0" | "1">
              aria-label={t("exportProof.pair")}
              value={pair}
              onChange={setPair}
              options={PAIRS.map((p, i) => ({ id: String(i) as "0" | "1", label: p.join(" · ") }))}
            />
          )}
          <div
            {...radio.groupProps}
            aria-label={t("exportProof.tiles")}
            className={cn("grid min-h-32 flex-1 grid-cols-2 gap-2", fourUp && "grid-rows-2")}
          >
            {shown.map((q, i) => {
              const c = candidates[q]!;
              const lit = c.state === "ok" && q === picked;
              const size = c.state === "ok" ? decimalKb(c.blob.size) : "";
              return (
                <div key={q} ref={i === 0 ? firstTile : undefined} className="relative min-h-0 min-w-0" data-testid={`quality-proof-${q}`} data-state={c.state} data-painted={painted.includes(q)}>
                  {c.state === "failed" ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 overflow-auto rounded-md border border-border p-2 text-center">
                      <p role="alert" className="text-2xs text-destructive">
                        {t(c.why === "format" ? "exportProof.failed.format" : "exportProof.failed", { quality: q, format: formatName(format) })}
                      </p>
                      <PanelAction onClick={() => retry(q)} aria-label={t("exportProof.retry.label", { quality: q })}>
                        {t("exportProof.retry")}
                      </PanelAction>
                    </div>
                  ) : (
                    <ToolButton
                      {...radio.itemProps(i)}
                      active={lit}
                      disabled={c.state !== "ok"}
                      aria-label={
                        c.state === "ok"
                          ? t("exportProof.tile", { quality: q, size, bytes: formatNumber(c.blob.size) })
                          : t("exportProof.tile.waiting", { quality: q })
                      }
                      title={c.state === "ok" ? t("exportProof.tile", { quality: q, size, bytes: formatNumber(c.blob.size) }) : undefined}
                      onClick={() => setPicked(q)}
                      className="absolute inset-0 flex-col gap-0 p-1 disabled:opacity-100"
                    >
                      <span className="relative flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden rounded-sm">
                        <canvas
                          ref={(el) => {
                            if (el) canvases.current.set(q, el);
                            else canvases.current.delete(q);
                          }}
                          width={1}
                          height={1}
                          className="checkerboard max-w-none shrink-0"
                          style={{ imageRendering: "pixelated", visibility: painted.includes(q) ? "visible" : "hidden" }}
                        />
                        {skeletons && !failed && !painted.includes(q) && <Skeleton decorative className="absolute inset-0" />}
                      </span>
                      <span className="flex h-6 w-full shrink-0 items-center gap-1.5 whitespace-nowrap px-1 tabular-nums">
                        <span>{t("exportProof.quality", { quality: q })}</span>
                        {lit && <Check aria-hidden />}
                        <span className="ml-auto" data-testid="quality-proof-size">
                          {c.state === "ok" ? size : "…"}
                        </span>
                      </span>
                    </ToolButton>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <DialogFooter className="flex-row items-center justify-end">
        <p role="status" data-testid="quality-proof-status" className={cn(NOTE, "mr-auto min-w-0", failed && "text-destructive")}>
          {failed
            ? t("exportProof.error")
            : done < PROOF_QUALITIES.length
              ? t("exportProof.measuring", { done, total: PROOF_QUALITIES.length })
              : t("exportProof.done")}
        </p>
        {failed && (
          <PanelAction
            onClick={() => {
              setFailed(false);
              if (signal.current) start(signal.current);
            }}
          >
            {t("exportProof.retry")}
          </PanelAction>
        )}
        <PanelAction onClick={onCancel}>{t("exportProof.cancel")}</PanelAction>
        <PanelAction
          disabled={!ready}
          className={CONFIRM_AFFIRMATIVE}
          onClick={() => ready && onUse({ key: inputKey, format, quality: picked, blob: ready.blob })}
        >
          {ready ? t("exportProof.use", { quality: picked }) : t("exportProof.use.none")}
        </PanelAction>
      </DialogFooter>
    </>
  );
}
