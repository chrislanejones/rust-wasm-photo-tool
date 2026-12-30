// The editor's active language (ADR-125). lib/language.ts keeps it on
// `Preferences.language`; on "auto" it follows the link or cookie that brought
// the person here (languageHint.ts), then the browser, live.
//
// Imports nothing else from the app: preferences.ts reaches files that need `t`, so
// importing it here would be a loop that breaks at startup.
//
//   In a component:  const t = useT();  t("settings.general.idle.title")
//   Anywhere else:   t("…"), read at the moment it is needed. Never at module
//                    level: that would freeze the language the tab opened in.
//   In a registry:   get label() { return t("…"); }, read again each time. Do
//                    not spread or copy the object at module level.
import { useSyncExternalStore } from "react";
import { resolveLocale, type LanguageChoice, type Locale } from "../../../shared/i18n/locales";
import { createTranslate, type Overlay, type Translate } from "../../../shared/i18n/t";
import { editorEnGB } from "../../../shared/i18n/editor/en-GB";
import { editorEnUS, type EditorDictionary } from "../../../shared/i18n/editor/en-US";
import { languageHints } from "./languageHint";
import { formatDate as dateIn, formatNumber as numberIn } from "../../../shared/i18n/format";

type EditorTranslate = Translate<EditorDictionary>;
export type MessageKey = keyof EditorDictionary;

interface Active {
  locale: Locale;
  t: EditorTranslate;
}

/** Spanish and French are fetched only for a person who reads them. */
const FETCHED: Partial<Record<Locale, () => Promise<Overlay<EditorDictionary>>>> = {
  es: () => import("../../../shared/i18n/editor/es").then((m) => m.editorES),
  fr: () => import("../../../shared/i18n/editor/fr").then((m) => m.editorFR),
};

const activeFor = (locale: Locale, overlay: Overlay<EditorDictionary>): Active => ({
  locale,
  t: createTranslate(locale, editorEnUS, overlay),
});
const english = activeFor("en-US", {});

let choice: LanguageChoice = "auto";
function wantedLocale(): Locale {
  const languages = typeof navigator === "undefined" ? [] : (navigator.languages ?? []);
  return resolveLocale(choice, [...languageHints(), ...languages]);
}

let active = english;
const listeners = new Set<() => void>();

/** Screen readers choose their voice, and browsers their hyphenation and
 *  "translate this page?" bar, from these two. */
function markDocument() {
  if (typeof document === "undefined") return;
  document.documentElement.lang = active.locale;
  document.documentElement.dir = "ltr";
}

function show(next: Active) {
  active = next;
  markDocument();
  for (const listener of listeners) listener();
}

/** Switch to the wanted language. At once for English; after its file arrives
 *  for the others. If it can't arrive (offline), the language stays as it is. */
export async function showLanguage(chosen: LanguageChoice): Promise<void> {
  choice = chosen;
  const locale = wantedLocale();
  if (locale === active.locale) return;
  const fetchOverlay = FETCHED[locale];
  if (!fetchOverlay) return show(activeFor(locale, locale === "en-GB" ? editorEnGB : {}));
  try {
    const overlay = await fetchOverlay();
    // The choice may have changed while the file was on its way.
    if (wantedLocale() === locale && active.locale !== locale) show(activeFor(locale, overlay));
  } catch (error) {
    console.error(`Couldn't load the ${locale} dictionary:`, error);
  }
}

markDocument();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
const snapshot = () => active;

export const t: EditorTranslate = (key, ...args) => active.t(key, ...args);

/** Run `read` with every `t` answering in English. For voice, whose grammar is
 *  English whatever the interface says. Synchronous code only. */
export function inEnglish<T>(read: () => T): T {
  const shown = active;
  active = english;
  try {
    return read();
  } finally {
    active = shown;
  }
}

/** `t` for a component: it re-renders when the language changes. */
export function useT(): EditorTranslate {
  return useSyncExternalStore(subscribe, snapshot, snapshot).t;
}

/** The language itself, for what is not in our dictionaries. */
export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, snapshot, snapshot).locale;
}

export const formatNumber = (value: number, options?: Intl.NumberFormatOptions) =>
  numberIn(active.locale, value, options);
export const formatDate = (value: Date | number, options: Intl.DateTimeFormatOptions) =>
  dateIn(active.locale, value, options);
