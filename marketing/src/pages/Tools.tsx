import { tools } from "../i18n/en-US/tools";
import { site } from "../i18n/en-US/site";
import { Link, editorUrl, linkTo } from "../i18n/Link";
import { words } from "../i18n/words";
import { SITE_URL } from "../seo";
import { PRO_OPEN } from "../site/flags";
import { FOOTER_FORMATS, TOOL_GROUPS, type Runs } from "../site/nav";
import { toolPageFor } from "../data/toolPages";

/* /tools: every tool page and every format page, grouped by the job.
 *
 * The lists come from site/nav.ts (the menu's groups and the footer's format
 * column) and toolPages.ts, so a page added there shows up here. The job
 * headings, the two principle pages and the format pages' one-liners, which no
 * other list has in every language, are in i18n/en-US/tools.ts. */

const SITE_HOST = SITE_URL.replace(/^https?:\/\//, "");

interface Card {
  to: string;
  title: string;
  desc: string;
  runs: Runs;
}

interface Job {
  id: string;
  title: string;
  sub: string;
  cards: Card[];
}

/** The menu's groups, in the order someone arrives with them. */
const JOB_GROUPS = ["enhance", "create", "edit", "select", "batch"] as const;

/** The key of a format page's one-liner. */
const FORMAT_LINES: Record<string, Extract<keyof typeof tools.messages, `format.${string}`>> = {
  "/openraster": "format.openraster",
  "/what-is-ora": "format.what-is-ora",
  "/ora-to-png": "format.ora-to-png",
  "/psd-viewer": "format.psd-viewer",
  "/ora-to-psd": "format.ora-to-psd",
  "/ihorse": "format.ihorse",
};

const PRINCIPLE_PAGES = ["image-editor-no-upload", "offline-photo-editor"] as const;

/** Every section of the page, in its language. Call it while rendering. */
function jobs(): Job[] {
  const t = words(tools);
  return [
    ...JOB_GROUPS.map((id) => ({
      id,
      title: t(`job.${id}.title`),
      sub: t(id === "select" && PRO_OPEN ? "job.select.sub.open" : `job.${id}.sub`),
      cards: (TOOL_GROUPS.find((g) => g.id === id)?.tools ?? []).map((x) => ({
        to: x.to,
        title: x.title,
        desc: x.desc,
        runs: x.runs,
      })),
    })),
    {
      id: "principle",
      title: t("job.principle.title"),
      sub: t("job.principle.sub"),
      cards: PRINCIPLE_PAGES.flatMap((id) => {
        const p = toolPageFor(`/${id}`);
        return p ? [{ to: p.slug, title: t(`principle.${id}.title`), desc: t(`principle.${id}.desc`), runs: p.runsOn }] : [];
      }),
    },
    {
      id: "formats",
      title: t("job.formats.title"),
      sub: t("job.formats.sub"),
      cards: FOOTER_FORMATS.map((f) => {
        const key = FORMAT_LINES[f.to];
        return { to: f.to, title: f.label, desc: key ? t(key) : "", runs: "local" as const };
      }),
    },
  ];
}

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

const sectionStyle = {
  padding: "var(--space-2xl) var(--page-gutter)",
  borderTop: "1px solid var(--b-rule-soft)",
} as const;

const two = (n: number) => String(n).padStart(2, "0");

function JobSection({ job, n }: { job: Job; n: number }) {
  const t = words(tools);
  return (
    <section className="ih-pad-2xl" style={{ ...sectionStyle, display: "flex", flexDirection: "column", gap: "var(--space-lg)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: "var(--space-xs) var(--space-lg)" }}>
        <h2 style={h2Big}>
          <span style={{ ...eyebrow, display: "block", paddingBottom: 6 }}>
            {t("job.count", { n: two(n), count: job.cards.length })}
          </span>
          {job.title}
        </h2>
        <p style={{ flex: "0 1 30rem", fontSize: "var(--text-sm)", lineHeight: 1.5, color: "var(--b-ink-2)", textWrap: "pretty" }}>
          {job.sub}
        </p>
      </div>
      <ul className="ti-grid">
        {job.cards.map((c) => (
          <li key={c.to}>
            <Link className={`ti-card${c.runs === "server" ? " ti-card--srv" : ""}`} to={c.to}>
              <span className="ih-tab">{t(`runs.${c.runs}`)}</span>
              <strong>{c.title}</strong>
              <span>{c.desc}</span>
              <em>
                {SITE_HOST}
                {linkTo(c.to).href}
              </em>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Tools() {
  const t = words(tools);
  const list = jobs();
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
          <p style={eyebrow}>{t("eyebrow", { count: list.reduce((n, j) => n + j.cards.length, 0) })}</p>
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

      <div className="ih-pad-b2xl" style={{ padding: "0 var(--page-gutter) var(--space-2xl)" }}>
        <p className="ti-key">
          <span>
            <i />
            {t("key.solid")}
          </span>
          <span>
            <i style={{ borderStyle: "dashed" }} />
            {t("key.dashed")}
          </span>
        </p>
      </div>

      {list.map((job, i) => (
        <JobSection key={job.id} job={job} n={i + 1} />
      ))}

      <section
        className="ih-pad-2xl"
        style={{
          ...sectionStyle,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "var(--space-md) var(--space-2xl)",
        }}
      >
        <div style={{ flex: "1 1 22rem", display: "flex", flexDirection: "column", gap: "var(--space-xs)" }}>
          <p style={{ ...h2Big, fontWeight: 700, textWrap: "balance" }}>{t("closing.heading")}</p>
          <p style={{ fontSize: "var(--text-md)", color: "var(--b-ink-2)", maxWidth: "56ch", textWrap: "pretty" }}>
            {t("closing.body")}
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-sm)" }}>
          <a className="cta cta--ink cta--lg" href={editorUrl()}>
            {words(site)("editor.open")}
          </a>
          <Link to="/features" className="cta cta--ink-outline cta--lg">
            {t("closing.features")}
          </Link>
        </div>
      </section>
    </>
  );
}
