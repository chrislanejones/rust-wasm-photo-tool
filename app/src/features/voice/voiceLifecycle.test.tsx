// @vitest-environment jsdom
//
// Voice recovery, day 1 (docs/19, "Day 1"): the listening session's edges,
// against a fake recognizer whose every event the test sends by hand.
//
//   • a recognizer that never answers is a "didn't start", not 8 s of
//     "Listening…" over a dead mic
//   • a session the app cancels ends even if the recognizer never says so
//   • one phrase runs at most once, whatever the recognizer repeats
//   • ✕ / Esc drop the phrase: a result that arrives later runs nothing
//   • the end-of-phrase silence starts only once there are words
//   • guesses that disagree are offered, never picked; "don't" runs nothing
//   • with AI and online features off, local commands still run, and voice
//     makes no request of its own
//
// STUBBED: no microphone and no speech service is involved. A real-browser
// pass is a separate, by-hand check (docs/19).
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setPaletteActions } from "@/features/commandPalette";
import { useUIStore } from "@/stores/useUIStore";
import { VoiceController } from "./VoiceHost";
import { toggleVoice, useVoiceStore } from "./voiceStore";
import { END_GRACE_MS, MAX_LISTEN_MS, resetVoiceSessionMemory, SILENCE_MS, START_TIMEOUT_MS } from "./speech";
import type { RecognitionLike, RecognitionResultEvent } from "./speech";
import { clearVoiceDiagnostics, setVoiceDiagnostics, useVoiceDiagnostics } from "./voiceDiagnostics";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

type Result = { transcript: string }[] & { isFinal: boolean };
const created: FakeRecognition[] = [];
const last = () => created[created.length - 1]!;

/** Sends nothing on its own: `start()` and `stop()` only record. */
class FakeRecognition implements RecognitionLike {
  lang = "";
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  started = false;
  stopped = false;
  aborted = false;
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
  }
  stop() {
    this.stopped = true;
  }
  abort() {
    this.aborted = true;
  }
  // ── what the test sends ──
  begin() {
    act(() => this.onstart?.(new Event("start")));
  }
  result(alts: string[], final: boolean) {
    const r: Result = Object.assign(alts.map((transcript) => ({ transcript })), { isFinal: final });
    act(() => this.onresult?.({ resultIndex: 0, results: [r] }));
  }
  end() {
    act(() => this.onend?.(new Event("end")));
  }
}

const zoomIn = vi.fn();
const undo = vi.fn();
const redo = vi.fn();
const bubble = () => screen.queryByTestId("voice-bubble")?.textContent ?? null;
const status = () => useVoiceStore.getState().status;
const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

/** What the Permissions API says about the microphone. */
let micPermission: PermissionState = "granted";

async function mount() {
  Object.defineProperty(navigator, "permissions", {
    configurable: true,
    value: {
      query: () =>
        Promise.resolve({ state: micPermission, addEventListener: () => {}, removeEventListener: () => {} }),
    },
  });
  render(
    <TooltipProvider>
      <VoiceController compact={false} recognition={FakeRecognition} />
    </TooltipProvider>,
  );
  // The permission answer arrives on a microtask.
  await act(async () => {});
}

/** Press, and the recognizer answers. */
function listen() {
  act(() => toggleVoice());
  last().begin();
  return last();
}

beforeEach(() => {
  micPermission = "granted";
  vi.useFakeTimers();
  created.length = 0;
  resetVoiceSessionMemory();
  zoomIn.mockReset();
  undo.mockReset();
  redo.mockReset();
  setPaletteActions({ undo, redo, zoomIn, zoomOut: vi.fn() });
  useVoiceStore.setState({ enabled: true, status: "idle", bubble: { kind: "hidden" }, helpOpen: false });
  localStorage.setItem("image-horse-voice-tip-seen", "1");
  localStorage.setItem("image-horse-voice-online-note", "1");
});
afterEach(() => {
  setPaletteActions(null);
  setVoiceDiagnostics(false);
  vi.useRealTimers();
});

