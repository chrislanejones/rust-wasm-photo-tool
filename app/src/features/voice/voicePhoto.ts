// Spoken edits to the photo and its layers (docs/19 Day 4): "make it
// brighter", "more contrast", "black and white", "vivid look", "hide this
// layer". One phrase → one `PhotoCommand` (lib/canvasCommands.ts). The same
// rules as voiceCanvas.ts: every word known, never a guess, and each label
// reads back as the same command.
//
// WORDS ARE A STEP, NUMBERS ARE EXACT. "Brighter" moves Brightness by its own
// step, "a little" by half and "much" by twice that; "brightness up 20" by 20.
// Always from what is on screen now: saying "brighter" twice is brighter
// twice.
import type { AdjustName, LayerAct, PhotoCommand } from "@/lib/canvasCommands";
import { COLOR_PRESETS } from "@/lib/colorPresets";
import { parseNumber } from "./voiceNumbers";

/** The sliders by the names people say. The first is the label's. */
const PROPS: [AdjustName, step: number, names: string[]][] = [
  ["brightness", 15, ["brightness", "exposure"]],
  ["contrast", 20, ["contrast"]],
  ["saturation", 30, ["saturation", "color", "colour", "colors", "colours", "vibrance"]],
  ["shadows", 25, ["shadows"]],
  ["highlights", 25, ["highlights"]],
  ["sharpen", 30, ["sharpness", "sharpening"]],
  ["blur", 10, ["blur"]],
];
const PROP_OF = new Map(PROPS.flatMap(([id, , names]) => names.map((n) => [n, id] as const)));
const PROP = `(${[...PROP_OF.keys()].join("|")})`;
const stepOf = (id: AdjustName) => PROPS.find(([p]) => p === id)![1];
const nameOf = (id: AdjustName) => PROPS.find(([p]) => p === id)![2][0]!;

const PHOTO = "(?:photo|picture|image|whole photo|whole picture|whole image)";
const IT = `(?:it|${PHOTO})`;
const AMT = "(much|lot|way|bit|little|little bit|slightly)";
const amount = (w: string | undefined) => (!w ? 1 : /^(?:much|lot|way)$/.test(w) ? 2 : 0.5);

/** "brighter" and friends: which slider, and which way. */
const LOOKS: Record<string, [AdjustName, 1 | -1]> = {
  brighter: ["brightness", 1], lighter: ["brightness", 1], darker: ["brightness", -1],
  sharper: ["sharpen", 1], crisper: ["sharpen", 1],
  blurry: ["blur", 1], blurrier: ["blur", 1],
  "more colorful": ["saturation", 1], "more colourful": ["saturation", 1], "more vibrant": ["saturation", 1],
  "less colorful": ["saturation", -1], "less colourful": ["saturation", -1],
};
const LOOK = `(${Object.keys(LOOKS).join("|")})`;
const VERBS: Record<string, [AdjustName, 1 | -1]> = {
  brighten: ["brightness", 1], lighten: ["brightness", 1], darken: ["brightness", -1],
  sharpen: ["sharpen", 1], blur: ["blur", 1], saturate: ["saturation", 1], desaturate: ["saturation", -1],
};

const LOOKED = new RegExp(`^(?:make ${IT} )?(?:${AMT} )?${LOOK}(?: ${AMT})?$`);
const VERBED = new RegExp(`^(${Object.keys(VERBS).join("|")}) (?:up )?${PHOTO}(?: up)?(?: ${AMT})?$`);
const MORE = new RegExp(`^(?:(?:add|give (?:it|${PHOTO})|give me) )?(?:${AMT} )?(more|less) ${PROP}$`);
const RAISE = "increase|raise|boost|turn up";
const LOWER = "decrease|reduce|lower|turn down";
const BY = "(?: (?:by )?([a-z0-9 ]+?)(?: percent| points)?)?";
const CHANGE = new RegExp(`^(${RAISE}|${LOWER}) ${PROP}${BY}$`);
const CHANGE_UP = new RegExp(`^(?:turn )?${PROP} (up|down)${BY}$`);
const TONES = /^(brighten|lighten|lift|open up|darken|deepen|recover) (shadows|highlights)$/;
const GRAY = new RegExp(`^(?:(?:make|turn) ${IT} |convert ${IT} (?:to )?|make |in )?(?:to |into )?(?:black and white|grayscale|greyscale|monochrome)$`);
const AUTO = new RegExp(`^(?:auto (?:enhance|adjust|fix|tone|adjustments)|(?:auto )?(?:enhance|fix|improve) ${PHOTO}|make ${IT} look better)$`);
const PRESET = new RegExp(`^(?:(?:apply|use|add|try) )?(${COLOR_PRESETS.map((p) => p.label.toLowerCase()).join("|")}) (?:look|preset|filter|style)$`);

