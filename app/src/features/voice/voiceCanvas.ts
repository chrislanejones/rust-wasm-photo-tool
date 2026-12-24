// Spoken canvas edits (docs/19 Day 3): "draw a red circle in the top left",
// "write hello world", "make it bigger", "move the arrow left 50 pixels",
// "delete the text". One phrase → one `CanvasCommand` (lib/canvasCommands.ts).
//
// A SMALL GRAMMAR, NOT A GUESS (ADR-115: fixed rules, no AI). A phrase is a
// verb, a thing and the words that describe it, and EVERY word has to be one
// this file knows: "draw a sparkly circle" is no match, not a plain circle.
//
// "IT" is the selected annotation; a thing just drawn, written or changed by
// voice is selected. "The circle" is the selected circle, or the only one on
// the layer (app/session/useCanvasCommands.ts decides, and says so when it
// can't tell).
//
// Each match's label reads back as the same command, because a "pick one"
// chip sends its label through the matcher again.
import type { PlacementCell } from "@/components/PlacementGrid";
import type { CanvasCommand, CanvasTarget, Direction, DrawName, DrawSize } from "@/lib/canvasCommands";
import { normalizeTranscript } from "./normalizeTranscript";
import { VOICE_COLOR_NAMES } from "./voiceColors";
import { parseNumber } from "./voiceNumbers";

export interface VoiceCanvasMatch {
  kind: "canvas";
  command: CanvasCommand;
  label: string;
}

/** What each shape is called out loud. The first name is the label's. */
const SHAPE_WORDS: [DrawName, string[]][] = [
  ["rect", ["square"]],
  ["rectangle", ["rectangle", "box"]],
  ["circle", ["circle"]],
  ["oval", ["oval", "ellipse"]],
  ["line", ["line", "straight line"]],
  ["doubleArrow", ["double arrow", "double headed arrow", "two headed arrow"]],
  ["blockArrow", ["block arrow"]],
  ["arrow", ["arrow"]],
  ["triangle", ["triangle"]],
  ["diamond", ["diamond"]],
  ["star", ["star"]],
  ["pentagon", ["pentagon"]],
  ["preparation", ["hexagon"]],
  ["octagon", ["octagon"]],
  ["cloud", ["cloud"]],
  ["callout", ["speech bubble", "callout"]],
  ["cross", ["cross", "plus sign"]],
  ["cube", ["cube"]],
  ["note", ["sticky note"]],
  ["database", ["cylinder"]],
  ["chevron", ["chevron"]],
];
const NAME_OF = new Map(SHAPE_WORDS.flatMap(([name, words]) => words.map((w) => [w, name] as const)));
/** Longest first, so "double arrow" isn't read as "double" + "arrow". */
const SHAPE_NAMES = [...NAME_OF.keys()].sort((a, b) => b.length - a.length);
const shapeWord = (n: DrawName | null) => SHAPE_WORDS.find(([name]) => name === n)?.[1][0] ?? "shape";
const isSegment = (n: DrawName | null) => n === "line" || n === "arrow" || n === "doubleArrow";

const SIZE_WORDS: Record<string, DrawSize> = {
  small: "small", little: "small", tiny: "small",
  medium: "medium",
  big: "large", large: "large", huge: "large", giant: "large",
};
const OUTLINE_WORDS = new Set(["empty", "hollow", "outlined", "unfilled"]);

/** Every way to say a cell. Two-word corners come before the bare sides. */
const CELL_WORDS: [PlacementCell, string[]][] = [
  ["top-left", ["top left", "upper left", "left top"]],
  ["top-right", ["top right", "upper right", "right top"]],
  ["bottom-left", ["bottom left", "lower left", "left bottom"]],
  ["bottom-right", ["bottom right", "lower right", "right bottom"]],
  ["top-center", ["top center", "top middle", "top"]],
  ["bottom-center", ["bottom center", "bottom middle", "bottom"]],
  ["middle-left", ["left"]],
  ["middle-right", ["right"]],
  ["center", ["center", "centre", "middle"]],
];
const CELL_OF = new Map(CELL_WORDS.flatMap(([cell, words]) => words.map((w) => [w, cell] as const)));
const CELLS = [...CELL_OF.keys()].sort((a, b) => b.length - a.length).join("|");
const cellWord = (c: PlacementCell) => CELL_WORDS.find(([id]) => id === c)![1][0]!;
const CELL_TAIL = `(${CELLS})(?: hand)?(?: (?:corner|side|edge))?(?: of (?:photo|image|picture|canvas|page|screen))?`;

