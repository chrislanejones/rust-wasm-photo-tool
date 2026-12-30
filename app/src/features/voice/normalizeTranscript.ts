// Spoken words → the plain form every voice table is written in: lowercase,
// no punctuation, no filler, single spaces. Shared by the command matcher and
// the number patterns (voiceNumbers.ts).

/** Words that carry no command. Removed wherever they appear. */
const FILLER = new Set([
  "please", "hey", "ok", "okay", "um", "uh", "erm", "now", "the", "a", "an",
  "my", "this", "just", "thanks", "thank", "you",
]);
/** Polite openers, removed only from the front. */
const OPENERS = ["can you", "could you", "would you", "will you", "i want to", "i'd like to", "let's", "lets"];

/** Spanish and French words with only their letters (ADR-126): no accents, no
 *  capitals; an apostrophe or a hyphen ends a word, so "mets-le" is "mets le".
 *  Nothing is taken out: each language has its own filler. */
export const plainWords = (raw: string): string =>
  raw
    .toLowerCase()
    .replace(/œ/g, "oe")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Lowercase, no punctuation, no filler, single spaces. */
export function normalizeTranscript(raw: string): string {
  let s = raw
    .toLowerCase()
    // Curly apostrophes from some recognizers, then everything that isn't a
    // letter, digit, apostrophe or space.
    .replace(/[‘’]/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  // Openers and leading filler together, so "um, can you zoom in" loses both.
  for (let changed = true; changed; ) {
    changed = false;
    const first = s.split(" ", 1)[0]!;
    if (FILLER.has(first)) {
      s = s.slice(first.length).trim();
      changed = true;
    }
    for (const o of OPENERS) {
      if (s === o || s.startsWith(`${o} `)) {
        s = s.slice(o.length).trim();
        changed = true;
      }
    }
  }
  return s
    .split(" ")
    .filter((w) => w && !FILLER.has(w))
    .join(" ");
}
