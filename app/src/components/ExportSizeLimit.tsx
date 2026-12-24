// Export › "Under N KB" (Night 1, web optimization). An opt-in row in the
// Export dialog, Selected image only, for a built-in raster format with no
// recipe: the CMS upload limit case. Off by default.
//
//   [switch] Limit file size                        Quality 80 max
//            Under [150] KB
//            147 KB · WebP · Quality 63 · Under limit
//            146,912 of 150,000 bytes
//
// Quality (Resize & Compress's, the one the plain download uses) is the
// CEILING: the search (lib/exportUnderLimit) keeps the highest whole quality
// down to 10 whose FINAL file — camera info included — is at or under the
// limit. 1 KB = 1,000 bytes; see that module's header for why.
//
// What it never does: shrink the image, change the format, or download a file
// over the limit as if it fitted. A miss says what was measured and offers
// the two real ways out — a limit the file meets, or Resize & Compress.
//
// One search at a time, app-wide (`chain`). A change of document, size,
// format, camera info, quality or limit aborts the running one between
// encodes and starts again after a short pause; a result that arrives for
// settings no longer on screen is dropped. Download writes the measured blob
// itself (DownloadDialog → useExportSizeLimit.download): no second encode.
import * as React from "react";
import { Switch } from "@/components/ui/switch";
import { NumberField } from "@/components/ui/number-field";
import { PanelAction } from "@/components/ui/panel-action-bar";
import { formatNumber, useT } from "@/lib/i18n";
import { usePreferences } from "@/lib/preferences";
import { cameraInfoOf, type CameraInfo } from "@/lib/exif/cameraInfo";
import {
  decimalKb,
  limitBytes,
  limitThatFits,
  parseLimitKb,
  searchUnderLimit,
  type LimitOutcome,
} from "@/lib/exportUnderLimit";
import type { ExportFormat } from "@/lib/exportImage";
import { isSuperseded } from "@/lib/engine/superseded";
import { useExportLimitStore } from "@/stores/useExportLimitStore";
import { ExportCompare } from "@/components/ExportCompare";

/** Pause after the last change before encoding — typing "150" is one search. */
const LIMIT_DEBOUNCE_MS = 300;

// ErrorNote's look without its own live region: the status wrapper below is
// already one, and nested regions announce twice.
const ERROR = "text-2xs text-destructive leading-relaxed";

const NAME: Record<ExportFormat, string> = { jpeg: "JPEG", png: "PNG", webp: "WebP", avif: "AVIF" };

/** "149 KB · WebP · Quality 19" — the result line, and Compare's summary. */
function resultHead(t: ReturnType<typeof useT>, outcome: LimitOutcome): string {
  const size = decimalKb(outcome.bytes);
  const format = NAME[outcome.format];
  return outcome.lossless ? `${size} · ${format}` : t("exportLimit.result", { size, format, quality: outcome.quality });
}

type PrepareLimitedExport = (choice: CameraInfo) => Promise<{
  width: number;
  height: number;
  /** The capture every encode copies. */
  rgba: Uint8Array;
  encode: (quality: number) => Promise<Blob>;
  finalize: (blob: Blob, actual: ExportFormat) => Promise<Blob>;
} | null>;

export interface ExportSizeLimitProps {
  /** The format asked for (the store's), before any browser fallback. */
  format: ExportFormat;
  /** Resize & Compress's Quality — the ceiling. */
  maxQuality: number;
  /** Changes whenever the pixels the plain download would write change:
   *  document, its output size, canvas-background choice. */
  docKey: string;
  prepare: PrepareLimitedExport;
  /** Close the dialog and open Resize & Compress. */
  onResize: () => void;
}

/** What the dialog is handed (app/session/useExportSizeLimit): the row's
 *  props, plus how to write the measured file. */