describe("a recognizer that never starts", () => {
  it("says the mic didn't start, keeps the field, and leaves nothing listening", async () => {
    await mount();
    act(() => toggleVoice());
    expect(bubble()).toContain("Starting the microphone…");
    advance(START_TIMEOUT_MS - 1);
    expect(status()).toBe("listening");
    advance(1);
    expect(last().aborted).toBe(true);
    expect(status()).toBe("idle");
    expect(bubble()).toContain("The microphone didn't start");
    expect(screen.getByTestId("voice-field")).toBeTruthy();
    // No restart after a dead start: one recognizer, one try.
    expect(created).toHaveLength(1);
  });

  it("a result that arrives after the timeout runs nothing", async () => {
    await mount();
    act(() => toggleVoice());
    const rec = last();
    advance(START_TIMEOUT_MS);
    rec.result(["zoom in"], true);
    rec.end();
    expect(zoomIn).not.toHaveBeenCalled();
  });

  it("with the 'Allow microphone?' prompt still open, no start timeout: the 8 s limit, then it says so", async () => {
    micPermission = "prompt";
    await mount();
    act(() => toggleVoice());
    advance(START_TIMEOUT_MS * 1.5);
    expect(status()).toBe("listening");
    expect(bubble()).toContain("Starting the microphone…");
    // The 8 s cap stops it; a recognizer that never answers never ends
    // either, so the grace ends it, and the bubble says why.
    advance(MAX_LISTEN_MS - START_TIMEOUT_MS * 1.5 + END_GRACE_MS);
    expect(status()).toBe("idle");
    expect(bubble()).toContain("The microphone didn't start");
  });

  it("the typed field still runs a command after it", async () => {
    await mount();
    act(() => toggleVoice());
    advance(START_TIMEOUT_MS);
    fireEvent.change(screen.getByTestId("voice-field"), { target: { value: "undo" } });
    fireEvent.submit(screen.getByTestId("voice-field").closest("form")!);
    expect(undo).toHaveBeenCalledOnce();
  });
});

describe("cancelling", () => {
  it("the pencil mid-phrase, with a recognizer that never reports its end: the mic still goes idle", async () => {
    await mount();
    const rec = listen();
    rec.result(["zoom"], false);
    act(() => screen.getByRole("button", { name: "Edit the words" }).click());
    expect(rec.aborted).toBe(true);
    advance(END_GRACE_MS);
    expect(status()).toBe("idle");
    expect(zoomIn).not.toHaveBeenCalled();
  });

  it("the pencil before the recognizer answers: the edit field stays, no 'didn't start' error", async () => {
    await mount();
    act(() => toggleVoice());
    advance(START_TIMEOUT_MS - 500);
    act(() => screen.getByRole("button", { name: "Edit the words" }).click());
    fireEvent.change(screen.getByTestId("voice-field"), { target: { value: "und" } });
    advance(START_TIMEOUT_MS);
    expect(bubble()).not.toContain("The microphone didn't start");
    expect((screen.getByTestId("voice-field") as HTMLInputElement).value).toBe("und");
  });

  it("✕ drops the phrase: a final that arrives afterwards runs nothing", async () => {
    await mount();
    const rec = listen();
    rec.result(["zoom"], false);
    act(() => screen.getByRole("button", { name: "Close voice" }).click());
    rec.result(["zoom in"], true);
    rec.end();
    advance(SILENCE_MS + END_GRACE_MS);
    expect(zoomIn).not.toHaveBeenCalled();
    expect(bubble()).toBeNull();
    expect(status()).toBe("idle");
  });

  it("Esc does the same", async () => {
    await mount();
    const rec = listen();
    rec.result(["undo"], false);
    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    rec.result(["undo"], true);
    rec.end();
    expect(undo).not.toHaveBeenCalled();
  });
});

