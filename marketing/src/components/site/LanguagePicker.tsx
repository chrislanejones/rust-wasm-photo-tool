import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { BETA_LOCALES, LOCALES, LOCALE_NAMES, type Locale } from "../../../../shared/i18n/locales";
import { correctionHash, type Correction } from "../../../../shared/i18n/correction";
import { languageCookie } from "../../../../shared/i18n/cookie";
import { site } from "../../i18n/en-US/site";
import { HTML_LANG, isTranslated, locale, pathIn, readPath } from "../../i18n/locale";
import { lineWith, words } from "../../i18n/words";

/* The language of the site: a flag button in the bar, a row in the phone menu
 * and a row in the footer. Every choice is a plain link to this page in that
 * language, so it works before (and without) the scripts, and a crawler
 * follows it. Picking one is remembered in `ih_lang` for the editor (ADR-125).
 *
 * Flags are drawings, never emoji (Windows shows those as two letters), and
 * only decoration: a flag names a country, so every choice is also written in
 * its own language. Spanish gets Spain's civil flag, the one without the coat
 * of arms, which would be a smudge at this size (Chris, 12-28-2026). The editor
 * draws the same four (app/src/components/icons/flags.tsx). */
const ART: Record<Locale, ReactNode> = {
  "en-US": (
    <>
      <path fill="#fff" d="M0 0h60v40H0z" />
      <path stroke="#b22234" strokeWidth={40 / 13} d={[0, 2, 4, 6, 8, 10, 12].map((i) => `M0 ${((i + 0.5) * 40) / 13}h60`).join("")} />
      <path fill="#3c3b6e" d={`M0 0h26v${(7 * 40) / 13}H0z`} />
      <path stroke="#fff" strokeWidth={3} strokeLinecap="round" d="M5 5h.01M13 5h.01M21 5h.01M9 11h.01M17 11h.01M5 17h.01M13 17h.01M21 17h.01" />
    </>
  ),
  "en-GB": (
    <>
      <path fill="#012169" d="M0 0h60v40H0z" />
      <path stroke="#fff" strokeWidth={8} d="M0 0l60 40M60 0L0 40" />
      <path stroke="#c8102e" strokeWidth={3} d="M0 0l60 40M60 0L0 40" />
      <path stroke="#fff" strokeWidth={13} d="M30 0v40M0 20h60" />
      <path stroke="#c8102e" strokeWidth={8} d="M30 0v40M0 20h60" />
    </>
  ),
  es: (
    <>
      <path fill="#aa151b" d="M0 0h60v40H0z" />
      <path fill="#f1bf00" d="M0 10h60v20H0z" />
    </>
  ),
  fr: (
    <>
      <path fill="#fff" d="M0 0h60v40H0z" />
      <path fill="#002654" d="M0 0h20v40H0z" />
      <path fill="#ce1126" d="M40 0h20v40H40z" />
    </>
  ),
};

function Flag({ of }: { of: Locale }) {
  return (
    <svg className="ih-flag" aria-hidden="true" viewBox="0 0 60 40" width="24" height="16">
      {ART[of]}
    </svg>
  );
}

const remember = (choice: Locale) => {
  const cookie = languageCookie(choice, window.location.hostname);
  if (cookie) document.cookie = cookie;
};

function Choices({ autoFocusOn }: { autoFocusOn?: Locale }) {
  // This page in each language; its home page where it has no translation.
  const { pathname } = useLocation();
  const { path } = readPath(pathname);
  const page = isTranslated(path) ? path : "/";
  const current = locale();
  const t = words(site);
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (autoFocusOn) ref.current?.querySelector<HTMLElement>("[aria-current]")?.focus();
  }, [autoFocusOn]);
  return (
    <ul ref={ref}>
      {LOCALES.map((l) => (
        <li key={l}>
          <a
            href={pathIn(l, page)}
            lang={HTML_LANG[l]}
            hrefLang={HTML_LANG[l]}
            aria-current={l === current ? "true" : undefined}
            onClick={() => remember(l)}
          >
            <Flag of={l} />
            {LOCALE_NAMES[l]}
            {BETA_LOCALES.includes(l) && <> <span className="ih-beta">{t("language.beta")}</span></>}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** The Contact form with this page filled in, and the words that were selected
 *  when it was pressed. Under a Beta language's choices, and by a machine-read
 *  recording (PostAudio). */
export function SendCorrection() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const at = locale();
  const t = words(site);
  // Pressing a link can drop the selection before the click arrives.
  const selected = useRef("");
  const keep = () => (selected.current = window.getSelection()?.toString().trim() ?? "");
  // Inside a page the router's address has no language (App.tsx); in the bar
  // and the footer it does.
  const plain = pathname.replace(/(.)\/+$/, "$1");
  const page = readPath(plain).locale === at ? plain : pathIn(at, plain);
  return (
    <a
      className="ih-correct"
      href={pathIn(at, "/contact") + correctionHash({ page })}
      title={t("language.correct.tip")}
      onPointerDown={keep}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return; // a new tab: the address carries the page
        e.preventDefault();
        const text = selected.current;
        // Handed over inside the page, so it is never in an address analytics sees.
        const correction: Correction = { page, line: lineWith(text), text };
        void navigate(pathIn(at, "/contact"), { state: { correction } });
      }}
    >
      {t("language.correct")}
    </a>
  );
}

/** The four languages in a row: the footer and the phone menu. */
export function LanguageLinks({ className }: { className: string }) {
  return (
    <nav className={className} aria-label={words(site)("language.title")}>
      <Choices />
      {BETA_LOCALES.includes(locale()) && <SendCorrection />}
    </nav>
  );
}

/** The flag in the bar, and the list it opens. */
export function LanguagePicker() {
  const t = words(site);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    const away = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
    };
  }, [open]);

  const current = locale();
  return (
    <div className="ih-lang" ref={box}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="ih-lang-list"
        aria-label={t("language.label", { language: LOCALE_NAMES[current] })}
        title={t("language.title")}
        onClick={() => setOpen((o) => !o)}
      >
        <Flag of={current} />
      </button>
      {open && (
        <nav className="ih-lang__list" id="ih-lang-list" aria-label={t("language.title")}>
          <Choices autoFocusOn={current} />
          {BETA_LOCALES.includes(locale()) && <SendCorrection />}
        </nav>
      )}
    </div>
  );
}
