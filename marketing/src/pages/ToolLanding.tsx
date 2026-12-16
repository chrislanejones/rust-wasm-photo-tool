import { useState } from "react";
import { Link, useLocation } from "react-router";
import { EDITOR_URL } from "../config";
import { SITE_URL } from "../seo";
import { PRO_OPEN } from "../site/flags";
import { toolPageFor, type ToolPage } from "../data/toolPages";

/* One component for all thirteen tool landing pages.
 *
 * Each slug is its own route and its own prerendered file with its own <head>,
 * which is what a crawler needs. The page reads its content out of
 * `toolPages.ts` by pathname, so the pages cannot drift apart.
 *
 * Where it runs is drawn, not just said: a solid box is your machine, a dashed
 * box is a server. A tool that is partly both gets one of each.
 */

const SITE_HOST = SITE_URL.replace(/^https?:\/\//, "");

const PRO_NOTE = PRO_OPEN ? "" : " Pro is not open yet.";

const RUNS = {
  local: {
    label: "Runs on your machine",
    // Measured on the released editor, 12-15-2026: with a photo open, cutting
    // the network mid-edit leaves editing and export working. Starting cold
    // with no connection does not work yet. See "Offline" in comingSoon.ts.
    note: "Nothing is uploaded. With a photo open, it keeps working if the network drops.",
  },
  server: {
    label: "Runs on a server · Pro",
    note:
      "The photo is sent up and the result comes back. It needs online features switched on and a Pro account." +
      PRO_NOTE,
  },
  both: {
    label: "Mostly on your machine",
    note: "The local path never uploads, works logged out and costs nothing.",
  },
};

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
  const runs = RUNS[tool.runsOn];
  return (
    <section
      className="ih-pad-b2xl tlp-runs-row"
      aria-label="Where it runs"
      style={{ padding: "0 var(--page-gutter) var(--space-2xl)" }}
    >
      <div className={`tlp-runs${tool.runsOn === "server" ? " tlp-runs--server" : ""}`}>
        <p className="ih-tab">{runs.label}</p>
        <p className="tlp-runs__note">{runs.note}</p>
        <span className="tlp-runs__key">Solid box: your machine. Dashed: a server.</span>
      </div>
      {tool.serverPart && (
        <div className="tlp-runs tlp-runs--server">
          <p className="ih-tab">On a server · Pro</p>
          <p className="tlp-runs__note">
            {tool.serverPart}
            {PRO_NOTE}
          </p>
        </div>
      )}
    </section>
  );
}

/** Phones show the first few and a button for the rest. */
const DOES_SHOWN_ON_PHONE = 4;

function Does({ items }: { items: readonly string[] }) {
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
        <p style={eyebrow}>{items.length} things</p>
        <h2 style={h2Big}>What it does</h2>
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
            Show all {items.length}
          </button>
        )}
      </div>
    </section>
  );
}

export default function ToolLanding() {
  const { pathname } = useLocation();
  const tool = toolPageFor(pathname);

  // Only reachable if a route were registered without its data. Rendering
  // nothing rather than throwing keeps a prerender failure out of the build.
  if (!tool) return null;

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
            Tools · {tool.group} · {SITE_HOST}
            {tool.slug}
          </p>
          <h1
            className="ih-h1"
            style={{ fontSize: "clamp(2.4rem, 4vw + 1rem, 4.2rem)", lineHeight: 1.02, letterSpacing: "-0.04em", textWrap: "balance" }}
          >
            {tool.h1}
          </h1>
          <p style={{ fontSize: "var(--text-lg)", lineHeight: 1.5, color: "var(--b-ink-2)", maxWidth: "54ch", textWrap: "pretty" }}>
            {tool.lede}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-sm)" }}>
            <a className="cta cta--ink cta--lg" href={EDITOR_URL}>
              Open the editor
            </a>
            <Link to="/tools" className="cta cta--ink-outline cta--lg">
              See every tool
            </Link>
          </div>
        </div>
        <figure className="tlp-print">
          <img
            src={tool.image.src}
            alt={tool.image.alt}
            width={800}
            height={600}
            style={{ objectPosition: tool.image.shot ? "left top" : "center" }}
          />
          <figcaption>
            <span style={eyebrow}>{tool.image.shot ? "In the editor" : "Sample photo"}</span>
            <strong>{tool.label}</strong>
            <span className="tlp-print__blurb">{tool.blurb}</span>
          </figcaption>
        </figure>
      </header>

      <RunsBox tool={tool} />

      <Does items={tool.does} />

      <section className="ih-pad-b2xl" style={{ padding: "0 var(--page-gutter) var(--space-2xl)", display: "flex", flexDirection: "column" }}>
        {tool.sections.map((s, i) => (
          <div className="tlp-split" key={s.h2}>
            <h2>
              <em>{two(i + 1)}</em>
              <span>{s.h2}</span>
            </h2>
            <p>{s.p}</p>
          </div>
        ))}
        <div className="tlp-split">
          <h2>
            <em>{two(tool.sections.length + 1)}</em>
            <span>No account needed</span>
          </h2>
          <p>
            Every tool that runs on your own machine works logged out, with nothing to sign up for.
            Signing in adds sync across your devices and share links; <Link to="/pricing">Pro</Link>
            {PRO_OPEN ? "" : ", not open yet,"} adds the passes that need a server. The{" "}
            <Link to="/image-editor-no-upload">no-upload page</Link> draws the line between the two, and{" "}
            <Link to="/architecture">Architecture</Link> shows it table by table.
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
          Related pages
        </h2>
        <ul className="tlp-cards">
          {related.map((r) => (
            <li key={r.slug}>
              <Link className="tlp-card" to={r.slug}>
                <span className="ih-tab">{r.group}</span>
                <strong>{r.label}</strong>
                <span>{r.blurb}</span>
                <em aria-hidden="true">Open that page &rarr;</em>
              </Link>
            </li>
          ))}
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
          <p style={{ ...h2Big, fontWeight: 700, textWrap: "balance" }}>It opens in the tab you already have.</p>
          <p style={{ fontSize: "var(--text-md)", color: "var(--b-ink-2)" }}>No account, no upload, nothing to install.</p>
        </div>
        <a className="cta cta--ink cta--lg" href={EDITOR_URL}>
          Open the editor
        </a>
      </section>
    </div>
  );
}
