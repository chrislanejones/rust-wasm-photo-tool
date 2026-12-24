// Canvas viewport + single-image export/clipboard/histogram actions, extracted
// verbatim from AppShell (stage 2). Everything routes through the WASM `stamp`
// handle; the export path also needs the active format/quality (passed in),
// reads the camera-info choice from Preferences at export time, and reads the
// gallery photos/active id from useGalleryStore.
import { useCallback, useEffect } from "react";
import type { useCloneStamp } from "@/hooks/useCloneStamp";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useViewStore, ZOOM_MAX_PERCENT, ZOOM_MIN_PERCENT } from "@/stores/useViewStore";
import { useToolStore } from "@/stores/useToolStore";
import { toast } from "@/components/ui/sonner";
import { t } from "@/lib/i18n";
import { dropSuperseded, isSuperseded } from "@/lib/engine/superseded";
import { getOriginal } from "@/lib/dexie/originalsAdapter";
import { readExifTiff } from "@/lib/exif";
import { cameraInfoForReencoded, cameraInfoOf, carriesSourceTiff } from "@/lib/exif/cameraInfo";
import { readPreferences } from "@/lib/preferences";
import { EXT, encodeRgba, extFromMime, includeCanvasInExport } from "@/lib/exportImage";
import type { ExportFormat } from "@/lib/exportImage";
import { compareBaselineKey } from "@/lib/compareBaseline";
import { defaultExportStem } from "@/lib/exportFileName";
import type { ExportRecipe } from "@/lib/exportRecipes";
import { applyRecipe } from "@/lib/applyRecipe";
import { revokeObjectUrlLater } from "@/lib/revokeObjectUrlLater";

