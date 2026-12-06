// @vitest-environment jsdom
//
// Typed voice commands end to end (docs/19 Phase II §5–§8): heard → matched →
// the SAME setter or bridge call the panel and the keyboard use → the bubble
// says what changed. Plus: help, confirmation for a marked command, and the
// user's own phrases.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setPaletteActions } from "@/features/commandPalette";
import { defaultToolSettings } from "@/lib/defaultToolSettings";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useToolStore } from "@/stores/useToolStore";
import { useUIStore } from "@/stores/useUIStore";
import { VoiceController } from "./VoiceHost";
import { VOICE_COMMAND_IDS, runVoiceCommand } from "./voiceActions";
import {
  VOICE_ALIASES_KEY,
  addVoiceAlias,
  removeVoiceAlias,
  resetVoiceAliases,
  sanitizeAliases,
  useVoiceAliasStore,
  validateVoiceAlias,
} from "./voiceAliases";
import { VOICE_FEATURES } from "./voiceCommands.feature";
import { resolveVoiceCapability } from "./voicePolicy";
import { setVoicePreference, toggleVoice, useVoiceStore } from "./voiceStore";
import { FakeRecognition, lastFake, resetFake } from "./voiceTestKit";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

// One command marked as needing a yes, to prove the mark is honoured: none of
// the shipped typed commands is destructive or transmitting.
vi.mock("./voiceCommands.feature", async (orig) => {
  const real = await orig<typeof import("./voiceCommands.feature")>();
  return {
    ...real,
    VOICE_FEATURES: real.VOICE_FEATURES.map((f) =>
      f.id === "voice.zoom-reset" ? { ...f, voice: { ...f.voice!, confirm: "destructive" as const } } : f,
    ),
  };
});

const calls = { undo: vi.fn(), redo: vi.fn(), zoomReset: vi.fn(), nextPhoto: vi.fn(), prevPhoto: vi.fn(), toggleCompare: vi.fn() };
const bubble = () => screen.queryByTestId("voice-bubble");
const settings = () => useToolStore.getState().toolSettings;

function mount() {
  return render(
    <TooltipProvider>
      <VoiceController compact={false} recognition={FakeRecognition} />
    </TooltipProvider>,
  );
}
function say(text: string, alts: string[] = []) {
  act(() => toggleVoice());
  lastFake().say(text, alts);
  lastFake().end();
}
const openBrush = () => useToolStore.setState({ activeTool: "brush", brushMode: "paint" });
const photos = (n: number) =>
  useGalleryStore.setState({
    photos: Array.from({ length: n }, (_, i) => ({ id: `p${i}` })) as never,
    activePhotoId: n ? "p0" : null,
  });

beforeEach(() => {
  resetFake();
  localStorage.clear();
  Object.values(calls).forEach((c) => c.mockReset());
  setPaletteActions({ ...calls, zoomIn: vi.fn(), zoomOut: vi.fn() });
  setVoicePreference("browser");
  useUIStore.setState({ onlineFeaturesEnabled: true, aiComposerOpen: false });
  useVoiceStore.setState({ status: "idle", bubble: { kind: "hidden" }, toggle: null });
  useVoiceAliasStore.setState({ aliases: [], unsaved: false });
  useToolStore.setState({ activeTool: "compress", toolSettings: { ...defaultToolSettings } });
  photos(2);
});
afterEach(() => {
  setPaletteActions(null);
  vi.useRealTimers();
  photos(0);
});

describe("brush settings", () => {
  it("'brush size 40 pixels' sets it through the tool store, and says before → after", () => {
    openBrush();
    mount();
    say("Brush size 40 pixels");
    expect(settings().brushSize).toBe(40);
    expect(bubble()?.textContent).toContain("Brush size");
    expect(bubble()?.textContent).toContain(`${defaultToolSettings.brushSize} px → 40 px`);
  });

  it("opacity and hardness, with spoken numbers and percent", () => {
    openBrush();
    mount();
    say("opacity fifty percent");
    expect(settings().brushOpacity).toBe(50);
    say("Hardness 75%");
    expect(settings().brushHardness).toBe(75);
  });

  it("with no brush open it asks which, and changes nothing", () => {
    mount();
    say("opacity 50 percent");
    expect(settings().brushOpacity).toBe(defaultToolSettings.brushOpacity);
    expect(bubble()?.textContent).toMatch(/Which opacity\? Open the Brush first/);
  });

  it("an out-of-range value changes nothing and says the range", () => {
    openBrush();
    mount();
    say("brush size 400");
    expect(settings().brushSize).toBe(defaultToolSettings.brushSize);
    expect(bubble()?.textContent).toContain("Brush size goes from 1 px to 50 px");
  });

  it("the bounds are checked again at run time, whatever the caller passed", () => {
    openBrush();
    const ctx = { actions: null, capability: resolveVoiceCapability({ preference: "browser", online: true, ai: true, recognizer: true, localPack: "available" }) };
    expect(runVoiceCommand("voice.brush-size", 400, ctx).ok).toBe(false);
    expect(runVoiceCommand("voice.brush-size", 2.5, ctx).ok).toBe(false);
    expect(runVoiceCommand("voice.brush-size", undefined, ctx).ok).toBe(false);
    expect(runVoiceCommand("voice.not-a-command", 1, ctx).ok).toBe(false);
    expect(settings().brushSize).toBe(defaultToolSettings.brushSize);
  });
});

