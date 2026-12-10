// Bulk-logo stamper: pick a logo file, then stamp it onto every photo at a
// chosen corner/center with a chosen size + opacity. The active photo's stamp
// goes through the live WASM tool so it gets a normal undo entry; all other
// photos are persisted to IDB irreversibly.
import { batchOutcome } from "@/lib/batchOutcome";
import { StripInfoBatchPanel } from "./StripInfoBatchPanel";
import { useCallback, useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { PanelAction } from "@/components/ui/panel-action-bar";
import { BatchActionRow } from "./BatchParts";
import { SectionHeader } from "@/components/ui/section-header";
import { ToolModeToggle, type ToolMode } from "@/components/ui/tool-mode-toggle";
import { batchToolModes } from "@/features/tools/toolModes";
import { SizeSlider } from "@/components/ui/size-slider";
import { PlacementGrid, type PlacementCell } from "@/components/PlacementGrid";
import { getOriginal, putOriginal } from "@/lib/dexie/originalsAdapter";
import { deleteReplacedOriginal } from "@/lib/originalRefs";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { registerExtraRootProvider } from "@/lib/extraRoots";
import { makeWorkingCopy, makeThumbnail, makeThumbnailFromPixels } from "@/lib/workingCopy";
import { useToolStore, type BatchMode } from "@/stores/useToolStore";
import { AIRenamePanel } from "./AIRenamePanel";
import { RenameBatchPanel } from "./RenameBatchPanel";
import { CropBatchPanel } from "./CropBatchPanel";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import type { ImageHorseTool } from "stamp_tool";
import { toast } from "@/components/ui/sonner";
import { ErrorNote, SuccessCallout } from "@/components/ui/status-note";
import { BatchGroupToggle } from "./BatchGroupToggle";
import { ResizeBatchPanel } from "./ResizeBatchPanel";
import { RedactBatchPanel } from "./RedactBatchPanel";
import { useBatchGroups, useWhoLabel } from "./useBatchGroups";
import { computeOffset } from "./batchStampMath";
import { TextBatchPanel } from "./TextBatchPanel";
import { Button } from "@/components/ui/button";
import { ControlCluster, ToolPanel } from "@/components/ui/tool-panel";

const LOGO_SIZE_PRESETS = [5, 15, 25, 40] as const;

// Batch's tiles come from toolModes.ts, the palette's own list (ids, labels,
// icons), so a new tile is one entry there and none here.
const BATCH_TOOL_MODES = batchToolModes() as readonly ToolMode<BatchMode>[];

// Batch positions now use the shared 9-cell placement grid.
type LogoPosition = PlacementCell;

interface LogoState {
  /** The picked file's name, shown in the loaded row. */
  name: string;
  bitmap: ImageBitmap;
  width: number;
  height: number;
  previewUrl: string;
}

interface BatchSettingsProps {
  photos: PhotoEntry[];
  activePhotoId: string | null;
  setPhotos: React.Dispatch<React.SetStateAction<PhotoEntry[]>>;
  stampToolRef: React.MutableRefObject<ImageHorseTool | null>;
  /** Re-blit the WASM buffer to the live canvas without touching history. */
  flushToCanvas: () => void;
  /** Notify parent that the active photo's history was mutated. */
  syncState: () => void;
}

/**
 * Decode an image file to an ImageBitmap. `createImageBitmap(file)` is
 * unreliable for SVGs (some browsers fail outright), so when the file looks
 * like an SVG we rasterize via an `<img>` element + OffscreenCanvas instead.
 */
async function decodeImageFile(file: File): Promise<ImageBitmap> {
  const isSvg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name);
  if (!isSvg) return createImageBitmap(file);

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.crossOrigin = "anonymous";
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("SVG load failed"));
      i.src = url;
    });
    // SVGs without explicit width/height attributes report 0 — pick a sane default.
    const w = img.naturalWidth > 0 ? img.naturalWidth : 512;
    const h = img.naturalHeight > 0 ? img.naturalHeight : 512;
    const oc = new OffscreenCanvas(w, h);
    const ctx = oc.getContext("2d");
    if (!ctx) throw new Error("OffscreenCanvas 2D ctx unavailable");
    ctx.drawImage(img, 0, 0, w, h);
    return await createImageBitmap(oc);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Decode the full-resolution logo bitmap to raw RGBA pixels once, then hand
 * them to the WASM bilinear resizer for the actual scaling math. This keeps
 * the per-photo work in Rust instead of round-tripping through OffscreenCanvas
 * for every photo.
 */
