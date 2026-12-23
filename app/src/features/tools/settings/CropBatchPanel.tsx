// Batch › Crop — one crop for the Main photos and one for the Exceptions (the
// photos ticked in the gallery, or with "Exception" ticked on the canvas). The
// Main | Exceptions switch above the panel (BatchGroupToggle) picks which crop
// you are editing; ONE pass crops every photo with its own group's settings.
// The mode id is `crop`. Same two-pass shape as the Logo and Text panels: every
// non-active photo is re-encoded and written back to IDB; the active photo goes
// through the live engine so the crop is a normal undo step.
//
// Drag the frame on the preview (BatchCropOverlay) and, on release, that
// framing becomes the one every photo IN THE SAME GROUP follows; frame another
// photo to give it its own. Shift-drag breaks the ratio. Enter runs the pass.
import { batchFailed, batchOutcome } from "@/lib/batchOutcome";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { PanelAction } from "@/components/ui/panel-action-bar";
import { BatchActionRow, KeepOrWidthSlider } from "./BatchParts";
import { ControlCluster } from "@/components/ui/tool-panel";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { SectionHeader } from "@/components/ui/section-header";
import { PlacementGrid } from "@/components/PlacementGrid";
import { ErrorNote, SuccessCallout } from "@/components/ui/status-note";
import { toast } from "@/components/ui/sonner";
import { t } from "@/lib/i18n";
import { getOriginal, putOriginal } from "@/lib/dexie/originalsAdapter";
import { deleteReplacedOriginal } from "@/lib/originalRefs";
import { registerExtraRootProvider } from "@/lib/extraRoots";
import {
  decodeRegion,
  makeThumbnail,
  makeThumbnailFromPixels,
  workingSize,
} from "@/lib/workingCopy";
import {
  BATCH_CROP_RATIOS,
  anchoredCropRect,
  batchCropOutputSize,
  framedCropRect,
  ratioLabel,
  type BatchCropWidth,
} from "@/lib/batchCrop";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { cropTracked, useSvgSourceStore } from "@/stores/useSvgSourceStore";
import { rebaseOnOriginalCrop } from "@/lib/svgPassthrough";
import {
  useBatchCropStore,
  showsOriginalFraming,
  isLiveCrop,
  isPreCrop,
  cropRatioOf,
  framingFor,
  type BatchCropWidthId,
  type HistoryPosition,
} from "@/stores/useBatchCropStore";
import { groupOf } from "@/stores/useBatchGroupStore";
import { useBatchGroups } from "./useBatchGroups";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import type { ImageHorseTool } from "stamp_tool";
import { ControlRow } from "@/components/ui/control-row";
import { CollapsibleSection } from "@/components/ui/collapsible-section";

// Text tiles in one row (UI Refinement Day 5): the ratio IS the label, and
// seven compact tiles take one row instead of two rows of icon tiles.
const RATIO_OPTIONS = BATCH_CROP_RATIOS.map((r) => ({ id: r.id, label: r.label }));

/** Output width. 1080 is the carousel standard (1080×1080, 1080×1350); "Keep"
 *  leaves each crop at its own resolution — same shape, sizes may differ. */
const WIDTH_PRESETS = [1080, 1440] as const;
/** Output width's legal range since it became a slider (12-10-2026): any
 *  width from 16px up to 3072px. The top keeps the tallest ratio (9:16,
 *  3072 × 5461, ~16.8 MP) inside the 24 MP working set Batch Crop is already
 *  measured at (e2e/batch-crop-full-res.spec.ts); 1080 and 1440 stay the
 *  quick values. */
const WIDTH_MIN = 16;
const WIDTH_MAX = 3072;
const widthOf = (id: BatchCropWidthId): BatchCropWidth => (id === "keep" ? null : Number(id));

/** Rust `resize_with_filter` code for Lanczos3 — the Resize panel's best. */
const LANCZOS3 = 3;

interface CropBatchPanelProps {
  photos: PhotoEntry[];
  activePhotoId: string | null;
  setPhotos: React.Dispatch<React.SetStateAction<PhotoEntry[]>>;
  stampToolRef: React.MutableRefObject<ImageHorseTool | null>;
  flushToCanvas: () => void;
  syncState: () => void;
}

