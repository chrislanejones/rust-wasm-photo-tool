// @vitest-environment jsdom
//
// The listening bubble, clearer (12-07-2026 plan, 1c items 4–6):
//   4. "Listening…" then the words as they arrive, a visible countdown while
//      the 1.2 s end-of-phrase silence runs, and a Stop button that ends with
//      no command;
//   5. the first press in a browser shows a one-line tip, once, ever;
//   6. when listening restarts after an early end, it says so instead of
//      restarting silently.
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setPaletteActions } from "@/features/commandPalette";
import { TIP_KEY, VoiceController } from "./VoiceHost";
import { toggleVoice, useVoiceStore } from "./voiceStore";
import type { RecognitionLike, RecognitionResultEvent } from "./speech";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

const created: FakeRecognition[] = [];
const last = () => created[created.length - 1]!;
class FakeRecognition implements RecognitionLike {
  lang = "";
  continuous = true;
  interimResults = false;
  maxAlternatives = 1;
  aborted = false;
  onstart = null;
  onaudiostart: ((e: Event) => void) | null = null;
  onresult: ((e: RecognitionResultEvent) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: ((e: Event) => void) | null = null;
  constructor() {
    created.push(this);
  }
  start() {}
  stop() {
    this.onend?.(new Event("end"));
  }
  abort() {
    this.aborted = true;
    this.onend?.(new Event("end"));
  }
  interim(text: string) {
    const r = Object.assign([{ transcript: text }], { isFinal: false });
    act(() => this.onresult?.({ resultIndex: 0, results: [r] }));
  }
  /** Ended on its own before a word (Safari after a short silence). */
  endEarly() {
    act(() => this.onend?.(new Event("end")));
  }
}

const zoomIn = vi.fn();
const bubble = () => screen.queryByTestId("voice-bubble");

function mount() {
  return render(
    <TooltipProvider>
      <VoiceController compact={false} recognition={FakeRecognition} />
    </TooltipProvider>,
  );
}

beforeEach(() => {
  created.length = 0;
  zoomIn.mockReset();
  setPaletteActions({ undo: vi.fn(), redo: vi.fn(), zoomIn, zoomOut: vi.fn() });
  useVoiceStore.setState({ enabled: true, status: "idle", bubble: { kind: "hidden" }, helpOpen: false });
  localStorage.setItem(TIP_KEY, "1");
});
afterEach(() => setPaletteActions(null));

describe("4. a clearer listening state", () => {
  it("'Listening…' first, then the words as they arrive", () => {
    mount();
    act(() => toggleVoice());
    expect(bubble()?.textContent).toContain("Listening…");
    last().interim("zoom");
    expect(bubble()?.textContent).toContain("zoom");
  });

  it("a countdown shows while the end-of-phrase silence runs", () => {
    mount();
    act(() => toggleVoice());
    expect(screen.queryByTestId("voice-countdown")).toBeNull();
    last().interim("zoom");
    expect(screen.getByTestId("voice-countdown")).toBeTruthy();
  });

  it("Stop ends listening with no command run", () => {
    mount();
    act(() => toggleVoice());
    const rec = last();
    rec.interim("zoom in");
    act(() => screen.getByRole("button", { name: "Stop" }).click());
    expect(rec.aborted).toBe(true);
    expect(zoomIn).not.toHaveBeenCalled();
    expect(bubble()).toBeNull();
    expect(useVoiceStore.getState().status).toBe("idle");
  });
});

describe("5. the first-use tip", () => {
  const TIP = "Try “zoom in”, “brush”, “undo”. Say “what can I say” for more.";

  it("shows on the first press, once, and not again after a reload", () => {
    localStorage.removeItem(TIP_KEY);
    const view = mount();
    act(() => toggleVoice());
    expect(bubble()?.textContent).toContain(TIP);
    act(() => screen.getByRole("button", { name: "Close voice" }).click());
    act(() => toggleVoice());
    expect(bubble()?.textContent).not.toContain(TIP);
    act(() => screen.getByRole("button", { name: "Close voice" }).click());
    // A reload: a fresh controller, the same browser storage.
    view.unmount();
    mount();
    act(() => toggleVoice());
    expect(bubble()?.textContent).not.toContain(TIP);
  });
});

describe("6. a restart says so", () => {
  it("after an early end it says 'Didn't catch that, still listening'", () => {
    mount();
    act(() => toggleVoice());
    last().endEarly();
    expect(created).toHaveLength(2);
    expect(bubble()?.textContent).toContain("Didn't catch that, still listening");
  });
});
