// ===== FILE: app/src/features/voice/matchVoiceCommand.ts =====
// Spoken words → one app command. NO AI: lowercase, strip punctuation and
// filler, then look the phrase up. The browser's speech recognizer has already
// turned audio into text by the time anything here runs.
//
// IN ORDER:
//   0. A number command ("brush size 20", voiceNumbers.ts), by pattern only.
//      Then a brush color, then a canvas edit ("draw a red circle", "make it
//      bigger", voiceCanvas.ts), then "export as WebP" (voiceSize.ts): small
//      grammars, every word known or no match.
//   1. VOICE_PHRASES — the fixed starter set (undo, zoom in, gallery, …), with
//      a few spoken alternatives each. Some of these have no palette entry
//      (zoom) or mean "show" where the palette means "toggle" (the panels).
//   2. The command palette's own registry — label, the part of a label after
//      "›" (so "brush" finds "Draw › Brush"), and every keyword. That is the
//      whole tool list for free, written once, in commands.ts. Before it,
//      VOICE_PALETTE_PHRASES: exact phrases for the few palette entries whose
//      own label also names other entries (a group's name is a keyword of
//      every tool in it), found by the reachability audit (docs/19 2d).
//
// NEVER GUESSES. A palette word that names two different commands ("theme")
// is not a match; nothing at all is not a match. The caller says "didn't match
// a command" and does nothing — a wrong edit is worse than a repeat.
//
// DAY 1 (docs/19, 12-07-2026), still exact:
//   • a negation ("don't undo", "not zoom in") is never a command: the words
//     are refused, not trimmed (NEGATIONS),
//   • a few everyday wrappers come off only when what is left is a whole
//     command: a lead ("show me", "change to"), a trailing "for me" or
//     "tool" (TRAILERS). Nothing else is deleted, and no edit distance,
//   • the recognizer's guesses must agree: two alternatives that name two
//     different commands (or two numbers) are offered, never picked
//     (`resolveVoicePhrase`).
import { t } from "@/lib/i18n";
import { normalizeTranscript } from "./normalizeTranscript";
import { matchVoiceNumber, type VoiceNumberMatch } from "./voiceNumbers";
import { matchVoiceColor, type VoiceColorMatch } from "./voiceColors";
import { matchVoiceExport, sizeChoices, type VoiceExportMatch } from "./voiceSize";
import { AND, CANVAS_VOCABULARY, canvasSteps, matchVoiceCanvas, matchVoiceWrite, thenLabel, type VoiceCanvasMatch } from "./voiceCanvas";

export { normalizeTranscript };

/** The fixed actions. Each is run by VoiceHost; the palette ones it reaches
 *  through the palette registry so there is still one road per action. */
export type VoiceAction =
  | "undo"
  | "redo"
  | "zoom-in"
  | "zoom-out"
  | "panel-tools"
  | "panel-gallery"
  | "panel-review"
  | "new"
  | "export"
  | "settings"
  | "theme-dark"
  | "theme-light"
  | "grid-show"
  | "grid-hide"
  | "rulers-show"
  | "rulers-hide"
  /** Day 2: the Transform panel's flips (Alt+F, Alt+V). */
  | "flip-h"
  | "flip-v"
  /** Day 2: one Ctrl+] / Ctrl+[ step of the named tool's size. */
  | "brush-bigger"
  | "brush-smaller"
  | "eraser-bigger"
  | "eraser-smaller"
  /** Re-run the last voice command, unless it was destructive (2a). */
  | "again"
  /** Open the sheet of what you can say (2e). */
  | "help";

/** What the bubble says after running it. */
export const VOICE_ACTION_LABEL: Record<VoiceAction, string> = {
  undo: "Undo",
  redo: "Redo",
  "zoom-in": "Zoom in",
  "zoom-out": "Zoom out",
  "panel-tools": "Tools",
  "panel-gallery": "Gallery",
  "panel-review": "Review",
  new: "New",
  export: "Export",
  settings: "Settings",
  "theme-dark": "Dark mode",
  "theme-light": "Light mode",
  "grid-show": "Show grid",
  "grid-hide": "Hide grid",
  "rulers-show": "Show rulers",
  "rulers-hide": "Hide rulers",
  "flip-h": "Flip horizontal",
  "flip-v": "Flip vertical",
  "brush-bigger": "Brush bigger",
  "brush-smaller": "Brush smaller",
  "eraser-bigger": "Eraser bigger",
  "eraser-smaller": "Eraser smaller",
  again: "Again",
  help: "What you can say",
};

