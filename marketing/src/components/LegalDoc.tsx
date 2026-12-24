import type { ReactNode } from "react";
import { legal } from "../i18n/en-US/legal";
import { site } from "../i18n/en-US/site";
import { editorUrl } from "../i18n/Link";
import { formatDay, words } from "../i18n/words";

/* The layout /privacy-policy and /terms-of-service share (classes `lg-*`, in
 * pages/PrivacyPolicy.css): a split head, two summary cards, an index beside
 * the numbered document, and a closing line. The pages own every word; this
 * only numbers the sections and builds the index from their titles, so the
 * two can never disagree. */

export interface LegalSection {
  title: string;
  body: ReactNode;
  /** "list": a section of cards. "minor": a short closing clause; consecutive
   *  minor sections share one block at the end. */
  kind?: "list" | "minor";
}

interface Props {
  name: string;
  /** ISO date of the last change, shown as MM-DD-YYYY like the rest of the site. */
  updated: string;
  title: string;
  deck: string;
  summary: { tab: string; text: string; out?: boolean }[];
  sections: LegalSection[];
  close: { line: string; sub: string };
  /** Above the document: what a translated summary says about itself. */
  note?: ReactNode;
}

const num = (k: number) => String(k + 1).padStart(2, "0");

function Heading({ k, title }: { k: number; title: string }) {
  return (
    <h2 id={`s-${k + 1}`}>
      <em>{num(k)}</em>
      <span>{title}</span>
    </h2>
  );
}

export default function LegalDoc({ name, updated, title, deck, summary, sections, close, note }: Props) {
  const t = words(legal);
  const firstMinor = sections.findIndex((s) => s.kind === "minor");
  const main = firstMinor < 0 ? sections : sections.slice(0, firstMinor);
  const minor = firstMinor < 0 ? [] : sections.slice(firstMinor);

  return (
    <>
      <header className="lg-head">
        <div className="lg-head__lead">
          <p className="lg-head__eyebrow">
            {name} · {t("updated")} <time dateTime={updated}>{formatDay(updated)}</time>
          </p>
          <h1 className="lg-head__title">{title}</h1>
        </div>
        <p className="lg-head__deck">{deck}</p>
      </header>

      {note && <p className="lg-note">{note}</p>}

      <div className="lg-summary">
        {summary.map((c) => (
          <div key={c.tab} className={c.out ? "lg-summary__card lg-summary__card--out" : "lg-summary__card"}>
            <p className="ih-tab">{c.tab}</p>
            <p className="lg-summary__text">{c.text}</p>
          </div>
        ))}
      </div>

      <div className="lg-wrap">
        <nav className="lg-index" aria-label={t("index")}>
          <p className="ih-tab">{t("index")}</p>
          {sections.map((s, k) => (
            <a key={s.title} href={`#s-${k + 1}`}>
              <em>{num(k)}</em>
              <span>{s.title}</span>
            </a>
          ))}
        </nav>
        <article className="lg-board">
          {main.map((s, k) => (
            <section key={s.title} className={s.kind === "list" ? "lg-board__section lg-board__section--list" : "lg-board__section"}>
              <Heading k={k} title={s.title} />
              {s.body}
            </section>
          ))}
          {minor.length > 0 && (
            <section className="lg-board__minor">
              {minor.map((s, k) => (
                <div key={s.title}>
                  <Heading k={main.length + k} title={s.title} />
                  {s.body}
                </div>
              ))}
            </section>
          )}
        </article>
      </div>

      <section className="lg-close">
        <div className="lg-close__text">
          <p className="lg-close__line">{close.line}</p>
          <p className="lg-close__sub">{close.sub}</p>
        </div>
        <a className="cta cta--ink cta--lg" href={editorUrl()}>
          {words(site)("editor.open")}
        </a>
      </section>
    </>
  );
}
