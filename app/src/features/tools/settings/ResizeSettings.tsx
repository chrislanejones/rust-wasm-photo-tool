import { usePublishPanelActions } from "@/features/tools/panelActions";
// ===== FILE: app/src/features/tools/settings/ResizeSettings.tsx =====
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { Scaling, FileArchive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PanelFoot } from "@/components/ui/panel-action-bar";
import { canEncode } from "@/lib/encodeSupport";
import { DimensionFields, SCALE_PRESETS } from "@/components/DimensionFields";
import { SizeSlider } from "@/components/ui/size-slider";
import { useScaleBaseline } from "@/hooks/useScaleBaseline";
import { SectionHeader } from "@/components/ui/section-header";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getImageWeight, googleImageLimitBytes, type ImageWeight } from "@/lib/webPerf";
import { setPreviewedWeight } from "@/lib/previewedWeight";
import { formatFromMime, type ExportFormat } from "@/lib/exportImage";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { ControlRow } from "@/components/ui/control-row";
import { SelectField } from "@/components/ui/select-field";
import { ControlCluster, ToolPanel } from "@/components/ui/tool-panel";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { ActionTile } from "@/components/ui/action-tile";
import { WeightMeter } from "@/components/ui/weight-meter";
import { KB, MB } from "@/lib/format";

/** Resampling method → Rust filter code (see `resize_with_filter`). */
const FILTER_CODE = {
  lanczos3: 3,
  "catmull-rom": 2,
  nearest: 0,
} as const;

type ResampleMethod = keyof typeof FILTER_CODE;

const METHOD_LABELS: Record<ResampleMethod, string> = {
  lanczos3: "Lanczos3",
  "catmull-rom": "Catmull-Rom",
  nearest: "Nearest",
};

/** What each kernel is FOR — a tooltip, since the label alone does not say. */
const METHOD_TITLES: Record<ResampleMethod, string> = {
  lanczos3: "Sharpest. The best downscale, and the default.",
  "catmull-rom": "Slightly softer than Lanczos3, a little faster.",
  nearest: "Hard pixel edges. For pixel art and flat colour.",
};

/** The four quick values above the Quality track — the same preset row Paint's
 *  Opacity and Hardness use. 100 is not among them; see the SizeSlider below. */
const QUALITY_PRESETS = [50, 70, 80, 90] as const;

/** The preview row, WebP first: it is what shows a photo's real savings. */
const PREVIEW_FORMATS: readonly ExportFormat[] = ["webp", "jpeg", "png", "avif"];

const FORMAT_LABELS: Record<ExportFormat, string> = {
  png: "PNG",
  jpeg: "JPEG",
  webp: "WebP",
  avif: "AVIF",
};

/** Encode the pending output exactly as Apply would; resolves its real size. */
export type MeasureApply = (req: {
  w: number;
  h: number;
  filter: number;
  exportFormat: ExportFormat;
  quality: number;
  keepSourceEncoding: boolean;
  format?: ExportFormat;
}) => Promise<{ bytes: number; kept: boolean } | null>;

interface ResizeSettingsProps {
  disabled: boolean;
  imageWidth: number;
  imageHeight: number;
  /** Current on-disk size of the active photo, in bytes (PageSpeed score). */
  currentByteSize: number;
  /** Current file's MIME type — feeds the PSI next-gen-format audit. */
  currentMime?: string;
  /** Immutable size at upload, in bytes — the performance-gain baseline. */
  originalByteSize: number;
  /** Quality the current file was last lossy-encoded at; undefined when
   *  unknown (an untouched upload) or lossless. */
  currentEncodeQuality?: number;
  activePhotoId: string | null;
  quality: number;
  /** Committed engine value, distinct from the slider draft. */
  appliedQuality: number;
  onQualityChange: (q: number) => void;
  /** Fired on slider RELEASE — commits the quality as one undo step.
   *  ADR-031: `onQualityChange` is the live draft and records nothing. */
  onQualityCommit: (q: number) => void;
  /** Commit everything pending (size, format, quality). */
  /** Resolves `true` when the stored file changed. */
  onResize: (w: number, h: number, filter: number) => Promise<boolean> | void;
  /** Apply Resize: the same Rust resample, re-encoded in the photo's OWN format
   *  at full quality — the dimensions change and nothing else does. */
  onResizeOnly: (w: number, h: number, filter: number) => Promise<boolean> | void;
  measureApply?: MeasureApply;
  exportFormat: ExportFormat;
  onExportFormatChange: (f: ExportFormat) => void;
  compressProgress: { completed: number; total: number };
}

