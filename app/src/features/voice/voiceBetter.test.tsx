// @vitest-environment jsdom
//
// Hearing better (docs/19, 2026-12-29), through the real controller: the
// recognizer's second guess, a change of language with the mic on, the bubble
// that says what it heard and what it will do, and the diagnostics' list.
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setPaletteActions } from "@/features/commandPalette";
import { showLanguage } from "@/lib/i18n";
import type { RecognitionCtor, RecognitionResultEvent } from "./speech";
import { clearVoiceDiagnostics, setVoiceDiagnostics, useVoiceDiagnostics } from "./voiceDiagnostics";
import { VoiceController } from "./VoiceHost";
import { toggleVoice, useVoiceStore } from "./voiceStore";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

/** Every recognizer made, oldest first. Its end comes a tick after the abort,
 *  as a browser's does. */
let made: Stub[] = [];
class Stub {
  lang = "";
  state: "new" | "on" | "ended" = "new";
  onresult: ((e: RecognitionResultEvent) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  constructor() {
    made.push(this);
  }
  start() {
    expect(made.filter((r) => r !== this && r.state === "on"), "one recognizer at a time").toEqual([]);
    this.state = "on";
  }
  stop() {
    this.end();
  }
  abort() {
    queueMicrotask(() => {
      this.onerror?.({ error: "aborted" });
      this.end();
    });
  }
  end() {
    if (this.state === "ended") return;
    this.state = "ended";
    this.onend?.();
  }
  hear(guesses: string[], isFinal: boolean) {
    this.onresult?.({ resultIndex: 0, results: [Object.assign(guesses.map((transcript) => ({ transcript })), { isFinal })] });
  }
}
const live = () => made.at(-1)!;
const bubble = () => screen.getByTestId("voice-bubble").textContent ?? "";
const zoomIn = vi.fn();
const undo = vi.fn();

const listen = async (language: "en-US" | "es" | "fr") => {
  await showLanguage(language);
  render(<VoiceController compact={false} recognition={Stub as unknown as RecognitionCtor} />);
  act(() => toggleVoice());
};
const type = (text: string) => {
  act(() => useVoiceStore.setState({ bubble: { kind: "edit", text } }));
  act(() => screen.getByTestId("voice-field").closest("form")!.requestSubmit());
};

beforeEach(() => {
  made = [];
  localStorage.clear();
  localStorage.setItem("image-horse-voice-tip-seen", "1");
  setPaletteActions({ undo, redo: vi.fn(), zoomIn, zoomOut: vi.fn() });
  useVoiceStore.setState({ enabled: true, status: "idle", bubble: { kind: "hidden" }, helpOpen: false, history: [] });
});
afterEach(async () => {
  cleanup();
  vi.clearAllMocks();
  setPaletteActions(null);
  setVoiceDiagnostics(false);
  await showLanguage("en-US");
});

describe("the recognizer's guesses", () => {
  it("nonsense first, then a command: that command runs, once", async () => {
    await listen("es");
    act(() => live().hear(["a cercar vaca", "acercar", "acerca"], true));
    act(() => live().end());
    expect(zoomIn).toHaveBeenCalledOnce();
  });
});

describe("the language changes while the mic is on", () => {
  it("listens again, in the new language, and drops what was half heard", async () => {
    await listen("en-US");
    expect(made.map((r) => r.lang)).toEqual(["en-US"]);
    act(() => live().hear(["undo"], false));
    await act(() => showLanguage("fr"));
    await vi.waitFor(() => expect(made.map((r) => r.lang)).toEqual(["en-US", "fr-FR"]));
    expect(made.map((r) => r.state)).toEqual(["ended", "on"]);
    expect(undo).not.toHaveBeenCalled();
    expect(useVoiceStore.getState()).toMatchObject({ status: "listening", bubble: { kind: "listening", interim: "" } });
    act(() => live().hear(["zoom avant"], true));
    act(() => live().end());
    expect(zoomIn).toHaveBeenCalledOnce();
  });

  it("closed in the same moment, it stays closed", async () => {
    await listen("en-US");
    await act(async () => {
      const changed = showLanguage("fr");
      screen.getByRole("button", { name: /Close/ }).click();
      await changed;
    });
    await act(async () => {});
    expect(made).toHaveLength(1);
    expect(useVoiceStore.getState()).toMatchObject({ status: "idle", bubble: { kind: "hidden" } });
  });

  /** The language changes, and `then` happens before the old recognizer ends. */
  const changeAnd = (then: () => void) =>
    act(async () => {
      const old = live();
      const abort = old.abort.bind(old);
      let aborted = false;
      old.abort = () => void (aborted = true);
      await showLanguage("fr");
      await vi.waitFor(() => expect(aborted).toBe(true));
      then();
      abort();
    });

  it("stopped in the same moment, it stays stopped", async () => {
    await listen("en-US");
    await changeAnd(() => toggleVoice());
    expect(made).toHaveLength(1);
    expect(useVoiceStore.getState()).toMatchObject({ status: "idle", bubble: { kind: "hidden" } });
  });

  it("a hold let go in the same moment stays let go", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      await showLanguage("en-US");
      render(<VoiceController compact={false} recognition={Stub as unknown as RecognitionCtor} />);
      act(() => useVoiceStore.getState().press!());
      act(() => void vi.advanceTimersByTime(1000));
    } finally {
      vi.useRealTimers();
    }
    await changeAnd(() => useVoiceStore.getState().release!());
    expect(made).toHaveLength(1);
    expect(useVoiceStore.getState().status).toBe("idle");
  });