/** Verbs people put in front of a panel or tool name. "open gallery", "go to
 *  tools", "use brush" all mean the bare name. */
const LEAD_VERBS = [
  "open", "show", "go to", "switch to", "use", "select", "pick",
  // Day 1: everyday wrappers. After the plain ones, so the help sheet's
  // first examples stay "open tools", not "take me to tools".
  "open up", "show me", "bring up", "take me to", "change to", "give me",
];
/** Longest first, so "open up gallery" loses "open up", not just "open". */
const LEADS_LONGEST_FIRST = [...LEAD_VERBS].sort((a, b) => b.length - a.length);

/** Words after a command that change nothing: "zoom in for me", "the crop
 *  tool". Taken off only when what is left is a whole command. */
const TRAILERS = ["for me", "tool", "panel"];

/** A phrase with one of these is never a command: "don't undo" must not
 *  undo. Refused whole, never trimmed. "do not" reaches here as "do not". */
const NEGATIONS = new Set(["don't", "dont", "do not", "not", "never", "never mind", "nevermind"]);

/** True when the words say NOT to do something. */
function isNegated(text: string): boolean {
  const words = normalizeTranscript(text).split(" ");
  return words.some((w, i) => NEGATIONS.has(w) || NEGATIONS.has(`${w} ${words[i + 1] ?? ""}`));
}

/** Negated, unless the "don't" is inside words to write down: "write don't
 *  panic" is a caption. "don't write …" still starts with the refusal. */
const refused = (text: string) => isNegated(text) && !matchVoiceWrite(text);

const withLeads = (names: string[]) =>
  names.flatMap((n) => [n, ...LEAD_VERBS.map((v) => `${v} ${n}`)]);

export const VOICE_PHRASES: Record<VoiceAction, string[]> = {
  // Known mis-hearings last on each line (docs/19 1d): what a general
  // recognizer writes for these words.
  undo: ["undo", "undo that", "go back", "undo last", "undo last thing", "undo what i did", "undue", "undo it", "undo last change", "undo last bit", "take that back"],
  redo: ["redo", "redo that", "do again", "read oh", "redo it", "re do"],
  "zoom-in": ["zoom in", "zoom closer", "closer", "bigger", "enlarge", "zoom inn", "room in", "zoom in more", "zoom in little", "zoom in bit", "zoom in little bit"],
  "zoom-out": ["zoom out", "zoom away", "further", "smaller", "room out", "zoom out more", "zoom out little", "zoom out bit", "zoom out little bit"],
  "panel-tools": withLeads(["tools", "tool", "tools panel"]),
  "panel-gallery": withLeads(["gallery", "photos", "pictures", "images"]),
  "panel-review": withLeads(["review", "history", "edit history"]),
  new: ["new", "new photo", "import", "import photos", "upload", "add photos", "add photo", "open photo"],
  // Each opens the Export dialog; nothing downloads until its own button.
  export: ["export", "download", "save", "export photo", "save photo", "download photo", "export image", "export picture", "save picture", "save image", "download picture", "download image"],
  settings: withLeads(["settings", "preferences"]),
  "theme-dark": ["dark mode", "dark theme", "go dark", "theme dark", "change to dark mode", "switch to dark mode", "turn on dark mode", "turn dark mode on"],
  "theme-light": ["light mode", "light theme", "go light", "theme light", "change to light mode", "switch to light mode", "turn on light mode", "turn light mode on"],
  "grid-show": ["show grid", "grid on", "turn on grid", "turn grid on"],
  "grid-hide": ["hide grid", "grid off", "turn off grid", "turn grid off"],
  "rulers-show": ["show rulers", "rulers on", "turn on rulers", "turn rulers on", "show ruler"],
  "rulers-hide": ["hide rulers", "rulers off", "turn off rulers", "turn rulers off", "hide ruler"],
  // Day 2. "flip" alone names no direction and matches nothing; "mirror"
  // stays the palette's keyword for Edit › Transform (it opens the panel).
  "flip-h": ["flip horizontally", "flip horizontal", "flip it horizontally", "flip picture horizontally", "flip photo horizontally", "flip image horizontally"],
  "flip-v": ["flip vertically", "flip vertical", "flip it vertically", "flip picture vertically", "flip photo vertically", "flip image vertically", "flip upside down", "flip it upside down", "flip picture upside down", "flip photo upside down", "flip image upside down"],
  // Day 2: "the" is filler, so "make the brush bigger" arrives as "make
  // brush bigger". A tool is named, so the Brush's never moves the Eraser's.
  "brush-bigger": ["brush bigger", "make brush bigger", "bigger brush", "make brush larger", "larger brush", "increase brush size", "brush size up"],
  "brush-smaller": ["brush smaller", "make brush smaller", "smaller brush", "decrease brush size", "brush size down"],
  "eraser-bigger": ["eraser bigger", "make eraser bigger", "bigger eraser", "make eraser larger", "larger eraser", "increase eraser size", "eraser size up"],
  "eraser-smaller": ["eraser smaller", "make eraser smaller", "smaller eraser", "decrease eraser size", "eraser size down"],
  again: ["again", "one more", "one more time", "do that again", "repeat", "repeat that", "same again", "once more"],
  help: ["what can i say", "help", "voice help", "what can you do", "voice commands", "list commands", "what you can say"],
};

