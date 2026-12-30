import { EDITOR_URL } from "../config";
import { sitemap } from "../i18n/en-US/sitemap";
import { site } from "../i18n/en-US/site";
import { Link, editorUrl, linkTo } from "../i18n/Link";
import { locale } from "../i18n/locale";
import { formatDay, words } from "../i18n/words";
import { ROUTES, SITE_URL, localRoute, type Route } from "../seo";
import { FOOTER_FORMATS } from "../site/nav";
import { POSTS, fmtPostDate, localPost, postPath } from "../data/posts";

/* /sitemap — every page, on one sheet.
 *
 * Built from ROUTES (seo.ts), the footer's formats list (nav.ts) and POSTS, so
 * a new page lands here without this file changing. Each route goes to the
 * first group whose rule it meets; one that meets none falls into Learn.
 *
 * On a translated site map, a page that is only in English keeps its English
 * name and line, marked as English. */

interface Row {
  /** The page's own (English) path. */
  to: string;
  readonly label: string;
  readonly line: string;
  /** The line is in the reader's language even when the page is not: a post's date. */
  dated?: boolean;
}

type GroupId = "start" | "learn" | "formats" | "tools" | "blog" | "fine";
interface Group {
  id: GroupId;
  rows: Row[];
}

const START_HERE = new Set(["/", "/features", "/pricing", "/in-the-works"]);
const FORMATS = new Set(FOOTER_FORMATS.map((f) => f.to));

const RULES: { id: GroupId; takes: (r: Route) => boolean }[] = [
  { id: "start", takes: (r) => START_HERE.has(r.to) },
  { id: "fine", takes: (r) => !!r.footerOnly },
  { id: "tools", takes: (r) => !!r.toolPage || r.to === "/tools" },
  { id: "formats", takes: (r) => FORMATS.has(r.to) || !!r.under },
  { id: "learn", takes: () => true },
];

const row = (r: Route): Row => ({
  to: r.to,
  get label() {
    return localRoute(r).label;
  },
  get line() {
    return localRoute(r).description;
  },
});

const byRule = RULES.map((rule) => ({ ...rule, rows: [] as Row[] }));
for (const r of ROUTES) byRule.find((g) => g.takes(r))!.rows.push(row(r));
const group = (id: GroupId) => byRule.find((g) => g.id === id)!;

const blog: Group = {
  id: "blog",
  rows: POSTS.map((p) => ({
    to: postPath(p),
    get label() {
      return localPost(p).title;
    },
    get line() {
      return locale() === "en-US" ? fmtPostDate(p.published) : formatDay(p.published);
    },
    dated: true,
  })),
};

/** In reading order: the stages along the tree, and the columns below it. */
const GROUPS: Group[] = [group("start"), group("learn"), group("formats"), group("tools"), blog, group("fine")].filter(
  (g) => g.rows.length > 0,
);
const PAGE_COUNT = GROUPS.reduce((n, g) => n + g.rows.length, 0);
const SITE_HOST = new URL(SITE_URL).host;
const EDITOR_HOST = new URL(EDITOR_URL).host;

function PageRow({ row }: { row: Row }) {
  const { href, english } = linkTo(row.to);
  const lang = english ? "en" : undefined;
  return (
    <Link to={row.to} className="sm-row">
      <strong lang={lang}>{row.label}</strong>
      <code>{href}</code>
      <span lang={row.dated ? undefined : lang}>{row.line}</span>
    </Link>
  );
}

export default function Sitemap() {
  const t = words(sitemap);
  return (
    <>
      <header
        className="ih-opening"
        style={{
          padding: "var(--space-xl) var(--page-gutter) var(--space-lg)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: "var(--space-md) var(--space-2xl)",
        }}
      >
        <div style={{ flex: "1 1 30rem", minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--space-sm)" }}>
          <p className="sm-eyebrow">{t("eyebrow", { count: PAGE_COUNT })}</p>
          <h1
            className="ih-h1"
            style={{ fontSize: "clamp(2.4rem, 4vw + 1rem, 4.2rem)", lineHeight: 1.02, letterSpacing: "-0.04em", textWrap: "balance" }}
          >
            {t("heading")}
          </h1>
        </div>
        <p style={{ flex: "0 1 26rem", fontSize: "var(--text-lg)", lineHeight: 1.5, color: "var(--b-ink-2)", textWrap: "pretty" }}>
          {t("lede")}
        </p>
      </header>

      <section className="ih-pad-b2xl" aria-label={t("tree.label")} style={{ padding: "0 var(--page-gutter) var(--space-2xl)" }}>
        <div className="sm-sheet">
          <div style={{ display: "flex", flexDirection: "column", padding: "var(--space-lg) var(--space-md) var(--space-md)" }}>
            <span className="sm-root">{SITE_HOST}</span>
            <span className="sm-trunk" aria-hidden="true" />
            <span className="sm-bus" aria-hidden="true" />
            <div className="sm-stages">
              {GROUPS.map((g) => (
                <a key={g.id} className="sm-stage" href={`#g-${g.id}`}>
                  <span className="ih-tab">{t(`stage.${g.id}`)}</span>
                  <strong>{g.rows.length}</strong>
                  <span>{t("stage.pages", { count: g.rows.length })}</span>
                </a>
              ))}
              <a className="sm-stage sm-stage--out" href={editorUrl()}>
                <span className="ih-tab">{t("stage.editor")}</span>
                <strong aria-hidden="true">↗</strong>
                <span>{EDITOR_HOST}</span>
              </a>
            </div>
          </div>
          <div className="sm-tb">
            <span>
              {t("sheet.fig")}<b>{t("sheet.fig.value")}</b>
            </span>
            <span>
              {t("sheet.title")}<b>{t("sheet.title.value")}</b>
            </span>
            <span>
              {t("sheet.pages")}<b>{PAGE_COUNT}</b>
            </span>
            <span>
              {t("sheet.dashed")}<b>{t("sheet.dashed.value")}</b>
            </span>
          </div>
        </div>
      </section>

      <section className="ih-pad-2xl" style={{ padding: "var(--space-2xl) var(--page-gutter)", borderTop: "1px solid var(--b-rule-soft)" }}>
        <div className="sm-cols">
          {GROUPS.map((g) => (
            <section key={g.id} className="sm-grp" id={`g-${g.id}`} aria-labelledby={`g-${g.id}-h`}>
              <h2 className="ih-tab" id={`g-${g.id}-h`}>
                {t(`group.${g.id}`)} · {g.rows.length}
              </h2>
              {g.rows.map((r) => (
                <PageRow key={r.to} row={r} />
              ))}
            </section>
          ))}
        </div>
      </section>

      <section
        className="ih-pad-2xl"
        style={{
          padding: "var(--space-2xl) var(--page-gutter)",
          borderTop: "1px solid var(--b-rule-soft)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--space-md) var(--space-2xl)",
        }}
      >
        <p style={{ flex: "1 1 22rem", fontSize: "clamp(1.8rem, 2vw + 1rem, 2.6rem)", fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.05, textWrap: "balance" }}>
          {t("closing")}
        </p>
        <a className="cta cta--ink cta--lg" href={editorUrl()}>
          {words(site)("editor.open")}
        </a>
      </section>
    </>
  );
}