async function scaleLogoToWidth(
  bitmap: ImageBitmap,
  targetW: number,
  resizePixels: (
    pixels: Uint8Array,
    oldW: number,
    oldH: number,
    newW: number,
    newH: number,
  ) => Uint8Array,
): Promise<{ pixels: Uint8ClampedArray; width: number; height: number }> {
  const aspect = bitmap.height / bitmap.width;
  const w = Math.max(1, Math.floor(targetW));
  const h = Math.max(1, Math.floor(w * aspect));

  // 1) Extract full-res RGBA from the decoded bitmap (this initial decode
  //    is unavoidable in JS — createImageBitmap doesn't give pixel access).
  const srcOc = new OffscreenCanvas(bitmap.width, bitmap.height);
  const srcCtx = srcOc.getContext("2d", { willReadFrequently: true })!;
  srcCtx.drawImage(bitmap, 0, 0);
  const srcData = srcCtx.getImageData(0, 0, bitmap.width, bitmap.height);
  const srcBytes = new Uint8Array(srcData.data.buffer as ArrayBuffer);

  // 2) Scale in Rust.
  const resized = resizePixels(srcBytes, bitmap.width, bitmap.height, w, h);
  const clamped = new Uint8ClampedArray(
    resized.buffer as ArrayBuffer,
    resized.byteOffset,
    resized.byteLength,
  );
  return { pixels: clamped, width: w, height: h };
}

/** The Main | Exceptions switch, then the tool. Logo, Text, Rename and AI
 *  Rename run on the group that is showing; Crop, Strip info, Resize &
 *  Compress and Redact keep settings per group and run both in one pass
 *  (lib/batchScope.ts says which, beside each action).
 *
 *  COMPACT (UI Refinement Day 5, 12-09-2026): the Batch chapter is on the
 *  Day 1 density, 12px between parts, sliders as inline rows in a
 *  `ControlCluster`. docs/06.1-UI-Consistency.md §12.6. */
export function BatchSettings(props: BatchSettingsProps) {
  const { groups, group } = useBatchGroups(props.photos, props.activePhotoId);
  return (
    <ToolPanel density="adaptive" data-panel="batch">
      <BatchGroupToggle photos={props.photos} activePhotoId={props.activePhotoId} />
      <BatchToolPanel {...props} scoped={groups[group]} />
    </ToolPanel>
  );
}

