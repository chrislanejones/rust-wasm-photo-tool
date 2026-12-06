// ===== FILE: app/src/features/voice/matchVoiceCommand.ts =====
// Spoken words → one app command. NO AI: lowercase, strip punctuation and
// filler, then look the phrase up. The browser's speech recognizer has already
// turned audio into text by the time anything here runs.
//
// TWO TABLES, in order:
//   1. VOICE_PHRASES — the fixed starter set (undo, zoom in, gallery, …), with
//      a few spoken alternatives each. Some of these have no palette entry
//      (zoom) or mean "show" where the palette means "toggle" (the panels).
//   2. The command palette's own registry — label, the part of a label after
//      "›" (so "brush" finds "Draw › Brush"), and every keyword. That is the
//      whole tool list for free, written once, in commands.ts.
//
//   (Between the two: the typed commands, VOICE_FEATURES — "brush size 40",
//   "undo twice". A definition's phrases with one number in them; see below.)
//
// NEVER GUESSES. A palette word that names two different commands ("theme")
// is not a match; nothing at all is not a match. The caller says "didn't match
// a command" and does nothing — a wrong edit is worse than a repeat.

import type { FeatureDefinition } from "@/features/registry/defineFeature";
import { VOICE_FEATURES } from "./voiceCommands.feature";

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
  | "rulers-hide";

/** What the bubble says after running it. */
const VOICE_ACTION_LABEL: Record<VoiceAction, string> = {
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
};

/** Verbs people put in front of a panel or tool name. "open gallery", "go to
 *  tools", "use brush" all mean the bare name. */
const LEAD_VERBS = ["open", "show", "go to", "switch to", "use", "select", "pick"];

const withLeads = (names: string[]) =>
  names.flatMap((n) => [n, ...LEAD_VERBS.map((v) => `${v} ${n}`)]);

export const VOICE_PHRASES: Record<VoiceAction, string[]> = {
  // Known mis-hearings last on each line (docs/19 1d): what a general
  // recognizer writes for these words.
  undo: ["undo", "undo that", "go back", "undo last", "undue", "undo it"],
  redo: ["redo", "redo that", "do again", "read oh", "redo it", "re do"],
  "zoom-in": ["zoom in", "zoom closer", "closer", "bigger", "enlarge", "zoom inn", "room in"],
  "zoom-out": ["zoom out", "zoom away", "further", "smaller", "room out"],
  "panel-tools": withLeads(["tools", "tool", "tools panel"]),
  "panel-gallery": withLeads(["gallery", "photos", "pictures", "images"]),
  "panel-review": withLeads(["review", "history", "edit history"]),
  new: ["new", "new photo", "import", "import photos", "upload", "add photos", "add photo", "open photo"],
  export: ["export", "download", "save", "export photo", "save photo", "download photo"],
  settings: withLeads(["settings", "preferences"]),
  "theme-dark": ["dark mode", "dark theme", "go dark", "theme dark"],
  "theme-light": ["light mode", "light theme", "go light", "theme light"],
  "grid-show": ["show grid", "grid on", "turn on grid", "turn grid on"],
  "grid-hide": ["hide grid", "grid off", "turn off grid", "turn grid off"],
  "rulers-show": ["show rulers", "rulers on", "turn on rulers", "turn rulers on", "show ruler"],
  "rulers-hide": ["hide rulers", "rulers off", "turn off rulers", "turn rulers off", "hide ruler"],
};

/** Words that carry no command. Removed wherever they appear. */
const FILLER = new Set([
  "please", "hey", "ok", "okay", "um", "uh", "erm", "now", "the", "a", "an",
  "my", "this", "just", "thanks", "thank", "you",
]);
/** Polite openers, removed only from the front. */
const OPENERS = ["can you", "could you", "would you", "will you", "i want to", "i'd like to", "let's", "lets"];

// ── Spoken numbers ───────────────────────────────────────────────────────────
// A recognizer writes "brush size 40" or "brush size forty", "50%" or "fifty
// percent", "twice" or "two times". All of them become digits and one unit
// word, so a typed command has one spelling to match. "to", "too" and "for"
// are NOT numbers here: "zoom to fit" and "go to tools" must stay words.
const UNITS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19,
};
const TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const SPOKEN: Record<string, string> = {
  once: "1 times", twice: "2 times", thrice: "3 times", px: "pixels", pixel: "pixels", time: "times",
  percentage: "percent",
};

