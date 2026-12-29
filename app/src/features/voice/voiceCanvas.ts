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
// TWO COMMANDS IN ONE BREATH (Day 4): "draw a circle and make it red" runs
// both, in order, when EVERY part is a canvas edit by itself. One part that
// isn't, and none of it runs. Nothing else chains ("undo and zoom in").
//
// Each match's label reads back as the same command, because a "pick one"
// chip sends its label through the matcher again.
import type { PlacementCell } from "@/components/PlacementGrid";
import type { CanvasCommand, CanvasTarget, Direction, DrawName, DrawSize } from "@/lib/canvasCommands";
import type { HelpId } from "@/lib/i18n";
import type { ZMove } from "@/lib/shapeZOrder";
import { normalizeTranscript } from "./normalizeTranscript";
import { VOICE_COLOR_NAMES } from "./voiceColors";
import { parseNumber } from "./voiceNumbers";
import { parsePhoto, PHOTO_VOCABULARY } from "./voicePhoto";

export interface VoiceCanvasMatch {
  kind: "canvas";
  command: CanvasCommand;
  label: string;
  /** With a `then`: this step's own label, where `label` is all of them. */
  stepLabel?: string;
  /** What was said after an "and": run once this one is done. */
  then?: VoiceCanvasMatch;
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
/** The shape an English word names. */
export const shapeOf = (word: string): DrawName | undefined => NAME_OF.get(word);
export const shapeWord = (n: DrawName | null) => SHAPE_WORDS.find(([name]) => name === n)?.[1][0] ?? "shape";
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
const DRAW_TOWARD = /^(.+?)(?: (?:pointing|facing|going))?(?: to)? (up|down|left|right)$/;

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

export const colorWord = (hex: string) => Object.keys(VOICE_COLOR_NAMES).find((n) => VOICE_COLOR_NAMES[n] === hex) ?? hex;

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

export const plural = (n: string) => (/(?:x|ss)$/.test(n) ? `${n}es` : `${n}s`);
const ONE_OF = new Map(SHAPE_NAMES.map((n) => [plural(n), n]));
const ALL = `everything|(?:all|both|every|all of)(?: of)? (?:shapes?|texts?|${[...ONE_OF].flat().join("|")})`;
const TARGET = `(it|that|them|selection|text|caption|shape|${SHAPE_NAMES.join("|")}|${ALL})`;
function allOf(said: string): CanvasTarget {
  if (said === "everything") return { of: "all", word: said };
  const word = said.replace(/^(?:all|both|every)(?: of)? /, "");
  if (/^texts?$/.test(word)) return { of: "all", word: "text", only: "text" };
  if (/^shapes?$/.test(word)) return { of: "all", word: "shape", only: "shape" };
  const one = targetOf(ONE_OF.get(word) ?? word);
  return one.of === "named" ? { of: "all", word: one.word, names: one.names } : one;
}
function targetOf(word: string): CanvasTarget {
  if (/^(?:everything$|all |both |every )/.test(word)) return allOf(word);
  if (word === "text" || word === "caption") return { of: "text" };
  if (word === "shape") return { of: "shape" };
  const name = NAME_OF.get(word);
  if (!name) return { of: "any" };
  // A square and a rectangle are one engine kind; so is either arrow.
  const names: DrawName[] =
    name === "rect" || name === "rectangle" ? ["rect"] : name === "arrow" || name === "doubleArrow" ? ["arrow"] : [name];
  return { of: "named", word, names };
}
const targetWord = (t: CanvasTarget): string => {
  if (t.of !== "all") return t.of === "named" ? t.word : t.of === "any" ? "it" : t.of;
  return t.word === "everything" ? t.word : `all ${t.word === "text" ? "text" : plural(t.word)}`;
};

const NUM = "([a-z0-9 ]+?) (?:pixels|pixel|px)";
const MOVE = new RegExp(
  `^(?:move|nudge|shift|push|slide|drag)(?: ${TARGET})?(?: over)?(?: ${NUM})?(?: to)?(?: (?:little|bit|little bit))?(?: to)? (left|right|up|down)(?: (?:by )?${NUM})?$`,
);
const PLACE = new RegExp(`^(?:move|put|place|position|drag|align) ${TARGET} (?:in|at|on|to|into|near) ${CELL_TAIL}$`);
const CENTER = new RegExp(`^(?:center|centre) ${TARGET}$`);
const SCALE_WORD = new RegExp(`^make ${TARGET}(?: (?:little|bit|little bit|slightly))? (much bigger|much larger|bigger|larger|much smaller|smaller)$`);
const SCALE_TIMES = new RegExp(`^make ${TARGET} (twice|half) (?:as big|size)$`);
const SCALE_VERB = new RegExp(`^(enlarge|grow|shrink) ${TARGET}$`);
const RECOLOR = new RegExp(`^(?:make|color|colour|paint|turn|fill|change) ${TARGET}(?: colou?r)?(?: (?:to|with|in))? (${COLORS})$`);
const RECOLOR_OF = new RegExp(`^(?:change|make|set) colou?r of ${TARGET}(?: to)? (${COLORS})$`);
/** "change the color to red": of what is selected. */
const RECOLOR_IT = new RegExp(`^change colou?r()(?: to)? (${COLORS})$`);
const DELETE = new RegExp(`^(?:(?:delete|remove|erase|get rid of|bin|rub out) ${TARGET}|rub ${TARGET} out)$`);
const DUPLICATE = new RegExp(`^(?:duplicate|copy|clone|make copy of|make another) ${TARGET}$`);
const FILL = new RegExp(`^fill ${TARGET}(?: in)?(?: with)? (${COLORS})$`);
const TURN = new RegExp(`^(?:rotate|turn|tilt|spin) ${TARGET}(?: by)? (?:([a-z0-9 ]+?) degrees?(?: (?:to )?(left|right|clockwise|counterclockwise|anticlockwise))?|(left|right|clockwise|counterclockwise|anticlockwise|upside down))$`);
const ORDER = new RegExp(`^(?:bring|send|move|put) ${TARGET} (?:to )?(front|back|forward|forwards|backward|backwards)$`);
const EDGE = "(?:outline|border|stroke|edge)";
const OUTLINE_GIVE = new RegExp(`^give ${TARGET}(?: (${COLORS}))? ${EDGE}$`);
const OUTLINE_ADD = new RegExp(`^(?:add|put)(?: (${COLORS}))? ${EDGE} (?:to|on|around) ${TARGET}$`);
/** What "It has no outline yet" says to say. */
const OUTLINE_ADD_IT = new RegExp(`^add(?: (${COLORS}))? outline$`);
const OUTLINE_COLOR = new RegExp(`^(?:outline ${TARGET}(?: in| with)?|make ${EDGE} of ${TARGET}|make ${TARGET} ${EDGE}) (${COLORS})$`);
const OUTLINE_OFF = new RegExp(`^(?:remove|delete|take off) ${EDGE}(?: (?:from|of|on) ${TARGET})?$`);
const THICK = new RegExp(`^make ${TARGET}(?: ${EDGE})? (much )?(thicker|thinner)$`);
const UNFILL = new RegExp(`^(?:make ${TARGET} (?:hollow|empty|see through)|(?:remove|delete|take off) fill(?: (?:from|of) ${TARGET})?)$`);
/** Not "rectangle" or "ellipse": those two are the Select tools' own names. */
const SELECTABLE = SHAPE_NAMES.filter((n) => n !== "rectangle" && n !== "ellipse").join("|");
const SELECT = new RegExp(`^(?:select|pick|grab|choose) (${SELECTABLE}|${ALL})$`);
const DESELECT = /^(?:deselect|unselect|deselect (?:it|all|everything)|select (?:nothing|none)|clear selection)$/;

const STACK: Record<string, [ZMove, string]> = {
  front: ["front", "to the front"], back: ["back", "to the back"],
  forward: ["forward", "forward"], forwards: ["forward", "forward"],
  backward: ["backward", "backward"], backwards: ["backward", "backward"],
};

/** The edits Day 4 added: turn, stack, outline, fill, select. */
function parseStyle(s: string): VoiceCanvasMatch | null {
  const made = (command: CanvasCommand, label: string): VoiceCanvasMatch => ({ kind: "canvas", command, label });
  let m = FILL.exec(s);
  if (m) {
    const target = targetOf(m[1]!);
    return made({ do: "recolor", target, color: VOICE_COLOR_NAMES[m[2]!]!, fill: true }, `Fill ${targetWord(target)} with ${m[2]!}`);
  }
  if ((m = TURN.exec(s))) {
    // "Rotate it left" turns the photo (voiceNumbers.ts, read first).
    const target = targetOf(m[1]!);
    const said = m[4] ? (m[4] === "upside down" ? 180 : 90) : parseNumber(m[2]!);
    if (!said || said > 360) return null;
    const left = /^(?:left|counterclockwise|anticlockwise)$/.test(m[3] ?? m[4] ?? "");
    return made({ do: "turn", target, degrees: left ? -said : said }, `Tilt ${targetWord(target)} ${said} degrees${left ? " left" : ""}`);
  }
  if ((m = ORDER.exec(s))) {
    const target = targetOf(m[1]!);
    const [to, words] = STACK[m[2]!]!;
    return made({ do: "order", target, to }, `${to === "front" || to === "forward" ? "Bring" : "Send"} ${targetWord(target)} ${words}`);
  }
  if ((m = THICK.exec(s))) {
    const target = targetOf(m[1]!);
    const by = m[3] === "thicker" ? (m[2] ? 2.5 : 1.5) : m[2] ? 0.4 : 0.67;
    return made({ do: "outline", target, by }, `Make ${targetWord(target)} ${m[2] ?? ""}${m[3]!}`);
  }
  const give = OUTLINE_GIVE.exec(s);
  const add = give ? null : OUTLINE_ADD.exec(s) ?? OUTLINE_ADD_IT.exec(s);
  const paint = give || add ? null : OUTLINE_COLOR.exec(s);
  if (give || add || paint) {
    const target = targetOf(give?.[1] ?? add?.[2] ?? paint?.[1] ?? paint?.[2] ?? paint?.[3] ?? "it");
    const color = give?.[2] ?? add?.[1] ?? paint?.[4];
    return made(
      { do: "outline", target, ...(color && { color: VOICE_COLOR_NAMES[color] }) },
      `Give ${targetWord(target)} ${color ? `a ${color}` : "an"} outline`,
    );
  }
  if ((m = OUTLINE_OFF.exec(s))) {
    const target = targetOf(m[1] ?? "it");
    return made({ do: "outline", target, off: true }, `Remove the outline from ${targetWord(target)}`);
  }
  if ((m = UNFILL.exec(s))) {
    const target = targetOf(m[1] ?? m[2] ?? "it");
    return made({ do: "unfill", target }, `Make ${targetWord(target)} hollow`);
  }
  if ((m = SELECT.exec(s))) {
    const target = targetOf(m[1]!);
    return made({ do: "select", target }, `Select ${targetWord(target)}`);
  }
  return DESELECT.test(s) ? made({ do: "deselect" }, "Deselect") : null;
}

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
  if ((m = RECOLOR.exec(s)) || (m = RECOLOR_OF.exec(s)) || (m = RECOLOR_IT.exec(s))) {
    const target = targetOf(m[1] || "it");
    return made({ do: "recolor", target, color: VOICE_COLOR_NAMES[m[2]!]! }, `Make ${targetWord(target)} ${m[2]!}`);
  }
  if ((m = DELETE.exec(s))) {
    const target = targetOf((m[1] ?? m[2])!);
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
  return m && writeMatch(m[1]!, "Write");
}

export function writeMatch(said: string, verb: string): VoiceCanvasMatch | null {
  // Quotes around the whole of it (a label read back), and the full stop a
  // recognizer ends a sentence with, are not part of the text.
  const text = said.trim().replace(/^["“”]+|["“”]+$/g, "").replace(/([^.])\.$/, "$1").trim();
  if (!text) return null;
  return { kind: "canvas", command: { do: "write", text }, label: `${verb} “${text}”` };
}

const DRAW = /^(?:draw|add|make|create|insert|sketch|put|place|drop)(?: me)? (.+)$/;

/** One canvas edit, the whole phrase, or null. */
function matchOne(raw: string): VoiceCanvasMatch | null {
  const written = matchVoiceWrite(raw);
  if (written) return written;
  // "this" is filler to the normalizer, and here it is the thing meant.
  const s = normalizeTranscript(raw.replace(/\bthis(?: one)?\b/gi, "it")).replace(/ for me$/, "");
  const photo = parsePhoto(s);
  if (photo) return { kind: "canvas", ...photo };
  const edit = parseStyle(s) ?? parseEdit(s);
  // "put THE circle in the center" moves one; "put A circle in the center"
  // draws one. The normalizer drops both words, so ask what was said.
  const draw = DRAW.exec(s);
  const drawn = draw && parseDrawn(draw[1]!);
  if (edit && drawn) return /\b(?:an?|another|some)\s/i.test(raw) ? { kind: "canvas", command: drawn, label: drawLabel(drawn) } : edit;
  if (edit) return edit;
  return drawn ? { kind: "canvas", command: drawn, label: drawLabel(drawn) } : null;
}

/** The words that join two edits, longest first; so does a comma. */
export const joinWith = (words: readonly string[]) => new RegExp(`(?:\\s*,)?\\s+(?:${words.join("|")})\\s+|\\s*,\\s+`, "gi");
/** Longer than this is a sentence, not a command. */
export const MAX_STEPS = 5;
/** Words an "and" lets you leave out: "draw a circle and a square", "make it
 *  red and bigger", "move it left and up". */
type Carry = Partial<Record<CanvasCommand["do"], string>>;

/** One language's way to join edits. English's is here; ADR-126 for the rest. */
interface Joining {
  /** One edit, the whole phrase, or null. */
  one: (raw: string) => VoiceCanvasMatch | null;
  and: RegExp;
  carry: Carry;
}
const ENGLISH: Joining = {
  one: matchOne,
  and: joinWith(["and then", "then", "and"]),
  carry: { draw: "draw", recolor: "make it", scale: "make it", move: "move it" },
};

/** The part after an "and", with the words it may lean on. */
function matchRest(raw: string, before: VoiceCanvasMatch, steps: number, how: Joining): VoiceCanvasMatch | null {
  const carry = how.carry[before.command.do];
  return matchSteps(raw, steps, how) ?? (carry ? matchSteps(`${carry} ${raw}`, steps, how) : null);
}

export function matchSteps(raw: string, steps: number, how: Joining): VoiceCanvasMatch | null {
  const whole = how.one(raw);
  if (whole || steps <= 1) return whole;
  // The first "and" that has a command on both sides: "black and white" is
  // not one, and neither is an "and" inside words to write.
  for (const m of raw.matchAll(how.and)) {
    const first = how.one(raw.slice(0, m.index));
    const then = first && matchRest(raw.slice(m.index + m[0].length), first, steps - 1, how);
    if (first && then) return { ...first, stepLabel: first.label, label: `${first.label}, then ${then.label.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}`, then };
  }
  return null;
}

/** A canvas edit, or several joined by "and", or null. */
export const matchVoiceCanvas = (raw: string): VoiceCanvasMatch | null => matchSteps(raw, MAX_STEPS, ENGLISH);

/** The edits a match runs, in order. */
export function canvasSteps(m: VoiceCanvasMatch): VoiceCanvasMatch[] {
  return m.then ? [m, ...canvasSteps(m.then)] : [m];
}

/** For the help sheet. voiceCanvas.test.ts says every one to the matcher. */
export const CANVAS_PATTERNS: { id: HelpId; say: string[] }[] = [
  { id: "draw", say: ["draw a circle", "draw a shape"] },
  { id: "drawMore", say: ["draw a big red star in the top left"] },
  { id: "arrow", say: ["draw an arrow pointing right"] },
  { id: "drawOutline", say: ["draw a circle outline"] },
  { id: "write", say: ["write hello world"] },
  { id: "recolor", say: ["make it blue", "make the circle blue"] },
  { id: "outline", say: ["give it a blue outline", "make it thicker"] },
  { id: "fill", say: ["fill it with green", "make it hollow"] },
  { id: "scale", say: ["make it bigger", "make it much smaller"] },
  { id: "turn", say: ["tilt it 15 degrees", "rotate the arrow 45 degrees"] },
  { id: "move", say: ["move it left", "move it up 50 pixels"] },
  { id: "place", say: ["put it in the bottom right", "center it"] },
  { id: "order", say: ["bring it to the front", "send it to the back"] },
  { id: "duplicate", say: ["duplicate it"] },
  { id: "select", say: ["select the circle", "deselect"] },
  { id: "all", say: ["make all the circles red", "delete everything"] },
  { id: "join", say: ["draw a circle and make it red", "make it red and bigger"] },
  { id: "delete", say: ["delete it", "delete the arrow"] },
];

/** Words for the recognizer to expect. */
export const CANVAS_VOCABULARY: readonly string[] = [
  "draw a shape",
  ...SHAPE_NAMES.map((n) => `draw a ${n}`),
  "write",
  ...["make it bigger", "make it smaller", "move it left", "move it right", "move it up", "move it down", "center it", "duplicate it", "delete it"],
  ...["bring it to the front", "send it to the back", "give it an outline", "select everything"],
  ...PHOTO_VOCABULARY,
];
