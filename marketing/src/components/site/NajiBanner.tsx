import { Link } from "react-router";

/** The announcement above the homepage's bar. App renders it on "/" only. */
export default function NajiBanner() {
  return (
    <aside aria-label="Announcement" className="pf-banner">
      <Link to="/about#naji">
        <img src="/images/najiface.webp" alt="" width="36" height="36" />
        <span>
          We&rsquo;re working on bringing <strong>Naji</strong> &mdash; the horse behind the name &mdash; home to the
          First Coast.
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
