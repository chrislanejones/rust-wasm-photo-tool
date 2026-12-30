// The phrase corpus: what people say to Voice in each language, and the one
// command each phrase must run (docs/19). `corpus.test.ts` says all of them to
// the matcher; the Voice Lab offers them to its stand-in recognizer.
//
// NOT IN THE APP. Only tests and the dev playground read these files.
//
// A line is a command and the ways to ask for it, `|` between them. The
// command is written as `commandKey` below writes it, never as a label, so a
// reworded label can't hide a phrase that runs the wrong thing. `nothing` is
// for phrases that must run nothing: refusals, half sentences, words no rule
// knows.
//
// Spanish and French are machine-made, like the dictionaries (ADR-126): no
// native speaker has read them yet.
import type { CanvasCommand, CanvasTarget } from "@/lib/canvasCommands";
import type { VoiceMatch } from "../matchVoiceCommand";
import { canvasSteps, colorWord } from "../voiceCanvas";
import enGB from "./en-GB";
import enUS from "./en-US";
import es from "./es";
import fr from "./fr";

export type Corpus = Readonly<Record<string, string>>;
export const NOTHING = "nothing";

/** The languages of the editor, with the recognizer language of each. */
export const CORPORA = { "en-US": enUS, "en-GB": enGB, es, fr } as const satisfies Record<string, Corpus>;
export type CorpusLanguage = keyof typeof CORPORA;

/** Every phrase of a corpus with the command it must run. */
export const phrasesOf = (corpus: Corpus): { say: string; want: string }[] =>
  Object.entries(corpus).flatMap(([want, line]) => line.split("|").map((say) => ({ say: say.trim(), want })));

const thing = (t: CanvasTarget): string => {
  if (t.of === "any") return "it";
  if (t.of === "named") return t.names.join("/");
  return t.of === "all" ? `all:${t.only ?? t.names?.join("/") ?? "everything"}` : t.of;
};

function stepKey(c: CanvasCommand): string {
  const { do: verb, ...rest } = c;
  const words = Object.entries(rest).map(([key, value]) => {
    if (key === "target") return thing(value as CanvasTarget);
    if (key === "color") return colorWord(value as string);
    if (key === "shape") return value === null ? "shape" : (value as string);
    if (key === "size" && value === "medium") return "";
    // `fill: true`, `off: true`, `outline: true`: the name says it.
    if (value === true) return key;
    return key === "direction" && verb === "draw" ? `to-${value}` : String(value);
  });
  return [verb, ...words].filter(Boolean).join(" ");
}

/** A command as one short line, the same in every language. */
export function commandKey(m: VoiceMatch | null): string {
  if (!m) return NOTHING;
  switch (m.kind) {
    case "action":
      return m.action;
    case "palette":
      return m.id;
    case "number":
      return [m.command, m.value, m.tool].filter((v) => v !== undefined).join(" ");
    case "color":
      return `brush-color ${colorWord(m.hex)}`;
    case "export":
      return ["export-as", m.format, m.quality].filter((v) => v !== undefined).join(" ");
    case "canvas":
      return canvasSteps(m).map((s) => stepKey(s.command)).join(" + ");
  }
}
