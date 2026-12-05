// @vitest-environment jsdom
//
// Settings › Security › Voice commands, OFF (ADR-115 §6): no mic in either
// bar, Alt+M does nothing, and the browser's recognizer is never constructed.
// The choice is per device: one localStorage key, written only when off.
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { VoiceController, VoiceHost } from "./VoiceHost";
import { MicButton } from "./MicButton";
import {
  VOICE_ENABLED_KEY,
  isVoiceEnabled,
  setVoiceEnabled,
  toggleVoice,
  useVoiceStore,
} from "./voiceStore";
import type { RecognitionLike } from "./speech";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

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

beforeEach(() => {
  constructed = 0;
  localStorage.clear();
  setVoiceEnabled(true);
  useVoiceStore.setState({ status: "idle", bubble: { kind: "hidden" }, toggle: null });
});
afterEach(() => {
  setVoiceEnabled(true);
  localStorage.clear();
});

describe("the voice switch", () => {
  it("is on by default and stores nothing until switched off", () => {
    expect(isVoiceEnabled()).toBe(true);
    expect(localStorage.getItem(VOICE_ENABLED_KEY)).toBeNull();
    setVoiceEnabled(false);
    expect(isVoiceEnabled()).toBe(false);
    expect(localStorage.getItem(VOICE_ENABLED_KEY)).toBe("off");
    setVoiceEnabled(true);
    expect(localStorage.getItem(VOICE_ENABLED_KEY)).toBeNull();
  });

  it("off: no mic button in the top bar's slot", () => {
    act(() => setVoiceEnabled(false));
    render(
      <TooltipProvider>
        <MicButton />
      </TooltipProvider>,
    );
    expect(screen.queryByRole("button", { name: "Microphone" })).toBeNull();
  });

  it("off: no mic button in the master bar, and its grid cell stays (two rows of four)", () => {
    act(() => setVoiceEnabled(false));
    const { container } = render(
      <TooltipProvider>
        <MicButton standalone />
      </TooltipProvider>,
    );
    expect(screen.queryByRole("button", { name: "Microphone" })).toBeNull();
    const cell = container.querySelector("[data-testid='mic-slot-off']");
    expect(cell).not.toBeNull();
    expect(cell?.getAttribute("aria-hidden")).toBe("true");
  });

  it("off: the recognizer is never constructed and the toggle (Alt+M, the mic) is unregistered", () => {
    act(() => setVoiceEnabled(false));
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
    render(
      <TooltipProvider>
        <VoiceHost recognition={CountingRecognition} />
      </TooltipProvider>,
    );
    act(() => toggleVoice());
    expect(constructed).toBe(1);
    expect(useVoiceStore.getState().status).toBe("listening");
    act(() => setVoiceEnabled(false));
    expect(useVoiceStore.getState().toggle).toBeNull();
    expect(useVoiceStore.getState().status).not.toBe("listening");
  });

  it("on: the controller still works as before", () => {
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
