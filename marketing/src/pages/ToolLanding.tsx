import { useState } from "react";
import { useLocation } from "react-router";
import { SITE_URL } from "../seo";
import { PRO_OPEN } from "../site/flags";
import { ALL_TOOLS } from "../site/nav";
import { toolPageFor, type ToolPage } from "../data/toolPages";
import { site } from "../i18n/en-US/site";
import { toolPages } from "../i18n/en-US/toolPages";
import { Link, editorUrl, linkTo } from "../i18n/Link";
import { readPath } from "../i18n/locale";
import Rich from "../i18n/Rich";
import { words } from "../i18n/words";

/* One component for all thirteen tool landing pages.
 *
 * Each slug is its own route and its own prerendered file with its own <head>,
 * which is what a crawler needs. The page reads its shape out of
 * `data/toolPages.ts` by pathname and its words out of `i18n/<language>/toolPages.ts`,
 * so the pages cannot drift apart.
 *
 * Where it runs is drawn, not just said: a solid box is your machine, a dashed
 * box is a server. A tool that is partly both gets one of each.
 */

const SITE_HOST = SITE_URL.replace(/^https?:\/\//, "");

type Key = keyof typeof toolPages.messages;

/** One of a page's own lines. A missing one stops the build. */
function said(page: ToolPage, line: string): string {
  const key = `${page.slug.slice(1)}.${line}`;
  if (!(key in toolPages.messages)) throw new Error(`tool pages: no ${key} in i18n/en-US/toolPages.ts`);
  return words(toolPages)(key as Extract<Key, "photo-editor.h1">);
}
const lines = (count: number, line: (n: number) => string) => Array.from({ length: count }, (_, i) => line(i + 1));

/** A page's label, summary and opening paragraph: the menu's, or its own for
 *  the two pages the menu leaves out. */
function named(page: ToolPage) {
  const inMenu = ALL_TOOLS.find((x) => x.to === page.slug);
  return {
    label: inMenu?.title ?? said(page, "title"),
    blurb: inMenu?.desc ?? said(page, "desc"),
    lede: inMenu?.detail ?? said(page, "detail"),
    group: page.group === "principle" ? words(toolPages)("principle") : words(site)(`nav.group.${page.group}`),
  };
}

const proNote = (text: string) => (PRO_OPEN ? text : words(toolPages)("pro.closed", { text }));

const two = (n: number) => String(n).padStart(2, "0");

const eyebrow = {
  font: "500 var(--text-xs) var(--font-outlier)",
  letterSpacing: ".08em",
  textTransform: "uppercase",
  color: "oklch(44% 0.17 45)",
} as const;

const h2Big = {
  fontSize: "clamp(1.8rem, 2vw + 1rem, 2.6rem)",
  letterSpacing: "-0.03em",
  lineHeight: 1.05,
} as const;

function RunsBox({ tool }: { tool: ToolPage }) {
  const t = words(toolPages);
  // The local note was measured on the released editor, 12-15-2026: with a
  // photo open, cutting the network mid-edit leaves editing and export working.
  // Starting cold with no connection does not work yet. See "Offline" in
  // comingSoon.ts.
  const note = t(`runs.${tool.runsOn}.note`);
  return (
    <section
      className="ih-pad-b2xl tlp-runs-row"
      aria-label={t("runs.title")}
      style={{ padding: "0 var(--page-gutter) var(--space-2xl)" }}
    >
      <div className={`tlp-runs${tool.runsOn === "server" ? " tlp-runs--server" : ""}`}>
        <p className="ih-tab">{t(`runs.${tool.runsOn}`)}</p>
        <p className="tlp-runs__note">{tool.runsOn === "server" ? proNote(note) : note}</p>
        <span className="tlp-runs__key">{t("runs.key")}</span>
      </div>
      {tool.serverPart && (
        <div className="tlp-runs tlp-runs--server">
          <p className="ih-tab">{t("runs.part")}</p>
          <p className="tlp-runs__note">{proNote(said(tool, "server"))}</p>
        </div>
      )}
    </section>
  );
}

/** Phones show the first few and a button for the rest. */
const DOES_SHOWN_ON_PHONE = 4;

function Does({ items }: { items: readonly string[] }) {
  const t = words(toolPages);
  const [all, setAll] = useState(false);
  const more = items.length > DOES_SHOWN_ON_PHONE;
  return (
    <section
      className="ih-pad-2xl"
      style={{
        padding: "var(--space-2xl) var(--page-gutter)",
        borderTop: "1px solid var(--b-rule-soft)",
        display: "flex",
        flexWrap: "wrap",
        alignItems: "flex-start",
        gap: "var(--space-lg) var(--space-2xl)",
      }}
    >
      <div style={{ flex: "1 1 15rem", maxWidth: "19rem", display: "flex", flexDirection: "column", gap: "var(--space-xs)" }}>
        <p style={eyebrow}>{t("does.count", { count: items.length })}</p>
        <h2 style={h2Big}>{t("does.title")}</h2>
      </div>
      <div style={{ flex: "999 1 34rem", minWidth: 0 }}>
        <ul
          id="tlp-does"
          className={`ih-grid-22 tlp-does-list${all ? "" : " tlp-does-list--short"}`}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 22rem), 1fr))",
            gap: "0 var(--space-xl)",
            alignItems: "start",
          }}
        >
          {items.map((d, i) => (
            <li className="tlp-does" key={d}>
              <em>{two(i + 1)}</em>
              <span>{d}</span>
            </li>
          ))}
        </ul>
        {more && !all && (
          <button type="button" className="tlp-more" aria-controls="tlp-does" onClick={() => setAll(true)}>
            {t("does.more", { count: items.length })}
          </button>
        )}
      </div>
    </section>
  );
}