describe("history and navigation go through the action bridge", () => {
  it("'undo twice' presses the same undo twice, in order", async () => {
    mount();
    say("undo twice");
    await act(async () => {});
    expect(calls.undo).toHaveBeenCalledTimes(2);
    expect(bubble()?.textContent).toContain("up to 2 steps");
  });

  it("a repeat stops if the photo changes under it", async () => {
    let release = () => {};
    calls.undo.mockImplementationOnce(() => new Promise<void>((r) => (release = r)));
    mount();
    say("undo 3 times");
    expect(calls.undo).toHaveBeenCalledTimes(1);
    useGalleryStore.setState({ activePhotoId: "p1" });
    release();
    await act(async () => {});
    expect(calls.undo).toHaveBeenCalledTimes(1);
  });

  it("next / previous photo, compare", () => {
    mount();
    say("next photo");
    expect(calls.nextPhoto).toHaveBeenCalledOnce();
    say("previous photo");
    expect(calls.prevPhoto).toHaveBeenCalledOnce();
    say("compare changes");
    expect(calls.toggleCompare).toHaveBeenCalledOnce();
  });

  it("'next photo' with one photo does nothing and says why", () => {
    photos(1);
    mount();
    say("next photo");
    expect(calls.nextPhoto).not.toHaveBeenCalled();
    expect(bubble()?.textContent).toContain("only one photo");
  });
});

describe("'disable AI'", () => {
  it("turns online features off, which also ends browser recognition; nothing turns it back on", () => {
    mount();
    say("disable AI");
    expect(useUIStore.getState().onlineFeaturesEnabled).toBe(false);
    // Browser recognition needs online features: the next press is refused.
    resetFake();
    act(() => toggleVoice());
    expect(lastFake()).toBeUndefined();
    expect(useUIStore.getState().onlineFeaturesEnabled).toBe(false);
  });

  it("respects the New dialog's AI-prompt lock", () => {
    useUIStore.setState({ aiComposerOpen: true });
    mount();
    say("go offline");
    expect(useUIStore.getState().onlineFeaturesEnabled).toBe(true);
    expect(bubble()?.textContent).toMatch(/Locked/);
  });

  it("no phrase turns AI or online features on", () => {
    useUIStore.setState({ onlineFeaturesEnabled: true });
    for (const f of VOICE_FEATURES) for (const a of f.voice?.aliases ?? []) expect(a).not.toMatch(/\b(enable|turn on|go online)\b/);
  });
});

describe("'what can I say?'", () => {
  it("shows examples for the open tool and runs nothing", () => {
    openBrush();
    mount();
    say("What can I say?");
    expect(bubble()?.getAttribute("data-kind")).toBe("help");
    expect(bubble()?.textContent).toContain("Brush size");
    expect(bubble()?.textContent).toContain("Undo twice");
    expect(screen.getByTestId("voice-live").textContent).toMatch(/^You can say:/);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(bubble()).toBeNull();
  });

  it("without the brush open it does not offer brush commands", () => {
    mount();
    say("help");
    expect(bubble()?.textContent).not.toContain("Brush size");
  });
});

