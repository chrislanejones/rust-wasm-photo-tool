import { Fragment, useEffect, useState, type CSSProperties } from "react";
import { GROUPS, bodyOf, detailOf, groupLine, nameOf, nodesOf, type Entry } from "../data/comingSoon";
import { coming } from "../i18n/en-US/coming";
import { Link, editorUrl } from "../i18n/Link";
import Rich from "../i18n/Rich";
import { words } from "../i18n/words";

/* /in-the-works — what's coming, and how sure we are.
 *
 * Three states and no dates. A date is a promise about a week; a state is a
 * promise about direction, and only one of those is worth making on a project
 * with one person on it. The outline says the state: solid is being built,
 * dashed is decided, dotted is an idea.
 *
 * Entries retire: shipped moves to the Trail Log in the same release, and
 * abandoned comes off with a line saying so. Nothing accumulates here.
 */

const group = (key: string) => GROUPS.find((g) => g.key === key)!;
const BUILDING = group("building");
const DECIDED = group("decided");
const EXPLORING = group("exploring");
const TOTAL = GROUPS.reduce((n, g) => n + g.items.length, 0);

const BETAS = BUILDING.items.filter((e) => e.beta && e.detail);

/** Seconds each Beta stays up while the list cycles on its own. */
const CYCLE_SECONDS = 9;
const TILTS = ["-2deg", "1.5deg", "-1deg", "2deg"];
/** Zero to twelve, spelt out by the page's language; digits after that. */
const inWords = (n: number) => words(coming)("numbers").split(",")[n] ?? String(n);
const twoDigits = (n: number) => String(n).padStart(2, "0");
const HONEST = ["honest.state", "honest.dates", "honest.code", "honest.retire"] as const;

const eyebrow = { font: "500 var(--text-xs) var(--font-outlier)", letterSpacing: ".08em", textTransform: "uppercase", color: "oklch(44% 0.17 45)" } as const;
const h2Style = { fontSize: "clamp(1.8rem, 2vw + 1rem, 2.6rem)", letterSpacing: "-0.03em", lineHeight: 1.05 } as const;