const COLORS = Object.keys(VOICE_COLOR_NAMES).join("|");

/** "in the top left". The preposition is needed: "arrow left" is a direction. */
const DRAW_AT = new RegExp(`^(.+) (?:in|at|on|near) ${CELL_TAIL}$`);
const DRAW_IN_COLOR = new RegExp(`^(.+) in (${COLORS})$`);
const DRAW_TOWARD = /^(.+?)(?: (?:pointing|facing|going)(?: to)?)? (up|down|left|right)$/;

/** The part after "draw a …": nothing but known words, or null. */
function parseDrawn(said: string): Extract<CanvasCommand, { do: "draw" }> | null {
  let s = said;
  let cell: PlacementCell | undefined;
  let color: string | undefined;
  let direction: Direction | undefined;
  let outline = false;

  const at = DRAW_AT.exec(s);
  if (at) [s, cell] = [at[1]!, CELL_OF.get(at[2]!)];
  const inColor = DRAW_IN_COLOR.exec(s);
  if (inColor) [s, color] = [inColor[1]!, VOICE_COLOR_NAMES[inColor[2]!]];
  const toward = DRAW_TOWARD.exec(s);
  if (toward) [s, direction] = [toward[1]!, toward[2] as Direction];
  if (s.endsWith(" outline")) [s, outline] = [s.slice(0, -8), true];

  const name = SHAPE_NAMES.find((n) => s === n || s.endsWith(` ${n}`));
  // "round shape" and the like: the words in front still have to be known.
  if (!name && s !== "shape" && !s.endsWith(" shape")) return null;
  const shape = name ? NAME_OF.get(name)! : null;
  let size: DrawSize = "medium";
  for (const w of s.slice(0, -(name ?? "shape").length).split(" ").filter(Boolean)) {
    if (w in SIZE_WORDS) size = SIZE_WORDS[w]!;
    else if (OUTLINE_WORDS.has(w)) outline = true;
    else if (!color && w in VOICE_COLOR_NAMES) color = VOICE_COLOR_NAMES[w];
    else if (shape !== null && isSegment(shape) && !direction && /^(?:up|down|left|right)$/.test(w)) direction = w as Direction;
    else if (w !== "another" && w !== "new" && w !== "some") return null;
  }
  // "a circle pointing left" names something no circle can do.
  if (direction && !isSegment(shape)) return null;
  if (outline && isSegment(shape)) return null;
  return {
    do: "draw",
    shape,
    size,
    ...(color && { color }),
    ...(outline && { outline }),
    ...(cell && { cell }),
    ...(direction && { direction }),
  };
}

const colorWord = (hex: string) => Object.keys(VOICE_COLOR_NAMES).find((n) => VOICE_COLOR_NAMES[n] === hex) ?? hex;

function drawLabel(c: Extract<CanvasCommand, { do: "draw" }>): string {
  const words = [
    "Draw",
    c.size !== "medium" && c.size,
    c.color && colorWord(c.color),
    shapeWord(c.shape),
    c.outline && "outline",
    c.direction && `pointing ${c.direction}`,
    c.cell && `in ${cellWord(c.cell)}`,
  ];
  return words.filter(Boolean).join(" ");
}

// ── Editing what is there ───────────────────────────────────────────────────

const TARGET = `(it|that|them|selection|text|caption|shape|${SHAPE_NAMES.join("|")})`;
function targetOf(word: string): CanvasTarget {
  if (word === "text" || word === "caption") return { of: "text" };
  if (word === "shape") return { of: "shape" };
  const name = NAME_OF.get(word);
  if (!name) return { of: "any" };
  // A square and a rectangle are one engine kind; so is either arrow.
  const names: DrawName[] =
    name === "rect" || name === "rectangle" ? ["rect"] : name === "arrow" || name === "doubleArrow" ? ["arrow"] : [name];
  return { of: "named", word, names };
}
const targetWord = (t: CanvasTarget) => (t.of === "named" ? t.word : t.of === "any" ? "it" : t.of);

