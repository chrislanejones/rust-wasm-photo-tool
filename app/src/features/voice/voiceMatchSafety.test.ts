// Voice recovery, day 1 (docs/19, "Day 1"): everyday phrasings of commands
// that already exist, and the phrases that must run NOTHING.
//
// Said to the REAL palette (every entry commands.ts builds), so a new alias
// that collides with a palette label or keyword shows up here, beside
// voicePaletteAudit.test.ts, which still says every label.
import { describe, expect, it } from "vitest";
import { buildPaletteCommands } from "@/features/commandPalette";
import {
  matchVoiceCommand,
  resolveVoicePhrase,
  VOICE_ACTION_LABEL,
  type VoiceMatch,
} from "./matchVoiceCommand";

const palette = buildPaletteCommands({
  photoCount: 3,
  // AI and online features OFF: everything here is a local command.
  onlineFeatures: false,
  prefs: { rulers: false, grid: false, theme: "system", set: () => {} },
  actions: { undo: () => {}, redo: () => {} },
  promptRoute: () => {},
});

const key = (m: VoiceMatch | null) =>
  !m
    ? null
    : m.kind === "action"
      ? m.action
      : m.kind === "palette"
        ? `palette:${m.id}`
        : m.kind === "number"
          ? `${m.command}=${m.value}`
          : m.label;

const said = (text: string | string[]) => key(matchVoiceCommand(text, palette));

describe("everyday phrasings reach the command that already exists", () => {
  it.each([
    ["zoom in", "zoom-in"],
    ["could you zoom in please", "zoom-in"],
    ["zoom in for me", "zoom-in"],
    ["open up the gallery", "panel-gallery"],
    ["show me the gallery", "panel-gallery"],
    ["bring up the gallery", "panel-gallery"],
    ["undo what I just did", "undo"],
    ["undo the last thing", "undo"],
    ["change to dark mode", "theme-dark"],
    ["switch to light mode", "theme-light"],
    ["go to the crop tool", "palette:sub.edit.crop"],
    ["crop", "palette:sub.edit.crop"],
    ["batch crop", "palette:sub.batch.crop"],
    ["use the text tool", "palette:sub.create.text"],
    ["batch text", "palette:sub.batch.text"],
    ["change brush size to twenty", "brush-size=20"],
    ["set the brush size to 20 pixels", "brush-size=20"],
    ["make the brush size twenty", "brush-size=20"],
    ["turn opacity down to fifty", "opacity=50"],
    ["turn the opacity up to 80 percent", "opacity=80"],
    ["opacity down to 50", "opacity=50"],
    ["opacity to 50", "opacity=50"],
    ["opacity 50", "opacity=50"],
    ["rotate the picture left", "rotate=-90"],
    ["rotate it right", "rotate=90"],
    ["show me my layers", "palette:sub.edit.resize-layer"],
  ])("%j → %s", (text, want) => {
    expect(said(text)).toBe(want);
  });
});

describe("phrases that must run nothing", () => {
  it.each([
    // Negated: never strip the "don't".
    "don't undo",
    "do not undo",
    "not zoom in",
    "never mind zoom in",
    "dont zoom in",
    // Too little to act on.
    "zoom",
    "brush size",
    "opacity",
    "turn opacity down",
    // "up"/"down" without "to" is a step by an amount, which nothing does.
    "opacity down 20",
    "turn opacity down 20",
    "zoom up 50",
    "size down 5",
    // Day 2: "make the brush bigger" now has a bounded step (Ctrl+]), and
    // voiceDay2.test.ts covers it. "make it bigger" and "make it black and
    // white" are canvas edits since Days 3 and 4 (voiceCanvas.test.ts,
    // voicePhoto.test.ts).
    // Two commands in one breath: only canvas edits chain (Day 4), and only
    // when every part is one. Export may end them, never start or follow a
    // command that isn't one (voiceSize.test.ts).
    "undo and zoom in",
    "draw a circle and undo",
    "undo and export it",
    "export it and make it brighter",
    // A command name buried in a sentence is not that command.
    "i want to zoom in later maybe",
  ])("%j runs nothing", (text) => {
    expect(said(text)).toBeNull();
  });

  it("a disabled command matches but is marked disabled (the host refuses to run it)", () => {
    const withExportOff = palette.map((c) => (c.id === "action.export" ? { ...c, disabled: true } : c));
    const m = matchVoiceCommand("export photo", withExportOff);
    // The starter phrase "export photo" is the export action; the palette's own
    // label reaches the palette entry, which the host checks again at run time.
    expect(m && (m.kind === "action" ? m.action : m.kind === "palette" ? m.disabled : null)).toBeTruthy();
  });
});

describe("the recognizer's guesses that disagree are asked, never guessed", () => {
  it("two alternatives naming different commands: no match, both offered", () => {
    expect(said(["undo", "redo"])).toBeNull();
    const r = resolveVoicePhrase(["undo", "redo"], palette);
    expect(r.kind).toBe("choose");
    if (r.kind === "choose") expect(r.options).toEqual(["Undo", "Redo"]);
  });

  it("two alternatives with different numbers: no match, both offered", () => {
    expect(said(["opacity fifty", "opacity fifteen"])).toBeNull();
    const r = resolveVoicePhrase(["opacity fifty", "opacity fifteen"], palette);
    expect(r.kind === "choose" && r.options).toEqual(["Opacity 50 %", "Opacity 15 %"]);
  });

  it("alternatives that agree (a mis-hearing of the same command) still match", () => {
    expect(said(["room in", "zoom in", "zoomin"])).toBe("zoom-in");
    expect(said(["zoomin", "zoom in"])).toBe("zoom-in");
  });

  it("every offered choice, said back, reaches exactly that command", () => {
    const r = resolveVoicePhrase(["opacity fifty", "opacity fifteen", "undo"], palette);
    expect(r.kind).toBe("choose");
    if (r.kind !== "choose") return;
    expect(r.options.map((o) => said(o))).toEqual(["opacity=50", "opacity=15", "undo"]);
  });
});

describe("resolveVoicePhrase: what the bubble is told", () => {
  it("a negated phrase says so and offers nothing to click", () => {
    const r = resolveVoicePhrase(["don't undo"], palette);
    expect(r).toEqual({ kind: "negated" });
  });

  it("a miss carries suggestions (shown, never run)", () => {
    const r = resolveVoicePhrase(["zoom"], palette);
    expect(r.kind).toBe("none");
    if (r.kind === "none") expect(r.suggestions).toEqual(expect.arrayContaining(["Zoom in", "Zoom out"]));
  });

  it("a match is a match", () => {
    expect(resolveVoicePhrase(["zoom in please"], palette)).toMatchObject({ kind: "match", match: { action: "zoom-in" } });
  });
});

describe("every bubble label reads back as its own command", () => {
  // A "Try:" chip or a "pick one" option sends its label back through the
  // matcher; a label that doesn't match itself is a dead button.
  it.each(Object.entries(VOICE_ACTION_LABEL))("%s: %j", (action, label) => {
    const m = matchVoiceCommand(label);
    expect(m && m.kind === "action" ? m.action : null).toBe(action);
  });
});