// The two one-click buttons, a Shrink icon each (12-01-2026; they were one ⚡
// Auto that filled both sliders and waited for Apply). The gallery's Compress
// Image(s) rules (useAutoCompress), and each applies at once, as the gallery's
// button does. Scale row, Resize Image: fit within 2500 px a side, never
// larger than the photo, quality untouched. Quality row, Compress Image: the
// same size, plus quality from 75 stepping down to 50 until the encode at that
// size passes Google's limit (the readout's own line), measured, not estimated.
const AUTO_MAX_SIDE = 2500;
const AUTO_QUALITIES = [75, 70, 65, 60, 55, 50] as const;

/** Decimal units (#204): 1 KB = 1,000 bytes. */
function kb(bytes: number): string {
  return bytes >= MB ? `${(bytes / MB).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / KB))} KB`;
}

export function ResizeSettings({
  disabled,
  imageWidth,
  imageHeight,
  currentByteSize,
  currentMime,
  originalByteSize,
  currentEncodeQuality,
  activePhotoId,
  quality,
  appliedQuality,
  onQualityChange,
  onResize,
  onResizeOnly,
  measureApply,
  exportFormat,
  onExportFormatChange,
}: ResizeSettingsProps) {
  const [width, setWidth] = useState(String(imageWidth));
  const [height, setHeight] = useState(String(imageHeight));
  const [lockAspect, setLockAspect] = useState(true);
  const [method, setMethod] = useState<ResampleMethod>("lanczos3");
  // Sub-mode lives in the tool store (like Paint's brushMode) so the command
  // palette's registry-derived `mode.compress.*` entries can deep-link to a
  // sub-mode. Was panel-local useState before Session 2.1.

  // Whether the browser can really encode the chosen format. `undefined` until
  // the one-pixel probe resolves — the note simply stays hidden until then
  // rather than flashing a wrong answer.
  const [avifOk, setAvifOk] = useState<boolean | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void canEncode("image/avif").then((ok) => {
      if (live) setAvifOk(ok);
    });
    return () => {
      live = false;
    };
  }, []);

  // The format that will actually be written. Chrome answers an AVIF request
  // with PNG (silently — see lib/encodeSupport.ts), so every number derived
  // from "the chosen format" has to be derived from this instead.
  const effectiveFormat: ExportFormat =
    exportFormat === "avif" && avifOk === false ? "png" : exportFormat;

  // A quiet line under the picker. Information, not a warning.
  const avifUnsupported = exportFormat === "avif" && avifOk === false;

  // The fields follow the photo's size. The compression BASELINE follows only
  // the photo: re-seeding it on a size change made "Apply Resize" quietly
  // drop a quality change that was still pending.
  useEffect(() => {
    setWidth(String(imageWidth));
    setHeight(String(imageHeight));
  }, [imageWidth, imageHeight, activePhotoId]);

  const handleWidthChange = useCallback(
    (val: string) => {
      setWidth(val);
      const w = parseInt(val, 10);
      if (!isNaN(w) && w > 0 && lockAspect && imageWidth > 0) {
        setHeight(String(Math.round((w / imageWidth) * imageHeight)));
      }
    },
    [lockAspect, imageWidth, imageHeight],
  );

  const handleHeightChange = useCallback(
    (val: string) => {
      setHeight(val);
      const h = parseInt(val, 10);
      if (!isNaN(h) && h > 0 && lockAspect && imageHeight > 0) {
        setWidth(String(Math.round((h / imageHeight) * imageWidth)));
      }
    },
    [lockAspect, imageHeight, imageWidth],
  );

  // ── Width percent slider ──
  // Derived from the width field (typing a width moves the slider). Dragging
  // sets BOTH width and height proportionally from the panel-open dimensions
  // — percent is inherently proportional (like Squoosh presets), regardless
  // of the Lock Aspect toggle.
  const widthPercent =
    imageWidth > 0 && parseInt(width, 10) > 0
      ? Math.round((parseInt(width, 10) / imageWidth) * 100)
      : 100;

  // Scale writes both sides at once; Escape on Scale puts both back (12-12).
  const { setBoth, restoreBaseline } = useScaleBaseline(width, height, setWidth, setHeight);
  const handlePercentChange = useCallback(
    (pct: number) => {
      setBoth(
        String(Math.max(1, Math.round((imageWidth * pct) / 100))),
        String(Math.max(1, Math.round((imageHeight * pct) / 100))),
      );
    },
    [imageWidth, imageHeight, setBoth],
  );

  const w = parseInt(width, 10);
  const h = parseInt(height, 10);
  const dimsValid = w > 0 && h > 0;
  const newW = dimsValid ? w : imageWidth;
  const newH = dimsValid ? h : imageHeight;
  const dimensionsChanged = dimsValid && (w !== imageWidth || h !== imageHeight);

  // Pending = size or QUALITY. The format row is a PREVIEW (10-07): it shows
  // what the photo would weigh as each format, WebP lit by default, and the
  // format itself is chosen at export — so picking one is never a change to
  // apply. Method is the resample kernel only. Quality has no undo step of
  // its own any more; Apply records it.
  const qualityChanged = quality !== appliedQuality;
  const compressionChanged = qualityChanged;
  const pending = dimensionsChanged || compressionChanged;

  const applyLabel = dimensionsChanged
    ? compressionChanged
      ? "Apply Resize & Compression"
      : "Apply Resize"
    : compressionChanged
      ? "Apply Compression"
      : "Apply";

  const [applying, setApplying] = useState(false);
  const handleApply = async () => {
    if (disabled || !pending || applying) return;
    setApplying(true);
    try {
      const filter = FILTER_CODE[method];
      if (!compressionChanged) {
        await onResizeOnly(newW, newH, filter);
        return;
      }
      await onResize(newW, newH, filter);
    } finally {
      setApplying(false);
    }
  };

  const autoFit = Math.min(1, AUTO_MAX_SIDE / Math.max(1, imageWidth), AUTO_MAX_SIDE / Math.max(1, imageHeight));
  const autoW = Math.max(1, Math.round(imageWidth * autoFit));
  const autoH = Math.max(1, Math.round(imageHeight * autoFit));

  // ── Google PageSpeed preview ────────────────────────────────────────────
  // What the photo would weigh delivered as the previewed format at the
  // pending size and quality: MEASURED by encoding it (`measureApply`), with
  // the formula estimate shown as "≈" until the measurement lands.
  const relativeQuality = Math.round((quality * 100) / (currentEncodeQuality ?? 100));
  // Kept with its photo: until the new photo's weight lands after a switch, the
  // old one must not be shown (or published to the status bar) as its size.
  const [weighed, setWeighed] = useState<{ photoId: string | null; weight: ImageWeight } | null>(null);
  const weight = weighed?.photoId === activePhotoId ? weighed.weight : null;
  useEffect(() => {
    let alive = true;
    void getImageWeight({
      curW: imageWidth,
      curH: imageHeight,
      curBytes: currentByteSize,
      origBytes: originalByteSize,
      newW,
      newH,
      relativeQuality: effectiveFormat === "png" ? 100 : relativeQuality,
      curMime: currentMime,
      newFormat: effectiveFormat,
    }).then((r) => {
      if (alive) setWeighed({ photoId: activePhotoId, weight: r });
    });
    return () => {
      alive = false;
    };
  }, [activePhotoId, imageWidth, imageHeight, currentByteSize, currentMime, originalByteSize, newW, newH, relativeQuality, effectiveFormat]);

  // With no quality change pending, the button is Apply Resize, which keeps
  // the photo's own format AT ITS OWN QUALITY. Measuring that case at the
  // slider's quality showed one size and wrote another (10-27).
  const keepSourceEncoding = !compressionChanged && formatFromMime(currentMime ?? "") === effectiveFormat;
  const [measured, setMeasured] = useState<{ key: string; bytes: number } | null>(null);
  /** The key of a measurement that failed or came back empty: the readout
   *  falls back to the estimate for it rather than waiting forever. */
  const [measureFailed, setMeasureFailed] = useState<string | null>(null);
  const measureKey = `${activePhotoId}:${currentByteSize}:${newW}x${newH}:${method}:${effectiveFormat}:${quality}:${keepSourceEncoding}`;
  useEffect(() => {
    if (disabled || !measureApply || currentByteSize <= 0) return;
    let alive = true;
    const t = window.setTimeout(() => {
      void measureApply({
        w: newW,
        h: newH,
        filter: FILTER_CODE[method],
        exportFormat: effectiveFormat,
        quality,
        keepSourceEncoding,
        format: effectiveFormat,
      })
        .then((m) => {
          if (alive && m) setMeasured({ key: measureKey, bytes: m.bytes });
          else if (alive) setMeasureFailed(measureKey);
        })
        .catch(() => {
          if (alive) setMeasureFailed(measureKey);
        });
    }, 350);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- measureKey carries every input
  }, [disabled, measureKey, measureApply]);

  const isMeasured = measured?.key === measureKey;
  const bytes = isMeasured && measured ? measured.bytes : (weight?.projectedBytes ?? 0);
  const limitBytes = weight?.limitBytes ?? 0;
  const known = currentByteSize > 0 && weight !== null;
  // A PNG re-encoded below Quality 100 is COLOR-REDUCED, and what that saves
  // depends on the picture: a flat logo shrinks a lot, a photo hardly. The
  // formula cannot see the picture, so its "≈" is the LOSSLESS size, and it
  // showed for the ~350 ms until the measurement landed (10-27 leftover).
  // There the readout is a skeleton until the measured number is in (the
  // async grammar's Loading), and falls back to the "≈" estimate only if the
  // measurement fails, so it never waits forever (11-23-2026).
  const pngReduces = effectiveFormat === "png" && !keepSourceEncoding && quality < 100;
  const awaitingMeasure =
    known && pngReduces && !isMeasured && !!measureApply && !disabled && measureFailed !== measureKey;
  const shown = known && !awaitingMeasure;
  const pass = shown && bytes <= limitBytes;
  const usedPct = shown && limitBytes > 0 ? (bytes / limitBytes) * 100 : 0;
  const meterStatus = awaitingMeasure ? "loading" : shown ? "ready" : "unknown";
  const gain = shown && originalByteSize > 0 ? Math.round((1 - bytes / originalByteSize) * 100) : 0;
  const approx = isMeasured ? "" : "≈ ";
  const weightText = `${approx}${kb(bytes)}`;
  // The status bar prints this same text while the panel is open, so one photo
  // never shows two sizes: "… KB" until there is a number. A layout effect:
  // both change in the same frame.
  const publishWeight = !disabled && activePhotoId !== null && currentByteSize > 0;
  useLayoutEffect(() => {
    setPreviewedWeight(publishWeight ? { photoId: activePhotoId, text: shown ? weightText : null } : null);
  }, [publishWeight, activePhotoId, shown, weightText]);
  useLayoutEffect(() => () => setPreviewedWeight(null), []);

  const [autoBusy, setAutoBusy] = useState(false);
  const autoResizes = autoW !== imageWidth || autoH !== imageHeight;
  const runResizeImage = async () => {
    if (autoBusy || disabled || !autoResizes) return;
    setWidth(String(autoW));
    setHeight(String(autoH));
    setAutoBusy(true);
    try {
      await onResizeOnly(autoW, autoH, FILTER_CODE[method]);
    } finally {
      setAutoBusy(false);
    }
  };
  // Compress Image's quality pick lands through the parent (`quality` is its
  // draft), and the Apply handler reads quality from the render it came from.
  // So it applies one render later, once the prop carries the pick: calling it
  // straight after `onQualityChange` would compress at the OLD quality.
  const [compressAt, setCompressAt] = useState<number | null>(null);
  useEffect(() => {
    if (compressAt === null || quality !== compressAt) return;
    setCompressAt(null);
    setAutoBusy(true);
    void Promise.resolve(onResize(autoW, autoH, FILTER_CODE[method])).finally(() => setAutoBusy(false));
  }, [compressAt, quality, onResize, autoW, autoH, method]);
  const runCompressImage = async () => {
    if (autoBusy || disabled || imageWidth <= 0) return;
    setWidth(String(autoW));
    setHeight(String(autoH));
    // PNG is lossless: quality changes nothing there, so it is size only.
    if (effectiveFormat === "png" || currentByteSize <= 0) {
      if (!autoResizes) return;
      setAutoBusy(true);
      try {
        await onResizeOnly(autoW, autoH, FILTER_CODE[method]);
      } finally {
        setAutoBusy(false);
      }
      return;
    }
    let pick: number = AUTO_QUALITIES[0];
    if (measureApply) {
      setAutoBusy(true);
      try {
        const limit = googleImageLimitBytes(autoW, autoH);
        pick = AUTO_QUALITIES[AUTO_QUALITIES.length - 1];
        for (const q of AUTO_QUALITIES) {
          const m = await measureApply({
            w: autoW,
            h: autoH,
            filter: FILTER_CODE[method],
            exportFormat: effectiveFormat,
            quality: q,
            keepSourceEncoding: false,
            format: effectiveFormat,
          }).catch(() => null);
          if (m && m.bytes <= limit) {
            pick = q;
            break;
          }
        }
      } finally {
        setAutoBusy(false);
      }
    }
    onQualityChange(pick);
    setCompressAt(pick);
  };
  // The two one-click buttons. Their names say what they do and that they
  // do it NOW — the sliders above wait for Apply; these do not.
  const resizeNowLabel = "Resize Image: fit within 2500 px a side, applied now";
  const compressNowLabel = "Compress Image: size and quality that pass Google's limit, applied now";
  const resizeNowOff = disabled || autoBusy || !autoResizes;
  const compressNowOff = disabled || autoBusy || imageWidth <= 0;

  // The canvas menu's one-click Resize Image / Compress Image
  // (panelActions.ts): these very handlers, gated where the buttons are.
  usePublishPanelActions("enhance/compress", [
    {
      id: "resize",
      label: "Resize Image",
      disabledReason: autoBusy ? "Working…" : disabled ? "No image" : !autoResizes ? "Already within 2500 px" : undefined,
      run: () => void runResizeImage(),
    },
    {
      id: "compress",
      label: "Compress Image",
      disabledReason: autoBusy ? "Working…" : disabled || imageWidth <= 0 ? "No image" : undefined,
      run: () => void runCompressImage(),
    },
  ]);

  return (
    // In the Tools body this column grows to the body's height while Apply
    // (the PanelFoot below) has room to sit at the foot: styles.css "Commit
    // at the foot" does that for every panel's commit, so nothing here says
    // how tall it is.
    <div>
      {/* Size, then the two sliders on one aligned grid, the kernel in ONE
          section, then the format preview and its two meters, the one-click
          pair, and Apply. Adaptive (UI Refinement Day 6, 12-09-2026): a short
          body keeps Day 1's compact rows; a taller one stacks each slider
          under its label and value, its quick values over the track (the
          presets rule, 12-10-2026), and opens Resampling when it is
          comfortable. The same controls at every height, and every one
          reachable with at most that one section opened. */}
      <ToolPanel density="adaptive">
        <SectionHeader
          title="Resize & Compress"
          info="Width and height are the new pixel size; the lock keeps the photo's shape, and Scale sizes both sides by percent. Quality is relative to the quality the photo is stored at now — lower is smaller. Nothing is saved, and nothing lands in History, until you press Apply. Resize Image and Compress Image are different: each applies at once, as the gallery's Compress Image does. Resampling holds the method; the quick values sit over Scale and Quality in a tall window."
        />
        <DimensionFields
          compact
          withScale={false}
          width={width}
          height={height}
          widthPercent={widthPercent}
          lockAspect={lockAspect}
          disabled={disabled}
          onWidthChange={handleWidthChange}
          onHeightChange={handleHeightChange}
          onPercentChange={handlePercentChange}
          onToggleLock={() => setLockAspect((v) => !v)}
        />
        <ControlCluster>
          {/* The edited dot + reset are W/H's (per-photo, §9): Scale is the
              row that reads them as one number. */}
          <SizeSlider
            layout="inline"
            label="Scale"
            value={widthPercent}
            onChange={handlePercentChange}
            restoreBaseline={restoreBaseline}
            presets={SCALE_PRESETS}
            variant="numbers"
            min={10}
            max={100}
            unit="%"
            disabled={disabled}
            edited={{
              isEdited: dimensionsChanged,
              onReset: () => {
                setWidth(String(imageWidth));
                setHeight(String(imageHeight));
              },
              disabled,
            }}
          />
          {/* Presets map to TRACK POSITIONS; `SizeSlider` maps both ways. No
              onCommit: releasing the slider records nothing; Apply does. The
              value box takes any whole 10–100, 100 included (the track's
              last preset is 90). */}
          <SizeSlider
            layout="inline"
            label="Quality"
            labelInfo="Lower is smaller. Relative to the quality the photo is stored at now. Type any value from 10 to 100 in the box."
            value={quality}
            onChange={onQualityChange}
            presets={QUALITY_PRESETS}
            variant="numbers"
            min={10}
            max={100}
            unit="%"
            disabled={disabled}
            edited={{
              isEdited: qualityChanged,
              onReset: () => onQualityChange(appliedQuality),
              disabled,
            }}
          />
        </ControlCluster>

        {/* Named for what is inside, never "Advanced" (CollapsibleSection).
            Shut, it still says which kernel the next resize uses. Its state
            is this panel's: closing it resets nothing. */}
        <CollapsibleSection
          density="compact"
          // Open by default only when the body is tall (comfortable): there
          // the open section still leaves the meters, the tiles and Apply in
          // view. Shut in a short or middling window; the summary names the
          // method either way, and a click is remembered.
          autoOpen="comfortable"
          label="Resampling"
          summary={METHOD_LABELS[method]}
          info="Method is how pixels are resampled when the size changes: Lanczos3 is sharpest, Catmull-Rom is slightly softer and faster, Nearest keeps hard pixel edges for pixel art. It is never a change on its own — it is the kernel the next resize uses."
        >
          {/* The same dropdown as Text › Font Family (`SelectField`). Never
              disabled. The word sits right on its dropdown (2px). */}
          <ControlRow label="Method" className="space-y-0.5">
            {({ labelId }) => (
              <SelectField
                aria-labelledby={labelId}
                value={method}
                onChange={(e) => setMethod(e.target.value as ResampleMethod)}
              >
                {(Object.keys(METHOD_LABELS) as ResampleMethod[]).map((m) => (
                  <option key={m} value={m} title={METHOD_TITLES[m]}>
                    {METHOD_LABELS[m]}
                  </option>
                ))}
              </SelectField>
            )}
          </ControlRow>
        </CollapsibleSection>

        <div className="space-y-3" data-testid="pagespeed-box">
          <ControlRow
            label="Format preview"
            info="A preview, not a conversion: it shows what the photo would weigh as each format. Apply keeps this photo's own format. WebP and AVIF are smallest for photos, JPEG works everywhere, PNG is lossless and largest. The Export dialog opens on the format you pick here."
            reason={avifUnsupported ? "This browser can't encode AVIF — it would save as PNG." : undefined}
          >
            {({ labelId, reasonId }) => (
              <ToolButtonGroup<ExportFormat>
                aria-labelledby={labelId}
                aria-describedby={reasonId}
                columns={4}
                value={exportFormat}
                onChange={onExportFormatChange}
                options={PREVIEW_FORMATS.map((f) => ({
                  id: f,
                  label: FORMAT_LABELS[f],
                  disabled: f === "avif" && avifOk === false,
                }))}
              />
            )}
          </ControlRow>
          {/* TWO meters, always drawn, at every density (UI Refinement Day 6,
              12-09-2026, restoring the pre-12-09 pair; Day 1 had folded the
              second into words). They measure different things, so each has
              its own fraction, color rule and name:
                1. Image weight — the previewed bytes over Google's limit for
                   this size. Pass / Over in words and color.
                2. Than upload — the SAVING against the immutable upload size
                   (originalByteSize), the meaning the old second bar had.
                   Green from a 50% saving, amber for any smaller saving, red
                   when nothing is saved; a file that grows fills the track
                   red by how much it grew and says "bigger" (the old bar drew
                   it empty, which read as "no data"). The 50% line is this
                   app's own rule of thumb, not a Google threshold.
              Loading and unknown draw two empty neutral tracks, never 0% or
              Pass before the number is in. */}
          <div className="space-y-3" data-testid="image-weight">
            <WeightMeter
              data-testid="weight-meter-limit"
              label="Image weight"
              infoLabel="Google PageSpeed"
              info={`What this photo would weigh as the previewed format at the size and quality above — measured by encoding it ("≈" while it measures; a PNG below Quality 100 waits for the measurement, because how much fewer colors save depends on the picture). Google's image check allows ${known ? kb(limitBytes) : "one byte per six pixels plus 4 KB"} for ${newW}×${newH}; over that, PageSpeed lists it under "Improve image delivery". The bar is that weight against the limit.`}
              status={meterStatus}
              reading={`${weightText} / ${kb(limitBytes)} · ${pass ? "Pass" : "Over"}`}
              fraction={limitBytes > 0 ? bytes / limitBytes : 0}
              tone={pass ? "success" : "destructive"}
              toneText
              meterLabel={`Image weight: ${Math.round(usedPct)}% of Google's limit, ${pass ? "pass" : "over"}`}
              title="Image weight against Google's limit"
            />
            <WeightMeter
              data-testid="weight-meter-upload"
              label="Than upload"
              info="How much smaller (or bigger) the previewed file is than the photo as you uploaded it. The bar is the saving: full would be nothing left. Green from a 50% saving, amber for less, red when the file would not get smaller. A new canvas was never uploaded, so it has nothing to compare with."
              status={originalByteSize > 0 ? meterStatus : "unknown"}
              reading={`${approx}${gain >= 0 ? `${gain}% smaller` : `${-gain}% bigger`}`}
              fraction={Math.abs(gain) / 100}
              tone={gain >= 50 ? "success" : gain > 0 ? "warning" : "destructive"}
              meterLabel={gain >= 0 ? `${gain}% smaller than the upload` : `${-gain}% bigger than the upload`}
              title={gain >= 0 ? "Saving against the upload" : "Growth against the upload"}
              trackProps={{ "data-direction": shown ? (gain >= 0 ? "smaller" : "bigger") : undefined }}
            />
          </div>
        </div>

        {/* The one-click pair, in the SAME stacked action tile Select's All /
            Deselect / Copy use (ToolButton stacked, compact, following the
            panel's density): icon above the words, side by side, equal. They
            apply at once — their names say so — unlike the draft above, which
            waits for Apply. Actions, so never lit. */}
        <div className="grid grid-cols-2 gap-2 [grid-auto-rows:1fr]" role="group" aria-label="Quick actions, applied at once">
          <ActionTile
            compact
            icon={Scaling}
            label="Resize Image"
            aria-label={resizeNowLabel}
            title={resizeNowOff && !disabled && !autoBusy ? "Already within 2500 px" : resizeNowLabel}
            onClick={() => void runResizeImage()}
            disabled={resizeNowOff}
            aria-busy={autoBusy || undefined}
          />
          <ActionTile
            compact
            icon={FileArchive}
            label="Compress Image"
            aria-label={compressNowLabel}
            title={compressNowLabel}
            onClick={() => void runCompressImage()}
            disabled={compressNowOff}
            aria-busy={autoBusy || undefined}
          />
        </div>
      </ToolPanel>

      {/* Apply: the draft's one commit, separate and full width, LAST in the
          DOM. As the panel's foot (PanelFoot, styles.css "Commit at the
          foot") it takes whatever the body has spare, so in a tall panel it
          sits at the card's lower edge, apart from the one-click tiles; in a
          short one there is nothing spare and it follows the meters and the
          tiles, reached by scrolling. No sticky footer, no second scroll
          region. The same rule every panel's commit uses now. */}
      <PanelFoot className="pt-panel">
      <div className="border-t border-theme-sidebar-border pt-panel space-y-2" data-testid="resize-apply-region">
        <Tooltip>
          <TooltipTrigger asChild>
            <div>
              <Button
                size="large"
                onClick={() => void handleApply()}
                disabled={disabled || !pending || applying}
                aria-busy={applying || undefined}
                className="w-full whitespace-nowrap"
              >
                {dimensionsChanged && !compressionChanged ? (
                  <Scaling className="h-4 w-4" />
                ) : (
                  <FileArchive className="h-4 w-4" />
                )}
                {applyLabel}
              </Button>
            </div>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="max-w-[240px] text-center">
            <p className="text-xs">
              {!pending
                ? "Change the size or quality first."
                : dimensionsChanged && !compressionChanged
                  ? "Changes the size only. Saved in this photo's own format and quality."
                  : compressionChanged && !dimensionsChanged
                    ? "Re-saves at the chosen quality, in this photo's own format."
                    : "Changes the size and re-saves at the chosen quality, in this photo's own format."}
            </p>
          </TooltipContent>
        </Tooltip>
      </div>
      </PanelFoot>
    </div>
  );
}
