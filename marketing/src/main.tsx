import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App";
// tokens first — styles.css consumes every one of these custom properties.
import "./tokens.css";
import "./styles.css";
import "./pager.css";
// The blog posts' body vocabulary (figures, captions, code, sources).
import "./blog-post.css";
// The 2026-12 site: header, menu, footer and the shared responsive classes.
import "./site.css";
// One stylesheet per page. Imported here, not from the page, so the
// prerendered HTML links every rule a page needs before it hydrates.
import "./pages/Home.css";
import "./pages/NotFound.css";
import "./pages/Trail.css";
import "./pages/Features.css";
import "./pages/OpenRaster.css";
import "./pages/WhatIsOra.css";
import "./pages/OraToPng.css";
import "./pages/OraToPsd.css";
import "./pages/PsdViewer.css";
import "./pages/Ihorse.css";
import "./pages/Architecture.css";
import "./pages/Tools.css";
import "./pages/ToolLanding.css";
import "./pages/PhotopeaAlternative.css";
import "./pages/Pricing.css";
import "./pages/Blog.css";
import "./pages/BlogPost.css";
import "./pages/About.css";
import "./pages/Contact.css";
import "./pages/DesignSystem.css";
import "./pages/ComingSoon.css";
import "./pages/PrivacyPolicy.css";
import "./pages/TermsOfService.css";
import "./pages/Sitemap.css";
// After styles.css: its reduced-motion overrides have to win the cascade.
import "./animations.css";
import { initAnalytics } from "./lib/analytics";
import { HTML_LANG, readPath, setLocale } from "./i18n/locale";
import { preloadRoute } from "./routes";

initAnalytics();

const { locale: pageLocale } = readPath(window.location.pathname);
setLocale(pageLocale);

const container = document.getElementById("root")!;

/* Two mount paths, chosen by what's already in the container.
 *
 * A production build is prerendered (scripts/prerender.mjs), so #root arrives
 * full and the job is to ADOPT that markup — hydrate attaches listeners to the
 * nodes that are already painted. `createRoot().render()` on the same container
 * would discard every one of them and rebuild the tree from scratch, which
 * throws away the whole point of prerendering: the visitor watches a complete
 * page blank out and come back, and the work is done twice.
 *
 * `vite dev` serves index.html untouched, so #root is empty and there is nothing
 * to hydrate. Calling hydrateRoot on an empty container is not a no-op — React
 * reports the missing markup as a mismatch on every page load — so dev takes the
 * createRoot path instead. Branching on the container rather than on
 * `import.meta.env.PROD` keeps `vite preview` and any future non-prerendered
 * build correct too: the question is only ever "is there markup here?".
 */
const app = (
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);

/* The page's own chunk first (see routes.ts). prerender.mjs already lists it
 * as a <link rel="modulepreload">, so it has usually arrived before this line
 * runs. Hydrating before it resolves would leave the whole page inert until it
 * did. */
void preloadRoute(window.location.pathname).then(() => {
  // Each language has its own 404.html, reached by a rewrite in vercel.json. A
  // host without that rule sends the English one for /es/nothing. There the
  // words don't match, so the page is drawn again in the address's language.
  const translated = document.documentElement.lang === HTML_LANG[pageLocale];
  if (!translated) {
    document.documentElement.lang = HTML_LANG[pageLocale];
    container.replaceChildren();
  }
  if (container.firstElementChild) {
    hydrateRoot(container, app);
  } else {
    createRoot(container).render(app);
  }
});

/* Fetch the next page's chunk the moment a link to it is pointed at or
 * focused, so the click finds it already loaded. One delegated listener for
 * every internal link, nav, footer and body alike. A preload that has already
 * run is a no-op, so repeat hovers cost nothing. */
const prefetch = (e: Event) => {
  const a = (e.target as Element | null)?.closest?.("a[href^='/']");
  if (!a) return;
  const { pathname } = new URL((a as HTMLAnchorElement).href);
  // Another language is a full page load, which fetches its own.
  if (readPath(pathname).locale === pageLocale) void preloadRoute(pathname);
};
document.addEventListener("pointerover", prefetch, { passive: true });
document.addEventListener("focusin", prefetch);
document.addEventListener("touchstart", prefetch, { passive: true });
