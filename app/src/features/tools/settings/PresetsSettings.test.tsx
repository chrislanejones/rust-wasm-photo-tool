// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { showLanguage } from "@/lib/i18n";
import { editorES } from "../../../../../shared/i18n/editor/es";
import { editorFR } from "../../../../../shared/i18n/editor/fr";
import { PresetsSettings } from "./PresetsSettings";

afterEach(() => act(() => showLanguage("en-US")));

const IDS = ["enhance", "vivid", "fade", "dark", "warm", "cool", "mono", "noir", "airy", "moody", "recover", "lift"] as const;

it.each([
  ["es", editorES],
  ["fr", editorFR],
] as const)("shows the twelve presets by their %s names, with their lines", async (language, words) => {
  await act(() => showLanguage(language));
  render(<TooltipProvider><PresetsSettings imageReady /></TooltipProvider>);
  for (const id of IDS) {
    const tile = screen.getByRole("button", { name: new RegExp(words[`presets.${id}.info`]!) });
    expect(tile.textContent?.trim()).toBe(words[`presets.${id}`]);
  }
});