export default function ToolLanding() {
  const { pathname } = useLocation();
  const tool = toolPageFor(readPath(pathname).path);

  // Only reachable if a route were registered without its data. Rendering
  // nothing rather than throwing keeps a prerender failure out of the build.
  if (!tool) return null;

  const t = words(toolPages);
  const { label, blurb, lede, group } = named(tool);
  const related = tool.related.map(toolPageFor).filter((t) => t !== undefined);

  return (
    // Keyed by path: moving between two tool pages starts the list collapsed again.
    <div key={tool.slug}>
      <header
        className="ih-opening"
        style={{
          padding: "var(--space-xl) var(--page-gutter) var(--space-lg)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--space-xl) var(--space-2xl)",
        }}
      >
        <div style={{ flex: "1 1 30rem", minWidth: 0, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "var(--space-md)" }}>
          <p style={eyebrow}>
            {t("eyebrow", { group, address: `${SITE_HOST}${linkTo(tool.slug).href}` })}
          </p>
          <h1
            className="ih-h1"
            style={{ fontSize: "clamp(2.4rem, 4vw + 1rem, 4.2rem)", lineHeight: 1.02, letterSpacing: "-0.04em", textWrap: "balance" }}
          >
            {said(tool, "h1")}
          </h1>
          <p style={{ fontSize: "var(--text-lg)", lineHeight: 1.5, color: "var(--b-ink-2)", maxWidth: "54ch", textWrap: "pretty" }}>
            {lede}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-sm)" }}>
            <a className="cta cta--ink cta--lg" href={editorUrl()}>
              {words(site)("editor.open")}
            </a>
            <Link to="/tools" className="cta cta--ink-outline cta--lg">
              {t("all")}
            </Link>
          </div>
        </div>
        <figure className="tlp-print">
          <img
            src={tool.image.src}
            alt={said(tool, "image")}
            width={800}
            height={600}
            style={{ objectPosition: tool.image.shot ? "left top" : "center" }}
          />
          <figcaption>
            <span style={eyebrow}>{t(tool.image.shot ? "shot" : "sample")}</span>
            <strong>{label}</strong>
            <span className="tlp-print__blurb">{blurb}</span>
          </figcaption>
        </figure>
      </header>

      <RunsBox tool={tool} />

      <Does items={lines(tool.does, (n) => said(tool, `does.${n}`))} />

      <section className="ih-pad-b2xl" style={{ padding: "0 var(--page-gutter) var(--space-2xl)", display: "flex", flexDirection: "column" }}>
        {lines(tool.parts, (n) => said(tool, `part.${n}.title`)).map((title, i) => (
          <div className="tlp-split" key={title}>
            <h2>
              <em>{two(i + 1)}</em>
              <span>{title}</span>
            </h2>
            <p>{said(tool, `part.${i + 1}.body`)}</p>
          </div>
        ))}
        <div className="tlp-split">
          <h2>
            <em>{two(tool.parts + 1)}</em>
            <span>{t("account.title")}</span>
          </h2>
          <p>
            <Rich
              text={t(PRO_OPEN ? "account.body.open" : "account.body")}
              tags={{
                pro: (x) => <Link to="/pricing">{x}</Link>,
                local: (x) => <Link to="/image-editor-no-upload">{x}</Link>,
                map: (x) => <Link to="/architecture">{x}</Link>,
              }}
            />
          </p>
        </div>
      </section>

      <section
        className="ih-pad-2xl"
        aria-labelledby="tlp-related"
        style={{
          padding: "var(--space-2xl) var(--page-gutter)",
          borderTop: "1px solid var(--b-rule-soft)",
          display: "flex",
          flexDirection: "column",
          gap: "var(--space-lg)",
        }}
      >
        <h2 id="tlp-related" style={h2Big}>
          {t("related")}
        </h2>
        <ul className="tlp-cards">
          {related.map((r) => {
            const to = named(r);
            return (
              <li key={r.slug}>
                <Link className="tlp-card" to={r.slug}>
                  <span className="ih-tab">{to.group}</span>
                  <strong>{to.label}</strong>
                  <span>{to.blurb}</span>
                  <em aria-hidden="true">{t("related.open")} &rarr;</em>
                </Link>
              </li>
            );
          })}
        </ul>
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
        <div style={{ flex: "1 1 22rem", display: "flex", flexDirection: "column", gap: "var(--space-xs)" }}>
          <p style={{ ...h2Big, fontWeight: 700, textWrap: "balance" }}>{t("closing.title")}</p>
          <p style={{ fontSize: "var(--text-md)", color: "var(--b-ink-2)" }}>{t("closing.body")}</p>
        </div>
        <a className="cta cta--ink cta--lg" href={editorUrl()}>
          {words(site)("editor.open")}
        </a>
      </section>
    </div>
  );
}
