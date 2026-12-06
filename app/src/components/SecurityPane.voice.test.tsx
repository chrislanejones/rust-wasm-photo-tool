// @vitest-environment jsdom
//
// Settings › Security › Voice commands (ADR-115 addendum): three choices, an
// honest status line, a language-pack download that is an explicit click and
// needs online features, and the EXIF controls still there beside it.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  vi.stubEnv("VITE_CONVEX_URL", "");
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "");
});

import { TooltipProvider } from "@/components/ui/tooltip";
import { useUIStore } from "@/stores/useUIStore";
import { VOICE_MODE_KEY, useVoiceStore } from "@/features/voice/voiceStore";
import { useVoiceAliasStore } from "@/features/voice/voiceAliases";
import { SecurityPane } from "./SecurityPane";

const install = vi.fn(() => Promise.resolve(true));
let answer = "downloadable";
class LocalCapable {
  static available = () => Promise.resolve(answer);
  static install = install;
}

function Pane() {
  const online = useUIStore((s) => s.onlineFeaturesEnabled);
  return (
    <TooltipProvider>
      <SecurityPane
        value={false}
        onChange={() => {}}
        stripMode="all"
        onStripModeChange={() => {}}
        onlineFeatures={online}
        onOnlineFeaturesChange={(on) => void useUIStore.setState({ onlineFeaturesEnabled: on })}
        onlineFeaturesLocked={false}
      />
    </TooltipProvider>
  );
}

/** Braces: the persisted store's setter returns its write, and act would wait on it. */
const setOnline = (on: boolean) =>
  act(() => {
    useUIStore.setState({ onlineFeaturesEnabled: on });
  });
const section = () => within(screen.getByTestId("security-voice"));
const status = () => screen.getByTestId("voice-status");
const choose = async (name: string) => {
  fireEvent.click(section().getByRole("radio", { name }));
  await act(async () => {});
};

beforeEach(() => {
  localStorage.clear();
  install.mockClear();
  answer = "downloadable";
  useVoiceStore.setState({ preference: "unset", enabled: true, localPack: "unknown", status: "idle" });
  useVoiceAliasStore.setState({ aliases: [], unsaved: false });
  useUIStore.setState({ onlineFeaturesEnabled: false });
  (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition = LocalCapable;
});
afterEach(() => {
  Reflect.deleteProperty(window, "SpeechRecognition");
  useVoiceStore.setState({ preference: "unset", enabled: true, localPack: "unknown" });
});

describe("Settings › Security › Voice commands", () => {
  it("a new device has nothing selected and nothing listening", () => {
    render(<Pane />);
    for (const name of ["Off", "On-device only", "Browser recognition"]) {
      expect(section().getByRole("radio", { name }).getAttribute("aria-checked")).toBe("false");
    }
    expect(status().textContent).toMatch(/Not chosen yet: voice is off/);
    expect(localStorage.getItem(VOICE_MODE_KEY)).toBeNull();
  });

  it("says, before any choice, that browser recognition may send audio to the browser's maker, and that nothing is stored", () => {
    render(<Pane />);
    const text = screen.getByTestId("security-voice").textContent!;
    expect(text).toMatch(/may send the\s+audio of what you say to its maker/);
    expect(text).toMatch(/no audio or transcript is stored/);
    expect(text).toMatch(/Your\s+photos never leave the tab/);
    expect(text).toMatch(/never switches to\s+the other choice by itself/);
  });

  it("browser recognition with online features off is blocked, and says why", async () => {
    render(<Pane />);
    await choose("Browser recognition");
    expect(localStorage.getItem(VOICE_MODE_KEY)).toBe("browser");
    expect(status().getAttribute("data-reason")).toBe("remote-needs-online");
    expect(status().textContent).toMatch(/needs Online features on/);
    setOnline(true);
    expect(status().textContent).toMatch(/^Ready/);
  });

  it("on-device with no pack: the download is offered only with online features on, and only runs on the click", async () => {
    render(<Pane />);
    await choose("On-device only");
    expect(status().getAttribute("data-reason")).toBe("local-not-installed");
    const button = () => section().getByRole("button", { name: "Download the language pack" });
    expect(button()).toHaveProperty("disabled", true);
    expect(screen.getByTestId("security-voice").textContent).toMatch(/The download needs Online features on/);
    expect(install).not.toHaveBeenCalled();

    setOnline(true);
    expect(button()).toHaveProperty("disabled", false);
    expect(install).not.toHaveBeenCalled();
    fireEvent.click(button());
    await act(async () => {});
    expect(install).toHaveBeenCalledOnce();
    expect(status().textContent).toMatch(/Ready\. Speech is recognized on this device/);
    // It keeps working with online features off again.
    setOnline(false);
    expect(status().textContent).toMatch(/^Ready/);
  });

  it("never states a size for the pack", async () => {
    render(<Pane />);
    await choose("On-device only");
    expect(screen.getByTestId("security-voice").textContent).not.toMatch(/\d+\s?(MB|GB|KB|megabytes)/i);
  });

  it("on-device in a browser that can't: explained, voice stays off, typed phrases still there", async () => {
    (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition = class {};
    render(<Pane />);
    await choose("On-device only");
    expect(status().getAttribute("data-reason")).toBe("local-unsupported");
    expect(section().queryByRole("button", { name: /language pack/ })).toBeNull();
    expect(install).not.toHaveBeenCalled();
  });

  it("Off hides the phrases and stores the choice", async () => {
    render(<Pane />);
    await choose("Off");
    expect(localStorage.getItem(VOICE_MODE_KEY)).toBe("off");
    expect(screen.queryByTestId("voice-phrases")).toBeNull();
    expect(status().textContent).toMatch(/Voice commands are off/);
  });

  it("your phrases: add one, see it, remove it", async () => {
    render(<Pane />);
    await choose("On-device only");
    const phrases = within(screen.getByTestId("voice-phrases"));
    fireEvent.change(phrases.getByLabelText("When I say"), { target: { value: "undo" } });
    fireEvent.change(phrases.getByRole("spinbutton"), { target: { value: "30" } });
    fireEvent.click(phrases.getByRole("button", { name: "Add" }));
    expect(phrases.getByRole("status").textContent).toMatch(/already means a command/);

    fireEvent.change(phrases.getByLabelText("When I say"), { target: { value: "Big brush" } });
    fireEvent.change(phrases.getByRole("spinbutton"), { target: { value: "30" } });
    fireEvent.click(phrases.getByRole("button", { name: "Add" }));
    expect(phrases.getByText(/“big brush” → Brush size 30 px/)).toBeTruthy();
    fireEvent.click(phrases.getByRole("button", { name: "Remove “big brush”" }));
    expect(useVoiceAliasStore.getState().aliases).toEqual([]);
  });

  it("the EXIF controls are still there", () => {
    render(<Pane />);
    expect(screen.getByRole("radio", { name: "Strip EXIF" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "All metadata" })).toBeTruthy();
  });
});
