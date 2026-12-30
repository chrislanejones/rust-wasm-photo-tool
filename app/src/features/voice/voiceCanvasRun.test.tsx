// @vitest-environment jsdom
//
// Canvas edits by voice (docs/19 Day 3), from the recognizer to the canvas
// runner: what is asked of it, and that the bubble says what came of it rather
// than what was asked. The engine half is e2e/voice-canvas.spec.ts.
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setPaletteActions, usePaletteActionsStore } from "@/features/commandPalette";
import type { CanvasCommand } from "@/lib/canvasCommands";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useToolStore } from "@/stores/useToolStore";
import { useUIStore } from "@/stores/useUIStore";
import { VoiceController } from "./VoiceHost";
import { resetVoiceSessionMemory, type RecognitionLike, type RecognitionResultEvent } from "./speech";
import { toggleVoice, useVoiceStore } from "./voiceStore";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

const created: FakeRecognition[] = [];
class FakeRecognition implements RecognitionLike {
  lang = "";
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  results: ({ transcript: string }[] & { isFinal: boolean })[] = [];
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
    this.onend?.(new Event("end"));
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

const canvas = vi.fn<(c: CanvasCommand) => Promise<string | null>>();
const bubble = () => screen.queryByTestId("voice-bubble")?.textContent ?? "";
/** The end of the phrase: 1.2 s of silence, then the runner's answer. */
const silence = () => act(() => vi.advanceTimersByTimeAsync(1300));
async function say(...parts: string[]) {
  act(() => toggleVoice());
  for (const p of parts) created[created.length - 1]!.settle(p);
  await silence();
}

beforeEach(() => {
  vi.useFakeTimers();
  created.length = 0;
  resetVoiceSessionMemory();
  canvas.mockReset().mockResolvedValue(null);
  setPaletteActions({ undo: vi.fn(), redo: vi.fn() });
  usePaletteActionsStore.setState({ canvas });
  useVoiceStore.setState({ status: "idle", bubble: { kind: "hidden" }, helpOpen: false });
  useToolStore.setState({ activeTool: "brush", maskEditing: false });
  useGalleryStore.setState({ photos: [{ id: "p1" }] as never, activePhotoId: "p1", documentPhotoId: "p1" });
  useUIStore.setState({ isImageLoading: false });
  render(
    <TooltipProvider>
      <VoiceController compact={false} recognition={FakeRecognition} />
    </TooltipProvider>,
  );
});
afterEach(() => {
  setPaletteActions(null);
  usePaletteActionsStore.setState({ canvas: null });
  useGalleryStore.setState({ photos: [], activePhotoId: null, documentPhotoId: null });
  vi.useRealTimers();
});

describe("canvas edits by voice", () => {
  it('"draw a circle" draws one and opens the Shapes tool', async () => {
    await say("draw a circle");
    expect(canvas).toHaveBeenCalledTimes(1);
    expect(canvas).toHaveBeenCalledWith({ do: "draw", shape: "circle", size: "medium" });
    expect(useToolStore.getState().activeTool).toBe("shapes");
    expect(bubble()).toContain("Draw circle");
  });

  it("waits for the rest of the sentence: the place said after a pause counts", async () => {
    await say("draw a circle", "in the top left");
    expect(canvas).toHaveBeenCalledTimes(1);
    expect(canvas).toHaveBeenCalledWith({ do: "draw", shape: "circle", size: "medium", cell: "top-left" });
  });

  it("nothing selected: the bubble says why, and doesn't claim a change", async () => {
    canvas.mockResolvedValue("Nothing is selected");
    await say("make it bigger");
    expect(bubble()).toContain("Nothing is selected");
    expect(bubble()).not.toContain("Make it bigger");
  });

  it("an engine failure is said, not thrown", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    canvas.mockRejectedValue(new Error("boom"));
    await say("delete it");
    expect(bubble()).toContain("didn't work");
  });

  it('"again" runs the same edit once more', async () => {
    await say("move it left");
    await say("again");
    expect(canvas).toHaveBeenCalledTimes(2);
    expect(canvas).toHaveBeenLastCalledWith({ do: "move", target: { of: "any" }, direction: "left" });
  });

  it("no canvas, a photo still opening, Batch, or a mask being painted: nothing runs", async () => {
    usePaletteActionsStore.setState({ canvas: null });
    await say("draw a circle");
    expect(bubble()).toContain("isn't available");
    usePaletteActionsStore.setState({ canvas });
    useGalleryStore.setState({ documentPhotoId: "p0" });
    await say("draw a circle");
    useGalleryStore.setState({ documentPhotoId: "p1" });
    act(() => {
      useToolStore.setState({ activeTool: "emoji" });
    });
    await say("draw a circle");
    expect(bubble()).toContain("Batch");
    act(() => {
      useToolStore.setState({ activeTool: "brush", maskEditing: true });
    });
    await say("draw a circle");
    expect(bubble()).toContain("layer mask");
    expect(canvas).not.toHaveBeenCalled();
  });

  it("several in one breath run in order, and stop at the first that can't", async () => {
    await say("draw a circle and make it red and bigger");
    expect(canvas.mock.calls.map(([c]) => c.do)).toEqual(["draw", "recolor", "scale"]);
    canvas.mockReset().mockResolvedValueOnce(null).mockResolvedValueOnce("Nothing is selected");
    await say("draw a circle and make it red and bigger");
    expect(canvas).toHaveBeenCalledTimes(2);
    expect(bubble()).toContain("Did 1 of 3");
  });

  it("opening another photo between two parts stops the rest", async () => {
    canvas.mockImplementationOnce(async () => {
      useGalleryStore.setState({ activePhotoId: "p2", documentPhotoId: "p2" });
      return null;
    });
    await say("make it brighter and more contrast");
    expect(canvas).toHaveBeenCalledTimes(1);
    expect(bubble()).toContain("the photo changed");
  });

  it.each(["delete everything", "delete this layer", "draw a circle and delete all the shapes"])("%j asks first", async (words) => {
    await say(words);
    expect(canvas).not.toHaveBeenCalled();
    expect(bubble()).toContain("Say yes");
    act(() => void window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", cancelable: true })));
    await silence();
    expect(canvas).toHaveBeenCalled();
  });

  it('"again" never repeats a delete', async () => {
    await say("delete it");
    await say("again");
    expect(canvas).toHaveBeenCalledTimes(1);
    expect(bubble()).toContain("Won't repeat");
  });
});

describe("export settings by voice (Day 5)", () => {
  const openExport = vi.fn(async () => useUIStore.getState().setExportDialogOpen(true));
  beforeEach(() => {
    openExport.mockClear();
    useUIStore.setState({ exportDialogOpen: false });
    useToolStore.setState({ exportFormat: "webp" });
    setPaletteActions({ undo: vi.fn(), redo: vi.fn(), openExport });
  });

  it("picks the format and the quality, then opens Export", async () => {
    await say("export as jpeg", "at 80 percent quality");
    expect(canvas).toHaveBeenCalledWith({ do: "quality", value: 80 });
    expect(useToolStore.getState().exportFormat).toBe("jpeg");
    expect(openExport).toHaveBeenCalledOnce();
    expect(bubble()).toContain("Export as JPEG at 80 percent quality");
  });

  it("runs the edits first, then opens Export", async () => {
    await say("crop to a square and export as jpeg");
    expect(canvas).toHaveBeenCalledWith({ do: "crop", ratio: [1, 1], keep: "center" });
    expect(canvas.mock.invocationCallOrder[0]!).toBeLessThan(openExport.mock.invocationCallOrder[0]!);
    expect(useToolStore.getState().exportFormat).toBe("jpeg");
    expect(bubble()).toContain("Crop to a square, then export as JPEG");
  });

  it("an edit that can't be done: Export stays shut, and the format is left alone", async () => {
    canvas.mockResolvedValueOnce("The photo is already that shape");
    await say("crop to a square and export as jpeg");
    expect(bubble()).toContain("already that shape — Export wasn't opened");
    expect(openExport).not.toHaveBeenCalled();
    expect(useToolStore.getState().exportFormat).toBe("webp");
  });

  it("an export that can't be done is refused before any edit", async () => {
    await say("crop to a square and export as png at 80 percent quality");
    expect(bubble()).toContain("PNG keeps every pixel");
    expect(canvas).not.toHaveBeenCalled();
  });

  it("a delete before it still asks first", async () => {
    await say("delete everything and export it");
    expect(bubble()).toMatch(/say yes/i);
    expect(canvas).not.toHaveBeenCalled();
    expect(openExport).not.toHaveBeenCalled();
  });

  it("PNG has no quality: says so, and changes nothing", async () => {
    await say("export as png at 80 percent quality");
    expect(bubble()).toContain("PNG keeps every pixel");
    expect(canvas).not.toHaveBeenCalled();
    expect(openExport).not.toHaveBeenCalled();
    expect(useToolStore.getState().exportFormat).toBe("webp");
  });

  it("Export that didn't open is not called done", async () => {
    openExport.mockImplementationOnce(async () => {});
    await say("export as jpeg");
    expect(bubble()).toContain("didn't open");
  });

  it("a size with no side asks which, and runs nothing", async () => {
    await say("resize to 1920");
    expect(bubble()).toContain("Wide or tall?");
    expect(canvas).not.toHaveBeenCalled();
  });
});
