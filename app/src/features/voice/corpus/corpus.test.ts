// Says the whole corpus to the matcher, every language, and holds the result:
// a phrase that worked may not stop working, and the corpus may only grow.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { buildPaletteCommands } from "@/features/commandPalette";
import { activeLocale, inEnglish, showLanguage, spokenWords } from "@/lib/i18n";
import { matchVoiceCommand, resolveVoicePhrase, type SpokenLanguage, type VoicePaletteEntry } from "../matchVoiceCommand";
import { spokenLanguage } from "../voiceSpoken";
import { commandKey, CORPORA, NOTHING, phrasesOf, type CorpusLanguage } from ".";

/** THE RATCHET. How many phrases each language has. Only ever raised: a phrase
 *  that fails is a matcher to fix, not a line to take out. */
const AT_LEAST: Record<CorpusLanguage, number> = { "en-US": 212, "en-GB": 211, es: 239, fr: 239 };

/** THE OTHER RATCHET. Ordinary phrases that nothing hears yet. Each must run
 *  nothing, never something else; one that starts to work leaves this list,
 *  and none is added. */
const NOT_YET: Record<CorpusLanguage, string[]> = {
  "en-US": [],
  "en-GB": [],
  es: ["arriba a la izquierda dibuja una estrella grande roja", "quiero un círculo", "dibuja un cuadradito", "agrega el texto hola mundo"],
  fr: ["en haut à gauche dessine une grande étoile rouge", "je voudrais un cercle", "ajoute le texte bonjour"],
};

/** The longest one phrase may take, so the bubble never waits on the matcher. */
const SLOWEST_MS = 50;

const palette = () =>
  buildPaletteCommands({
    photoCount: 3,
    onlineFeatures: true,
    prefs: { rulers: false, grid: false, theme: "system", set: () => {} },
    actions: { undo: () => {}, redo: () => {} },
    promptRoute: () => {},
  });

describe.each(Object.keys(CORPORA) as CorpusLanguage[])("the phrases of %s", (language) => {
  const phrases = phrasesOf(CORPORA[language]);
  let english: VoicePaletteEntry[];
  let spoken: SpokenLanguage | null = null;
  beforeAll(async () => {
    await showLanguage(language);
    await vi.waitFor(() => expect(activeLocale()).toBe(language));
    english = inEnglish(palette);
    const s = spokenWords();
    spoken = s && spokenLanguage(s.source, s.words, palette());
    expect(spoken !== null).toBe(language === "es" || language === "fr");
  });
  afterAll(() => showLanguage("en-US"));

  it("has no phrase twice, and no fewer than it had", () => {
    expect(new Set(phrases.map((p) => p.say)).size).toBe(phrases.length);
    expect(phrases.length).toBeGreaterThanOrEqual(AT_LEAST[language]);
  });

  it("each runs its command, or nothing", () => {
    const wrong = phrases
      .map((p) => (NOT_YET[language].includes(p.say) ? { ...p, want: NOTHING } : p))
      .map(({ say, want }) => ({ say, want, got: commandKey(matchVoiceCommand(say, english, spoken)) }))
      .filter((p) => p.got !== p.want)
      .map((p) => `“${p.say}”: ${p.got}, not ${p.want}`);
    expect(wrong).toEqual([]);
  });

  it(`none takes over ${SLOWEST_MS} ms`, () => {
    for (const { say } of phrases) matchVoiceCommand(say, english, spoken);
    const slow = phrases
      .map(({ say }) => {
        // The best of three: a pause of the machine's is not the matcher's.
        const times = [0, 1, 2].map(() => {
          const start = performance.now();
          resolveVoicePhrase([say], english, spoken);
          return performance.now() - start;
        });
        return { say, ms: Math.min(...times) };
      })
      .filter((p) => p.ms > SLOWEST_MS);
    expect(slow).toEqual([]);
  });

  it("every phrase on the not-yet list is one of its phrases", () => {
    expect(NOT_YET[language].filter((say) => !phrases.some((p) => p.say === say && p.want !== NOTHING))).toEqual([]);
  });
});
