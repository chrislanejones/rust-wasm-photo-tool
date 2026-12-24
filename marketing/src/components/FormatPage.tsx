import type { ReactNode } from "react";
import { external } from "../config";
import type { Faq } from "../data/openraster";
import { formats } from "../i18n/en-US/formats";
import { Link, editorUrl } from "../i18n/Link";
import Rich from "../i18n/Rich";
import { words } from "../i18n/words";
import { PSD_IN_EDITOR } from "../site/flags";
import OraFaq from "./OraFaq";
import OraViewer, { type SaveTarget } from "./OraViewer";

/* The parts the layered-file pages share: /openraster, /what-is-ora,
 * /ora-to-png, /ora-to-psd and /psd-viewer. Each page is an opening, the
 * format strip, the viewer, a few sections, the questions and the other
 * formats, in that order; the pieces live here so the five cannot drift
 * apart. Classes are `lf-` (layered file), styled in pages/OpenRaster.css. */

type Format = "ora" | "ihorse" | "psd";

/** Their words are `ora.line`, `ora.title`, `ora.text` and so on. */
const FORMATS: { id: Format; to: string; ext: string; tab: string }[] = [
  { id: "ora", to: "/openraster", ext: ".ora", tab: ".ora · OpenRaster" },
  { id: "ihorse", to: "/ihorse", ext: ".ihorse", tab: ".ihorse · Image Horse" },
  { id: "psd", to: "/ora-to-psd", ext: ".psd", tab: ".psd · Photoshop" },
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
  const t = words(formats);
  return (
    <nav className="ih-pad-b2xl lf-fmts" aria-label={t("nav.label")}>
      {FORMATS.map((f) => (
        <Link key={f.id} to={f.to} className={f.id === current ? "lf-fmt lf-on" : "lf-fmt"} aria-current={f.to === path ? "page" : undefined}>
          <strong>{f.ext}</strong>
          <span>{t(`${f.id}.line`)}</span>
        </Link>
      ))}
    </nav>
  );
}

export function ViewerSection(props: { sampleAs?: "ora" | "psd"; target: SaveTarget }) {
  return (
    <section className="ih-pad-b2xl lf-viewersec" id="viewer" aria-label={words(formats)("viewer.section")}>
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

/** Numbered steps, each a sentence with a bold start in <b>. */
export function Steps({ steps }: { steps: readonly string[] }) {
  return (
    <ol className="lf-steps">
      {steps.map((s, i) => (
        <li key={i}>
          <span className="lf-steps__n">{i + 1}</span>
          <span>
            <Rich text={s} tags={{ b: (lead) => <strong>{lead}</strong> }} />
          </span>
        </li>
      ))}
    </ol>
  );
}

export function Questions({ faq }: { faq: readonly Faq[] }) {
  return (
    <section className="ih-pad-2xl lf-sec">
      <h2 className="lf-h2">{words(formats)("questions")}</h2>
      <OraFaq faq={faq} />
    </section>
  );
}

/** The closing cards: the two formats this page is not about, and the editor. */
export function OtherFormats({ current }: { current: Format }) {
  const t = words(formats);
  return (
    <section className="ih-pad-2xl lf-sec">
      <div className="lf-others__head">
        <h2 className="lf-h2 lf-h2--sm">{t("others.title")}</h2>
        <p>{t("others.text")}</p>
      </div>
      <div className="lf-cards">
        {FORMATS.filter((f) => f.id !== current).map((f) => (
          <Link key={f.id} to={f.to} className="lf-card">
            <span className="ih-tab">{f.tab}</span>
            <strong>{t(`${f.id}.title`)}</strong>
            <span>{t(`${f.id}.text`)}</span>
            <em>{t("others.open")}</em>
          </Link>
        ))}
        <a href={editorUrl()} {...external} className="lf-card lf-card--ink">
          <span className="ih-tab">{t("others.editor.tab")}</span>
          <strong>{t("others.editor.title")}</strong>
          <span>{t(PSD_IN_EDITOR ? "others.editor.text.psd" : "others.editor.text")}</span>
          <em>{t("others.editor.open")}</em>
        </a>
      </div>
    </section>
  );
}
