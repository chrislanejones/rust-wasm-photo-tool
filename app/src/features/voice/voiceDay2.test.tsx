// @vitest-environment jsdom
//
// Voice recovery, day 2 (docs/19, "Day 2"): the common commands, the Brush's
// and the Eraser's fields kept apart, edits run once through their owner's
// road, and the help sheet built from the same tables.
//
// The matcher half says phrases to the REAL palette (AI and online features
// off). The controller half drives VoiceController with a fake recognizer, as
// voicePhase2.test.tsx does; the editor's own actions are spies.
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { buildPaletteCommands, setPaletteActions } from "@/features/commandPalette";
import { PAINT_LIMITS } from "@/features/tools/settings/paintLimits";
import { defaultToolSettings } from "@/lib/defaultToolSettings";
import { PALETTE } from "@/lib/colors";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useToolStore } from "@/stores/useToolStore";
import { useUIStore } from "@/stores/useUIStore";
import {
  matchVoiceCommand,
  resolveVoicePhrase,
  VOICE_HELP_GROUPS,
  VOICE_PHRASES,
  type VoiceAction,
  type VoiceMatch,
} from "./matchVoiceCommand";
import { COLOR_EXAMPLE } from "./voiceColors";
import { matchVoiceNumber, NUMBER_PATTERNS } from "./voiceNumbers";
import { VoiceController } from "./VoiceHost";
import { MicButton } from "./MicButton";
import { toggleVoice, useVoiceStore } from "./voiceStore";
import { resetVoiceSessionMemory } from "./speech";
import type { RecognitionLike, RecognitionResultEvent } from "./speech";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

// One destructive command in the registry, as voiceConfirm.test.tsx does:
// none is real today (ADR-115's audit), so the ask-first path needs one.
const revertPhoto = vi.fn();
vi.mock("@/features/commandPalette", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/features/commandPalette")>();
  return {
    ...real,
    buildPaletteCommands: (ctx: Parameters<typeof real.buildPaletteCommands>[0]) => [
      ...real.buildPaletteCommands(ctx),
      { id: "test.revert-photo", label: "Revert Photo", group: "actions" as const, keywords: [], destructive: true, run: () => revertPhoto() },
    ],
  };
});

// ── The matcher, against the real palette ────────────────────────────────

const palette = buildPaletteCommands({
  photoCount: 3,
  onlineFeatures: false,
  prefs: { rulers: false, grid: false, theme: "system", set: () => {} },
  actions: { undo: () => {}, redo: () => {} },
  promptRoute: () => {},
}).filter((c) => c.id !== "test.revert-photo");

const key = (m: VoiceMatch | null) =>
  !m
    ? null
    : m.kind === "action"
      ? m.action
      : m.kind === "palette"
        ? `palette:${m.id}`
        : m.kind === "color"
          ? `color:${m.hex}`
          : m.kind === "canvas"
            ? `canvas:${m.label}`
            : `${m.tool ? `${m.tool}:` : ""}${m.command}=${m.value}`;
const said = (text: string | string[]) => key(matchVoiceCommand(text, palette));

describe("the brief's 20 controlled phrases", () => {
  it.each([
    ["Zoom in", "zoom-in"],
    ["Zoom out", "zoom-out"],
    ["Zoom to one hundred fifty percent", "zoom=150"],
    ["Could you open the gallery?", "panel-gallery"],
    ["Open the review panel", "panel-review"],
    ["Open tools", "panel-tools"],
    ["Go to the crop tool", "palette:sub.edit.crop"],
    ["Select brush", "palette:sub.create.brush"],
    ["Change brush size to twenty", "brush:brush-size=20"],
    ["Set opacity to fifty percent", "opacity=50"],
    ["Hardness eighty", "hardness=80"],
    ["Make the brush bigger", "brush-bigger"],
    ["Select eraser", "palette:sub.create.eraser"],
    ["Eraser size thirty", "eraser:brush-size=30"],
    ["Dark mode", "theme-dark"],
    ["Light mode", "theme-light"],
    ["Show grid", "grid-show"],
    ["Hide grid", "grid-hide"],
    ["Rotate the picture left", "rotate=-90"],
    ["Undo what I just did", "undo"],
  ])("%j → %s", (text, want) => {
    expect(said(text)).toBe(want);
  });
});

