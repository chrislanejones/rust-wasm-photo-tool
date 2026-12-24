// The three parts every Batch panel ends with (UI Refinement Day 5,
// 12-09-2026), one definition each so the eight panels cannot drift:
//
//   BatchActionRow   the scope line, the count-aware action and, while the
//                    action is off, why. 8px apart: they read as one thing.
//   BatchResultList  after a run, one summary line (announced once, when the
//                    run ends, not on every photo) over the per-photo rows.
//   BatchWarning     what a run cannot take back (stored files replaced), on
//                    one line with the warning mark, never inside a closed
//                    section: Strip info and Redact show it above the action.
//   KeepOrWidthSlider  a batch output width that may be Keep, as one slider
//                    (Batch Resize › Size, Batch Crop › Output width).
//   NamePreview      Rename's and AI Rename's before → after rows: the first
//                    few, and "Show all" for the rest (it was "+N more", with
//                    no way to see them before renaming).
//
// Before this, Resize, Strip info and Redact each drew their own results list
// (three copies of one `<ul>`), and nothing said which photos a Logo or Text
// run would leave alone while Exceptions were ticked. docs/06.1 §12.6.
import { useMemo, useState, type ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { PANEL_FOOT_ATTR, PanelActionBar } from "@/components/ui/panel-action-bar";
import { FieldLabel } from "@/components/ui/field-label";
import { Button } from "@/components/ui/button";
import { SizeSlider } from "@/components/ui/size-slider";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { splitGroups, useBatchGroupStore } from "@/stores/useBatchGroupStore";
import { useT } from "@/lib/i18n";
import { RichText } from "@/components/ui/rich-text";
import type { DESCRIBE_TOKENS } from "@/lib/describeImage";
import { batchScopeText, type BatchScope } from "@/lib/batchScope";

/** Reads the split and the shown group without the side effect
 *  `useBatchGroups` carries (it re-syncs the group to the open photo), so a
 *  line of text can never move the switch. */
function useScopeLine(scope: BatchScope): string | null {
  const photos = useGalleryStore((s) => s.photos);
  const exceptionIds = useGalleryStore((s) => s.selectedIds);
  const stored = useBatchGroupStore((s) => s.group);
  const groups = useMemo(() => splitGroups(exceptionIds, photos), [exceptionIds, photos]);
  const shown = groups.exceptions.length > 0 ? stored : "main";
  return batchScopeText(scope, { main: groups.main.length, exceptions: groups.exceptions.length }, shown);
}

export function BatchActionRow({
  scope,
  detail,
  reason,
  children,
  foot = true,
}: {
  /** "shown": runs on the group that is showing. "both": one pass, each
   *  group with its own settings (lib/batchScope.ts). */
  scope: BatchScope;
  /** A tool's own word on the scope: which group its settings skip. */
  detail?: string | null;
  /** Why the action is off. Pass it only while it is. */
  reason?: ReactNode;
  /** The `PanelAction`. */
  children: ReactNode;
  /** The panel's run: at the Tools card's foot when there is room, inline
   *  when not (PanelActionBar `foot`). Default on, since a Batch tool's run
   *  is its commit; off for a step before it (AI Rename's Scan). The scope
   *  line moves with it, so the words that say which photos stay beside the
   *  button that runs on them. */
  foot?: boolean;
}) {
  const line = useScopeLine(scope);
  const text = [line, detail].filter(Boolean).join(" ");
  return (
    <div data-slot="batch-action" {...(foot ? { [PANEL_FOOT_ATTR]: "" } : undefined)} className="space-y-2">
      {text && (
        <p data-testid="batch-scope" data-scope={scope} className="text-2xs leading-relaxed text-theme-muted-foreground">
          {text}
        </p>
      )}
      <PanelActionBar reason={reason}>{children}</PanelActionBar>
    </div>
  );
}

export interface BatchResultRow {
  id: string;
  name: string;
  /** `data-status` on the row: what the specs and the summary count. */
  status: string;
  /** Right of the name: "1.2 MB → 410 KB", "removed", "skipped". */
  value: ReactNode;
  /** Lines under the name: the output size, a reason. */
  lines?: ReactNode;
}

export function BatchResultList({
  label,
  rows,
  summary,
  detail,
}: {
  /** The list's accessible name ("Resize results"). */
  label: string;
  rows: readonly BatchResultRow[];
  /** Shown and announced once the run has ended; pass null while it runs. */
  summary: string | null;
  /** More about the finished run, under the summary and announced with it
   *  (Resize & Compress's file savings). */
  detail?: ReactNode;
}) {
  if (rows.length === 0) return null;
  return (
    <div data-slot="batch-results" className="space-y-1.5">
      {summary && (
        <div role="status" className="space-y-1">
          <p data-testid="batch-summary" className="text-2xs text-theme-foreground">
            {summary}
          </p>
          {detail}
        </div>
      )}
      <ul aria-label={label} className="space-y-1 text-2xs">
        {rows.map((r) => (
          <li key={r.id} data-status={r.status} className="flex flex-col rounded-sm bg-bg-tertiary px-2 py-1">
            <span className="flex justify-between gap-2">
              <span className="truncate text-theme-foreground" title={r.name}>
                {r.name}
              </span>
              <span className="shrink-0 tabular-nums text-theme-foreground">{r.value}</span>
            </span>
            {r.lines}
          </li>
        ))}
      </ul>
    </div>
  );
}

type NameToken = (typeof DESCRIBE_TOKENS)[number];

/** Rename's and AI Rename's lightbulb: `<tokens></tokens>` in the message is
 *  the list of name tokens, each with its hint in brackets. */
export function TokenInfo({ text, tokens }: { text: string; tokens: readonly NameToken[] }) {
  const t = useT();
  const hint = (o: NameToken) => {
    if ("words" in o) return o.words;
    return o.hint === "nameToken.dateFormat" ? t(o.hint, { example: "{date:YYYYMMDD}" }) : t(o.hint);
  };
  return (
    <RichText
      text={text}
      tags={{
        code: (code) => <span className="font-mono">{code}</span>,
        tokens: () =>
          tokens.map((o, i) => (
            <span key={o.token}>
              {i > 0 && ", "}
              <span className="font-mono">{o.token}</span> ({hint(o)})
            </span>
          )),
      }}
    />
  );
}

export interface NamePreviewRow {
  from: string;
  to: string;
  /** Hover text, e.g. AI Rename's "seen as". Defaults to "from → to". */
  title?: string;
}

/** The before → after rows of a rename. Shows `first` rows, then a toggle for
 *  the rest. The names are full text, only clipped on screen, so a screen
 *  reader hears the whole name. */
export function NamePreview({
  rows,
  first = 4,
  empty,
}: {
  rows: readonly NamePreviewRow[];
  first?: number;
  /** Said with no rows; default "No images." */
  empty?: string;
}) {
  const t = useT();
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, first);
  const rest = rows.length - first;
  return (
    <div data-slot="name-preview" className="space-y-1">
      <FieldLabel title={t("batch.preview")} />
      {rows.length === 0 ? (
        <p className="text-2xs text-theme-muted-foreground">{empty ?? t("batch.preview.empty")}</p>
      ) : (
        <ul aria-label={t("batch.preview.names")} className="space-y-1">
          {shown.map((row, i) => (
            // A row to read, not to press: the results list's quiet row, not
            // the history list's hoverable .full-width-badge.
            <li
              key={i}
              title={row.title ?? `${row.from} → ${row.to}`}
              className="flex items-center gap-2 rounded-sm bg-bg-tertiary px-2 py-1 text-2xs"
            >
              <span className="min-w-0 flex-1 truncate text-theme-muted-foreground line-through">{row.from}</span>
              <span aria-hidden className="shrink-0 text-theme-muted-foreground">→</span>
              <span className="sr-only">{t("batch.preview.becomes")}</span>
              <span className="min-w-0 flex-1 truncate font-mono text-text-primary">{row.to}</span>
            </li>
          ))}
        </ul>
      )}
      {rest > 0 && (
        <Button
          variant="link"
          aria-expanded={all}
          onClick={() => setAll((v) => !v)}
          className="text-2xs text-theme-muted-foreground hover:text-theme-foreground"
        >
          {all ? t("batch.preview.fewer") : t("batch.preview.all", { total: rows.length, more: rest })}
        </Button>
      )}
    </div>
  );
}

