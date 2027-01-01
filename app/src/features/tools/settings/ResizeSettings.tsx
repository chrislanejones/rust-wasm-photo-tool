import { usePublishPanelActions } from "@/features/tools/panelActions";
// ===== FILE: app/src/features/tools/settings/ResizeSettings.tsx =====
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Scaling, FileArchive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PanelFoot } from "@/components/ui/panel-action-bar";
import { canEncode } from "@/lib/encodeSupport";
import { DimensionFields } from "@/components/DimensionFields";
import { useAdaptiveDensity, useExtraFits } from "@/components/ui/panel-density";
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
import { formatNumber, t, useT, type MessageKey } from "@/lib/i18n";
import { QUALITY_PRESETS, SCALE_PRESETS, scaledSize } from "@/lib/resizePresets";
import { useMeasuredWeight } from "./useMeasuredWeight";
import { gridRoomNeeded, ScaleQualityPicker } from "./ScaleQualityGrid";
import { useResizeView } from "./resizeView";

/** Resampling method → Rust filter code (see `resize_with_filter`). */
const FILTER_CODE = {
  lanczos3: 3,
  "catmull-rom": 2,
  nearest: 0,
} as const;

type ResampleMethod = keyof typeof FILTER_CODE;

/** Two are the kernels' own names; Nearest is a word. */
const methodLabel = (method: ResampleMethod): string =>
  ({ lanczos3: "Lanczos3", "catmull-rom": "Catmull-Rom", nearest: t("resize.method.nearest") })[method];

/** What each kernel is FOR — a tooltip, since the label alone does not say.
 *  Dictionary keys. */
