// Batch: which photos the next run touches, in words (UI Refinement Day 5,
// 12-09-2026). The eight Batch tools run in one of two scopes, and the panel
// says which, beside the action, whenever there are Exceptions to tell apart:
//
//   "shown"  Logo, Text, Rename, AI Rename: the group that is showing. The
//            other group is left as it is.
//   "both"   Crop, Strip info, Resize & Compress, Redact: the whole gallery in
//            one pass, each group with its own settings (a group can still be
//            skipped by its own settings, which the tool says itself).
//
// With no Exceptions both scopes are the whole gallery and the action's own
// label ("… to All Images") already says so, so there is no line. This only
// DESCRIBES the scope; which photos a run takes is decided where it always
// was (BatchSettings passes the group, the both-group panels the gallery).
import { t, type MessageKey } from "@/lib/i18n";
import type { BatchGroup } from "@/stores/useBatchGroupStore";

export type BatchScope = "shown" | "both";

export function batchScopeText(
  scope: BatchScope,
  counts: Record<BatchGroup, number>,
  shown: BatchGroup,
): string | null {
  if (counts.exceptions === 0) return null;
  const total = counts.main + counts.exceptions;
  if (scope === "shown") {
    const other: BatchGroup = shown === "main" ? "exceptions" : "main";
    if (counts[shown] === 0) return t(`batch.scope.${shown}Empty`, { count: counts[other] });
    if (counts[other] === 0) return t(`batch.scope.${shown}All`, { count: total });
    return t(`batch.scope.${shown}Some`, { shown: counts[shown], all: total, count: counts[other] });
  }
  if (counts.main === 0) return t("batch.scope.bothExceptions", { count: total });
  return t("batch.scope.both", counts);
}

/** The message that counts each status, "{count} skipped". */
type CountKey = { [K in MessageKey]: K extends `batch.${string}.count.${string}` ? K : never }[MessageKey];

/** A run's summary line, "2 resized · 1 kept": each status that occurred,
 *  counted, in the order of `messages`. */
export function rowCounts<S extends string>(rows: readonly { status: S }[], messages: Record<S, CountKey>): string {
  return (Object.keys(messages) as S[])
    .map((status) => ({ status, count: rows.filter((r) => r.status === status).length }))
    .filter(({ count }) => count > 0)
    .map(({ status, count }) => {
      const key: CountKey = messages[status];
      return t(key, { count });
    })
    .join(" · ");
}
