// Keeps the interface on the saved language. Imported by main.tsx, first thing.
import { showLanguage } from "@/lib/i18n";
import { readPreferences, subscribePreferences } from "@/lib/preferences";

const follow = () => showLanguage(readPreferences().language);

/** Settles when the first language is in place. main.tsx waits for it, so a
 *  Spanish reader never sees a flash of English. Never rejects. */
export const languageReady: Promise<void> = follow();
subscribePreferences(() => void follow());
if (typeof window !== "undefined") window.addEventListener("languagechange", () => void follow());