/** The sheet's sections (Day 2): what each groups, in this order. Every
 *  action but "again" and "help" is in exactly one (voiceDay2.test.ts), so a
 *  new action can't be missing from the help sheet (VoiceHelpSheet.tsx). */
export const VOICE_HELP_GROUPS: { id: "navigate" | "canvas" | "brush" | "eraser"; readonly title: string; actions: VoiceAction[] }[] = [
  { id: "navigate", get title() { return t("voice.help.navigate"); }, actions: ["panel-tools", "panel-gallery", "panel-review", "settings", "new", "export"] },
  {
    id: "canvas",
    get title() { return t("voice.help.canvas"); },
    actions: ["undo", "redo", "zoom-in", "zoom-out", "flip-h", "flip-v", "grid-show", "grid-hide", "rulers-show", "rulers-hide", "theme-dark", "theme-light"],
  },
  { id: "brush", get title() { return t("voice.help.brush"); }, actions: ["brush-bigger", "brush-smaller"] },
  { id: "eraser", get title() { return t("voice.help.eraser"); }, actions: ["eraser-bigger", "eraser-smaller"] },
];

/** Exact phrases for palette entries their own label can't reach: a tool
 *  group's name ("Enhance") is also a keyword of every tool in the group, so
 *  the bare name names several commands. Each phrase names the GROUP, the
 *  same as clicking its rail tile. Added from the audit in
 *  voicePaletteAudit.test.ts; a phrase here, never a looser matcher. */
const VOICE_PALETTE_PHRASES: Record<string, string[]> = {
  "group.enhance": withLeads(["enhance", "enhance tools"]),
  // Not "select tools": that is a lead verb + "tools", the Tools panel.
  "group.select": ["select", "use select", "open select", "go to select", "switch to select", ...withLeads(["selection tools"])],
  "group.create": withLeads(["create", "create tools"]),
  "group.edit": withLeads(["edit", "edit tools"]),
  "group.batch": withLeads(["batch", "batch tools"]),
  // Day 1: a bare tool name two groups share. Said alone it means the
  // one-photo tool, as its rail tile does; the batch one says "batch" (its
  // own label, "Batch › Crop", still reaches it).
  "sub.edit.crop": ["crop", "crop tool"],
  // British English for the eraser.
  "sub.create.eraser": ["rubber"],
  "sub.create.text": ["text", "text tool"],
  // Day 5: beside "export as WebP", which opens Export with it picked.
  "action.export-psd": ["export as psd", "save as psd", "export as photoshop"],
  "sub.enhance.compress": ["resize and compress", "resize compress"],
};

/** The slice of a palette entry the matcher reads. */
export interface VoicePaletteEntry {
  id: string;
  label: string;
  keywords: string[];
  disabled?: boolean;
}

export type VoiceMatch =
  | { kind: "action"; action: VoiceAction; label: string }
  | { kind: "palette"; id: string; label: string; disabled: boolean }
  | VoiceNumberMatch
  | VoiceColorMatch
  | VoiceCanvasMatch
  | VoiceExportMatch;

/** One more language beside the English (ADR-126, voiceSpoken.ts). Every
 *  function below takes one; without it, voice is English only. */
