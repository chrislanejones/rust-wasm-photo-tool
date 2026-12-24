// Spoken numbers for the few commands that take one (docs/19 2c): "zoom to
// 100", "brush size 20", "opacity 50 percent", "rotate left".
//
// MATCHED BY PATTERN, NEVER FUZZILY. A phrase is a number command only when it
// is a known lead ("brush size", "opacity", …) followed by nothing but a
// number. Anything else falls through to the normal matcher untouched.
// Numbers are digits or English number words, 0–1000; "twelve hundred" is not
// a number here and matches nothing.
//
// What each one sets, and its limits, live with the panel that owns it
// (PAINT_LIMITS beside the Paint panel's sliders); VoiceHost runs them through
// that panel's own road.
import { normalizeTranscript } from "./normalizeTranscript";

/** The commands that take a number. "brush-size", "opacity" and "hardness"
 *  set the active brush-like tool's field (Day 2): the Brush's, or the
 *  Eraser's, never one for the other. */
export type VoiceNumberCommand = "zoom" | "brush-size" | "opacity" | "hardness" | "rotate";

/** The tool the words named ("eraser size 30", "brush opacity 50"). Absent:
 *  the words named none ("size 20"), so the active tool's field is set. */
export type VoiceToolTarget = "brush" | "eraser";

export interface VoiceNumberMatch {
  kind: "number";
  command: VoiceNumberCommand;
  /** The number said. Rotate: degrees clockwise (left = -90). */
  value: number;
  /** What the bubble calls it before it runs ("Brush size 20"). */
  label: string;
  /** Day 2: the tool the words named, when they named one. */
  tool?: VoiceToolTarget;
}

const ONES: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19,
};
const TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70,
  eighty: 80, ninety: 90,
};

/** 0–99 from one or two words ("five", "fifty", "fifty five"), or null. */
function underHundred(words: string[]): number | null {
  if (words.length === 1) {
    const w = words[0]!;
    if (w in ONES) return ONES[w]!;
    if (w in TENS) return TENS[w]!;
    return null;
  }
  if (words.length === 2) {
    const [t, o] = words as [string, string];
    if (t in TENS && o in ONES && ONES[o]! >= 1 && ONES[o]! <= 9) return TENS[t]! + ONES[o]!;
  }
  return null;
}

/**
 * English number words → 0–1000, or null. "twenty" 20, "one hundred" 100,
 * "fifty five" 55, "a hundred and five" 105, "one thousand" 1000. Hyphens and
 * a leading "a" are fine. "twelve hundred" (and anything else past 1000) is
 * not a number here.
 */
