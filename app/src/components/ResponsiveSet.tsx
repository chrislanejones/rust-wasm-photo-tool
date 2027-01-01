// Export › Selected image › Responsive set: tick sizes and formats, get one
// ZIP of the edited image in each, and optionally an HTML page that uses them.
//
//   480 × 360      ✓ WebP   ✓ AVIF   – JPEG
//   …
//   [ ] Include HTML example     Alt text
//   10 images                    Cancel · Download ZIP (10)
//
// Each ticked cell is one file. They are made one at a time on the export
// queue, all from ONE capture taken when this opens. A made file is kept while
// this stays open, so a retry or another tick makes only what is missing. An
// incomplete set never downloads by itself: the files that failed are named,
// and the finished ones have their own button.
//
// Only reads: nothing reaches the engine, History, the Gallery, the recipes or
// the preferences, and the choices go when it closes.
import * as React from "react";
import { Check } from "lucide-react";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/number-field";
import { PanelAction } from "@/components/ui/panel-action-bar";
import { Skeleton } from "@/components/ui/skeleton";
import { ReasonNote } from "@/components/ui/status-note";
import { Switch } from "@/components/ui/switch";
import { ToolButton } from "@/components/ui/tool-button";
import { useDelayedFlag } from "@/hooks/usePhotoSwitching";
import { canEncode } from "@/lib/encodeSupport";
import type { CameraInfo } from "@/lib/exif/cameraInfo";
import { queueExportEncode } from "@/lib/exportEncodeQueue";
import { MIME, formatName } from "@/lib/exportImage";
import { decimalKb } from "@/lib/exportUnderLimit";
import { formatNumber, useLocale, useT, type MessageKey } from "@/lib/i18n";
import { WrongFormatError } from "@/lib/qualityProof";
import {
  SET_FORMATS,
  cellId,
  defaultCells,
  makeSetFile,
  responsiveHtml,
  setFileName,
  setRows,
  zipSet,
  type PrepareResponsiveSet,
  type SetCell,
  type SetFile,
  type SetFormat,
  type SetSource,
} from "@/lib/responsiveSet";
import { saveBlob } from "@/lib/saveBlob";
import { CONFIRM_AFFIRMATIVE } from "@/lib/styles";
import { cn } from "@/lib/utils";

const CAMERA = {
  keep: "camera.keep.summary",
  location: "camera.location.summary",
  all: "camera.all.summary",
} as const satisfies Record<CameraInfo, MessageKey>;
const ROW = "grid grid-cols-[minmax(7rem,1fr)_repeat(3,minmax(0,5rem))] items-center gap-1.5";

interface Props {
  /** Everything the files depend on: photo, edit, quality, camera info. */
  inputKey: string;
  /** The files' name before `-480.webp`, already safe. */
  stem: string;
  quality: number;
  cameraInfo: CameraInfo;
  prepare: PrepareResponsiveSet;
}

