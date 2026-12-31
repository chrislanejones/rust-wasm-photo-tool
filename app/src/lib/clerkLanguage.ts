// The words in Clerk's sign-in window and account menu, in the app's language.
// Code only: nothing in Clerk's own settings changes. US English hands Clerk
// nothing, so it says its own words; the other languages come from Clerk's
// package, each fetched only for a person who reads it.
import { useEffect, useState, type ComponentProps } from "react";
import type { ClerkProvider } from "@clerk/clerk-react";
import { useLocale } from "@/lib/i18n";
import type { Locale } from "../../../shared/i18n/locales";

type ClerkWords = ComponentProps<typeof ClerkProvider>["localization"];

/** Clerk has two Spanishes: Spain's for a browser from Spain, Mexico's for any
 *  other. The rule voice picks an accent by, where the default is es-US. */
function spanish(): Promise<ClerkWords> {
  const region = navigator.languages.find((l) => /^es-[a-z]{2}$/i.test(l));
  return region?.toLowerCase() === "es-es"
    ? import("@clerk/localizations/es-ES").then((m) => m.esES)
    : import("@clerk/localizations/es-MX").then((m) => m.esMX);
}

const WORDS: Partial<Record<Locale, () => Promise<ClerkWords>>> = {
  "en-GB": () => import("@clerk/localizations/en-GB").then((m) => m.enGB),
  es: spanish,
  fr: () => import("@clerk/localizations/fr-FR").then((m) => m.frFR),
};

/** For ClerkProvider's `localization`, which Clerk follows when it changes. */
export function useClerkWords(): ClerkWords {
  const locale = useLocale();
  const [words, setWords] = useState<ClerkWords>();
  useEffect(() => {
    let current = true;
    const load = WORDS[locale] ?? (async () => undefined);
    load().then(
      (loaded) => current && setWords(loaded),
      // Offline: sign-in needs the network anyway, and keeps the words it has.
      (error: unknown) => console.error(`Couldn't load the ${locale} sign-in words:`, error),
    );
    return () => {
      current = false;
    };
  }, [locale]);
  return words;
}
