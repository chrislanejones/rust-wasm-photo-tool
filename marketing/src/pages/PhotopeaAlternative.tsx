import type { ReactNode } from "react";
import { Link } from "react-router";
import { EDITOR_URL } from "../config";
import { PRO_OPEN, PSD_IN_EDITOR } from "../site/flags";

/* /photopea-alternative: Image Horse and Photopea, side by side.
 *
 * The Photopea column is someone else's product, so it carries the date it
 * was read. The Image Horse column follows flags.ts: nothing here may say the
 * editor opens or saves a PSD until it does. */

const CHECKED = "15 Dec 2026";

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

const SHARED = [
  { h: "It runs in the browser.", p: "Nothing to install. Open a tab and start." },
  {
    h: "Your pictures stay put.",
    p: "Editing happens on your own machine. Neither one uploads a photo so that you can edit it.",
  },
  { h: "Editing is free.", p: "No trial clock and no watermark on what you export." },
];

const ROWS: { what: string; us: string; them: string }[] = [
  {
    what: "Built for",
    us: "The quick job: mark up a screenshot, crop, shrink, send.",
    them: "Full Photoshop-style editing: compositing, retouching, design work.",
  },
  {
    what: "Layout",
    us: "One tool panel at a time, with large controls and plain labels.",
    them: "Menus, toolbars and panels arranged the way Photoshop arranges them.",
  },
  { what: "Ads", us: "None.", them: "An ad panel on the free plan." },
  {
    what: "Paying",
    us: PRO_OPEN
      ? "Every editing tool is free. Pro pays for the server features."
      : "Every editing tool is free. A paid plan for server features is planned and not open yet.",
    them: "About $5 a month removes the ads.",
  },
  {
    what: "Your files",
    us: "Edited on your machine. Nothing uploaded to edit.",
    them: "Edited on your machine. Nothing uploaded.",
  },
  {
    what: "Engine",
    us: "Rust compiled to WebAssembly, running in a worker on your machine.",
    them: "Runs on your device, using your CPU and GPU.",
  },
  { what: "Source code", us: "Open. MIT licensed, on GitHub and Codeberg.", them: "Not open." },
  {
    what: "Its own file",
    us: ".ihorse: layers, masks, and text and arrows that stay editable.",
    them: "PSD is its main format.",
  },
  {
    what: "Other formats",
    us: PSD_IN_EDITOR
      ? "PNG, JPEG, WebP, AVIF. OpenRaster and layered PSD, in and out."
      : "PNG, JPEG, WebP, AVIF. OpenRaster in and out. PSD in the editor is being built; this site's PSD viewer opens one in your browser.",
    them: "PSD in and out, plus about 40 more, including RAW photos.",
  },
  {
    what: "Batch",
    us: "Resize, compress, crop, stamp a logo and rename a whole folder in one pass.",
    them: "Not what it is built around.",
  },
  {
    what: "Marking up",
    us: "Arrows, numbered pins, callouts and redaction are first-class tools.",
    them: "Possible with shapes and text, the Photoshop way.",
  },
];

const PICK_US = [
  "You need to point at something in a screenshot and send it.",
  "You want a photo cropped, fixed and under a file size, now.",
  "You have a folder of photos that all need the same thing.",
  "You want to come back tomorrow and still move the text and arrows.",
  "You would rather not look at ads while you work.",
];

const PICK_THEM = [
  "Someone sent you a PSD with smart objects, effects or adjustment layers and you need all of it.",
  "You already think in Photoshop and want the same menus and shortcuts.",
  "You are opening RAW photos, or files from GIMP, Sketch or Illustrator.",
  "The job is a composite or a layout, not a quick fix.",
];

