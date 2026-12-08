// @vitest-environment jsdom
//
// Phase 1 of docs/19-Voice-Commands.md, against a fake recognizer that behaves
// like Chrome's in continuous mode: results accumulate in one list, `resultIndex`
// is the first one that changed, and `stop()` ends with an `end` event.
//
//   1a  patient listening: a pause doesn't end the phrase; 1.2 s of silence or
//       8 s does; a final that names a command ends at once
//   1b  one microphone: the meter never opens its own capture
//   1c  the app's words boosted where SpeechRecognitionPhrase exists, and a
//       refusal retries the same press without them
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setPaletteActions } from "@/features/commandPalette";
import { VoiceController } from "./VoiceHost";
import { toggleVoice, useVoiceStore } from "./voiceStore";
import { END_GRACE_MS, listenForCommand, resetVoiceSessionMemory, SILENCE_MS, MAX_LISTEN_MS } from "./speech";
import type { RecognitionLike, RecognitionResultEvent } from "./speech";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

type Alt = { transcript: string };
type Result = Alt[] & { isFinal: boolean };

const created: FakeRecognition[] = [];
const last = () => created[created.length - 1]!;
let refusePhrases = false;

class FakeRecognition implements RecognitionLike {
  lang = "";
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  phrases: unknown[] = [];
  started = false;
  stopped = false;
  results: Result[] = [];
  onstart: ((e: Event) => void) | null = null;
  onaudiostart: ((e: Event) => void) | null = null;
  onsoundstart: ((e: Event) => void) | null = null;
  onspeechstart: ((e: Event) => void) | null = null;
  onspeechend: ((e: Event) => void) | null = null;
  onresult: ((e: RecognitionResultEvent) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: ((e: Event) => void) | null = null;
  constructor() {
    created.push(this);
  }
  start() {
    this.started = true;
    // A real recognizer answers `start` at once (voiceLifecycle.test.tsx
    // covers one that never does).
    this.onstart?.(new Event("start"));
    if (refusePhrases && this.phrases.length) {
      // What a recognizer that can't bias does: an error, then end.
      queueMicrotask(() => {
        this.onerror?.({ error: "phrases-not-supported" });
        this.onend?.(new Event("end"));
      });
    }
  }
  stop() {
    this.stopped = true;
    this.onend?.(new Event("end"));
  }
  abort() {
    this.onend?.(new Event("end"));
  }
  /** Words so far (interim) — replaces the current in-progress result. */
  hear(text: string) {
    const i = this.results.length && !this.results[this.results.length - 1]!.isFinal ? this.results.length - 1 : this.results.length;
    this.results[i] = Object.assign([{ transcript: text }], { isFinal: false });
    act(() => this.onresult?.({ resultIndex: i, results: this.results }));
  }
  /** The in-progress result becomes final (the recognizer's own end of a segment). */
  settle(text: string) {
    const i = this.results.length && !this.results[this.results.length - 1]!.isFinal ? this.results.length - 1 : this.results.length;
    this.results[i] = Object.assign([{ transcript: text }], { isFinal: true });
    act(() => this.onresult?.({ resultIndex: i, results: this.results }));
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
  vi.useFakeTimers();
  created.length = 0;
  refusePhrases = false;
  resetVoiceSessionMemory();
  zoomIn.mockReset();
  setPaletteActions({ undo: vi.fn(), redo: vi.fn(), zoomIn, zoomOut: vi.fn() });
  useVoiceStore.setState({ status: "idle", bubble: { kind: "hidden" } });
  delete (window as { SpeechRecognitionPhrase?: unknown }).SpeechRecognitionPhrase;
});
afterEach(() => {
  setPaletteActions(null);
  vi.useRealTimers();
});

describe("1a. patient listening", () => {
  it("listens past a pause: continuous mode", () => {
    mount();
    act(() => toggleVoice());
    expect(last().continuous).toBe(true);
  });

  it("'um' … pause … 'zoom in' runs zoom in", () => {
    mount();
    act(() => toggleVoice());
    last().settle("um");
    act(() => {
      vi.advanceTimersByTime(SILENCE_MS - 200);
    });
    expect(useVoiceStore.getState().status).toBe("listening");
    last().hear("zoom");
    last().settle("zoom in");
    expect(zoomIn).toHaveBeenCalledOnce();
  });

  it("a final that names a command ends at once, without waiting for silence", () => {
    mount();
    act(() => toggleVoice());
    last().settle("zoom in");
    expect(zoomIn).toHaveBeenCalledOnce();
    expect(last().stopped).toBe(true);
  });

  it("silence after words that name nothing ends the phrase at 1.2 s, and says so", () => {
    mount();
    act(() => toggleVoice());
    last().settle("um");
    act(() => {
      vi.advanceTimersByTime(SILENCE_MS);
    });
    expect(last().stopped).toBe(true);
    expect(bubble()?.textContent).toContain("Didn't match a command");
  });

  it("never listens longer than 8 s", () => {
    mount();
    act(() => toggleVoice());
    for (let t = 0; t < MAX_LISTEN_MS; t += 1000) {
      last().hear(`blah ${t}`);
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    }
    expect(last().stopped).toBe(true);
  });

  it("an error after words (the network drops) never runs what was half-heard", () => {
    mount();
    act(() => toggleVoice());
    last().hear("zoom in");
    act(() => last().onerror?.({ error: "network" }));
    act(() => last().onend?.(new Event("end")));
    expect(zoomIn).not.toHaveBeenCalled();
    expect(bubble()?.textContent).not.toContain("Zoom in");
  });

  it("interim words alone (stopped before a final) still count", () => {
    mount();
    act(() => toggleVoice());
    last().hear("zoom in");
    act(() => toggleVoice()); // press again: stop and use what was heard
    expect(zoomIn).toHaveBeenCalledOnce();
  });
});

describe("robust listening", () => {
  it("a recognizer that ends on its own before a word starts again (same press)", () => {
    mount();
    act(() => toggleVoice());
    act(() => last().onend?.(new Event("end")));
    expect(created).toHaveLength(2);
    expect(useVoiceStore.getState().status).toBe("listening");
    last().settle("zoom in");
    expect(zoomIn).toHaveBeenCalledOnce();
  });

  it("…but not once the time is nearly up: it closes", () => {
    mount();
    act(() => toggleVoice());
    act(() => {
      vi.advanceTimersByTime(MAX_LISTEN_MS - SILENCE_MS);
    });
    act(() => last().onend?.(new Event("end")));
    expect(created).toHaveLength(1);
    expect(useVoiceStore.getState().status).toBe("idle");
    expect(bubble()).toBeNull();
  });

  it("stop() with no end event from the recognizer: the phrase still ends", () => {
    mount();
    act(() => toggleVoice());
    // A recognizer that never reports its end.
    last().stop = () => {};
    last().abort = () => {};
    last().hear("zoom in");
    act(() => toggleVoice());
    expect(useVoiceStore.getState().status).toBe("listening");
    act(() => {
      vi.advanceTimersByTime(END_GRACE_MS);
    });
    expect(useVoiceStore.getState().status).toBe("idle");
    expect(zoomIn).toHaveBeenCalledOnce();
  });
});

describe("one session owns the bubble", () => {
  it("an aborted session's late error and end leave the next session alone", () => {
    const first = render(
      <TooltipProvider>
        <VoiceController compact={false} recognition={FakeRecognition} />
      </TooltipProvider>,
    );
    act(() => toggleVoice());
    const old = last();
    // A real browser reports the abort later, not inside abort().
    old.abort = () => {};
    first.unmount();
    mount();
    act(() => toggleVoice());
    expect(created).toHaveLength(2);
    act(() => {
      old.onerror?.({ error: "aborted" });
      old.onend?.(new Event("end"));
    });
    expect(useVoiceStore.getState().status).toBe("listening");
    expect(bubble()?.textContent).toContain("Listening");
    last().settle("zoom in");
    expect(zoomIn).toHaveBeenCalledOnce();
  });
});

describe("1b. one microphone", () => {
  it("the meter never opens its own capture", () => {
    const getUserMedia = vi.fn(() => new Promise<MediaStream>(() => {}));
    Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia }, configurable: true });
    mount();
    act(() => toggleVoice());
    act(() => last().onaudiostart?.(new Event("audiostart")));
    act(() => last().onsoundstart?.(new Event("soundstart")));
    last().hear("zoom");
    expect(getUserMedia).not.toHaveBeenCalled();
    Object.defineProperty(navigator, "mediaDevices", { value: undefined, configurable: true });
  });
});

