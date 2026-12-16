import type { ReactNode } from "react";
import { Link } from "react-router";
import { EDITOR_URL, external } from "../config";
import type { Faq } from "../data/openraster";
import { PSD_IN_EDITOR } from "../site/flags";
import OraFaq from "./OraFaq";
import OraViewer, { type SaveTarget } from "./OraViewer";

/* The parts the layered-file pages share: /openraster, /what-is-ora,
 * /ora-to-png, /ora-to-psd and /psd-viewer. Each page is an opening, the
 * format strip, the viewer, a few sections, the questions and the other
 * formats, in that order; the pieces live here so the five cannot drift
 * apart. Classes are `lf-` (layered file), styled in pages/OpenRaster.css. */

type Format = "ora" | "ihorse" | "psd";

const FORMATS: { id: Format; to: string; ext: string; line: string; tab: string; title: string; text: string }[] = [
  {
    id: "ora",
    to: "/openraster",
    ext: ".ora",
    line: "OpenRaster. The open one Krita and GIMP share.",
    tab: ".ora · OpenRaster",
    title: "Move layers to another editor.",
    text: "The open layered format Krita, GIMP and MyPaint share. Text arrives as paint.",
  },
  {
    id: "ihorse",
    to: "/ihorse",
    ext: ".ihorse",
    line: "Ours. Text and arrows stay editable.",
    tab: ".ihorse · Image Horse",
    title: "Keep the work, not just the picture.",
    text: "Every layer, mask and overlay, and the text, arrows and pins still as objects.",
  },
  {
    id: "psd",
    to: "/ora-to-psd",
    ext: ".psd",
    line: "Photoshop’s. Layers in and out.",
    tab: ".psd · Photoshop",
    title: "Hand it to someone on Photoshop.",
    text: "Names, order, opacity, hidden layers, blend modes and positions kept.",
  },
];

type Action = { label: string; href: string } | { label: string; to: string };

export function FormatOpening(props: { eyebrow: string; title: string; lede: ReactNode; actions: [Action, Action] }) {
  return (
    <header className="ih-opening lf-opening">
      <div className="lf-opening__lead">
        <p className="lf-eyebrow">{props.eyebrow}</p>
        <h1 className="ih-h1 lf-h1">{props.title}</h1>
      </div>
      <div className="lf-opening__side">
        <p className="lf-lede">{props.lede}</p>
        <div className="lf-actions">
          {props.actions.map((a, i) => {
            const cls = `cta ${i === 0 ? "cta--ink" : "cta--ink-outline"} cta--lg`;
            return "to" in a ? (
              <Link key={a.label} className={cls} to={a.to}>
                {a.label}
              </Link>
            ) : (
              <a key={a.label} className={cls} href={a.href}>
                {a.label}
              </a>
            );
          })}
        </div>
      </div>
    </header>
  );
}

/** The three formats as a strip under the opening; `current` is lit. */
export function FormatNav({ current, path }: { current: Format; path: string }) {
  return (
    <nav className="ih-pad-b2xl lf-fmts" aria-label="File formats">
      {FORMATS.map((f) => (
        <Link key={f.id} to={f.to} className={f.id === current ? "lf-fmt lf-on" : "lf-fmt"} aria-current={f.to === path ? "page" : undefined}>
          <strong>{f.ext}</strong>
          <span>{f.line}</span>
        </Link>
      ))}
    </nav>
  );
}

export function ViewerSection(props: { sampleAs?: "ora" | "psd"; target: SaveTarget }) {
  return (
    <section className="ih-pad-b2xl lf-viewersec" id="viewer" aria-label="Layered file viewer">
      <OraViewer sampleAs={props.sampleAs} target={props.target} />
    </section>
  );
}

/** A section with its heading on the left and its words on the right. */
export function SplitSection(props: { title: ReactNode; id?: string; children: ReactNode }) {
  return (
    <section className="ih-pad-2xl lf-sec" id={props.id}>
      <div className="lf-split">
        <h2 className="lf-h2 lf-split__h2">{props.title}</h2>
        <div className="lf-split__body">{props.children}</div>
      </div>
    </section>
  );
}

/** Numbered steps, each a bold lead and the rest of the sentence. */
export function Steps({ steps }: { steps: readonly { lead: ReactNode; rest: ReactNode }[] }) {
  return (
    <ol className="lf-steps">
      {steps.map((s, i) => (
        <li key={i}>
          <span className="lf-steps__n">{i + 1}</span>
          <span>
            <strong>{s.lead}</strong> {s.rest}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function Questions({ faq }: { faq: readonly Faq[] }) {
  return (
    <section className="ih-pad-2xl lf-sec">
      <h2 className="lf-h2">Questions</h2>
      <OraFaq faq={faq} />
    </section>
  );
}

/** The closing cards: the two formats this page is not about, and the editor. */
export function OtherFormats({ current }: { current: Format }) {
  return (
    <section className="ih-pad-2xl lf-sec">
      <div className="lf-others__head">
        <h2 className="lf-h2 lf-h2--sm">The other two formats</h2>
        <p>Each page has the same viewer, and each one converts to the others.</p>
      </div>
      <div className="lf-cards">
        {FORMATS.filter((f) => f.id !== current).map((f) => (
          <Link key={f.id} to={f.to} className="lf-card">
            <span className="ih-tab">{f.tab}</span>
            <strong>{f.title}</strong>
            <span>{f.text}</span>
            <em>Open that page &rarr;</em>
          </Link>
        ))}
        <a href={EDITOR_URL} {...external} className="lf-card lf-card--ink">
          <span className="ih-tab ih-tab--srv">The editor</span>
          <strong>Or just open the editor.</strong>
          <span>
            {PSD_IN_EDITOR
              ? "It reads and writes all three, on your machine."
              : "It reads and writes .ora and .ihorse on your machine. PSD in the editor is still being built."}
          </span>
          <em>Open the editor &rarr;</em>
        </a>
      </div>
    </section>
  );
}
