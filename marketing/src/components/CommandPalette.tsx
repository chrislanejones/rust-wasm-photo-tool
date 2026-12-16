import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { EDITOR_URL, GITHUB_URL, CODEBERG_URL } from "../config";
import { ROUTES } from "../seo";
import { ALL_TOOLS, LEARN } from "../site/nav";
import { FEATURES } from "../data/features";
import { POSTS, postPath } from "../data/posts";
import { featureSlug } from "../data/featureIcons";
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
// The few hand-written rows are sections and outside links, which no list has.

type Kind = "route" | "external" | "asset";

interface Item {
  group: string;
  label: string;
  hint: string;
  href: string;
  kind: Kind;
  /** Full text to match against when the visible `hint` is trimmed. */
  search?: string;
}

const trim = (s: string) => (s.length > 96 ? `${s.slice(0, 95).trimEnd()}…` : s);

/** The menu's one-liners, keyed by path: shorter than a meta description. */
const MENU_DESC = new Map<string, string>([...ALL_TOOLS, ...LEARN].map((l) => [l.to, l.desc]));

const ITEMS: Item[] = [
  ...ROUTES.filter((r) => !r.toolPage).map((r) => ({
    group: "Pages",
    label: r.label,
    hint: MENU_DESC.get(r.to) ?? trim(r.description),
    href: r.to,
    kind: "route" as const,
    search: `${r.title} ${r.description}`,
  })),
  ...ROUTES.filter((r) => r.toolPage).map((r) => ({
    group: "Tools",
    label: r.label,
    hint: MENU_DESC.get(r.to) ?? trim(r.description),
    href: r.to,
    kind: "route" as const,
    search: `${r.title} ${r.description}`,
  })),

  { group: "On this site", label: "What runs where", hint: "Every operation, and the machine it runs on", href: "/#runs", kind: "route" },
  { group: "On this site", label: "In the editor", hint: "The whole tool list", href: "/#editor", kind: "route" },
  { group: "On this site", label: "The Convex schema", hint: "Every table, field and index", href: "/architecture#schema", kind: "route" },
  { group: "On this site", label: "Download the .mermaid source", hint: "The system flowchart", href: "/system-architecture.mermaid", kind: "asset" },
  { group: "On this site", label: "Download the architecture PDF", hint: "The system flowchart, drawn", href: "/system-architecture.pdf", kind: "asset" },

  { group: "Open", label: "Open the editor", hint: "No account, no upload", href: EDITOR_URL, kind: "external" },
  { group: "Open", label: "Source on GitHub", hint: "chrislanejones/rust-wasm-photo-tool", href: GITHUB_URL, kind: "external" },
  { group: "Open", label: "Source on Codeberg", hint: "chrislanejones/rust-wasm-photo-tool", href: CODEBERG_URL, kind: "external" },

  ...POSTS.map((post) => ({
    group: "Blog",
    label: post.headline,
    hint: trim(post.deck),
    href: postPath(post),
    kind: "route" as const,
    search: `${post.deck} ${post.tag} ${post.version ?? ""}`,
  })),

  ...FEATURES.flatMap((g): Item[] =>
    g.items.map((f) => ({
      group: g.name,
      label: f.name,
      hint: trim(f.body),
      href: `/features#${featureSlug(f.name)}`,
      kind: "route" as const,
      search: f.body,
    })),
  ),
];

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export default function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const shown = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return ITEMS;
    return ITEMS.filter((i) => {
      const hay = `${i.label} ${i.hint} ${i.search ?? ""}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [query]);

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
      void navigate(item.href);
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
      <div className="cmdk__panel" role="dialog" aria-modal="true" aria-label="Search this site">
        <p className="ih-tab">Search · {ITEMS.length} places</p>
        <div className="cmdk__field">
          <SearchIcon />
          <input
            ref={inputRef}
            id="cmdk-input"
            type="text"
            placeholder="Search pages, tools, posts, features…"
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

        <div className="cmdk__results" id="cmdk-results" ref={resultsRef} role="listbox" aria-label="Results">
          {!shown.length && <p className="cmdk__empty">Nothing matches “{query.trim()}”.</p>}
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
                  <span className="cmdk__label">{item.label}</span>
                  <span className="cmdk__hint">{item.hint}</span>
                </button>
              </Fragment>
            );
          })}
        </div>

        <div className="cmdk__foot">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> move
          </span>
          <span>
            <kbd>↵</kbd> open
          </span>
          <span>
            <kbd>esc</kbd> close
          </span>
        </div>
      </div>
    </div>
  );
}
