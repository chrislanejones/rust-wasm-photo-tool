import { REPO_BLOB, SITE_A11Y_RULES, SITE_COMPONENTS, SITE_DOCS, SITE_LAYOUT, SITE_MOTION, SITE_RADII, SITE_TYPE_SCALE } from "../../data/designSystem";
import { SITE_TOKENS } from "../../data/siteTokens";
import { external } from "../../config";
import { Section, Sub, Table, say } from "./kit";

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
      kicker="site.typeScale.kicker"
      title={say("site.typeScale.title")}
      intro={say("site.typeScale.intro")}
    >
      <Table
        caption={say("site.typeScale.caption")}
        head={[say("head.token"), say("head.value"), say("head.usedFor")]}
        rows={has(SITE_TYPE_SCALE).map((r) => [tok(r.token), val(r.token), say(r.use)])}
      />
    </Section>
  );
}

export function SiteLayout({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="m-space"
      kicker="site.layoutAndCorners.kicker"
      title={say("site.layoutAndCorners.title")}
      intro={say("site.layoutAndCorners.intro")}
    >
      <Table caption={say("site.layoutAndCorners.caption")} head={[say("head.token"), say("head.value"), say("head.usedFor")]} rows={has(SITE_LAYOUT).map((r) => [tok(r.token), val(r.token), say(r.use)])} />
      <Sub>{say("site.layoutAndCorners.text.1")}</Sub>
      <div className="dt-rad dt-rad--site">
        {has(SITE_RADII).map((r) => (
          <span key={r.token} style={{ borderRadius: SITE_TOKENS[r.token] }} title={say(r.use)}>
            {r.token.replace("radius-", "")}
          </span>
        ))}
      </div>
      <Table caption={say("site.layoutAndCorners.caption.2")} head={[say("head.token"), say("head.value"), say("head.usedFor")]} rows={has(SITE_RADII).map((r) => [tok(r.token), val(r.token), say(r.use)])} />
    </Section>
  );
}

export function SiteMotion({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="m-motion"
      kicker="site.motion.kicker"
      title={say("site.motion.title")}
      intro={say("site.motion.intro")}
    >
      <Table caption={say("site.motion.caption")} head={[say("head.token"), say("head.value"), say("head.usedFor")]} rows={has(SITE_MOTION).map((r) => [tok(r.token), val(r.token), say(r.use)])} />
    </Section>
  );
}

export function SiteParts({ n }: { n: number }) {
  return (
    <Section
      n={n}
      anchor="m-a11y"
      kicker="site.classesAndAccess.kicker"
      title={say("site.classesAndAccess.title")}
      intro={say("site.classesAndAccess.intro")}
    >
      <div className="dt-boxes dt-grid">
        {SITE_COMPONENTS.map((c) => (
          <a key={c.name} href={REPO_BLOB + c.source} className="dt-card dt-card--link" {...external}>
            <span className="ih-tab">{c.cls}</span>
            <strong>{say(c.name)}</strong>
            <span>{say(c.what)}</span>
          </a>
        ))}
      </div>
      <Sub>{say("site.classesAndAccess.text.1")}</Sub>
      <Table caption={say("site.classesAndAccess.caption")} head={[say("head.rule"), say("head.whatItMeans")]} rows={SITE_A11Y_RULES.map((r) => [say(r.title), say(r.body)])} />
      <Sub>{say("site.classesAndAccess.text.2")}</Sub>
      <div className="dt-boxes dt-grid">
        {SITE_DOCS.map((d) => (
          <a key={d.path} href={REPO_BLOB + d.path} className="dt-card dt-card--link" {...external}>
            <span className="ih-tab">{d.label}</span>
            <strong>{d.path}</strong>
            <span>{say(d.what)}</span>
          </a>
        ))}
      </div>
    </Section>
  );
}
