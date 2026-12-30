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
import type { voiceWords as voiceWordsSource } from "../../../shared/i18n/editor/en-US/voiceWords";
import { languageHints } from "./languageHint";
import { formatDate as dateIn, formatNumber as numberIn } from "../../../shared/i18n/format";

type EditorTranslate = Translate<EditorDictionary>;
export type MessageKey = keyof EditorDictionary;

/** What Voice hears in Spanish or French, and the English it stands for
 *  (ADR-126). Not in `EditorDictionary`: nothing shows these, and English
 *  has no use for them. */
export type VoiceWordKey = keyof typeof voiceWordsSource;
export type VoiceWords = Readonly<Record<VoiceWordKey, string>>;
/** One row of the help sheet: `voice.does.*` says what it does. */
export type HelpId = MessageKey extends infer K ? (K extends `voice.does.${infer Id}` ? Id : never) : never;
interface Spoken {
  source: VoiceWords;
  words: VoiceWords;
}

interface Active {
  locale: Locale;
  t: EditorTranslate;
  spoken: Spoken | null;
}

/** Spanish and French are fetched only for a person who reads them. */
const FETCHED: Partial<Record<Locale, () => Promise<{ overlay: Overlay<EditorDictionary>; words: VoiceWords }>>> = {
  es: () => import("../../../shared/i18n/editor/es").then((m) => ({ overlay: m.editorES, words: m.voiceWords })),
  fr: () => import("../../../shared/i18n/editor/fr").then((m) => ({ overlay: m.editorFR, words: m.voiceWords })),
};
const spokenSource = () => import("../../../shared/i18n/editor/en-US/voiceWords").then((m) => m.voiceWords);

const activeFor = (locale: Locale, overlay: Overlay<EditorDictionary>, spoken: Spoken | null = null): Active => ({
  locale,
  spoken,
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
  const fetched = FETCHED[locale];
  if (!fetched) return show(activeFor(locale, locale === "en-GB" ? editorEnGB : {}));
  try {
    const [{ overlay, words }, source] = await Promise.all([fetched(), spokenSource()]);
    // The choice may have changed while the file was on its way.
    if (wantedLocale() === locale && active.locale !== locale) show(activeFor(locale, overlay, { source, words }));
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

/** The language on screen now. Changes with it: don't keep it. */
export const activeLocale = (): Locale => active.locale;

/** The words Voice hears beside English, or null in English. */
export const spokenWords = (): Spoken | null => active.spoken;

/** Run `read` with every `t` answering in English. For voice, whose
 *  matcher is English whatever the interface says. Synchronous code only. */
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
