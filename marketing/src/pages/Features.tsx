import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { external } from "../config";
import { CARD_SECTIONS } from "../data/featureCards";
import { featureSlug } from "../data/featureIcons";
import { FEATURES } from "../data/features";
import { RELEASES } from "../data/releases";
import { features } from "../i18n/en-US/features";
import { site } from "../i18n/en-US/site";
import { fold } from "../i18n/fold";
import { Link, editorUrl } from "../i18n/Link";
import Rich from "../i18n/Rich";
import { formatNumber, line, words } from "../i18n/words";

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
const QUICK = ["crop", "blur", "text", "compress", "svg", "undo", "batch", "share", "beta"] as const;

const shortDate = (iso: string) =>
  `${parseInt(iso.slice(8, 10), 10)} ${words(features)("months").split(" ")[parseInt(iso.slice(5, 7), 10) - 1]}`;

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

/** The newest feature notes from the Trail Log. `key` is a note's line in
 *  featureNotes: the release, and which of its features. */
const SHIPPED = RELEASES.flatMap((r) =>
  r.entries
    .filter((e) => e.tag === "feature")
    .map((e, i) => ({ key: `${r.version}.${i + 1}`, version: r.version, date: r.date, text: e.text })),
).slice(0, JUST_SHIPPED);

export default function Features() {
  const t = words(features);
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

  const needle = fold(q.trim());
  const shown = GROUPS.map((g) => {
    const items = g.items.map((f) => ({
      ...f,
      title: line("featureCards", `${f.slug}.title`, f.title),
      // With no card copy yet this is the docs' own line, in English.
      plain: line("featureCards", `${f.slug}.plain`, f.plain),
      // The engineering line, in English until someone translates it too.
      detail: line("featureNotes", `${f.slug}.detail`, f.detail),
      // The English words find a translated row too.
      english: `${f.name} ${f.title} ${f.plain} ${f.detail}`,
    }));
    return {
      ...g,
      hits: needle
        ? items.filter((f) => fold(`${f.english} ${f.title.text} ${f.plain.text} ${f.detail.text}`).includes(needle))
        : items,
    };
  }).filter((g) => g.hits.length);
  const hits = shown.reduce((n, g) => n + g.hits.length, 0);

  return (
    <>
      <header
        className="ih-opening"
        style={{ padding: "var(--space-xl) var(--page-gutter) var(--space-lg)", display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "var(--space-md) var(--space-2xl)" }}
      >
        <div style={{ flex: "1 1 30rem", minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--space-sm)" }}>
          <p className="fx-eyebrow">{t("eyebrow", { count: formatNumber(FEATURE_COUNT) })}</p>
          <h1 className="ih-h1" style={{ fontSize: "clamp(2.4rem, 4vw + 1rem, 4.2rem)", lineHeight: 1.02, letterSpacing: "-0.04em", textWrap: "balance" }}>
            {t("heading")}
          </h1>
        </div>
        <div style={{ flex: "0 1 26rem", display: "flex", flexDirection: "column", gap: "var(--space-md)" }}>
          <p style={{ fontSize: "var(--text-lg)", lineHeight: 1.5, color: "var(--b-ink-2)", textWrap: "pretty" }}>
            {t("lede")}
          </p>
          <div className="fx-note">
            <strong>{t("note.title")}</strong>
            <p>{t("note.body")}</p>
          </div>
        </div>
      </header>

      <div className="ih-pad-b2xl fx-body">
        <nav className="fx-index" id="index" aria-label={t("index")}>
          <label className="fx-find">
            <span className="ih-tab">{t("find")}</span>
            <input ref={findRef} className="fx-in" type="search" placeholder={t("find.placeholder")} value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <p className="fx-index__label">{t("jump")}</p>
          {GROUPS.map((g) => (
            <a className="fx-g" href={`#g-${g.key}`} key={g.key}>
              {t(`group.${g.key}.short`)}
              <span>{g.items.length}</span>
            </a>
          ))}
          <a className="fx-g fx-g--new" href="#new">
            {t("new")}
            <span>{SHIPPED.length}</span>
          </a>
        </nav>

        <div className="fx-main">
          {/* Always in the DOM, so a screen reader hears each new count. */}
          <div className={needle ? "fx-bar" : "visually-hidden"}>
            <p role="status">
              {needle && t("found", { count: hits, query: q.trim() })}
            </p>
            {needle && (
              <button type="button" onClick={() => search("")}>
                {t("everything")}
              </button>
            )}
          </div>
          {!needle && (
            <div className="fx-quick">
              <span>{t("quick")}</span>
              {QUICK.map((k) => (
                <button type="button" className="fx-chip" key={k} onClick={() => search(t(`quick.${k}`))}>
                  {t(`quick.${k}`)}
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
                  <h2 id={`g-${g.key}-h`}>{t(`group.${g.key}.name`)}</h2>
                  <span className="fx-group__n">{needle ? t("group.count", { hits: g.hits.length, count: g.items.length }) : g.items.length}</span>
                  <a className="fx-group__up" href="#index">
                    {t("group.up")}
                  </a>
                  <p>{t(`group.${g.key}.blurb`)}</p>
                </div>
                <div
                  className="ih-grid-22 fx-grid"
                  id={`g-${g.key}-rows`}
                  style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 22rem), 1fr))", gap: "0 var(--space-xl)", alignItems: "start" }}
                >
                  {g.hits.map((f, i) => {
                    const isOpen = !!open[f.slug] && !!f.detail.text;
                    const extra = !all && i >= PHONE_ROWS;
                    const inner = (
                      <>
                        <em>{f.no}</em>
                        <strong lang={f.title.lang}>{f.title.text}</strong>
                        <span aria-hidden="true" className="fx-chev">
                          {f.detail.text ? (isOpen ? "−" : "+") : ""}
                        </span>
                        <p lang={f.plain.lang}>{f.plain.text}</p>
                      </>
                    );
                    return (
                      <div className={`fx-item${extra ? " fx-extra" : ""}`} id={f.slug} key={f.slug}>
                        {f.detail.text ? (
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
                        {isOpen && <p className="fx-det" lang={f.detail.lang}>{f.detail.text}</p>}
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
                    {all ? t("group.fewer") : t("group.all", { count: g.items.length })}
                  </button>
                )}
              </section>
            );
          })}

          {needle && !hits && <p className="fx-none">{t("none")}</p>}
        </div>
      </div>

      <section className="ih-pad-2xl fx-new" id="new">
        <div className="fx-new__head">
          <h2>{t("new")}</h2>
          <p>
            <Rich
              text={t("new.lede", { count: SHIPPED.length })}
              tags={{ a: (s) => <Link to="/trail-log">{s}</Link> }}
            />
          </p>
        </div>
        <ul className="fx-new__list">
          {SHIPPED.map((s) => {
            const note = line("featureNotes", s.key, s.text);
            return (
              <li key={s.key}>
                <span className="ih-tab">
                  {s.version} · {shortDate(s.date)}
                </span>
                <span className="fx-new__text" lang={note.lang}>{note.text}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="ih-pad-2xl fx-close">
        <p>{t("close", { count: formatNumber(FEATURE_COUNT) })}</p>
        <div>
          <a className="cta cta--ink cta--lg" href={editorUrl()} {...external}>
            {words(site)("editor.open")}
          </a>
          <Link to="/trail-log" className="cta cta--ink-outline cta--lg">
            {t("close.log")}
          </Link>
        </div>
      </section>
    </>
  );
}