/** A run's lasting consequence, said before the action. Visible always. */
export function BatchWarning({ children, testId }: { children: ReactNode; testId?: string }) {
  return (
    <p role="note" data-testid={testId} className="flex items-start gap-1.5 text-2xs leading-relaxed text-theme-muted-foreground">
      <TriangleAlert aria-hidden className="mt-0.5 size-3 shrink-0 text-warning" />
      <span>{children}</span>
    </p>
  );
}

/**
 * A batch output width that may be Keep (no resize): ONE slider, the presets
 * rule's form for what used to be preset tiles only (12-10-2026). Keep is the
 * track's left end (0 in the box, null in the store: translated here, at the
 * component's edge), then the given widths, then `max`, each an equal
 * segment, so the quick widths get useful travel and every legal width is
 * reachable by drag, arrows or typing. Presets (Keep and the widths) sit over
 * the track when the window is tall (usePresetsShown), like every slider's.
 *
 * NO DEAD GAP. Widths between 0 and `min` are not legal, so the slider steps
 * across them by direction: any number in that gap reached FROM Keep (the
 * next arrow step up, a drag off the left end, a typed 1–(min − 1)) lands on
 * `min`; one reached from a width (the next step down from `min`) is Keep.
 * Blank, 0 or a non-number in the box is Keep; above `max` clamps to `max`. The label says "· Keep" while it is, the
 * range announces "Keep", and the reset arrow goes back to Keep.
 */
