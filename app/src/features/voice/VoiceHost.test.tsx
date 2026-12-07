// @vitest-environment jsdom
//
// The voice controller end to end, with a fake recognizer standing in for the
// browser's: click (toggle) → listening bubble → live words → the command runs
// with no confirm step → the bubble says what it did. Plus the two ways it
// can't run: no recognizer (Firefox) and a blocked microphone.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setPaletteActions } from "@/features/commandPalette";
import { useUIStore } from "@/stores/useUIStore";
import { VoiceController } from "./VoiceHost";
import { MicButton } from "./MicButton";
import { toggleVoice, useVoiceStore } from "./voiceStore";
import type { RecognitionLike, RecognitionResultEvent } from "./speech";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

const created: FakeRecognition[] = [];
/** The recognizer the controller made most recently. */
let last: FakeRecognition | null = null;
class FakeRecognition implements RecognitionLike {
  lang = "";
  continuous = true;
  interimResults = false;
  maxAlternatives = 1;
  started = false;
  stopped = false;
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
    last = created[created.length - 1] ?? null;
  }
  stop() {
    this.stopped = true;
    this.onend?.(new Event("end"));
  }
  abort() {
    this.onend?.(new Event("end"));
  }
  // ── drivers ──
  say(text: string, final: boolean, alts: string[] = []) {
    const r = Object.assign([{ transcript: text }, ...alts.map((transcript) => ({ transcript }))], {
      isFinal: final,
    });
    act(() => this.onresult?.({ resultIndex: 0, results: [r] }));
  }
  end() {
    act(() => this.onend?.(new Event("end")));
  }
  fail(error: string) {
    act(() => this.onerror?.({ error }));
    this.end();
  }
}

const zoomIn = vi.fn();
const undo = vi.fn();

function mount(compact = false, recognition: typeof FakeRecognition | null = FakeRecognition) {
  return render(
    <TooltipProvider>
      <MicButton />
      <VoiceController compact={compact} recognition={recognition} />
    </TooltipProvider>,
  );
}

const bubble = () => screen.queryByTestId("voice-bubble");
const field = () => screen.getByTestId("voice-field") as HTMLInputElement;

beforeEach(() => {
  last = null;
  created.length = 0;
  zoomIn.mockReset();
  undo.mockReset();
  setPaletteActions({ undo, redo: vi.fn(), zoomIn, zoomOut: vi.fn() });
  useUIStore.setState({ showGallery: false, masterTab: "tools" });
  useVoiceStore.setState({ status: "idle", bubble: { kind: "hidden" } });
});
afterEach(() => setPaletteActions(null));