export function wordsToNumber(text: string): number | null {
  const words = text
    .toLowerCase()
    .replace(/-/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return null;
  if (words[0] === "a" && words.length > 1) words.shift();
  if (words.length === 1 && words[0] === "thousand") return 1000;
  if (words.length === 2 && words[0] === "one" && words[1] === "thousand") return 1000;
  const h = words.indexOf("hundred");
  if (h === -1) return underHundred(words);
  // "hundred" alone is 100 (normalizing has already dropped the "a").
  let hundreds = 1;
  if (h === 1) {
    const m = ONES[words[0]!];
    if (m === undefined || m < 1 || m > 9) return null;
    hundreds = m;
  } else if (h !== 0) return null;
  let rest = words.slice(h + 1);
  if (rest[0] === "and") rest = rest.slice(1);
  if (!rest.length) return words[h + 1] === "and" ? null : hundreds * 100;
  const tail = underHundred(rest);
  return tail === null || tail === 0 ? null : hundreds * 100 + tail;
}

/** Digits ("20", "100") or number words, the whole string, else null. */
export function parseNumber(s: string): number | null {
  if (/^\d+$/.test(s)) return Number(s);
  return wordsToNumber(s);
}

/** What "rotate" can name: "rotate the picture left". */
const ROTATE_OBJECTS = ["photo", "image", "picture", "it"];

/** The leads each command answers to, and the tool each names. A lead with
 *  no tool ("size 20") sets the active brush-like tool's field; one naming a
 *  tool ("eraser size 30") sets only that tool's, and VoiceHost refuses it,
 *  with a hint, while another tool is on (Day 2). "to" after a lead is
 *  TO_WORDS' job, so "brush size to 20" needs no lead of its own. */
const LEADS: [VoiceNumberCommand, string[], VoiceToolTarget?][] = [
  ["zoom", ["zoom", "zoom to", "zoom at", "set zoom to", "zoom level"]],
  ["brush-size", ["size", "set size to"]],
  ["brush-size", ["brush size", "set brush size to"], "brush"],
  ["brush-size", ["eraser size"], "eraser"],
  ["opacity", ["opacity", "set opacity to"]],
  ["opacity", ["brush opacity"], "brush"],
  ["opacity", ["eraser opacity"], "eraser"],
  ["hardness", ["hardness"]],
  ["hardness", ["brush hardness"], "brush"],
  ["hardness", ["eraser hardness"], "eraser"],
  ["rotate", ["rotate", "rotate by", "turn", ...ROTATE_OBJECTS.map((o) => `rotate ${o}`)]],
];

/** Verbs in front of a lead that change nothing (Day 1): "change brush size
 *  to 20", "turn opacity down to 50", "make the brush size 20". Taken off only
 *  in front of a size, opacity or hardness lead, so "turn left" stays a
 *  rotate. */
const SET_VERBS =
  /^(?:set|change|make|put|turn) (?=(?:(?:brush |eraser )?(?:size|opacity|hardness)|zoom)\b)/;

/** Words between a lead and its number that change nothing: "opacity down
 *  to 50" sets 50, as the words say. "up" or "down" counts only with "to":
 *  "opacity down 20" means a step by 20, which nothing here does, so it
 *  stays unmatched instead of setting 20. */
const TO_WORDS = /^(?:(?:up|down) to |to )?/;

/** Units after the number that change nothing. */
const UNITS = ["percent", "per cent", "degrees", "degree", "pixels", "pixel", "px"];

/** Turn words for rotate, as quarter turns clockwise. */
const TURNS: Record<string, number> = {
  right: 90,
  clockwise: 90,
  left: -90,
  counterclockwise: -90,
  "counter clockwise": -90,
  anticlockwise: -90,
  "anti clockwise": -90,
};

/** The bubble's name for each, before the value. */
const NUMBER_COMMAND_LABEL: Record<VoiceNumberCommand, string> = {
  zoom: "Zoom",
  "brush-size": "Brush size",
  opacity: "Opacity",
  hardness: "Hardness",
  rotate: "Rotate",
};

/** "Eraser size 30", "Brush opacity 50 %": the tool the words named, first. */
function numberLabel(command: VoiceNumberCommand, tool: VoiceToolTarget | undefined): string {
  if (tool === "eraser") return `Eraser ${NUMBER_COMMAND_LABEL[command].replace(/^Brush /, "").toLowerCase()}`;
  if (tool === "brush" && command !== "brush-size") return `Brush ${NUMBER_COMMAND_LABEL[command].toLowerCase()}`;
  return NUMBER_COMMAND_LABEL[command];
}

/**
 * A number command, or null. Only a known lead followed by nothing but a
 * number (and an optional unit) matches.
 */
export function matchVoiceNumber(raw: string): VoiceNumberMatch | null {
  // A minus sign is punctuation to the normalizer; say it as a word first.
  let s = normalizeTranscript(raw.replace(/[-−–]\s*(?=\d)/g, " minus "));
  for (const u of UNITS) if (s.endsWith(` ${u}`)) s = s.slice(0, -u.length - 1);
  s = s.replace(SET_VERBS, "");
  if (!s) return null;

  // "rotate left", "rotate clockwise", "rotate the picture left"
  const turn = new RegExp(`^(?:rotate|turn)(?: (?:${ROTATE_OBJECTS.join("|")}))? (.+)$`).exec(s);
  if (turn && turn[1]! in TURNS) {
    const value = TURNS[turn[1]!]!;
    return { kind: "number", command: "rotate", value, label: `Rotate ${value > 0 ? "right" : "left"}` };
  }

  // Longest lead first, so "brush size to 20" isn't read as "brush size" + "to 20".
  const leads = LEADS.flatMap(([command, ls, tool]) => ls.map((lead) => ({ command, lead, tool }))).sort(
    (a, b) => b.lead.length - a.lead.length,
  );
  for (const { command, lead, tool } of leads) {
    if (!s.startsWith(`${lead} `)) continue;
    let rest = s.slice(lead.length + 1);
    if (command !== "rotate") rest = rest.replace(TO_WORDS, "");
    let sign = 1;
    if (command === "rotate" && rest.startsWith("minus ")) {
      sign = -1;
      rest = rest.slice(6);
    }
    const n = parseNumber(rest);
    if (n === null) continue;
    const value = sign * n;
    const unit = command === "zoom" || command === "opacity" || command === "hardness" ? " %" : command === "rotate" ? "°" : "";
    const label = `${numberLabel(command, tool)} ${value}${unit}`;
    return tool ? { kind: "number", command, value, label, tool } : { kind: "number", command, value, label };
  }
  return null;
}

/** For the help sheet (2e): one example of each pattern. voiceNumbers.test.ts
 *  says every example to the matcher, so the sheet can't promise a phrase the
 *  matcher refuses. */
export const NUMBER_PATTERNS: { say: string; does: string; tool?: VoiceToolTarget }[] = [
  { say: "zoom to 150", does: "Any zoom, 10 to 1000 %" },
  { say: "zoom to 100", does: "Back to 100 %, like Alt + 0" },
  { say: "rotate left", does: "Turn the photo a quarter turn" },
  { say: "rotate 90", does: "Turn it right, in quarter turns" },
  { say: "brush size 20", does: "The brush's size, with Brush on", tool: "brush" },
  { say: "opacity 50 percent", does: "Brush, Pen, Text or Eraser opacity", tool: "brush" },
  { say: "hardness 80", does: "How crisp the brush's edge is", tool: "brush" },
  { say: "eraser size 30", does: "The Eraser's size, with Eraser on", tool: "eraser" },
  { say: "eraser opacity 50", does: "How strongly it erases", tool: "eraser" },
  { say: "eraser hardness 70", does: "How crisp the Eraser's edge is", tool: "eraser" },
];