export function KeepOrWidthSlider({
  label,
  name,
  value,
  widths,
  onChange,
  min = 16,
  max = 16384,
}: {
  label: string;
  /** The range's accessible name; default `label`. */
  name?: string;
  /** px, or null for Keep. */
  value: number | null;
  /** The quick widths, ascending, px. */
  widths: readonly number[];
  onChange: (width: number | null) => void;
  min?: number;
  max?: number;
}) {
  const t = useT();
  const keep = value == null || !(value > 0);
  return (
    <SizeSlider
      layout="inline"
      label={keep ? t("batch.width.keep.label", { label }) : label}
      name={name ?? label}
      value={keep ? 0 : value}
      valueText={keep ? t("batch.width.keep") : undefined}
      min={0}
      max={max}
      unit="px"
      presets={[0, ...widths]}
      variant="numbers"
      // A width is four or five digits beside "px": the 48px box cut a
      // four-digit one (1600 read "160", 12-18-2026). Every caller has the
      // row alone in its cluster.
      wideValue
      renderPreset={(w) => (
        <span className="font-mono text-2xs text-theme-foreground">{w === 0 ? t("batch.width.keep") : w}</span>
      )}
      onChange={(w) => onChange(keepOrWidth(w, keep, min, max))}
      edited={{ isEdited: !keep, onReset: () => onChange(null), dot: false }}
    />
  );
}

/** The slider's number → the stored width (null = Keep), across the gap
 *  between Keep and the least legal width (see KeepOrWidthSlider). */
export function keepOrWidth(w: number, wasKeep: boolean, min: number, max: number): number | null {
  if (!Number.isFinite(w) || w <= 0) return null;
  if (w < min) return wasKeep ? min : null;
  return Math.min(max, Math.round(w));
}
