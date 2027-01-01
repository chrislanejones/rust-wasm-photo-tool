// Export › "Under N KB" (Night 1, web optimization): the numbers, kept pure so
// they are testable without a browser. The dialog row is
// components/ExportSizeLimit.tsx; the encode it searches is the plain
// download's, built in app/session/useCanvasActions.ts.
//
// UNITS. Export counts 1 KB = 1,000 bytes. A CMS that says "150 KB" may mean
// 150,000 bytes or 153,600; a file at or under 150,000 bytes passes both, so
// the decimal reading is the one that can never fail a strict limit. It is the
// app's one rule (#204, 12-16): Batch › Resize & Compress's "Under (KB)" and
// every other size count the same KB (lib/format.ts). The result here also
// shows exact bytes.
//
// The search is Batch's `encodeUnder`, unchanged: the dialog's Quality is the
// ceiling, 10 is the floor, whole steps. What it measures is the FINAL file —
// the encoder's bytes with the chosen camera info already written in — so the
// size that decides "under" is the size of the file that downloads.
import { encodeUnder } from "@/lib/batchResize";
import { formatFromMime, formatName, type ExportFormat } from "@/lib/exportImage";
import { KB } from "@/lib/format";
import { formatNumber, t, type useT } from "@/lib/i18n";

/** Bytes in one Export "KB". */
const EXPORT_KB_BYTES = KB;
/** The field's value the first time it is switched on. */
export const DEFAULT_LIMIT_KB = 150;
/** Batch's quality floor, shared. */
const LIMIT_QUALITY_FLOOR = 10;

/** A typed limit, or null when it is not a positive whole number of KB that
 *  converts to a safe byte count. "150" → 150; "", "0", "-5", "1.5", "1e3",
 *  " 12 " (trimmed: 12) … */
export function parseLimitKb(text: string): number | null {
  const t = text.trim();
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  if (!Number.isSafeInteger(n) || n < 1) return null;
  return Number.isSafeInteger(n * EXPORT_KB_BYTES) ? n : null;
}

export function limitBytes(kb: number): number {
  return kb * EXPORT_KB_BYTES;
}

/** "147 KB". Rounded UP so the label agrees with the verdict: a file is under
 *  an N KB limit exactly when its label is N KB or less. */
export function decimalKb(bytes: number): string {
  return t("size.kb", { size: formatNumber(Math.ceil(Math.max(0, bytes) / EXPORT_KB_BYTES)) });
}

export interface LimitOutcome {
  blob: Blob;
  bytes: number;
  /** The quality the winning file was encoded at. */
  quality: number;
  fits: boolean;
  /** What the bytes ARE (from their MIME), not what was asked for. */
  format: ExportFormat;
  /** Asked for a lossy format, the browser wrote PNG (an AVIF it could not
   *  encode). Quality cannot move a PNG, so there was no search. */
  fellBack: boolean;
  /** PNG: one encode, quality does not change its size. */
  lossless: boolean;
  encodes: number;
}

/**
 * Search the highest quality ≤ `maxQuality` whose FINAL file fits `targetBytes`.
 *
 * `encode(q)` encodes the composition at quality q (1..100). `finalize`
 * writes the camera info into those bytes for the format they actually are,
 * and returns the file that will download. `signal` aborts between encodes:
 * the search throws an AbortError and nothing it made is kept.
 *
 * PNG, or a lossy ask that came back PNG, is measured once.
 */
export async function searchUnderLimit(opts: {
  format: ExportFormat;
  maxQuality: number;
  targetBytes: number;
  encode: (quality: number) => Promise<Blob>;
  finalize: (blob: Blob, actual: ExportFormat) => Promise<Blob> | Blob;
  signal?: AbortSignal;
  floor?: number;
}): Promise<LimitOutcome> {
  const { format, maxQuality, targetBytes, encode, finalize, signal } = opts;
  const floor = opts.floor ?? LIMIT_QUALITY_FLOOR;
  const check = () => {
    if (signal?.aborted) throw new DOMException("Superseded", "AbortError");
  };
  const final = async (q: number) => {
    check();
    const raw = await encode(q);
    check();
    const actual = formatFromMime(raw.type) ?? format;
    return { blob: await finalize(raw, actual), actual };
  };

  const first = await final(maxQuality);
  const lossless = first.actual === "png";
  if (lossless) {
    return {
      blob: first.blob,
      bytes: first.blob.size,
      quality: maxQuality,
      fits: first.blob.size <= targetBytes,
      format: "png",
      fellBack: format !== "png",
      lossless: true,
      encodes: 1,
    };
  }
  // The first encode is reused for `maxQuality`; every other step encodes.
  const r = await encodeUnder(
    async (q) => (q === maxQuality ? first.blob : (await final(q)).blob),
    maxQuality,
    targetBytes,
    floor,
  );
  check();
  return {
    blob: r.blob,
    bytes: r.blob.size,
    quality: r.quality,
    fits: r.fits,
    format: formatFromMime(r.blob.type) ?? first.actual,
    fellBack: false,
    lossless: false,
    encodes: r.encodes,
  };
}

/** "149 KB · WebP · Quality 19": the result line, Compare's summary, and the
 *  footer's for a quality picked in Compare qualities. */
export function resultHead(
  say: ReturnType<typeof useT>,
  outcome: Pick<LimitOutcome, "bytes" | "format" | "quality" | "lossless">,
): string {
  const size = decimalKb(outcome.bytes);
  const format = formatName(outcome.format);
  return outcome.lossless ? `${size} · ${format}` : say("exportLimit.result", { size, format, quality: outcome.quality });
}

/** The smallest whole-KB limit the measured miss would meet. */
export function limitThatFits(bytes: number): number {
  return Math.ceil(bytes / EXPORT_KB_BYTES);
}
