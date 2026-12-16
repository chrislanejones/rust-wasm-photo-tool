import { Link } from "react-router";
import { EDITOR_URL } from "../config";
import { ROUTES, SITE_URL, type Route } from "../seo";
import { FOOTER_FORMATS } from "../site/nav";
import { POSTS, fmtPostDate, postPath } from "../data/posts";

/* /sitemap — every page, on one sheet.
 *
 * Built from ROUTES (seo.ts), the footer's formats list (nav.ts) and POSTS, so
 * a new page lands here without this file changing. Each route goes to the
 * first group whose rule it meets; one that meets none falls into Learn. */

interface Row {
  to: string;
  label: string;
  line: string;
}

interface Group {
  id: string;
  stage: string;
  name: string;
  rows: Row[];
}

const START_HERE = new Set(["/", "/features", "/pricing", "/in-the-works"]);
const FORMATS = new Set(FOOTER_FORMATS.map((f) => f.to));

const RULES: { id: string; stage: string; name: string; takes: (r: Route) => boolean }[] = [
  { id: "start", stage: "Start", name: "Start here", takes: (r) => START_HERE.has(r.to) },
  { id: "fine", stage: "Fine print", name: "Contact and fine print", takes: (r) => !!r.footerOnly },
  { id: "tools", stage: "Tools", name: "Tools", takes: (r) => !!r.toolPage || r.to === "/tools" },
  { id: "formats", stage: "Formats", name: "File formats", takes: (r) => FORMATS.has(r.to) || !!r.under },
  { id: "learn", stage: "Learn", name: "Learn", takes: () => true },
];

const row = (r: Route): Row => ({ to: r.to, label: r.label, line: r.description });

const byRule = RULES.map((rule) => ({ ...rule, rows: [] as Row[] }));
for (const r of ROUTES) byRule.find((g) => g.takes(r))!.rows.push(row(r));
const group = (id: string) => byRule.find((g) => g.id === id)!;

const blog: Group = {
  id: "blog",
  stage: "Blog",
  name: "Blog posts",
  rows: POSTS.map((p) => ({ to: postPath(p), label: p.title, line: fmtPostDate(p.published) })),
};

/** In reading order: the stages along the tree, and the columns below it. */
const GROUPS: Group[] = [group("start"), group("learn"), group("formats"), group("tools"), blog, group("fine")].filter(
  (g) => g.rows.length > 0,
);
const PAGE_COUNT = GROUPS.reduce((n, g) => n + g.rows.length, 0);
const SITE_HOST = new URL(SITE_URL).host;
const EDITOR_HOST = new URL(EDITOR_URL).host;

export default function Sitemap() {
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
          <p className="sm-eyebrow">Site map · {PAGE_COUNT} pages</p>
          <h1
            className="ih-h1"
            style={{ fontSize: "clamp(2.4rem, 4vw + 1rem, 4.2rem)", lineHeight: 1.02, letterSpacing: "-0.04em", textWrap: "balance" }}
          >
            Every page, on one sheet.
          </h1>
        </div>
        <p style={{ flex: "0 1 26rem", fontSize: "var(--text-lg)", lineHeight: 1.5, color: "var(--b-ink-2)", textWrap: "pretty" }}>
          The whole site, grouped the way the menu groups it. Each row is a page: its name, its address, and what it is
          for.
        </p>
      </header>

      <section className="ih-pad-b2xl" aria-label="Site tree" style={{ padding: "0 var(--page-gutter) var(--space-2xl)" }}>
        <div className="sm-sheet">
          <div style={{ display: "flex", flexDirection: "column", padding: "var(--space-lg) var(--space-md) var(--space-md)" }}>
            <span className="sm-root">{SITE_HOST}</span>
            <span className="sm-trunk" aria-hidden="true" />
            <span className="sm-bus" aria-hidden="true" />
            <div className="sm-stages">
              {GROUPS.map((g) => (
                <a key={g.id} className="sm-stage" href={`#g-${g.id}`}>
                  <span className="ih-tab">{g.stage}</span>
                  <strong>{g.rows.length}</strong>
                  <span>pages</span>
                </a>
              ))}
              <a className="sm-stage sm-stage--out" href={EDITOR_URL}>
                <span className="ih-tab">The editor</span>
                <strong aria-hidden="true">↗</strong>
                <span>{EDITOR_HOST}</span>
              </a>
            </div>
          </div>
          <div className="sm-tb">
            <span>
              Fig.<b>1 of 1</b>
            </span>
            <span>
              Title<b>Site tree</b>
            </span>
            <span>
              Pages<b>{PAGE_COUNT}</b>
            </span>
            <span>
              Dashed<b>A separate site</b>
            </span>
          </div>
        </div>
      </section>

      <section className="ih-pad-2xl" style={{ padding: "var(--space-2xl) var(--page-gutter)", borderTop: "1px solid var(--b-rule-soft)" }}>
        <div className="sm-cols">
          {GROUPS.map((g) => (
            <section key={g.id} className="sm-grp" id={`g-${g.id}`} aria-labelledby={`g-${g.id}-h`}>
              <h2 className="ih-tab" id={`g-${g.id}-h`}>
                {g.name} · {g.rows.length}
              </h2>
              {g.rows.map((r) => (
                <Link key={r.to} to={r.to} className="sm-row">
                  <strong>{r.label}</strong>
                  <code>{r.to}</code>
                  <span>{r.line}</span>
                </Link>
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
          Not on the map: the editor itself.
        </p>
        <a className="cta cta--ink cta--lg" href={EDITOR_URL}>
          Open the editor
        </a>
      </section>
    </>
  );
}
