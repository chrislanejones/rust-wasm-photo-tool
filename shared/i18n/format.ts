// Numbers and dates in the reader's locale. Sizes stay 1,000-based everywhere
// (12-16-2026); only the separators change.

import type { Locale } from "./locales";

/** Intl formatters are slow to build and cheap to use, so each is kept. */
const numberFormats = new Map<string, Intl.NumberFormat>();
const dateFormats = new Map<string, Intl.DateTimeFormat>();

export function formatNumber(locale: Locale, value: number, options: Intl.NumberFormatOptions = {}): string {
  const id = `${locale}|${JSON.stringify(options)}`;
  let format = numberFormats.get(id);
  if (!format) numberFormats.set(id, (format = new Intl.NumberFormat(locale, options)));
  return format.format(value);
}

export function formatDate(locale: Locale, value: Date | number, options: Intl.DateTimeFormatOptions): string {
  const id = `${locale}|${JSON.stringify(options)}`;
  let format = dateFormats.get(id);
  if (!format) dateFormats.set(id, (format = new Intl.DateTimeFormat(locale, options)));
  return format.format(value);
}
