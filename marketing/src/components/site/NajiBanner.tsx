import { site } from "../../i18n/en-US/site";
import { Link } from "../../i18n/Link";
import Rich from "../../i18n/Rich";
import { words } from "../../i18n/words";

/** The announcement above the homepage's bar. App renders it on "/" only. */
export default function NajiBanner() {
  const t = words(site);
  return (
    <aside aria-label={t("banner.label")} className="pf-banner">
      <Link to="/about#naji">
        <img src="/images/najiface.webp" alt="" width="36" height="36" />
        <span>
          <Rich text={t("banner.naji")} tags={{ b: (s) => <strong>{s}</strong> }} />
        </span>
        {/* A round end cap to match Naji's photo at the other end. */}
        <span aria-hidden="true" className="pf-banner__go">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </Link>
    </aside>
  );
}