export function useCanvasActions({
  stamp,
  exportFormat,
  quality,
  exportCanvasBackground,
  canvasBgTransparent,
}: {
  stamp: ReturnType<typeof useCloneStamp>;
  exportFormat: ExportFormat;
  quality: number;
  /** Settings → General → "Canvas background on export". Off (default) ⇒
   *  leave the artboard's backing "Background" layer out of the exported/
   *  copied pixels — see `get_image_data_excluding_background` in Rust. */
  exportCanvasBackground: boolean;
  /** The backing fill is the "transparent" swatch. With a format that has no
   *  alpha there is then nothing to include — see `includeCanvasInExport`. */
  canvasBgTransparent: boolean;
}) {
  const photos = useGalleryStore((s) => s.photos);
  const activePhotoId = useGalleryStore((s) => s.activePhotoId);

  // Histogram bins straight from Rust (`calculate_histogram` over the composite
  // buffer) — replaces HistogramView's old per-resample canvas sampling loop.
  // ADR-024 a10. Hot by CALLER, not by name — `HistogramView.sample()` runs it
  // inside a `requestAnimationFrame` retry loop, and it is a full composite
  // pass (measured: 1024 bins over 11,182,080 samples). That is why it sits in
  // category C despite the discrete-sounding name.
  //
  // Awaiting it forces `sample()` and the retry loop to await too — see
  // `HistogramView`, where `if (sample())` on a Promise would be permanently
  // true and stop the loop on its first attempt, leaving the histogram frozen
  // at whatever it had.
  const getHistogram = useCallback(async (): Promise<Uint32Array | null> => {
    const tool = stamp.toolRef.current;
    return tool ? await tool.calculate_histogram() : null;
  }, [stamp]);

  const handleZoomIn = useCallback(() => {
    stamp.toolRef.current?.adjust_zoom(1);
    stamp.syncState();
  }, [stamp]);

  const handleZoomOut = useCallback(() => {
    stamp.toolRef.current?.adjust_zoom(-1);
    stamp.syncState();
  }, [stamp]);

  // Alt+0: the photo back home — 100% AND no pan. Zoom alone left a photo
  // dragged aside with the hand where it was (Night 10-24).
  const handleZoomReset = useCallback(() => {
    stamp.toolRef.current?.set_zoom(1.0);
    stamp.syncState();
    useViewStore.getState().resetPan();
  }, [stamp]);

  // Zoom to a percentage (voice's "zoom to 150"): the engine's set_zoom, as
  // Alt+0 uses, without moving the pan. Registered in the view store so the
  // caller needs no editor handle. Batch shows its own view (useBatchZoom),
  // whose zoom this engine call would not move.
  useEffect(() => {
    const zoomTo = (percent: number) => {
      if (useToolStore.getState().activeTool === "emoji") return false;
      const tool = stamp.toolRef.current;
      if (!tool) return false;
      const p = Math.max(ZOOM_MIN_PERCENT, Math.min(ZOOM_MAX_PERCENT, percent));
      tool.set_zoom(p / 100);
      stamp.syncState();
      return true;
    };
    useViewStore.setState({ zoomTo });
    return () => {
      if (useViewStore.getState().zoomTo === zoomTo) useViewStore.setState({ zoomTo: null });
    };
  }, [stamp]);

  const handleCopyToClipboard = useCallback(async () => {
    const tool = stamp.toolRef.current;
    if (!tool) {
      toast.error(t("toast.copy.noImage"));
      return;
    }
    try {
      // NO FLATTEN HERE. This used to call `flatten_text_annotations()` on the
      // LIVE engine before reading the pixels, on the belief that overlays had
      // to be baked in or the clipboard image would miss them.
      //
      // They do not. `export_png()` and `get_image_data_excluding_background()`
      // both go through `composite_layers`, and `render_layer` draws each
      // layer's `shape_annotations` and `text_annotations` as it composites —
      // the single-layer fast path is gated on `layer_has_no_overlays` for
      // exactly that reason (src/layer.rs:200). The overlays were always in the
      // output. The flatten only changed where they lived.
      //
      // Why remove it, stated carefully, because the obvious version of this
      // paragraph is WRONG and was written here before QC checked it.
      //
      // Reading the Rust says this should push a "Flatten" snapshot into the
      // undo history on every Copy and turn live text into pixels
      // (`flatten_text_annotations` calls `snap("Flatten")`, then `mem::take`s
      // both overlay lists). QC measured the shipped app and NEITHER happens:
      // the history reads Add Text / Text Shadow / Current State, and the
      // annotation is still selectable afterwards.
      //
      // WHY it was inert is still unexplained, and an earlier version of this
      // comment guessed wrong, so the guess is recorded as retracted rather
      // than replaced. It said "it reports the ACTIVE layer only, and the text
      // generally is not on it". The first half is true; the second is false —
      // `add_text_annotation` pushes onto `self.layers[self.active]`
      // (src/annotations.rs), so text lands on the active layer by default, and
      // QC confirmed the active layer was Photo with the text on it. Do not
      // reach for that explanation again; it has been checked and it is wrong.
      //
      // ⚠️ THE MID-EDIT CASE IS SAFE BY ACCIDENT, NOT BY DESIGN. The composite
      // deliberately SKIPS the annotation currently being edited
      // (`if editing_text_id == Some(a.id) { continue; }`, src/layer.rs:136,
      // and :129 for shapes), while the deleted flatten baked it in. So a Copy
      // reached with `editing_text_id` set would silently omit that text from
      // the clipboard — the one case where removing the flatten genuinely
      // changes output.
      //
      // It is currently unreachable, verified in a browser 2026-08-08 on both
      // routes: the export dialog COMMITS the text when clicked (canvas ink
      // 0 → 333, editor closes, so `editing_text_id` is already clear), and
      // `Ctrl+Shift+C` returns early while an input/textarea/contentEditable
      // has focus (useKeyboardShortcuts.ts). Neither is a guarantee about this
      // function. **Any new path into Copy must not be able to run while a text
      // or shape annotation is being edited** — if one can, restore a flatten
      // on a throwaway clone rather than on the live engine.
      //
      // So this is not removing a live defect. It is removing a mutation from a
      // READ path that happens to be inert today and is one active-layer change
      // away from not being. A copy must not be able to write to the document,
      // and the only reason it currently doesn't is an accident of which layer
      // is selected.
      //
      // A text-loss bug WAS reported here on 2026-08-08 and does NOT reproduce
      // on v7.75 (three attempts, plus shapes and Export). The build it was
      // found on carried uncommitted mid-refactor `port.ts`, and no commit
      // since touches this path. Treat that report as unexplained, not as the
      // thing this change fixes.
      //
      // `exportImage.ts` still does this and should get the same treatment —
      // it is a separate path with its own callers, so it is a separate change.
      let blob: Blob;
      // PNG carries alpha, so this always resolves to `exportCanvasBackground`
      // itself — routed through the shared rule anyway so the copy path cannot
      // drift from the download path if the clipboard format ever changes.
      if (
        includeCanvasInExport({
          exportCanvasBackground,
          format: "png",
          canvasBgTransparent,
        })
      ) {
        // Important: `tool.export_png()` returns a Uint8Array view into wasm
        // memory. Passing `.buffer` to Blob() would include the entire wasm
        // heap, not just the PNG slice — the resulting blob is huge and the
        // clipboard write fails. Copy the slice into a fresh ArrayBuffer
        // (detached from wasm memory) before handing it to Blob.
        // ADR-024 Stage 3.5 (a8). NOTE for whoever turns the worker on: this
        // introduces an `await` into the branch that previously reached
        // `navigator.clipboard.write` synchronously. Today it is a microtask so
        // transient user activation is intact; behind the worker it is a real
        // round trip, and strict browsers can drop the activation. The OTHER
        // branch below already awaits `encodeRgba` before the same write and
        // works, so the pattern is established — but if Copy ever starts
        // failing silently on Safari, this is the line.
        const pngView = await tool.export_png();
        const pngBytes = new Uint8Array(pngView.length);
        pngBytes.set(pngView);
        blob = new Blob([pngBytes], { type: "image/png" });
      } else {
        // ATOMIC CAPTURE (ADR-024). Was three reads; the crop is
        // content-dependent, so they can disagree, and each getter recomputed
        // the whole composite + bbox + crop on its own.
        const cap = await tool.capture_composite_excluding_background();
        const { rgba, width, height } = cap;
        cap.free();
        blob = await encodeRgba(rgba, width, height, "png", 1);
      }
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      toast.success(t("toast.copy.done"));
    } catch (err) {
      console.error("Copy to clipboard failed:", err);
      const msg = err instanceof Error ? err.message : t("toast.unknownError");
      toast.error(t("toast.copy.failed", { reason: msg }));
    }
  }, [stamp, exportCanvasBackground, canvasBgTransparent]);

  /** Download the active image. `stem` is the export dialog's file-name field
   *  (already sanitized); omitted everywhere else, which keeps the
   *  `<name>-revised` default. `recipe` is the one picked under the name
   *  field (Chris, 11-24-2026): its size, format, quality and camera info
   *  shape this one file. The name stays the field's — the recipe's name
   *  pattern is for a ZIP. Only the dialog passes it, so the shortcut and the
   *  context menu keep the plain download. */
  const exportAsInner = useCallback(async (stem?: string, recipe?: ExportRecipe | null) => {
    const entry = photos.find((p) => p.id === activePhotoId) ?? null;
    const tool = stamp.toolRef.current;
    // Excluding the canvas background crops the export to the photo's own
    // (smaller) bounding box — track the dimensions that were ACTUALLY
    // encoded so the WebP EXIF transplant below declares the right size.
    let exportW = stamp.state.width;
    let exportH = stamp.state.height;
    const format: ExportFormat = recipe?.format ?? exportFormat;
    let blob: Blob | null;
    if (recipe && tool) {
      // The composite as it stands (canvas background or not, by the same
      // rule as below), then the recipe on a copy.
      const cap = includeCanvasInExport({ exportCanvasBackground, format, canvasBgTransparent })
        ? await tool.capture_composite()
        : await tool.capture_composite_excluding_background();
      const { rgba, width, height } = cap;
      cap.free();
      const made = await applyRecipe(rgba, width, height, recipe);
      blob = made.blob;
      exportW = made.width;
      exportH = made.height;
    } else if (
      // THE JPEG BORDER FIX. "Include canvas" + a transparent backing + a
      // format with no alpha would hand the encoder pixels it cannot write,
      // and it fills them with black — a frame the user never saw on screen.
      includeCanvasInExport({
        exportCanvasBackground,
        format: exportFormat,
        canvasBgTransparent,
      })
    ) {
      blob = await stamp.exportBlob(exportFormat, quality / 100);
    } else if (tool) {
      // ATOMIC CAPTURE (ADR-024). This site matters more than the others that
      // share the shape: `exportW`/`exportH` outlive the encode and are stamped
      // into the WebP/JPEG EXIF below. Read separately, a stroke between them
      // could put one state's dimensions in the metadata of another state's
      // pixels — a wrong size recorded in the file itself, which survives
      // export and nothing downstream would question.
      const cap = await tool.capture_composite_excluding_background();
      const { rgba, width, height } = cap;
      cap.free();
      exportW = width;
      exportH = height;
      blob = await encodeRgba(rgba, exportW, exportH, exportFormat, quality / 100);
    } else {
      blob = null;
    }
    if (!blob) return;

    let bytes = new Uint8Array(await blob.arrayBuffer());
    // The canvas export is always freshly re-encoded (and upright), so it
    // carries no EXIF. Camera info (Download dialog / Settings › Security, read
    // NOW so a change made in the dialog a moment ago counts): Keep all and
    // Remove location transplant the true original's EXIF into JPEG/WebP —
    // Orientation reset to 1, and GPS scrubbed for Remove location; Remove all
    // leaves it clean. ADR-108.
    // A recipe that saved its own choice uses it.
    const choice = recipe?.cameraInfo ?? cameraInfoOf(readPreferences());
    let sourceTiff: Uint8Array<ArrayBuffer> | null = null;
    if (entry && carriesSourceTiff(choice, format)) {
      const orig = await getOriginal(compareBaselineKey(entry) ?? "");
      if (orig) sourceTiff = readExifTiff(new Uint8Array(orig.bytes), orig.mimeType);
    }
    bytes = cameraInfoForReencoded(bytes, format, choice, sourceTiff, exportW, exportH);

    const url = URL.createObjectURL(new Blob([bytes], { type: blob.type }));
    const a = document.createElement("a");
    a.href = url;
    // Name the file after the bytes, not the request. `blob.type` is already
    // trusted one line above to type the Blob itself; trusting it here too is
    // what stops an AVIF request — which Chrome silently satisfies with PNG —
    // from landing as a `.avif` file full of PNG. EXT stays as the fallback for
    // the rare blob with no type at all.
    const ext = extFromMime(blob.type) || EXT[format];
    a.download = `${stem ?? defaultExportStem(entry?.name)}${ext}`;
    a.click();
    revokeObjectUrlLater(url);
    // `exportCanvasBackground` is read at the top of this callback and was
    // missing here. Without it the memoized closure kept whichever value was
    // current when it was last rebuilt, so flipping Settings → Layers and
    // Canvas → "Photo only" and pressing Download straight away exported the
    // PREVIOUS setting — the padded canvas when you asked for the photo, or
    // the reverse. It corrected itself as soon as any other dependency moved
    // (switching photos, changing format), which is what made it look
    // intermittent rather than broken. `handleCopyToClipboard` above always
    // had it; only this path did not.
  }, [stamp, exportFormat, quality, photos, activePhotoId, exportCanvasBackground, canvasBgTransparent]);

  // Every caller fires this and forgets (the dialog has already closed), so a
  // failure used to vanish — no file, no word. The Error state says so and
  // offers the way back; a superseded engine read is dropped (Plan C §3).
  const handleExportAs = useCallback(
    async (stem?: string, recipe?: ExportRecipe | null): Promise<void> => {
      try {
        await exportAsInner(stem, recipe);
      } catch (err) {
        if (isSuperseded(err)) return;
        console.error("Download failed", err);
        toast.error(t("toast.download.failed"), {
          action: { label: t("toast.tryAgain"), onClick: () => void exportAsInner(stem, recipe).catch(dropSuperseded) },
        });
      }
    },
    [exportAsInner],
  );

  // Zero-arg wrapper: this is handed straight to `onClick` (context menu) and
  // the keyboard shortcut, and must not mistake a click event for a name.
  const handleExport = useCallback(() => handleExportAs(), [handleExportAs]);

  return {
    getHistogram,
    handleZoomIn,
    handleZoomOut,
    handleZoomReset,
    handleCopyToClipboard,
    handleExport,
    handleExportAs,
  };
}
