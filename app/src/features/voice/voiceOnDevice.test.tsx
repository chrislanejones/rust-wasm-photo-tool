// @vitest-environment jsdom
//
// Phase 3 of docs/19-Voice-Commands.md: on the device, as an opt-in. A
// stubbed SpeechRecognition with the static `available()` / `install()`
// Chrome 139+ adds:
//
//   never asked      → `available()` doesn't run on load or on a press (in
//                      Chromium 159 calling it crashed the tab)
//   This device only → processLocally = true, the bubble says "On this
//                      device"; the click asks, downloads if needed, reports
//                      progress and failure; never falls back to the service
//   off              → processLocally never set; the browser's service
//   offline          → on the device still works; the service says it needs
//                      a connection, as today
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setPaletteActions } from "@/features/commandPalette";
import { showLanguage, t } from "@/lib/i18n";
import "@/lib/language";
import { commitPreferences, DEFAULT_PREFERENCES } from "@/lib/preferences";
import { SecurityPane } from "@/components/SecurityPane";
import { VoiceController } from "./VoiceHost";
import { setVoiceLocalOnly, toggleVoice, useVoiceStore, VOICE_LOCAL_ONLY_KEY } from "./voiceStore";
import { resetVoiceSessionMemory, type OnDeviceAvailability, type RecognitionLike, type RecognitionResultEvent } from "./speech";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

const created: FakeRecognition[] = [];
const last = () => created[created.length - 1]!;

class FakeRecognition implements RecognitionLike {
  lang = "";
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  processLocally?: boolean;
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
    act(() => this.onend?.(new Event("end")));
  }
  abort() {
    this.onend?.(new Event("end"));
  }
  settle(text: string) {
    const r = Object.assign([{ transcript: text }], { isFinal: true });
    act(() => this.onresult?.({ resultIndex: 0, results: [r] }));
  }
  fail(error: string) {
    act(() => {
      this.onerror?.({ error });
      this.onend?.(new Event("end"));
    });
  }
}

/** A recognizer class with Chrome's statics, answering `answer`. */
function withOnDevice(answer: OnDeviceAvailability, install = vi.fn(async () => true)) {
  const available = vi.fn(async () => answer);
  class Local extends FakeRecognition {
    static available = available;
    static install = install;
  }
  return { Local, available, install };
}

const zoomIn = vi.fn();
const bubble = () => screen.queryByTestId("voice-bubble")?.textContent ?? "";
const settle = () => act(async () => {});

async function mount(recognition: typeof FakeRecognition, withSettings = false) {
  const r = render(
    <TooltipProvider>
      <VoiceController compact={false} recognition={recognition} />
      {withSettings && (
        <SecurityPane
          value
          onChange={() => {}}
          stripMode="all"
          onStripModeChange={() => {}}
          onlineFeatures={false}
          onOnlineFeaturesChange={() => {}}
          onlineFeaturesLocked={false}
        />
      )}
    </TooltipProvider>,
  );
  await settle(); // available() answers
  return r;
}

beforeEach(() => {
  created.length = 0;
  resetVoiceSessionMemory();
  zoomIn.mockReset();
  vi.mocked(toast.info).mockReset();
  setPaletteActions({ undo: vi.fn(), redo: vi.fn(), zoomIn, zoomOut: vi.fn() });
  setVoiceLocalOnly(false);
  useVoiceStore.setState({ status: "idle", bubble: { kind: "hidden" }, onDevice: "unknown", install: { state: "idle" } });
});
afterEach(() => {
  setPaletteActions(null);
  Object.defineProperty(navigator, "onLine", { value: true, configurable: true });
});

const settings = () => screen.getByTestId("voice-where-status").textContent ?? "";
const pick = () => fireEvent.click(screen.getByRole("radio", { name: "This device only" }));

