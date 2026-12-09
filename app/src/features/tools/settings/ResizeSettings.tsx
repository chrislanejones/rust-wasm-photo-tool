import { usePublishPanelActions } from "@/features/tools/panelActions";
// ===== FILE: app/src/features/tools/settings/ResizeSettings.tsx =====
import { useCallback, useEffect, useState } from "react";
import { Scaling, FileArchive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { canEncode } from "@/lib/encodeSupport";
import { DimensionFields, SCALE_PRESETS } from "@/components/DimensionFields";
import { SizeSlider } from "@/components/ui/size-slider";
import { SectionHeader } from "@/components/ui/section-header";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getImageWeight, googleImageLimitBytes, type ImageWeight } from "@/lib/webPerf";
import { formatFromMime, type ExportFormat } from "@/lib/exportImage";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { ControlRow } from "@/components/ui/control-row";
import { SelectField } from "@/components/ui/select-field";
import { ControlCluster, ToolPanel } from "@/components/ui/tool-panel";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { PresetRow } from "@/components/ui/preset-row";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { PanelAction, PanelActionBar } from "@/components/ui/panel-action-bar";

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

function kb(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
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

  // A quiet line under the picker. Information, not a warning: PNG being large
  // is correct behavior, and the surprise it causes is only that the status
  // bar shows the SOURCE size while a lossless re-encode lands on disk.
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

  const handlePercentChange = useCallback(
    (pct: number) => {
      setWidth(String(Math.max(1, Math.round((imageWidth * pct) / 100))));
      setHeight(String(Math.max(1, Math.round((imageHeight * pct) / 100))));
    },
    [imageWidth, imageHeight],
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
  const [weight, setWeight] = useState<ImageWeight | null>(null);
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
      if (alive) setWeight(r);
    });
    return () => {
      alive = false;
    };
  }, [imageWidth, imageHeight, currentByteSize, currentMime, originalByteSize, newW, newH, relativeQuality, effectiveFormat]);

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
  const gain = shown && originalByteSize > 0 ? Math.round((1 - bytes / originalByteSize) * 100) : 0;
  const approx = isMeasured ? "" : "≈ ";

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
    <div className="flex flex-col h-full">
      {/* Compact density (UI Refinement Day 1, 12-09-2026): size, then the two
          sliders on one aligned grid, the kernel and the quick values in ONE
          collapsed section, then the PageSpeed readout the controls move, the
          one-click pair, and Apply in the footer. Every control is reachable
          with at most that one section opened. */}
      <ToolPanel density="compact" className="flex-1">
        <SectionHeader
          title="Resize & Compress"
          info="Width and height are the new pixel size; the lock keeps the photo's shape, and Scale sizes both sides by percent. Quality is relative to the quality the photo is stored at now — lower is smaller. Nothing is saved, and nothing lands in History, until you press Apply. Resize Image and Compress Image are different: each applies at once, as the gallery's Compress Image does. Method & presets holds the resampling method and the quick values."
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
            presets={SCALE_PRESETS}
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
          label="Method & presets"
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
          {/* The radio group names itself "Scale presets", the words on screen. */}
          <ControlRow label="Scale presets">
            <PresetRow
              label="Scale"
              presets={SCALE_PRESETS}
              value={widthPercent}
              onChange={handlePercentChange}
              unit="%"
              variant="numbers"
              disabled={disabled}
            />
          </ControlRow>
          {/* The radio group names itself "Quality presets", the words on screen. */}
          <ControlRow label="Quality presets">
            <PresetRow
              label="Quality"
              presets={QUALITY_PRESETS}
              value={quality}
              onChange={onQualityChange}
              unit="%"
              variant="numbers"
              disabled={disabled}
            />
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
          {/* ONE meter (12-09-2026; there were two): weight against Google's
              limit. The saving against the upload is the line under it, in
              words. Pass / Over are words too, not only a color. */}
          <div className="space-y-1.5 text-2xs" data-testid="image-weight">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1 text-theme-muted-foreground">
                Image weight
                <InfoTooltip
                  label="Google PageSpeed"
                  info={`What this photo would weigh as the previewed format at the size and quality above — measured by encoding it ("≈" while it measures; a PNG below Quality 100 waits for the measurement, because how much fewer colors save depends on the picture). Google's image check allows ${known ? kb(limitBytes) : "one byte per six pixels plus 4 KB"} for ${newW}×${newH}; over that, PageSpeed lists it under "Improve image delivery".`}
                />
              </span>
              {awaitingMeasure ? (
                <Skeleton variant="line" className="w-28" aria-label="Measuring image weight" />
              ) : (
                <span className={`tabular-nums ${shown ? (pass ? "text-success" : "text-destructive") : ""}`} aria-live="polite">
                  {shown ? `${approx}${kb(bytes)} / ${kb(limitBytes)} · ${pass ? "Pass" : "Over"}` : "—"}
                </span>
              )}
            </div>
            <div
              className="h-1.5 w-full overflow-hidden rounded-full bg-theme-muted"
              role="img"
              aria-label={`Image weight: ${Math.round(usedPct)}% of Google's limit`}
            >
              <div
                className={`h-full transition-all duration-700 ease-out motion-reduce:transition-none ${pass ? "bg-success" : "bg-destructive"}`}
                style={{ width: `${Math.min(100, usedPct)}%` }}
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-theme-muted-foreground">Than upload</span>
              {awaitingMeasure ? (
                <Skeleton variant="line" decorative className="w-20" />
              ) : (
                <span className="tabular-nums text-theme-foreground">
                  {shown ? `${approx}${gain >= 0 ? `${gain}% smaller` : `${-gain}% bigger`}` : "—"}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* The one-click pair (were two icons on the slider rows): the
            gallery's Compress Image rules, each applied at once. */}
        <PanelActionBar layout="halves">
          <PanelAction
            aria-label={resizeNowLabel}
            onClick={() => void runResizeImage()}
            disabled={resizeNowOff}
            aria-busy={autoBusy || undefined}
            className="px-2"
          >
            Resize Image
          </PanelAction>
          <PanelAction
            aria-label={compressNowLabel}
            onClick={() => void runCompressImage()}
            disabled={compressNowOff}
            aria-busy={autoBusy || undefined}
            className="px-2"
          >
            Compress Image
          </PanelAction>
        </PanelActionBar>
      </ToolPanel>

      {/* The commit, on the compact rhythm (12px, as the parts above) and
          STICKY to the bottom of the scrolling body: where the panel fits it
          sits right under the content, exactly as a plain footer would; where
          it doesn't (1280×650, 1024×600, the dock) Apply stays in view and
          the controls scroll beneath it. It wears the card's surface so they
          pass under it cleanly. The body's own 6px floor (its pb-1.5): pb and
          -mb-1.5 keep the flow unchanged, and -bottom-1.5 sticks the bar to
          the scrollport's edge, not inside that padding, so stuck or not
          Apply is 6px off the edge. `data-sticky-bottom` tells useScrollMore
          to end its fade and "more below" nudge above the bar and to keep a
          tabbed control clear of it; where sticking would leave the settings
          under their 9rem floor (200% zoom) it sets data-sticky-off and the
          bar is a plain footer (docs/06.1-UI-Consistency.md §12.3). */}
      <div
        data-sticky-bottom=""
        className="sticky -bottom-1.5 -mb-1.5 mt-3 space-y-2 border-t border-theme-sidebar-border bg-bg-secondary pb-1.5 pt-3 [[data-sticky-off]_&]:static"
      >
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
    </div>
  );
}