  it("the words opened to edit in the same moment stay open", async () => {
    await listen("en-US");
    act(() => live().hear(["undo"], false));
    await changeAnd(() => screen.getByRole("button", { name: /Edit the words|Modifier les mots/ }).click());
    expect(made).toHaveLength(1);
    expect(useVoiceStore.getState()).toMatchObject({ status: "idle", bubble: { kind: "edit", text: "undo" } });
  });

  it("the editor left in the same moment, nothing starts", async () => {
    await listen("en-US");
    await changeAnd(() => cleanup());
    expect(made).toHaveLength(1);
    expect(useVoiceStore.getState().status).toBe("idle");
  });

  it("with the mic off, nothing starts", async () => {
    await showLanguage("en-US");
    render(<VoiceController compact={false} recognition={Stub as unknown as RecognitionCtor} />);
    await act(() => showLanguage("es"));
    expect(made).toEqual([]);
  });
});

describe("the bubble", () => {
  it("while listening: the words, then what they will do, in the language", async () => {
    await listen("es");
    act(() => live().hear(["dibuja un"], false));
    expect(bubble()).toContain("dibuja un");
    expect(bubble()).not.toContain("→");
    act(() => live().hear(["dibuja un circulo rojo"], false));
    expect(bubble()).toMatch(/dibuja un circulo rojo → Dibuja un círculo en rojo/);
  });

  it("once done: the words first, then what ran", async () => {
    await listen("fr");
    act(() => live().hear(["zoom avant"], true));
    act(() => live().end());
    expect(bubble()).toMatch(/“zoom avant” → Zoom avant/);
  });
});

describe("the diagnostics' phrases", () => {
  it("the last 20, with every guess, in memory only, and cleared with the rest", async () => {
    setVoiceDiagnostics(true);
    await listen("es");
    act(() => live().hear(["a cercar vaca", "acercar"], true));
    act(() => live().end());
    expect(useVoiceDiagnostics.getState().phrases).toEqual([{ language: "es", guesses: ["a cercar vaca", "acercar"], result: "Acerca" }]);
    for (let i = 0; i < 25; i++) type(`disparate ${i}`);
    const { phrases, events } = useVoiceDiagnostics.getState();
    expect(phrases).toHaveLength(20);
    expect(phrases.at(-1)).toEqual({ language: "es", guesses: ["disparate 24"], result: "none" });
    expect(events.length).toBeGreaterThan(0);
    expect(Object.values(localStorage).join()).not.toContain("disparate");
    clearVoiceDiagnostics();
    expect(useVoiceDiagnostics.getState()).toMatchObject({ phrases: [], events: [] });
  });

  it("nothing is kept while they are off", async () => {
    await listen("en-US");
    act(() => live().hear(["zoom in"], true));
    act(() => live().end());
    expect(useVoiceDiagnostics.getState().phrases).toEqual([]);
  });
});
