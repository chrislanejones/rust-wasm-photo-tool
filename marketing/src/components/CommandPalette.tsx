import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { GITHUB_URL, CODEBERG_URL } from "../config";
import { ROUTES, localRoute } from "../seo";
import { ALL_TOOLS, LEARN } from "../site/nav";
import { FEATURES } from "../data/features";
import { POSTS, localPost, postLang, postPath } from "../data/posts";
import { featureSlug } from "../data/featureIcons";
import { palette } from "../i18n/en-US/palette";
import { fold, notEnglish } from "../i18n/fold";
import { editorUrl, linkTo } from "../i18n/Link";
import { isTranslated } from "../i18n/locale";
import { formatNumber, line, words } from "../i18n/words";
import { SearchIcon } from "./Icons";

// ⌘K / Ctrl-K search. A real dialog: the shortcut toggles it, Esc and the
// backdrop close it, ↑/↓ move, Enter opens, focus goes into the field and back
// to whatever opened it, Tab stays inside, and the page stops scrolling.
//
// Almost nothing here is typed by hand, so nothing here can go stale:
//   pages     every route in seo.ts (the same list the sitemap and the
//             prerender read), with the menu's one-line description when the
//             page is in the menu, else the page's own meta description
//   blog      every post in data/posts.ts
//   features  every feature in data/features.ts, deep-linked by featureSlug,
//             the same anchor /features renders
// The few hand-written rows are sections and outside links, which no list has;
// their words are in i18n/en-US/palette.ts.
//
// In Spanish and French, a page or feature is also found by its English words.
// Posts and the features' engineering lines are only in English, and a row that
// leads to an English page says so.

type Kind = "route" | "external" | "asset";

interface Item {
  group: string;
  label: string;
  hint: string;
  /** "en" where the text is English on a Spanish or French page. */
  labelLang?: "en";
  hintLang?: "en";
  /** A route is the page's own (English) path; `go` puts it in this language. */
  href: string;
  kind: Kind;
  /** Full text to match against when the visible `hint` is trimmed. */
  search?: string;
}

const trim = (s: string) => (s.length > 96 ? `${s.slice(0, 95).trimEnd()}…` : s);

type RowId = "runs" | "tools" | "schema" | "mermaid" | "pdf" | "editor";

/** Every row, in the page's language. Built when the palette first opens: a
 *  document speaks one language, so once is enough. */
