import { HTML_LANG, locale } from "../i18n/locale";
import { legal } from "../i18n/en-US/legal";
import Rich from "../i18n/Rich";
import { words, type Copy } from "../i18n/words";
import LegalDoc, { type LegalSection } from "./LegalDoc";

/* A legal page in Spanish or French: a summary that says it is one, and links
 * to the English, which is the version that applies. It lays out like the page
 * it stands for. British readers get the English page itself. */

type Key = typeof legal extends Copy<infer D> ? keyof D & string : never;

export interface Summary {
  /** The English page, and the day it last changed. */
  page: "/privacy-policy" | "/terms-of-service";
  updated: string;
  name: Key;
  title: Key;
  deck: Key;
  cards: readonly { tab: Key; text: Key; out?: boolean }[];
  sections: readonly { title: Key; body: readonly Key[]; minor?: boolean }[];
}

export const readsSummary = () => HTML_LANG[locale()] === "es" || HTML_LANG[locale()] === "fr";

export default function LegalSummary({ page, updated, name, title, deck, cards, sections }: Summary) {
  const t = words(legal) as (key: Key) => string;
  return (
    <LegalDoc
      name={t(name)}
      updated={updated}
      title={t(title)}
      deck={t(deck)}
      note={
        <Rich
          text={t("note")}
          tags={{
            a: (s) => (
              <a href={page} hrefLang="en">
                {s}
              </a>
            ),
          }}
        />
      }
      summary={cards.map((c) => ({ tab: t(c.tab), text: t(c.text), out: c.out }))}
      sections={sections.map(
        (s): LegalSection => ({
          title: t(s.title),
          kind: s.minor ? "minor" : undefined,
          body: s.body.map((key) => (
            <p key={key}>
              <Rich text={t(key)} tags={{ a: (mail) => <a href={`mailto:${mail}`}>{mail}</a> }} />
            </p>
          )),
        }),
      )}
      close={{ line: t("closing.line"), sub: t("closing.sub") }}
    />
  );
}
