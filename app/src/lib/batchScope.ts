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
import type { BatchGroup } from "@/stores/useBatchGroupStore";

export type BatchScope = "shown" | "both";

const NAME: Record<BatchGroup, string> = { main: "Main", exceptions: "Exceptions" };
const photosWord = (n: number) => `${n} photo${n === 1 ? "" : "s"}`;

export function batchScopeText(
  scope: BatchScope,
  counts: Record<BatchGroup, number>,
  shown: BatchGroup,
): string | null {
  if (counts.exceptions === 0) return null;
  const total = counts.main + counts.exceptions;
  if (scope === "shown") {
    const other: BatchGroup = shown === "main" ? "exceptions" : "main";
    if (counts[shown] === 0) return `${NAME[shown]} has no photos. Switch to ${NAME[other]} to run on its ${photosWord(counts[other])}.`;
    if (counts[other] === 0) return `${NAME[shown]} only: all ${photosWord(total)}.`;
    return `${NAME[shown]} only: ${counts[shown]} of ${photosWord(total)}. The ${counts[other]} in ${NAME[other]} ${counts[other] === 1 ? "is" : "are"} left as ${counts[other] === 1 ? "it is" : "they are"}.`;
  }
  if (counts.main === 0) return `One pass: all ${photosWord(total)} are Exceptions and use the Exceptions settings.`;
  return `One pass: Main ${counts.main} and Exceptions ${counts.exceptions}, each with its own settings.`;
}

/** A run's summary line, "2 resized · 1 kept": each status that occurred,
 *  counted, in the order of `words` (status → the word after the count). */
export function summarizeRows(rows: readonly { status: string }[], words: Record<string, string>): string {
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(r.status, (counts.get(r.status) ?? 0) + 1);
  return Object.keys(words)
    .filter((s) => counts.has(s))
    .map((s) => `${counts.get(s)} ${words[s]}`)
    .join(" · ");
}
