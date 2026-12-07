// @vitest-environment jsdom
//
// Phase 2 of docs/19-Voice-Commands.md, against the fake recognizer:
//
//   2a  "again" re-runs the last voice command, never a destructive one
//   2b  hold to talk: a press held past HOLD_MS listens until release
//   2c  numbers, through the road the owning panel uses
//   2e  "what can I say" opens the help sheet
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setPaletteActions } from "@/features/commandPalette";
import { useToolStore } from "@/stores/useToolStore";
import { useViewStore, ZOOM_MAX_PERCENT, ZOOM_MIN_PERCENT } from "@/stores/useViewStore";
import { useTextBoxStore } from "@/stores/useTextBoxStore";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { defaultToolSettings } from "@/lib/defaultToolSettings";
import { HOLD_MS, VoiceController } from "./VoiceHost";
import { MicButton } from "./MicButton";
import { pressVoice, releaseVoice, toggleVoice, useVoiceStore } from "./voiceStore";
import { resetVoiceSessionMemory, SILENCE_MS } from "./speech";
import type { RecognitionLike, RecognitionResultEvent } from "./speech";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

// One destructive command in the real registry, as voiceConfirm.test.tsx does.
const deleteLayer = vi.fn();
vi.mock("@/features/commandPalette", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/features/commandPalette")>();
  return {
    ...real,
    buildPaletteCommands: (ctx: Parameters<typeof real.buildPaletteCommands>[0]) => [
      ...real.buildPaletteCommands(ctx),
      {
        id: "test.delete-layer",
        label: "Delete Layer",
        group: "actions" as const,
        keywords: ["remove layer"],
        destructive: true,
        run: () => deleteLayer(),
      },
    ],
  };
});

type Result = { transcript: string }[] & { isFinal: boolean };
const created: FakeRecognition[] = [];
const last = () => created[created.length - 1]!;