export interface SpokenLanguage {
  /** The command a phrase in it names, made by the English matcher. */
  match: (raw: string, english: (phrase: string) => VoiceMatch | null) => VoiceMatch | null;
  /** The same command, labelled in it. */
  relabel: (m: VoiceMatch) => VoiceMatch;
  /** The phrase without its words to write ("escribe …"): a "no" in those is
   *  text, not a refusal. */
  commandsIn: (raw: string) => string;
  /** "No borres eso", "n'efface pas ça". */
  refuses: (raw: string) => boolean;
  isYes: (raw: string) => boolean;
  /** "Redimensiona a 1920", and the English: `sizeChoices`, labelled in it. */
  sizeChoices: (raw: string) => string[];
  suggest: (alternatives: readonly string[], english: (phrase: string) => VoiceMatch | null, limit: number) => string[];
  vocabulary: (max: number) => string[];
  /** For the help sheet: ways to say an English label, and its examples. */
  ways: (english: string) => string[];
  examples: (id: string) => string[];
}

const PHRASE_INDEX: Map<string, VoiceAction> = (() => {
  const m = new Map<string, VoiceAction>();
  for (const [action, phrases] of Object.entries(VOICE_PHRASES) as [VoiceAction, string[]][]) {
    for (const p of phrases) {
      const key = normalizeTranscript(p);
      if (m.has(key) && m.get(key) !== action) {
        throw new Error(`voice phrase "${p}" claimed by two actions`);
      }
      m.set(key, action);
    }
  }
  return m;
})();

const PALETTE_PHRASE_INDEX: Map<string, string> = (() => {
  const m = new Map<string, string>();
  for (const [id, phrases] of Object.entries(VOICE_PALETTE_PHRASES)) {
    for (const p of phrases) {
      const key = normalizeTranscript(p);
      if (PHRASE_INDEX.has(key) || (m.has(key) && m.get(key) !== id)) {
        throw new Error(`voice phrase "${p}" claimed by two actions`);
      }
      m.set(key, id);
    }
  }
  return m;
})();

/** Strip one leading verb ("use brush" → "brush"), or return null. */
function stripLead(s: string): string | null {
  for (const v of LEADS_LONGEST_FIRST) if (s.startsWith(`${v} `)) return s.slice(v.length + 1);
  return null;
}

/** Strip one trailing filler ("zoom in for me" → "zoom in"), or return null. */
function stripTrailer(s: string): string | null {
  for (const t of TRAILERS) if (s.endsWith(` ${t}`) && s.length > t.length + 1) return s.slice(0, -t.length - 1);
  return null;
}

/** What to look up, most literal first: the words, without a trailer,
 *  without a lead, without both. Each is looked up WHOLE. */
function variants(s: string): string[] {
  const out = [s];
  const add = (v: string | null) => v && !out.includes(v) && out.push(v);
  add(stripTrailer(s));
  const bare = stripLead(s);
  add(bare);
  if (bare) add(stripTrailer(bare));
  return out;
}

const normalizeNames = (names: readonly string[]): string[] =>
  names.map((n) => normalizeTranscript(n.replace(/…/g, ""))).filter(Boolean);

/** What a palette entry is CALLED: its label, and the part after the last "›". */
function paletteLabels(c: VoicePaletteEntry): string[] {
  return normalizeNames([c.label, c.label.split("›").pop() ?? ""]);
}

/** Every name a palette entry answers to: what it is called, plus each keyword. */
function paletteNames(c: VoicePaletteEntry): string[] {
  return [...paletteLabels(c), ...normalizeNames(c.keywords)];
}

/** "Crop to a square and export as WebP": edits to the picture, then Export,
 *  which only opens the window. Export comes last or not at all. */
function matchEditThenExport(text: string): VoiceExportMatch | null {
  for (const at of text.matchAll(AND)) {
    const last = matchVoiceExport(text.slice(at.index + at[0].length), true);
    const first = last && matchVoiceCanvas(text.slice(0, at.index));
    if (last && first) return { ...last, first, stepLabel: last.label, label: thenLabel(first.label, last.label) };
  }
  return null;
}

/** The canvas edits a match runs, in order. */
export function editsIn(m: VoiceMatch): VoiceCanvasMatch[] {
  if (m.kind === "canvas") return canvasSteps(m);
  return m.kind === "export" && m.first ? canvasSteps(m.first) : [];
}

