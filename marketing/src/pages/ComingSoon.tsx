import { Fragment, useEffect, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { EDITOR_URL } from "../config";
import { GROUPS, type BetaDetail } from "../data/comingSoon";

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

interface Beta extends BetaDetail {
  id: string;
  name: string;
}
const BETAS: Beta[] = BUILDING.items.flatMap((e) => (e.beta && e.detail ? [{ id: e.beta, name: e.name, ...e.detail }] : []));

/** Seconds each Beta stays up while the list cycles on its own. */
const CYCLE_SECONDS = 9;
const TILTS = ["-2deg", "1.5deg", "-1deg", "2deg"];
const WORDS = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
const inWords = (n: number) => WORDS[n] ?? String(n);
const twoDigits = (n: number) => String(n).padStart(2, "0");
/** The register's bodies end "Already behind a flag." — the card's tab says that here. */
const withoutFlagLine = (body = "") => body.replace(/ Already behind a flag\.$/, "");

const HONEST: { strong: string; rest: string }[] = [
  { strong: "Every entry shows its state.", rest: "Being built, decided, or thinking about it — you can tell the difference." },
  { strong: "No dates.", rest: "A missed date is worth less than the honesty it costs." },
  { strong: "Nothing goes up the code can’t already partly do", rest: "— unless it’s marked as something we’re thinking about." },
  { strong: "Entries retire.", rest: "Shipped moves to the Trail Log in the same release. Abandoned comes off and says so once." },
];

const eyebrow = { font: "500 var(--text-xs) var(--font-outlier)", letterSpacing: ".08em", textTransform: "uppercase", color: "oklch(44% 0.17 45)" } as const;
const h2Style = { fontSize: "clamp(1.8rem, 2vw + 1rem, 2.6rem)", letterSpacing: "-0.03em", lineHeight: 1.05 } as const;

/** The three-box drawing of what a Beta does: solid on your machine, dashed on our server. */
function BetaSheet({ beta }: { beta: Beta }) {
  return (
    <div className="bt-sheet">
      <div className="bt-flow">
        {beta.nodes.map((n, k) => (
          <Fragment key={n.title}>
            {k > 0 && <span className="bt-wire" aria-hidden="true" />}
            <div className={n.server ? "bt-node bt-node--d" : "bt-node"}>
              <p className="ih-tab">
                {n.server ? "Server" : "Step"} {k + 1}
              </p>
              <h4>{n.title}</h4>
              <p>{n.text}</p>
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  );
}

function GroupHead({ title, note, line }: { title: string; note: string; line: string }) {
  return (
    <div className="bt-grouphead" style={{ borderBottom: line }}>
      <h3>{title}</h3>
      <span>{note}</span>
    </div>
  );
}

export default function ComingSoon() {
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
  const withSwitch = BUILDING.items.filter((e) => e.beta).length;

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
          <p style={eyebrow}>What’s coming · {TOTAL} entries, no dates</p>
          <h1 className="ih-h1" style={{ fontSize: "clamp(2.4rem, 4vw + 1rem, 4.2rem)", lineHeight: 1.02, letterSpacing: "-0.04em", textWrap: "balance" }}>
            What’s coming, and how sure we are.
          </h1>
        </div>
        <p style={{ flex: "0 1 26rem", fontSize: "var(--text-lg)", lineHeight: 1.5, color: "var(--b-ink-2)", textWrap: "pretty" }}>
          Everything below is either being built, decided on, or thought about — it says which. There are no dates,
          because we ship when it’s ready and that varies. When something lands it moves to the{" "}
          <Link to="/trail-log">Trail Log</Link>, where you can see the commit that did it.
        </p>
      </header>

      {beta && (
        <section className="ih-pad-b2xl bt-beta" id="beta" aria-labelledby="beta-h">
          <div className="bt-split">
            <h2 id="beta-h" style={h2Style}>
              {inWords(BETAS.length)} you can turn on today
            </h2>
            <p style={{ fontSize: "var(--text-sm)", color: "var(--b-ink-2)", maxWidth: "46ch", textWrap: "pretty" }}>
              Each one is off until you switch it on in Settings › Beta, on this device only. Pick one to see what it
              actually does.
            </p>
          </div>
          <div className="bt-player">
            <div className={paused ? "bt-picks bt-stop" : "bt-picks"} style={{ "--bt-secs": `${CYCLE_SECONDS}s` } as CSSProperties}>
              <p className="ih-tab">Beta · {BETAS.length} switches</p>
              {BETAS.map((b, k) => (
                <button
                  key={b.id}
                  type="button"
                  className={k === index ? "bt-pick bt-on" : "bt-pick"}
                  aria-pressed={k === index}
                  onClick={() => pick(k)}
                >
                  <em>{twoDigits(k + 1)}</em>
                  <strong>{b.name}</strong>
                  {k === index && <span key={index} className="bt-bar" aria-hidden="true" />}
                </button>
              ))}
              <p className="bt-picks__foot">
                <span>
                  {index + 1} of {BETAS.length}
                  {paused ? " · paused" : ""}
                </span>
                <button className="cta cta--ink-outline" type="button" style={{ background: "transparent" }} onClick={() => setPaused((p) => !p)}>
                  {paused ? "Play" : "Pause"}
                </button>
              </p>
            </div>
            {/* Announced only when a person chose it, not every nine seconds. */}
            <article key={beta.id} className="bt-shown bt-fade" aria-live={paused ? "polite" : "off"}>
              <p className="ih-tab">Beta · ?beta={beta.id}</p>
              <h3 style={{ fontSize: "clamp(1.6rem, 1.6vw + 1rem, 2.2rem)", letterSpacing: "-0.03em", lineHeight: 1.08, textWrap: "balance" }}>
                {beta.name}
              </h3>
              <p style={{ fontSize: "var(--text-md)", lineHeight: 1.5, color: "var(--b-ink-2)", maxWidth: "62ch", textWrap: "pretty" }}>
                {beta.blurb}
              </p>
              <BetaSheet beta={beta} />
              <dl className="bt-facts">
                <div className="bt-fact">
                  <dt>Where it shows up</dt>
                  <dd>{beta.where}</dd>
                </div>
                <div className="bt-fact">
                  <dt>What it needs</dt>
                  <dd>{beta.needs}</dd>
                </div>
                <div className="bt-fact">
                  <dt>The catch</dt>
                  <dd>{beta.catch}</dd>
                </div>
              </dl>
              <p className="bt-shown__foot">
                <a className="cta cta--ink" href={`${EDITOR_URL}/?beta=${beta.id}`}>
                  Turn it on in the editor
                </a>
                <span>Solid box: on your machine. Dashed: our server.</span>
              </p>
            </article>
          </div>
        </section>
      )}

      <section className="ih-pad-2xl" aria-labelledby="list-h" style={{ padding: "var(--space-2xl) var(--page-gutter)", borderTop: "1px solid var(--b-rule-soft)", display: "flex", flexDirection: "column", gap: "var(--space-lg)" }}>
        <div className="bt-split">
          <h2 id="list-h" style={h2Style}>
            The whole list, by how sure we are
          </h2>
          <p style={{ fontSize: "var(--text-sm)", color: "var(--b-ink-2)" }}>An entry moves left to right. The outline tells you how far along it is.</p>
        </div>
        <div className="bt-sheet">
          <div className="bt-flow">
            <a className="bt-stage bt-stage--exploring" href="#s-exploring">
              <span className="ih-tab">{EXPLORING.name}</span>
              <strong>{EXPLORING.items.length}</strong>
              <span>{EXPLORING.blurb}</span>
            </a>
            <span className="bt-wire" aria-hidden="true" />
            <a className="bt-stage bt-stage--decided" href="#s-decided">
              <span className="ih-tab">{DECIDED.short}</span>
              <strong>{DECIDED.items.length}</strong>
              <span>{DECIDED.blurb}</span>
            </a>
            <span className="bt-wire" aria-hidden="true" />
            <a className="bt-stage" href="#s-building">
              <span className="ih-tab">{BUILDING.name}</span>
              <strong>{BUILDING.items.length}</strong>
              <span>
                Real work, already in the repo. {inWords(withSwitch)} {withSwitch === 1 ? "has" : "have"} a Beta switch.
              </span>
            </a>
            <span className="bt-wire" aria-hidden="true" />
            <Link to="/trail-log" className="bt-stage bt-stage--done">
              <span className="ih-tab">Shipped</span>
              <strong aria-hidden="true">→</strong>
              <span>Moves to the Trail Log in the same release.</span>
            </Link>
          </div>
        </div>

        <div id="s-building" className="bt-group" style={{ gap: "var(--space-md)", paddingTop: "var(--space-md)" }}>
          <GroupHead title={BUILDING.name} note={`${BUILDING.items.length} · solid outline`} line="2px solid var(--b-ink)" />
          <div className="bt-cards">
            {BUILDING.items.map((e) => {
              const k = BETAS.findIndex((b) => b.id === e.beta);
              return (
                <article key={e.name} className="bt-card">
                  <p className="ih-tab">{k >= 0 ? "Beta switch" : "In the repo"}</p>
                  <h4>{e.name}</h4>
                  <p>{withoutFlagLine(e.body)}</p>
                  {k >= 0 && (
                    <button type="button" className="bt-try" onClick={() => show(k)}>
                      See what it does ↑
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </div>

        <div id="s-decided" className="bt-group" style={{ paddingTop: "var(--space-lg)" }}>
          <GroupHead title={DECIDED.name} note={`${DECIDED.items.length} · dashed outline · not started`} line="2px dashed var(--b-ink)" />
          {DECIDED.items.map((e, k) => (
            <div key={e.name} className="bt-queue">
              <em>{twoDigits(k + 1)}</em>
              <strong>{e.name}</strong>
              <p>{e.body}</p>
            </div>
          ))}
        </div>

        <div id="s-exploring" className="bt-group" style={{ gap: "var(--space-md)", paddingTop: "var(--space-lg)" }}>
          <GroupHead title={EXPLORING.name} note={`${EXPLORING.items.length} · just notes so far`} line="2px dotted var(--b-ink-2)" />
          <div className="bt-notes">
            {EXPLORING.items.map((e, k) => (
              <div key={e.name} className="bt-note" style={{ transform: `rotate(${TILTS[k % TILTS.length]})` }}>
                <strong>{e.name}</strong>
                {e.body && <p>{e.body}</p>}
              </div>
            ))}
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
          How this list stays honest
        </h2>
        <ol className="bt-honest">
          {HONEST.map((h, k) => (
            <li key={h.strong}>
              <span>{k + 1}</span>
              <span>
                <strong>{h.strong}</strong> {h.rest}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
