/* What the home page's layered-file panel says about a file: the readers'
 * errors, names for layers that have none, a size. The words are the viewer
 * pages' own (`formats`, `ihorse`), so this file loads only when the panel
 * opens something, never with the page. */
import { formats } from "../i18n/en-US/formats";
import { ihorse } from "../i18n/en-US/ihorse";
import { locale } from "../i18n/locale";
import { formatNumber, loadWords, words } from "../i18n/words";
import { IhorseError } from "./ihorse";
import { LayeredError, say } from "./layered";
import type { OraDoc } from "./ora";

/** Await this before any of the functions below. */
export const ready = () => loadWords(locale(), ["formats", "ihorse"]);

/** Why a file was refused, in the reader's language. Undefined for an error the
 *  readers didn't write. */
export function reason(e: unknown): string | undefined {
  if (e instanceof LayeredError) return say(words(formats) as Parameters<typeof say>[0], e.said);
  if (e instanceof IhorseError) return (words(ihorse) as (id: string, vars: IhorseError["vars"]) => string)(e.id, e.vars);
  return undefined;
}

/** Name the layers the file left without a name. */
export function nameLayers(d: OraDoc) {
  for (const l of d.layers) if (l.unnamed) l.name = words(formats)(`viewer.unnamed.${l.unnamed}`);
}
export const layerName = (n: number) => words(ihorse)("layer.unnamed", { n });

/** Decimal units, as lib/ora.ts `kb` counts them. */
export function fileSize(n: number) {
  const t = words(formats);
  if (n < 1_000) return t("viewer.size.b", { size: n });
  if (n < 999_500) return t("viewer.size.kb", { size: Math.round(n / 1_000) });
  return t("viewer.size.mb", {
    size: formatNumber(n / 1_000_000, { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false }),
  });
}