/** "two hundred and fifty" → "250"; anything that is not a number word is
 *  left exactly as it was. */
function spokenNumbersToDigits(words: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < words.length; ) {
    let total = 0;
    let used = 0;
    let j = i;
    // hundreds: "[unit] hundred"
    if (words[j]! in UNITS && UNITS[words[j]!]! > 0 && UNITS[words[j]!]! < 10 && words[j + 1] === "hundred") {
      total = UNITS[words[j]!]! * 100;
      j += 2;
      used = j - i;
      if (words[j] === "and" && (words[j + 1]! in UNITS || words[j + 1]! in TENS)) j++;
    } else if (words[j] === "hundred") {
      total = 100;
      j += 1;
      used = j - i;
      if (words[j] === "and" && (words[j + 1]! in UNITS || words[j + 1]! in TENS)) j++;
    }
    if (words[j]! in TENS) {
      total += TENS[words[j]!]!;
      j++;
      if (words[j]! in UNITS && UNITS[words[j]!]! > 0 && UNITS[words[j]!]! < 10) {
        total += UNITS[words[j]!]!;
        j++;
      }
      used = j - i;
    } else if (words[j]! in UNITS) {
      total += UNITS[words[j]!]!;
      j++;
      used = j - i;
    } else if (used) {
      // "two hundred and" with nothing after the "and": the number ended.
      j = i + used;
    }
    if (used) {
      out.push(String(total));
      i = j;
    } else {
      out.push(words[i]!);
      i++;
    }
  }
  return out;
}

/** Lowercase, no punctuation, no filler, numbers as digits, single spaces. */
export function normalizeTranscript(raw: string): string {
  let s = raw
    .toLowerCase()
    // Curly apostrophes from some recognizers, then everything that isn't a
    // letter, digit, apostrophe or space. "%" is a word; "40px" is two.
    .replace(/[‘’]/g, "'")
    .replace(/%/g, " percent ")
    .replace(/(\d)(px|x)\b/g, "$1 $2")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  for (let changed = true; changed; ) {
    changed = false;
    for (const o of OPENERS) {
      if (s === o || s.startsWith(`${o} `)) {
        s = s.slice(o.length).trim();
        changed = true;
      }
    }
  }
  const words = s
    .split(" ")
    .filter((w) => w && !FILLER.has(w))
    .flatMap((w) => (SPOKEN[w] ?? w).split(" "));
  return spokenNumbersToDigits(words).join(" ");
}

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
  /** A typed command (VOICE_FEATURES): a feature id and, where the command
   *  takes one, its number, already inside the command's bounds. */
  | { kind: "command"; id: string; label: string; value?: number }
  /** A typed command was named but its number is outside the bounds. NOTHING
   *  RUNS: the value is refused, never clamped. */
  | { kind: "invalid"; id: string; label: string; message: string };

/** A phrase a user saved for a command (voiceAliases.ts): already validated,
 *  the phrase already normalized. */
export interface VoiceCustomAlias {
  phrase: string;
  commandId: string;
  value?: number;
}

// ── Typed commands (docs/19 Phase II §5) ─────────────────────────────────────

const UNIT_WORD = { px: "pixels", percent: "percent", count: "times" } as const;
const UNIT_SHOWN = { px: " px", percent: "%", count: "" } as const;

interface TypedPattern {
  feature: FeatureDefinition;
  /** The alias, normalized, with "{n}" kept as the literal token "n#". */
  key: string;
  re: RegExp;
}

const escapeRe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Every alias of every sayable definition, compiled once. Throws on a phrase
 *  two commands claim, the same check VOICE_PHRASES has always had. */
