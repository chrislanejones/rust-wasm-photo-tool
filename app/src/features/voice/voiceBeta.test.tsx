// @vitest-environment jsdom
//
// Voice is Beta, and says so everywhere it appears (12-07-2026): the Voice
// button in both bars (named "Voice (Beta)" once), its tooltip, the bubble's
// header, Settings › Security's Voice commands row, the help sheet's title,
// and Settings › Beta, which lists Voice and links to its switch.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ToggleButtonGroup } from "@/components/ui/toggle-button-group";
import { SecurityPane } from "@/components/SecurityPane";
import { BetaPane } from "@/components/BetaPane";
import { useUIStore } from "@/stores/useUIStore";
import { VoiceController } from "./VoiceHost";
import { MicButton, useVoiceToggleItem, VOICE_NAME, voiceTooltipLabel } from "./MicButton";
import { VoiceHelpSheet } from "./VoiceHelpSheet";
import { useVoiceStore } from "./voiceStore";
import type { RecognitionLike, RecognitionResultEvent } from "./speech";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

class FakeRecognition implements RecognitionLike {
  lang = "";
  continuous = true;
  interimResults = false;
  maxAlternatives = 1;
  onstart = null;
  onaudiostart: ((e: Event) => void) | null = null;
  onresult: ((e: RecognitionResultEvent) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: ((e: Event) => void) | null = null;
  start() {}
  stop() {
    this.onend?.(new Event("end"));
  }
  abort() {
    this.onend?.(new Event("end"));
  }
}

function TopBarGroup() {
  const item = useVoiceToggleItem();
  return <ToggleButtonGroup mode="toggle" items={item ? [item] : []} />;
}
function CompactTopBarGroup() {
  const item = useVoiceToggleItem();
  return <ToggleButtonGroup mode="toggle" compact bare items={item ? [item] : []} />;
}

beforeEach(() => {
  useVoiceStore.setState({ enabled: true, status: "idle", bubble: { kind: "hidden" }, helpOpen: false });
});

describe("Voice is Beta", () => {
  it("the name is 'Voice (Beta)', once", () => {
    expect(VOICE_NAME).toBe("Voice (Beta)");
  });

  it.each([
    ["the wide top bar", <TopBarGroup key="t" />],
    ["the compact top bar", <CompactTopBarGroup key="c" />],
    ["the master bar", <MicButton key="m" standalone />],
  ])("%s: the button is named 'Voice (Beta)' and wears the pill", (_where, el) => {
    render(<TooltipProvider>{el}</TooltipProvider>);
    const btn = screen.getByRole("button", { name: "Voice (Beta)" });
    expect(btn.querySelector("[data-beta-badge]")).not.toBeNull();
  });

  it("the tooltip says what it is", () => {
    expect(voiceTooltipLabel("idle")).toBe("Voice commands (Beta): say a command, or type it");
  });

  it("the bubble's header reads 'Voice · Beta'", () => {
    render(
      <TooltipProvider>
        <VoiceController compact={false} recognition={FakeRecognition} />
      </TooltipProvider>,
    );
    act(() => useVoiceStore.getState().toggle?.());
    const header = screen.getByTestId("voice-bubble-header");
    expect(header.textContent).toMatch(/Voice\s*·\s*Beta/);
    expect(header.querySelector("[data-beta-badge]")).not.toBeNull();
  });

  it("Settings › Security: the Voice commands title wears the badge", () => {
    render(
      <TooltipProvider>
        <SecurityPane />
      </TooltipProvider>,
    );
    const title = screen.getByRole("heading", { name: /^Voice commands/ });
    expect(title.querySelector("[data-beta-badge]")).not.toBeNull();
  });

  it("the help sheet's title wears the badge", () => {
    useVoiceStore.setState({ helpOpen: true });
    render(<VoiceHelpSheet />);
    const title = screen.getByRole("heading", { name: /What you can say/ });
    expect(title.querySelector("[data-beta-badge]")).not.toBeNull();
  });

  it("Settings › Beta lists Voice, on by default, and links to its switch", () => {
    useUIStore.setState({ settingsTab: "beta" });
    render(<BetaPane />);
    const row = screen.getByTestId("beta-voice");
    expect(within(row).getByText("Beta")).toBeTruthy();
    expect(row.textContent).toMatch(/on by default/i);
    fireEvent.click(within(row).getByRole("button", { name: /Voice settings/ }));
    expect(useUIStore.getState().settingsTab).toBe("security");
  });
});