describe("the rest of the P0 set", () => {
  it.each([
    ["open gallery", "panel-gallery"],
    ["open review", "panel-review"],
    ["go to crop", "palette:sub.edit.crop"],
    ["open layers", "palette:sub.edit.resize-layer"], // "Edit › Layers"
    ["undo", "undo"],
    ["redo", "redo"],
    ["again", "again"],
    ["zoom to 150 percent", "zoom=150"],
    ["rotate left", "rotate=-90"],
    ["flip horizontally", "flip-h"],
    ["flip the picture horizontally", "flip-h"],
    ["flip vertically", "flip-v"],
    ["brush size 20", "brush:brush-size=20"],
    ["opacity 50 percent", "opacity=50"],
    ["brush opacity 50", "brush:opacity=50"],
    ["hardness 80", "hardness=80"],
    ["brush hardness 80 percent", "brush:hardness=80"],
    ["make the brush smaller", "brush-smaller"],
    ["brush color blue", `color:${PALETTE.blue}`],
    ["change the brush colour to grey", `color:${PALETTE.gray}`],
    ["brush color #3B82F6", "color:#3b82f6"],
    ["eraser size 30", "eraser:brush-size=30"],
    ["set eraser opacity to 50", "eraser:opacity=50"],
    ["eraser hardness 70", "eraser:hardness=70"],
    ["make the eraser bigger", "eraser-bigger"],
    ["show grid", "grid-show"],
    ["hide rulers", "rulers-hide"],
    ["help", "help"],
    ["open export", "export"],
    ["export image", "export"],
  ])("%j → %s", (text, want) => {
    expect(said(text)).toBe(want);
  });
});

describe("phrases that must run nothing", () => {
  it.each([
    // Vague: names no tool, no command.
    "make it better",
    // Incomplete.
    "brush size",
    "eraser size",
    "hardness",
    "brush color",
    // A color outside the allowlist is not the nearest one.
    "brush color sky",
    "brush color light blue",
    "brush color 3b82f",
    // Not the Brush's color: Text and shapes have their own.
    "text color blue",
    "fill color red",
    // A step said with a size is not a set ("size down 5" in Day 1's list).
    "brush size up 5",
    // Two commands in one breath.
    "flip horizontally and undo",
    // Not supported (deferred, docs/19 Day 2): no voice road today. "Export
    // as webp" and "quality 80" are, since Day 5 (voiceSize.test.ts).
    "fit image",
    "brightness 10",
    "saturation minus 20",
    "set width to 1920 pixels",
  ])("%j runs nothing", (text) => {
    expect(said(text)).toBeNull();
  });

  it.each(["don't flip horizontally", "do not make the brush bigger", "never brush color red", "not eraser size 30"])(
    "%j is refused whole",
    (text) => {
      expect(resolveVoicePhrase([text], palette).kind).toBe("negated");
    },
  );

  it("guesses that name two different values are offered, not run", () => {
    const r = resolveVoicePhrase(["eraser size thirty", "eraser size thirteen"], palette);
    expect(r).toEqual({ kind: "choose", options: ["Eraser size 30", "Eraser size 13"] });
    expect(resolveVoicePhrase(["brush color red", "brush color bread"], palette).kind).toBe("match");
  });

  it('"flip" and "mirror" name no direction: they open Edit › Transform, never flip', () => {
    expect(said("flip")).toBe("palette:sub.edit.transform");
    expect(said("mirror")).toBe("palette:sub.edit.transform");
  });
});