describe("3a. never asked on its own", () => {
  it("available() and install() don't run on load or on a press", async () => {
    const { Local, available, install } = withOnDevice("available");
    await mount(Local, true);
    act(() => toggleVoice());
    last().settle("zoom in");
    expect(available).not.toHaveBeenCalled();
    expect(install).not.toHaveBeenCalled();
    expect(last().processLocally).toBeUndefined();
    expect(zoomIn).toHaveBeenCalledOnce();
  });

  it("off: processLocally is never set, and the bubble says the browser's service", async () => {
    await mount(FakeRecognition);
    act(() => toggleVoice());
    expect(last().processLocally).toBeUndefined();
    expect(bubble()).toContain("Browser's speech service");
  });
});

describe("3b. This device only", () => {
  it("already available: the click asks, turns it on, and the next press is on the device", async () => {
    const { Local, available, install } = withOnDevice("available");
    await mount(Local, true);
    pick();
    await settle();
    expect(available).toHaveBeenCalledWith({ langs: [expect.stringMatching(/^en/)], processLocally: true });
    expect(install).not.toHaveBeenCalled();
    expect(useVoiceStore.getState().localOnly).toBe(true);
    expect(settings()).toContain("on this device");
    act(() => toggleVoice());
    expect(last().processLocally).toBe(true);
    expect(bubble()).toContain("On this device");
    last().settle("zoom in");
    expect(zoomIn).toHaveBeenCalledOnce();
  });

  it("downloadable: install() on the click, with progress, then on", async () => {
    let finish!: (ok: boolean) => void;
    const install = vi.fn(() => new Promise<boolean>((r) => (finish = r)));
    const { Local } = withOnDevice("downloadable", install);
    await mount(Local, true);
    expect(install).not.toHaveBeenCalled();
    pick();
    await settle();
    expect(install).toHaveBeenCalledWith({ langs: [expect.stringMatching(/^en/)], processLocally: true });
    expect(settings()).toContain("Downloading");
    await act(async () => finish(true));
    expect(useVoiceStore.getState().localOnly).toBe(true);
    expect(settings()).toContain("on this device");
  });

  it("a failed download is reported, and This device only stays off", async () => {
    const { Local } = withOnDevice("downloadable", vi.fn(async () => false));
    await mount(Local, true);
    pick();
    await settle();
    expect(settings()).toContain("Couldn't download");
    expect(useVoiceStore.getState().localOnly).toBe(false);
  });

  it("a browser that can't do it says so, and nothing downloads", async () => {
    const { Local, install } = withOnDevice("unavailable");
    await mount(Local, true);
    pick();
    await settle();
    expect(install).not.toHaveBeenCalled();
    expect(useVoiceStore.getState().localOnly).toBe(false);
    expect(settings()).toContain("can't");
  });

  describe("the language changes", () => {
    const speak = async (language: "es" | "en-US", button: string) => {
      act(() => commitPreferences({ ...DEFAULT_PREFERENCES, language }));
      await vi.waitFor(() => expect(t("commands.voice.button")).toBe(button));
      await settle();
    };
    afterEach(() => speak("en-US", "Voice"));

    it("what the browser said about the last one is forgotten, and nothing is asked until the next click", async () => {
      const { Local, available } = withOnDevice("unavailable");
      await mount(Local, true);
      pick();
      await settle();
      expect(useVoiceStore.getState().onDevice).toBe("unavailable");
      await speak("es", "Voz");
      expect(useVoiceStore.getState().onDevice).toBe("unknown");
      expect(available).toHaveBeenCalledOnce();
    });

    it("a download for the last one doesn't turn it on for this one", async () => {
      let finish!: (ok: boolean) => void;
      const { Local } = withOnDevice("downloadable", vi.fn(() => new Promise<boolean>((r) => (finish = r))));
      await mount(Local, true);
      pick();
      await settle();
      expect(useVoiceStore.getState().install.state).toBe("downloading");
      await speak("es", "Voz");
      expect(useVoiceStore.getState().install.state).toBe("idle");
      await act(async () => finish(true));
      expect(useVoiceStore.getState()).toMatchObject({ onDevice: "unknown", localOnly: false, install: { state: "idle" } });
    });
  });

  it("no on-device API at all: the choice says it can't, before any click", async () => {
    await mount(FakeRecognition, true);
    expect(settings()).toContain("can't");
  });

  it("on, but the device can't do it now: no fallback; the bubble says why and offers to set it up", async () => {
    const { Local, install } = withOnDevice("downloadable");
    setVoiceLocalOnly(true);
    await mount(Local);
    act(() => toggleVoice());
    expect(last().processLocally).toBe(true);
    last().fail("language-not-supported");
    expect(bubble()).toContain("this device only");
    expect(created.every((r) => r.processLocally)).toBe(true);
    const [, opts] = vi.mocked(toast.info).mock.calls.at(-1)!;
    const action = (opts as { action?: { label: string; onClick: () => void } }).action!;
    expect(install).not.toHaveBeenCalled();
    await act(async () => action.onClick());
    expect(install).toHaveBeenCalledOnce();
  });

  it("is stored per device", () => {
    setVoiceLocalOnly(true);
    expect(localStorage.getItem(VOICE_LOCAL_ONLY_KEY)).toBe("on");
    setVoiceLocalOnly(false);
    expect(localStorage.getItem(VOICE_LOCAL_ONLY_KEY)).toBeNull();
  });
});

