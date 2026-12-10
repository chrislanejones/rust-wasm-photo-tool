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
import { useGalleryStore } from "@/stores/useGalleryStore";
import { splitGroups, useBatchGroupStore } from "@/stores/useBatchGroupStore";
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
}: {
  /** The list's accessible name ("Resize results"). */
  label: string;
  rows: readonly BatchResultRow[];
  /** Shown and announced once the run has ended; pass null while it runs. */
  summary: string | null;
}) {
  if (rows.length === 0) return null;
  return (
    <div data-slot="batch-results" className="space-y-1.5">
      {summary && (
        <p role="status" data-testid="batch-summary" className="text-2xs text-theme-foreground">
          {summary}
        </p>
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
  empty = "No images.",
}: {
  rows: readonly NamePreviewRow[];
  first?: number;
  empty?: string;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, first);
  const rest = rows.length - first;
  return (
    <div data-slot="name-preview" className="space-y-1">
      <FieldLabel title="Preview" />
      {rows.length === 0 ? (
        <p className="text-2xs text-theme-muted-foreground">{empty}</p>
      ) : (
        <ul aria-label="Proposed names" className="space-y-1">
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
              <span className="sr-only">becomes</span>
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
          {all ? "Show fewer" : `Show all ${rows.length} (${rest} more)`}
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