describe("the help sheet's tables (Day 2)", () => {
  it("every action but again and help is in exactly one section", () => {
    const all = Object.keys(VOICE_PHRASES).filter((a) => a !== "again" && a !== "help") as VoiceAction[];
    const listed = VOICE_HELP_GROUPS.flatMap((g) => g.actions);
    expect([...listed].sort()).toEqual([...all].sort());
  });

  it("every number example names the tool its section says", () => {
    for (const p of NUMBER_PATTERNS) {
      const m = matchVoiceNumber(p.say);
      expect(m, p.say).not.toBeNull();
      if (p.tool === "eraser") expect(m!.tool, p.say).toBe("eraser");
    }
  });

  it("the color example is one the matcher takes", () => {
    expect(said(COLOR_EXAMPLE.say)).toBe(`color:${PALETTE.blue}`);
  });
});

// ── The controller: what runs, once, through which road ─────────────────

type Result = { transcript: string }[] & { isFinal: boolean };
const created: FakeRecognition[] = [];
const last = () => created[created.length - 1]!;

class FakeRecognition implements RecognitionLike {
  lang = "";
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  results: Result[] = [];
  onstart: ((e: Event) => void) | null = null;
  onresult: ((e: RecognitionResultEvent) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: ((e: Event) => void) | null = null;
  constructor() {
    created.push(this);
  }
  start() {
    this.onstart?.(new Event("start"));
  }
  stop() {
    act(() => this.onend?.(new Event("end")));
  }
  abort() {
    this.onend?.(new Event("end"));
  }
  settle(text: string) {
    const i = this.results.length;
    this.results[i] = Object.assign([{ transcript: text }], { isFinal: true });
    act(() => this.onresult?.({ resultIndex: i, results: this.results }));
  }
}

const flipH = vi.fn();
const flipV = vi.fn();
const rotateCw = vi.fn();
/** Ctrl+]'s step, as AppShell's `adjustBrushSize` takes it: 5, clamped to
 *  the tool's slider, on the tool that is on. */
const adjustBrushSize = vi.fn((dir: -1 | 1) => {
  const t = useToolStore.getState();
  const step = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v + 5 * dir));
  if (t.activeTool === "brush" && t.brushMode === "paint")
    t.setToolSettings((p) => ({ ...p, brushSize: step(p.brushSize, 1, 50) }));
  else if (t.activeTool === "ai") t.setToolSettings((p) => ({ ...p, eraserSize: step(p.eraserSize, 1, 100) }));
});

const bubble = () => screen.queryByTestId("voice-bubble")?.textContent ?? "";
const tools = () => useToolStore.getState().toolSettings;

function mount() {
  return render(
    <TooltipProvider>
      <MicButton />
      <VoiceController compact={false} recognition={FakeRecognition} />
    </TooltipProvider>,
  );
}

function say(text: string) {
  act(() => toggleVoice());
  last().settle(text);
}

const brushOn = () => useToolStore.setState({ activeTool: "brush", brushMode: "paint" });
const eraserOn = (mode: "brush" | "magic" = "brush") => useToolStore.setState({ activeTool: "ai" as never, eraserMode: mode });

beforeEach(() => {
  vi.useFakeTimers();
  created.length = 0;
  resetVoiceSessionMemory();
  for (const f of [flipH, flipV, rotateCw, adjustBrushSize, revertPhoto]) f.mockClear();
  setPaletteActions({ undo: vi.fn(), redo: vi.fn(), flipH, flipV, rotateCw, adjustBrushSize });
  useVoiceStore.setState({ status: "idle", bubble: { kind: "hidden" }, helpOpen: false });
  useToolStore.setState({ toolSettings: { ...defaultToolSettings }, maskEditing: false });
  brushOn();
  useGalleryStore.setState({ photos: [{ id: "p1" }] as never, activePhotoId: "p1", documentPhotoId: "p1" });
  useUIStore.setState({ isImageLoading: false });
});
afterEach(() => {
  setPaletteActions(null);
  useGalleryStore.setState({ photos: [], activePhotoId: null, documentPhotoId: null });
  vi.useRealTimers();
});

