import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { EDITOR_URL, external } from "../config";
import { CARD_SECTIONS } from "../data/featureCards";
import { featureSlug } from "../data/featureIcons";
import { FEATURES } from "../data/features";
import { RELEASES } from "../data/releases";

/* /features — everything the editor does, in plain words.
 *
 * Every row is one entry in features.ts, generated from docs/04-Features.md;
 * featureCards.ts places it in a group and adds the plain line and the
 * engineering line. Each row keeps the anchor id the ⌘K palette deep-links to
 * (/features#<slug>), and a link to a row opens it.
 */

/** Counted exactly as the /features description in seo.ts counts it, so the
 *  page and its description cannot disagree. */
const FEATURE_COUNT = FEATURES.reduce((n, g) => n + g.items.length, 0);

/** Rows a group shows on a phone before its "Show all" button. */
const PHONE_ROWS = 4;
const JUST_SHIPPED = 6;
const QUICK = ["crop", "blur", "text", "compress", "SVG", "undo", "batch", "share", "Beta"];

const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortDate = (iso: string) => `${parseInt(iso.slice(8, 10), 10)} ${SHORT[parseInt(iso.slice(5, 7), 10) - 1]}`;

/** Numbered once, in page order, so a row keeps its number while searching. */
const GROUPS = (() => {
  let n = 0;
  return CARD_SECTIONS.map((g) => ({
    ...g,
    items: g.items.map((f) => {
      n += 1;
      return { ...f, no: String(n).padStart(2, "0"), slug: featureSlug(f.name) };
    }),
  }));
})();

/** The newest feature notes from the Trail Log. */
const SHIPPED = RELEASES.flatMap((r) =>
  r.entries.filter((e) => e.tag === "feature").map((e) => ({ version: r.version, date: r.date, text: e.text })),
).slice(0, JUST_SHIPPED);

