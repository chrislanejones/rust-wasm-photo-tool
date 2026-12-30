// app/src/lib/format.ts
// Small shared formatting helpers.
import { formatNumber, t } from "@/lib/i18n";

// ONE RULE FOR FILE SIZES (#204, Chris 12-16): KB and MB mean 1,000 and
// 1,000,000, everywhere — every size the app shows or a person types. Export's
// "Under N KB" (lib/exportUnderLimit.ts) is the reference. Internal byte
// budgets that are never shown (caches, chunks, wasm memory) are not sizes a
// person reads and keep whatever unit suits them.

/** Bytes in one KB. */
export const KB = 1_000;
/** Bytes in one MB. */
export const MB = 1_000 * KB;
/** Bytes in one GB. */
export const GB = 1_000 * MB;

/** A decimal inside a short label, with the language's own mark: "f/2.8" →
 *  "f/2,8" in French. English comes back as it went in. */
export const localDecimals = (text: string): string =>
  text.replace(/\d+\.(\d+)/g, (n, places: string) =>
    formatNumber(Number(n), { minimumFractionDigits: places.length, maximumFractionDigits: places.length, useGrouping: false }));

/** Format a byte count as a compact human-readable size (e.g. "80 KB"), in
 *  decimal units: whole KB below 1 MB, one decimal of MB from there. */
export function formatBytes(n?: number | null): string | null {
  if (n == null || n <= 0) return null;
  if (n < KB) return t("size.b", { size: n });
  const kb = Math.round(n / KB);
  if (kb < 1_000) return t("size.kb", { size: kb });
  return t("size.mb", {
    size: formatNumber(n / MB, { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false }),
  });
}