function BatchToolPanel({
  // Every tool below runs on `photos` = the group that is showing. Crop alone
  // takes the whole gallery, because it crops both groups in one pass.
  photos: allPhotos,
  scoped: photos,
  activePhotoId,
  setPhotos,
  stampToolRef,
  flushToCanvas,
  syncState,
}: BatchSettingsProps & { scoped: PhotoEntry[] }) {
  const whoLabel = useWhoLabel();
  const [logo, setLogo] = useState<LogoState | null>(null);
  const [position, setPosition] = useState<LogoPosition>("bottom-right");
  const [sizePercent, setSizePercent] = useState(15);
  const [opacity, setOpacity] = useState(100);
  const [margin, setMargin] = useState(24);
  const [isDragOver, setIsDragOver] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [appliedCount, setAppliedCount] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Per-photo pre-logo baseline key. The first time a logo is applied to a
  // photo we remember its original key here; every subsequent "Apply" composites
  // onto that baseline instead of the already-logo'd result — so re-applying
  // *replaces* the logo rather than stacking a second one on top.
  const logoBaselineRef = useRef<Map<string, string>>(new Map());

  // Publish these baselines as GC roots. They live in a ref and appear in no
  // manifest, so the delete path (app/session/useImageSession.ts) cannot see
  // them the way the repoint call sites below can — collecting one would break
  // re-apply by making a second logo stack instead of replace. Deregisters on
  // unmount, which is correct: an unmounted panel has no live baselines either.
  useEffect(
    () => registerExtraRootProvider(() => logoBaselineRef.current.values()),
    [],
  );

  /** The gallery AS OF NOW, for the delete guard. The `photos` prop is a
   *  render-time snapshot and a batch pass repoints many photos in a loop, so a
   *  reference added part-way through (a duplicate, say) would be invisible to
   *  it — and invisible-to-the-guard means deleted. `getState()` is not a hook
   *  call, so this is safe to call inside the loop. */
  const latestPhotos = () => useGalleryStore.getState().photos;

  // Auto-dismiss the "Applied to N images" confirmation chip after 3s.
  useEffect(() => {
    if (appliedCount === null) return;
    const t = window.setTimeout(() => setAppliedCount(null), 3000);
    return () => window.clearTimeout(t);
  }, [appliedCount]);

  // Clean up the preview blob URL when the logo changes/unmounts.
  useEffect(() => {
    return () => {
      if (logo) {
        URL.revokeObjectURL(logo.previewUrl);
        logo.bitmap.close();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logo?.previewUrl]);

  const handleFile = useCallback(
    async (file: File) => {
      setErrorMsg(null);
      if (!file.type.startsWith("image/")) {
        setErrorMsg("Pick an image file (PNG, JPG, WebP, SVG).");
        return;
      }
      try {
        const bitmap = await decodeImageFile(file);
        const previewUrl = URL.createObjectURL(file);
        setLogo((prev) => {
          if (prev) {
            URL.revokeObjectURL(prev.previewUrl);
            prev.bitmap.close();
          }
          return {
            name: file.name,
            bitmap,
            width: bitmap.width,
            height: bitmap.height,
            previewUrl,
          };
        });
      } catch (err) {
        console.error("Failed to decode logo:", err);
        setErrorMsg("Could not decode that file");
      }
    },
    [],
  );

  const onDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragOver(false);
      const f = e.dataTransfer.files?.[0];
      if (f) void handleFile(f);
    },
    [handleFile],
  );

  const onPickClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const onFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (f) void handleFile(f);
      e.target.value = "";
    },
    [handleFile],
  );

  const clearLogo = useCallback(() => {
    setLogo((prev) => {
      if (prev) {
        URL.revokeObjectURL(prev.previewUrl);
        prev.bitmap.close();
      }
      return null;
    });
  }, []);

  const applyToAll = useCallback(async () => {
    if (!logo) return;
    setRunning(true);
    setErrorMsg(null);
    setProgress({ done: 0, total: photos.length });

    try {
      const { default: init, composite_pixels, resize_pixels, encode_png_pixels } =
        await import("stamp_tool");
      await init();

      const opacity01 = opacity / 100;
      let done = 0;
      let succeeded = 0;

      // First pass: every photo that's NOT the active one — write back to IDB.
      const others = photos.filter((p) => p.id !== activePhotoId);
      for (const photo of others) {
        try {
          // Composite onto the pre-logo baseline so re-applying replaces the
          // previous logo instead of stacking. First apply records the baseline.
          if (!logoBaselineRef.current.has(photo.id)) {
            logoBaselineRef.current.set(photo.id, photo.originalKey);
          }
          const baselineKey = logoBaselineRef.current.get(photo.id)!;
          const original = await getOriginal(baselineKey);
          if (!original) {
            done++;
            setProgress({ done, total: photos.length });
            continue;
          }
          const file = new File([original.bytes], original.name, {
            type: original.mimeType,
          });
          const working = await makeWorkingCopy(file);

          const targetLogoW = Math.max(
            1,
            Math.floor((working.width * sizePercent) / 100),
          );
          const scaled = await scaleLogoToWidth(
            logo.bitmap,
            targetLogoW,
            resize_pixels,
          );
          const { dx, dy } = computeOffset(
            position,
            working.width,
            working.height,
            scaled.width,
            scaled.height,
            margin,
          );

          // Safer byteOffset/byteLength-aware Uint8Array wraps: some platforms
          // return non-zero-offset ImageData buffers, so the bare
          // `new Uint8Array(buffer)` view wouldn't line up with the pixel data.
          const targetBytes = new Uint8Array(
            working.pixels.buffer as ArrayBuffer,
            working.pixels.byteOffset,
            working.pixels.byteLength,
          );
          const srcBytes = new Uint8Array(
            scaled.pixels.buffer as ArrayBuffer,
            scaled.pixels.byteOffset,
            scaled.pixels.byteLength,
          );
          const composited = composite_pixels(
            targetBytes,
            working.width,
            working.height,
            srcBytes,
            scaled.width,
            scaled.height,
            dx,
            dy,
            opacity01,
          );

          // Encode as PNG entirely in Rust — no canvas round-trip.
          const pngBytes = encode_png_pixels(
            composited,
            working.width,
            working.height,
          );
          const pngBlob = new Blob([pngBytes.buffer as ArrayBuffer], {
            type: "image/png",
          });
          const newName = photo.name.replace(/\.[^.]+$/, "") + ".png";
          const newFile = new File([pngBlob], newName, { type: "image/png" });

          // Capture the key we're about to replace so we can prune the
          // stale IDB blob after the new one lands. Preserve the baseline
          // (it's still needed for re-apply runs).
          const oldKey = photo.originalKey;

          // Build the thumbnail directly from the composited RGBA buffer —
          // no need to re-decode the PNG we just encoded.
          const [newKey, newThumbCandidate] = await Promise.all([
            putOriginal(newFile, working.origWidth, working.origHeight),
            makeThumbnailFromPixels(
              composited,
              working.width,
              working.height,
              resize_pixels,
            ),
          ]);

          // Defensive fallback: if the pixel-based thumbnail came back
          // suspiciously empty (encode glitch, transparent buffer, etc.),
          // decode the freshly-encoded PNG instead. Slower but known-good.
          let newThumb = newThumbCandidate;
          if (newThumb.size < 200) {
            console.warn(
              "[batch-logo] thumb from pixels was tiny",
              { id: photo.id, size: newThumb.size },
              "— falling back to PNG decode",
            );
            try {
              newThumb = await makeThumbnail(newFile);
            } catch (fallbackErr) {
              console.error(
                "[batch-logo] thumbnail fallback also failed",
                photo.id,
                fallbackErr,
              );
            }
          }

          setPhotos((prev) =>
            prev.map((x) =>
              x.id !== photo.id
                ? x
                : {
                    ...x,
                    mimeType: "image/png",
                    byteSize: pngBlob.size,
                    originalKey: newKey,
                    thumbBlob: newThumb,
                  },
            ),
          );
          // Prune the blob this photo just left — unless something still
          // points at it. `baselineKey` is passed as an extra root because
          // re-apply needs it and it lives ONLY in logoBaselineRef, so no
          // gallery entry mentions it. The old test compared against that key
          // alone and could delete a blob shared with a duplicated photo.
          void deleteReplacedOriginal({
            oldKey,
            newKey,
            photoId: photo.id,
            photos: latestPhotos(),
            extraRoots: [baselineKey, ...logoBaselineRef.current.values()],
          });
          succeeded++;
        } catch (err) {
          console.error("Bulk-logo: failed on photo", photo.id, err);
        }
        done++;
        setProgress({ done, total: photos.length });
      }

      // Second pass: the active photo, via the live tool so we get an undo entry.
      const active = photos.find((p) => p.id === activePhotoId);
      if (active) {
        try {
          const tool = stampToolRef.current;
          if (tool) {
            // Re-apply replaces: reset the live canvas to the pre-logo baseline
            // before stamping. First apply keeps the current canvas (so any
            // prior edits survive) and just records the baseline.
            if (!logoBaselineRef.current.has(active.id)) {
              logoBaselineRef.current.set(active.id, active.originalKey);
            } else {
              const baselineKey = logoBaselineRef.current.get(active.id)!;
              const original = await getOriginal(baselineKey);
              if (original) {
                const file = new File([original.bytes], original.name, {
                  type: original.mimeType,
                });
                const working = await makeWorkingCopy(file);
                const baseBytes = new Uint8Array(
                  working.pixels.buffer as ArrayBuffer,
                  working.pixels.byteOffset,
                  working.pixels.byteLength,
                );
                tool.load_image(baseBytes);
              }
            }
            // Use the current canvas dimensions so we composite onto exactly
            // what the user sees.
            // Throwaway engine (the one-port allowlist), so these two cannot tear —
            // nothing else can mutate it between them. Ordinary awaits, not a capture;
            // see docs/engine-worker-capture-sweep.md (git history; moved out of the repo 2026-09-17).
            const workW = await tool.width();
            const workH = await tool.height();
            const targetLogoW = Math.max(
              1,
              Math.floor((workW * sizePercent) / 100),
            );
            const scaled = await scaleLogoToWidth(
              logo.bitmap,
              targetLogoW,
              resize_pixels,
            );
            const { dx, dy } = computeOffset(
              position,
              workW,
              workH,
              scaled.width,
              scaled.height,
              margin,
            );
            const srcBytes = new Uint8Array(
              scaled.pixels.buffer as ArrayBuffer,
              scaled.pixels.byteOffset,
              scaled.pixels.byteLength,
            );
            // stamp_pixels pushes a snapshot, giving us undo support.
            tool.stamp_pixels(srcBytes, scaled.width, scaled.height, dx, dy);
            // Re-blit WASM pixels onto the canvas WITHOUT reloading — calling
            // load_image() here would wipe the undo entry we just created.
            // Then sync React state so the history panel + undo button update.
            flushToCanvas();
            syncState();
            succeeded++;
          }
        } catch (err) {
          console.error("Bulk-logo: failed on active photo", err);
        }
        done++;
        setProgress({ done, total: photos.length });
      }

      setAppliedCount(succeeded);
      const outcome = batchOutcome("Logo applied to", succeeded, photos.length);
      (outcome.ok ? toast.success : toast.warning)(outcome.text);
    } catch (err) {
      console.error("Bulk-logo: fatal error", err);
      setErrorMsg("Something went wrong.");
      toast.error("Couldn't apply the logo.");
    } finally {
      setRunning(false);
    }
  }, [
    logo,
    photos,
    activePhotoId,
    sizePercent,
    opacity,
    margin,
    position,
    setPhotos,
    stampToolRef,
    flushToCanvas,
    syncState,
  ]);

  // Store-backed, not local state: the hoisted SubtoolRow, the command palette
  // and hash routing all read this mode through toolModes.ts. While it was a
  // `useState` here none of the three could see it.
  const mode = useToolStore((s) => s.batchMode);
  const setMode = useToolStore((s) => s.setBatchMode);
  // What the pixel-baking panels (Text, Crop) all take.
  const panelProps = { photos, activePhotoId, setPhotos, stampToolRef, flushToCanvas, syncState };

  return (
    // No `showModeRow` — the tiles live in the ToolsSidebar header now; this
    // renders only the active mode's title + body.
    <ToolModeToggle modes={BATCH_TOOL_MODES} activeMode={mode} onModeChange={setMode} density="compact">
      {(m) =>
        m === "text" ? (
        <TextBatchPanel {...panelProps} />
      ) : m === "crop" ? (
        <CropBatchPanel {...panelProps} photos={allPhotos} />
      ) : m === "rename" ? (
        <RenameBatchPanel photos={photos} setPhotos={setPhotos} />
      ) : m === "airename" ? (
        <AIRenamePanel photos={photos} setPhotos={setPhotos} />
      ) : m === "stripinfo" ? (
        <StripInfoBatchPanel photos={allPhotos} activePhotoId={activePhotoId} setPhotos={setPhotos} />
      ) : m === "resize" ? (
        <ResizeBatchPanel {...panelProps} photos={allPhotos} />
      ) : m === "redact" ? (
        <RedactBatchPanel {...panelProps} photos={allPhotos} />
      ) : (
      <>
      <SectionHeader
        title="Logo"
        info="Pick a logo image, choose its placement and size, then apply it to every photo in the group that is showing. Applying again replaces the logo instead of adding a second one. The open photo gets one undo step; the others are written over their stored files."
      />
      {/* Empty: one compact drop target (the dashed outline is functional,
          it marks where a file can land). Loaded: one row in its place. */}
      {!logo ? (
        <div
          role="button"
          tabIndex={0}
          aria-label="Pick a logo image"
          data-testid="logo-drop"
          onClick={onPickClick}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onPickClick();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={onDrop}
          className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-dashed px-3 py-2 transition-colors ${
            isDragOver
              ? "border-theme-primary bg-theme-primary/10"
              : "border-theme-muted-foreground/40 hover:bg-theme-muted/30"
          }`}
        >
          <ImagePlus aria-hidden className="size-4 shrink-0 text-theme-muted-foreground" />
          <span className="min-w-0 text-2xs leading-snug text-theme-muted-foreground">
            Drop a logo or click to pick
            <span className="block">PNG, JPG, WebP, SVG</span>
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-lg bg-bg-tertiary p-1.5" data-testid="logo-loaded">
          <div className="checkerboard flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-sm">
            <img
              src={logo.previewUrl}
              alt="logo preview"
              className="max-h-10 max-w-10 object-contain"
              draggable={false}
            />
          </div>
          <span className="flex min-w-0 flex-1 flex-col text-2xs">
            <span className="truncate text-theme-foreground" title={logo.name}>{logo.name}</span>
            <span className="tabular-nums text-theme-muted-foreground">{logo.width} × {logo.height}</span>
          </span>
          <Button variant="ghost" onClick={onPickClick} className="px-1.5 text-2xs">
            Replace
          </Button>
          <Button variant="ghost" size="tiny" onClick={clearLogo} aria-label="Remove logo" title="Remove logo">
            <X aria-hidden />
          </Button>
        </div>
      )}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,image/svg+xml,.svg"
        className="hidden"
        onChange={onFileInputChange}
      />

      {/* One cluster, the tracks on one edge. Logo size keeps its preset
          steps on the track (5 · 15 · 25 · 40); its unit is the share of each
          photo's width, said in the lightbulb and to a screen reader. */}
      <ControlCluster>
        <SizeSlider
          layout="inline"
          label="Logo size"
          labelInfo="A share of each photo's width, so the logo is the same size relative to every photo. The track steps through 5, 15, 25 and 40%; type any value in the box."
          value={sizePercent}
          onChange={setSizePercent}
          presets={LOGO_SIZE_PRESETS}
          min={1}
          max={100}
          unit="%"
        />
        <SizeSlider
          layout="inline"
          label="Opacity"
          value={opacity}
          onChange={setOpacity}
          min={0}
          max={100}
          unit="%"
        />
        <SizeSlider
          layout="inline"
          label="Margin"
          value={margin}
          onChange={setMargin}
          min={0}
          max={80}
          unit="px"
          disabled={position === "center"}
          reason={position === "center" ? "Centered: no margin." : undefined}
        />
      </ControlCluster>

      <PlacementGrid
        layout="inline"
        label="Placement"
        info="Which corner (or center) of each photo the logo gets stamped onto."
        value={position}
        onChange={setPosition}
      />

      <BatchActionRow
        scope="shown"
        reason={!logo ? "Pick a logo first." : undefined}
      >
        <PanelAction
          onClick={applyToAll}
          disabled={!logo || running || photos.length === 0}
        >
          {running
            ? `Processing ${progress.done}/${progress.total}…`
            : `Apply Logo to ${whoLabel(photos.length)}`}
        </PanelAction>
      </BatchActionRow>

      {appliedCount !== null && !running && (
        <SuccessCallout>
          {`✓ Applied to ${appliedCount} image${appliedCount === 1 ? "" : "s"}`}
        </SuccessCallout>
      )}

      {errorMsg && (
        <ErrorNote>{errorMsg}</ErrorNote>
      )}
      </>
      )
      }
    </ToolModeToggle>
  );
}
