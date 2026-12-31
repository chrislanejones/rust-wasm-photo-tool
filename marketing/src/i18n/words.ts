// The site's text. One dictionary per page, so a page downloads only its own:
//
//   i18n/en-US/about.ts   the English, and the keys everything else must match
//   i18n/es/about.ts      `satisfies Complete<…>`: a missing key does not build
//   i18n/en-GB/about.ts   only the words that differ
//
//   const t = words(about);   t("about.title")
//
// Call `words` while rendering, never at module level: the prerender renders
// every language in one process. The same messages, variables and <tags> as the
// editor (shared/i18n/t.ts); markup inside a sentence is <Rich> (Rich.tsx).
import { formatDate as dateIn, formatNumber as numberIn } from "../../../shared/i18n/format";
import type { Locale } from "../../../shared/i18n/locales";
import { withoutTags } from "../../../shared/i18n/without-tags";
import { createTranslate, type Dictionary, type Overlay, type PluralMessage, type Translate } from "../../../shared/i18n/t";
import { OVERLAYS, type CopyName, type TranslatedLocale } from "./overlays";
import { locale } from "./locale";

export interface Copy<D extends Dictionary = Dictionary> {
  readonly name: CopyName;
  readonly messages: D;
}
export const defineCopy = <const D extends Dictionary>(name: CopyName, messages: D): Copy<D> => ({ name, messages });

/** Every key, each with the source's shape. */
export type Complete<C> =
  C extends Copy<infer D> ? { readonly [K in keyof D]: D[K] extends string ? string : PluralMessage } : never;
/** Some of the keys: British English. */
export type Partly<C> = C extends Copy<infer D> ? Overlay<D> : never;
/** For lists that change with a release (the feature cards, What's coming): a
 *  new entry shows in English, marked `lang="en"` (`line`), until someone
 *  translates it, and never holds the release up. */
export type Lagging = Readonly<Record<string, string>>;

const id = (at: Locale, name: CopyName) => `${at}/${name}`;
const loaded = new Map<string, Dictionary>();
const translators = new Map<string, unknown>();

/** Fetch dictionaries for a language. routes.ts awaits this with the page's
 *  own chunk, before anything renders. */
export async function loadWords(at: Locale, names: readonly CopyName[]): Promise<void> {
  if (at === "en-US") return;
  await Promise.all(
    names.map(async (name) => {
      if (loaded.has(id(at, name))) return;
      const file = await OVERLAYS[at][name]();
      loaded.set(id(at, name), file.default as Dictionary);
    }),
  );
}

export const hasWords = (at: Locale, names: readonly CopyName[]) =>
  at === "en-US" || names.every((name) => loaded.has(id(at, name)));

/** A loaded dictionary, for the build's checks. */
export const loadedWords = (at: TranslatedLocale, name: CopyName) => loaded.get(id(at, name));

export function words<D extends Dictionary>(copy: Copy<D>): Translate<D> {
  const at = locale();
  const key = id(at, copy.name);
  let t = translators.get(key) as Translate<D> | undefined;
  if (!t) {
    const overlay = loaded.get(key);
    // English in the middle of a Spanish page is a bug in COPY_FOR (routes.ts).
    // The build stops on it; a reader still gets the English.
    if (!overlay && at !== "en-US") {
      if (typeof window === "undefined") throw new Error(`i18n: ${key} was not loaded before render.`);
      return createTranslate(at, copy.messages);
    }
    t = createTranslate(at, copy.messages, overlay as Overlay<D> | undefined);
    translators.set(key, t);
  }
  return t;
}

/** The line of this page that has `text` in it, as the reviewer's files name
 *  it (docs/i18n): "site/faq/ihorse.4.q". Only the dictionaries the page loaded. */
export function lineWith(text: string): string | undefined {
  const plain = (s: string) => withoutTags(s.replace(/\u00ad/g, "")).replace(/\s+/g, " ").trim();
  const wanted = plain(text);
  if (!wanted) return undefined;
  const prefix = `${locale()}/`;
  let part: string | undefined;
  for (const [key, dictionary] of loaded) {
    if (!key.startsWith(prefix)) continue;
    for (const [name, message] of Object.entries(dictionary)) {
      for (const form of typeof message === "string" ? [message] : Object.values(message)) {
        const id = `site/${key.slice(prefix.length)}/${name}`;
        if (plain(form) === wanted) return id;
        if (plain(form).includes(wanted)) part ??= id;
      }
    }
  }
  return part;
}

/** One line of a list that may lag its source (Lagging). `lang` goes on the
 *  element that shows it: "en" on a Spanish or French page when nobody has
 *  translated the line yet, else nothing. */
export function line(name: CopyName, key: string, english: string): { text: string; lang?: "en" } {
  const at = locale();
  const text = loaded.get(id(at, name))?.[key];
  if (typeof text === "string") return { text };
  return at === "es" || at === "fr" ? { text: english, lang: "en" } : { text: english };
}

export const formatNumber = (value: number, options?: Intl.NumberFormatOptions) => numberIn(locale(), value, options);

/** An ISO day (2026-12-23), said in words or numbers. */
export function formatDate(iso: string, options: Intl.DateTimeFormatOptions): string {
  // Noon UTC, formatted in UTC: the same day wherever it is built or read.
  const said = dateIn(locale(), new Date(`${iso}T12:00:00Z`), { ...options, timeZone: "UTC" });
  // French says "1er octobre"; Intl leaves the "er" out.
  return locale() === "fr" ? said.replace(/(^|\s)1(?=\s\p{L})/u, "$11er") : said;
}

/** The same as a short number: MM-DD-YYYY in US English, like the rest of the
 *  site; the reader's own order elsewhere. */
export function formatDay(iso: string): string {
  const [y, m, d] = iso.split("-");
  if (locale() === "en-US") return `${m}-${d}-${y}`;
  return formatDate(iso, { day: "2-digit", month: "2-digit", year: "numeric" });
}
