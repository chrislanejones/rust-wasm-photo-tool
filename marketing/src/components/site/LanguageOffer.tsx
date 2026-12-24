import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { languageCookie, readLanguageCookie } from "../../../../shared/i18n/cookie";
import { matchLocale, type Locale } from "../../../../shared/i18n/locales";
import { HTML_LANG, isTranslated, pathIn, readPath } from "../../i18n/locale";

/* "¿Ver esta página en español?", once, to a reader whose browser is in a
 * language this page also exists in. The site never redirects (ADR-125): a
 * link opens what it says it opens. Said in the language it offers, so its
 * words are here and not in the page's dictionary. */
const OFFER = {
  es: { ask: "¿Ver esta página en español?", yes: "Ver en español", no: "No, gracias" },
  fr: { ask: "Voir cette page en français ?", yes: "Voir en français", no: "Non merci" },
};
type Offered = keyof typeof OFFER;

const ANSWERED = "ih-language-offer";

function wanted(): Offered | null {
  try {
    if (localStorage.getItem(ANSWERED)) return null;
  } catch {
    return null; // Storage is off: it would ask on every page.
  }
  // A language picked here before says more than the browser does.
  const first: Locale | null = readLanguageCookie(document.cookie) ?? matchLocale(navigator.languages?.[0] ?? "");
  return first === "es" || first === "fr" ? first : null;
}

const answered = () => {
  try {
    localStorage.setItem(ANSWERED, "1");
  } catch {
    // Nothing to remember it with.
  }
};

export default function LanguageOffer() {
  const { pathname } = useLocation();
  const { locale, path } = readPath(pathname);
  // After mount: the prerendered page can't know the reader's browser.
  const [offer, setOffer] = useState<Offered | null>(null);
  useEffect(() => setOffer(wanted()), []);
  // Only from English: whoever opened the French page wanted French.
  if (!offer || !HTML_LANG[locale].startsWith("en") || !isTranslated(path)) return null;
  const say = OFFER[offer];
  return (
    <aside className="ih-offer" lang={HTML_LANG[offer]} aria-label={say.ask}>
      <p>{say.ask}</p>
      <a
        className="cta cta--ink"
        href={pathIn(offer, path)}
        onClick={() => {
          answered();
          const cookie = languageCookie(offer, window.location.hostname);
          if (cookie) document.cookie = cookie;
        }}
      >
        {say.yes}
      </a>
      <button
        type="button"
        onClick={() => {
          answered();
          setOffer(null);
        }}
      >
        {say.no}
      </button>
    </aside>
  );
}
