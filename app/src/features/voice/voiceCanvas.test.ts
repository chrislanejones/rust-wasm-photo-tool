// Spoken canvas edits (docs/19 Day 3): the grammar, against the real palette.
import { describe, expect, it } from "vitest";
import { buildPaletteCommands } from "@/features/commandPalette";
import { PALETTE } from "@/lib/colors";
import { matchVoiceCommand, resolveVoicePhrase } from "./matchVoiceCommand";
import { CANVAS_PATTERNS, canvasSteps } from "./voiceCanvas";

const palette = buildPaletteCommands({
  photoCount: 3,
  onlineFeatures: false,
  prefs: { rulers: false, grid: false, theme: "system", set: () => {} },
  actions: { undo: () => {}, redo: () => {} },
  promptRoute: () => {},
});
const said = (text: string | string[]) => {
  const m = matchVoiceCommand(text, palette);
  return m?.kind === "canvas" ? m.command : m;
};
const it_ = { of: "any" };

describe("draw", () => {
  it.each([
    ["draw a shape", { shape: null, size: "medium" }],
    ["Draw a circle.", { shape: "circle", size: "medium" }],
    ["can you draw me a circle please", { shape: "circle", size: "medium" }],
    ["add a square", { shape: "rect", size: "medium" }],
    ["draw a big red star in the top left corner", { shape: "star", size: "large", color: PALETTE.red, cell: "top-left" }],
    ["draw a small rectangle in blue at the bottom of the photo", { shape: "rectangle", size: "small", color: PALETTE.blue, cell: "bottom-center" }],
    ["draw a circle outline", { shape: "circle", size: "medium", outline: true }],
    ["draw a double arrow", { shape: "doubleArrow", size: "medium" }],
    ["draw an arrow pointing to the left", { shape: "arrow", size: "medium", direction: "left" }],
    ["draw a green arrow pointing up in the middle", { shape: "arrow", size: "medium", color: PALETTE.green, direction: "up", cell: "center" }],
    ["put a circle in the center", { shape: "circle", size: "medium", cell: "center" }],
    ["draw a speech bubble", { shape: "callout", size: "medium" }],
  ])("%j", (text, want) => {
    expect(said(text)).toEqual({ do: "draw", ...want });
  });
});

describe("write keeps the words as heard", () => {
  it.each([
    ["write Hello World", "Hello World"],
    ["please write see you at the top", "see you at the top"],
    ["type the text Sale ends now.", "Sale ends now"],
    ["add a caption that says my first photo", "my first photo"],
    ["add text saying don't panic", "don't panic"],
    ["write don’t panic", "don't panic"],
  ])("%j", (text, want) => {
    expect(said(text)).toEqual({ do: "write", text: want });
    expect(resolveVoicePhrase([text], palette).kind).toBe("match");
  });

  it("guesses that differ only in the words write the best one", () => {
    expect(said(["write hello world", "write hello word"])).toEqual({ do: "write", text: "hello world" });
  });
});

describe("edit what is there", () => {
  it.each([
    ["make it red", { do: "recolor", target: it_, color: PALETTE.red }],
    ["make this blue", { do: "recolor", target: it_, color: PALETTE.blue }],
    ["change the color of the text to white", { do: "recolor", target: { of: "text" }, color: PALETTE.white }],
    ["make the circle bigger", { do: "scale", target: { of: "named", word: "circle", names: ["circle"] }, by: 1.25 }],
    ["make it twice as big", { do: "scale", target: it_, by: 2 }],
    ["shrink it", { do: "scale", target: it_, by: 0.8 }],
    ["move it left", { do: "move", target: it_, direction: "left" }],
    ["move it a little to the right", { do: "move", target: it_, direction: "right" }],
    ["move it up by fifty pixels", { do: "move", target: it_, direction: "up", px: 50 }],
    ["move the text 200 pixels down", { do: "move", target: { of: "text" }, direction: "down", px: 200 }],
    ["put the circle in the center", { do: "place", target: { of: "named", word: "circle", names: ["circle"] }, cell: "center" }],
    ["move it to the bottom right corner", { do: "place", target: it_, cell: "bottom-right" }],
    ["center it", { do: "place", target: it_, cell: "center" }],
    ["delete it", { do: "delete", target: it_ }],
    ["remove that", { do: "delete", target: it_ }],
    ["delete the rectangle", { do: "delete", target: { of: "named", word: "rectangle", names: ["rect"] } }],
    ["make a copy", { do: "duplicate", target: it_ }],
  ])("%j", (text, want) => {
    expect(said(text)).toEqual(want);
  });
});

const circle = { of: "named", word: "circle", names: ["circle"] };
const circles = { ...circle, of: "all" };