describe("1c. the app's words, boosted", () => {
  class FakePhrase {
    constructor(
      public phrase: string,
      public boost = 1,
    ) {}
  }

  it("no SpeechRecognitionPhrase in this browser: no phrases set", () => {
    mount();
    act(() => toggleVoice());
    expect(last().phrases).toEqual([]);
  });

  it("sets the starter commands and tool names as boosted phrases", () => {
    (window as { SpeechRecognitionPhrase?: unknown }).SpeechRecognitionPhrase = FakePhrase;
    mount();
    act(() => toggleVoice());
    const words = (last().phrases as FakePhrase[]).map((p) => p.phrase);
    expect(words).toContain("zoom in");
    expect(words).toContain("undo");
    expect(words.length).toBeGreaterThan(10);
    expect((last().phrases as FakePhrase[]).every((p) => p.boost > 1 && p.boost <= 10)).toBe(true);
  });

  it("a recognizer that refuses phrases: the same press retries without them, and the command runs", async () => {
    (window as { SpeechRecognitionPhrase?: unknown }).SpeechRecognitionPhrase = FakePhrase;
    refusePhrases = true;
    mount();
    act(() => toggleVoice());
    await act(async () => {
      await Promise.resolve();
    });
    expect(created).toHaveLength(2);
    expect(last().phrases).toEqual([]);
    expect(last().started).toBe(true);
    expect(bubble()?.textContent).toContain("Listening");
    last().settle("zoom in");
    expect(zoomIn).toHaveBeenCalledOnce();
  });

  it("…and the next press doesn't try phrases again", async () => {
    (window as { SpeechRecognitionPhrase?: unknown }).SpeechRecognitionPhrase = FakePhrase;
    refusePhrases = true;
    mount();
    act(() => toggleVoice());
    await act(async () => {
      await Promise.resolve();
    });
    last().settle("zoom in");
    act(() => toggleVoice());
    expect(last().phrases).toEqual([]);
  });

  // The refusal arrives as an error, then the end. Canceling in between must
  // not let that end start the retry: the mic would turn back on after the user
  // turned it off, with nothing left that could stop it.
  const refusedThenCanceled = (cancel: (h: { stop: () => void; abort: () => void }) => void) => {
    (window as { SpeechRecognitionPhrase?: unknown }).SpeechRecognitionPhrase = FakePhrase;
    const onEnd = vi.fn();
    const handle = listenForCommand(
      FakeRecognition,
      "en-US",
      { onFinal: vi.fn(), onError: vi.fn(), onEnd },
      { phrases: ["zoom in"] },
    );
    expect(created).toHaveLength(1);
    last().onerror?.({ error: "phrases-not-supported" });
    cancel(handle);
    return onEnd;
  };

  it("aborted between the refusal and its end: no second recognizer starts", () => {
    const onEnd = refusedThenCanceled((h) => h.abort());
    expect(created).toHaveLength(1);
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it("stopped between the refusal and its end: no second recognizer starts", () => {
    const onEnd = refusedThenCanceled((h) => h.stop());
    expect(created).toHaveLength(1);
    expect(onEnd).toHaveBeenCalledOnce();
  });
});
