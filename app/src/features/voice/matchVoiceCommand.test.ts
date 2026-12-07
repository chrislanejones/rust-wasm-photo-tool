import { describe, expect, it } from "vitest";
import {
  matchVoiceCommand,
  suggestVoiceCommands,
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
    expect(normalizeTranscript("Um, can you zoom in?")).toBe("zoom in");
    expect(normalizeTranscript("Hey, please could you undo that")).toBe("undo that");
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

  it("a command's own name beats another command's keyword", () => {
    const real = [
      { id: "sub.draw.brush", label: "Create › Brush", keywords: ["brush", "paint"] },
      { id: "sub.draw.blur", label: "Create › Blur Brush", keywords: ["brush", "soften"] },
    ];
    expect(matchVoiceCommand("brush", real)).toMatchObject({ kind: "palette", id: "sub.draw.brush" });
    expect(matchVoiceCommand("blur brush", real)).toMatchObject({ kind: "palette", id: "sub.draw.blur" });
    // Two commands CALLED the same thing stay ambiguous.
    const twins = [...real, { id: "other.brush", label: "Edit › Brush", keywords: [] }];
    expect(matchVoiceCommand("brush", twins)).toBeNull();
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

// ── Phase 1 (docs/19-Voice-Commands.md) ─────────────────────────────────────
describe("known mis-hearings (1d)", () => {
  it.each([
    ["undue", "undo"],
    ["undo it", "undo"],
    ["read oh", "redo"],
    ["redo it", "redo"],
    ["zoom inn", "zoom-in"],
    ["room in", "zoom-in"],
    ["room out", "zoom-out"],
  ])("%j → %s", (said, want) => {
    expect(action(said)).toBe(want);
  });

  it("each alias is a phrase in the table, so the two-actions check guards it", () => {
    const all = Object.values(VOICE_PHRASES).flat();
    for (const a of ["undue", "read oh", "zoom inn", "room in", "room out"]) expect(all).toContain(a);
  });
});

describe("suggestions on a miss (1e): shown, never run", () => {
  it("'zoom' alone suggests Zoom in and Zoom out", () => {
    expect(matchVoiceCommand("zoom", PALETTE)).toBeNull();
    const s = suggestVoiceCommands("zoom", PALETTE);
    expect(s).toContain("Zoom in");
    expect(s).toContain("Zoom out");
  });

  it("a tool word suggests the tool", () => {
    expect(suggestVoiceCommands("brushes please", PALETTE)).toContain("Draw › Brush");
  });

  it("at most three, and nothing for words that share nothing", () => {
    expect(suggestVoiceCommands("theme mode light dark", PALETTE).length).toBeLessThanOrEqual(3);
    expect(suggestVoiceCommands("make it pop", PALETTE)).toEqual([]);
  });
});
