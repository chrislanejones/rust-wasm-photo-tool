// The glossary check itself, with no files in it, so the tests can hand it a
// contradiction. scripts/i18n/glossary.mjs runs it on the real dictionaries.
import { withoutTags } from "../../shared/i18n/without-tags.ts";
import { flat, idOf } from "./lines.mjs";

/** Soft hyphens and curly apostrophes are typography; {variables} and <tags> are not words. */
const clean = (text) => withoutTags(text.replace(/\u00ad/g, "").replace(/’/g, "'"));

/** File names, functions and addresses in an engineering line: `src/presets.rs`, `grid_lines`. */
const CODE = /#?\/?[\w-]+(?:[_/][\w.-]+)+|\b\w+_\w*|\b(?:Offscreen|HTML-in-)Canvas\b/g;

/** Whole words, `*` for any ending. */
export function matcher(patterns, exact = false) {
  const one = (p) => clean(p).replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[\\p{L}]*").replace(/ /g, "\\s+");
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${patterns.map(one).join("|")})(?![\\p{L}\\p{N}])`, exact ? "gu" : "giu");
}

/** Lines whose English has a term and whose translation lacks the term's word.
 *  @returns {{term: string, locale: "es"|"fr", id: string, en: string, text: string}[]} */
export function disagreements(glossary, lines) {
  const found = [];
  for (const [term, t] of Object.entries(glossary)) {
    const english = matcher(t.en, t.exact);
    const not = t.not && matcher(t.not);
    const words = { es: matcher(t.es.forms), fr: matcher(t.fr.forms) };
    for (const line of lines) {
      let en = clean(flat(line.en)).replace(CODE, " ");
      if (not) en = en.replace(not, " ");
      en = en.replace(/\{\w+\}/g, " ");
      if (en.search(english) < 0) continue;
      for (const locale of ["es", "fr"]) {
        const text = clean(flat(line[locale]));
        if (text && text.search(words[locale]) < 0) found.push({ term, locale, id: idOf(line), en: flat(line.en), text: flat(line[locale]) });
      }
    }
  }
  return found;
}

/** What to say about them, given the allow-list.
 *  `unknown` and `unused` fail the check; `other` are the disagreements a native reader settles. */
export function judge(found, allowed) {
  const key = (locale, term, id) => `${locale}\t${term}\t${id}`;
  const reasons = new Map();
  const twice = [];
  for (const group of allowed)
    for (const id of group.lines) {
      const k = key(group.locale, group.term, id);
      if (reasons.has(k)) twice.push(k);
      reasons.set(k, group);
    }
  const seen = new Set(found.map((f) => key(f.locale, f.term, f.id)));
  return {
    unknown: found.filter((f) => !reasons.has(key(f.locale, f.term, f.id))),
    unused: [...[...reasons.keys()].filter((k) => !seen.has(k)), ...twice],
    other: found.filter((f) => reasons.get(key(f.locale, f.term, f.id))?.says),
    reworded: found.filter((f) => reasons.has(key(f.locale, f.term, f.id)) && !reasons.get(key(f.locale, f.term, f.id)).says),
  };
}
