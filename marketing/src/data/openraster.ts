import { splitTags } from "../../../shared/i18n/t";
import { faq } from "../i18n/en-US/faq";
import { words } from "../i18n/words";
import { PSD_IN_EDITOR } from "../site/flags";

/* The questions on the layered-file pages (/openraster, /what-is-ora,
 * /ora-to-png, /ora-to-psd, /psd-viewer). One list per page, read twice:
 * the page renders it as the visible FAQ, and seo.ts puts the same pairs in
 * the page's JSON-LD. Google only allows FAQPage markup for questions that are
 * actually on the page, and sharing the array is what makes that impossible to
 * get wrong. The words are in i18n/en-US/faq.ts, read as they are shown.
 */
export interface Faq {
  readonly q: string;
  /** Plain text, for the JSON-LD. */
  readonly a: string;
  /** The phrases of `a` that are links on the page. */
  readonly links: readonly { text: string; to: string }[];
}

type Id = keyof typeof faq.messages extends infer K ? (K extends `${infer I}.q` ? I : never) : never;

/** One question. `to` is where the answer's <a> goes, then its <b>. */
export const ask = (id: Id, to: readonly string[] = []): Faq => {
  const parts = () => splitTags(words(faq)(`${id}.a`));
  return {
    get q() {
      return words(faq)(`${id}.q`);
    },
    get a() {
      return parts()
        .map((p) => p.text)
        .join("");
    },
    get links() {
      return parts().flatMap((p) => (p.tag === null ? [] : [{ text: p.text, to: to["ab".indexOf(p.tag)]! }]));
    },
  };
};

export const OPENRASTER_FAQ: readonly Faq[] = [
  ask("openraster.1"),
  ask("openraster.2"),
  ask("openraster.3", ["/ora-to-psd"]),
  ask("openraster.4"),
  ask("openraster.5"),
  ask("openraster.6"),
];

export const WHAT_IS_ORA_FAQ: readonly Faq[] = [
  ask("whatIsOra.1", ["editor"]),
  ask("whatIsOra.2", ["/ora-to-png","/ora-to-psd"]),
  ask("whatIsOra.3"),
];

export const ORA_TO_PNG_FAQ: readonly Faq[] = [
  ask("oraToPng.1"),
  ask("oraToPng.2"),
  ask("oraToPng.3", ["editor"]),
];

export const ORA_TO_PSD_FAQ: readonly Faq[] = [
  ask("oraToPsd.1"),
  ask("oraToPsd.2"),
  ask("oraToPsd.3", ["/psd-viewer"]),
  PSD_IN_EDITOR ? ask("oraToPsd.editorOpens") : ask("oraToPsd.4", ["/in-the-works"]),
];

export const PSD_VIEWER_FAQ: readonly Faq[] = [
  ask("psdViewer.1"),
  ask("psdViewer.2"),
  ask("psdViewer.3"),
  ask("psdViewer.4"),
  ask("psdViewer.5"),
  ask("psdViewer.6"),
];