const QUESTIONS: { q: string; a: ReactNode }[] = [
  {
    q: "Is Image Horse a Photopea replacement?",
    a: "For quick edits, markup, compression and batch work, yes. For deep PSD work it is not, and it does not try to be.",
  },
  {
    q: "Can Image Horse open a PSD?",
    a: PSD_IN_EDITOR ? (
      "Yes: the editor opens a PSD with its layers and saves one, and reads and writes OpenRaster. For a complex PSD with every effect intact, Photopea is the better tool today."
    ) : (
      <>
        Not in the editor yet: PSD in the editor is being built, and{" "}
        <Link to="/in-the-works">What&rsquo;s coming</Link> tracks it. This site&rsquo;s{" "}
        <Link to="/psd-viewer">PSD viewer</Link> opens one in your browser and shows its layers. For a
        complex PSD with every effect intact, Photopea is the better tool today.
      </>
    ),
  },
  {
    q: "Does either one upload my photos?",
    a: (
      <>
        Not to edit them. Image Horse names the few optional features that use a server on its{" "}
        <Link to="/privacy-policy">privacy page</Link>.
      </>
    ),
  },
  {
    q: "Why does Image Horse have no ads?",
    a: "The editor runs on your computer, so a visitor costs almost nothing to serve. There is nothing to pay for with ads.",
  },
];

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
            Compare · Image Horse and Photopea
          </p>
          <h1
            className="ih-h1"
            style={{ fontSize: "clamp(2.4rem, 4vw + 1rem, 4.2rem)", lineHeight: 1.02, letterSpacing: "-0.04em", textWrap: "balance" }}
          >
            Photopea is Photoshop in a tab. Image Horse is the five-minute editor.
          </h1>
          <p style={{ fontSize: "var(--text-lg)", lineHeight: 1.5, color: "var(--b-ink-2)", maxWidth: "54ch", textWrap: "pretty" }}>
            Both run in your browser, both are free to use, and both keep your pictures on your own
            machine. They are built for different jobs. This page says which is which, including where
            Photopea is the better choice.
          </p>
          <p style={{ paddingTop: "var(--space-xs)" }}>
            <a className="cta cta--ink cta--lg" href={EDITOR_URL}>
              Open the editor
            </a>
          </p>
        </div>
        <aside className="cp-note">
          <strong>No ads, and no Photoshop to learn first.</strong>
          <p>That is the short version. The long one is the table below.</p>
        </aside>
      </header>

      <section className="ih-pad-2xl" style={sectionStyle}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "var(--space-sm) var(--space-2xl)" }}>
          <h2 style={h2Big}>What they share</h2>
          <p style={{ flex: "0 1 30rem", fontSize: "var(--text-sm)", lineHeight: 1.5, color: "var(--b-ink-2)" }}>
            Neither of these is a reason to pick one over the other. Both are true of both.
          </p>
        </div>
        <div className="cp-cards">
          {SHARED.map((s) => (
            <article className="cp-card" key={s.h}>
              <p className="ih-tab">Both</p>
              <h3>{s.h}</h3>
              <p>{s.p}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="ih-pad-2xl" style={sectionStyle}>
        <h2 style={h2Big}>Where they differ</h2>
        <div className="cp-box">
          <p className="ih-tab">Side by side · checked {CHECKED}</p>
          <div role="table" aria-label="Image Horse and Photopea, side by side">
            <div role="row" className="cp-row cp-head">
              <b role="columnheader">
                <span className="visually-hidden">Aspect</span>
              </b>
              <span role="columnheader">Image Horse</span>
              <span role="columnheader">Photopea</span>
            </div>
            {ROWS.map((r) => (
              <div role="row" className="cp-row" key={r.what}>
                <b role="rowheader">{r.what}</b>
                <span role="cell">{r.us}</span>
                <span role="cell">{r.them}</span>
              </div>
            ))}
          </div>
          <p className="cp-foot">
            Photopea details come from photopea.com and public pricing listings read on {CHECKED}. They
            change. If something here is out of date, <Link to="/contact">say so</Link> and it gets
            fixed.
          </p>
        </div>
      </section>

      <section className="ih-pad-2xl" style={sectionStyle}>
        <h2 style={h2Big}>Which one to open</h2>
        <div className="cp-cards">
          <PickCard tab="Open Image Horse when" items={PICK_US} />
          <PickCard tab="Open Photopea when" items={PICK_THEM} />
        </div>
      </section>

      <section className="ih-pad-2xl" style={sectionStyle}>
        <h2 style={h2Big}>Questions</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 26rem), 1fr))", gap: "var(--space-md)" }}>
          {QUESTIONS.map((x, i) => (
            <article className="cp-q" key={x.q}>
              <p className="ih-num">Q{i + 1}</p>
              <h3>{x.q}</h3>
              <p>{x.a}</p>
            </article>
          ))}
        </div>
      </section>

      <section
        className="ih-pad-2xl"
        style={{ ...sectionStyle, flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "var(--space-md) var(--space-2xl)" }}
      >
        <div style={{ flex: "1 1 22rem", display: "flex", flexDirection: "column", gap: "var(--space-xs)" }}>
          <p style={{ ...h2Big, fontWeight: 700, textWrap: "balance" }}>Try the five-minute editor.</p>
          <p style={{ fontSize: "var(--text-md)", color: "var(--b-ink-2)", maxWidth: "56ch", textWrap: "pretty" }}>
            No account, no upload, no ads.
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-sm)" }}>
          <a className="cta cta--ink cta--lg" href={EDITOR_URL}>
            Open the editor
          </a>
          <Link to="/tools" className="cta cta--ink-outline cta--lg">
            See every tool
          </Link>
        </div>
      </section>
    </>
  );
}