/** The three-box drawing of what a Beta does: solid on your machine, dashed on our server. */
function BetaSheet({ beta }: { beta: Entry }) {
  const t = words(coming);
  return (
    <div className="bt-sheet">
      <div className="bt-flow">
        {nodesOf(beta).map((n, k) => (
          <Fragment key={k}>
            {k > 0 && <span className="bt-wire" aria-hidden="true" />}
            <div className={n.server ? "bt-node bt-node--d" : "bt-node"}>
              <p className="ih-tab">{t(n.server ? "node.server" : "node.step", { n: k + 1 })}</p>
              <h4 lang={n.title.lang}>{n.title.text}</h4>
              <p lang={n.text.lang}>{n.text.text}</p>
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  );
}

function GroupHead({ title, note, line }: { title: ReturnType<typeof groupLine>; note: string; line: string }) {
  return (
    <div className="bt-grouphead" style={{ borderBottom: line }}>
      <h3 lang={title.lang}>{title.text}</h3>
      <span>{note}</span>
    </div>
  );
}

export default function ComingSoon() {
  const t = words(coming);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  // Nothing moves on its own for someone who asked for less motion. Read after
  // mount: the server cannot know, and the first client render must match it.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
  }, []);

  useEffect(() => {
    if (paused || BETAS.length < 2) return;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % BETAS.length), CYCLE_SECONDS * 1000);
    return () => window.clearTimeout(id);
  }, [paused, index]);

  const pick = (k: number) => {
    setIndex(k);
    setPaused(true);
  };
  const show = (k: number) => {
    pick(k);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("beta")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  };

  const beta = BETAS[index];
  const betaLine = (field: Parameters<typeof detailOf>[1]) => detailOf(beta, field);
  const withSwitch = BUILDING.items.filter((e) => e.beta).length;
  const buildingName = groupLine(BUILDING, "name");
  const decidedShort = groupLine(DECIDED, "short");
  const decidedBlurb = groupLine(DECIDED, "blurb");
  const exploringName = groupLine(EXPLORING, "name");
  const exploringBlurb = groupLine(EXPLORING, "blurb");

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
          <p style={eyebrow}>{t("eyebrow", { count: TOTAL })}</p>
          <h1 className="ih-h1" style={{ fontSize: "clamp(2.4rem, 4vw + 1rem, 4.2rem)", lineHeight: 1.02, letterSpacing: "-0.04em", textWrap: "balance" }}>
            {t("heading")}
          </h1>
        </div>
        <p style={{ flex: "0 1 26rem", fontSize: "var(--text-lg)", lineHeight: 1.5, color: "var(--b-ink-2)", textWrap: "pretty" }}>
          <Rich text={t("lede")} tags={{ a: (x) => <Link to="/trail-log">{x}</Link> }} />
        </p>
      </header>

      {beta && (
        <section className="ih-pad-b2xl bt-beta" id="beta" aria-labelledby="beta-h">
          <div className="bt-split">
            <h2 id="beta-h" style={h2Style}>
              {t("beta.heading", { n: inWords(BETAS.length) })}
            </h2>
            <p style={{ fontSize: "var(--text-sm)", color: "var(--b-ink-2)", maxWidth: "46ch", textWrap: "pretty" }}>
              {t("beta.lede")}
            </p>
          </div>
          <div className="bt-player">
            <div className={paused ? "bt-picks bt-stop" : "bt-picks"} style={{ "--bt-secs": `${CYCLE_SECONDS}s` } as CSSProperties}>
              <p className="ih-tab">{t("beta.tab", { count: BETAS.length })}</p>
              {BETAS.map((b, k) => {
                const name = nameOf(b);
                return (
                  <button
                    key={b.id}
                    type="button"
                    className={k === index ? "bt-pick bt-on" : "bt-pick"}
                    aria-pressed={k === index}
                    onClick={() => pick(k)}
                  >
                    <em>{twoDigits(k + 1)}</em>
                    <strong lang={name.lang}>{name.text}</strong>
                    {k === index && <span key={index} className="bt-bar" aria-hidden="true" />}
                  </button>
                );
              })}
              <p className="bt-picks__foot">
                <span>
                  {t(paused ? "beta.position.paused" : "beta.position", { n: index + 1, total: BETAS.length })}
                </span>
                <button className="cta cta--ink-outline" type="button" style={{ background: "transparent" }} onClick={() => setPaused((p) => !p)}>
                  {t(paused ? "beta.play" : "beta.pause")}
                </button>
              </p>
            </div>
            {/* Announced only when a person chose it, not every nine seconds. */}
            <article key={beta.id} className="bt-shown bt-fade" aria-live={paused ? "polite" : "off"}>
              <p className="ih-tab">Beta · ?beta={beta.beta}</p>
              <h3 lang={nameOf(beta).lang} style={{ fontSize: "clamp(1.6rem, 1.6vw + 1rem, 2.2rem)", letterSpacing: "-0.03em", lineHeight: 1.08, textWrap: "balance" }}>
                {nameOf(beta).text}
              </h3>
              <p lang={betaLine("blurb").lang} style={{ fontSize: "var(--text-md)", lineHeight: 1.5, color: "var(--b-ink-2)", maxWidth: "62ch", textWrap: "pretty" }}>
                {betaLine("blurb").text}
              </p>
              <BetaSheet beta={beta} />
              <dl className="bt-facts">
                <div className="bt-fact">
                  <dt>{t("beta.where")}</dt>
                  <dd lang={betaLine("where").lang}>{betaLine("where").text}</dd>
                </div>
                <div className="bt-fact">
                  <dt>{t("beta.needs")}</dt>
                  <dd lang={betaLine("needs").lang}>{betaLine("needs").text}</dd>
                </div>
                <div className="bt-fact">
                  <dt>{t("beta.catch")}</dt>
                  <dd lang={betaLine("catch").lang}>{betaLine("catch").text}</dd>
                </div>
              </dl>
              <p className="bt-shown__foot">
                <a className="cta cta--ink" href={editorUrl(`/?beta=${beta.beta}`)}>
                  {t("beta.open")}
                </a>
                <span>{t("beta.key")}</span>
              </p>
            </article>
          </div>
        </section>
      )}

      <section className="ih-pad-2xl" aria-labelledby="list-h" style={{ padding: "var(--space-2xl) var(--page-gutter)", borderTop: "1px solid var(--b-rule-soft)", display: "flex", flexDirection: "column", gap: "var(--space-lg)" }}>
        <div className="bt-split">
          <h2 id="list-h" style={h2Style}>
            {t("list.heading")}
          </h2>
          <p style={{ fontSize: "var(--text-sm)", color: "var(--b-ink-2)" }}>{t("list.lede")}</p>
        </div>
        <div className="bt-sheet">
          <div className="bt-flow">
            <a className="bt-stage bt-stage--exploring" href="#s-exploring">
              <span className="ih-tab" lang={exploringName.lang}>{exploringName.text}</span>
              <strong>{EXPLORING.items.length}</strong>
              <span lang={exploringBlurb.lang}>{exploringBlurb.text}</span>
            </a>
            <span className="bt-wire" aria-hidden="true" />
            <a className="bt-stage bt-stage--decided" href="#s-decided">
              <span className="ih-tab" lang={decidedShort.lang}>{decidedShort.text}</span>
              <strong>{DECIDED.items.length}</strong>
              <span lang={decidedBlurb.lang}>{decidedBlurb.text}</span>
            </a>
            <span className="bt-wire" aria-hidden="true" />
            <a className="bt-stage" href="#s-building">
              <span className="ih-tab" lang={buildingName.lang}>{buildingName.text}</span>
              <strong>{BUILDING.items.length}</strong>
              <span>{t("stage.building", { count: withSwitch, n: inWords(withSwitch) })}</span>
            </a>
            <span className="bt-wire" aria-hidden="true" />
            <Link to="/trail-log" className="bt-stage bt-stage--done">
              <span className="ih-tab">{t("stage.shipped")}</span>
              <strong aria-hidden="true">→</strong>
              <span>{t("stage.shipped.line")}</span>
            </Link>
          </div>
        </div>

        <div id="s-building" className="bt-group" style={{ gap: "var(--space-md)", paddingTop: "var(--space-md)" }}>
          <GroupHead title={groupLine(BUILDING, "name")} note={t("note.building", { n: BUILDING.items.length })} line="2px solid var(--b-ink)" />
          <div className="bt-cards">
            {BUILDING.items.map((e) => {
              const k = BETAS.indexOf(e);
              const name = nameOf(e);
              const body = bodyOf(e);
              return (
                <article key={e.id} className="bt-card">
                  <p className="ih-tab">{t(k >= 0 ? "card.beta" : "card.repo")}</p>
                  <h4 lang={name.lang}>{name.text}</h4>
                  <p lang={body?.lang}>{body?.text}</p>
                  {k >= 0 && (
                    <button type="button" className="bt-try" onClick={() => show(k)}>
                      {t("card.see")}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </div>

        <div id="s-decided" className="bt-group" style={{ paddingTop: "var(--space-lg)" }}>
          <GroupHead title={groupLine(DECIDED, "name")} note={t("note.decided", { n: DECIDED.items.length })} line="2px dashed var(--b-ink)" />
          {DECIDED.items.map((e, k) => {
            const name = nameOf(e);
            const body = bodyOf(e);
            return (
              <div key={e.id} className="bt-queue">
                <em>{twoDigits(k + 1)}</em>
                <strong lang={name.lang}>{name.text}</strong>
                <p lang={body?.lang}>{body?.text}</p>
              </div>
            );
          })}
        </div>

        <div id="s-exploring" className="bt-group" style={{ gap: "var(--space-md)", paddingTop: "var(--space-lg)" }}>
          <GroupHead title={groupLine(EXPLORING, "name")} note={t("note.exploring", { n: EXPLORING.items.length })} line="2px dotted var(--b-ink-2)" />
          <div className="bt-notes">
            {EXPLORING.items.map((e, k) => {
              const name = nameOf(e);
              const body = bodyOf(e);
              return (
                <div key={e.id} className="bt-note" style={{ transform: `rotate(${TILTS[k % TILTS.length]})` }}>
                  <strong lang={name.lang}>{name.text}</strong>
                  {body && <p lang={body.lang}>{body.text}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section
        className="ih-pad-2xl"
        style={{
          padding: "var(--space-2xl) var(--page-gutter)",
          borderTop: "1px solid var(--b-rule-soft)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: "var(--space-lg) var(--space-3xl)",
        }}
      >
        <h2 style={{ flex: "1 1 18rem", fontSize: "clamp(2rem, 2.6vw + 1rem, 3.2rem)", lineHeight: 1.04, letterSpacing: "-0.03em", maxWidth: "12ch", textWrap: "balance" }}>
          {t("honest.heading")}
        </h2>
        <ol className="bt-honest">
          {HONEST.map((h, k) => (
            <li key={h}>
              <span>{k + 1}</span>
              <span>
                <Rich text={t(h)} tags={{ b: (x) => <strong>{x}</strong> }} />
              </span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
