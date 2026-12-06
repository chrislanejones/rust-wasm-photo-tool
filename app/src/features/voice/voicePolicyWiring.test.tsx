// @vitest-environment jsdom
//
// The capability policy at the real doors (docs/19 Phase II §1, §2, §4): the
// press, every recognizer start, and the moment a heard command would run.
//   - nothing is constructed when voice is off, unchosen or not allowed;
//   - on-device mode never starts a recognizer that may send audio out, and a
//     local failure is never retried through one;
//   - a switch that moves mid-sentence ends the session and what arrives
//     afterwards runs nothing;
//   - AI commands are refused while AI is not allowed, whichever recognizer
//     heard them; ordinary editing commands are not.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setPaletteActions } from "@/features/commandPalette";
import { useUIStore } from "@/stores/useUIStore";
import { VoiceController } from "./VoiceHost";
import { resetVoiceSessionMemory } from "./speech";
import { downloadLocalPack, refreshLocalPack } from "./localPack";
import { LOCAL_PACK_KEY, setVoicePreference, toggleVoice, useVoiceStore } from "./voiceStore";
import { FakeLocalRecognition, FakeRecognition, fake, lastFake, resetFake } from "./voiceTestKit";
import type { LocalPackState, VoicePreference } from "./voicePolicy";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));
const navigateTo = vi.hoisted(() => vi.fn());
vi.mock("@/features/routing", async (orig) => ({ ...(await orig<typeof import("@/features/routing")>()), navigateTo }));

const zoomIn = vi.fn();
const undo = vi.fn();
const bubble = () => screen.queryByTestId("voice-bubble");

function setup(preference: VoicePreference, online: boolean, localPack: LocalPackState = "available") {
  if (preference === "unset") useVoiceStore.setState({ preference: "unset", enabled: true });
  else setVoicePreference(preference);
  useUIStore.setState({ onlineFeaturesEnabled: online, aiComposerOpen: false });
  useVoiceStore.setState({ localPack });
}

function mount(recognition: typeof FakeRecognition = FakeLocalRecognition) {
  return render(
    <TooltipProvider>
      <VoiceController compact={false} recognition={recognition} />
    </TooltipProvider>,
  );
}

beforeEach(() => {
  resetFake();
  resetVoiceSessionMemory();
  localStorage.clear();
  zoomIn.mockReset();
  undo.mockReset();
  navigateTo.mockReset();
  setPaletteActions({ undo, redo: vi.fn(), zoomIn, zoomOut: vi.fn() });
  useVoiceStore.setState({ status: "idle", bubble: { kind: "hidden" }, toggle: null });
});
afterEach(() => {
  setPaletteActions(null);
  vi.useRealTimers();
  Reflect.deleteProperty(window, "SpeechRecognitionPhrase");
});