describe("a command marked as needing a yes", () => {
  it("asks with its effect, and runs once on Enter", () => {
    mount();
    say("reset zoom");
    expect(calls.zoomReset).not.toHaveBeenCalled();
    expect(bubble()?.textContent).toMatch(/Reset zoom\?.*can't be undone.*Say yes or press Enter/);
    fireEvent.keyDown(window, { key: "Enter" });
    expect(calls.zoomReset).toHaveBeenCalledOnce();
  });

  it("is cancelled if the photo changed while the question was up", () => {
    mount();
    say("reset zoom");
    useGalleryStore.setState({ activePhotoId: "p1" });
    fireEvent.keyDown(window, { key: "Enter" });
    expect(calls.zoomReset).not.toHaveBeenCalled();
    expect(bubble()?.textContent).toMatch(/cancelled: the photo or tool changed/);
  });

  it("is cancelled if the tool changed", () => {
    mount();
    say("reset zoom");
    useToolStore.setState({ activeSubTool: "create/brush" });
    fireEvent.keyDown(window, { key: "Enter" });
    expect(calls.zoomReset).not.toHaveBeenCalled();
  });

  it("is dropped, unanswered, when a switch no longer allows voice", () => {
    mount();
    say("reset zoom");
    act(() => {
      // Braces: the persisted store's setter returns its write, and act
      // would wait on it.
      useUIStore.getState().setOnlineFeaturesEnabled(false);
    });
    fireEvent.keyDown(window, { key: "Enter" });
    expect(calls.zoomReset).not.toHaveBeenCalled();
  });

  it("a saved phrase for it asks too: a custom phrase cannot skip the question", () => {
    expect(addVoiceAlias("snap back", "voice.zoom-reset", undefined)).toBeNull();
    mount();
    say("snap back");
    expect(calls.zoomReset).not.toHaveBeenCalled();
    expect(bubble()?.getAttribute("data-kind")).toBe("confirm");
  });
});

describe("your own phrases", () => {
  it("add → say → the command runs with the saved value; survives a reload", () => {
    expect(addVoiceAlias("Big brush!", "voice.brush-size", 45)).toBeNull();
    expect(JSON.parse(localStorage.getItem(VOICE_ALIASES_KEY)!)).toEqual([{ phrase: "big brush", commandId: "voice.brush-size", value: 45 }]);
    expect(sanitizeAliases(JSON.parse(localStorage.getItem(VOICE_ALIASES_KEY)!))).toHaveLength(1);
    openBrush();
    mount();
    say("big brush");
    expect(settings().brushSize).toBe(45);
  });

  it("refuses a built-in phrase, a tool's name, an answer word, a duplicate and a bad value", () => {
    const palette = [{ id: "sub.create.brush", label: "Create › Brush", keywords: ["paint"] }];
    const check = (p: string, id = "voice.brush-size", v: number | undefined = 10) => validateVoiceAlias(p, id, v, useVoiceAliasStore.getState().aliases, palette);
    expect(check("undo")).toBe("reserved");
    expect(check("brush size 20")).toBe("reserved");
    expect(check("paint")).toBe("reserved");
    expect(check("yes")).toBe("reserved");
    expect(check("   ")).toBe("empty");
    expect(check("x".repeat(61))).toBe("too-long");
    expect(check("thick", "voice.brush-size", 500)).toBe("bad-value");
    // A command that takes a number needs one.
    expect(validateVoiceAlias("thick", "voice.brush-size", undefined, [], palette)).toBe("bad-value");
    expect(check("thick", "voice.nope")).toBe("unknown-command");
    expect(check("thick")).toBeNull();
    addVoiceAlias("thick", "voice.brush-size", 10);
    expect(check("Thick")).toBe("duplicate");
  });

  it("remove and reset", () => {
    addVoiceAlias("thick", "voice.brush-size", 10);
    addVoiceAlias("thin", "voice.brush-size", 2);
    removeVoiceAlias("thick");
    expect(useVoiceAliasStore.getState().aliases.map((a) => a.phrase)).toEqual(["thin"]);
    resetVoiceAliases();
    expect(useVoiceAliasStore.getState().aliases).toEqual([]);
    expect(localStorage.getItem(VOICE_ALIASES_KEY)).toBeNull();
  });

  it("what storage holds is data: anything that is not a sound entry is dropped", () => {
    const stored = [
      { phrase: "thick", commandId: "voice.brush-size", value: 10, run: "alert(1)", extra: true },
      { phrase: "thick", commandId: "voice.brush-size", value: 12 },
      { phrase: "Undo", commandId: "voice.go-offline" },
      { phrase: "undo", commandId: "voice.go-offline" },
      { phrase: "huge", commandId: "voice.brush-size", value: 9000 },
      { phrase: "gone", commandId: "voice.removed" },
      { phrase: 7, commandId: "voice.help" },
      "javascript:alert(1)",
      null,
    ];
    expect(sanitizeAliases(stored)).toEqual([{ phrase: "thick", commandId: "voice.brush-size", value: 10 }]);
    expect(sanitizeAliases("nope")).toEqual([]);
  });

  it("a storage failure keeps the phrase for this tab and says so", () => {
    const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    try {
      expect(addVoiceAlias("thick", "voice.brush-size", 10)).toBeNull();
      expect(useVoiceAliasStore.getState()).toMatchObject({ unsaved: true, aliases: [{ phrase: "thick" }] });
    } finally {
      set.mockRestore();
    }
  });
});

it("nothing about what was said is written to storage", () => {
  openBrush();
  mount();
  say("brush size 40");
  say("make it pop");
  const stored = Object.keys(localStorage).map((k) => `${k}=${localStorage.getItem(k)}`).join("\n");
  expect(stored).not.toMatch(/brush size 40|make it pop/i);
});

it("every sayable definition has a handler, and every handler a definition", async () => {
  const real = await vi.importActual<typeof import("./voiceCommands.feature")>("./voiceCommands.feature");
  const sayable = real.VOICE_FEATURES.filter((f) => f.voice).map((f) => f.id).sort();
  expect([...VOICE_COMMAND_IDS].sort()).toEqual(sayable);
});