class FakeRecognition implements RecognitionLike {
  lang = "";
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  started = false;
  stopped = false;
  results: Result[] = [];
  onstart: ((e: Event) => void) | null = null;
  onaudiostart: ((e: Event) => void) | null = null;
  onresult: ((e: RecognitionResultEvent) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: ((e: Event) => void) | null = null;
  constructor() {
    created.push(this);
  }
  start() {
    this.started = true;
    // A real recognizer answers `start` at once.
    this.onstart?.(new Event("start"));
  }
  stop() {
    this.stopped = true;
    act(() => this.onend?.(new Event("end")));
  }
  abort() {
    this.onend?.(new Event("end"));
  }
  hear(text: string) {
    const i = this.results.length && !this.results[this.results.length - 1]!.isFinal ? this.results.length - 1 : this.results.length;
    this.results[i] = Object.assign([{ transcript: text }], { isFinal: false });
    act(() => this.onresult?.({ resultIndex: i, results: this.results }));
  }
  settle(text: string) {
    const i = this.results.length && !this.results[this.results.length - 1]!.isFinal ? this.results.length - 1 : this.results.length;
    this.results[i] = Object.assign([{ transcript: text }], { isFinal: true });
    act(() => this.onresult?.({ resultIndex: i, results: this.results }));
  }
}

const zoomIn = vi.fn();
const zoomReset = vi.fn();
const rotateCw = vi.fn();
const bubble = () => screen.queryByTestId("voice-bubble")?.textContent ?? "";
const status = () => useVoiceStore.getState().status;
const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

function mount() {
  return render(
    <TooltipProvider>
      <MicButton />
      <VoiceController compact={false} recognition={FakeRecognition} />
    </TooltipProvider>,
  );
}

/** One whole spoken command: press, a final result, done. */
function say(text: string) {
  act(() => toggleVoice());
  last().settle(text);
}

beforeEach(() => {
  vi.useFakeTimers();
  created.length = 0;
  resetVoiceSessionMemory();
  for (const f of [zoomIn, zoomReset, rotateCw, deleteLayer]) f.mockReset();
  setPaletteActions({ undo: vi.fn(), redo: vi.fn(), zoomIn, zoomOut: vi.fn(), zoomReset, rotateCw });
  useVoiceStore.setState({ status: "idle", bubble: { kind: "hidden" }, helpOpen: false });
  useToolStore.setState({ activeTool: "brush", brushMode: "paint", toolSettings: { ...defaultToolSettings } });
  useGalleryStore.setState({ photos: [{ id: "p1" }] as never });
});
afterEach(() => {
  setPaletteActions(null);
  useGalleryStore.setState({ photos: [] });
  vi.useRealTimers();
});

describe("2a. again", () => {
  it('"zoom in" then "again" zooms in twice', () => {
    mount();
    say("zoom in");
    say("again");
    expect(zoomIn).toHaveBeenCalledTimes(2);
    expect(bubble()).toContain("Zoom in");
  });

  it('"again" with nothing before it runs nothing and says so', () => {
    mount();
    say("again");
    expect(bubble()).toContain("Nothing to repeat");
    expect(zoomIn).not.toHaveBeenCalled();
  });

  it("never repeats a destructive command, even one that was confirmed", () => {
    mount();
    say("delete layer");
    expect(bubble()).toContain("Say yes");
    act(() => {
      fireEvent.keyDown(window, { key: "Enter" });
    });
    expect(deleteLayer).toHaveBeenCalledOnce();
    say("again");
    expect(deleteLayer).toHaveBeenCalledOnce();
    expect(bubble()).toContain("Won't repeat Delete Layer");
  });

  it("repeats a number command too", () => {
    mount();
    say("rotate right");
    say("one more");
    expect(rotateCw).toHaveBeenCalledTimes(2);
  });
});

describe("2b. hold to talk", () => {
  it("held: listens through a pause, and the release runs what was said, once", () => {
    mount();
    act(() => pressVoice());
    wait(HOLD_MS + 50);
    last().settle("zoom in");
    // Held, a finished command does not end it; the release does.
    expect(zoomIn).not.toHaveBeenCalled();
    wait(SILENCE_MS * 2);
    expect(status()).toBe("listening");
    act(() => releaseVoice());
    expect(zoomIn).toHaveBeenCalledOnce();
    expect(status()).toBe("idle");
  });

  it("a tap keeps patient listening: the release changes nothing, silence ends it", () => {
    mount();
    act(() => pressVoice());
    wait(100);
    act(() => releaseVoice());
    expect(status()).toBe("listening");
    last().settle("um");
    wait(SILENCE_MS);
    expect(last().stopped).toBe(true);
    expect(bubble()).toContain("Didn't match");
  });

  it("held with nothing said: says so, runs nothing", () => {
    mount();
    act(() => pressVoice());
    wait(HOLD_MS + 50);
    act(() => releaseVoice());
    expect(bubble()).toContain("Didn't hear anything");
    expect(zoomIn).not.toHaveBeenCalled();
  });

  it("the Voice button: pointer down, hold, pointer up", () => {
    mount();
    const btn = screen.getByRole("button", { name: "Voice (Beta)" });
    const capture = vi.fn();
    btn.setPointerCapture = capture;
    fireEvent.pointerDown(btn, { button: 0, pointerId: 7 });
    expect(capture).toHaveBeenCalledWith(7);
    wait(HOLD_MS + 50);
    last().hear("zoom in");
    fireEvent.pointerUp(btn, { button: 0, pointerId: 7 });
    // The pointer's own click after the release doesn't toggle again.
    fireEvent.click(btn, { detail: 1 });
    expect(zoomIn).toHaveBeenCalledOnce();
    expect(created).toHaveLength(1);
  });

  it("letting go outside the button (capture lost, or cancelled) still ends it", () => {
    mount();
    const btn = screen.getByRole("button", { name: "Voice (Beta)" });
    btn.setPointerCapture = vi.fn();
    fireEvent.pointerDown(btn, { button: 0, pointerId: 1 });
    wait(HOLD_MS + 50);
    last().hear("zoom in");
    fireEvent.lostPointerCapture(btn, { pointerId: 1 });
    expect(zoomIn).toHaveBeenCalledOnce();
  });

  it("Space held on the focused button is a hold too", () => {
    mount();
    const btn = screen.getByRole("button", { name: "Voice (Beta)" });
    btn.focus();
    fireEvent.keyDown(btn, { key: " " });
    fireEvent.keyDown(btn, { key: " ", repeat: true });
    wait(HOLD_MS + 50);
    last().hear("zoom in");
    fireEvent.keyUp(btn, { key: " " });
    expect(zoomIn).toHaveBeenCalledOnce();
    expect(created).toHaveLength(1);
  });

  it("Enter (a click with no pointer) still toggles", () => {
    mount();
    const btn = screen.getByRole("button", { name: "Voice (Beta)" });
    act(() => btn.click());
    expect(status()).toBe("listening");
  });
});

describe("2c. numbers", () => {
  const tools = () => useToolStore.getState().toolSettings;

  it('"brush size 20" with the Brush on sets the slider\'s value', () => {
    mount();
    say("brush size 20");
    expect(tools().brushSize).toBe(20);
    expect(bubble()).toContain("Brush size 20");
  });

  it("out of range: clamped to the slider's end, and the bubble says so", () => {
    mount();
    say("size 500");
    expect(tools().brushSize).toBe(50);
    expect(bubble()).toContain("Brush size 50 (the most)");
  });

  it('"size 20" with no brush: "Pick a brush first", nothing changes', () => {
    useToolStore.setState({ activeTool: "crop" as never });
    mount();
    say("size 20");
    expect(tools().brushSize).toBe(defaultToolSettings.brushSize);
    expect(bubble()).toContain("Pick a brush first");
  });

  it('"opacity fifty percent" with the Brush on', () => {
    mount();
    say("opacity fifty percent");
    expect(tools().brushOpacity).toBe(50);
  });

  it("opacity with the Pen sets the alpha in its color, as its row does", () => {
    useToolStore.setState({ brushMode: "pen" });
    mount();
    say("opacity 50");
    expect(tools().strokeColor).toBe("#ef444480");
  });

  it('"zoom to 100" is Alt+0\'s road (zoom and pan home)', () => {
    mount();
    say("zoom to one hundred");
    expect(zoomReset).toHaveBeenCalledOnce();
  });

  describe("zoom to any N (12-07: the set-zoom road in the view store)", () => {
    const zoomTo = vi.fn(() => true);
    beforeEach(() => {
      zoomTo.mockClear();
      useViewStore.setState({ zoomTo });
    });
    afterEach(() => useViewStore.setState({ zoomTo: null }));

    it('"zoom to 150" → 150 %', () => {
      mount();
      say("zoom to 150");
      expect(zoomTo).toHaveBeenCalledWith(150);
      expect(bubble()).toContain("Zoom 150 %");
    });

    it('"zoom fifty percent" → 50 %', () => {
      mount();
      say("zoom fifty percent");
      expect(zoomTo).toHaveBeenCalledWith(50);
    });

    it("out of range is clamped to the canvas's limits, and said", () => {
      mount();
      say("zoom to 9000");
      expect(zoomTo).toHaveBeenCalledWith(ZOOM_MAX_PERCENT);
      expect(bubble()).toContain(`Zoom ${ZOOM_MAX_PERCENT} % (the most)`);
      say("zoom to 2");
      expect(zoomTo).toHaveBeenLastCalledWith(ZOOM_MIN_PERCENT);
      expect(bubble()).toContain("(the least)");
    });

    it("no road (no photo open, or Batch): isn't available, nothing set", () => {
      useViewStore.setState({ zoomTo: null });
      mount();
      say("zoom to 150");
      expect(bubble()).toContain("isn't available right now");
    });
  });

  describe("Text opacity (12-07): in the text color, as the Text panel's row sets it", () => {
    beforeEach(() => useToolStore.setState({ activeTool: "text" as never }));
    afterEach(() => useTextBoxStore.setState({ setLiveTextColor: null }));

    it('"opacity fifty" with Text lit → the Text Color\'s alpha is 50 %', () => {
      mount();
      say("opacity fifty");
      expect(tools().textColor.toLowerCase()).toMatch(/80$/);
      expect(bubble()).toContain("Opacity 50 %");
    });

    it("with a text box open, the box being typed changes too (the panel's road)", () => {
      const live = vi.fn();
      useTextBoxStore.setState({ setLiveTextColor: live });
      mount();
      say("opacity 50");
      expect(live).toHaveBeenCalledWith(tools().textColor);
    });
  });

  it('"rotate left" is three quarter turns, like the panel\'s −90°; 45 runs nothing', () => {
    mount();
    say("rotate left");
    expect(rotateCw).toHaveBeenCalledTimes(3);
    expect(bubble()).toContain("Rotate left");
    say("rotate 45");
    expect(rotateCw).toHaveBeenCalledTimes(3);
    expect(bubble()).toContain("quarter");
  });
});

describe("2e. what can I say", () => {
  it("opens the help sheet, built from the phrase tables", () => {
    mount();
    say("what can I say");
    const sheet = screen.getByRole("dialog", { name: /^What you can say/ });
    expect(sheet.textContent).toContain("zoom in");
    expect(sheet.textContent).toContain("brush size 20");
    expect(sheet.textContent).toContain("again");
  });
});