const TYPED: TypedPattern[] = (() => {
  const out: TypedPattern[] = [];
  const claimed = new Map<string, string>();
  for (const feature of VOICE_FEATURES) {
    const v = feature.voice;
    if (!v) continue;
    for (const alias of v.aliases) {
      const key = normalizeTranscript(alias.replace("{n}", " nslot ")).replace(/\bnslot\b/, "{n}");
      const owner = claimed.get(key);
      if (owner && owner !== feature.id) throw new Error(`voice phrase "${alias}" claimed by two commands`);
      claimed.set(key, feature.id);
      const body = key
        .split("{n}")
        .map(escapeRe)
        // The unit's own word is optional: "brush size 40" and "… 40 pixels".
        .join(v.param ? `(\\d+)(?: ${UNIT_WORD[v.param.unit]})?` : "");
      out.push({ feature, key, re: new RegExp(`^${body}$`) });
    }
  }
  return out;
})();

/** The typed commands' phrases without their number slot, for the checks
 *  that keep a custom phrase off a built-in one. */
export const TYPED_PHRASE_KEYS: readonly string[] = TYPED.map((t) => t.key);

function matchTyped(s: string): VoiceMatch | null {
  type Typed = Extract<VoiceMatch, { kind: "command" }> | Extract<VoiceMatch, { kind: "invalid" }>;
  let hit: Typed | null = null;
  for (const { feature, re } of TYPED) {
    const m = re.exec(s);
    if (!m) continue;
    const p = feature.voice!.param;
    let next: Typed;
    if (!p) {
      next = { kind: "command", id: feature.id, label: feature.label };
    } else {
      const value = Number(m[1]);
      next =
        Number.isInteger(value) && value >= p.min && value <= p.max
          ? { kind: "command", id: feature.id, label: feature.label, value }
          : {
              kind: "invalid",
              id: feature.id,
              label: feature.label,
              message: `${feature.label} goes from ${p.min}${UNIT_SHOWN[p.unit]} to ${p.max}${UNIT_SHOWN[p.unit]}`,
            };
    }
    // Two different commands for one phrase: not a match. Never pick one.
    if (hit && hit.id !== feature.id) return null;
    hit = next;
  }
  return hit;
}

/** How a typed command's value is shown: "40 px", "50%", "×2". */
export function formatVoiceValue(id: string, value: number): string {
  const unit = VOICE_FEATURES.find((f) => f.id === id)?.voice?.param?.unit;
  return unit === "count" ? `×${value}` : unit ? `${value}${UNIT_SHOWN[unit]}` : String(value);
}

/** A sayable definition by id. */
export function voiceFeature(id: string): FeatureDefinition | undefined {
  return VOICE_FEATURES.find((f) => f.id === id && f.voice);
}

/** Is `value` a number this command accepts (or absent, for one that takes
 *  none)? The one bounds check, used at match time and again at run time. */
