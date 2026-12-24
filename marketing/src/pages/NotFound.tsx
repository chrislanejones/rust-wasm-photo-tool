import { site } from "../i18n/en-US/site";
import { Link, editorUrl } from "../i18n/Link";
import Rich from "../i18n/Rich";
import { words } from "../i18n/words";

/* The page for a URL that isn't one: one screen of ways back, not the whole
 * directory. The status code is the other half and cannot be set from here;
 * see the `404.html` note in scripts/prerender.mjs. */

const POPULAR = [
  { to: "/tools", label: "404.popular.tools" },
  { to: "/ora-to-png", label: "404.popular.png" },
  { to: "/trail-log", label: "404.popular.log" },
] as const;

export default function NotFound() {
  const t = words(site);
  return (
    <>
      <header className="ih-opening nf-head">
        <div className="nf-head__text">
          <p className="nf-eye">{t("404.eye")}</p>
          <h1 className="ih-h1 nf-h1">
            <Rich text={t("404.heading")} tags={{ mark: (s) => <span className="nf-hl">{s}</span> }} />
          </h1>
          <p className="nf-lede">{t("404.lede")}</p>
          <div className="nf-actions">
            <Link to="/" className="cta cta--ink cta--lg">
              <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5M11 6l-6 6 6 6" />
              </svg>{" "}
              {t("404.home")}
            </Link>
            <a className="cta cta--ink-outline cta--lg" href={editorUrl()}>
              {t("editor.open")}
            </a>
          </div>
          <p>
            <Link to="/sitemap" className="nf-map">
              {t("404.map")}
            </Link>
          </p>
        </div>
        <img
          className="nf-art"
          src="/images/horse404.webp"
          width="1200"
          height="800"
          alt={t("404.art")}
        />
      </header>
      <nav aria-label={t("404.popular")} className="nf-popular">
        <p className="nf-eye">{t("404.popular")}</p>
        {POPULAR.map((p) => (
          <Link key={p.to} to={p.to} className="nf-go">
            {t(p.label)}{" "}
            <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 17L17 7M9 7h8v8" />
            </svg>
          </Link>
        ))}
      </nav>
    </>
  );
}
