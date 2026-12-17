// Batch › Resize & Compress › "file savings" (Night 3, web optimization): one
// line over a finished run's rows, from the same bytes the rows show.
//
//   File savings: 12 images · 8.4 MB → 2.1 MB · 75% smaller
//   2 over their limit · Left out: 1 failed, 3 not processed
//
// What counts, row by row (one row per photo — a photo reported twice, as a
// retry would, counts once, as its last report):
//   resized             its stored size before → the bytes written
//   kept, SVG skipped   unchanged: counted at its stored size on both sides
//   failed              left out, counted as failed
//   other skips         left out, counted as not processed (the open photo at
//                       working size)
//   no row at all       left out, not processed (a run that was stopped)
//   no stored size      left out: there is nothing true to subtract from
//
// "Over their limit" is a COUNTED file whose final bytes are above its own
// group's Under target (Main and Exceptions can differ). It stays in the
// totals — it is a real file — and is named separately.
//
// Units are decimal, labelled KB / MB: 1 KB = 1,000 bytes (#204, 12-16).
import { KB, MB } from "@/lib/format";

export interface SavingsRow {
  id: string;
  status: "resized" | "kept" | "skipped" | "failed";
  /** The stored file's size before the run; 0 when it is not known. */
  before: number;
  /** The bytes written, for a resized row. */
  after: number | null;
  /** A skip that left the file exactly as it was (an SVG kept as a vector). */
  unchanged?: boolean;
  /** The row's group's Under target in bytes, or null for none. */
  limit?: number | null;
}

export interface FileSavings {
  /** Files in the totals. */
  images: number;
  before: number;
  after: number;
  overLimit: number;
  failed: number;
  notProcessed: number;
  unknownSize: number;
}

/** Totals over a run's rows. `total` is how many photos the run set out to
 *  do, so photos a stopped run never reached are counted as not processed. */
export function fileSavings(rows: readonly SavingsRow[], total: number): FileSavings {
  const last = new Map<string, SavingsRow>();
  for (const r of rows) last.set(r.id, r);
  const s: FileSavings = { images: 0, before: 0, after: 0, overLimit: 0, failed: 0, notProcessed: 0, unknownSize: 0 };
  for (const r of last.values()) {
    if (r.status === "failed") {
      s.failed++;
      continue;
    }
    if (r.status === "skipped" && !r.unchanged) {
      s.notProcessed++;
      continue;
    }
    const final = r.status === "resized" ? r.after : r.before;
    if (r.before <= 0 || final === null || final < 0) {
      s.unknownSize++;
      continue;
    }
    s.images++;
    s.before += r.before;
    s.after += final;
    if (r.limit != null && final > r.limit) s.overLimit++;
  }
  s.notProcessed += Math.max(0, total - last.size);
  return s;
}

/** "980 bytes", "412 KB", "8.4 MB" — decimal units. */
export function decimalSize(bytes: number): string {
  const b = Math.max(0, Math.round(bytes));
  if (b < KB) return `${b.toLocaleString("en-US")} bytes`;
  const kb = Math.round(b / KB);
  if (kb < 1_000) return `${kb.toLocaleString("en-US")} KB`;
  return `${(b / MB).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`;
}

/** "75% smaller". Never rounds a real saving to 0% or a remaining file to
 *  100%: "under 1% smaller", "over 99% smaller". */
export function percentSmaller(before: number, after: number): string {
  if (before <= 0 || after === before) return "same size";
  if (after > before) return `${Math.max(1, Math.round((after / before - 1) * 100))}% larger`;
  const pct = (1 - after / before) * 100;
  if (pct < 1) return "under 1% smaller";
  if (pct > 99 && after > 0) return "over 99% smaller";
  return `${Math.round(pct)}% smaller`;
}

const n = (count: number, one: string, many = `${one}s`) => `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;

/** The block's two lines. `head` is null when nothing could be counted. */
export function fileSavingsText(s: FileSavings): { head: string | null; notes: string | null } {
  const head =
    s.images > 0
      ? `${n(s.images, "image")} · ${decimalSize(s.before)} → ${decimalSize(s.after)} · ${percentSmaller(s.before, s.after)}`
      : null;
  const leftOut = [
    s.failed ? `${s.failed.toLocaleString("en-US")} failed` : null,
    s.notProcessed ? `${s.notProcessed.toLocaleString("en-US")} not processed` : null,
    s.unknownSize ? `${s.unknownSize.toLocaleString("en-US")} with no stored size` : null,
  ].filter(Boolean);
  const notes = [
    s.overLimit ? `${s.overLimit.toLocaleString("en-US")} over ${s.overLimit === 1 ? "its" : "their"} limit` : null,
    leftOut.length ? `Left out: ${leftOut.join(", ")}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return { head, notes: notes || null };
}
