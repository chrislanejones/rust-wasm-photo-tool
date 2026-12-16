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
        <span aria-hidden="true">&rarr;</span>
      </Link>
    </aside>
  );
}