describe("the press: nothing is constructed unless voice may listen", () => {
  const closed: [string, VoicePreference, boolean, LocalPackState, RegExp][] = [
    ["never chosen", "unset", true, "available", /off until you choose/],
    ["browser recognition, online off", "browser", false, "available", /needs Online features on/],
    ["on-device, no pack yet", "local", true, "downloadable", /language pack/],
    ["on-device, pack downloading", "local", true, "downloading", /still downloading/],
    ["on-device, browser can't", "local", true, "unsupported", /can't recognize speech on this device/],
    ["on-device, last start failed", "local", false, "failed", /didn't start/],
  ];
  it.each(closed)("%s", (_name, preference, online, pack, says) => {
    setup(preference, online, pack);
    mount();
    // The effect that re-asks the browser must not race this assertion.
    useVoiceStore.setState({ localPack: pack });
    act(() => toggleVoice());
    expect(fake.created).toHaveLength(0);
    expect(useVoiceStore.getState().status).toBe("idle");
    expect(bubble()?.textContent).toMatch(says);
  });
});

describe("on-device only", () => {
  it("starts with processLocally set BEFORE start, with online features off", async () => {
    setup("local", false);
    mount();
    await act(async () => {});
    act(() => toggleVoice());
    expect(fake.created).toHaveLength(1);
    expect(lastFake().startedLocal).toBe(true);
    expect(screen.getByTestId("voice-mode").textContent).toContain("On this device");
  });

  it("ordinary editing commands run with AI and online both off", async () => {
    setup("local", false);
    mount();
    await act(async () => {});
    act(() => toggleVoice());
    lastFake().say("zoom in");
    expect(zoomIn).toHaveBeenCalledOnce();
    act(() => toggleVoice());
    lastFake().say("undo");
    expect(undo).toHaveBeenCalledOnce();
  });

  it("a local failure is reported and NEVER retried through another recognizer", async () => {
    setup("local", true);
    mount();
    await act(async () => {});
    act(() => toggleVoice());
    lastFake().fail("language-not-supported");
    expect(fake.created).toHaveLength(1);
    expect(fake.created.every((r) => r.startedLocal === true)).toBe(true);
    expect(useVoiceStore.getState().localPack).toBe("failed");
    expect(bubble()?.textContent).toMatch(/On-device speech didn't start/);
    // …and the next press does not quietly use the browser's service either.
    act(() => toggleVoice());
    expect(fake.created).toHaveLength(1);
  });

  it("the phrase-refusal retry (docs/19 1c) is still on this device", async () => {
    (window as unknown as { SpeechRecognitionPhrase: unknown }).SpeechRecognitionPhrase = class {
      constructor(public phrase: string) {}
    };
    setup("local", false);
    mount();
    await act(async () => {});
    act(() => toggleVoice());
    lastFake().fail("phrases-not-supported");
    expect(fake.created).toHaveLength(2);
    expect(fake.created.map((r) => r.startedLocal)).toEqual([true, true]);
  });

  it("a retry is a start like any other: the policy is asked again", async () => {
    (window as unknown as { SpeechRecognitionPhrase: unknown }).SpeechRecognitionPhrase = class {
      constructor(public phrase: string) {}
    };
    setup("local", false);
    mount();
    await act(async () => {});
    act(() => toggleVoice());
    const first = lastFake();
    // The recognizer refuses the phrases, and before its retry starts the
    // pack is gone (a failed download elsewhere, say).
    act(() => first.onerror?.({ error: "phrases-not-supported" }));
    useVoiceStore.setState({ localPack: "failed" });
    first.end();
    expect(fake.created).toHaveLength(1);
    expect(useVoiceStore.getState().status).toBe("idle");
  });
});

describe("browser recognition", () => {
  it("is never asked to stay local, and says which recognizer it is", () => {
    setup("browser", true);
    mount();
    act(() => toggleVoice());
    expect(lastFake().startedLocal).toBe(false);
    expect(screen.getByTestId("voice-mode").textContent).toContain("Browser recognition");
  });
});

describe("a switch moves mid-sentence", () => {
  it("online off while browser recognition is listening: aborted, and late words run nothing", () => {
    setup("browser", true);
    mount();
    act(() => toggleVoice());
    const rec = lastFake();
    rec.hear("zoom");
    act(() => {
      // Braces: the persisted store's setter returns its write, and act
      // would wait on it.
      useUIStore.getState().setOnlineFeaturesEnabled(false);
    });
    expect(rec.aborted).toBe(true);
    expect(useVoiceStore.getState().status).toBe("idle");
    expect(bubble()?.textContent).toMatch(/needs Online features on/);
    // The recognizer delivers its result anyway, late.
    rec.say("zoom in");
    rec.end();
    expect(zoomIn).not.toHaveBeenCalled();
    expect(bubble()?.textContent).toMatch(/needs Online features on/);
  });

  it("on-device → browser recognition while listening: the local session ends, nothing restarts", async () => {
    setup("local", true);
    mount();
    await act(async () => {});
    act(() => toggleVoice());
    const rec = lastFake();
    act(() => setVoicePreference("browser"));
    expect(rec.aborted).toBe(true);
    expect(fake.created).toHaveLength(1);
    rec.say("zoom in");
    expect(zoomIn).not.toHaveBeenCalled();
  });

  it("the pack fails while on-device is listening: the session ends", async () => {
    setup("local", false);
    mount();
    await act(async () => {});
    act(() => toggleVoice());
    act(() => useVoiceStore.setState({ localPack: "failed" }));
    expect(lastFake().aborted).toBe(true);
    expect(useVoiceStore.getState().status).toBe("idle");
  });

  it("a rapid second session is not disturbed by the first one's late callbacks", () => {
    setup("browser", true);
    mount();
    act(() => toggleVoice());
    const first = lastFake();
    fireEvent.keyDown(window, { key: "Escape" });
    act(() => toggleVoice());
    const second = lastFake();
    expect(second).not.toBe(first);
    // The first recognizer speaks and ends after it was cancelled.
    first.say("zoom in");
    first.end();
    expect(zoomIn).not.toHaveBeenCalled();
    expect(useVoiceStore.getState().status).toBe("listening");
    second.say("zoom in");
    expect(zoomIn).toHaveBeenCalledOnce();
  });
});

describe("cancelling runs nothing", () => {
  it("Escape while listening: cancelled, half-heard words are dropped", () => {
    setup("browser", true);
    mount();
    act(() => toggleVoice());
    const rec = lastFake();
    rec.hear("zoom in");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(rec.aborted).toBe(true);
    expect(bubble()).toBeNull();
    expect(zoomIn).not.toHaveBeenCalled();
    expect(useVoiceStore.getState().status).toBe("idle");
  });

  it("the tab going to the background cancels", () => {
    setup("browser", true);
    mount();
    act(() => toggleVoice());
    const rec = lastFake();
    rec.hear("zoom in");
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    try {
      act(() => void document.dispatchEvent(new Event("visibilitychange")));
    } finally {
      Reflect.deleteProperty(document, "visibilityState");
    }
    expect(rec.aborted).toBe(true);
    rec.say("zoom in");
    expect(zoomIn).not.toHaveBeenCalled();
  });

  it("unmount mid-sentence aborts, and a late result runs nothing", () => {
    setup("browser", true);
    const view = mount();
    act(() => toggleVoice());
    const rec = lastFake();
    view.unmount();
    expect(rec.aborted).toBe(true);
    rec.say("zoom in");
    expect(zoomIn).not.toHaveBeenCalled();
  });
});

describe("AI commands", () => {
  it("are refused through voice with online (AI) off, even though on-device recognition is allowed", async () => {
    setup("local", false);
    mount();
    await act(async () => {});
    act(() => toggleVoice());
    lastFake().say("OCR");
    lastFake().end();
    expect(navigateTo).not.toHaveBeenCalled();
    expect(bubble()?.textContent).toMatch(/AI tools are off/);
  });

  it("run when AI is allowed", () => {
    setup("browser", true);
    mount();
    act(() => toggleVoice());
    lastFake().say("OCR");
    lastFake().end();
    expect(navigateTo).toHaveBeenCalledWith({ kind: "tool", group: "create", subTool: "ocr" });
  });
});

describe("the language pack", () => {
  it("asking where it stands constructs nothing", async () => {
    setup("local", false, "unknown");
    fake.availability = "downloadable";
    await refreshLocalPack(FakeLocalRecognition);
    expect(useVoiceStore.getState().localPack).toBe("downloadable");
    expect(fake.created).toHaveLength(0);
  });

  it.each([
    ["available", "available"],
    ["downloading", "downloading"],
    ["unavailable", "unsupported"],
    ["something-new", "unsupported"],
  ])("the browser says %s → %s", async (answer, state) => {
    setup("local", false, "unknown");
    fake.availability = answer;
    await refreshLocalPack(FakeLocalRecognition);
    expect(useVoiceStore.getState().localPack).toBe(state);
  });

  it("a browser without the on-device API is unsupported, and is not asked", async () => {
    setup("local", true, "unknown");
    await refreshLocalPack(FakeRecognition);
    expect(useVoiceStore.getState().localPack).toBe("unsupported");
    expect(fake.availableCalls).toBe(0);
  });

  it("is NOT downloaded with online features off", async () => {
    setup("local", false, "downloadable");
    expect(await downloadLocalPack(FakeLocalRecognition)).toBe(false);
    expect(fake.installCalls).toBe(0);
    expect(useVoiceStore.getState().localPack).toBe("downloadable");
  });

  it("is not downloaded in any other mode, whatever the pack says", async () => {
    for (const preference of ["unset", "off", "browser"] as const) {
      setup(preference, true, "downloadable");
      expect(await downloadLocalPack(FakeLocalRecognition)).toBe(false);
    }
    expect(fake.installCalls).toBe(0);
  });

  it("downloads on the explicit call with online on, then works offline and is remembered", async () => {
    setup("local", true, "downloadable");
    expect(await downloadLocalPack(FakeLocalRecognition)).toBe(true);
    expect(fake.installCalls).toBe(1);
    expect(useVoiceStore.getState().localPack).toBe("available");
    expect(localStorage.getItem(LOCAL_PACK_KEY)).toMatch(/^en/);
    // A browser that keeps answering "downloadable" to hide what is installed.
    useUIStore.setState({ onlineFeaturesEnabled: false });
    fake.availability = "downloadable";
    await refreshLocalPack(FakeLocalRecognition);
    expect(useVoiceStore.getState().localPack).toBe("available");
  });

  it.each([false, "throw"] as const)("a failed download (%s) is failed, not available", async (result) => {
    setup("local", true, "downloadable");
    fake.installResult = result;
    expect(await downloadLocalPack(FakeLocalRecognition)).toBe(false);
    expect(useVoiceStore.getState().localPack).toBe("failed");
    expect(localStorage.getItem(LOCAL_PACK_KEY)).toBeNull();
  });
});

describe("what a screen reader hears", () => {
  it("one line per state, not one per word", () => {
    setup("browser", true);
    mount();
    const live = () => screen.getByTestId("voice-live").textContent;
    expect(live()).toBe("");
    act(() => toggleVoice());
    expect(live()).toBe("Listening");
    lastFake().hear("zoom");
    lastFake().hear("zoom in");
    expect(live()).toBe("Listening");
    lastFake().say("zoom in");
    expect(live()).toBe("Zoom in");
    // The visible bubble is not a second live region.
    expect(bubble()?.getAttribute("aria-live")).toBeNull();
  });
});
