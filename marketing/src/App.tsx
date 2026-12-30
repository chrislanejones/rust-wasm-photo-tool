import { Suspense, lazy, use, useCallback, useEffect, useState } from "react";
import { Routes, Route, useLocation } from "react-router";
import SiteHeader from "./components/site/SiteHeader";
import SiteFooter from "./components/site/SiteFooter";
import NajiBanner from "./components/site/NajiBanner";
import LanguageOffer from "./components/site/LanguageOffer";
import { MiniPlayer, NarrationProvider } from "./components/Narration";
import { site } from "./i18n/en-US/site";
import { locale, readPath } from "./i18n/locale";
import { loadWords, words } from "./i18n/words";
import useHead from "./useHead";
import { trackPageView } from "./lib/analytics";
import { PAGE_ROUTES, pageWords, type LazyPage } from "./routes";

/* The ⌘K search is its own chunk, mounted once the page is idle (closed, so its
 * first open still fades in). Rendering it into every prerendered page would put
 * its ~150 results in each page's HTML and its data in the entry bundle. A ⌘K
 * pressed before then mounts it straight away. */
const loadPalette = async () => {
  const [palette] = await Promise.all([
    import("./components/CommandPalette"),
    loadWords(locale(), ["palette", "featureCards", "posts"]),
  ]);
  return palette;
};
const CommandPalette = lazy(loadPalette);

/** A page, once its words are here. The old page stays up meanwhile, as it does
 *  for the page's chunk. */
function PageInItsLanguage({ path, page: { Component } }: { path: string; page: LazyPage }) {
  const wait = pageWords(path);
  if (wait) use(wait);
  return <Component />;
}

/** Client-side routing keeps the scroll position across pages, which is the
 *  wrong default for a set of documents: follow a link and you land halfway
 *  down the next one. Jump to the top — unless the link carried a hash, in
 *  which case honour that instead. */
function ScrollBehaviour() {
  const { pathname, hash, state } = useLocation();
  // A navigation that only switches a view in place (the design system's tabs)
  // asks to keep the scroll where it is.
  const keepScroll = (state as { keepScroll?: boolean } | null)?.keepScroll === true;

  useEffect(() => {
    if (keepScroll) return;
    if (hash) {
      // The target may mount in the same frame as the navigation, so wait for it.
      // By id, not querySelector(hash): a release link is #v9.50, and as a CSS
      // selector the dot makes that an invalid class, which throws.
      const id = requestAnimationFrame(() => {
        let target = hash.slice(1);
        try {
          target = decodeURIComponent(target);
        } catch {
          return;
        }
        document.getElementById(target)?.scrollIntoView();
      });
      return () => cancelAnimationFrame(id);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash, keepScroll]);

  return null;
}

export default function App() {
  // Title, description, canonical and JSON-LD follow the route. The prerendered
  // HTML already carries the right ones for the page a visitor lands on; this is
  // what keeps them right after a client-side navigation.
  useHead();

  // GA4's own page_view is switched off (see lib/analytics.ts), so this is the
  // only thing that counts a page — including the first. It sits AFTER
  // `useHead()` on purpose: effects in one component run in declaration order,
  // so the title is already the new route's by the time this reads it.
  const location = useLocation();
  const { pathname: analyticsPath, search: analyticsSearch } = location;
  // The page behind the address, whatever its language: /es/pricing is
  // /pricing. Pages see this one from useLocation().
  const { path } = readPath(analyticsPath);
  useEffect(() => {
    trackPageView(analyticsPath + analyticsSearch);
  }, [analyticsPath, analyticsSearch]);

  const [searchOpen, setSearchOpen] = useState(false);
  const [paletteMounted, setPaletteMounted] = useState(false);
  useEffect(() => {
    if (searchOpen) setPaletteMounted(true);
  }, [searchOpen]);
  useEffect(() => {
    let cancelled = false;
    const mount = () => {
      void loadPalette().then(() => !cancelled && setPaletteMounted(true));
    };
    const whenIdle = () => {
      if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(mount, { timeout: 4000 });
      else window.setTimeout(mount, 2000);
    };
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("load", whenIdle);
    };
  }, []);
  const toggleSearch = useCallback(() => setSearchOpen((o) => !o), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  // ⌘K on a Mac, Ctrl-K elsewhere. Here rather than in the palette, because a
  // handler inside a closed (or not yet loaded) dialog can't open it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    // Above the routes so a narration survives a page change (Narration.tsx).
    <NarrationProvider>
      <div className="board--cream ih-site">
        <a className="skip" href="#main">
          {words(site)("skip")}
        </a>
        <ScrollBehaviour />
        {/* After the skip link, so that stays the first Tab stop. */}
        {path === "/" && <NajiBanner />}
        <SiteHeader onOpenSearch={toggleSearch} searchOpen={searchOpen} />
        <main id="main">
          {/* Pages are separate chunks (see routes.ts). The fallback never shows
              on a first load, because the page is preloaded before render, and a
              later navigation runs in a transition, which keeps the old page up
              until the new one is ready. It is here because lazy() requires it. */}
          <Suspense fallback={null}>
            <Routes location={{ ...location, pathname: path }}>
              {PAGE_ROUTES.map(({ path: route, page }) => (
                <Route key={route} path={route} element={<PageInItsLanguage path={path} page={page} />} />
              ))}
            </Routes>
          </Suspense>
        </main>
        <SiteFooter />
        <MiniPlayer />
        <LanguageOffer />
        {paletteMounted && (
          <Suspense fallback={null}>
            <CommandPalette open={searchOpen} onClose={closeSearch} />
          </Suspense>
        )}
      </div>
    </NarrationProvider>
  );
}
