// The site's links. Every page uses these, never react-router's own: write
// `to="/pricing"` and the reader stays in their language.
//
// A page with no translation keeps its plain address, and going there from
// another language is a full load (see locale.ts). `hrefLang` tells a screen
// reader and a search engine it is in English; site.css shows an "EN" mark.
import { Link as RouterLink, NavLink as RouterNavLink, type LinkProps, type NavLinkProps } from "react-router";
import { EDITOR_URL } from "../config";
import { isTranslated, locale, pathIn } from "./locale";

/** `to` as this language addresses it, and whether that leaves the language. */
export function linkTo(to: string): { href: string; english: boolean } {
  const at = locale();
  if (at === "en-US" || !to.startsWith("/")) return { href: to, english: false };
  const page = to.split(/[?#]/)[0]!;
  return isTranslated(page) ? { href: pathIn(at, to), english: false } : { href: to, english: true };
}

export function Link({ to, state, ...rest }: Omit<LinkProps, "to"> & { to: string }) {
  const { href, english } = linkTo(to);
  if (!english) return <RouterLink to={href} state={state} {...rest} />;
  const { replace: _r, relative: _l, preventScrollReset: _p, viewTransition: _v, reloadDocument: _d, discover: _s, prefetch: _f, ...anchor } = rest;
  return <a href={href} hrefLang="en" {...anchor} />;
}

/** For the bar's links, which all go to translated pages. */
export function NavLink({ to, ...rest }: Omit<NavLinkProps, "to"> & { to: string }) {
  return <RouterNavLink to={linkTo(to).href} {...rest} />;
}

/** The editor, opened in this page's language. Only the editor's own Match
 *  browser listens to it (app/src/lib/languageHint.ts). `path` may carry a query. */
export function editorUrl(path = ""): string {
  const at = locale();
  if (at === "en-US") return `${EDITOR_URL}${path}`;
  return `${EDITOR_URL}${path || "/"}${path.includes("?") ? "&" : "?"}lang=${at}`;
}
