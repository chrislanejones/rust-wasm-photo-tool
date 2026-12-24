// What a Batch pass says when it ends (Plan C §3). Per-photo failures used to
// go to console.error only, and the toast counted just the successes — so
// "Logo applied to 10 images" on a 12-photo gallery read as complete.
import { t } from "@/lib/i18n";

// Whole sentences per pass, not a verb glued to a count: the verb agrees with
// the count in Spanish and French.
const PASS = {
  logo: { all: "toast.batch.logo", some: "toast.batch.logoSome", failed: "toast.batch.logoFailed" },
  text: { all: "toast.batch.text", some: "toast.batch.textSome", failed: "toast.batch.textFailed" },
  resize: { all: "toast.batch.resize", some: "toast.batch.resizeSome", failed: "toast.batch.resizeFailed" },
  crop: { all: "toast.batch.crop", some: "toast.batch.cropSome", failed: "toast.batch.cropFailed" },
  redact: { all: "toast.batch.redact", some: "toast.batch.redactSome", failed: "toast.batch.redactFailed" },
  look: { all: "toast.look.paste", some: "toast.look.pasteSome", failed: "toast.look.pasteFailed" },
} as const;
export type BatchPass = keyof typeof PASS;

export function batchOutcome(
  pass: BatchPass,
  succeeded: number,
  total: number,
): { ok: boolean; text: string } {
  const failed = Math.max(0, total - succeeded);
  if (failed === 0) return { ok: true, text: t(PASS[pass].all, { count: succeeded }) };
  return { ok: false, text: t(PASS[pass].some, { done: succeeded, total, count: failed }) };
}

/** The pass stopped on an error of its own, not one photo's. */
export const batchFailed = (pass: BatchPass): string => t(PASS[pass].failed);