const METHOD_TITLES = {
  lanczos3: "resize.method.lanczos3.info",
  "catmull-rom": "resize.method.catmullRom.info",
  nearest: "resize.method.nearest.info",
} as const satisfies Record<ResampleMethod, MessageKey>;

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
  // `toFixed` rounds, as it always has; the locale only picks the decimal mark.
  return bytes >= MB
    ? t("size.mb", {
        size: formatNumber(Number((bytes / MB).toFixed(1)), {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
          useGrouping: false,
        }),
      })
    : t("size.kb", { size: formatNumber(Math.max(1, Math.round(bytes / KB)), { useGrouping: false }) });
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
  const t = useT();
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
      const s = scaledSize(imageWidth, imageHeight, pct);
      setBoth(String(s.w), String(s.h));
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
      ? t("resize.apply.both")
      : t("resize.apply.resize")
    : compressionChanged
      ? t("resize.apply.compression")
      : t("resize.apply");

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
  // What Apply would save: the photo's OWN format at the pending size and
  // quality, MEASURED by encoding it (`measureApply`), with the formula
  // estimate shown as "≈" until the measurement lands. It weighed the lit
  // format until 12-27, so a JPEG with WebP lit read 22 KB and saved 69 KB.
  // The lit format has its own line below the row: what Export would write.
  const sourceFormat = formatFromMime(currentMime ?? "");
  const own: ExportFormat = sourceFormat ?? effectiveFormat;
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
      relativeQuality: own === "png" ? 100 : relativeQuality,
      curMime: currentMime,
      newFormat: own,
    }).then((r) => {
      if (alive) setWeighed({ photoId: activePhotoId, weight: r });
    });
    return () => {
      alive = false;
    };
  }, [activePhotoId, imageWidth, imageHeight, currentByteSize, currentMime, originalByteSize, newW, newH, relativeQuality, own]);

  const known = currentByteSize > 0 && weight !== null;
  // With no quality change pending, the button is Apply Resize, which keeps
  // the photo's own format AT ITS OWN QUALITY. Measuring that case at the
  // slider's quality showed one size and wrote another (10-27).
  const keepSourceEncoding = !compressionChanged && sourceFormat !== null;
  const canMeasure = !disabled && currentByteSize > 0;
  const sizeKey = `${activePhotoId}:${currentByteSize}:${newW}x${newH}:${method}`;
  const size = { w: newW, h: newH, filter: FILTER_CODE[method], quality };
  const main = useMeasuredWeight(
    measureApply,
    `${sizeKey}:${own}:${quality}:${keepSourceEncoding}`,
    { ...size, exportFormat: own, format: own, keepSourceEncoding },
    canMeasure,
  );
  // After the main number, so the panel's own size is never kept waiting.
  const showsExport = known && effectiveFormat !== own;
  const exported = useMeasuredWeight(
    measureApply,
    `${sizeKey}:export:${effectiveFormat}:${quality}`,
    { ...size, exportFormat: effectiveFormat, format: effectiveFormat, keepSourceEncoding: false },
    canMeasure && showsExport && (main.bytes !== null || main.failed),
  );

  const isMeasured = main.bytes !== null;
  const bytes = main.bytes ?? weight?.projectedBytes ?? 0;
  const limitBytes = weight?.limitBytes ?? 0;
  // A PNG re-encoded below Quality 100 is COLOR-REDUCED, and what that saves
  // depends on the picture: a flat logo shrinks a lot, a photo hardly. The
  // formula cannot see the picture, so its "≈" is the LOSSLESS size, and it
  // showed for the ~350 ms until the measurement landed (10-27 leftover).
  // There the readout is a skeleton until the measured number is in (the
  // async grammar's Loading), and falls back to the "≈" estimate only if the
  // measurement fails, so it never waits forever (11-23-2026).
  const pngReduces = own === "png" && !keepSourceEncoding && quality < 100;
  const awaitingMeasure =
    known && pngReduces && !isMeasured && !!measureApply && !disabled && !main.failed;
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
    // Judged by the file it writes, the photo's own format. A PNG photo is
    // the exception: with PNG lit it is size only, and with another format
    // lit the quality is picked by that one, as before.
    const judged = own === "png" ? effectiveFormat : own;
    if (judged === "png" || currentByteSize <= 0) {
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
            exportFormat: judged,
            quality: q,
            keepSourceEncoding: false,
            format: judged,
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
  const resizeNowLabel = t("resize.quick.resize.title", { px: AUTO_MAX_SIDE });
  const compressNowLabel = t("resize.quick.compress.title");
  const resizeNowOff = disabled || autoBusy || !autoResizes;
  const compressNowOff = disabled || autoBusy || imageWidth <= 0;

  // The canvas menu's one-click Resize Image / Compress Image
  // (panelActions.ts): these very handlers, gated where the buttons are.
  usePublishPanelActions("enhance/compress", [
    {
      id: "resize",
      label: t("resize.quick.resize"),
      disabledReason: autoBusy ? t("panelAction.working") : disabled ? t("panelAction.noImage") : !autoResizes ? t("resize.quick.resize.fits", { px: AUTO_MAX_SIDE }) : undefined,
      run: () => void runResizeImage(),
    },
    {
      id: "compress",
      label: t("resize.quick.compress"),
      disabledReason: autoBusy ? t("panelAction.working") : disabled || imageWidth <= 0 ? t("panelAction.noImage") : undefined,
      run: () => void runCompressImage(),
    },
  ]);

  // The grid (ScaleQualityGrid) is offered where the preset rows are drawn, a
  // comfortable panel, and only when the fit check finds room for it.
  const tall = useAdaptiveDensity() === "comfortable";
  const extraFits = useExtraFits();
  const gridOffered = tall && extraFits;
  const { view, setView } = useResizeView();
  const gridShown = gridOffered && view === "grid";
  // When a shorter window takes the switch and grid away from under the
  // keyboard, focus goes to Scale, which sets what the grid's rows set.
  const clusterRef = useRef<HTMLDivElement>(null);
  const gridFocusLost = useRef(false);
  useLayoutEffect(() => {
    if (gridOffered || !gridFocusLost.current) return;
    gridFocusLost.current = false;
    clusterRef.current?.querySelector<HTMLInputElement>('input[type="range"]')?.focus();
  }, [gridOffered]);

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
          title={t("resize.title")}
          info={t("resize.info")}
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
        <div ref={clusterRef} data-fit-extra={tall ? gridRoomNeeded(gridOffered, view) : undefined}>
        {gridOffered && (
          <ScaleQualityPicker
            view={view}
            onViewChange={setView}
            imageWidth={imageWidth}
            imageHeight={imageHeight}
            width={newW}
            height={newH}
            quality={quality}
            onPick={(scale, q) => {
              handlePercentChange(scale);
              onQualityChange(q);
            }}
            weightFormat={FORMAT_LABELS[own]}
            weight={main.bytes !== null ? kb(main.bytes) : canMeasure && measureApply && !main.failed ? "…" : "—"}
            disabled={disabled}
            focusLost={gridFocusLost}
          />
        )}
        <ControlCluster>
          {/* The edited dot + reset are W/H's (per-photo, §9): Scale is the
              row that reads them as one number. */}
          <SizeSlider
            layout="inline"
            label={t("resize.scale")}
            value={widthPercent}
            onChange={handlePercentChange}
            restoreBaseline={restoreBaseline}
            presets={SCALE_PRESETS}
            presetRow={!gridShown}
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
            label={t("resize.quality")}
            labelInfo={t("resize.quality.info")}
            value={quality}
            onChange={onQualityChange}
            presets={QUALITY_PRESETS}
            presetRow={!gridShown}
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
        </div>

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
          label={t("resize.resampling")}
          summary={methodLabel(method)}
          info={t("resize.resampling.info")}
        >
          {/* The same dropdown as Text › Font Family (`SelectField`). Never
              disabled. The word sits right on its dropdown (2px). */}
          <ControlRow label={t("resize.method")} className="space-y-0.5">
            {({ labelId }) => (
              <SelectField
                aria-labelledby={labelId}
                value={method}
                onChange={(e) => setMethod(e.target.value as ResampleMethod)}
              >
                {(Object.keys(FILTER_CODE) as ResampleMethod[]).map((m) => (
                  <option key={m} value={m} title={t(METHOD_TITLES[m])}>
                    {methodLabel(m)}
                  </option>
                ))}
              </SelectField>
            )}
          </ControlRow>
        </CollapsibleSection>

        <div className="space-y-3" data-testid="pagespeed-box">
          <ControlRow
            label={t("resize.format")}
            info={t("resize.format.info")}
            reason={avifUnsupported ? t("resize.format.noAvif") : undefined}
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
          {showsExport && (
            <p className="text-xs tabular-nums text-theme-muted-foreground" data-testid="export-weight">
              {t("resize.format.exportAs", {
                format: FORMAT_LABELS[effectiveFormat],
                size: exported.bytes !== null ? kb(exported.bytes) : exported.failed ? "—" : "…",
              })}
            </p>
          )}
          {/* TWO meters, always drawn, at every density (UI Refinement Day 6,
              12-09-2026, restoring the pre-12-09 pair; Day 1 had folded the
              second into words). They measure different things, so each has
              its own fraction, color rule and name:
                1. Image weight — the bytes Apply would save over Google's limit for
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
              label={t("resize.weight")}
              infoLabel="Google PageSpeed"
              info={t("resize.weight.info", {
                limit: known ? kb(limitBytes) : t("resize.weight.limitRule"),
                dimensions: `${newW}×${newH}`,
              })}
              status={meterStatus}
              reading={t(pass ? "resize.weight.pass" : "resize.weight.over", { size: weightText, limit: kb(limitBytes) })}
              fraction={limitBytes > 0 ? bytes / limitBytes : 0}
              tone={pass ? "success" : "destructive"}
              toneText
              meterLabel={t(pass ? "resize.weight.pass.said" : "resize.weight.over.said", { percent: Math.round(usedPct) })}
              title={t("resize.weight.title")}
            />
            <WeightMeter
              data-testid="weight-meter-upload"
              label={t("resize.upload")}
              info={t("resize.upload.info")}
              status={originalByteSize > 0 ? meterStatus : "unknown"}
              reading={t(gain >= 0 ? "resize.upload.smaller" : "resize.upload.bigger", { percent: `${approx}${Math.abs(gain)}` })}
              fraction={Math.abs(gain) / 100}
              tone={gain >= 50 ? "success" : gain > 0 ? "warning" : "destructive"}
              meterLabel={t(gain >= 0 ? "resize.upload.smaller.said" : "resize.upload.bigger.said", { percent: Math.abs(gain) })}
              title={t(gain >= 0 ? "resize.upload.smaller.title" : "resize.upload.bigger.title")}
              trackProps={{ "data-direction": shown ? (gain >= 0 ? "smaller" : "bigger") : undefined }}
            />
          </div>
        </div>

        {/* The one-click pair, in the SAME stacked action tile Select's All /
            Deselect / Copy use (ToolButton stacked, compact, following the
            panel's density): icon above the words, side by side, equal. They
            apply at once — their names say so — unlike the draft above, which
            waits for Apply. Actions, so never lit. */}
        <div className="grid grid-cols-2 gap-2 [grid-auto-rows:1fr]" role="group" aria-label={t("resize.quick")}>
          <ActionTile
            compact
            icon={Scaling}
            label={t("resize.quick.resize")}
            aria-label={resizeNowLabel}
            title={resizeNowOff && !disabled && !autoBusy ? t("resize.quick.resize.fits", { px: AUTO_MAX_SIDE }) : resizeNowLabel}
            onClick={() => void runResizeImage()}
            disabled={resizeNowOff}
            aria-busy={autoBusy || undefined}
          />
          <ActionTile
            compact
            icon={FileArchive}
            label={t("resize.quick.compress")}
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
                ? t("resize.apply.nothing")
                : dimensionsChanged && !compressionChanged
                  ? t("resize.apply.resize.info")
                  : compressionChanged && !dimensionsChanged
                    ? t("resize.apply.compression.info")
                    : t("resize.apply.both.info")}
            </p>
          </TooltipContent>
        </Tooltip>
      </div>
      </PanelFoot>
    </div>
  );
}
