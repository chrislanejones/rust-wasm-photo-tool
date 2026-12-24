// The language a person came with: a link from the website in Spanish, or the
// language they once picked on either side (`ih_lang`). Only "Match browser"
// listens to it, ahead of the browser's own list; a language picked in
// Settings always wins (ADR-125).
//
// Imports nothing from the app, for the reason i18n.ts gives.
import { languageCookie, readLanguageCookie } from "../../../shared/i18n/cookie";
import { LOCALES, type LanguageChoice, type Locale } from "../../../shared/i18n/locales";

/** `?lang=es`, kept for the tab so a reload does not lose it. */
const KEY = "ih-link-language";

let fromLink: Locale | null = null;

/** Take `?lang=` out of the address bar, so a bookmark or a copied address does
 *  not carry someone else's language. Once, before the first language is chosen. */
export function captureLanguageLink(): void {
  try {
    const url = new URL(window.location.href);
    const asked = url.searchParams.get("lang");
    if (asked !== null) {
      url.searchParams.delete("lang");
      window.history.replaceState(window.history.state, "", url);
      const known = LOCALES.find((l) => l === asked);
      if (known) sessionStorage.setItem(KEY, known);
    }
    fromLink = LOCALES.find((l) => l === sessionStorage.getItem(KEY)) ?? null;
  } catch {
    // Storage is off: the cookie and the browser still say something.
  }
}

/** Best first. The browser's list goes after these. */
export function languageHints(): Locale[] {
  const cookie = typeof document === "undefined" ? null : readLanguageCookie(document.cookie);
  return [fromLink, cookie].filter((l) => l !== null);
}

/** A language was picked in Settings: tell the website. "Match browser" forgets
 *  both hints, or it would keep matching something else. */
export function rememberLanguage(choice: LanguageChoice): void {
  fromLink = null;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing was kept there either.
  }
  const cookie = languageCookie(choice === "auto" ? null : choice, window.location.hostname);
  if (cookie) document.cookie = cookie;
}
