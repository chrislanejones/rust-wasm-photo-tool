// @vitest-environment jsdom
//
// A destructive palette command said by voice asks once before it runs
// (ADR-115 §5): "Say yes or press Enter". Yes/Enter runs it once; no/Escape,
// anything else, or 8 s of nothing cancels. Everything else still runs at once.
//
// No palette command is destructive today (the ADR's audit), so this file adds
// one, "Delete Layer", to the real registry through the module mock below. The
// first real one gets the same treatment by setting `destructive: true`.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setPaletteActions } from "@/features/commandPalette";
import { CONFIRM_MS, VoiceController } from "./VoiceHost";
import { toggleVoice, useVoiceStore } from "./voiceStore";
import type { RecognitionLike, RecognitionResultEvent } from "./speech";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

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

const created: FakeRecognition[] = [];
const last = () => created[created.length - 1]!;
class FakeRecognition implements RecognitionLike {
  lang = "";
  continuous = true;
  interimResults = false;
  maxAlternatives = 1;
  started = false;
  onstart = null;
  onaudiostart: ((e: Event) => void) | null = null;
  onresult: ((e: RecognitionResultEvent) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: ((e: Event) => void) | null = null;
  constructor() {
    created.push(this);
  }
  start() {
    this.started = true;
  }
  stop() {
    this.onend?.(new Event("end"));
  }
  abort() {
    this.onend?.(new Event("end"));
  }
  /** One final phrase, then the recognizer ends on its own (continuous: false). */
  say(text: string) {
    const r = Object.assign([{ transcript: text }], { isFinal: true });
    act(() => this.onresult?.({ resultIndex: 0, results: [r] }));
    act(() => this.onend?.(new Event("end")));
  }
}

const zoomIn = vi.fn();
const bubble = () => screen.queryByTestId("voice-bubble");

function mount() {
  render(
    <TooltipProvider>
      <VoiceController compact={false} recognition={FakeRecognition} />
    </TooltipProvider>,
  );
}

beforeEach(() => {
  created.length = 0;
  deleteLayer.mockReset();
  zoomIn.mockReset();
  setPaletteActions({ undo: vi.fn(), redo: vi.fn(), zoomIn, zoomOut: vi.fn() });
  useVoiceStore.setState({ status: "idle", bubble: { kind: "hidden" } });
});
afterEach(() => {
  setPaletteActions(null);
  vi.useRealTimers();
});

describe("a destructive command asks first", () => {
  it("'delete layer' does nothing yet, and asks", () => {
    mount();
    act(() => toggleVoice());
    last().say("delete layer");
    expect(deleteLayer).not.toHaveBeenCalled();
    expect(bubble()?.textContent).toContain("Delete Layer?");
    expect(bubble()?.textContent).toContain("Say yes or press Enter");
  });

  it("…listens for the answer on its own: 'yes' runs it once", () => {
    mount();
    act(() => toggleVoice());
    last().say("delete layer");
    expect(created).toHaveLength(2);
    expect(last().started).toBe(true);
    last().say("yes");
    expect(deleteLayer).toHaveBeenCalledOnce();
    expect(bubble()?.textContent).toContain("Delete Layer");
  });

  it("…Enter runs it once", () => {
    mount();
    act(() => toggleVoice());
    last().say("delete layer");
    act(() => {
      fireEvent.keyDown(window, { key: "Enter" });
    });
    expect(deleteLayer).toHaveBeenCalledOnce();
    // The answer listener is gone: a second Enter does not run it again.
    act(() => {
      fireEvent.keyDown(window, { key: "Enter" });
    });
    expect(deleteLayer).toHaveBeenCalledOnce();
  });

  it("…'no' cancels", () => {
    mount();
    act(() => toggleVoice());
    last().say("delete layer");
    last().say("no");
    expect(deleteLayer).not.toHaveBeenCalled();
    expect(bubble()?.textContent).toContain("Cancelled");
  });

  it("…Escape cancels, and closes the voice tool (voiceClose.test.tsx)", () => {
    mount();
    act(() => toggleVoice());
    last().say("delete layer");
    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    expect(deleteLayer).not.toHaveBeenCalled();
    expect(bubble()).toBeNull();
  });

  it("…anything that isn't yes cancels (never a guess)", () => {
    mount();
    act(() => toggleVoice());
    last().say("delete layer");
    last().say("zoom in");
    expect(deleteLayer).not.toHaveBeenCalled();
    expect(zoomIn).not.toHaveBeenCalled();
  });

  it("…8 s with no answer cancels", () => {
    vi.useFakeTimers();
    mount();
    act(() => toggleVoice());
    last().say("delete layer");
    act(() => {
      vi.advanceTimersByTime(CONFIRM_MS);
    });
    act(() => {
      fireEvent.keyDown(window, { key: "Enter" });
    });
    expect(deleteLayer).not.toHaveBeenCalled();
  });
});

describe("everything else still runs at once", () => {
  it("typed 'delete layer' asks too, and only Enter / Escape answer (nothing listens)", () => {
    mount();
    act(() => toggleVoice());
    last().say("blah");
    const field = screen.getByTestId("voice-field") as HTMLInputElement;
    act(() => {
      fireEvent.change(field, { target: { value: "delete layer" } });
    });
    const before = created.length;
    act(() => {
      fireEvent.submit(field.form!);
    });
    expect(deleteLayer).not.toHaveBeenCalled();
    expect(bubble()?.textContent).toContain("Delete Layer?");
    expect(bubble()?.textContent).toContain("Press Enter to run it");
    expect(created).toHaveLength(before);
    act(() => {
      fireEvent.keyDown(window, { key: "Enter" });
    });
    expect(deleteLayer).toHaveBeenCalledOnce();
  });

  it("'zoom in' runs with no confirm", () => {
    mount();
    act(() => toggleVoice());
    last().say("zoom in");
    expect(zoomIn).toHaveBeenCalledOnce();
    expect(created).toHaveLength(1);
  });
});