export type ExportSizeLimitWiring = ExportSizeLimitProps & {
  /** Close the dialog and download exactly these bytes. */
  download: (blob: Blob) => void;
  /** The size a recipe's Size row on Selected starts from: what Download
   *  captures now (useExportDimensions), edits included, by the picked
   *  recipe's own format when it falls on the other side of the canvas rule.
   *  The gallery entry's size can lag an unsaved crop (QC 12-14). */
  size?: { width: number; height: number };
};

// One active search across every dialog instance: a reopened dialog's search
// queues behind the aborted tail of the last one instead of encoding beside it.
let chain: Promise<unknown> = Promise.resolve();

export function ExportSizeLimit({ format, maxQuality, docKey, prepare, onResize }: ExportSizeLimitProps) {
  const t = useT();
  const enabled = useExportLimitStore((s) => s.enabled);
  const text = useExportLimitStore((s) => s.text);
  const status = useExportLimitStore((s) => s.status);
  const outcome = useExportLimitStore((s) => s.outcome);
  const setEnabled = useExportLimitStore((s) => s.setEnabled);
  const setText = useExportLimitStore((s) => s.setText);
  const [prefs] = usePreferences();
  const choice = cameraInfoOf(prefs);
  const kb = parseLimitKb(text);
  const switchId = React.useId();
  const statusId = React.useId();
  const unitId = React.useId();
  // Compare Edited and Export (Night 2): over this dialog, on the measured file.
  const [comparing, setComparing] = React.useState(false);

  // Off screen ⇒ nothing measured is kept: closing the dialog, All images, a
  // recipe or a non-raster format all unmount the row.
  React.useEffect(() => () => useExportLimitStore.setState({ status: "idle", outcome: null, render: null }), []);

  // The newest `prepare` without making it a search key: its identity moves
  // with unrelated gallery state.
  const prepareRef = React.useRef(prepare);
  prepareRef.current = prepare;

  const key = enabled && kb !== null ? `${docKey}|${format}|${maxQuality}|${kb}|${choice}` : null;
  React.useEffect(() => {
    if (key === null || kb === null) {
      useExportLimitStore.setState({ status: "idle", outcome: null, render: null });
      return;
    }
    useExportLimitStore.setState({ status: "waiting", outcome: null, render: null });
    const ac = new AbortController();
    const timer = window.setTimeout(() => {
      chain = chain
        .catch(() => {})
        .then(async () => {
          if (ac.signal.aborted) return;
          useExportLimitStore.setState({ status: "searching" });
          try {
            const p = await prepareRef.current(choice);
            if (ac.signal.aborted) return;
            if (!p) {
              useExportLimitStore.setState({ status: "error" });
              return;
            }
            const r = await searchUnderLimit({
              format,
              maxQuality,
              targetBytes: limitBytes(kb),
              encode: p.encode,
              finalize: p.finalize,
              signal: ac.signal,
            });
            if (!ac.signal.aborted) {
              const render = { rgba: p.rgba, width: p.width, height: p.height };
              useExportLimitStore.setState({ status: "done", outcome: r, render });
            }
          } catch (err) {
            if (ac.signal.aborted || isSuperseded(err)) return;
            console.error("Export size limit: measuring failed", err);
            useExportLimitStore.setState({ status: "error" });
          }
        });
    }, LIMIT_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
      ac.abort();
    };
    // `key` carries every input; `choice`, `format`, `maxQuality`, `kb` are in it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <div data-testid="export-size-limit" className="space-y-1.5">
      <div className="flex items-center gap-2">
        <Switch id={switchId} checked={enabled} onCheckedChange={setEnabled} aria-describedby={enabled ? statusId : undefined} />
        <label htmlFor={switchId} className="text-xs text-text-primary">
          {t("exportLimit.label")}
        </label>
        <span data-testid="export-limit-max-quality" className="ml-auto text-2xs tabular-nums text-theme-muted-foreground">
          {t("exportLimit.maxQuality", { quality: maxQuality })}
        </span>
      </div>
      {enabled && (
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <NumberField
              label={t("exportLimit.under")}
              labelPlacement="start"
              className="flex-none"
              inputClassName="w-20 flex-none text-right"
              min={1}
              step={1}
              inputMode="numeric"
              value={text}
              // The unit first, then the measurement: a screen reader says
              // "KB (1 KB = 1,000 bytes)" with the box, not only beside it.
              aria-describedby={`${unitId} ${statusId}`}
              onChange={(e) => setText(e.target.value)}
            />
            <span id={unitId}>
              <span className="text-xs text-text-secondary">{t("exportLimit.unit")}</span>{" "}
              <span className="text-2xs text-theme-muted-foreground">{t("exportLimit.unit.note")}</span>
            </span>
          </div>
          <div id={statusId} role="status" aria-live="polite" data-testid="export-limit-status">
            {kb === null ? (
              <p className={ERROR}>{t("exportLimit.invalid")}</p>
            ) : (
              <LimitStatusLine
                status={status}
                outcome={outcome}
                kb={kb}
                asked={format}
                onRaise={(n) => setText(String(n))}
                onResize={onResize}
                onCompare={() => setComparing(true)}
              />
            )}
          </div>
        </div>
      )}
      {comparing && (
        <ExportCompare
          open
          onOpenChange={setComparing}
          asked={format}
          summary={outcome ? resultHead(t, outcome) : null}
        />
      )}
    </div>
  );
}

function LimitStatusLine({
  status,
  outcome,
  kb,
  asked,
  onRaise,
  onResize,
  onCompare,
}: {
  status: string;
  outcome: LimitOutcome | null;
  kb: number;
  asked: ExportFormat;
  onRaise: (kb: number) => void;
  onResize: () => void;
  onCompare: () => void;
}) {
  const t = useT();
  const muted = "text-2xs leading-relaxed text-theme-muted-foreground";
  if (status === "error") return <p className={ERROR}>{t("exportLimit.error")}</p>;
  if (status !== "done" || !outcome) return <p className={muted}>{t("exportLimit.searching", { limit: kb })}</p>;

  const limit = limitBytes(kb);
  const result = resultHead(t, outcome);
  const bytes = t("exportLimit.bytes", { size: formatNumber(outcome.bytes), limit: formatNumber(limit) });
  const fallback = outcome.fellBack ? (
    <p className={muted}>{t("exportLimit.fellBack", { asked: NAME[asked], actual: NAME[outcome.format] })}</p>
  ) : null;

  const compare = <PanelAction onClick={onCompare}>{t("exportLimit.compare")}</PanelAction>;

  if (outcome.fits) {
    return (
      <>
        <p data-testid="export-limit-result" className="text-2xs leading-relaxed text-text-primary tabular-nums">
          {t("exportLimit.fits", { result })}
        </p>
        <p className={`${muted} tabular-nums`}>{bytes}</p>
        {fallback}
        <div className="flex flex-wrap gap-2 pt-0.5">{compare}</div>
      </>
    );
  }
  return (
    <>
      <p data-testid="export-limit-result" className="text-2xs leading-relaxed text-destructive tabular-nums">
        {t("exportLimit.over", { result, size: decimalKb(outcome.bytes - limit) })}
      </p>
      <p className={`${muted} tabular-nums`}>{bytes}</p>
      {fallback}
      <p className={muted}>
        {outcome.lossless
          ? t("exportLimit.advice.lossless")
          : t("exportLimit.advice.lowest")}
      </p>
      <div className="flex flex-wrap gap-2 pt-0.5">
        <PanelAction onClick={() => onRaise(limitThatFits(outcome.bytes))}>{t("exportLimit.raise", { limit: limitThatFits(outcome.bytes) })}</PanelAction>
        <PanelAction onClick={onResize}>{t("exportLimit.resize")}</PanelAction>
        {compare}
      </div>
    </>
  );
}