describe("Brush and Eraser fields stay apart", () => {
  it('"hardness eighty" with the Brush on sets the Brush\'s hardness only', () => {
    mount();
    say("hardness eighty");
    expect(tools().brushHardness).toBe(80);
    expect(tools().eraserHardness).toBe(defaultToolSettings.eraserHardness);
    expect(bubble()).toContain("Hardness 80 %");
  });

  it('"eraser size thirty" with the Eraser on sets the Eraser\'s size only', () => {
    eraserOn();
    mount();
    say("eraser size thirty");
    expect(tools().eraserSize).toBe(30);
    expect(tools().brushSize).toBe(defaultToolSettings.brushSize);
    expect(bubble()).toContain("Eraser size 30");
  });

  it('"eraser size 30" with the Brush on changes nothing and says which tool', () => {
    mount();
    say("eraser size 30");
    expect(tools().eraserSize).toBe(defaultToolSettings.eraserSize);
    expect(tools().brushSize).toBe(defaultToolSettings.brushSize);
    expect(bubble()).toContain("select eraser");
  });

  it('"brush opacity 40" with the Eraser on changes nothing and says which tool', () => {
    eraserOn();
    mount();
    say("brush opacity 40");
    expect(tools().brushOpacity).toBe(defaultToolSettings.brushOpacity);
    expect(tools().eraserOpacity).toBe(defaultToolSettings.eraserOpacity);
    expect(bubble()).toContain("select brush");
  });

  it('"opacity 50" (no tool named) with the Eraser on is the Eraser\'s opacity', () => {
    eraserOn();
    mount();
    say("opacity 50");
    expect(tools().eraserOpacity).toBe(50);
    expect(tools().brushOpacity).toBe(defaultToolSettings.brushOpacity);
    expect(bubble()).toContain("Eraser opacity 50 %");
  });

  it("Magic Eraser shares the Eraser's size, and has no opacity", () => {
    eraserOn("magic");
    mount();
    say("size 40");
    expect(tools().eraserSize).toBe(40);
    say("opacity 50");
    expect(tools().eraserOpacity).toBe(defaultToolSettings.eraserOpacity);
    expect(bubble()).toContain("no opacity");
  });

  it("out of range is clamped to the Eraser's slider, and says so", () => {
    eraserOn();
    mount();
    say("eraser size 500");
    expect(tools().eraserSize).toBe(PAINT_LIMITS.eraserSize.max);
    expect(bubble()).toContain("(the most)");
  });

  it('"brush color blue" sets the Brush\'s color, never the Pen\'s or Text\'s', () => {
    mount();
    say("brush color blue");
    expect(tools().brushColor).toBe(PALETTE.blue);
    expect(tools().strokeColor).toBe(defaultToolSettings.strokeColor);
    expect(tools().textColor).toBe(defaultToolSettings.textColor);
    useToolStore.setState({ activeTool: "text" as never });
    say("brush color red");
    expect(tools().brushColor).toBe(PALETTE.blue);
    expect(tools().textColor).toBe(defaultToolSettings.textColor);
    expect(bubble()).toContain("select brush");
  });
});

