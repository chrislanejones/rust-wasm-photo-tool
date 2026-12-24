// Batch › Resize & Compress (Night 10-28, 227). One width (or long edge), one
// format, one quality, and an optional "under N KB" target, for Main and for
// Exceptions, in ONE pass — the shape Batch › Crop runs in.
//
// HOW EACH PHOTO IS DONE
//   • Not on the canvas: from its STORED ORIGINAL at full resolution, one
//     photo at a time (the memory rule from #413: decode, resize, encode,
//     write, let go, next). Written back over the stored file.
//   • On the canvas: through the live engine, so the resize is a normal undo
//     step, then re-encoded and stored the way Apply Resize stores it
//     (usePersistActiveCanvas). The engine holds a working copy of at most
//     2048 px, so a target bigger than that copy SKIPS the open photo with a
//     reason instead of quietly writing it smaller than its original.
//
// NEVER BIGGER (the v9.40 rule): a result larger than the stored file is not
// written. The photo is kept as it is and its row says so. An SVG is kept
// too: re-encoding it would throw away the vector.
//
// FILE SAVINGS (Night 3, web optimization): once a run ends, the results say
// what it saved over the rows themselves — "12 images · 8.4 MB → 2.1 MB ·
// 75% smaller" — with files over their limit and files left out named apart
// (lib/fileSavings.ts). Stop ends a run between photos; what was done stays
// done and counted, the rest is "not processed".
import { useCallback, useRef, useState } from "react";
import { PanelAction } from "@/components/ui/panel-action-bar";
import { ControlCluster } from "@/components/ui/tool-panel";
import { BatchActionRow, BatchResultList, KeepOrWidthSlider } from "./BatchParts";
import { rowCounts } from "@/lib/batchScope";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { SectionHeader } from "@/components/ui/section-header";
import { ControlRow } from "@/components/ui/control-row";
import { NumberField } from "@/components/ui/number-field";
import { SizeSlider } from "@/components/ui/size-slider";
import { ErrorNote } from "@/components/ui/status-note";
import { toast } from "@/components/ui/sonner";
import { t, useT } from "@/lib/i18n";
import { RichText } from "@/components/ui/rich-text";
import { getOriginal, putOriginal } from "@/lib/dexie/originalsAdapter";
import { deleteReplacedOriginal } from "@/lib/originalRefs";
import { collectExtraRoots } from "@/lib/extraRoots";
import { makeWorkingCopy, makeThumbnailFromPixels } from "@/lib/workingCopy";
import { encodeRgba, extFromMime, formatFromMime, type ExportFormat } from "@/lib/exportImage";
import { documentSizeForPhoto } from "@/lib/resizeTarget";
import {
  encodeUnder,
  kb,
  resizeTarget,
  resolveFormat,
  type BatchResizeLook,
  type ResizeFormat,
  underBytes,
} from "@/lib/batchResize";
import { batchFailed, batchOutcome } from "@/lib/batchOutcome";
import { fileSavings, fileSavingsText } from "@/lib/fileSavings";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useBatchResizeStore } from "@/stores/useBatchResizeStore";
import { groupOf } from "@/stores/useBatchGroupStore";
import { useBatchGroups } from "./useBatchGroups";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import type { ImageHorseTool } from "stamp_tool";
import { errorText } from "@/lib/fileText";

const LANCZOS3 = 3;
/** Larger than any photo the pixel budget lets through: decode at full size. */
const FULL_RESOLUTION = Number.MAX_SAFE_INTEGER;

/** Size's quick widths, px; the track's left end before them is Keep. */
const SIZE_WIDTHS = [1080, 1600, 2048] as const;

/** `label` is a dictionary key. */
const FIT_OPTIONS = [
  { id: "width", label: "batch.resize.fit.width" },
  { id: "long", label: "batch.resize.fit.long" },
] as const;

/** After Keep, which is a word: these are names. */
const FORMAT_OPTIONS: readonly { id: ResizeFormat; label: string }[] = [
  { id: "jpeg", label: "JPEG" },
  { id: "webp", label: "WebP" },
  { id: "avif", label: "AVIF" },
  { id: "png", label: "PNG" },
];

export type ResizeRow = {
  id: string;
  name: string;
  before: number;
  after: number | null;
  /** resized: written · kept: would have grown, left as is · skipped / failed */
  status: "resized" | "kept" | "skipped" | "failed";
  note?: string;
  /** What was written, for a resized row: "1600×1200 WebP". */
  out?: { width: number; height: number; mime: string };
  /** A skip that left the file as it was (an SVG): counted in file savings. */
  unchanged?: boolean;
  /** Its group's Under target in bytes, or null — for "over their limit". */
  limit: number | null;
};

