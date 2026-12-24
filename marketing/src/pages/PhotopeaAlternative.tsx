import { photopea } from "../i18n/en-US/photopea";
import { site } from "../i18n/en-US/site";
import { Link, editorUrl } from "../i18n/Link";
import Rich from "../i18n/Rich";
import { words } from "../i18n/words";
import { PRO_OPEN, PSD_IN_EDITOR } from "../site/flags";

/* /photopea-alternative: Image Horse and Photopea, side by side.
 *
 * The Photopea column is someone else's product, so it carries the date it
 * was read (`checked` in the dictionary). The Image Horse column follows flags.ts: nothing here may say the
 * editor opens or saves a PSD until it does. */

const accent = "oklch(44% 0.17 45)";

const h2Big = {
  fontSize: "clamp(1.8rem, 2vw + 1rem, 2.6rem)",
  letterSpacing: "-0.03em",
  lineHeight: 1.05,
} as const;

const sectionStyle = {
  padding: "var(--space-2xl) var(--page-gutter)",
  borderTop: "1px solid var(--b-rule-soft)",
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-lg)",
} as const;

const SHARED = ["browser", "local", "free"] as const;

const ROWS = [
  "builtFor",
  "layout",
  "ads",
  "paying",
  "files",
  "engine",
  "source",
  "ownFile",
  "formats",
  "batch",
  "markup",
] as const;

/** Our column. Two lines wait for a flag (site/flags.ts). */
const ours = (row: (typeof ROWS)[number]) =>
  row === "paying" && !PRO_OPEN
    ? "row.paying.us.noPro"
    : row === "formats" && !PSD_IN_EDITOR
      ? "row.formats.us.noPsd"
      : (`row.${row}.us` as const);

const PICK_US = ["us.1", "us.2", "us.3", "us.4", "us.5"] as const;
const PICK_THEM = ["them.1", "them.2", "them.3", "them.4"] as const;

/** An answer's <a> and <b> are links, in that order. */
const QUESTIONS = [
  { q: "replace", a: "replace.a", links: [] },
  PSD_IN_EDITOR
    ? ({ q: "psd", a: "psd.a", links: [] } as const)
    : ({ q: "psd", a: "psd.a.noPsd", links: ["/in-the-works", "/psd-viewer"] } as const),
  { q: "upload", a: "upload.a", links: ["/privacy-policy"] },
  { q: "ads", a: "ads.a", links: [] },
] as const;

function PickCard({ tab, items }: { tab: string; items: string[] }) {
  return (
    <article className="cp-card">
      <p className="ih-tab">{tab}</p>
      <ul>
        {items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </article>
  );
}

export default function PhotopeaAlternative() {
  const t = words(photopea);
  const open = words(site)("editor.open");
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
          gap: "var(--space-lg) var(--space-2xl)",
        }}
      >
        <div style={{ flex: "1 1 30rem", minWidth: 0, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "var(--space-sm)" }}>
          <p style={{ font: "500 var(--text-xs) var(--font-outlier)", letterSpacing: ".08em", textTransform: "uppercase", color: accent }}>
            {t("eyebrow")}
          </p>
          <h1
            className="ih-h1"
            style={{ fontSize: "clamp(2.4rem, 4vw + 1rem, 4.2rem)", lineHeight: 1.02, letterSpacing: "-0.04em", textWrap: "balance" }}
          >
            {t("heading")}
          </h1>
          <p style={{ fontSize: "var(--text-lg)", lineHeight: 1.5, color: "var(--b-ink-2)", maxWidth: "54ch", textWrap: "pretty" }}>
            {t("lede")}
          </p>
          <p style={{ paddingTop: "var(--space-xs)" }}>
            <a className="cta cta--ink cta--lg" href={editorUrl()}>
              {open}
            </a>
          </p>
        </div>
        <aside className="cp-note">
          <strong>{t("note.title")}</strong>
          <p>{t("note.body")}</p>
        </aside>
      </header>

      <section className="ih-pad-2xl" style={sectionStyle}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "var(--space-sm) var(--space-2xl)" }}>
          <h2 style={h2Big}>{t("share")}</h2>
          <p style={{ flex: "0 1 30rem", fontSize: "var(--text-sm)", lineHeight: 1.5, color: "var(--b-ink-2)" }}>
            {t("share.sub")}
          </p>
        </div>
        <div className="cp-cards">
          {SHARED.map((s) => (
            <article className="cp-card" key={s}>
              <p className="ih-tab">{t("share.both")}</p>
              <h3>{t(`share.${s}`)}</h3>
              <p>{t(`share.${s}.body`)}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="ih-pad-2xl" style={sectionStyle}>
        <h2 style={h2Big}>{t("differ")}</h2>
        <div className="cp-box">
          <p className="ih-tab">{t("differ.tab", { date: t("checked") })}</p>
          <div role="table" aria-label={t("differ.label")}>
            <div role="row" className="cp-row cp-head">
              <b role="columnheader">
                <span className="visually-hidden">{t("differ.aspect")}</span>
              </b>
              <span role="columnheader">Image Horse</span>
              <span role="columnheader">Photopea</span>
            </div>
            {ROWS.map((r) => (
              <div role="row" className="cp-row" key={r}>
                <b role="rowheader">{t(`row.${r}`)}</b>
                <span role="cell">{t(ours(r))}</span>
                <span role="cell">{t(`row.${r}.them`)}</span>
              </div>
            ))}
          </div>
          <p className="cp-foot">
            <Rich
              text={t("differ.foot", { date: t("checked") })}
              tags={{ a: (s) => <Link to="/contact">{s}</Link> }}
            />
          </p>
        </div>
      </section>

      <section className="ih-pad-2xl" style={sectionStyle}>
        <h2 style={h2Big}>{t("pick")}</h2>
        <div className="cp-cards">
          <PickCard tab={t("pick.us")} items={PICK_US.map((k) => t(k))} />
          <PickCard tab={t("pick.them")} items={PICK_THEM.map((k) => t(k))} />
        </div>
      </section>

      <section className="ih-pad-2xl" style={sectionStyle}>
        <h2 style={h2Big}>{t("questions")}</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 26rem), 1fr))", gap: "var(--space-md)" }}>
          {QUESTIONS.map((x, i) => (
            <article className="cp-q" key={x.q}>
              <p className="ih-num">{t("question.number", { n: i + 1 })}</p>
              <h3>{t(`q.${x.q}`)}</h3>
              <p>
                <Rich
                  text={t(`q.${x.a}`)}
                  tags={{
                    a: (s) => <Link to={x.links[0] ?? "/"}>{s}</Link>,
                    b: (s) => <Link to={x.links[1] ?? "/"}>{s}</Link>,
                  }}
                />
              </p>
            </article>
          ))}
        </div>
      </section>

      <section
        className="ih-pad-2xl"
        style={{ ...sectionStyle, flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "var(--space-md) var(--space-2xl)" }}
      >
        <div style={{ flex: "1 1 22rem", display: "flex", flexDirection: "column", gap: "var(--space-xs)" }}>
          <p style={{ ...h2Big, fontWeight: 700, textWrap: "balance" }}>{t("closing")}</p>
          <p style={{ fontSize: "var(--text-md)", color: "var(--b-ink-2)", maxWidth: "56ch", textWrap: "pretty" }}>
            {t("closing.sub")}
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-sm)" }}>
          <a className="cta cta--ink cta--lg" href={editorUrl()}>
            {open}
          </a>
          <Link to="/tools" className="cta cta--ink-outline cta--lg">
            {t("closing.tools")}
          </Link>
        </div>
      </section>
    </>
  );
}
