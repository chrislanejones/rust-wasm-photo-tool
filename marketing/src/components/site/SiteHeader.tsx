import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLocation } from "react-router";
import {
  ArrowRight,
  Blocks,
  BookOpen,
  Crop,
  Droplets,
  Eraser,
  FileImage,
  FileOutput,
  Files,
  Grid2x2,
  History,
  Images,
  Info,
  Layers,
  LayoutGrid,
  Map as MapIcon,
  Minimize2,
  Palette,
  PenLine,
  Save,
  Scaling,
  Scissors,
  SlidersHorizontal,
  Stamp,
  type LucideIcon,
} from "lucide-react";
import { site } from "../../i18n/en-US/site";
import { Link, NavLink, editorUrl } from "../../i18n/Link";
import { words } from "../../i18n/words";
import { ALL_TOOLS, LEARN, MENU_LEARN, MENU_TOOLS, type MenuIcon } from "../../site/nav";
import { SearchIcon } from "../Icons";
import { LanguageLinks, LanguagePicker } from "./LanguagePicker";

const ICONS: Record<MenuIcon, LucideIcon> = {
  sliders: SlidersHorizontal,
  scissors: Scissors,
  eraser: Eraser,
  stamp: Stamp,
  crop: Crop,
  scaling: Scaling,
  minimize: Minimize2,
  images: Images,
  pen: PenLine,
  droplets: Droplets,
  grid: Grid2x2,
  all: LayoutGrid,
  book: BookOpen,
  map: MapIcon,
  info: Info,
  blocks: Blocks,
  palette: Palette,
  history: History,
  save: Save,
  layers: Layers,
  files: Files,
  "file-image": FileImage,
  "file-output": FileOutput,
};

type Drop = "tools" | "learn" | null;

interface Hover {
  eye: string;
  title: string;
  desc: string;
  to: string;
  srv?: string;
}

const two = (n: number) => String(n).padStart(2, "0");

/** The down-arrow that marks Tools and Learn as menus. It turns over while
 *  its panel is open (site.css). */
function Chevron() {
  return (
    <svg
      className="ih-chev"
      aria-hidden="true"
      viewBox="0 0 12 12"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2.5 4.5 6 8l3.5-3.5" />
    </svg>
  );
}

/** The bar at the top of every page, its Tools and Learn panels on a desktop,
 *  and the full-screen menu on a phone. */
interface Props {
  /** Opens the ⌘K search. Optional so the header can be shown on its own
   *  (the design-sync preview); without it there is no search button. */
  onOpenSearch?: () => void;
  searchOpen?: boolean;
}