function buildItems(): Item[] {
  const t = words(palette);
  const en = palette.messages;
  const foreign = notEnglish();
  /** For text that has no translation. */
  const english = foreign ? ("en" as const) : undefined;
  const inEnglish = (label: string) => (foreign ? t("english", { label }) : label);

  // The menu's one-liners, keyed by path: shorter than a meta description.
  const menu = new Map([...ALL_TOOLS, ...LEARN].map((l) => [l.to, l]));

  const page = (r: (typeof ROUTES)[number]): Item => {
    const local = localRoute(r);
    // A page with no translation still has a translated name in the menu.
    const named = foreign && !isTranslated(r.to) ? menu.get(r.to)?.title : undefined;
    const label = named ?? local.label;
    const desc = menu.get(r.to)?.desc;
    return {
      group: t(r.toolPage ? "group.tools" : "group.pages"),
      label: isTranslated(r.to) ? label : inEnglish(label),
      labelLang: isTranslated(r.to) || named ? undefined : english,
      hint: desc ?? trim(local.description),
      hintLang: isTranslated(r.to) || desc ? undefined : english,
      href: r.to,
      kind: "route",
      search: `${local.title} ${local.description} ${r.label} ${r.title} ${r.description}`,
    };
  };

  const row = (group: "group.site" | "group.open", id: RowId, href: string, kind: Kind): Item => ({
    group: t(group),
    label: kind === "route" && linkTo(href).english ? inEnglish(t(`${id}.label`)) : t(`${id}.label`),
    hint: t(`${id}.hint`),
    href,
    kind,
    search: `${en[`${id}.label`]} ${en[`${id}.hint`]}`,
  });
  const source = (id: "github" | "codeberg", href: string): Item => ({
    group: t("group.open"),
    label: t(`${id}.label`),
    hint: "chrislanejones/rust-wasm-photo-tool",
    href,
    kind: "external",
    search: en[`${id}.label`],
  });

  return [
    ...ROUTES.filter((r) => !r.toolPage).map(page),
    ...ROUTES.filter((r) => r.toolPage).map(page),

    row("group.site", "runs", "/#runs", "route"),
    row("group.site", "tools", "/#editor", "route"),
    row("group.site", "schema", "/architecture#schema", "route"),
    row("group.site", "mermaid", "/system-architecture.mermaid", "asset"),
    row("group.site", "pdf", "/system-architecture.pdf", "asset"),

    // In a new tab: the editor opens in this page's language, the two code
    // hosts as they are.
    row("group.open", "editor", editorUrl(), "external"),
    source("github", GITHUB_URL),
    source("codeberg", CODEBERG_URL),

    ...POSTS.map((source) => {
      const post = localPost(source);
      const lang = postLang(post);
      return {
        group: t("group.blog"),
        label: lang ? inEnglish(post.headline) : post.headline,
        labelLang: lang,
        hint: trim(post.deck),
        hintLang: lang,
        href: postPath(post),
        kind: "route" as const,
        search: `${post.deck} ${post.tag} ${post.version ?? ""} ${source.headline} ${source.deck}`,
      };
    }),

    ...FEATURES.flatMap((g): Item[] => {
      const group = line("featureCards", `group.${featureSlug(g.name)}`, g.name).text;
      return g.items.map((f) => {
        const slug = featureSlug(f.name);
        const title = line("featureCards", `${slug}.title`, f.name);
        // The Features page's sentence is translated; the developers' is not.
        const plain = line("featureCards", `${slug}.plain`, "").text;
        const translated = foreign && plain !== "";
        return {
          group,
          label: title.text,
          labelLang: title.lang,
          hint: trim(translated ? plain : f.body),
          hintLang: translated ? undefined : english,
          href: `/features#${slug}`,
          kind: "route",
          search: `${f.name} ${f.body} ${plain}`,
        };
      });
    }),
  ];
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export default function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const t = words(palette);
  const items = useMemo(buildItems, []);
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const shown = useMemo(() => {
    const terms = fold(query.trim()).split(/\s+/).filter(Boolean);
    if (!terms.length) return items;
    return items.filter((i) => {
      const hay = fold(`${i.label} ${i.hint} ${i.search ?? ""}`);
      return terms.every((w) => hay.includes(w));
    });
  }, [items, query]);

  // A fresh query means the old highlight is meaningless.
  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    const opener = document.activeElement as HTMLElement | null;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    // The panel is visibility:hidden until .is-open lands, and focus() on a
    // hidden element does nothing, so wait a frame.
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      cancelAnimationFrame(id);
      document.documentElement.style.overflow = prev;
      opener?.focus?.();
    };
  }, [open]);

  // Keep the highlighted row in view when arrowing past the fold.
  useEffect(() => {
    resultsRef.current?.querySelector<HTMLElement>(".cmdk__item.is-active")?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = (item: Item | undefined) => {
    if (!item) return;
    onClose();
    if (item.kind === "external") {
      window.open(item.href, "_blank", "noopener");
    } else if (item.kind === "asset") {
      // A real file in /public: client-side routing would match no route.
      window.location.href = item.href;
    } else {
      const { href, english } = linkTo(item.href);
      // An English page from another language is a full load (i18n/locale.ts).
      if (english) window.location.assign(href);
      else void navigate(href);
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive((a) => (shown.length ? (a + 1) % shown.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive((a) => (shown.length ? (a - 1 + shown.length) % shown.length : 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        go(shown[active]);
      } else if (e.key === "Tab") {
        // A modal you can Tab out of, into the page behind it, isn't modal.
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // Re-bound when the results or the highlight move, so Enter always opens
    // the row that is highlighted on screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, shown, active]);

  let lastGroup: string | null = null;

  return (
    <div className={`cmdk${open ? " is-open" : ""}`} aria-hidden={!open}>
      <div className="cmdk__backdrop" onClick={onClose} />
      <div className="cmdk__panel" role="dialog" aria-modal="true" aria-label={t("label")}>
        <p className="ih-tab">{t("count", { count: formatNumber(items.length) })}</p>
        <div className="cmdk__field">
          <SearchIcon />
          <input
            ref={inputRef}
            id="cmdk-input"
            type="text"
            placeholder={t("placeholder")}
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            role="combobox"
            aria-expanded="true"
            aria-controls="cmdk-results"
            aria-activedescendant={shown[active] ? `cmdk-${active}` : undefined}
          />
          <kbd>esc</kbd>
        </div>

        <div className="cmdk__results" id="cmdk-results" ref={resultsRef} role="listbox" aria-label={t("results")}>
          {!shown.length && <p className="cmdk__empty">{t("none", { query: query.trim() })}</p>}
          {shown.map((item, i) => {
            const head = item.group !== lastGroup ? item.group : null;
            lastGroup = item.group;
            return (
              <Fragment key={item.href + item.label}>
                {head && <p className="cmdk__group">{head}</p>}
                <button
                  type="button"
                  id={`cmdk-${i}`}
                  className={`cmdk__item${i === active ? " is-active" : ""}${item.kind === "external" ? " is-out" : ""}`}
                  role="option"
                  aria-selected={i === active}
                  tabIndex={-1}
                  onClick={() => go(item)}
                  onPointerEnter={() => setActive(i)}
                >
                  <span className="cmdk__label" lang={item.labelLang}>{item.label}</span>
                  <span className="cmdk__hint" lang={item.hintLang}>{item.hint}</span>
                </button>
              </Fragment>
            );
          })}
        </div>

        <div className="cmdk__foot">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> {t("key.move")}
          </span>
          <span>
            <kbd>↵</kbd> {t("key.open")}
          </span>
          <span>
            <kbd>esc</kbd> {t("key.close")}
          </span>
        </div>
      </div>
    </div>
  );
}
