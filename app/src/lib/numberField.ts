// The arithmetic behind the shared scrub number field
// (components/ui/scrub-number-field.tsx) — pure, so its edge cases are tested
// without a pointer: integer, decimal, negative and large ranges, and drafts
// a person is halfway through typing.

/** A press that moves less than this (CSS px) is a click: it types. More is a
 *  drag: it scrubs. 4px — far enough that a pen or a shaky touch doesn't
 *  scrub by accident, near enough that a deliberate drag responds at once. */
export const SCRUB_THRESHOLD = 4;

/** Marks a field whose Escape belongs to it first — an uncommitted typed
 *  edit, or a drag in flight. A surrounding surface (the canvas menu) leaves
 *  that Escape alone; the next one is its own. */
export const NUMBER_DRAFT_ATTR = "data-number-draft";
/** Marks a field mid-scrub (its own window listener takes Escape). */
export const NUMBER_SCRUB_ATTR = "data-number-scrubbing";

/** Decimal places in `step` (0.01 → 2), so 0.1 + 0.2 never shows 0.30000004. */
export function stepDecimals(step: number): number {
  if (!Number.isFinite(step) || step <= 0) return 0;
  const s = String(step);
  const e = s.indexOf("e-");
  if (e >= 0) return Number(s.slice(e + 2));
  const dot = s.indexOf(".");
  return dot < 0 ? 0 : s.length - dot - 1;
}

/** `v` snapped to the step grid that starts at `min`, inside [min, max].
 *  Never NaN: a non-finite `v` gives `min`. */
export function quantize(v: number, min: number, max: number, step = 1): number {
  if (!Number.isFinite(v)) return min;
  const s = step > 0 ? step : 1;
  const snapped = min + Math.round((v - min) / s) * s;
  const clamped = Math.min(max, Math.max(min, snapped));
  return Number(clamped.toFixed(stepDecimals(s)));
}

/** Pixels per step while scrubbing: a whole range in ~200px, never coarser
 *  than 8px a step (a 0–8 width) nor finer than 1px (a 1–100 size). */
export function pxPerStep(min: number, max: number, step = 1): number {
  const steps = Math.max(1, (max - min) / (step > 0 ? step : 1));
  return Math.min(8, Math.max(1, 200 / steps));
}

/** The value a drag `dx` px from its start gives. Measured from the START
 *  value every time, so rounding never accumulates across moves. */
export function scrubValue(start: number, dx: number, min: number, max: number, step = 1): number {
  return quantize(start + Math.round(dx / pxPerStep(min, max, step)) * step, min, max, step);
}

/** A typed draft, read. `null` while it is not a number yet ("", "-", ".",
 *  "1e") — the field keeps the text and the store keeps its value. */
export function parseDraft(text: string): number | null {
  const t = text.trim();
  if (t === "" || t === "-" || t === "." || t === "-.") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
