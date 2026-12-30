// The Resize & Compress panel's two Apply handlers. Moved out of AppShell
// (being dismantled — CLAUDE.md) on 10-07, when both had to change:
//
// 1. The panel shows the PHOTO's size (`export_bounds`), but the handlers
//    compared it with the DOCUMENT's (`stamp.state.width`), which includes the
//    artboard border. On a bordered photo every Apply therefore looked like a
//    resize — a quality-only Apply on 256×256 resized the 276 document to 256
//    and left a 238 px photo. And a real resize passed the typed size to the
//    document, so 128 came out 118. Both now go through `documentSizeForPhoto`.
//
// 2. The save can decline: a re-encode bigger than the stored file is not
//    written (`usePersistActiveCanvas`). That used to be a console line while
//    the panel called the Apply done. It is a toast now, and the handlers
//    return whether the stored file changed so the panel only clears what was
//    actually applied.
import { isPhotoSwitching } from "@/hooks/usePhotoSwitching";
import { useCallback, useEffect, useRef } from "react";
import type { useCloneStamp } from "@/hooks/useCloneStamp";
import type { PhotoBounds } from "@/hooks/usePhotoBounds";
import type { PersistOutcome } from "./usePersistActiveCanvas";
import { documentSizeForPhoto, keptOriginalMessage } from "@/lib/resizeTarget";
import { encodeForApply } from "@/lib/applyEncode";
import { formatFromMime, hasTransparency, type ExportFormat } from "@/lib/exportImage";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { registerResizePhoto } from "@/lib/photoGeometry";
import { toast } from "@/components/ui/sonner";

interface Deps {
  stamp: ReturnType<typeof useCloneStamp>;
  photoBounds: PhotoBounds | null;
  quality: number;
  activePhotoId: string | null;
  persistActiveCanvas: (opts?: { keepSourceEncoding?: boolean; allowGrow?: boolean; format?: ExportFormat }) => Promise<PersistOutcome>;
  setHasBeenModified: (v: boolean) => void;
  setModifiedPhotos: (fn: (prev: Set<string>) => Set<string>) => void;
}