describe("one step of the named tool's size, through Ctrl+]'s road", () => {
  it('"make the brush bigger" runs the step once and says the new size', () => {
    mount();
    say("make the brush bigger");
    expect(adjustBrushSize).toHaveBeenCalledTimes(1);
    expect(adjustBrushSize).toHaveBeenCalledWith(1);
    expect(tools().brushSize).toBe(defaultToolSettings.brushSize + 5);
    expect(bubble()).toContain(`Brush size ${defaultToolSettings.brushSize + 5}`);
  });

  it("at the slider's end it says so rather than claiming a change", () => {
    useToolStore.setState({ toolSettings: { ...defaultToolSettings, brushSize: PAINT_LIMITS.brushSize.max } });
    mount();
    say("make the brush bigger");
    expect(bubble()).toContain(`Brush size ${PAINT_LIMITS.brushSize.max} (the most)`);
  });

  it('"make the brush bigger" with the Eraser on runs nothing', () => {
    eraserOn();
    mount();
    say("make the brush bigger");
    expect(adjustBrushSize).not.toHaveBeenCalled();
    expect(tools().eraserSize).toBe(defaultToolSettings.eraserSize);
    expect(bubble()).toContain("select brush");
  });

  it('"make the eraser smaller" with the Eraser on steps the Eraser', () => {
    eraserOn();
    mount();
    say("make the eraser smaller");
    expect(adjustBrushSize).toHaveBeenCalledWith(-1);
    expect(tools().eraserSize).toBe(defaultToolSettings.eraserSize - 5);
    expect(tools().brushSize).toBe(defaultToolSettings.brushSize);
  });

  it("while a layer mask is being painted, nothing (Ctrl+] would size the mask brush)", () => {
    useToolStore.setState({ maskEditing: true });
    mount();
    say("make the brush bigger");
    expect(adjustBrushSize).not.toHaveBeenCalled();
    expect(bubble()).toContain("layer mask");
  });

  it('"again" repeats one step, not more', () => {
    mount();
    say("make the brush bigger");
    say("again");
    expect(adjustBrushSize).toHaveBeenCalledTimes(2);
    expect(tools().brushSize).toBe(defaultToolSettings.brushSize + 10);
  });
});

describe("flips: Alt+F / Alt+V's road, once", () => {
  it('"flip horizontally" flips once', () => {
    mount();
    say("flip horizontally");
    expect(flipH).toHaveBeenCalledTimes(1);
    expect(flipV).not.toHaveBeenCalled();
    expect(bubble()).toContain("Flip horizontal");
  });

  it("no photo: nothing, and it says so", () => {
    useGalleryStore.setState({ photos: [], activePhotoId: null, documentPhotoId: null });
    mount();
    say("flip vertically");
    expect(flipV).not.toHaveBeenCalled();
    expect(bubble()).toContain("isn't available");
  });

  it("while a photo is still opening, neither a flip nor a turn runs (Alt+F's guard)", () => {
    useGalleryStore.setState({ activePhotoId: "p2", documentPhotoId: "p1" });
    mount();
    say("flip horizontally");
    say("rotate right");
    expect(flipH).not.toHaveBeenCalled();
    expect(rotateCw).not.toHaveBeenCalled();
  });
});

describe("a pending confirm belongs to its photo", () => {
  it("opening another photo before the answer is a no", () => {
    mount();
    say("revert photo");
    expect(bubble()).toContain("Say yes");
    // A block, not an arrow's value: the persisted store's setState returns a
    // promise, which would make this an un-awaited async act.
    act(() => {
      useGalleryStore.setState({ activePhotoId: "p2" });
    });
    expect(useVoiceStore.getState().bubble).toEqual({ kind: "cancelled", label: "Revert Photo" });
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    });
    expect(revertPhoto).not.toHaveBeenCalled();
  });
});

describe("the help sheet puts the tool that's on first", () => {
  it("with the Eraser on, its section leads and says so", () => {
    eraserOn();
    mount();
    say("what can I say");
    const sections = VOICE_HELP_GROUPS.map((g) => g.title);
    const headings = screen
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.textContent ?? "")
      .filter((t) => sections.some((s) => t.startsWith(s)));
    expect(headings).toEqual(["Eraser (on now)", "Find your way", "The canvas", "Brush"]);
    const sheet = screen.getByRole("dialog", { name: /^What you can say/ });
    expect(sheet.textContent).toContain("eraser size 30");
    expect(sheet.textContent).toContain("brush color blue");
  });
});