export function isVoiceValueValid(id: string, value: number | undefined): boolean {
  const v = voiceFeature(id)?.voice;
  if (!v) return false;
  if (!v.param) return value === undefined;
  return value !== undefined && Number.isInteger(value) && value >= v.param.min && value <= v.param.max;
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

/** Strip one leading verb ("use brush" → "brush"), or return null. */
function stripLead(s: string): string | null {
  for (const v of LEAD_VERBS) if (s.startsWith(`${v} `)) return s.slice(v.length + 1);
  return null;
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

function matchOne(
  text: string,
  palette: readonly VoicePaletteEntry[],
  custom: readonly VoiceCustomAlias[],
): VoiceMatch | null {
  const s = normalizeTranscript(text);
  if (!s) return null;

  const action = PHRASE_INDEX.get(s);
  if (action) return { kind: "action", action, label: VOICE_ACTION_LABEL[action] };

  const typed = matchTyped(s);
  if (typed) return typed;

  const candidates = [s];
  const bare = stripLead(s);
  if (bare) candidates.push(bare);
  for (const cand of candidates) {
    // A command's own name beats another command's keyword: "brush" is the
    // Brush, even though Blur Brush lists "brush" as a search word. Two
    // commands CALLED the same thing are still ambiguous.
    const named = palette.filter((c) => paletteLabels(c).includes(cand));
    const hits = named.length > 0 ? named : palette.filter((c) => paletteNames(c).includes(cand));
    // Ambiguous or nothing: no match. Never pick one of two.
    if (hits.length === 1) {
      const c = hits[0]!;
      return { kind: "palette", id: c.id, label: c.label, disabled: !!c.disabled };
    }
  }

  // A phrase the user saved. Every built-in and every palette name above
  // wins, so a custom phrase can never take over "undo" or a tool; the value is checked again here because the
  // command's bounds may have changed since it was saved.
  const mine = custom.filter((a) => a.phrase === s);
  if (mine.length === 1) {
    const a = mine[0]!;
    const f = voiceFeature(a.commandId);
    if (f && isVoiceValueValid(a.commandId, a.value)) {
      return { kind: "command", id: f.id, label: f.label, value: a.value };
    }
  }
  return null;
}

/**
 * The first alternative (the recognizer's ranked guesses at what was said)
 * that names exactly one command. Passing several alternatives is what lets
 * "zoom in" still work when the top guess was "zoomin" or "room in".
 */
export function matchVoiceCommand(
  alternatives: string | readonly string[],
  palette: readonly VoicePaletteEntry[] = [],
  custom: readonly VoiceCustomAlias[] = [],
): VoiceMatch | null {
  const list = typeof alternatives === "string" ? [alternatives] : alternatives;
  let invalid: VoiceMatch | null = null;
  for (const alt of list) {
    const m = matchOne(alt, palette, custom);
    // A later guess that is a real command beats an earlier out-of-range one
    // ("brush size 400" heard, "brush size 40" second): still exactly one
    // command, and inside its bounds.
    if (m?.kind === "invalid") invalid ??= m;
    else if (m) return m;
  }
  return invalid;
}

/** Is this phrase already a built-in command (starter table or typed)? A
 *  custom phrase may not be one. */
export function isReservedVoicePhrase(phrase: string): boolean {
  const s = normalizeTranscript(phrase);
  return !!s && (PHRASE_INDEX.has(s) || matchTyped(s) !== null);
}

// ── Help on a miss, and the words to boost (docs/19 1c, 1e) ─────────────────

/** Two words are "the same" for a suggestion when equal, or when one is a
 *  prefix of the other and both are at least 4 letters ("brushes" ~ "brush"). */
function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  return a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a));
}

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
  const heard = new Set(list.flatMap((a) => normalizeTranscript(a).split(" ")).filter((w) => w.length >= 3));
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
  // Typed commands last: at an equal score the tool itself comes first.
  for (const f of VOICE_FEATURES) {
    if (!f.voice) continue;
    candidates.push({ label: voiceExample(f), score: score([f.label, ...f.voice.aliases.map((a) => a.replace("{n}", ""))]) });
  }
  const seen = new Set<string>();
  return candidates
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score)
    .filter((c) => !seen.has(c.label) && seen.add(c.label))
    .slice(0, limit)
    .map((c) => c.label);
}

/** A typed command as you would say it: "Brush size 25", "Undo 2". The number
 *  is the middle of its range, rounded to something sayable. */
export function voiceExample(f: FeatureDefinition): string {
  const v = f.voice;
  const alias = v?.aliases[0] ?? f.label.toLowerCase();
  const p = v?.param;
  const n = p ? (p.unit === "count" ? Math.min(2, p.max) : Math.round((p.min + p.max) / 2 / 5) * 5 || p.min) : 0;
  const said = alias.replace("{n}", p ? `${n}${p.unit === "percent" ? " percent" : ""}` : "").trim();
  return said.charAt(0).toUpperCase() + said.slice(1);
}

/**
 * The app's own words, for the recognizer to expect (SpeechRecognitionPhrase,
 * docs/19 1c): every starter phrase, and each palette entry's name after "›".
 * Known mis-hearings are left out — boosting them would make them likelier.
 */
export function voiceVocabulary(palette: readonly VoicePaletteEntry[] = [], max = 200): string[] {
  const MISHEARD = new Set(["undue", "undo it", "read oh", "redo it", "re do", "zoom inn", "room in", "room out"]);
  const out = new Set<string>();
  for (const phrases of Object.values(VOICE_PHRASES)) for (const p of phrases) if (!MISHEARD.has(p)) out.add(p);
  // Typed commands, without the number: "brush size", "opacity", "undo".
  for (const f of VOICE_FEATURES) for (const a of f.voice?.aliases ?? []) out.add(a.replace("{n}", "").replace(/\s+/g, " ").trim());
  for (const c of palette) {
    const name = normalizeTranscript((c.label.split("›").pop() ?? c.label).replace(/…/g, ""));
    if (name) out.add(name);
  }
  return [...out].slice(0, max);
}
