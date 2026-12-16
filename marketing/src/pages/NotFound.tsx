import { Link } from "react-router";
import { EDITOR_URL } from "../config";

/* The page for a URL that isn't one: one screen of ways back, not the whole
 * directory. The status code is the other half and cannot be set from here;
 * see the `404.html` note in scripts/prerender.mjs. */

const POPULAR = [
  { to: "/tools", label: "Explore the tools" },
  { to: "/ora-to-png", label: "Convert .ora to PNG" },
  { to: "/trail-log", label: "Trail Log" },
];

export default function NotFound() {
  return (
    <>
      <header className="ih-opening nf-head">
        <div className="nf-head__text">
          <p className="nf-eye">Error 404 &middot; page missing</p>
          <h1 className="ih-h1 nf-h1">
            That trail doesn&rsquo;t go <span className="nf-hl">anywhere.</span>
          </h1>
          <p className="nf-lede">The page may have moved. Let&rsquo;s get you back on track.</p>
          <div className="nf-actions">
            <Link to="/" className="cta cta--ink cta--lg">
              <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5M11 6l-6 6 6 6" />
              </svg>{" "}
              Go home
            </Link>
            <a className="cta cta--ink-outline cta--lg" href={EDITOR_URL}>
              Open the editor
            </a>
          </div>
          <p>
            <Link to="/sitemap" className="nf-map">
              Browse the site map
            </Link>
          </p>
        </div>
        <img
          className="nf-art"
          src="/images/horse404.webp"
          width="1200"
          height="800"
          alt="A bay horse stepping out through a torn hole in the page, looking back with a folded trail map in its mouth."
        />
      </header>
      <nav aria-label="Popular destinations" className="nf-popular">
        <p className="nf-eye">Popular destinations</p>
        {POPULAR.map((p) => (
          <Link key={p.to} to={p.to} className="nf-go">
            {p.label}{" "}
            <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 17L17 7M9 7h8v8" />
            </svg>
          </Link>
        ))}
      </nav>
    </>
  );
}
