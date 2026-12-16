import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { CODEBERG_URL, EDITOR_URL, GITHUB_URL } from "../../config";
import { FOOTER_FORMATS, FOOTER_LEARN, FOOTER_SITE, FOOTER_TOOLS } from "../../site/nav";
import { CHRISTMAS } from "../../site/season";

/** Stamped at build time (vite.config.ts), so the prerendered HTML and the
 *  hydrated page always agree on it. */
const YEAR = __BUILD_YEAR__;

const eyebrow = {
  font: "500 var(--text-xs) var(--font-outlier)",
  letterSpacing: ".08em",
  textTransform: "uppercase",
  color: "var(--color-ink-2)",
} as const;

function Column({ label, links, flex, more }: { label: string; links: { to: string; label: string }[]; flex: string; more?: string }) {
  return (
    <nav aria-label={label} style={{ flex, minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--space-xs)" }}>
      <p style={eyebrow}>{more ? <Link to={more}>{label} · see all</Link> : label}</p>
      <div
        className="ih-footer__links"
        style={
          links.length > 6
            ? { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "0 var(--space-md)", fontSize: "var(--text-sm)" }
            : { display: "flex", flexDirection: "column", fontSize: "var(--text-sm)" }
        }
      >
        {links.map((l) => (
          <Link key={l.to} to={l.to}>
            {l.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

/** The footer horse. At Christmas it gallops (a 6 s loop, a transparent
 *  animated WebP cut from horsexmas.mp4) once the footer is near the screen,
 *  unless the visitor asked for reduced motion; the prerendered page, and
 *  anyone who wants things still, get the still picture. */
function FooterHorse() {
  const [gallop, setGallop] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!CHRISTMAS || !el || typeof IntersectionObserver === "undefined") return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let near = false;
    const sync = () => setGallop(near && !calm.matches);
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        near = true;
        seen.disconnect();
        sync();
      },
      { rootMargin: "300px 0px" },
    );
    seen.observe(el);
    calm.addEventListener("change", sync);
    return () => {
      seen.disconnect();
      calm.removeEventListener("change", sync);
    };
  }, []);

  return (
    <img
      ref={ref}
      src={!CHRISTMAS ? "/images/horse.webp" : gallop ? "/images/horsexmas-gallop.webp" : "/images/horsexmas.webp"}
      alt=""
      width={260}
      height={149}
      loading="lazy"
      style={{ flex: "0 1 260px", minWidth: 0, width: 260, height: "auto", aspectRatio: "840 / 480" }}
    />
  );
}

export default function SiteFooter() {
  return (
    <footer
      className="ih-footer ih-foot-pad"
      style={{
        background: "var(--color-paper)",
        color: "var(--color-ink)",
        padding: "var(--space-2xl) var(--page-gutter) var(--space-xl)",
        display: "flex",
        flexDirection: "column",
        gap: "var(--space-xl)",
      }}
    >
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "var(--space-lg)" }}>
        <p style={{ flex: "1 1 20rem", maxWidth: "20ch", fontSize: "var(--text-section)", fontWeight: 700, letterSpacing: "-0.035em", lineHeight: 1.08 }}>
          Your pictures, your computer. The cloud only when you ask.
        </p>
        <FooterHorse />
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          gap: "var(--space-xl) var(--space-lg)",
          paddingTop: "var(--space-xl)",
          borderTop: "1px solid var(--color-rule)",
        }}
      >
        <div style={{ flex: "1.4 1 15rem", maxWidth: "20rem", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "var(--space-sm)" }}>
          <Link to="/" style={{ display: "flex", alignItems: "center", gap: "var(--space-xs)", fontWeight: 700, textDecoration: "none" }}>
            <img src="/images/logo.webp" alt="" width={44} height={44} loading="lazy" /> Image Horse
          </Link>
          <p style={{ fontSize: "var(--text-sm)", color: "var(--color-ink-2)" }}>
            Image Horse is a free online photo editor for cropping, resizing, annotating, compressing, retouching and organizing images. Most editing
            happens directly in your browser, so your photos don&rsquo;t need to be uploaded just to edit them.
          </p>
          <a className="cta cta--outline" href={EDITOR_URL} style={{ background: "transparent" }}>
            Open the editor
          </a>
        </div>
        <Column label="Tools" links={FOOTER_TOOLS} flex="2 1 17rem" more="/tools" />
        <Column label="File formats" links={FOOTER_FORMATS} flex="1 1 8.5rem" />
        <Column label="Learn" links={FOOTER_LEARN} flex="1 1 7rem" />
        <Column label="Image Horse" links={FOOTER_SITE} flex="1 1 7.5rem" />
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--space-xs) var(--space-lg)",
          paddingTop: "var(--space-md)",
          borderTop: "1px solid var(--color-rule)",
          fontSize: "var(--text-sm)",
          color: "var(--color-ink-2)",
        }}
      >
        <p>&copy; {YEAR} Chris Lane Jones. Made with &hearts; from Florida. The source code is MIT licensed.</p>
        <p style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-md)" }}>
          <a href={GITHUB_URL}>Source on GitHub</a>
          <a href={CODEBERG_URL}>Codeberg</a>
          <Link to="/design-system">Design System</Link>
        </p>
      </div>
    </footer>
  );
}
