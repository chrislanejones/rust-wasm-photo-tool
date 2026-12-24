// Spoken edits to the photo and its layers (docs/19 Day 4), against the real
// palette, so no phrase here takes one a tool or panel already answers to.
import { describe, expect, it } from "vitest";
import { buildPaletteCommands } from "@/features/commandPalette";
import { matchVoiceCommand, voiceVocabulary } from "./matchVoiceCommand";
import { normalizeTranscript } from "./normalizeTranscript";
import { LAYER_PATTERNS, PHOTO_PATTERNS } from "./voicePhoto";

const palette = buildPaletteCommands({
  photoCount: 3,
  onlineFeatures: false,
  prefs: { rulers: false, grid: false, theme: "system", set: () => {} },
  actions: { undo: () => {}, redo: () => {} },
  promptRoute: () => {},
});
const match = (text: string) => matchVoiceCommand(text, palette);
const said = (text: string) => {
  const m = match(text);
  return m?.kind === "canvas" ? m.command : null;
};
const adjust = (what: string, by: number) => ({ do: "adjust", what, by });
const layer = (act: string, value?: number) => ({ do: "layer", act, ...(value !== undefined && { value }) });

describe("the photo", () => {
  it.each([
    ["make it brighter", adjust("brightness", 15)],
    ["make the photo a little darker", adjust("brightness", -8)],
    ["make it a lot brighter", adjust("brightness", 30)],
    ["brighten the photo", adjust("brightness", 15)],
    ["more contrast", adjust("contrast", 20)],
    ["add more contrast", adjust("contrast", 20)],
    ["less saturation", adjust("saturation", -30)],
    ["make it more colorful", adjust("saturation", 30)],
    ["increase the brightness by twenty percent", adjust("brightness", 20)],
    ["turn the contrast down", adjust("contrast", -20)],
    ["brighten the shadows", adjust("shadows", 25)],
    // The Highlights slider recovers as it rises.
    ["recover the highlights", adjust("highlights", 25)],
    ["highlights up 10", adjust("highlights", -10)],
    ["sharpen the photo", adjust("sharpen", 30)],
    ["convert the photo to black and white", adjust("saturation", -100)],
    ["fix the photo", { do: "auto" }],
    ["apply the vivid preset", { do: "preset", name: "Vivid" }],
  ])("%j", (text, want) => {
    expect(said(text)).toEqual(want);
  });

  it.each(["contrast", "brightness", "make it dark", "less blur", "increase contrast by banana", "opacity up 20", "vivid", "blur", "sharpen"])(
    "%j is not one of these",
    (text) => {
      expect(said(text)).toBeNull();
    },
  );
});

describe("layers", () => {
  it.each([
    ["add a layer", layer("add")],
    ["new layer", layer("add")],
    ["duplicate this layer", layer("duplicate")],
    ["hide the layer", layer("hide")],
    ["show all layers", layer("show-all")],
    ["merge this layer down", layer("merge")],
    ["move the layer up", layer("up")],
    ["set layer opacity to fifty percent", layer("opacity", 50)],
    ["select the layer below", layer("pick-below")],
    ["delete this layer", layer("delete")],
  ])("%j", (text, want) => {
    expect(said(text)).toEqual(want);
  });
  it("an opacity past 100 is no command", () => {
    expect(said("layer opacity 150")).toBeNull();
  });
});

it.each([...PHOTO_PATTERNS, ...LAYER_PATTERNS].flatMap((p) => p.say))("%j matches, and its label reads back as itself", (text) => {
  const m = match(text);
  expect(m?.kind).toBe("canvas");
  expect(match(m!.label)).toEqual(m);
});

it("the recognizer's word list keeps every tool under its cap; only synonyms are cut", () => {
  const list = voiceVocabulary(palette);
  expect(list.length).toBeLessThanOrEqual(200);
  const tools = palette.map((c) => normalizeTranscript((c.label.split("›").pop() ?? "").replace(/…/g, ""))).filter(Boolean);
  expect(list).toEqual(expect.arrayContaining(["draw a circle", "black and white", "flip horizontally", ...tools]));
});