interface Props {
  photos: PhotoEntry[];
  activePhotoId: string | null;
  setPhotos: React.Dispatch<React.SetStateAction<PhotoEntry[]>>;
  stampToolRef: React.MutableRefObject<ImageHorseTool | null>;
  flushToCanvas: () => void;
  syncState: () => void;
}

/** Encode `pixels` in `format` under the look's quality and KB target. Each
 *  encode gets its own copy: the worker path detaches the buffer. */
async function encodeLook(pixels: Uint8Array, w: number, h: number, format: ExportFormat, look: BatchResizeLook) {
  const encode = async (q: number): Promise<Blob> => {
    if (format === "png") {
      const mod = await import("stamp_tool");
      await mod.default();
      return new Blob([new Uint8Array(mod.encode_png_pixels_quality(pixels, w, h, q))], { type: "image/png" });
    }
    return encodeRgba(pixels.slice(), w, h, format, q / 100);
  };
  return encodeUnder(encode, look.quality, underBytes(look));
}

/** The stored-entry patch for a written file — the same fields
 *  usePersistActiveCanvas writes for Apply Resize. */
function writtenPatch(blob: Blob, format: ExportFormat, quality: number, key: string, thumb: Blob, w: number, h: number) {
  const mime = blob.type || `image/${format}`;
  return {
    originalKey: key,
    byteSize: blob.size,
    mimeType: mime,
    encodeQuality:
      format === "png" ? (quality < 100 ? quality : undefined) : mime !== "image/png" ? quality : undefined,
    origWidth: w,
    origHeight: h,
    workingWidth: w,
    workingHeight: h,
    thumbBlob: thumb,
  } satisfies Partial<PhotoEntry>;
}


/** The summary over the rows, once a run has ended, in this order. */
const ROW_COUNT = {
  resized: "batch.resize.count.resized",
  kept: "batch.resize.count.kept",
  skipped: "batch.resize.count.skipped",
  failed: "batch.resize.count.failed",
} as const;

/** A kept row's note: why, and — with a target — whether the kept file is over it. */
function keptNote(bytes: number, l: BatchResizeLook): string {
  const limit = underBytes(l);
  return limit !== null && l.underKB !== null && bytes > limit
    ? t("batch.resize.note.keptOver", { limit: l.underKB })
    : t("batch.resize.note.kept");
}

function lookLabel(l: BatchResizeLook): string {
  const size =
    l.size === null
      ? t("batch.resize.look.same")
      : l.fit === "long"
        ? t("batch.resize.look.long", { px: l.size })
        : `${l.size}`;
  return l.format === "keep" ? size : t("batch.resize.look.format", { size, format: l.format.toUpperCase() });
}

