// ===== FILE: app/src/features/voice/matchVoiceCommand.ts =====
// Spoken words → one app command. NO AI: lowercase, strip punctuation and
// filler, then look the phrase up. The browser's speech recognizer has already
// turned audio into text by the time anything here runs.
//
// IN ORDER:
//   0. A number command ("brush size 20", voiceNumbers.ts), by pattern only.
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
import { normalizeTranscript } from "./normalizeTranscript";
import { matchVoiceNumber, type VoiceNumberMatch } from "./voiceNumbers";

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
  again: "Again",
  help: "What you can say",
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
  again: ["again", "one more", "one more time", "do that again", "repeat", "repeat that", "same again"],
  help: ["what can i say", "help", "voice help", "what can you do", "voice commands", "list commands"],
};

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
  | VoiceNumberMatch;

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

function matchOne(text: string, palette: readonly VoicePaletteEntry[]): VoiceMatch | null {
  const s = normalizeTranscript(text);
  if (!s) return null;

  const number = matchVoiceNumber(text);
  if (number) return number;

  const action = PHRASE_INDEX.get(s);
  if (action) return { kind: "action", action, label: VOICE_ACTION_LABEL[action] };

  const phraseId = PALETTE_PHRASE_INDEX.get(s);
  const named = phraseId ? palette.find((c) => c.id === phraseId) : undefined;
  if (named) return { kind: "palette", id: named.id, label: named.label, disabled: !!named.disabled };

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
): VoiceMatch | null {
  const list = typeof alternatives === "string" ? [alternatives] : alternatives;
  for (const alt of list) {
    const m = matchOne(alt, palette);
    if (m) return m;
  }
  return null;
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
  const out = new Set<string>();
  for (const phrases of Object.values(VOICE_PHRASES)) for (const p of phrases) if (!MISHEARD.has(p)) out.add(p);
  for (const c of palette) {
    const name = normalizeTranscript((c.label.split("›").pop() ?? c.label).replace(/…/g, ""));
    if (name) out.add(name);
  }
  return [...out].slice(0, max);
}