export function ResponsiveSet({ onOpenChange, ...props }: Props & { onOpenChange: (open: boolean) => void }) {
  const t = useT();
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent data-testid="responsive-set" className="flex max-h-[calc(100dvh-2rem)] max-w-xl flex-col">
        <DialogHeader>
          <DialogTitle>{t("responsiveSet.title")}</DialogTitle>
          <DialogDescription className="text-xs">{t("responsiveSet.body")}</DialogDescription>
        </DialogHeader>
        {/* New inputs start over: an undo with this open must not zip files
            of two different edits. */}
        <SetBody key={props.inputKey} {...props} onCancel={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function SetBody({ stem, quality, cameraInfo, prepare, onCancel }: Props & { onCancel: () => void }) {
  const t = useT();
  const locale = useLocale();
  const [source, setSource] = React.useState<SetSource | null>(null);
  const [supported, setSupported] = React.useState<readonly SetFormat[]>([]);
  const [broken, setBroken] = React.useState<"read" | "zip" | null>(null);
  const [ticked, setTicked] = React.useState<ReadonlySet<string>>(new Set());
  const [made, setMade] = React.useState<ReadonlyMap<string, SetFile>>(new Map());
  const [failed, setFailed] = React.useState<ReadonlyMap<string, "encode" | "format">>(new Map());
  const [running, setRunning] = React.useState<{ n: number; total: number; name: string } | null>(null);
  const [stopping, setStopping] = React.useState(false);
  const [withHtml, setWithHtml] = React.useState(false);
  const [alt, setAlt] = React.useState("");
  const closed = React.useRef<AbortSignal | null>(null);
  const stop = React.useRef(false);
  const htmlId = React.useId();

  // ── The one capture ────────────────────────────────────────────────────
  const read = React.useCallback(
    (signal: AbortSignal) =>
      queueExportEncode(async () => {
        if (signal.aborted) return;
        try {
          const can = await Promise.all(SET_FORMATS.map((f) => canEncode(MIME[f])));
          const s = await prepare(cameraInfo);
          if (signal.aborted) return;
          if (!s) throw new Error("nothing to export");
          const formats = SET_FORMATS.filter((_, i) => can[i]);
          setSupported(formats);
          setTicked(new Set(defaultCells(setRows(s.width, s.height)).filter((c) => formats.includes(c.format)).map(cellId)));
          setSource(s);
        } catch (err) {
          if (signal.aborted) return;
          console.error("Responsive set: reading the image failed", err);
          setBroken("read");
        }
      }),
    // `prepare` moves with unrelated gallery state; `inputKey` (this body's
    // key) already covers what it reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cameraInfo],
  );
  React.useEffect(() => {
    const ac = new AbortController();
    closed.current = ac.signal;
    read(ac.signal);
    return () => ac.abort();
  }, [read]);
  const loading = useDelayedFlag(!source && !broken);

  // ── What is ticked, and what of it exists ──────────────────────────────
  const rows = source ? setRows(source.width, source.height) : [];
  const cells = rows.flatMap((r) =>
    r.height === null
      ? []
      : supported.map((format) => ({ width: r.width, format, name: setFileName(stem, { width: r.width, format }, r.height!) })),
  );
  const wanted = cells.filter((c) => ticked.has(cellId(c)));
  const files = wanted.flatMap((c) => made.get(cellId(c)) ?? []);
  const missing = wanted.filter((c) => !made.has(cellId(c)));
  const bad = missing.filter((c) => failed.has(cellId(c)));
  const noFormat = [...new Set(bad.filter((c) => failed.get(cellId(c)) === "format").map((c) => formatName(c.format)))];
  const unsupported = source ? SET_FORMATS.filter((f) => !supported.includes(f)) : [];
  const complete = wanted.length > 0 && missing.length === 0;
  const jpeg = wanted.some((c) => c.format === "jpeg");

  /** `byItself`: the download that follows making the set, which Stop calls off. */
  const save = async (list: readonly SetFile[], byItself = false) => {
    const signal = closed.current;
    try {
      setBroken(null);
      const html = withHtml
        ? responsiveHtml(list, { lang: locale, title: stem, alt: alt.trim(), sizesNote: t("responsiveSet.html.sizesNote") })
        : null;
      const zip = await zipSet(list, html);
      if (!signal?.aborted && !(byItself && stop.current)) saveBlob(zip, `${stem}-responsive.zip`);
    } catch (err) {
      if (signal?.aborted) return;
      console.error("Responsive set: making the ZIP failed", err);
      setBroken("zip");
    }
  };

  const make = (s: SetSource, todo: readonly (SetCell & { name: string })[]) => {
    const signal = closed.current;
    const all = new Map(made);
    stop.current = false;
    setBroken(null);
    setFailed(new Map());
    setRunning({ n: 1, total: todo.length, name: todo[0]!.name });
    queueExportEncode(async () => {
      for (const [i, cell] of todo.entries()) {
        if (signal?.aborted) return;
        if (stop.current) break;
        setRunning({ n: i + 1, total: todo.length, name: cell.name });
        try {
          const file = await makeSetFile(s, cell, quality, stem);
          all.set(cellId(cell), file);
          if (!signal?.aborted) setMade(new Map(all));
        } catch (err) {
          if (signal?.aborted) return;
          console.error(`Responsive set: ${cell.name} failed`, err);
          setFailed((f) => new Map(f).set(cellId(cell), err instanceof WrongFormatError ? "format" : "encode"));
        }
      }
      if (signal?.aborted) return;
      const list = wanted.flatMap((c) => all.get(cellId(c)) ?? []);
      // Stop on the very last file still means no download by itself.
      if (!stop.current && list.length === wanted.length) await save(list, true);
      if (signal?.aborted) return;
      setRunning(null);
      setStopping(false);
    });
  };

  const toggle = (id: string) =>
    setTicked((was) => {
      const next = new Set(was);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const bytes = files.reduce((sum, f) => sum + f.blob.size, 0);
  const plusHtml = withHtml && wanted.length > 0 ? ` ${t("responsiveSet.status.html")}` : "";
  const status =
    broken === "read"
      ? t("exportProof.error")
      : running
        ? stopping
          ? t("responsiveSet.status.stopping", { file: running.name })
          : t("responsiveSet.status.making", { n: running.n, total: running.total, file: running.name })
        : broken === "zip"
          ? t("responsiveSet.status.zipFailed")
          : !source
            ? ""
            : wanted.length === 0
              ? t("responsiveSet.status.none")
              : bad.length > 0
                ? [
                    t("responsiveSet.status.failed", { files: bad.map((c) => c.name).join(", ") }),
                    ...noFormat.map((format) => t("exportProof.failed.format", { format })),
                    t("responsiveSet.status.ready", { done: files.length, total: wanted.length }),
                  ].join(" ")
                : complete
                  ? t("responsiveSet.status.done", { count: files.length, size: decimalKb(bytes) }) + plusHtml
                  : files.length > 0
                    ? t("responsiveSet.status.ready", { done: files.length, total: wanted.length })
                    : t("responsiveSet.status.count", { count: wanted.length }) + plusHtml;

  return (
    <>
      <DialogBody className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
        {source ? (
          <>
            <p className="text-xs tabular-nums text-text-primary" data-testid="responsive-set-source">
              {t("responsiveSet.source", { width: formatNumber(source.width), height: formatNumber(source.height), quality })}
              {" · "}
              {t(CAMERA[cameraInfo])}
            </p>
            <div role="group" aria-label={t("responsiveSet.grid")} className="space-y-1.5">
              <div aria-hidden className={cn(ROW, "text-center text-2xs text-theme-muted-foreground")}>
                <span className="text-left">{t("responsiveSet.width")}</span>
                {SET_FORMATS.map((f) => (
                  <span key={f}>{formatName(f)}</span>
                ))}
              </div>
              {rows.map((r) => (
                <div key={r.width} className={ROW}>
                  <span className="text-xs tabular-nums text-text-primary">
                    {r.height === null ? `${r.width} px` : `${r.width} × ${r.height}`}
                    {(r.native || r.height === null) && (
                      <span className="block text-2xs text-theme-muted-foreground">
                        {t(r.native ? "responsiveSet.native" : "responsiveSet.tooWide")}
                      </span>
                    )}
                  </span>
                  {SET_FORMATS.map((format) => {
                    const id = cellId({ width: r.width, format });
                    const off = r.height === null || !supported.includes(format);
                    const on = !off && ticked.has(id);
                    return (
                      <ToolButton
                        key={format}
                        role="checkbox"
                        aria-checked={on}
                        aria-label={`${r.width} px ${formatName(format)}`}
                        active={on}
                        disabled={off || !!running}
                        onClick={() => toggle(id)}
                        className="h-8 px-0 py-0"
                      >
                        {on ? <Check aria-hidden /> : <span aria-hidden>{off ? "–" : "·"}</span>}
                      </ToolButton>
                    );
                  })}
                </div>
              ))}
            </div>
            {(unsupported.length > 0 || jpeg) && (
              <div className="space-y-1">
                {unsupported.map((f) => (
                  <ReasonNote key={f}>{t("responsiveSet.unsupported", { format: formatName(f) })}</ReasonNote>
                ))}
                {jpeg && <ReasonNote>{t("responsiveSet.jpeg")}</ReasonNote>}
              </div>
            )}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <label htmlFor={htmlId} className="text-xs font-semibold text-text-primary">
                  {t("responsiveSet.html")}
                </label>
                <Switch id={htmlId} className="ml-auto" checked={withHtml} onCheckedChange={setWithHtml} disabled={!!running} />
              </div>
              {withHtml && (
                <>
                  <TextField
                    label={t("responsiveSet.html.alt")}
                    value={alt}
                    onChange={(e) => setAlt(e.target.value)}
                    disabled={!!running}
                    autoComplete="off"
                  />
                  <ReasonNote>{t("responsiveSet.html.hint")}</ReasonNote>
                </>
              )}
            </div>
          </>
        ) : (
          !broken && <div className="h-56">{loading && <Skeleton className="size-full" />}</div>
        )}
      </DialogBody>

      <DialogFooter className="flex-row flex-wrap items-center justify-end">
        <p
          role="status"
          data-testid="responsive-set-status"
          className={cn(
            "mr-auto min-w-40 flex-1 text-2xs leading-relaxed tabular-nums text-theme-muted-foreground [overflow-wrap:anywhere]",
            !running && (broken || bad.length > 0) && "text-destructive",
          )}
        >
          {status}
        </p>
        {running ? (
          <PanelAction
            disabled={stopping}
            onClick={() => {
              stop.current = true;
              setStopping(true);
            }}
          >
            {t("responsiveSet.stop")}
          </PanelAction>
        ) : (
          <PanelAction onClick={onCancel}>{t(complete ? "responsiveSet.close" : "exportProof.cancel")}</PanelAction>
        )}
        {broken === "read" ? (
          <PanelAction
            onClick={() => {
              setBroken(null);
              if (closed.current) read(closed.current);
            }}
          >
            {t("exportProof.retry")}
          </PanelAction>
        ) : (
          <>
            {!running && files.length > 0 && missing.length > 0 && (
              <PanelAction onClick={() => void save(files)}>{t("responsiveSet.partial", { count: files.length })}</PanelAction>
            )}
            <PanelAction
              className={CONFIRM_AFFIRMATIVE}
              disabled={!source || !!running || wanted.length === 0}
              onClick={() => (missing.length > 0 && source ? make(source, missing) : void save(files))}
            >
              {bad.length > 0
                ? t("exportProof.retry")
                : files.length > 0 && missing.length > 0
                  ? t("responsiveSet.rest", { count: missing.length })
                  : t("download.button.zip", { count: wanted.length })}
            </PanelAction>
          </>
        )}
      </DialogFooter>
    </>
  );
}