const NUM = "([a-z0-9 ]+?) (?:pixels|pixel|px)";
const MOVE = new RegExp(
  `^(?:move|nudge|shift|push|slide|drag)(?: ${TARGET})?(?: over)?(?: ${NUM})?(?: to)?(?: (?:little|bit|little bit))?(?: to)? (left|right|up|down)(?: (?:by )?${NUM})?$`,
);
const PLACE = new RegExp(`^(?:move|put|place|position|drag|align) ${TARGET} (?:in|at|on|to|into|near) ${CELL_TAIL}$`);
const CENTER = new RegExp(`^(?:center|centre) ${TARGET}$`);
const SCALE_WORD = new RegExp(`^make ${TARGET} (much bigger|much larger|bigger|larger|much smaller|smaller)$`);
const SCALE_TIMES = new RegExp(`^make ${TARGET} (twice|half) (?:as big|size)$`);
const SCALE_VERB = new RegExp(`^(enlarge|grow|shrink) ${TARGET}$`);
const RECOLOR = new RegExp(`^(?:make|color|colour|paint|turn|fill|change) ${TARGET}(?: colou?r)?(?: (?:to|with|in))? (${COLORS})$`);
const RECOLOR_OF = new RegExp(`^(?:change|make|set) colou?r of ${TARGET}(?: to)? (${COLORS})$`);
const DELETE = new RegExp(`^(?:delete|remove|erase|get rid of) ${TARGET}$`);
const DUPLICATE = new RegExp(`^(?:duplicate|clone|make copy of|make another) ${TARGET}$`);

const SCALE_BY: Record<string, number> = {
  bigger: 1.25, larger: 1.25, "much bigger": 2, "much larger": 2, twice: 2, enlarge: 1.25, grow: 1.25,
  smaller: 0.8, "much smaller": 0.5, half: 0.5, shrink: 0.8,
};
const SCALE_LABEL = (by: number) => (by >= 2 ? "much bigger" : by > 1 ? "bigger" : by <= 0.5 ? "much smaller" : "smaller");

function parseEdit(s: string): VoiceCanvasMatch | null {
  const made = (command: CanvasCommand, label: string): VoiceCanvasMatch => ({ kind: "canvas", command, label });
  let m = MOVE.exec(s);
  if (m) {
    const target = targetOf(m[1] ?? "it");
    const said = m[2] ?? m[4];
    const px = said === undefined ? undefined : parseNumber(said);
    // "move it banana pixels left": a number that isn't one is not a nudge.
    if (px === null || (m[2] && m[4])) return null;
    const direction = m[3] as Direction;
    return made(
      { do: "move", target, direction, ...(px !== undefined && { px }) },
      `Move ${targetWord(target)} ${direction}${px === undefined ? "" : ` ${px} pixels`}`,
    );
  }
  if ((m = PLACE.exec(s)) || (m = CENTER.exec(s))) {
    const target = targetOf(m[1]!);
    const cell = m[2] ? CELL_OF.get(m[2])! : "center";
    return made({ do: "place", target, cell }, `Put ${targetWord(target)} in the ${cellWord(cell)}`);
  }
  if ((m = SCALE_WORD.exec(s)) || (m = SCALE_TIMES.exec(s))) {
    const target = targetOf(m[1]!);
    const by = SCALE_BY[m[2]!]!;
    return made({ do: "scale", target, by }, `Make ${targetWord(target)} ${SCALE_LABEL(by)}`);
  }
  if ((m = SCALE_VERB.exec(s))) {
    const target = targetOf(m[2]!);
    const by = SCALE_BY[m[1]!]!;
    return made({ do: "scale", target, by }, `Make ${targetWord(target)} ${SCALE_LABEL(by)}`);
  }
  if ((m = RECOLOR.exec(s)) || (m = RECOLOR_OF.exec(s))) {
    const target = targetOf(m[1]!);
    return made({ do: "recolor", target, color: VOICE_COLOR_NAMES[m[2]!]! }, `Make ${targetWord(target)} ${m[2]!}`);
  }
  if ((m = DELETE.exec(s))) {
    const target = targetOf(m[1]!);
    return made({ do: "delete", target }, `Delete ${targetWord(target)}`);
  }
  if ((m = DUPLICATE.exec(s)) || s === "make copy") {
    const target = targetOf(m?.[1] ?? "it");
    return made({ do: "duplicate", target }, `Duplicate ${targetWord(target)}`);
  }
  return null;
}