describe("speak and go", () => {
  it("click → listening, one phrase, English, past a pause (docs/19 1a)", () => {
    mount();
    expect(useVoiceStore.getState().status).toBe("idle");
    act(() => screen.getByRole("button", { name: "Voice (Beta)" }).click());
    expect(last?.started).toBe(true);
    // The app, not the browser's first pause, decides when the phrase is over.
    expect(last?.continuous).toBe(true);
    expect(last?.interimResults).toBe(true);
    expect(last?.lang).toMatch(/^en/);
    expect(useVoiceStore.getState().status).toBe("listening");
    expect(bubble()?.textContent).toContain("Listening");
    expect(screen.getByRole("button", { name: "Voice (Beta)" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("shows the words live while you speak", () => {
    mount();
    act(() => toggleVoice());
    last!.say("zoom", false);
    expect(bubble()?.textContent).toContain("zoom");
  });

  it("runs the command as soon as the phrase ends — no confirm", () => {
    mount();
    act(() => toggleVoice());
    last!.say("Zoom in.", true);
    last!.end();
    expect(zoomIn).toHaveBeenCalledOnce();
    expect(bubble()?.textContent).toContain("Zoom in");
    expect(useVoiceStore.getState().status).toBe("idle");
  });

  it("tries the recognizer's other guesses", () => {
    mount();
    act(() => toggleVoice());
    last!.say("room in", true, ["zoom in"]);
    expect(zoomIn).toHaveBeenCalledOnce();
  });

  it("undo goes through the palette's own entry", () => {
    mount();
    act(() => toggleVoice());
    last!.say("undo that", true);
    expect(undo).toHaveBeenCalledOnce();
  });

  it("'gallery' opens the floating panel on desktop…", () => {
    mount(false);
    act(() => toggleVoice());
    last!.say("open the gallery", true);
    expect(useUIStore.getState().showGallery).toBe(true);
  });

  it("…and the master-bar tab in the compact layout", () => {
    mount(true);
    act(() => toggleVoice());
    last!.say("gallery", true);
    expect(useUIStore.getState().masterTab).toBe("gallery");
  });

  it("does nothing on words that name no command, and says so", () => {
    mount();
    act(() => toggleVoice());
    last!.say("make it pop", true);
    // Not a command, so it waits for more words (docs/19 1a) — until the
    // recognizer ends (or 1.2 s of silence, voiceListening.test.tsx).
    expect(bubble()?.textContent).not.toContain("Didn't match a command");
    last!.end();
    expect(zoomIn).not.toHaveBeenCalled();
    expect(bubble()?.textContent).toContain("Didn't match a command");
    // What was heard sits in the field, to fix and send.
    expect(field().value).toBe("make it pop");
  });

  it("clicking again while listening stops and uses what was heard", () => {
    mount();
    act(() => toggleVoice());
    act(() => toggleVoice());
    expect(last?.stopped).toBe(true);
    expect(useVoiceStore.getState().status).toBe("idle");
  });
});

describe("when it can't", () => {
  it("a blocked microphone shows as blocked, and keeps a field to type the command", () => {
    mount();
    act(() => toggleVoice());
    last!.fail("not-allowed");
    expect(useVoiceStore.getState().status).toBe("blocked");
    expect(bubble()?.textContent).toContain("Microphone blocked");
    fireEvent.change(field(), { target: { value: "zoom in" } });
    fireEvent.submit(field().closest("form")!);
    expect(zoomIn).toHaveBeenCalledOnce();
  });

  it("no speech: listens again (twice, same press) before saying so", () => {
    mount();
    act(() => toggleVoice());
    last!.fail("no-speech");
    expect(created).toHaveLength(2);
    expect(bubble()?.textContent).toContain("Didn't catch that, still listening");
    expect(useVoiceStore.getState().status).toBe("listening");
    last!.fail("no-speech");
    expect(created).toHaveLength(3);
    last!.fail("no-speech");
    expect(created).toHaveLength(3);
    expect(bubble()?.textContent).toContain("Didn't hear anything");
    // …with the field, to type it instead.
    expect(field().value).toBe("");
    expect(useVoiceStore.getState().status).toBe("idle");
  });

  it("no microphone (audio-capture) says so, and does NOT mark the mic blocked", () => {
    mount();
    act(() => toggleVoice());
    last!.fail("audio-capture");
    expect(bubble()?.textContent).toContain("No microphone found");
    expect(useVoiceStore.getState().status).toBe("idle");
  });

  it("a recognizer that can't start says so instead of a mic stuck on listening", () => {
    class Throws extends FakeRecognition {
      start(): void {
        throw new DOMException("already started", "InvalidStateError");
      }
    }
    mount(false, Throws);
    act(() => toggleVoice());
    expect(useVoiceStore.getState().status).toBe("idle");
    expect(bubble()?.textContent).toContain("Voice stopped");
  });

  it("no recognizer (Firefox): unsupported, never starts, button stays hoverable", () => {
    mount(false, null);
    expect(useVoiceStore.getState().status).toBe("unsupported");
    const btn = screen.getByRole("button", { name: "Voice (Beta)" });
    expect(btn.getAttribute("aria-disabled")).toBe("true");
    expect(btn.hasAttribute("disabled")).toBe(false);
    act(() => btn.click());
    expect(last).toBeNull();
    // The field opens instead: typing still works without a recognizer.
    expect(document.activeElement).toBe(field());
    act(() => {
      fireEvent.change(field(), { target: { value: "zoom in" } });
    });
    act(() => {
      fireEvent.submit(field().form!);
    });
    expect(zoomIn).toHaveBeenCalledOnce();
  });
});

describe("the field: fix the words, or type them", () => {
  const type = (text: string) =>
    act(() => {
      fireEvent.change(field(), { target: { value: text } });
    });
  const enter = () =>
    act(() => {
      fireEvent.submit(field().form!);
    });

  it("a miss: fix the words and press Enter — the fixed command runs", () => {
    mount();
    act(() => toggleVoice());
    last!.say("zoom it", true);
    last!.end();
    expect(zoomIn).not.toHaveBeenCalled();
    // Not focused on its own: the app's shortcuts keep working.
    expect(document.activeElement).not.toBe(field());
    type("zoom in");
    enter();
    expect(zoomIn).toHaveBeenCalledOnce();
    expect(bubble()?.textContent).toContain("Zoom in");
    expect(screen.queryByTestId("voice-field")).toBeNull();
  });

  it("typed words that still name nothing keep the field up, and never run a guess", () => {
    mount();
    act(() => toggleVoice());
    last!.say("blah", true);
    last!.end();
    type("make it pop");
    enter();
    expect(zoomIn).not.toHaveBeenCalled();
    expect(bubble()?.textContent).toContain("Didn't match a command");
    expect(field().value).toBe("make it pop");
  });

  it("the pencil while listening: stops without running, the words in a focused field", () => {
    mount();
    act(() => toggleVoice());
    last!.say("zoom", false);
    act(() => screen.getByRole("button", { name: "Edit the words" }).click());
    expect(useVoiceStore.getState().status).toBe("idle");
    expect(zoomIn).not.toHaveBeenCalled();
    expect(field().value).toBe("zoom");
    expect(document.activeElement).toBe(field());
    type("zoom in");
    enter();
    expect(zoomIn).toHaveBeenCalledOnce();
  });

  it("Escape in the field closes it, and runs nothing", () => {
    mount();
    act(() => toggleVoice());
    last!.say("zoom it", true);
    last!.end();
    type("zoom in");
    act(() => {
      fireEvent.keyDown(field(), { key: "Escape" });
    });
    expect(bubble()).toBeNull();
    expect(zoomIn).not.toHaveBeenCalled();
  });

  it("a suggestion clicked runs through the same matcher", () => {
    mount();
    act(() => toggleVoice());
    last!.say("zoom please", true);
    last!.end();
    const zoomInSuggestion = screen.queryByRole("button", { name: "Zoom in" });
    expect(zoomInSuggestion).toBeTruthy();
    act(() => zoomInSuggestion!.click());
    expect(zoomIn).toHaveBeenCalledOnce();
  });
});