function matchOne(text: string, palette: readonly VoicePaletteEntry[]): VoiceMatch | null {
  const s = normalizeTranscript(text);
  if (!s || refused(text)) return null;

  const number = matchVoiceNumber(text);
  if (number) return number;
  const color = matchVoiceColor(text);
  if (color) return color;
  const canvas = matchVoiceCanvas(text);
  if (canvas) return canvas;
  const exported = matchVoiceExport(text) ?? matchEditThenExport(text);
  if (exported) return exported;

  for (const cand of variants(s)) {
    const action = PHRASE_INDEX.get(cand);
    if (action) return { kind: "action", action, label: VOICE_ACTION_LABEL[action] };

    const phraseId = PALETTE_PHRASE_INDEX.get(cand);
    const named = phraseId ? palette.find((c) => c.id === phraseId) : undefined;
    if (named) return { kind: "palette", id: named.id, label: named.label, disabled: !!named.disabled };


    // A command's own name beats another command's keyword: "brush" is the
    // Brush, even though Blur Brush lists "brush" as a search word. Two
    // commands CALLED the same thing are still ambiguous.
    const called = palette.filter((c) => paletteLabels(c).includes(cand));
    const hits = called.length > 0 ? called : palette.filter((c) => paletteNames(c).includes(cand));
    // Ambiguous or nothing: no match. Never pick one of two.
    if (hits.length === 1) {
      const c = hits[0]!;
      return { kind: "palette", id: c.id, label: c.label, disabled: !!c.disabled };
    }
  }
  return null;
}

/** One guess, in the spoken language first, then in English. */
function matchAny(text: string, palette: readonly VoicePaletteEntry[], spoken?: SpokenLanguage | null): VoiceMatch | null {
  if (!spoken) return matchOne(text, palette);
  if (refusedAny(text, spoken)) return null;
  const m = spoken.match(text, (phrase) => matchOne(phrase, palette)) ?? matchOne(text, palette);
  return m && spoken.relabel(m);
}

const refusedAny = (text: string, spoken?: SpokenLanguage | null) => {
  if (!spoken) return refused(text);
  const commands = spoken.commandsIn(text);
  return isNegated(commands) || spoken.refuses(commands);
};

/** One key per distinct command (and value), to tell agreeing guesses from
 *  disagreeing ones. */
const matchKey = (m: VoiceMatch) =>
  m.kind === "action"
    ? `a:${m.action}`
    : m.kind === "palette"
      ? `p:${m.id}`
      : m.kind === "color"
        ? `c:${m.tool}:${m.hex}`
        : m.kind === "canvas"
          ? // Guesses that differ only in the words to write are one command:
            // the best guess is written, and it can be fixed or undone.
            m.command.do === "write" && !m.then
            ? "w"
            : `v:${m.label}`
          : m.kind === "export"
            ? `e:${m.label}`
          : `n:${m.command}:${m.tool ?? ""}:${m.value}`;

/** Every distinct command the alternatives name, best-ranked first. */
function distinctMatches(list: readonly string[], palette: readonly VoicePaletteEntry[], spoken?: SpokenLanguage | null): VoiceMatch[] {
  const out = new Map<string, VoiceMatch>();
  for (const alt of list) {
    const m = matchAny(alt, palette, spoken);
    if (m && !out.has(matchKey(m))) out.set(matchKey(m), m);
  }
  return [...out.values()];
}

/**
 * The one command the recognizer's ranked guesses name, or null. Passing
 * several alternatives is what lets "zoom in" still work when the top guess
 * was "zoomin" or "room in". Guesses that name two DIFFERENT commands are not
 * a match (Day 1): `resolveVoicePhrase` offers them instead.
 */
export function matchVoiceCommand(
  alternatives: string | readonly string[],
  palette: readonly VoicePaletteEntry[] = [],
  spoken?: SpokenLanguage | null,
): VoiceMatch | null {
  const list = typeof alternatives === "string" ? [alternatives] : alternatives;
  const all = distinctMatches(list, palette, spoken);
  return all.length === 1 ? all[0]! : null;
}

/** What a finished phrase comes to, for the bubble. */
export type VoiceResolution =
  | { kind: "match"; match: VoiceMatch }
  /** The guesses disagree: offer each, run none. Each option is a label the
   *  matcher reads back as exactly that command. */
  | { kind: "choose"; options: string[]; note?: string }
  /** "don't …", "not …": nothing runs and nothing is offered. */
  | { kind: "negated" }
  | { kind: "none"; suggestions: string[] };