describe("one phrase runs at most once", () => {
  it("the same final twice, then end, then a stray end: one zoom", async () => {
    await mount();
    const rec = listen();
    rec.result(["zoom in"], true);
    rec.result(["zoom in"], true);
    rec.end();
    rec.end();
    advance(SILENCE_MS + END_GRACE_MS);
    expect(zoomIn).toHaveBeenCalledOnce();
  });

  it("silence end, then the recognizer's late final and end: one undo", async () => {
    await mount();
    const rec = listen();
    rec.result(["undo"], false);
    advance(SILENCE_MS);
    expect(rec.stopped).toBe(true);
    rec.result(["undo"], true);
    rec.end();
    advance(END_GRACE_MS);
    expect(undo).toHaveBeenCalledOnce();
  });

  it("Stop, then a final, then end: one undo", async () => {
    await mount();
    const rec = listen();
    rec.result(["undo"], false);
    act(() => screen.getByRole("button", { name: "Stop" }).click());
    rec.result(["undo"], true);
    rec.end();
    advance(END_GRACE_MS);
    expect(undo).toHaveBeenCalledOnce();
  });
});

describe("the first word isn't cut off", () => {
  it("no words yet: no end-of-phrase countdown, still listening well past the silence time", async () => {
    await mount();
    listen();
    advance(SILENCE_MS * 2);
    expect(status()).toBe("listening");
    expect(screen.queryByTestId("voice-countdown")).toBeNull();
  });
});

describe("unconfirmed words", () => {
  it("a number still in progress when the phrase ends is offered, not run", async () => {
    await mount();
    const rec = listen();
    rec.result(["zoom to fifty"], false);
    advance(SILENCE_MS);
    rec.end();
    expect(bubble()).toContain("Check the number, then press Enter");
    act(() => screen.getByRole("button", { name: "Zoom 50 %" }).click());
    // The chip goes through the same matcher; no set-zoom road in this test,
    // so it reports it can't, and nothing else ran.
    expect(zoomIn).not.toHaveBeenCalled();
  });

  it("a confirmed number runs", async () => {
    await mount();
    const rec = listen();
    rec.result(["zoom to one hundred"], true);
    rec.end();
    expect(bubble()).not.toContain("Check the number");
  });
});

describe("guesses that disagree, and negations", () => {
  it("'undo' vs 'redo': both offered, neither runs; the chosen one runs once", async () => {
    await mount();
    const rec = listen();
    rec.result(["undo", "redo"], true);
    advance(SILENCE_MS);
    rec.end();
    expect(bubble()).toContain("Heard two different commands — pick one");
    expect(undo).not.toHaveBeenCalled();
    expect(redo).not.toHaveBeenCalled();
    act(() => screen.getByRole("button", { name: "Redo" }).click());
    expect(redo).toHaveBeenCalledOnce();
    expect(undo).not.toHaveBeenCalled();
  });

  it.each(["don't undo", "do not undo", "not zoom in"])("%j runs nothing and offers nothing", async (said) => {
    await mount();
    const rec = listen();
    rec.result([said], true);
    advance(SILENCE_MS);
    rec.end();
    expect(undo).not.toHaveBeenCalled();
    expect(zoomIn).not.toHaveBeenCalled();
    expect(bubble()).toContain("nothing ran");
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });
});

describe("with AI and online features off", () => {
  it("local commands run, and voice makes no request of its own", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    useUIStore.setState({ onlineFeaturesEnabled: false });
    await mount();
    for (const said of ["zoom in", "undo"]) {
      const rec = listen();
      rec.result([said], true);
      rec.end();
    }
    expect(zoomIn).toHaveBeenCalledOnce();
    expect(undo).toHaveBeenCalledOnce();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});

describe("diagnostics (opt-in, memory only)", () => {
  it("off: records nothing", async () => {
    clearVoiceDiagnostics();
    await mount();
    const rec = listen();
    rec.result(["zoom in"], true);
    rec.end();
    expect(useVoiceDiagnostics.getState().events).toHaveLength(0);
  });

  it("on: the press, the recognizer's events, the match and what ran, in order", async () => {
    setVoiceDiagnostics(true);
    await mount();
    const rec = listen();
    rec.result(["zoom in"], true);
    rec.end();
    const types = useVoiceDiagnostics.getState().events.map((e) => e.type);
    expect(types).toEqual(expect.arrayContaining(["press", "start-called", "start", "result-final", "resolve-match", "ran"]));
    expect(types.indexOf("press")).toBeLessThan(types.indexOf("ran"));
  });
});
