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

// ── Typed commands (docs/19 Phase II §5) ─────────────────────────────────────
import { isReservedVoicePhrase } from "./matchVoiceCommand";

describe("spoken numbers and units become one spelling", () => {
  it.each([
    ["Brush size forty pixels", "brush size 40 pixels"],
    ["brush size 40px", "brush size 40 pixels"],
    ["Opacity 50%", "opacity 50 percent"],
    ["opacity fifty percent", "opacity 50 percent"],
    ["zoom to two hundred percent", "zoom to 200 percent"],
    ["one hundred and twenty five", "125"],
    ["a hundred", "100"],
    ["undo twice", "undo 2 times"],
    ["undo three times", "undo 3 times"],
    ["twenty-five", "25"],
    // "to" and "for" stay words: they are not 2 and 4 here.
    ["go to tools", "go to tools"],
    ["zoom to fit", "zoom to fit"],
  ])("%s → %s", (said, normal) => {
    expect(normalizeTranscript(said)).toBe(normal);
  });
});

describe("typed commands: a whole phrase, one number, inside the bounds", () => {
  it.each([
    ["brush size 40 pixels", "voice.brush-size", 40],
    ["Brush size forty", "voice.brush-size", 40],
    ["set brush size to 12", "voice.brush-size", 12],
    ["opacity 50 percent", "voice.brush-opacity", 50],
    ["Opacity 50%", "voice.brush-opacity", 50],
    ["hardness seventy five percent", "voice.brush-hardness", 75],
    ["undo twice", "action.undo", 2],
    ["undo 3 times", "action.undo", 3],
    ["redo twice", "action.redo", 2],
  ])("%s", (said, id, value) => {
    expect(matchVoiceCommand(said, PALETTE)).toMatchObject({ kind: "command", id, value });
  });

  it.each([
    ["next photo", "voice.next-photo"],
    ["previous photo", "voice.prev-photo"],
    ["fit image", "voice.zoom-reset"],
    ["zoom to one hundred percent", "voice.zoom-reset"],
    ["compare changes", "voice.compare"],
    ["show original", "voice.compare"],
    ["disable AI", "voice.go-offline"],
    ["What can I say?", "voice.help"],
  ])("%s", (said, id) => {
    const m = matchVoiceCommand(said, PALETTE);
    expect(m).toMatchObject({ kind: "command", id });
    expect((m as { value?: number }).value).toBeUndefined();
  });

  it("an out-of-range value is refused, not clamped, and says the range", () => {
    for (const said of ["brush size 400", "brush size 0", "opacity 0 percent", "hardness 101", "undo 50 times"]) {
      expect(matchVoiceCommand(said, PALETTE), said).toMatchObject({ kind: "invalid" });
    }
    expect(matchVoiceCommand("brush size 400")).toMatchObject({ message: "Brush size goes from 1 px to 50 px" });
  });

  it("a later guess inside the bounds beats an earlier one outside them", () => {
    expect(matchVoiceCommand(["brush size 400", "brush size 40"])).toMatchObject({ kind: "command", value: 40 });
  });

  it("a partial or padded phrase is not a command", () => {
    for (const said of ["brush size", "brush size big", "brush size 40 and opacity 50", "make brush size 40 quickly", "opacity", "zoom to 200 percent"]) {
      const m = matchVoiceCommand(said);
      expect(m?.kind === "command" || m?.kind === "invalid", said).toBe(false);
    }
  });

  it("the wrong unit is not this command", () => {
    expect(matchVoiceCommand("brush size 40 percent")).toBeNull();
    expect(matchVoiceCommand("opacity 50 pixels")).toBeNull();
  });

  it("plain undo is still the starter action; the starter table wins", () => {
    expect(matchVoiceCommand("undo")).toMatchObject({ kind: "action", action: "undo" });
  });
});

describe("a phrase the user saved", () => {
  const custom = [{ phrase: "big brush", commandId: "voice.brush-size", value: 45 }];
  it("runs its command with its saved value", () => {
    expect(matchVoiceCommand("Big brush, please", [], custom)).toMatchObject({ kind: "command", id: "voice.brush-size", value: 45 });
  });
  it("never takes over a built-in phrase", () => {
    const hijack = [{ phrase: "undo", commandId: "voice.go-offline" }];
    expect(matchVoiceCommand("undo", [], hijack)).toMatchObject({ kind: "action", action: "undo" });
    expect(isReservedVoicePhrase("undo")).toBe(true);
    expect(isReservedVoicePhrase("Brush size 20")).toBe(true);
    expect(isReservedVoicePhrase("big brush")).toBe(false);
  });
  it("is ignored when its value is no longer inside the bounds, or its command is gone", () => {
    expect(matchVoiceCommand("big brush", [], [{ phrase: "big brush", commandId: "voice.brush-size", value: 500 }])).toBeNull();
    expect(matchVoiceCommand("big brush", [], [{ phrase: "big brush", commandId: "voice.nope" }])).toBeNull();
  });
  it("two saved commands for one phrase is not a match", () => {
    const two = [...custom, { phrase: "big brush", commandId: "voice.brush-opacity", value: 10 }];
    expect(matchVoiceCommand("big brush", [], two)).toBeNull();
  });
});