export function ResizeBatchPanel({ photos, activePhotoId, setPhotos, stampToolRef, flushToCanvas, syncState }: Props) {
  const t = useT();
  const { exceptionIds, groups, hasExceptions, group: editing } = useBatchGroups(photos, activePhotoId);
  const looks = useBatchResizeStore((s) => s.looks);
  const setLook = useBatchResizeStore((s) => s.setLook);
  const look = looks[editing];

  const runningRef = useRef(false);
  const stopRef = useRef(false);
  const [running, setRunning] = useState(false);
  /** The last run's photo count and whether Stop ended it. */
  const [ran, setRan] = useState({ total: 0, stopped: false });
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [rows, setRows] = useState<ResizeRow[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const run = useCallback(async () => {
    if (photos.length === 0 || runningRef.current) return;
    runningRef.current = true;
    stopRef.current = false;
    setRunning(true);
    setErrorMsg(null);
    setRows([]);
    setRan({ total: photos.length, stopped: false });
    setProgress({ done: 0, total: photos.length });
    const all = useBatchResizeStore.getState().looks;
    const lookOf = (id: string) => all[groupOf(exceptionIds, id)];
    const out: ResizeRow[] = [];
    // True only when Stop actually left a photo out. Stop pressed while the
    // last photo is still encoding lets it finish: that run is complete.
    let cut = false;
    const report = (row: ResizeRow) => {
      out.push(row);
      setRows([...out]);
      setProgress({ done: out.length, total: photos.length });
    };

    try {
      const mod = await import("stamp_tool");
      await mod.default();

      // First pass: every photo NOT on the canvas, from its stored original.
      for (const photo of photos.filter((p) => p.id !== activePhotoId)) {
        if (stopRef.current) {
          cut = true;
          break;
        }
        const l = lookOf(photo.id);
        const base = { id: photo.id, name: photo.name, before: photo.byteSize, after: null, limit: underBytes(l) };
        if (photo.mimeType === "image/svg+xml") {
          report({ ...base, status: "skipped", unchanged: true, note: t("batch.note.svg") });
          continue;
        }
        try {
          const original = await getOriginal(photo.originalKey);
          if (!original) {
            report({ ...base, status: "failed", note: t("batch.note.unreadable") });
            continue;
          }
          const file = new File([original.bytes], original.name, { type: original.mimeType });
          const decoded = await makeWorkingCopy(file, FULL_RESOLUTION);
          const src = new Uint8Array(decoded.pixels.buffer, decoded.pixels.byteOffset, decoded.pixels.byteLength);
          const target = resizeTarget(decoded.width, decoded.height, l);
          const pixels =
            target.width === decoded.width && target.height === decoded.height
              ? src
              : mod.resize_pixels_filter(src, decoded.width, decoded.height, target.width, target.height, LANCZOS3);
          const format = resolveFormat(l, formatFromMime(photo.mimeType));
          const enc = await encodeLook(pixels, target.width, target.height, format, l);
          if (photo.byteSize > 0 && enc.blob.size > photo.byteSize) {
            report({ ...base, after: enc.blob.size, status: "kept", note: keptNote(photo.byteSize, l) });
            continue;
          }
          const mime = enc.blob.type || `image/${format}`;
          const stem = photo.name.replace(/\.[^.]+$/, "");
          const newFile = new File([enc.blob], `${stem}${extFromMime(mime)}`, { type: mime });
          const [newKey, thumb] = await Promise.all([
            putOriginal(newFile, target.width, target.height),
            makeThumbnailFromPixels(pixels, target.width, target.height, mod.resize_pixels),
          ]);
          const format_ = formatFromMime(mime) ?? format;
          setPhotos((prev) =>
            prev.map((x) =>
              x.id !== photo.id ? x : { ...x, ...writtenPatch(enc.blob, format_, enc.quality, newKey, thumb, target.width, target.height) },
            ),
          );
          void deleteReplacedOriginal({
            oldKey: photo.originalKey,
            newKey,
            photoId: photo.id,
            photos: useGalleryStore.getState().photos,
            extraRoots: collectExtraRoots(),
          });
          report({
            ...base,
            after: enc.blob.size,
            status: "resized",
            note: l.underKB !== null && !enc.fits ? t("batch.resize.note.missed", { limit: l.underKB }) : undefined,
            out: { width: target.width, height: target.height, mime },
          });
        } catch (err) {
          console.error("Batch resize: failed on", photo.name, err);
          report({ ...base, status: "failed", note: err instanceof Error ? errorText(err) : t("batch.note.failed") });
        }
      }

      // Second pass: the photo on the canvas, through the engine (one undo).
      const active = photos.find((p) => p.id === activePhotoId);
      const tool = stampToolRef.current;
      if (active && tool && stopRef.current) cut = true;
      else if (active && tool) {
        const l = lookOf(active.id);
        const base = { id: active.id, name: active.name, before: active.byteSize, after: null, limit: underBytes(l) };
        try {
          const b = await tool.export_bounds();
          const docW = await tool.width();
          const docH = await tool.height();
          const bounds =
            b && b.length >= 4 ? { x: b[0]!, y: b[1]!, width: b[2]!, height: b[3]! } : { x: 0, y: 0, width: docW, height: docH };
          // The size comes from what is ON the canvas (it may hold unsaved
          // edits). The stored size only answers one question: would the
          // target need pixels the working copy no longer has?
          const want = resizeTarget(bounds.width, bounds.height, l);
          const fromStored = resizeTarget(active.origWidth, active.origHeight, l);
          if (active.mimeType === "image/svg+xml") {
            report({ ...base, status: "skipped", unchanged: true, note: t("batch.note.svg") });
          } else if (fromStored.width > bounds.width || fromStored.height > bounds.height) {
            // The stored original is bigger than the canvas's working copy and
            // the target needs those pixels. Writing from the canvas would
            // shrink it; from the original would leave the canvas stale.
            report({
              ...base,
              status: "skipped",
              note: t("batch.resize.note.workingSize", { size: `${bounds.width}×${bounds.height}` }),
            });
          } else {
            const resized = want.width !== bounds.width || want.height !== bounds.height;
            if (resized) {
              const doc = documentSizeForPhoto({ w: docW, h: docH }, bounds, { w: want.width, h: want.height });
              await tool.resize_with_filter(doc.w, doc.h, LANCZOS3);
            }
            const cap = await tool.capture_composite_excluding_background();
            const { rgba: pixels, width: tw, height: th } = cap;
            cap.free();
            const format = resolveFormat(l, formatFromMime(active.mimeType));
            const enc = await encodeLook(pixels, tw, th, format, l);
            if (active.byteSize > 0 && enc.blob.size > active.byteSize) {
              if (resized) await tool.undo();
              report({ ...base, after: enc.blob.size, status: "kept", note: keptNote(active.byteSize, l) });
            } else {
              const mime = enc.blob.type || `image/${format}`;
              const stem = active.name.replace(/\.[^.]+$/, "");
              const newFile = new File([enc.blob], `${stem}${extFromMime(mime)}`, { type: mime });
              const [newKey, thumb] = await Promise.all([
                putOriginal(newFile, tw, th),
                makeThumbnailFromPixels(pixels, tw, th, mod.resize_pixels),
              ]);
              const format_ = formatFromMime(mime) ?? format;
              setPhotos((prev) =>
                prev.map((x) =>
                  x.id !== active.id ? x : { ...x, ...writtenPatch(enc.blob, format_, enc.quality, newKey, thumb, tw, th) },
                ),
              );
              void deleteReplacedOriginal({
                oldKey: active.originalKey,
                newKey,
                photoId: active.id,
                photos: useGalleryStore.getState().photos,
                extraRoots: collectExtraRoots(),
              });
              report({
                ...base,
                after: enc.blob.size,
                status: "resized",
                note: l.underKB !== null && !enc.fits ? t("batch.resize.note.missed", { limit: l.underKB }) : undefined,
                out: { width: tw, height: th, mime },
              });
            }
            flushToCanvas();
            syncState();
          }
        } catch (err) {
          console.error("Batch resize: failed on the open photo", err);
          report({ ...base, status: "failed", note: err instanceof Error ? errorText(err) : t("batch.note.failed") });
        }
      }

      const resized = out.filter((r) => r.status === "resized").length;
      const kept = out.filter((r) => r.status === "kept").length;
      if (cut) {
        setRan({ total: photos.length, stopped: true });
        toast.warning(t("toast.batch.resizeStopped", { done: out.length, total: photos.length, count: resized }));
      } else {
        const outcome = batchOutcome("resize", resized, photos.length);
        (outcome.ok ? toast.success : toast.warning)(
          // A kept photo was not resized, so this is always the partial message.
          kept > 0
            ? t("toast.batch.resizeKept", { done: resized, total: photos.length, failed: photos.length - resized, count: kept })
            : outcome.text,
        );
      }
    } catch (err) {
      console.error("Batch resize: fatal error", err);
      setErrorMsg(t("batch.error"));
      toast.error(batchFailed("resize"));
    } finally {
      runningRef.current = false;
      setRunning(false);
    }
  }, [photos, exceptionIds, activePhotoId, setPhotos, stampToolRef, flushToCanvas, syncState, t]);

  const buttonLabel = running
    ? t("batch.resize.running", { photo: Math.min(progress.done + 1, progress.total), total: progress.total })
    : hasExceptions
      ? t("batch.resize.applyGroups", {
          groups: (["main", "exceptions"] as const)
            .filter((g) => groups[g].length > 0)
            .map((g) => t("batch.resize.applyGroup", { photos: groups[g].length, look: lookLabel(looks[g]) }))
            .join(" · "),
        })
      : t("batch.resize.applyAll", { look: lookLabel(look) });

  const summary =
    running || rows.length === 0
      ? null
      : [ran.stopped ? t("batch.resize.stopped", { done: rows.length, total: ran.total }) : null, rowCounts(rows, ROW_COUNT)]
          .filter(Boolean)
          .join(" · ");
  // File savings over the same rows, once the run has ended.
  const savings = summary === null ? null : fileSavingsText(fileSavings(rows, ran.total));

  // A fragment in ToolModeToggle's compact ToolPanel (12px between parts):
  // the tile rows as before, Quality an inline row, the two optional numbers
  // as one-line fields (UI Refinement Day 5, docs/06.1 §12.6).
  return (
    <>
      <SectionHeader
        title={t("batch.resize.title")}
        info={t("batch.resize.info")}
      />

      <ControlRow label={t("batch.resize.fit")}>
        {({ labelId }) => (
          <ToolButtonGroup
            aria-labelledby={labelId}
            options={FIT_OPTIONS.map((o) => ({ ...o, label: t(o.label) }))}
            value={look.fit}
            onChange={(fit) => setLook(editing, { fit })}
            columns={2}
          />
        )}
      </ControlRow>

      {/* One slider (the presets rule, 12-10-2026): its left end is Keep (no
          resize), then 1080 · 1600 · 2048 over the track when the panel has
          room; the box takes any width, and 0 there is Keep. */}
      <ControlCluster>
        <KeepOrWidthSlider
          label={t("batch.resize.size")}
          name={t("batch.resize.size.name")}
          value={look.size}
          widths={SIZE_WIDTHS}
          onChange={(size) => setLook(editing, { size })}
        />
      </ControlCluster>

      <ControlRow label={t("batch.resize.format")}>
        {({ labelId }) => (
          <ToolButtonGroup
            aria-labelledby={labelId}
            options={[{ id: "keep", label: t("batch.resize.format.keep") }, ...FORMAT_OPTIONS]}
            value={look.format}
            onChange={(format) => setLook(editing, { format })}
            columns={5}
          />
        )}
      </ControlRow>

      <div className="space-y-2">
        <ControlCluster>
          <SizeSlider
            layout="inline"
            label={t("batch.resize.quality")}
            min={10}
            max={100}
            value={look.quality}
            unit="%"
            onChange={(quality) => setLook(editing, { quality })}
          />
        </ControlCluster>
        <NumberField
          label={t("batch.resize.under")}
          labelPlacement="start"
          className="justify-between"
          inputClassName="ml-auto w-20 flex-none text-right"
          min={1}
          value={look.underKB ?? ""}
          placeholder={t("batch.resize.under.none")}
          onChange={(e) => {
            const n = Math.round(Number(e.target.value));
            setLook(editing, { underKB: e.target.value === "" || !Number.isFinite(n) || n < 1 ? null : n });
          }}
        />
      </div>

      <BatchActionRow scope="both">
        <PanelAction onClick={() => void run()} disabled={running || photos.length === 0}>
          {buttonLabel}
        </PanelAction>
        {running && (
          <PanelAction onClick={() => (stopRef.current = true)}>{t("batch.resize.stop")}</PanelAction>
        )}
      </BatchActionRow>

      <BatchResultList
        label={t("batch.resize.results")}
        summary={summary}
        detail={
          savings && (
            <div data-testid="batch-file-savings" className="space-y-0.5 text-2xs">
              <p className="text-theme-foreground tabular-nums">
                <RichText
                  text={
                    savings.head
                      ? t("batch.resize.savings", { savings: savings.head })
                      : t("batch.resize.savings.none")
                  }
                  tags={{ label: (text) => <span className="text-theme-muted-foreground">{text}</span> }}
                />
              </p>
              {savings.notes && <p className="text-theme-muted-foreground tabular-nums">{savings.notes}</p>}
            </div>
          )
        }
        rows={rows.map((r) => ({
          id: r.id,
          name: r.name,
          status: r.status,
          value:
            r.status === "resized" && r.after !== null
              ? `${kb(r.before)} → ${kb(r.after)}`
              : r.status === "kept"
                ? t("batch.resize.row.kept", { size: kb(r.before) })
                : t(`batch.resize.row.${r.status}`),
          lines: (
            <>
              {/* The exact bytes the savings line adds up, for the specs. */}
              <span hidden data-bytes-before={r.before} data-bytes-after={r.after ?? undefined} />
              {r.out && (
                <span
                  className="text-theme-muted-foreground"
                  data-width={r.out.width}
                  data-height={r.out.height}
                  data-mime={r.out.mime}
                >
                  {`${r.out.width}×${r.out.height} ${(formatFromMime(r.out.mime) ?? "").toUpperCase()}`}
                </span>
              )}
              {r.note && <span className="text-theme-muted-foreground">{r.note}</span>}
            </>
          ),
        }))}
      />

      {errorMsg && <ErrorNote>{errorMsg}</ErrorNote>}
    </>
  );
}