describe("offline", () => {
  it("on the device: still works", async () => {
    Object.defineProperty(navigator, "onLine", { value: false, configurable: true });
    const { Local } = withOnDevice("available");
    setVoiceLocalOnly(true);
    await mount(Local);
    act(() => toggleVoice());
    last().settle("zoom in");
    expect(zoomIn).toHaveBeenCalledOnce();
  });

  it("the browser's service only: offline says so, and the field takes a typed command", async () => {
    Object.defineProperty(navigator, "onLine", { value: false, configurable: true });
    await mount(FakeRecognition);
    act(() => toggleVoice());
    // Before any word a dropped connection restarts listening twice (the
    // sturdier listening from the typed-field work); the third one reports.
    last().fail("network");
    last().fail("network");
    expect(bubble()).toContain("Didn't catch that, still listening");
    last().fail("network");
    expect(bubble()).toContain("You're offline — the browser's speech service needs a connection. Type it instead");
    expect(screen.getByTestId("voice-field")).toBeTruthy();
  });
});

describe("another language", () => {
  afterEach(() => showLanguage("en-US"));

  it("is another question: a language the device can't do doesn't block the next one", async () => {
    const { Local, available } = withOnDevice("unavailable");
    await showLanguage("es");
    await mount(Local);
    await act(async () => void (await useVoiceStore.getState().enableOnDevice!()));
    expect(useVoiceStore.getState().onDevice).toBe("unavailable");
    await act(() => showLanguage("fr"));
    expect(useVoiceStore.getState().onDevice).toBe("unknown");
    expect(available).toHaveBeenCalledOnce(); // nothing asks on its own
    available.mockResolvedValue("available");
    await act(async () => void (await useVoiceStore.getState().enableOnDevice!()));
    expect(available).toHaveBeenLastCalledWith({ langs: ["fr-FR"], processLocally: true });
    expect(useVoiceStore.getState()).toMatchObject({ onDevice: "available", localOnly: true });
  });

  it("is another question too when voice was off while the language changed", async () => {
    const { Local, available } = withOnDevice("unavailable");
    await showLanguage("es");
    const { unmount } = await mount(Local);
    await act(async () => void (await useVoiceStore.getState().enableOnDevice!()));
    unmount(); // what the host does while voice is off
    await act(() => showLanguage("fr"));
    await mount(Local);
    expect(useVoiceStore.getState().onDevice).toBe("unknown");
    expect(available).toHaveBeenCalledOnce();
  });

  it("a download that ends in another language turns nothing on", async () => {
    let finish!: (ok: boolean) => void;
    const { Local } = withOnDevice("downloadable", vi.fn(() => new Promise<boolean>((r) => (finish = r))));
    await showLanguage("es");
    await mount(Local);
    let on: Promise<unknown>;
    await act(async () => void (on = useVoiceStore.getState().enableOnDevice!()));
    await act(() => showLanguage("fr"));
    await act(async () => { finish(true); await on; });
    expect(useVoiceStore.getState()).toMatchObject({ onDevice: "unknown", localOnly: false, install: { state: "idle" } });
  });
});