type Made = { command: PhotoCommand; label: string };

function adjusted(what: AdjustName, by: number): Made | null {
  if (!by) return null;
  const dir = by > 0 ? "up" : "down";
  // The Highlights slider recovers as it rises; out loud, up is brighter.
  const on = what === "highlights" ? -by : by;
  // Sharpness and Blur start at none: there is no less than that. Undo is.
  if ((what === "sharpen" || what === "blur") && by < 0) return null;
  const Name = nameOf(what).replace(/^./, (c) => c.toUpperCase());
  return { command: { do: "adjust", what, by: on }, label: `${Name} ${dir} ${Math.abs(by)}` };
}

/** "by 20", "a little", or nothing said: how far. Null: not an amount. */
function howFar(what: AdjustName, said: string | undefined): number | null {
  if (said === undefined) return stepOf(what);
  if (new RegExp(`^${AMT}$`).test(said)) return Math.round(stepOf(what) * amount(said));
  return parseNumber(said);
}

function parseAdjust(s: string): Made | null {
  if (GRAY.test(s)) return { command: { do: "adjust", what: "saturation", by: -100 }, label: "Make it black and white" };
  if (AUTO.test(s)) return { command: { do: "auto" }, label: "Auto adjust" };
  let m = PRESET.exec(s);
  if (m) {
    const name = COLOR_PRESETS.find((p) => p.label.toLowerCase() === m![1])!.label;
    return { command: { do: "preset", name }, label: `${name} look` };
  }
  if ((m = LOOKED.exec(s))) {
    const [what, way] = LOOKS[m[2]!]!;
    return m[1] && m[3] ? null : adjusted(what, way * Math.round(stepOf(what) * amount(m[1] ?? m[3])));
  }
  if ((m = VERBED.exec(s))) {
    const [what, way] = VERBS[m[1]!]!;
    return adjusted(what, way * Math.round(stepOf(what) * amount(m[2])));
  }
  if ((m = MORE.exec(s))) {
    const what = PROP_OF.get(m[3]!)!;
    return adjusted(what, (m[2] === "more" ? 1 : -1) * Math.round(stepOf(what) * amount(m[1])));
  }
  if ((m = TONES.exec(s))) {
    const what = m[2] as AdjustName;
    return adjusted(what, (/^(?:darken|deepen|recover)$/.test(m[1]!) ? -1 : 1) * stepOf(what));
  }
  // "turn the contrast up" and "increase contrast by 20".
  const change = CHANGE.exec(s);
  const up = change ? null : CHANGE_UP.exec(s);
  if (!change && !up) return null;
  const what = PROP_OF.get(change ? change[2]! : up![1]!)!;
  const raise = change ? new RegExp(`^(?:${RAISE})$`).test(change[1]!) : up![2] === "up";
  const by = howFar(what, change ? change[3] : up![3]);
  return by === null ? null : adjusted(what, raise ? by : -by);
}

// ── Layers ──────────────────────────────────────────────────────────────────

