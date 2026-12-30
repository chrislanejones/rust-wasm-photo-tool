// Spoken crop, resize, quality and export (docs/19 Day 5), against the real
// palette, so no phrase here takes one a tool or panel already answers to.
import { describe, expect, it } from "vitest";
import { buildPaletteCommands } from "@/features/commandPalette";
import { editsIn, matchVoiceCommand, resolveVoicePhrase } from "./matchVoiceCommand";
import { canvasSteps } from "./voiceCanvas";
import { parseSize, SIZE_PATTERNS } from "./voiceSize";

const palette = buildPaletteCommands({
  photoCount: 3,
  onlineFeatures: false,
  prefs: { rulers: false, grid: false, theme: "system", set: () => {} },
  actions: { undo: () => {}, redo: () => {} },
  project: { save: () => {}, open: () => {}, savePsd: () => {}, openPsd: () => {} },
  promptRoute: () => {},
});
const match = (text: string) => matchVoiceCommand(text, palette);
const said = (text: string) => {
  const m = match(text);
  return m?.kind === "canvas" ? canvasSteps(m).map((s) => s.command) : null;
};
const ratio = (w: number, h: number, keep = "center") => ({ do: "crop", ratio: [w, h], keep });
const cut = (side: string, by: number, unit = "pixels") => ({ do: "crop-side", side, by, unit });
const size = (to: object, it?: true) => ({ do: "resize", to, ...(it && { it }) });

describe("parseSize", () => {
  it.each([
    ["1920", 1920], ["ten eighty", 1080], ["nineteen twenty", 1920], ["twenty five sixty", 2560],
    ["two thousand forty eight", 2048], ["one thousand", 1000], ["one thousand and twenty", 1020],
    ["nineteen hundred", 1900], ["eight hundred", 800], ["twenty five", 25], ["four thousand", 4000],
  ])("%j is %i", (text, n) => expect(parseSize(text)).toBe(n));
  it.each(["banana", "1920 banana", "19 20", "five twenty banana", ""])("%j is not one", (text) => expect(parseSize(text)).toBeNull());
});

describe("crop", () => {
  it.each([
    ["crop to a square", ratio(1, 1)],
    ["crop it square", ratio(1, 1)],
    ["make the photo square", ratio(1, 1)],
    ["crop to 16 by 9", ratio(16, 9)],
    ["crop the photo to sixteen by nine", ratio(16, 9)],
    ["crop to 16:9", ratio(16, 9)],
    ["crop this to 4x5", ratio(4, 5)],
    ["crop to a square from the top", ratio(1, 1, "top-center")],
    ["crop to 4 by 5 keeping the left side", ratio(4, 5, "middle-left")],
    ["crop to 800 by 600", { do: "crop", px: [800, 600], keep: "center" }],
    ["crop to 50 by 50 pixels", { do: "crop", px: [50, 50], keep: "center" }],
    ["crop 100 pixels off the left", cut("left", 100)],
    ["take ten percent off the bottom of the photo", cut("bottom", 10, "percent")],
    ["trim the top by 40 px", cut("top", 40)],
    ["trim the edges by 5%", cut("every", 5, "percent")],
    ["crop it", { do: "crop-box" }],
    ["apply the crop", { do: "crop-box" }],
  ])("%j", (text, want) => expect(said(text)).toEqual([want]));

  it.each([
    "crop to a circle", "crop to 50 by 50", "crop to 16", "crop to portrait", "crop 100 off the left",
    "trim the sides by 5 percent", "crop 100 percent off the top", "crop to 16 by banana", "make it square",
  ])("%j is not a crop", (text) => expect(said(text)).toBeNull());

  it("the tool's own name still opens the tool", () => {
    expect(match("crop")).toMatchObject({ kind: "palette", id: "sub.edit.crop" });
    expect(match("go to the crop tool")).toMatchObject({ kind: "palette", id: "sub.edit.crop" });
  });
});

