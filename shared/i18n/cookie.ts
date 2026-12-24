// `ih_lang`: the language a person picked, carried between imagehorse.app and
// edit.imagehorse.app (ADR-125). One of the four locale codes and nothing
// else, for a year. Written only when a person picks a language, on either
// side. A hint, never the record: an explicit choice in Settings wins.
import { LOCALES, type Locale } from "./locales";

const NAME = "ih_lang";
const DOMAIN = "imagehorse.app";
const YEAR = 60 * 60 * 24 * 365;

const ours = (host: string) => host === DOMAIN || host.endsWith(`.${DOMAIN}`);

/** What to assign to `document.cookie`; `null` forgets the pick. Null on any
 *  other host (a preview, localhost), where a browser would refuse it. */
export function languageCookie(choice: Locale | null, host: string): string | null {
  if (!ours(host)) return null;
  return `${NAME}=${choice ?? ""}; Domain=.${DOMAIN}; Path=/; Max-Age=${choice ? YEAR : 0}; SameSite=Lax; Secure`;
}

/** The pick in a `document.cookie` string, or null. */
export function readLanguageCookie(cookies: string): Locale | null {
  const value = cookies.match(/(?:^|;\s*)ih_lang=([^;]*)/)?.[1];
  return LOCALES.find((l) => l === value) ?? null;
}
