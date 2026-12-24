// Keeps the interface on the saved language. Imported by main.tsx, first thing.
import { showLanguage } from "@/lib/i18n";
import { captureLanguageLink, rememberLanguage } from "@/lib/languageHint";
import { readPreferences, subscribePreferences } from "@/lib/preferences";

captureLanguageLink();

let picked = readPreferences().language;
const follow = () => showLanguage(picked);

/** Settles when the first language is in place. main.tsx waits for it, so a
 *  Spanish reader never sees a flash of English. Never rejects. */
export const languageReady: Promise<void> = follow();
subscribePreferences(() => {
  const { language } = readPreferences();
  // Any other setting being saved says nothing about the language.
  if (language !== picked) rememberLanguage(language);
  picked = language;
  void follow();
});
if (typeof window !== "undefined") window.addEventListener("languagechange", () => void follow());