describe("resize", () => {
  it.each([
    ["resize to 1920 wide", size({ w: 1920 })],
    ["resize the photo to 1,920 pixels wide", size({ w: 1920 })],
    ["make the photo ten eighty tall", size({ h: 1080 })],
    ["resize to a width of 1200", size({ w: 1200 })],
    ["scale the image down to 800 by 600", size({ w: 800, h: 600 })],
    ["resize to 1920x1080", size({ w: 1920, h: 1080 })],
    ["resize to 50%", size({ percent: 50 })],
    ["shrink the photo by 20 percent", size({ percent: 80 })],
    ["make the photo half the size", size({ percent: 50 })],
    ["make the picture twice as big", size({ percent: 200 })],
    ["resize it to 800 wide", size({ w: 800 }, true)],
  ])("%j", (text, want) => expect(said(text)).toEqual([want]));

  it.each(["resize to banana wide", "resize by 50 percent", "resize to 0 wide", "make the photo bigger", "set width to 1920 pixels", "shrink the photo by 100 percent"])(
    "%j is not a resize",
    (text) => expect(said(text)).toBeNull(),
  );

  it('"make it half the size" is still the shape\'s', () => {
    expect(said("make it half the size")).toMatchObject([{ do: "scale" }]);
  });

  it("a size with no side is a question, and both answers read back", () => {
    const r = resolveVoicePhrase(["resize to 1920"], palette);
    expect(r).toMatchObject({ kind: "choose", options: ["Resize to 1920 wide", "Resize to 1920 tall"] });
    expect(said("Resize to 1920 tall")).toEqual([size({ h: 1920 })]);
  });
});

describe("quality and export", () => {
  it("quality", () => {
    expect(said("quality 80")).toEqual([{ do: "quality", value: 80 }]);
    expect(said("set the quality to seventy percent")).toEqual([{ do: "quality", value: 70 }]);
  });
  it.each([
    ["export as webp", { format: "webp" }],
    ["save it as a jpeg", { format: "jpeg" }],
    ["convert the photo to PNG", { format: "png" }],
    ["export as JPEG at 80 percent quality", { format: "jpeg", quality: 80 }],
    ["export at 70% quality", { quality: 70 }],
    ["download as a jay peg with quality 60", { format: "jpeg", quality: 60 }],
  ])("%j", (text, want) => expect(match(text)).toMatchObject({ kind: "export", ...want }));

  it("plain “export” and “export as PSD” keep their own roads", () => {
    expect(match("export")).toMatchObject({ kind: "action", action: "export" });
    expect(match("save the photo")).toMatchObject({ kind: "action", action: "export" });
    expect(match("export as psd")).toMatchObject({ kind: "palette", id: "action.export-psd" });
  });
  it.each(["export as banana", "export at 80", "export to instagram", "undo and export as webp", "crop to a circle and export as webp", "export as webp and crop to a square", "crop to a square and export as webp and undo", "export as webp and undo"])(
    "%j runs nothing",
    (text) => expect(match(text)).toBeNull(),
  );
});

describe("edits, then export", () => {
  it.each([
    ["crop to a square and export as webp", 1, { format: "webp" }],
    ["crop to a square, resize to 1080 wide and save it as a jpeg at 80 percent quality", 2, { format: "jpeg", quality: 80 }],
    ["make it brighter and export it", 1, {}],
    ["make it black and white and then download it", 1, {}],
  ])("%j", (text, n, want) => {
    const m = match(text)!;
    expect(m).toMatchObject({ kind: "export", ...want });
    expect(editsIn(m)).toHaveLength(n);
    expect(match(m.label)).toEqual(m);
  });
  it("words to write are never cut at an export", () => {
    expect(said("write save and export as webp")).toEqual([{ do: "write", text: "save and export as webp" }]);
  });
});

it("crop and resize join with “and”, and with the other edits", () => {
  expect(said("crop to a square and resize to 1080 wide")).toEqual([ratio(1, 1), size({ w: 1080 })]);
  expect(said("make it brighter and crop to 16 by 9")).toMatchObject([{ do: "adjust" }, ratio(16, 9)]);
});

it("every example on the help sheet is one command, and its label reads back as it", () => {
  for (const say of SIZE_PATTERNS.flatMap((p) => p.say)) {
    const m = match(say);
    expect(m, say).toMatchObject({ kind: expect.stringMatching(/^(?:canvas|export)$/) });
    expect(match(m!.label), m!.label).toEqual(m);
  }
});
it.each(["crop to a square from the top left", "trim the top by 40 px", "trim the edges by 5%", "crop to 50 by 50 pixels", "resize it to 800 wide", "resize to 800 by 600", "export at 70% quality", "crop it"])(
  "the label of %j reads back",
  (text) => {
    const m = match(text)!;
    expect(match(m.label)).toEqual(m);
  },
);
