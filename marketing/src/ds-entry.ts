// The design-system surface of the marketing site.
//
// This file exists ONLY for /design-sync. The marketing site is a Vite app,
// not a published package: there is no `main`/`module`/`exports` and no
// `dist/` of components, so the converter has no entry to read. This is that
// entry, written by hand so the scope is explicit rather than whatever a
// synth-from-src heuristic happens to pick up.
//
// SCOPE — the marketing vocabulary, not the editor's primitives. The point of
// the sync is that a Claude Design mockup comes out already written in our
// tokens and class names, so what earns a place here is what a mockup would
// actually COMPOSE. Since the paper-and-ink redesign (12-2026) most of that
// vocabulary is CSS (site.css: .ih-tab, the outline rules, .ih-grid-*), and
// the components are the shell every page sits in:
//
//   SiteHeader  logo, Tools / Learn panel, phone sheet, Open editor
//   SiteFooter  the dark footer: closing line, horse, four link columns
//   Pager       page-at-a-time navigation (Trail Log; reusable by design)
//
// Deliberately NOT here, with reasons:
//   OraViewer / IhorseViewer  interactive file-drop surfaces; there is
//                             nothing to see without a file in hand.
//   FormatPage / LegalDoc     page scaffolding for specific pages.
//   NajiBanner                a single homepage bar, not a part.
//   Icons / NajiArabic        an icon map and one glyph.
//
// All three reach for react-router, so previews wrap in a MemoryRouter — see
// `provider` in .design-sync/config.json.
// Must be first — see the file for why.
import "./ds-shim";

export { default as SiteHeader } from "./components/site/SiteHeader";
export { default as SiteFooter } from "./components/site/SiteFooter";
export { default as Pager } from "./components/Pager";

// Re-exported so `cfg.provider.component` can resolve it: the provider has to
// be an export of THIS bundle (window.ImageHorseMarketing.*), not a bare npm
// import the preview runtime has no way to reach.
export { MemoryRouter } from "react-router";