// ── Writing ─────────────────────────────────────────────────────────────────

/** Read from the RAW words: the text is kept exactly as heard, so nothing is
 *  taken out of it — not "please", not "the", not a "don't". Only the opener
 *  in front goes. "add text …" needs a "saying": "add text to the photo" is
 *  not a caption reading "to the photo". */
const WRITE =
  /^\s*(?:(?:please|hey|ok|okay|um|uh|now|can you|could you|would you|will you|let's|lets|i want to|i'd like to)[\s,]+)*(?:(?:write|type)(?:\s+(?:the\s+)?(?:words?|text))?|(?:add|put|write|draw|create|make)\s+(?:some\s+|a\s+|the\s+)?(?:text|caption|label|title)\s+(?:saying|reading|that\s+(?:says|reads)))\s*[:,]?\s+(\S[\s\S]*)$/i;

export function matchVoiceWrite(raw: string): VoiceCanvasMatch | null {
  const m = WRITE.exec(raw.replace(/[‘’]/g, "'"));
  if (!m) return null;
  // Quotes around the whole of it (a label read back), and the full stop a
  // recognizer ends a sentence with, are not part of the text.
  const text = m[1]!.trim().replace(/^["“”]+|["“”]+$/g, "").replace(/([^.])\.$/, "$1").trim();
  if (!text) return null;
  return { kind: "canvas", command: { do: "write", text }, label: `Write “${text}”` };
}

const DRAW = /^(?:draw|add|make|create|insert|sketch|put|place|drop)(?: me)? (.+)$/;

/** A canvas edit, or null. */
export function matchVoiceCanvas(raw: string): VoiceCanvasMatch | null {
  const written = matchVoiceWrite(raw);
  if (written) return written;
  // "this" is filler to the normalizer, and here it is the thing meant.
  const s = normalizeTranscript(raw.replace(/\bthis(?: one)?\b/gi, "it")).replace(/ for me$/, "");
  const edit = parseEdit(s);
  // "put THE circle in the center" moves one; "put A circle in the center"
  // draws one. The normalizer drops both words, so ask what was said.
  const draw = DRAW.exec(s);
  const drawn = draw && parseDrawn(draw[1]!);
  if (edit && drawn) return /\b(?:an?|another|some)\s/i.test(raw) ? { kind: "canvas", command: drawn, label: drawLabel(drawn) } : edit;
  if (edit) return edit;
  return drawn ? { kind: "canvas", command: drawn, label: drawLabel(drawn) } : null;
}

/** For the help sheet. voiceCanvas.test.ts says every one to the matcher. */
export const CANVAS_PATTERNS: { say: string[]; does: string }[] = [
  { say: ["draw a circle", "draw a shape"], does: "Any shape or arrow, in the middle, selected" },
  { say: ["draw a big red star in the top left"], does: "Say its size, color and place too" },
  { say: ["draw an arrow pointing right"], does: "Left, right, up or down" },
  { say: ["draw a circle outline"], does: "No fill, only the edge" },
  { say: ["write hello world"], does: "Text on the photo, word for word" },
  { say: ["make it blue", "make the circle blue"], does: "Recolor it" },
  { say: ["make it bigger", "make it much smaller"], does: "Resize it" },
  { say: ["move it left", "move it up 50 pixels"], does: "Nudge it" },
  { say: ["put it in the bottom right", "center it"], does: "Place it on the photo" },
  { say: ["duplicate it"], does: "A copy beside it" },
  { say: ["delete it", "delete the arrow"], does: "Remove it (say undo to bring it back)" },
];

/** Words for the recognizer to expect. */
export const CANVAS_VOCABULARY: readonly string[] = [
  "draw a shape",
  ...SHAPE_NAMES.map((n) => `draw a ${n}`),
  "write",
  ...["make it bigger", "make it smaller", "move it left", "move it right", "move it up", "move it down", "center it", "duplicate it", "delete it"],
];