export default function Features() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [target, setTarget] = useState<string | null>(null);
  const { hash } = useLocation();
  const findRef = useRef<HTMLInputElement>(null);
  // The chips and "Show everything" vanish once pressed, so focus goes to the
  // search box rather than falling to <body>.
  const search = (text: string) => {
    setQ(text);
    findRef.current?.focus();
  };

  // A link to one feature (the palette's /features#<slug>) opens its row, and
  // on a phone shows the rest of its group so the row is there to scroll to.
  useEffect(() => {
    let slug = hash.slice(1);
    try {
      slug = decodeURIComponent(slug);
    } catch {
      return;
    }
    const group = GROUPS.find((g) => g.items.some((f) => f.slug === slug));
    if (!group) return;
    setQ("");
    setExpanded((x) => ({ ...x, [group.key]: true }));
    setOpen((o) => ({ ...o, [slug]: true }));
    setTarget(slug);
  }, [hash]);
  // Once the row is shown: scroll to it.
  useEffect(() => {
    if (!target) return;
    document.getElementById(target)?.scrollIntoView({ block: "start" });
    setTarget(null);
  }, [target]);

  const needle = q.trim().toLowerCase();
  const shown = GROUPS.map((g) => ({
    ...g,
    hits: needle
      ? g.items.filter((f) => `${f.name} ${f.title} ${f.plain} ${f.detail}`.toLowerCase().includes(needle))
      : g.items,
  })).filter((g) => g.hits.length);
  const hits = shown.reduce((n, g) => n + g.hits.length, 0);

  return (
    <>
      <header
        className="ih-opening"
        style={{ padding: "var(--space-xl) var(--page-gutter) var(--space-lg)", display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "var(--space-md) var(--space-2xl)" }}
      >
        <div style={{ flex: "1 1 30rem", minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--space-sm)" }}>
          <p className="fx-eyebrow">Features · {FEATURE_COUNT} of them, from the repo’s own list</p>
          <h1 className="ih-h1" style={{ fontSize: "clamp(2.4rem, 4vw + 1rem, 4.2rem)", lineHeight: 1.02, letterSpacing: "-0.04em", textWrap: "balance" }}>
            Everything the editor does, in plain words.
          </h1>
        </div>
        <div style={{ flex: "0 1 26rem", display: "flex", flexDirection: "column", gap: "var(--space-md)" }}>
          <p style={{ fontSize: "var(--text-lg)", lineHeight: 1.5, color: "var(--b-ink-2)", textWrap: "pretty" }}>
            Mark up a screenshot, edit a photo, get files ready to send. The editing tools run on your own machine and
            are free. Search for a feature, or jump to a group. Each row has a plain line first; open it for the
            engineering line.
          </p>
          <div className="fx-note">
            <strong>Don’t know what it’s called?</strong>
            <p>Search by the job: blur, crop, shrink.</p>
          </div>
        </div>
      </header>

      <div className="ih-pad-b2xl fx-body">
        <nav className="fx-index" id="index" aria-label="Feature index">
          <label className="fx-find">
            <span className="ih-tab">Find a feature</span>
            <input ref={findRef} className="fx-in" type="search" placeholder="crop, blur, text, SVG…" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <p className="fx-index__label">Jump to a group</p>
          {GROUPS.map((g) => (
            <a className="fx-g" href={`#g-${g.key}`} key={g.key}>
              {g.short}
              <span>{g.items.length}</span>
            </a>
          ))}
          <a className="fx-g fx-g--new" href="#new">
            Just shipped<span>{SHIPPED.length}</span>
          </a>
        </nav>

        <div className="fx-main">
          {/* Always in the DOM, so a screen reader hears each new count. */}
          <div className={needle ? "fx-bar" : "visually-hidden"}>
            <p role="status">
              {needle && `${hits} ${hits === 1 ? "feature matches" : "features match"} “${q.trim()}”`}
            </p>
            {needle && (
              <button type="button" onClick={() => search("")}>
                Show everything
              </button>
            )}
          </div>
          {!needle && (
            <div className="fx-quick">
              <span>People look for</span>
              {QUICK.map((k) => (
                <button type="button" className="fx-chip" key={k} onClick={() => search(k)}>
                  {k}
                </button>
              ))}
            </div>
          )}

          {shown.map((g) => {
            // Searching shows every hit; otherwise a phone shows the first
            // PHONE_ROWS until the group's button is pressed.
            const folds = !needle && g.hits.length > PHONE_ROWS;
            const all = !folds || !!expanded[g.key];
            return (
              <section className="fx-group" id={`g-${g.key}`} key={g.key} aria-labelledby={`g-${g.key}-h`}>
                <div className="fx-group__head">
                  <h2 id={`g-${g.key}-h`}>{g.name}</h2>
                  <span className="fx-group__n">{needle ? `${g.hits.length} of ${g.items.length}` : g.items.length}</span>
                  <a className="fx-group__up" href="#index">
                    Index ↑
                  </a>
                  <p>{g.blurb}</p>
                </div>
                <div
                  className="ih-grid-22 fx-grid"
                  id={`g-${g.key}-rows`}
                  style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 22rem), 1fr))", gap: "0 var(--space-xl)", alignItems: "start" }}
                >
                  {g.hits.map((f, i) => {
                    const isOpen = !!open[f.slug] && !!f.detail;
                    const extra = !all && i >= PHONE_ROWS;
                    const inner = (
                      <>
                        <em>{f.no}</em>
                        <strong>{f.title}</strong>
                        <span aria-hidden="true" className="fx-chev">
                          {f.detail ? (isOpen ? "−" : "+") : ""}
                        </span>
                        <p>{f.plain}</p>
                      </>
                    );
                    return (
                      <div className={`fx-item${extra ? " fx-extra" : ""}`} id={f.slug} key={f.slug}>
                        {f.detail ? (
                          <button
                            type="button"
                            className="fx-row"
                            aria-expanded={isOpen}
                            onClick={() => setOpen((o) => ({ ...o, [f.slug]: !isOpen }))}
                          >
                            {inner}
                          </button>
                        ) : (
                          <div className="fx-row">{inner}</div>
                        )}
                        {isOpen && <p className="fx-det">{f.detail}</p>}
                      </div>
                    );
                  })}
                </div>
                {folds && (
                  <button
                    type="button"
                    className="fx-all"
                    aria-expanded={all}
                    aria-controls={`g-${g.key}-rows`}
                    onClick={() => setExpanded((x) => ({ ...x, [g.key]: !all }))}
                  >
                    {all ? "Show fewer" : `Show all ${g.items.length} in this group`}
                  </button>
                )}
              </section>
            );
          })}

          {needle && !hits && <p className="fx-none">Nothing on the list matches that. Try a shorter word.</p>}
        </div>
      </div>

      <section className="ih-pad-2xl fx-new" id="new">
        <div className="fx-new__head">
          <h2>Just shipped</h2>
          <p>
            The {SHIPPED.length} newest feature notes, straight from the <Link to="/trail-log">Trail Log</Link>, so
            this page can’t fall behind.
          </p>
        </div>
        <ul className="fx-new__list">
          {SHIPPED.map((s, i) => (
            <li key={i}>
              <span className="ih-tab">
                {s.version} · {shortDate(s.date)}
              </span>
              <span className="fx-new__text">{s.text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="ih-pad-2xl fx-close">
        <p>{FEATURE_COUNT} of them, and the editing ones are all free.</p>
        <div>
          <a className="cta cta--ink cta--lg" href={EDITOR_URL} {...external}>
            Open the editor
          </a>
          <Link to="/trail-log" className="cta cta--ink-outline cta--lg">
            See what shipped this month
          </Link>
        </div>
      </section>
    </>
  );
}
