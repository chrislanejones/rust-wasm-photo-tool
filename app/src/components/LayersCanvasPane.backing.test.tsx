// @vitest-environment jsdom
//
// Settings › Layers and Canvas › Backing canvas (Chris, 12-07-2026): a plain
// pick. No "Opacity · Alt" and no "Tints & Shades · Ctrl" under the row, but
// the "+" for any other color.
import { render, screen } from "@testing-library/react";
import { afterAll, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  vi.stubEnv("VITE_CONVEX_URL", "");
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "");
});
afterAll(() => vi.unstubAllEnvs());

import { TooltipProvider } from "@/components/ui/tooltip";
import { DEFAULT_PREFERENCES } from "@/lib/preferences";
import { LayersCanvasPane } from "./LayersCanvasPane";

function mount() {
  return render(
    <LayersCanvasPane value={{ ...DEFAULT_PREFERENCES, canvasArtboard: true }} onChange={vi.fn()} />,
    { wrapper: TooltipProvider },
  );
}

describe("Backing canvas", () => {
  it("has no Opacity and no Tints & Shades under the row", () => {
    mount();
    expect(screen.getByRole("radiogroup", { name: "Backing canvas" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Backing canvas opacity/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Backing canvas tints and shades" })).toBeNull();
  });

  it("has the + for any other color", () => {
    mount();
    expect(screen.getByRole("button", { name: "Pick a custom color" })).toBeTruthy();
  });
});
