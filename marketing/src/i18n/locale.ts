// Which language a page is in. The URL says so, and nothing else does (ADR-125):
//
//   /pricing        English (US)     /es/pricing   Español
//   /en-gb/pricing  English (UK)     /fr/pricing   Français
//
// One document speaks one language for its whole life. Every way into another
// language is a full page load (i18n/Link.tsx, LanguagePicker), so the active
// locale is set once, before React renders, and read as a plain value: `words`
// needs no hook. The prerender sets it before each page.
//
// No browser globals here: the prerender imports this under Node.
import { LOCALES, SOURCE_LOCALE, type Locale } from "../../../shared/i18n/locales";
import { isTranslatedPost } from "../posts/translated";

export const PREFIX: Record<Locale, string> = { "en-US": "", "en-GB": "/en-gb", es: "/es", fr: "/fr" };

/** For `<html lang>`, `hreflang` and the structured data's `inLanguage`. The
 *  US pages are plain "en": they serve every English reader but the British. */
export const HTML_LANG: Record<Locale, string> = { "en-US": "en", "en-GB": "en-GB", es: "es", fr: "fr" };

/** Open Graph's form. It has no plain Spanish or French. */
export const OG_LOCALE: Record<Locale, string> = { "en-US": "en_US", "en-GB": "en_GB", es: "es_ES", fr: "fr_FR" };

/** The pages that exist in every language, besides the posts. What is left is
 *  English only and lives at its plain address: a post nobody has translated
 *  yet (posts/translated.ts). */
const TRANSLATED = [
  "/",
  "/features",
  "/pricing",
  "/about",
  "/contact",
  "/tools",
  "/openraster",
  "/what-is-ora",
  "/ora-to-png",
  "/ora-to-psd",
  "/psd-viewer",
  "/ihorse",
  "/photopea-alternative",
  "/in-the-works",
  "/sitemap",
  "/blog",
  "/privacy-policy",
  "/terms-of-service",
  "/architecture",
  "/design-system",
  "/trail-log",
  "/photo-editor",
  "/image-compressor",
  "/crop-image",
  "/resize-image",
  "/background-remover",
  "/remove-object-from-photo",
  "/annotate-image",
  "/clone-stamp",
  "/pixelate-image",
  "/blur-image",
  "/batch-image-editor",
  "/image-editor-no-upload",
  "/offline-photo-editor",
] as const;
export type TranslatedPath = (typeof TRANSLATED)[number];

export const isTranslatedPage = (path: string): path is TranslatedPath =>
  (TRANSLATED as readonly string[]).includes(path);

/** The post an address names, whether or not there is one: "" for any other. */
export const slugIn = (path: string) => /^\/blog\/([^/]+)$/.exec(path)?.[1] ?? "";

/** Whether a page, or a post, exists in every language. */
export const isTranslated = (path: string): boolean => isTranslatedPage(path) || isTranslatedPost(slugIn(path));

/** Where a translated page's or post's share card goes, in the page's language.
 *  The prerender draws it there. */
export const localCard = (path: string) => `/og${PREFIX[locale()]}/${path === "/" ? "default" : path.slice(1)}.png`;

/** A path that matches no route, for the 404 page. */
export const NO_PAGE = "/__not_found__";

/** A URL's path as a language and the page's own (English) path. */
export function readPath(pathname: string): { locale: Locale; path: string } {
  // `/pricing/` is `/pricing`: the router matches both.
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, "") || "/" : pathname;
  for (const locale of LOCALES) {
    const prefix = PREFIX[locale];
    if (!prefix || (clean !== prefix && !clean.startsWith(`${prefix}/`))) continue;
    const path = clean.slice(prefix.length) || "/";
    // No file is written for /es/design-system, so it is a 404 there too.
    return { locale, path: isTranslated(path) ? path : NO_PAGE };
  }
  return { locale: SOURCE_LOCALE, path: clean };
}

/** A translated page's address in one language. Takes a `#hash` too. */
export const pathIn = (locale: Locale, path: string) => {
  const prefix = PREFIX[locale];
  return prefix && (path === "/" || path.startsWith("/#")) ? `${prefix}${path.slice(1)}` : `${prefix}${path}`;
};

let active: Locale = SOURCE_LOCALE;
export const locale = () => active;
export const setLocale = (next: Locale) => {
  active = next;
};
