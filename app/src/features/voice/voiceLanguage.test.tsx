// @vitest-environment jsdom
//
// Voice is English whatever language the interface is in (docs/25): the palette
// shows a command translated, and voice still matches and shows its English
// name. A British dictionary with Spanish words in it stands in for a finished
// translation, since en-GB is the one that loads at once.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { buildPaletteCommands } from "@/features/commandPalette";
import "@/lib/language";
import { commitPreferences, DEFAULT_PREFERENCES } from "@/lib/preferences";
import { useToolStore } from "@/stores/useToolStore";
import { VoiceController } from "./VoiceHost";
import { MicButton } from "./MicButton";
import { toggleVoice, useVoiceStore } from "./voiceStore";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));
vi.mock("../../../../shared/i18n/editor/en-GB", () => ({
  editorEnGB: {
    "commands.tool.create": "Crear",
    "commands.tool.create.cloneStamp": "Tampón de clonar",
    "commands.voice.button": "Voz",
  },
}));

const command = () => buildPaletteCommands({ photoCount: 1 }).find((c) => c.id === "sub.create.clone-stamp")!;

beforeEach(() => {
  commitPreferences({ ...DEFAULT_PREFERENCES, language: "en-GB" });
  useToolStore.setState({ activeTool: "brush", activeSubTool: "create/brush", brushMode: "paint" });
  useVoiceStore.setState({ status: "idle", bubble: { kind: "hidden" } });
});
afterEach(() => commitPreferences({ ...DEFAULT_PREFERENCES, language: "en-US" }));

it("the palette shows the translated name, and still answers to the English one", () => {
  expect(command().label).toBe("Crear › Tampón de clonar");
  expect(command().keywords).toContain("Create › Clone Stamp");
  commitPreferences({ ...DEFAULT_PREFERENCES, language: "en-US" });
  expect(command().label).toBe("Create › Clone Stamp");
  expect(command().keywords).not.toContain("Create › Clone Stamp");
});

it("voice matches the English phrase and shows the English name; only its button is translated", () => {
  render(
    <TooltipProvider>
      <MicButton />
      <VoiceController compact={false} recognition={null} />
    </TooltipProvider>,
  );
  expect(screen.getByRole("button", { name: "Voz (Beta)" })).toBeTruthy();
  act(() => toggleVoice());
  const field = screen.getByTestId("voice-field");
  fireEvent.change(field, { target: { value: "clone stamp" } });
  fireEvent.submit(field.closest("form")!);
  expect(useToolStore.getState().activeSubTool).toBe("create/clone-stamp");
  const bubble = screen.getByTestId("voice-bubble").textContent;
  expect(bubble).toContain("Create › Clone Stamp");
  expect(bubble).not.toContain("Tampón");
});