export function resolveVoicePhrase(
  alternatives: readonly string[],
  palette: readonly VoicePaletteEntry[] = [],
  spoken?: SpokenLanguage | null,
): VoiceResolution {
  if (alternatives.some((a) => refusedAny(a, spoken))) return { kind: "negated" };
  const all = distinctMatches(alternatives, palette, spoken);
  if (all.length === 1) return { kind: "match", match: all[0]! };
  if (all.length > 1) return { kind: "choose", options: all.slice(0, 3).map((m) => m.label) };
  // "resize to 1920" is clear but for which side.
  const sizes = alternatives.map(spoken ? spoken.sizeChoices : sizeChoices).find((c) => c.length);
  if (sizes) return { kind: "choose", options: sizes, note: t("voice.miss.side") };
  return { kind: "none", suggestions: spoken ? spoken.suggest(alternatives, (phrase) => matchOne(phrase, palette), 3) : suggestVoiceCommands(alternatives, palette) };
}

// ── Help on a miss, and the words to boost (docs/19 1c, 1e) ─────────────────

/** Two words are "the same" for a suggestion when equal, or when one is a
 *  prefix of the other and both are at least 4 letters ("brushes" ~ "brush"). */
function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  return a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a));
}

/** Verbs too general to suggest from (Day 2): "make it pop" shares "make"
 *  with "make brush bigger" and nothing else. */
const VAGUE_VERBS = new Set(["make", "set", "change", "put"]);

/**
 * Up to `limit` commands that share a word with what was heard, best first.
 * ONLY for the "Didn't match" bubble: a suggestion is shown, never run — the
 * matcher's never-guess rule is untouched.
 */
export function suggestVoiceCommands(
  alternatives: string | readonly string[],
  palette: readonly VoicePaletteEntry[] = [],
  limit = 3,
): string[] {
  const list = typeof alternatives === "string" ? [alternatives] : alternatives;
  const heard = new Set(
    list.flatMap((a) => normalizeTranscript(a).split(" ")).filter((w) => w.length >= 3 && !VAGUE_VERBS.has(w)),
  );
  if (!heard.size) return [];
  const score = (names: string[]) => {
    const words = new Set(names.flatMap((n) => normalizeTranscript(n.replace(/…/g, "")).split(" ")));
    let n = 0;
    for (const h of heard) if ([...words].some((w) => sameWord(h, w))) n++;
    return n;
  };
  const candidates: { label: string; score: number }[] = [];
  for (const [action, phrases] of Object.entries(VOICE_PHRASES) as [VoiceAction, string[]][]) {
    candidates.push({ label: VOICE_ACTION_LABEL[action], score: score([VOICE_ACTION_LABEL[action], ...phrases]) });
  }
  for (const c of palette) {
    if (c.disabled) continue;
    candidates.push({ label: c.label, score: score([c.label, c.label.split("›").pop() ?? "", ...c.keywords]) });
  }
  const seen = new Set<string>();
  return candidates
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .filter((c) => !seen.has(c.label) && seen.add(c.label))
    .slice(0, limit)
    .map((c) => c.label);
}

/**
 * The app's own words, for the recognizer to expect (SpeechRecognitionPhrase,
 * docs/19 1c): every starter phrase, and each palette entry's name after "›".
 * Known mis-hearings are left out — boosting them would make them likelier.
 */
export function voiceVocabulary(palette: readonly VoicePaletteEntry[] = [], max = 200): string[] {
  const MISHEARD = new Set(["undue", "undo it", "read oh", "redo it", "re do", "zoom inn", "room in", "room out"]);
  // In order of what is lost if it is cut at `max`: one phrase per command,
  // drawing and editing, every tool's name, and only then the synonyms.
  const out = new Set<string>(Object.values(VOICE_PHRASES).map((phrases) => phrases[0]!));
  for (const p of CANVAS_VOCABULARY) out.add(p);
  for (const c of palette) {
    const name = normalizeTranscript((c.label.split("›").pop() ?? c.label).replace(/…/g, ""));
    if (name) out.add(name);
  }
  for (const phrases of Object.values(VOICE_PHRASES)) {
    // "take me to gallery" adds nothing to "gallery".
    for (const p of phrases) if (!MISHEARD.has(p) && !phrases.includes(stripLead(p) ?? "")) out.add(p);
  }
  return [...out].slice(0, max);
}