export default function SiteHeader({ onOpenSearch, searchOpen = false }: Props) {
  const t = words(site);
  const [drop, setDrop] = useState<Drop>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  const [sheet, setSheet] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  // "⌘K" or "Ctrl K", decided after mount: the prerendered HTML can't know the
  // reader's platform, and guessing would make hydration disagree.
  const [keys, setKeys] = useState("");
  useEffect(() => {
    setKeys(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "⌘K" : "Ctrl K");
  }, []);

  // A page change closes everything.
  useEffect(() => {
    setDrop(null);
    setHover(null);
    setSheet(false);
  }, [pathname]);

  // The panel closes on Escape and on a click anywhere outside the header.
  useEffect(() => {
    if (!drop) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrop(null);
    };
    const onDown = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) setDrop(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [drop]);

  // The phone menu holds the page still, closes on Escape, and hands focus
  // back to the button that opened it.
  useEffect(() => {
    if (!sheet) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheet(false);
      // Keep Tab inside the menu: the page behind it is covered.
      if (e.key === "Tab" && sheetRef.current) {
        const items = sheetRef.current.querySelectorAll<HTMLElement>("a[href], button");
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const opener = menuButton.current;
    return () => {
      document.documentElement.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [sheet]);

  const pick = (d: Exclude<Drop, null>) => () => {
    setHover(null);
    setDrop((cur) => (cur === d ? null : d));
  };

  // What the panel's card says with nothing pointed at.
  const pr =
    drop === "learn"
      ? { eye: t("header.learn.eye"), title: t("header.learn.title"), desc: t("header.learn.desc"), to: "/architecture", foot: t("header.learn.foot") }
      : { eye: t("header.tools.eye"), title: t("header.tools.title"), desc: t("header.tools.desc"), to: "/image-editor-no-upload", foot: t("header.tools.foot") };
  /** What the card says about a tool that is not wholly in the browser. */
  const serverNote = { local: undefined, server: t("header.server"), both: t("header.both") };
  const cols = drop === "learn" ? MENU_LEARN : MENU_TOOLS;

  return (
    <header className="ih-header" ref={headerRef}>
      <Link to="/" className="ih-logo">
        <img src="/images/logo.webp" alt="" width={44} height={44} /> Image Horse
      </Link>
      <nav aria-label={t("header.main")} className="ih-mainnav">
        {/* The logo goes home too; this says so in words. */}
        <NavLink to="/" end>
          {t("header.home")}
        </NavLink>
        <button type="button" aria-expanded={drop === "tools"} aria-controls="ih-panel" onClick={pick("tools")}>
          {t("header.tools")}
          <Chevron />
        </button>
        <button type="button" aria-expanded={drop === "learn"} aria-controls="ih-panel" onClick={pick("learn")}>
          {t("header.learn")}
          <Chevron />
        </button>
        <NavLink to="/pricing">{t("header.pricing")}</NavLink>
        <NavLink to="/contact">{t("header.contact")}</NavLink>
      </nav>
      {onOpenSearch && (
        <button
          type="button"
          className="ih-search"
          onClick={onOpenSearch}
          aria-expanded={searchOpen}
          aria-haspopup="dialog"
          aria-label={keys ? t("header.search.keys", { keys }) : t("header.search.label")}
        >
          <SearchIcon size={18} />
          <span className="ih-search__word">{t("header.search")}</span>
          {keys && <kbd>{keys}</kbd>}
        </button>
      )}
      <LanguagePicker />
      <a className="cta cta--ink" href={editorUrl()}>
        {t("editor.open.short")}
      </a>
      <button
        ref={menuButton}
        type="button"
        className="ih-menu"
        aria-label={t("header.menu.open")}
        aria-expanded={sheet}
        aria-controls="ih-sheet"
        onClick={() => setSheet(true)}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      {drop && (
        <div
          className="mn-panel"
          id="ih-panel"
          onMouseLeave={() => setHover(null)}
          style={{ "--mn-cols": cols.length } as CSSProperties}
        >
          <div className="mn-feat" aria-live="polite">
            <span className="mn-feat__eye">{hover ? hover.eye : pr.eye}</span>
            <strong>{hover ? hover.title : pr.title}</strong>
            <p>{hover ? hover.desc : pr.desc}</p>
            {hover?.srv && <span className="mn-srv">{hover.srv}</span>}
            <Link to={hover ? hover.to : pr.to}>
              {hover ? hover.title : pr.foot}
              <ArrowRight aria-hidden="true" size={18} strokeWidth={2} />
            </Link>
          </div>
          {cols.map((c) => (
            <div className="mn-col" key={c.id}>
              <h3>{c.name}</h3>
              {c.links.map((l) => {
                const Icon = ICONS[l.icon];
                const card: Hover = { eye: c.name, title: l.title, desc: l.desc, to: l.to, srv: l.runs && serverNote[l.runs] };
                return (
                  <Link
                    key={l.to}
                    to={l.to}
                    className={hover?.to === l.to ? "mn-item mn-on" : "mn-item"}
                    onMouseEnter={() => setHover(card)}
                    onFocus={() => setHover(card)}
                  >
                    <Icon aria-hidden="true" size={22} strokeWidth={1.75} />
                    <span>{l.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {sheet && (
        <div ref={sheetRef} className="mn-sheet" id="ih-sheet" role="dialog" aria-modal="true" aria-label={t("header.menu")}>
          <div className="mn-sheet__bar">
            <Link to="/" className="ih-logo">
              <img src="/images/logo.webp" alt="" width={36} height={36} /> Image Horse
            </Link>
            {onOpenSearch && (
              <button
                type="button"
                className="mn-sheet__search"
                aria-label={t("header.search.label")}
                onClick={() => {
                  setSheet(false);
                  onOpenSearch();
                }}
              >
                <SearchIcon size={20} />
              </button>
            )}
            <button ref={closeButton} type="button" className="mn-sheet__close" onClick={() => setSheet(false)}>
              {t("header.menu.close")}
            </button>
          </div>
          <nav className="mn-scroll" aria-label={t("header.menu.all")}>
            <p className="mn-sech">
              <em>01</em>{t("header.tools")}<span>{t("header.menu.pages", { count: ALL_TOOLS.length })}</span>
            </p>
            <div className="mn-grid">
              {ALL_TOOLS.map((tool, k) => (
                <Link key={tool.to} to={tool.to} className={tool.runs === "server" ? "mn-sq mn-sq--srv" : "mn-sq"}>
                  <em>{two(k + 1)}</em>
                  <strong>{tool.short ?? tool.title}</strong>
                </Link>
              ))}
            </div>
            <p className="mn-sech">
              <em>02</em>{t("header.learn")}<span>{t("header.menu.pages", { count: LEARN.length })}</span>
            </p>
            <div className="mn-grid">
              {LEARN.map((l, k) => (
                <Link key={l.to} to={l.to} className="mn-sq">
                  <em>{two(k + 1)}</em>
                  <strong>{l.short ?? l.title}</strong>
                </Link>
              ))}
            </div>
            <p className="mn-sech">
              <em>03</em>{t("header.menu.rest")}
            </p>
            <div className="mn-grid">
              <Link to="/" className="mn-sq">
                <em>01</em>
                <strong>{t("header.home")}</strong>
              </Link>
              <Link to="/pricing" className="mn-sq">
                <em>02</em>
                <strong>{t("header.pricing")}</strong>
              </Link>
              <Link to="/contact" className="mn-sq">
                <em>03</em>
                <strong>{t("header.contact")}</strong>
              </Link>
              <a href={editorUrl()} className="mn-sq mn-sq--ink">
                <em>↗</em>
                <strong>{t("editor.open")}</strong>
              </a>
            </div>
            <p className="mn-sech">
              <em>04</em>{t("language.title")}
            </p>
            <LanguageLinks className="mn-langs" />
          </nav>
        </div>
      )}
    </header>
  );
}
