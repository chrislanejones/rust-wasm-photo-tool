import { REPO_BLOB, SITE_A11Y_RULES, SITE_COMPONENTS, SITE_DOCS, SITE_LAYOUT, SITE_MOTION, SITE_RADII, SITE_TYPE_SCALE } from "../../data/designSystem";
import { SITE_TOKENS } from "../../data/siteTokens";
import { external } from "../../config";
import { Section, Sub, Table } from "./kit";

/* This site's reference: the tokens in tokens.css by name and value (read
 * through the generated siteTokens.ts, so a value here is the value in use),
 * the shared classes, and the documents behind them. */

const has = <T extends { token: string }>(rows: readonly T[]) => rows.filter((r) => SITE_TOKENS[r.token] !== undefined);
const tok = (t: string) => <code key={t}>--{t}</code>;
const val = (t: string) => <code key="v">{SITE_TOKENS[t]}</code>;

export function SiteScale({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="m-type"
      kicker="Type scale"
      title="Every size has a job"
      intro="A size is a token with a reason, not a number picked on the page. Several are fluid: they grow with the window between two limits."
    >
      <Table
        caption="Site type scale"
        head={["Token", "Value", "Used for"]}
        rows={has(SITE_TYPE_SCALE).map((r) => [tok(r.token), val(r.token), r.use])}
      />
    </Section>
  );
}

export function SiteLayout({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="m-space"
      kicker="Layout and corners"
      title="One column, one gutter, five corners"
      intro="The gutter grows past the column’s width, and that growth is the centering. No page sets a max-width of its own."
    >
      <Table caption="Layout tokens" head={["Token", "Value", "Used for"]} rows={has(SITE_LAYOUT).map((r) => [tok(r.token), val(r.token), r.use])} />
      <Sub>Corners</Sub>
      <div className="dt-rad dt-rad--site">
        {has(SITE_RADII).map((r) => (
          <span key={r.token} style={{ borderRadius: SITE_TOKENS[r.token] }} title={r.use}>
            {r.token.replace("radius-", "")}
          </span>
        ))}
      </div>
      <Table caption="Corner tokens" head={["Token", "Value", "Used for"]} rows={has(SITE_RADII).map((r) => [tok(r.token), val(r.token), r.use])} />
    </Section>
  );
}

export function SiteMotion({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="m-motion"
      kicker="Motion"
      title="Things move when you do"
      intro="A handful of named durations and curves cover every transition. Under Reduce Motion they all drop to one short one, and nothing loops."
    >
      <Table caption="Motion tokens" head={["Token", "Value", "Used for"]} rows={has(SITE_MOTION).map((r) => [tok(r.token), val(r.token), r.use])} />
    </Section>
  );
}

export function SiteParts({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="m-a11y"
      kicker="Classes and access"
      title="Shared classes, and the floor under them"
      intro="The few classes every page reaches for, and the rules no page may go below."
    >
      <div className="dt-boxes dt-grid">
        {SITE_COMPONENTS.map((c) => (
          <a key={c.name} href={REPO_BLOB + c.source} className="dt-card dt-card--link" {...external}>
            <span className="ih-tab">{c.cls}</span>
            <strong>{c.name}</strong>
            <span>{c.what}</span>
          </a>
        ))}
      </div>
      <Sub>Accessibility</Sub>
      <Table caption="Site accessibility rules" head={["Rule", "What it means here"]} rows={SITE_A11Y_RULES.map((r) => [r.title, r.body])} />
      <Sub>Read the source</Sub>
      <div className="dt-boxes dt-grid">
        {SITE_DOCS.map((d) => (
          <a key={d.path} href={REPO_BLOB + d.path} className="dt-card dt-card--link" {...external}>
            <span className="ih-tab">{d.label}</span>
            <strong>{d.path}</strong>
            <span>{d.what}</span>
          </a>
        ))}
      </div>
    </Section>
  );
}
