// The languages Image Horse speaks, and how a person's choice becomes one.
// ADR-125; the plan is docs/25-Localization-Plan.md.
//
// Rule for shared/i18n/: import only from inside shared/i18n/. The website
// reads this folder too, and must not pull the editor in with it.

export const LOCALES = ["en-US", "en-GB", "es", "fr"] as const;
export type Locale = (typeof LOCALES)[number];

export const SOURCE_LOCALE: Locale = "en-US";

/** Locales whose dictionaries are complete, so a person can be shown them.
 *  Adding one here makes the parity test demand every key of it. Until then
 *  neither `auto` nor a value synced from a newer build can reach it, and
 *  Settings does not offer it: nobody gets a half-empty Spanish. */
export const FINISHED_LOCALES: readonly Locale[] = ["en-US", "en-GB", "es", "fr"];

/** What is saved: the choice, never what `auto` came out as, so two synced
 *  devices on `auto` each follow their own browser. */
export type LanguageChoice = "auto" | Locale;
export const LANGUAGE_CHOICES: readonly LanguageChoice[] = ["auto", ...LOCALES];

/** Each language named in itself: a flag names a country, not a language. */
export const LOCALE_NAMES: Record<Locale, string> = {
  "en-US": "English (US)",
  "en-GB": "English (UK)",
  es: "Español",
  fr: "Français",
};

/** Languages no native speaker has read yet: both pickers mark them Beta. Take
 *  one out when its dictionary says `reviewed = true` (a test holds the two together). */
export const BETA_LOCALES: readonly Locale[] = ["es", "fr"];

/** English variants that spell the British way. Every other English
 *  (en-CA, plain en, …) reads as en-US. */
const BRITISH = new Set(["en-gb", "en-au", "en-ie", "en-nz"]);

/** One browser language tag as a locale, or null for a language we don't have. */
export function matchLocale(tag: string): Locale | null {
  const lower = tag.toLowerCase();
  if (BRITISH.has(lower)) return "en-GB";
  const language = lower.split("-")[0];
  if (language === "en") return "en-US";
  if (language === "es") return "es";
  if (language === "fr") return "fr";
  return null;
}

/** The locale to show for a saved choice. `languages` is the browser's list in
 *  order of preference; the first one we have finished wins. */
export function resolveLocale(
  choice: LanguageChoice,
  languages: readonly string[],
  finished: readonly Locale[] = FINISHED_LOCALES,
): Locale {
  if (choice !== "auto") return finished.includes(choice) ? choice : SOURCE_LOCALE;
  for (const tag of languages) {
    const locale = matchLocale(tag);
    if (locale && finished.includes(locale)) return locale;
  }
  return SOURCE_LOCALE;
}