export function useResizeCompress({
  stamp,
  photoBounds,
  quality,
  activePhotoId,
  persistActiveCanvas,
  setHasBeenModified,
  setModifiedPhotos,
}: Deps) {
  const photoW = photoBounds?.width ?? stamp.state.width;
  const photoH = photoBounds?.height ?? stamp.state.height;

  const markModified = useCallback(() => {
    setHasBeenModified(true);
    if (activePhotoId) {
      setModifiedPhotos((prev) => (prev.has(activePhotoId) ? prev : new Set(prev).add(activePhotoId)));
    }
  }, [activePhotoId, setHasBeenModified, setModifiedPhotos]);

  const resizePhotoTo = useCallback(
    (w: number, h: number, filter: number) => {
      const doc = documentSizeForPhoto({ w: stamp.state.width, h: stamp.state.height }, photoBounds, { w, h });
      stamp.resizeWithFilter(doc.w, doc.h, filter);
    },
    [stamp, photoBounds],
  );

  const report = (out: PersistOutcome) => {
    if (out.status === "kept") toast.info(keptOriginalMessage(out.newBytes, out.oldBytes));
  };

  /** Commit size (if it moved) and QUALITY. The photo keeps its own format:
   *  the panel's format row is a preview of what each format would weigh,
   *  and the format is chosen at export (10-07). A PNG has no quality to
   *  re-encode at, so a quality-only Apply on one just records the setting —
   *  it is what a lossy export will use. Resolves `true` when it applied. */
  const applyCompression = useCallback(
    async (w: number, h: number, filter: number): Promise<boolean> => {
      if (isPhotoSwitching()) return false;
      const entry = useGalleryStore.getState().photos.find((p) => p.id === activePhotoId);
      const own = formatFromMime(entry?.mimeType ?? "");
      // A PNG compresses by reducing its colors below quality 100 (10-27).
      // At 100 an untouched PNG has nothing to re-encode, so it only records
      // the setting; one reduced before is re-encoded lossless.
      const compresses = own !== null && (own !== "png" || quality < 100 || entry?.encodeQuality !== undefined);
      const resized = w !== photoW || h !== photoH;
      if (resized) resizePhotoTo(w, h, filter);
      const recordQuality = async () => {
        await stamp.toolRef.current?.push_compress_marker(quality);
        await stamp.syncState();
      };
      if (!compresses && !resized) {
        await recordQuality();
        return true;
      }
      // A resize always writes (see `allowGrow`), so the canvas and the
      // stored file can never disagree about the size.
      const out = await persistActiveCanvas(
        compresses ? { allowGrow: resized, format: own } : { allowGrow: true, keepSourceEncoding: true },
      );
      report(out);
      if (isPhotoSwitching() || useGalleryStore.getState().activePhotoId !== activePhotoId) return false;
      if (out.status === "saved") {
        // The Compress step is recorded only for a compression that landed —
        // an undo step for a file that never changed undoes nothing.
        if (!resized) await recordQuality();
        else {
          // Resize already captured the previous quality in its snapshot.
          await stamp.toolRef.current?.set_export_quality(quality);
          await stamp.syncState();
        }
        markModified();
        return true;
      }
      return false;
    },
    [activePhotoId, photoW, photoH, resizePhotoTo, persistActiveCanvas, stamp, quality, markModified],
  );

  /** Dimensions only, re-saved in the photo's own format and quality. */
  const applyResizeOnly = useCallback(
    async (w: number, h: number, filter: number): Promise<boolean> => {
      if (isPhotoSwitching()) return false;
      if (w < 1 || h < 1 || (w === photoW && h === photoH)) return false;
      resizePhotoTo(w, h, filter);
      markModified();
      const out = await persistActiveCanvas({ keepSourceEncoding: true, allowGrow: true });
      report(out);
      return out.status === "saved";
    },
    [photoW, photoH, resizePhotoTo, persistActiveCanvas, markModified],
  );

  // "Resize to 1920 wide", by voice (docs/19 Day 5): Apply Resize, with the
  // sizes read from the engine now. In "crop to a square and resize to 1080
  // wide" this render's bounds are still the uncropped photo's.
  const resizeSaid = useRef<(w: number, h: number) => Promise<string | null>>(null);
  useEffect(() => {
    resizeSaid.current = async (w, h) => {
      const tool = stamp.toolRef.current;
      if (!tool) return "That isn't available right now";
      const b = await tool.export_bounds();
      const doc = { w: await tool.width(), h: await tool.height() };
      if (isPhotoSwitching()) return "That isn't available right now";
      const box = { x: b[0]!, y: b[1]!, width: b[2]!, height: b[3]! };
      const to = documentSizeForPhoto(doc, box, { w, h });
      stamp.resizeWithFilter(to.w, to.h, 3);
      markModified();
      const out = await persistActiveCanvas({ keepSourceEncoding: true, allowGrow: true });
      return out.status === "saved" ? null : "Resized, but it couldn't be saved — undo and try again";
    };
  });
  useEffect(() => registerResizePhoto(async (w, h) => (await resizeSaid.current?.(w, h)) ?? null), []);

  // ── Measuring what Apply would write ─────────────────────────────────────
  // The panel's Image weight is the byte count of the real pending encode:
  // the composite (cached per document state), resampled with the chosen
  // kernel by the engine's own stateless resample, then `encodeForApply` —
  // the function Apply itself calls. Null when it cannot be measured.
  const capRef = useRef<{ key: string; pixels: Uint8Array; w: number; h: number } | null>(null);
  const revision = useGalleryStore((s) => s.documentRevision);
  const layerRevision = useGalleryStore((s) => s.layerRevision);
  const docKey = `${activePhotoId}:${revision}:${layerRevision}:${stamp.state.undoCount}:${stamp.state.redoCount}:${stamp.state.width}x${stamp.state.height}`;
  const measureApply = useCallback(
    async (req: {
      w: number;
      h: number;
      filter: number;
      exportFormat: ExportFormat;
      quality: number;
      keepSourceEncoding: boolean;
      format?: ExportFormat;
    }): Promise<{ bytes: number; kept: boolean } | null> => {
      const currentRevision = useGalleryStore.getState().documentRevision;
      const isCurrent = () => !isPhotoSwitching() && useGalleryStore.getState().activePhotoId === activePhotoId && useGalleryStore.getState().documentRevision === currentRevision;
      if (!isCurrent()) return null;
      const tool = stamp.toolRef.current;
      const entry = useGalleryStore.getState().photos.find((p) => p.id === activePhotoId);
      if (!tool || !entry || req.w < 1 || req.h < 1) return null;
      // Past ~24 MP the resample + encode is long enough to feel; the
      // formula estimate stays on screen instead.
      if (req.w * req.h > 24_000_000) return null;
      let cap = capRef.current;
      if (!cap || cap.key !== docKey) {
        const c = await tool.capture_composite_excluding_background();
        if (!isCurrent()) { c.free(); return null; }
        cap = { key: docKey, pixels: c.rgba, w: c.width, h: c.height };
        c.free();
        capRef.current = cap;
      }
      let pixels = cap.pixels;
      let { w, h } = req;
      // No size change asked for: weigh the picture as it is. Stretching it to
      // `req` would weigh a file nobody gets while the panel's size is still
      // catching up with an edit.
      if (w === photoW && h === photoH) ({ w, h } = cap);
      if (w !== cap.w || h !== cap.h) {
        const mod = await import("stamp_tool");
        await mod.default();
        pixels = mod.resize_pixels_filter(cap.pixels, cap.w, cap.h, w, h, req.filter);
        if (pixels.length !== w * h * 4) return null;
      }
      // Previewing a non-PNG photo as PNG is an export preview, and export
      // writes PNG lossless; only a PNG photo's own Compress reduces colors.
      const own = formatFromMime(entry.mimeType ?? "");
      const exportOnlyPng = req.format === "png" && own !== "png";
      // Apply saves a JPEG photo with see-through pixels as WebP
      // (usePersistActiveCanvas), so that is the file to weigh.
      const format = req.format === "jpeg" && own === "jpeg" && hasTransparency(pixels) ? "webp" : req.format;
      const r = await encodeForApply(pixels, w, h, {
        entry,
        exportFormat: req.exportFormat,
        quality: exportOnlyPng ? 100 : req.quality,
        keepSourceEncoding: req.keepSourceEncoding,
        format,
      });
      // Mirrors `allowGrow`: only a same-size re-encode can be declined.
      if (!isCurrent()) return null;
      return { bytes: r.blob.size, kept: r.kept && req.w === photoW && req.h === photoH };
    },
    [stamp, activePhotoId, docKey, photoW, photoH],
  );

  return { applyCompression, applyResizeOnly, measureApply };
}