export function CropBatchPanel({
  photos,
  activePhotoId,
  setPhotos,
  stampToolRef,
  flushToCanvas,
  syncState,
}: CropBatchPanelProps) {
  // The exceptions ARE the gallery's ticked photos; the switch above the panel
  // picks which group's crop is showing.
  const {
    exceptionIds,
    groups,
    hasExceptions,
    group: editing,
    activeGroup,
  } = useBatchGroups(photos, activePhotoId);
  const looks = useBatchCropStore((s) => s.looks);
  const look = looks[editing];
  const members = groups[editing];
  const custom = look.customRatio;
  const label = ratioLabel(cropRatioOf(look));
  const setRatioId = useBatchCropStore((s) => s.setRatioId);
  const setAnchor = useBatchCropStore((s) => s.setAnchor);
  const setWidthId = useBatchCropStore((s) => s.setWidthId);
  const framing = useBatchCropStore((s) => s.framing);
  const clearFraming = useBatchCropStore((s) => s.clearFraming);
  const setApplyAll = useBatchCropStore((s) => s.setApplyAll);
  const framedCount = members.filter((p) => framing[p.id]).length;

  const runningRef = useRef(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [appliedCount, setAppliedCount] = useState<number | null>(null);

  // Per-photo pre-crop baseline key (same idea as the logo/text panels): every
  // "Apply" crops the ORIGINAL framing, so switching 1:1 → 4:5 and applying
  // again re-crops the whole photo instead of a square that's already lost
  // its sides. Held in useBatchCropStore so the preview frame can tell whether
  // the photo it sits on is still the original.
  //
  // The active photo can't be reset from a baseline — `load_image` only takes
  // pixels at the document's CURRENT size, and a crop changed that size. So we
  // remember how many undo steps our last crop pushed and WHICH history state
  // it left behind (`activeCrop`, by the engine's `history_node`, not the undo
  // count); if that state is still the live one, re-apply rewinds those steps
  // first. Anything else — edited since, undone and edited, or the photo
  // reloaded — and we crop what they see.
  const baselineKeys = () => Object.values(useBatchCropStore.getState().baselines);

  // Baselines live in a store and in no manifest — declared as GC roots,
  // exactly like the logo and text baselines.
  useEffect(() => registerExtraRootProvider(baselineKeys), []);

  /** The gallery as of now — see the identical helper in BatchSettings. */
  const latestPhotos = () => useGalleryStore.getState().photos;

  useEffect(() => {
    if (appliedCount === null) return;
    const t = window.setTimeout(() => setAppliedCount(null), 3000);
    return () => window.clearTimeout(t);
  }, [appliedCount]);

  const sizeNote = (() => {
    const targetWidth = widthOf(look.widthId);
    const n = members.length;
    const [who, verb] = !hasExceptions ? ["Every photo", "s"] : n === 1 ? ["This photo", "s"] : [`These ${n}`, ""];
    if (targetWidth === null) return `${who} keep${verb} ${n === 1 ? "its" : "their"} own resolution at ${label}.`;
    const s = batchCropOutputSize({ width: 1, height: 1 }, cropRatioOf(look), targetWidth);
    return `${who} come${verb} out ${s.width}×${s.height}.`;
  })();

  const widthSummary = (() => {
    const w = widthOf(look.widthId);
    if (w === null) return "Keep";
    const o = batchCropOutputSize({ width: 1, height: 1 }, cropRatioOf(look), w);
    return `${o.width}×${o.height}`;
  })();

  /** Both groups' output, beside the action: one pass crops both, so the
   *  panel never shows only the group being edited. */
  const bothTargets = hasExceptions
    ? (["main", "exceptions"] as const)
        .filter((g) => groups[g].length > 0)
        .map((g) => {
          const w = widthOf(looks[g].widthId);
          const r = cropRatioOf(looks[g]);
          if (w === null) return `${g === "main" ? "Main" : "Exceptions"} ${ratioLabel(r)} at their own size`;
          const o = batchCropOutputSize({ width: 1, height: 1 }, r, w);
          return `${g === "main" ? "Main" : "Exceptions"} ${ratioLabel(r)} ${o.width}×${o.height}`;
        })
        .join(", ") + "."
    : null;

  const applyToAll = useCallback(async () => {
    // Enter can arrive while a pass is still running; the button can't.
    if (photos.length === 0 || runningRef.current) return;
    runningRef.current = true;
    setRunning(true);
    setErrorMsg(null);
    setProgress({ done: 0, total: photos.length });
    const crops = useBatchCropStore.getState();
    // Each photo gets ITS group's look: shape, anchor, width, shared frame.
    const lookOf = (id: string) => {
      const g = groupOf(exceptionIds, id);
      const l = crops.looks[g];
      return { g, l, ratio: cropRatioOf(l), targetWidth: widthOf(l.widthId) };
    };
    // The photo's own frame, else its group's shared one, else the anchor.
    const rectFor = (id: string, w: number, h: number, useFraming: boolean) => {
      const { g, l, ratio } = lookOf(id);
      const f = useFraming ? framingFor(crops, g, id) : undefined;
      return f
        ? framedCropRect(w, h, ratio[0], ratio[1], f)
        : anchoredCropRect(w, h, ratio[0], ratio[1], l.anchor);
    };

    try {
      const { default: init, resize_pixels, encode_png_pixels } = await import(
        "stamp_tool"
      );
      await init();

      let done = 0;
      let succeeded = 0;

      // First pass: every non-active photo, cropped from its stored ORIGINAL
      // at full resolution (the ≤2048 working copy capped "Keep"), scaled +
      // encoded in Rust, written back as the photo's new original. One photo
      // at a time, start to finish: nothing decoded outlives its iteration,
      // so a batch of 24 MP photos holds one region, never all of them.
      const others = photos.filter((p) => p.id !== activePhotoId);
      for (const photo of others) {
        try {
          crops.setBaseline(photo.id, photo.originalKey);
          const baselineKey = useBatchCropStore.getState().baselines[photo.id]!;
          const original = await getOriginal(baselineKey);
          if (!original) {
            done++;
            setProgress({ done, total: photos.length });
            continue;
          }
          const file = new File([original.bytes], original.name, {
            type: original.mimeType,
          });

          // Always the baseline's pixels, so a framing always applies. Only
          // the crop is read out of the decode.
          const { pixels: region, rect, srcWidth, srcHeight } = await decodeRegion(file, (w, h) =>
            rectFor(photo.id, w, h, true),
          );
          const { ratio, targetWidth } = lookOf(photo.id);
          const out = batchCropOutputSize(rect, ratio, targetWidth);
          let pixels = new Uint8Array(region.buffer, region.byteOffset, region.byteLength);
          if (out.width !== rect.width || out.height !== rect.height) {
            pixels = resize_pixels(
              pixels,
              rect.width,
              rect.height,
              out.width,
              out.height,
            );
          }

          const pngBytes = encode_png_pixels(pixels, out.width, out.height);
          const pngBlob = new Blob([pngBytes.buffer as ArrayBuffer], {
            type: "image/png",
          });
          const newName = photo.name.replace(/\.[^.]+$/, "") + ".png";
          const newFile = new File([pngBlob], newName, { type: "image/png" });

          const oldKey = photo.originalKey;
          const [newKey, newThumbCandidate] = await Promise.all([
            putOriginal(newFile, out.width, out.height),
            makeThumbnailFromPixels(
              pixels,
              out.width,
              out.height,
              resize_pixels,
            ),
          ]);
          let newThumb = newThumbCandidate;
          if (newThumb.size < 200) {
            try {
              newThumb = await makeThumbnail(newFile);
            } catch (fallbackErr) {
              console.error("[batch-crop] thumbnail fallback failed", fallbackErr);
            }
          }

          // An SVG's stored original just became this crop — move its
          // vector frame the same way (lib/svgPassthrough).
          // Its frame is measured on the working copy (imageW × imageH), so
          // the full-res rect is scaled onto it; the new base is the size
          // the new original opens at.
          const working = workingSize(out.width, out.height);
          const svg = useSvgSourceStore.getState().sources[photo.id];
          if (svg) {
            const sx = svg.imageW / srcWidth;
            const sy = svg.imageH / srcHeight;
            useSvgSourceStore.getState().setSource(
              photo.id,
              rebaseOnOriginalCrop(
                svg,
                { x: rect.x * sx, y: rect.y * sy, w: rect.width * sx, h: rect.height * sy },
                working.width,
                working.height,
              ),
            );
          }
          // The stored original IS the crop now, so its size is the photo's
          // size (what the gallery shows), like an Apply Resize writes it.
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
                    origWidth: out.width,
                    origHeight: out.height,
                    workingWidth: working.width,
                    workingHeight: working.height,
                  },
            ),
          );
          // Same guard as the logo pass; cropBaselineRef holds the roots.
          void deleteReplacedOriginal({
            oldKey,
            newKey,
            photoId: photo.id,
            photos: latestPhotos(),
            extraRoots: [baselineKey, ...baselineKeys()],
          });
          succeeded++;
        } catch (err) {
          console.error("Bulk-crop: failed on photo", photo.id, err);
        }
        done++;
        setProgress({ done, total: photos.length });
      }

      // Second pass: the active photo, via the live tool so it gets undo.
      const active = photos.find((p) => p.id === activePhotoId);
      if (active) {
        try {
          const tool = stampToolRef.current;
          if (tool) {
            // Where history stands, by identity — see ActiveCrop.
            const position = async (): Promise<HistoryPosition> => ({
              node: await tool.history_node(),
              revision: useGalleryStore.getState().documentRevision,
            });
            const prior = crops.activeCrop[active.id];
            if (prior && isLiveCrop(crops, active.id, await position())) {
              let undone = 0;
              for (let i = 0; i < prior.steps; i++) if (await tool.undo()) undone++;
              // The rewind must land on the state the crop was applied to.
              // If it did not (a step under it was deleted from the History
              // panel), put everything back and crop what is on screen.
              if (!isPreCrop(crops, active.id, await position())) {
                for (let i = 0; i < undone; i++) await tool.redo();
              }
            }
            // Only replay a hand framing on the pixels it was drawn on.
            const onOriginal = showsOriginalFraming(
              useBatchCropStore.getState(),
              active.id,
              active.originalKey,
              await position(),
            );
            const before = await position();
            // Crop the PHOTO, not the padded artboard around it.
            const b = await tool.photo_bounds();
            const [bx, by, bw, bh] =
              b && b.length >= 4
                ? [b[0]!, b[1]!, b[2]!, b[3]!]
                : [0, 0, await tool.width(), await tool.height()];
            const rect = rectFor(active.id, bw, bh, onOriginal);
            const { ratio, targetWidth } = lookOf(active.id);
            const out = batchCropOutputSize(rect, ratio, targetWidth);
            await cropTracked(tool, bx + rect.x, by + rect.y, rect.width, rect.height);
            let steps = 1;
            if (out.width !== rect.width || out.height !== rect.height) {
              tool.resize_with_filter(out.width, out.height, LANCZOS3);
              steps = 2;
            }
            crops.setActiveCrop(active.id, { after: await position(), before, steps });
            flushToCanvas();
            syncState();
            succeeded++;
          }
        } catch (err) {
          console.error("Bulk-crop: failed on active photo", err);
        }
        done++;
        setProgress({ done, total: photos.length });
      }

      setAppliedCount(succeeded);
      const mainLabel = ratioLabel(cropRatioOf(crops.looks.main));
      const exceptionsLabel = ratioLabel(cropRatioOf(crops.looks.exceptions));
      const outcome = batchOutcome("crop", succeeded, photos.length);
      (outcome.ok ? toast.success : toast.warning)(
        hasExceptions
          ? outcome.ok
            ? t("toast.batch.cropGroups", { count: succeeded, main: mainLabel, exceptions: exceptionsLabel })
            : t("toast.batch.cropGroupsSome", {
                done: succeeded,
                total: photos.length,
                count: photos.length - succeeded,
                main: mainLabel,
                exceptions: exceptionsLabel,
              })
          : outcome.ok
            ? t("toast.batch.cropTo", { count: succeeded, ratio: mainLabel })
            : outcome.text,
      );
    } catch (err) {
      console.error("Bulk-crop: fatal error", err);
      setErrorMsg("Something went wrong.");
      toast.error(batchFailed("crop"));
    } finally {
      runningRef.current = false;
      setRunning(false);
    }
  }, [
    photos,
    exceptionIds,
    hasExceptions,
    activePhotoId,
    setPhotos,
    stampToolRef,
    flushToCanvas,
    syncState,
  ]);

  // Enter → Crop All, through the app's own Enter-to-crop shortcut (which
  // already stands aside for text fields and focused buttons).
  useEffect(() => {
    setApplyAll(() => void applyToAll());
    return () => setApplyAll(null);
  }, [applyToAll, setApplyAll]);

  // A fragment in ToolModeToggle's compact ToolPanel (12px between parts).
  return (
    <>
      <SectionHeader
        title="Crop"
        info={
          <>
            Every photo is cropped to the same shape, so a carousel&apos;s
            slides all line up. Need a few to be different? Tick them in the
            gallery (or &ldquo;Exception&rdquo; on the canvas) and give
            Exceptions its own crop. Drag on the preview to frame; let go
            and the rest of that group follows. Hold Shift to break the
            ratio. Enter crops them all, Main and Exceptions in one pass.
          </>
        }
      />
      <ControlRow label="Ratio">
        {({ labelId }) => (
          <>
            <ToolButtonGroup
              compact
              aria-labelledby={labelId}
              options={RATIO_OPTIONS}
              // A Shift-drag's custom shape lights no tile; picking one ends it.
              value={custom ? undefined : look.ratioId}
              onChange={(id) => setRatioId(editing, id)}
              columns="row"
            />
            {custom && (
              <p className="mt-2 text-2xs text-theme-muted-foreground">
                {`Custom ${label}, from a Shift-drag. Pick a ratio to go back.`}
              </p>
            )}
          </>
        )}
      </ControlRow>

      {/* Closed, the summary is the size each photo comes out at. */}
      <CollapsibleSection
        density="compact"
        label="Output width"
        summary={widthSummary}
        info="1080 is the carousel standard (1080×1080, 1080×1350). Keep leaves each crop at its own resolution: the same shape, sizes may differ."
      >
        {/* One slider (the presets rule, 12-10-2026): Keep at its left
            end, 1080 · 1440 over the track in a tall window, any
            width in the box. */}
        <ControlCluster>
          <KeepOrWidthSlider
            label="Width"
            name="Output width"
            value={widthOf(look.widthId)}
            widths={WIDTH_PRESETS}
            min={WIDTH_MIN}
            max={WIDTH_MAX}
            onChange={(w) => setWidthId(editing, w === null ? "keep" : `${w}`)}
          />
        </ControlCluster>
        <p className="text-2xs text-theme-muted-foreground" data-testid="crop-size-note">{sizeNote}</p>
      </CollapsibleSection>

      <PlacementGrid
        layout="inline"
        label="Keep"
        info="Which part of each photo survives the crop — center trims evenly, top keeps the top of a tall photo. Picking one resets any frames you dragged."
        value={look.anchor}
        onChange={(a) => setAnchor(editing, a, members.map((p) => p.id))}
      />

      {framedCount > 0 && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-2xs text-theme-muted-foreground">
            {`${framedCount} of ${members.length} framed by hand`}
            {look.shared && framedCount < members.length ? " · the rest follow the last frame" : ""}
          </span>
          {activePhotoId && activeGroup === editing && framing[activePhotoId] && (
            <Button onClick={() => clearFraming(editing, activePhotoId)}>Reset this frame</Button>
          )}
        </div>
      )}

      <BatchActionRow scope="both" detail={bothTargets}>
        {/* One pass, both groups — the label says what each one gets. */}
        <PanelAction onClick={applyToAll} disabled={running || photos.length === 0}>
          {running
            ? `Processing ${progress.done}/${progress.total}…`
            : hasExceptions
              ? `Crop ${(["main", "exceptions"] as const)
                  .filter((g) => groups[g].length > 0)
                  .map((g) => `${groups[g].length} to ${ratioLabel(cropRatioOf(looks[g]))}`)
                  .join(" · ")}`
              : `Crop All Images to ${label}`}
        </PanelAction>
      </BatchActionRow>

      {appliedCount !== null && !running && (
        <SuccessCallout>
          {`✓ Cropped ${appliedCount} image${appliedCount === 1 ? "" : "s"}`}
        </SuccessCallout>
      )}

      {errorMsg && <ErrorNote>{errorMsg}</ErrorNote>}
    </>
  );
}
