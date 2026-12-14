// Export › "Under N KB" (Night 1, web optimization) — the dialog row's wiring,
// kept out of AppShell. The row is components/ExportSizeLimit.tsx; the search
// is lib/exportUnderLimit.ts.
//
// `prepare` is the plain download (useCanvasActions.exportAsInner) split in
// two so the dialog can MEASURE before it downloads: the same capture, by the
// same canvas-background rule, encoded by the same `encodeRgba` at the same
// 1..100 quality scale, with the same camera info written in. `download`
// writes the blob the search chose, as it is — no second encode.
//
// Neither writes to the engine, History or the stored images: a capture is a
// read, the original is read only for its camera info, and the bytes go only
// to a download link.
import { useCallback, useRef } from "react";
import type { useCloneStamp } from "@/hooks/useCloneStamp";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { getOriginal } from "@/lib/dexie/originalsAdapter";
import { readExifTiff } from "@/lib/exif";
import { cameraInfoForReencoded, carriesSourceTiff, type CameraInfo } from "@/lib/exif/cameraInfo";
import { EXT, encodeRgba, extFromMime, includeCanvasInExport, type ExportFormat } from "@/lib/exportImage";
import { compareBaselineKey } from "@/lib/compareBaseline";
import { revokeObjectUrlLater } from "@/lib/revokeObjectUrlLater";
import { activateSubTool } from "@/features/tools/activateSubTool";
import { subToolByKey } from "@/features/tools/toolGroups";
import type { ExportSizeLimitWiring } from "@/components/ExportSizeLimit";

export function useExportSizeLimit({
  stamp,
  exportFormat,
  quality,
  exportCanvasBackground,
  canvasBgTransparent,
  exportDims,
  stem,
  close,
}: {
  stamp: ReturnType<typeof useCloneStamp>;
  exportFormat: ExportFormat;
  quality: number;
  exportCanvasBackground: boolean;
  canvasBgTransparent: boolean;
  /** The dialog's predicted output size — part of the search key. */
  exportDims: { width: number; height: number };
  /** The dialog's file-name field, sanitized. */
  stem: () => string;
  close: () => void;
}): ExportSizeLimitWiring {
  const photos = useGalleryStore((s) => s.photos);
  const activePhotoId = useGalleryStore((s) => s.activePhotoId);
  const revision = useGalleryStore((s) => s.documentRevision);

  // The camera info source is read once per photo, not once per encode.
  const sourceTiffCache = useRef<{ key: string; tiff: Uint8Array<ArrayBuffer> | null } | null>(null);

  const prepare = useCallback(
    async (choice: CameraInfo) => {
      const tool = stamp.toolRef.current;
      if (!tool) return null;
      const entry = photos.find((p) => p.id === activePhotoId) ?? null;
      const format = exportFormat;
      // ATOMIC CAPTURE (ADR-024): pixels and the size that describes them in
      // one call, once per search — every encode below reuses them.
      const cap = includeCanvasInExport({ exportCanvasBackground, format, canvasBgTransparent })
        ? await tool.capture_composite()
        : await tool.capture_composite_excluding_background();
      const { rgba, width, height } = cap;
      cap.free();

      let sourceTiff: Uint8Array<ArrayBuffer> | null = null;
      if (entry && carriesSourceTiff(choice, format)) {
        const key = compareBaselineKey(entry) ?? "";
        if (sourceTiffCache.current?.key !== key) {
          const orig = await getOriginal(key);
          sourceTiffCache.current = { key, tiff: orig ? readExifTiff(new Uint8Array(orig.bytes), orig.mimeType) : null };
        }
        sourceTiff = sourceTiffCache.current.tiff;
      }

      return {
        width,
        height,
        // A copy per encode: the worker path detaches what it is given.
        encode: (q: number) => encodeRgba(rgba.slice(), width, height, format, q / 100),
        // Camera info for the format the bytes ARE (an AVIF the browser wrote
        // as PNG carries none), at the size they were encoded at.
        finalize: async (blob: Blob, actual: ExportFormat) =>
          new Blob(
            [cameraInfoForReencoded(new Uint8Array(await blob.arrayBuffer()), actual, choice, sourceTiff, width, height)],
            { type: blob.type },
          ),
      };
    },
    [stamp, exportFormat, photos, activePhotoId, exportCanvasBackground, canvasBgTransparent],
  );

  const download = useCallback(
    (blob: Blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      // Named for the bytes (an AVIF written as PNG lands as .png).
      a.download = `${stem()}${extFromMime(blob.type) || EXT[exportFormat]}`;
      close();
      a.click();
      revokeObjectUrlLater(url);
    },
    [stem, close, exportFormat],
  );

  const onResize = useCallback(() => {
    close();
    const compress = subToolByKey("enhance/compress");
    if (compress) activateSubTool(compress);
  }, [close]);

  return {
    format: exportFormat,
    maxQuality: quality,
    docKey: `${activePhotoId}:${revision}:${exportDims.width}x${exportDims.height}:${exportCanvasBackground}:${canvasBgTransparent}`,
    prepare,
    onResize,
    download,
  };
}