const LAYER_LABEL: Record<Exclude<LayerAct, "opacity">, string> = {
  add: "Add a layer",
  duplicate: "Duplicate layer",
  delete: "Delete layer",
  merge: "Merge layer down",
  hide: "Hide layer",
  show: "Show layer",
  "show-all": "Show all layers",
  up: "Move layer up",
  down: "Move layer down",
  "pick-above": "Select layer above",
  "pick-below": "Select layer below",
  "pick-top": "Select top layer",
  "pick-bottom": "Select bottom layer",
};
/** "this layer" reaches here as "it layer" (voiceCanvas.ts). */
const LAYER = "(?:it )?(?:current )?layer";
const PICK = "(?:select|pick|go to|switch to|use)";
const LAYER_PHRASES: [RegExp, Exclude<LayerAct, "opacity">][] = [
  [/^(?:(?:add|create|make|insert) )?(?:new |empty |blank |new empty |new blank )layer$/, "add"],
  [/^(?:add|create|make|insert)(?: another)? layer$/, "add"],
  [new RegExp(`^(?:duplicate|copy|clone) ${LAYER}$`), "duplicate"],
  [new RegExp(`^(?:delete|remove) ${LAYER}$`), "delete"],
  [new RegExp(`^merge (?:${LAYER} )?down$`), "merge"],
  [new RegExp(`^(?:hide|turn off) ${LAYER}$`), "hide"],
  [new RegExp(`^(?:show|unhide|turn on) ${LAYER}$`), "show"],
  [/^(?:show|unhide) (?:all|every) layers?$/, "show-all"],
  [new RegExp(`^(?:move|bring|send) ${LAYER} up$`), "up"],
  [new RegExp(`^(?:move|bring|send) ${LAYER} down$`), "down"],
  [new RegExp(`^${PICK} layer above$`), "pick-above"],
  [new RegExp(`^${PICK} layer below$`), "pick-below"],
  [new RegExp(`^${PICK} top layer$`), "pick-top"],
  [new RegExp(`^${PICK} bottom layer$`), "pick-bottom"],
];
const LAYER_OPACITY = new RegExp(`^(?:(?:set|change|make|turn) )?${LAYER} opacity(?: (?:up|down))?(?: to)? ([a-z0-9 ]+?)(?: percent)?$`);

function parseLayer(s: string): Made | null {
  const m = LAYER_OPACITY.exec(s);
  if (m) {
    const n = parseNumber(m[1]!);
    if (n === null || n > 100) return null;
    return { command: { do: "layer", act: "opacity", value: n }, label: `Layer opacity ${n} percent` };
  }
  const hit = LAYER_PHRASES.find(([re]) => re.test(s));
  return hit ? { command: { do: "layer", act: hit[1] }, label: LAYER_LABEL[hit[1]] } : null;
}

/** A photo or layer edit from normalized words, or null. */
export const parsePhoto = (s: string): Made | null => parseLayer(s) ?? parseAdjust(s);

/** For the help sheet; voicePhoto.test.ts says every one to the matcher. */
export const PHOTO_PATTERNS: { say: string[]; does: string }[] = [
  { say: ["make it brighter", "a little darker"], does: "Brightness, a step at a time" },
  { say: ["more contrast", "less color"], does: "Contrast or saturation" },
  { say: ["increase brightness by 20", "contrast up 10"], does: "Exactly that far" },
  { say: ["brighten the shadows", "recover the highlights"], does: "Dark or light tones only" },
  { say: ["sharpen the photo", "blur the photo"], does: "The whole photo" },
  { say: ["make it black and white"], does: "Takes the color out" },
  { say: ["fix the photo", "auto adjust"], does: "Auto, from Adjustments" },
  { say: ["vivid look", "apply the noir preset"], does: "Any preset, by name" },
];
export const LAYER_PATTERNS: { say: string[]; does: string }[] = [
  { say: ["add a layer", "duplicate this layer"], does: "A new layer above this one" },
  { say: ["hide this layer", "show all layers"], does: "Hide or show" },
  { say: ["layer opacity 50 percent"], does: "How see-through the layer is" },
  { say: ["select the layer below", "select the top layer"], does: "Change which layer is on" },
  { say: ["move this layer up", "merge down"], does: "Restack or combine" },
  { say: ["delete this layer"], does: "Asks first" },
];

export const PHOTO_VOCABULARY: readonly string[] = [
  "brighter", "darker", "more contrast", "less contrast", "saturation", "sharpen the photo", "black and white",
  "add a layer", "hide layer", "delete layer", "layer opacity",
];
