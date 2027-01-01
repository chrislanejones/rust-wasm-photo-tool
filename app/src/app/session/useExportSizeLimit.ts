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
import { useUIStore } from "@/stores/useUIStore";
import { useZipRecipe } from "@/stores/useZipRecipeStore";
import { useExportDimensions } from "./useExportDimensions";
import { getOriginal } from "@/lib/dexie/originalsAdapter";
import { readExifTiff } from "@/lib/exif";
import { cameraInfoForReencoded, carriesSourceTiff, type CameraInfo } from "@/lib/exif/cameraInfo";
import { EXT, encodeRgba, extFromMime, includeCanvasInExport, type ExportFormat } from "@/lib/exportImage";
import { compareBaselineKey } from "@/lib/compareBaseline";
import { revokeObjectUrlLater } from "@/lib/revokeObjectUrlLater";
import { activateSubTool } from "@/features/tools/activateSubTool";
import { subToolByKey } from "@/features/tools/toolGroups";
import type { ExportSizeLimitWiring } from "@/components/ExportSizeLimit";
import type { PrepareResponsiveSet } from "@/lib/responsiveSet";

export function useExportSizeLimit({
  stamp,
  exportFormat,
  quality,
  exportCanvasBackground,
  canvasBgTransparent,
  exportDims,
  stem,
  close,
  dock,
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
  /** The compact layout: Tools is a dock tab there, not a sidebar. */
  dock: boolean;
}): ExportSizeLimitWiring {
  const photos = useGalleryStore((s) => s.photos);
  const activePhotoId = useGalleryStore((s) => s.activePhotoId);
  const revision = useGalleryStore((s) => s.documentRevision);
  const layerRevision = useGalleryStore((s) => s.layerRevision);
  // `documentRevision` moves on a LOAD, not on an edit. Undo and redo still
  // reach the app with the dialog open (Ctrl+Z on a focused button), so the
  // history position and layer changes are part of the key too — or the
  // measured blob of the pre-undo pixels would stay downloadable.
  const { historyNode, undoCount, redoCount } = stamp.state;

  // The size a picked recipe starts from on Selected. Download captures by the
  // recipe's own format (useCanvasActions.exportAsInner), so when that format
  // and the dialog's fall on different sides of the canvas rule (a JPEG recipe
  // can't write a transparent canvas a PNG dialog keeps) the dialog's size is
  // the wrong start. Only then is a second size worked out: the document's, or
  // the photo-only one, which costs a composite and so runs only while Export
  // is open.
  const recipe = useZipRecipe();
  const exportOpen = useUIStore((s) => s.exportDialogOpen);
  const canvasRule = (format: ExportFormat) =>
    includeCanvasInExport({ exportCanvasBackground, format, canvasBgTransparent });
  const recipeOwnSize = recipe !== null && canvasRule(recipe.format) !== canvasRule(exportFormat);
  const recipeDims = useExportDimensions({
    stamp,
    active: exportOpen && recipeOwnSize,
    excludeBackground: recipe !== null && !canvasRule(recipe.format),
  });

  // The camera info source is read once per photo, not once per encode.
  const sourceTiffCache = useRef<{ key: string; tiff: Uint8Array<ArrayBuffer> | null } | null>(null);

  const readSourceTiff = useCallback(async () => {
    const entry = photos.find((p) => p.id === activePhotoId);
    if (!entry) return null;
    const key = compareBaselineKey(entry) ?? "";
    if (sourceTiffCache.current?.key !== key) {
      const orig = await getOriginal(key);
      sourceTiffCache.current = { key, tiff: orig ? readExifTiff(new Uint8Array(orig.bytes), orig.mimeType) : null };
    }
    return sourceTiffCache.current.tiff;
  }, [photos, activePhotoId]);

  const prepare = useCallback(
    async (choice: CameraInfo) => {
      const tool = stamp.toolRef.current;
      if (!tool) return null;
      const format = exportFormat;
      // ATOMIC CAPTURE (ADR-024): pixels and the size that describes them in
      // one call, once per search — every encode below reuses them.
      const cap = includeCanvasInExport({ exportCanvasBackground, format, canvasBgTransparent })
        ? await tool.capture_composite()
        : await tool.capture_composite_excluding_background();
      const { rgba, width, height } = cap;
      cap.free();

      const sourceTiff = carriesSourceTiff(choice, format) ? await readSourceTiff() : null;

      return {
        width,
        height,
        // The capture itself, for Compare's Edited half. Encodes get copies.
        rgba,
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
    [stamp, exportFormat, readSourceTiff, exportCanvasBackground, canvasBgTransparent],
  );

  // Responsive set: ONE capture for every size and format, so they all show
  // the same picture at the same shape. JPEG's canvas rule decides for all: a
  // transparent canvas, which JPEG can't write, is left off every file.
  const prepareSet = useCallback<PrepareResponsiveSet>(
    async (choice) => {
      const tool = stamp.toolRef.current;
      if (!tool) return null;
      const cap = includeCanvasInExport({ exportCanvasBackground, format: "jpeg", canvasBgTransparent })
        ? await tool.capture_composite()
        : await tool.capture_composite_excluding_background();
      const { rgba, width, height } = cap;
      cap.free();
      const sourceTiff = choice === "all" ? null : await readSourceTiff();
      return {
        width,
        height,
        rgba,
        finalize: async (blob, format, w, h) =>
          new Blob(
            [
              cameraInfoForReencoded(
                new Uint8Array(await blob.arrayBuffer()),
                format,
                choice,
                carriesSourceTiff(choice, format) ? sourceTiff : null,
                w,
                h,
              ),
            ],
            { type: blob.type },
          ),
      };
    },
    [stamp, readSourceTiff, exportCanvasBackground, canvasBgTransparent],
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

  // Opens Resize & Compress where it can be seen: activating the sub-tool
  // alone leaves a hidden Tools sidebar (or another dock tab) hidden —
  // usePasteActions' openLayersForPaste reveals it the same way.
  const onResize = useCallback(() => {
    close();
    const compress = subToolByKey("enhance/compress");
    if (!compress) return;
    activateSubTool(compress);
    const ui = useUIStore.getState();
    if (dock) ui.setMasterTab("tools");
    else ui.setShowTools(true);
  }, [close, dock]);

  return {
    format: exportFormat,
    maxQuality: quality,
    docKey: [
      activePhotoId,
      revision,
      historyNode,
      undoCount,
      redoCount,
      layerRevision,
      `${exportDims.width}x${exportDims.height}`,
      exportCanvasBackground,
      canvasBgTransparent,
    ].join(":"),
    prepare,
    prepareSet,
    onResize,
    download,
    size: recipeOwnSize ? recipeDims : exportDims,
  };
}
