// @vitest-environment jsdom
//
// The right-click menu's Stamp row (CodeRabbit on #556): a named stamp at 50%
// is still that stamp, and picking another one keeps the 50%. The Stamps
// panel already did both; the menu now matches it.
import { fireEvent, render, screen } from "@testing-library/react";
import { afterAll, beforeEach, expect, it, vi } from "vitest";

vi.hoisted(() => {
  vi.stubEnv("VITE_CONVEX_URL", "");
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "");
});
afterAll(() => vi.unstubAllEnvs());

import { TooltipProvider } from "@/components/ui/tooltip";
import { STAMP_PRESETS } from "@/lib/stamps";
import type { StampSettings } from "@/lib/types";
import { useToolStore } from "@/stores/useToolStore";
import { TileSettings } from "./tileSettings";

const [first, second] = STAMP_PRESETS;

beforeEach(() => {
  localStorage.clear();
  // Set BEFORE the render: jsdom does not re-render on a store change.
  useToolStore.getState().setToolSettings((p) => ({
    ...p,
    stampLabel: first.label,
    stampColor: `${first.color}80`,
  }));
});

function renderStamps() {
  render(
    <TileSettings
      tile="stamps"
      subToolKey="stamps"
      stampSettings={{} as StampSettings}
      onStampSettingsChange={() => {}}
      engineRef={{ current: null }}
    />,
    { wrapper: TooltipProvider },
  );
  return screen.getByLabelText("Stamp") as HTMLSelectElement;
}

it("a named stamp at 50% still reads as that stamp, not Custom", () => {
  const select = renderStamps();
  expect(select.value).toBe(first.id);
  expect(Array.from(select.options).map((o) => o.text)).not.toContain("Custom");
});

it("picking another named stamp keeps the opacity", () => {
  const select = renderStamps();
  fireEvent.change(select, { target: { value: second.id } });
  const s = useToolStore.getState().toolSettings;
  expect(s.stampLabel).toBe(second.label);
  expect(s.stampColor).toBe(`${second.color}80`);
});
