// The editor's active language (ADR-125). Follows `Preferences.language`; on
// "auto" it follows the browser, live.
//
//   In a component:  const t = useT();  t("settings.general.idle.title")
//   Anywhere else:   t("…"), read at the moment it is needed. Never at module
//                    level: that would freeze the language the tab opened in.
import { useSyncExternalStore } from "react";
import { resolveLocale, type Locale } from "../../../shared/i18n/locales";
import { createTranslate, type Translate } from "../../../shared/i18n/t";
import { editorEnGB } from "../../../shared/i18n/editor/en-GB";
import { editorEnUS, type EditorDictionary } from "../../../shared/i18n/editor/en-US";
import { formatDate as dateIn, formatNumber as numberIn } from "../../../shared/i18n/format";
import { readPreferences, subscribePreferences } from "@/lib/preferences";

type EditorTranslate = Translate<EditorDictionary>;
export type MessageKey = keyof EditorDictionary;

interface Active {
  locale: Locale;
  t: EditorTranslate;
}

function activeFor(locale: Locale): Active {
  return { locale, t: createTranslate(locale, editorEnUS, locale === "en-GB" ? editorEnGB : {}) };
}

function wantedLocale(): Locale {
  const languages = typeof navigator === "undefined" ? [] : (navigator.languages ?? []);
  return resolveLocale(readPreferences().language, languages);
}

let active = activeFor(wantedLocale());
const listeners = new Set<() => void>();

/** Screen readers choose their voice, and browsers their hyphenation and
 *  "translate this page?" bar, from these two. */
function markDocument() {
  if (typeof document === "undefined") return;
  document.documentElement.lang = active.locale;
  document.documentElement.dir = "ltr";
}

function refresh() {
  const locale = wantedLocale();
  if (locale === active.locale) return;
  active = activeFor(locale);
  markDocument();
  for (const listener of listeners) listener();
}

markDocument();
subscribePreferences(refresh);
if (typeof window !== "undefined") window.addEventListener("languagechange", refresh);

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
const snapshot = () => active;

export const t: EditorTranslate = (key, ...args) => active.t(key, ...args);

/** `t` for a component: it re-renders when the language changes. */
export function useT(): EditorTranslate {
  return useSyncExternalStore(subscribe, snapshot, snapshot).t;
}

export const formatNumber = (value: number, options?: Intl.NumberFormatOptions) =>
  numberIn(active.locale, value, options);
export const formatDate = (value: Date | number, options: Intl.DateTimeFormatOptions) =>
  dateIn(active.locale, value, options);