describe("Day 4: turn, stack, outline, fill, select, and every one of them", () => {
  it.each([
    ["rotate the circle 45 degrees", { do: "turn", target: circle, degrees: 45 }],
    ["tilt it fifteen degrees to the left", { do: "turn", target: it_, degrees: -15 }],
    ["turn the text upside down", { do: "turn", target: { of: "text" }, degrees: 180 }],
    ["bring it to the front", { do: "order", target: it_, to: "front" }],
    ["send the circle backward", { do: "order", target: circle, to: "backward" }],
    ["give it a blue outline", { do: "outline", target: it_, color: PALETTE.blue }],
    ["add an outline", { do: "outline", target: it_ }],
    ["add an outline to the circle", { do: "outline", target: circle }],
    ["remove the outline", { do: "outline", target: it_, off: true }],
    ["make the circle thicker", { do: "outline", target: circle, by: 1.5 }],
    ["fill it with green", { do: "recolor", target: it_, color: PALETTE.green, fill: true }],
    ["make it hollow", { do: "unfill", target: it_ }],
    ["select the circle", { do: "select", target: circle }],
    ["deselect", { do: "deselect" }],
    ["make all the circles red", { do: "recolor", target: circles, color: PALETTE.red }],
    ["delete all the text", { do: "delete", target: { of: "all", word: "text", only: "text" } }],
    ["delete everything", { do: "delete", target: { of: "all", word: "everything" } }],
  ])("%j", (text, want) => {
    expect(said(text)).toEqual(want);
  });

  it('"select the rectangle" is still the Select tool', () => {
    expect(matchVoiceCommand("select the rectangle", palette)).toMatchObject({ kind: "palette", id: "sub.select.rectangle" });
  });

  it('"rotate it left" still turns the photo', () => {
    expect(matchVoiceCommand("rotate it left", palette)?.kind).toBe("number");
  });
});

describe("Day 4: several in one breath, when every part is an edit", () => {
  const steps = (text: string) => {
    const m = matchVoiceCommand(text, palette);
    return m?.kind === "canvas" ? canvasSteps(m).map((s) => s.command) : m;
  };
  const drawn = (shape: string, over = {}) => ({ do: "draw", shape, size: "medium", ...over });
  it.each([
    ["draw a circle and make it red", [drawn("circle"), { do: "recolor", target: it_, color: PALETTE.red }]],
    ["draw a circle and a square", [drawn("circle"), drawn("rect")]],
    ["make it red and bigger", [{ do: "recolor", target: it_, color: PALETTE.red }, { do: "scale", target: it_, by: 1.25 }]],
    ["move it left and up", [{ do: "move", target: it_, direction: "left" }, { do: "move", target: it_, direction: "up" }]],
    ["draw a star, then write hello and goodbye", [drawn("star"), { do: "write", text: "hello and goodbye" }]],
    ["make it black and white", [{ do: "adjust", what: "saturation", by: -100 }]],
    ["draw an arrow pointing up then make it blue and then duplicate it", [
      drawn("arrow", { direction: "up" }), { do: "recolor", target: it_, color: PALETTE.blue }, { do: "duplicate", target: it_ },
    ]],
  ])("%j", (text, want) => {
    expect(steps(text)).toEqual(want);
  });

  it("words to write are never cut at an “and”", () => {
    expect(steps("write salt and pepper")).toEqual([{ do: "write", text: "salt and pepper" }]);
    expect(steps("write hello and make it red")).toEqual([{ do: "write", text: "hello and make it red" }]);
  });

  it("more than five parts is no command", () => {
    expect(steps(Array(6).fill("move it left").join(" and "))).toBeNull();
  });
});

describe("never a guess: an unknown word is no match", () => {
  it.each([
    "draw",
    "draw a sparkly circle",
    "draw a horse",
    "draw a light blue circle",
    "draw a circle and a horse",
    "draw a circle and undo",
    "undo and draw a circle",
    "draw a circle pointing left",
    "make it sky",
    "move it banana pixels left",
    "move it",
    "delete",
    "rotate the circle",
    "tilt it banana degrees",
    "outline",
    "select the horse",
    "bring it",
    "write",
    "add text to the photo",
  ])("%j", (text) => {
    expect(matchVoiceCommand(text, palette)?.kind).not.toBe("canvas");
  });

  it.each(["don't draw a circle", "do not delete it", "don't write hello"])("%j is refused", (text) => {
    expect(resolveVoicePhrase([text], palette).kind).toBe("negated");
  });

  it("two guesses naming different shapes are offered", () => {
    expect(resolveVoicePhrase(["draw a circle", "draw a square"], palette)).toEqual({
      kind: "choose",
      options: ["Draw circle", "Draw square"],
    });
  });
});

describe("labels and help", () => {
  const phrases = [
    ...CANVAS_PATTERNS.flatMap((p) => p.say),
    "draw a small green arrow pointing down in the left",
    "make the text much bigger",
    "move the star right 20 pixels",
    "put the double arrow in the top",
    "write hi there",
    "tilt the circle 30 degrees to the left",
    "bring the star forward",
    "give the circle an outline",
    "make all the boxes much thinner",
    "fill every triangle with red",
    "remove the outline from the circle",
    "draw a circle and make it red and write hi there",
  ];
  it.each(phrases)("%j matches, and its label reads back as itself", (say) => {
    const m = matchVoiceCommand(say, palette);
    expect(m?.kind).toBe("canvas");
    const back = matchVoiceCommand(m!.label, palette);
    expect(back?.label).toBe(m!.label);
    expect(back?.kind === "canvas" && canvasSteps(back).map((s) => s.command)).toEqual(m!.kind === "canvas" && canvasSteps(m!).map((s) => s.command));
  });
});
