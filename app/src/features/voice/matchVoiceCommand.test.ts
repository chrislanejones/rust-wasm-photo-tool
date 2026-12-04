import { describe, expect, it } from "vitest";
import {
  matchVoiceCommand,
  normalizeTranscript,
  VOICE_PHRASES,
  type VoicePaletteEntry,
} from "./matchVoiceCommand";

const PALETTE: VoicePaletteEntry[] = [
  { id: "sub.draw.brush", label: "Draw › Brush", keywords: ["paint", "pen"] },
  { id: "sub.transform.crop", label: "Transform › Crop", keywords: ["trim"] },
  { id: "settings.theme-dark", label: "Theme: Dark", keywords: ["dark mode", "appearance", "theme"] },
  { id: "settings.theme-light", label: "Theme: Light", keywords: ["light mode", "appearance", "theme"] },
  { id: "action.export", label: "Export Photo…", keywords: ["download", "save", "export"], disabled: true },
];

const action = (said: string | string[]) => {
  const m = matchVoiceCommand(said, PALETTE);
  return m?.kind === "action" ? m.action : m?.kind === "palette" ? `palette:${m.id}` : null;
};

describe("normalizeTranscript", () => {
  it("drops case, punctuation, filler and polite openers", () => {
    expect(normalizeTranscript("Zoom in, please!")).toBe("zoom in");
    expect(normalizeTranscript("Can you open the Gallery?")).toBe("open gallery");
    expect(normalizeTranscript("  um  UNDO  ")).toBe("undo");
    expect(normalizeTranscript("Could you, uh, go to tools")).toBe("go to tools");
  });
});

describe("the fixed phrases", () => {
  it.each([
    ["undo", "undo"],
    ["Undo that.", "undo"],
    ["redo", "redo"],
    ["zoom in", "zoom-in"],
    ["Zoom in please", "zoom-in"],
    ["zoom out", "zoom-out"],
    ["tools", "panel-tools"],
    ["open the gallery", "panel-gallery"],
    ["show photos", "panel-gallery"],
    ["go to review", "panel-review"],
    ["history", "panel-review"],
    ["new", "new"],
    ["import photos", "new"],
    ["export", "export"],
    ["download", "export"],
    ["open settings", "settings"],
    ["dark mode", "theme-dark"],
    ["light mode", "theme-light"],
    ["show grid", "grid-show"],
    ["hide the grid", "grid-hide"],
    ["rulers off", "rulers-hide"],
  ])("%j → %s", (said, want) => {
    expect(action(said)).toBe(want);
  });

  it("no phrase is claimed by two actions (the table would throw on load)", () => {
    const seen = new Map<string, string>();
    for (const [a, phrases] of Object.entries(VOICE_PHRASES)) {
      for (const p of phrases) {
        const k = normalizeTranscript(p);
        expect(seen.get(k) ?? a, `"${p}"`).toBe(a);
        seen.set(k, a);
      }
    }
  });
});

describe("the palette fallback", () => {
  it("finds a tool by the name after ›, by keyword, and after a lead verb", () => {
    expect(action("brush")).toBe("palette:sub.draw.brush");
    expect(action("use the brush")).toBe("palette:sub.draw.brush");
    expect(action("crop")).toBe("palette:sub.transform.crop");
    expect(action("trim")).toBe("palette:sub.transform.crop");
  });

  it("reports a disabled entry as matched-but-disabled, so it can say why", () => {
    const batch = [{ id: "group.batch", label: "Batch", keywords: [], disabled: true }];
    expect(matchVoiceCommand("batch", batch)).toEqual({
      kind: "palette",
      id: "group.batch",
      label: "Batch",
      disabled: true,
    });
  });

  it("never picks one of two — a word two commands share is no match", () => {
    expect(action("theme")).toBeNull();
    expect(action("appearance")).toBeNull();
  });
});

describe("no match", () => {
  it.each(["", "   ", "make it pop", "zoom", "undo undo", "brushes", "the", "please"])(
    "%j is nothing",
    (said) => expect(action(said)).toBeNull(),
  );
});

describe("alternatives", () => {
  it("uses the first of the recognizer's guesses that names a command", () => {
    expect(action(["room in", "zoom in"])).toBe("zoom-in");
    expect(action(["make it pop", "gallery"])).toBe("panel-gallery");
    expect(action(["nope", "nah"])).toBeNull();
  });
});
