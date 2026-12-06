// @vitest-environment jsdom
//
// Settings › Security › Voice commands (ADR-115 §6 and its 12-06 addendum).
// Three choices, per device, in one localStorage key. Off: no mic in either
// bar, Alt+M does nothing, and the browser's recognizer is never constructed.
// Never chosen: the mic is there, muted, and a press opens Settings; nothing
// is constructed and the microphone is not asked about.
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useUIStore } from "@/stores/useUIStore";
import { VoiceController, VoiceHost } from "./VoiceHost";
import { MicButton } from "./MicButton";
import {
  LEGACY_VOICE_ENABLED_KEY,
  VOICE_MODE_KEY,
  isVoiceEnabled,
  readVoicePreference,
  setVoicePreference,
  toggleVoice,
  useVoiceStore,
} from "./voiceStore";
import type { RecognitionLike } from "./speech";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));
const navigateTo = vi.hoisted(() => vi.fn());
vi.mock("@/features/routing", async (orig) => ({ ...(await orig<typeof import("@/features/routing")>()), navigateTo }));

let constructed = 0;
class CountingRecognition implements RecognitionLike {
  lang = "";
  continuous = true;
  interimResults = false;
  maxAlternatives = 1;
  onstart = null;
  onaudiostart = null;
  onresult = null;
  onerror = null;
  onend: ((e: Event) => void) | null = null;
  constructor() {
    constructed++;
  }
  start() {}
  stop() {
    this.onend?.(new Event("end"));
  }
  abort() {
    this.onend?.(new Event("end"));
  }
}

const unset = () => useVoiceStore.setState({ preference: "unset", enabled: true });

beforeEach(() => {
  constructed = 0;
  navigateTo.mockReset();
  localStorage.clear();
  unset();
  useUIStore.setState({ onlineFeaturesEnabled: true });
  useVoiceStore.setState({ status: "idle", bubble: { kind: "hidden" }, toggle: null, localPack: "unknown" });
});
afterEach(() => {
  localStorage.clear();
  unset();
  useUIStore.setState({ onlineFeaturesEnabled: false });
});

describe("the stored choice", () => {
  it("a new device has chosen nothing, and that is not consent to anything", () => {
    expect(readVoicePreference()).toBe("unset");
  });

  it("the first version's 'on by default' is NOT carried over as a choice", () => {
    // That version wrote nothing for on. Nothing written is still nothing chosen.
    expect(localStorage.getItem(LEGACY_VOICE_ENABLED_KEY)).toBeNull();
    expect(readVoicePreference()).toBe("unset");
  });

  it("the first version's explicit off is still off", () => {
    localStorage.setItem(LEGACY_VOICE_ENABLED_KEY, "off");
    expect(readVoicePreference()).toBe("off");
  });

  it.each(["off", "local", "browser"] as const)("choosing %s writes it, on this device", (choice) => {
    localStorage.setItem(LEGACY_VOICE_ENABLED_KEY, "off");
    setVoicePreference(choice);
    expect(localStorage.getItem(VOICE_MODE_KEY)).toBe(choice);
    expect(localStorage.getItem(LEGACY_VOICE_ENABLED_KEY)).toBeNull();
    expect(readVoicePreference()).toBe(choice);
    expect(isVoiceEnabled()).toBe(choice !== "off");
  });

  it("a value nobody wrote reads as never chosen", () => {
    localStorage.setItem(VOICE_MODE_KEY, "always-on");
    expect(readVoicePreference()).toBe("unset");
  });
});

describe("off", () => {
  it("no mic button in the top bar's slot", () => {
    act(() => setVoicePreference("off"));
    render(
      <TooltipProvider>
        <MicButton />
      </TooltipProvider>,
    );
    expect(screen.queryByRole("button", { name: "Microphone" })).toBeNull();
  });

  it("no mic button in the master bar's slot either, and nothing left in its place", () => {
    act(() => setVoicePreference("off"));
    const { container } = render(
      <TooltipProvider>
        <MicButton standalone />
      </TooltipProvider>,
    );
    expect(screen.queryByRole("button", { name: "Microphone" })).toBeNull();
    expect(container.childElementCount).toBe(0);
  });

  it("the recognizer is never constructed and the toggle (Alt+M, the mic) is unregistered", () => {
    act(() => setVoicePreference("off"));
    render(
      <TooltipProvider>
        <VoiceHost recognition={CountingRecognition} />
      </TooltipProvider>,
    );
    expect(useVoiceStore.getState().toggle).toBeNull();
    act(() => toggleVoice());
    expect(constructed).toBe(0);
    expect(screen.queryByTestId("voice-bubble")).toBeNull();
  });

  it("switching off while listening drops the session", () => {
    act(() => setVoicePreference("browser"));
    render(
      <TooltipProvider>
        <VoiceHost recognition={CountingRecognition} />
      </TooltipProvider>,
    );
    act(() => toggleVoice());
    expect(constructed).toBe(1);
    expect(useVoiceStore.getState().status).toBe("listening");
    act(() => setVoicePreference("off"));
    expect(useVoiceStore.getState().toggle).toBeNull();
    expect(useVoiceStore.getState().status).not.toBe("listening");
  });
});

describe("never chosen", () => {
  it("the mic is there, and a press opens Settings › Security instead of listening", () => {
    render(
      <TooltipProvider>
        <MicButton />
        <VoiceController compact={false} recognition={CountingRecognition} />
      </TooltipProvider>,
    );
    act(() => screen.getByRole("button", { name: "Microphone" }).click());
    expect(constructed).toBe(0);
    expect(useVoiceStore.getState().status).toBe("idle");
    expect(navigateTo).toHaveBeenCalledWith({ kind: "settings", tab: "security" });
    expect(screen.getByTestId("voice-bubble").textContent).toMatch(/off until you choose/);
  });

  it("does not ask the browser about the microphone", () => {
    const query = vi.fn(() => Promise.resolve({ state: "granted", addEventListener() {}, removeEventListener() {} }));
    Object.defineProperty(navigator, "permissions", { value: { query }, configurable: true });
    try {
      render(
        <TooltipProvider>
          <VoiceController compact={false} recognition={CountingRecognition} />
        </TooltipProvider>,
      );
      expect(query).not.toHaveBeenCalled();
    } finally {
      Reflect.deleteProperty(navigator, "permissions");
    }
  });
});

describe("chosen", () => {
  it("browser recognition with online features on: the controller listens", () => {
    act(() => setVoicePreference("browser"));
    render(
      <TooltipProvider>
        <MicButton />
        <VoiceController compact={false} recognition={CountingRecognition} />
      </TooltipProvider>,
    );
    expect(screen.getByRole("button", { name: "Microphone" })).toBeTruthy();
    act(() => toggleVoice());
    expect(constructed).toBe(1);
  });
});
