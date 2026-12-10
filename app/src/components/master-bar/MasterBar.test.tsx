// @vitest-environment jsdom
//
import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ZOOM_LIMITS } from "@/features/canvas/zoom.feature";
import { MasterBar } from "./MasterBar";

// The dock's app-wide row. The top bar is not rendered at ≤1000 px, and it was
// the only home Undo, Redo and the zooms had, so before this row the dock had
// none of them. Same gating as the top bar: Undo/Redo follow canUndo/canRedo,
// the zooms stop at ZOOM_LIMITS.

function bar(over: Partial<React.ComponentProps<typeof MasterBar>> = {}) {
  const props: React.ComponentProps<typeof MasterBar> = {
    activeTab: "tools",
    onTab: () => {},
    onNew: () => {},
    newActive: false,
    onExport: () => {},
    canExport: true,
    settingsSlot: null,
    userSlot: null,
    onUndo: vi.fn(),
    onRedo: vi.fn(),
    canUndo: true,
    canRedo: true,
    zoom: 1,
    onZoomIn: vi.fn(),
    onZoomOut: vi.fn(),
    ...over,
  };
  render(
    <TooltipProvider>
      <MasterBar {...props} />
    </TooltipProvider>,
  );
  return props;
}

const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;

describe("MasterBar app-wide row", () => {
  it("has Undo, Redo, Zoom out and Zoom in, after the actions row, in that order", () => {
    bar();
    const names = screen.getAllByRole("button").map((b) => b.getAttribute("aria-label") ?? b.textContent);
    const at = (n: string) => names.indexOf(n);
    expect(at("Undo")).toBeGreaterThan(at("Export"));
    expect([at("Undo"), at("Redo"), at("Zoom out"), at("Zoom in")]).toEqual(
      [at("Undo"), at("Undo") + 1, at("Undo") + 2, at("Undo") + 3],
    );
  });

  it("each button runs its handler", () => {
    const p = bar();
    for (const [name, fn] of [
      ["Undo", p.onUndo],
      ["Redo", p.onRedo],
      ["Zoom out", p.onZoomOut],
      ["Zoom in", p.onZoomIn],
    ] as const) {
      fireEvent.click(button(name));
      expect(fn).toHaveBeenCalledOnce();
    }
  });

  it("Undo and Redo are off with nothing to undo or redo", () => {
    bar({ canUndo: false, canRedo: false });
    expect(button("Undo").disabled).toBe(true);
    expect(button("Redo").disabled).toBe(true);
  });

  it("the zooms stop at the limits", () => {
    bar({ zoom: ZOOM_LIMITS.min });
    expect(button("Zoom out").disabled).toBe(true);
    expect(button("Zoom in").disabled).toBe(false);
  });

  it("Zoom in stops at the maximum", () => {
    bar({ zoom: ZOOM_LIMITS.max });
    expect(button("Zoom in").disabled).toBe(true);
    expect(button("Zoom out").disabled).toBe(false);
  });

  it("keeps twelve cells with no account control, so the row stays under New · Export · settings · user", () => {
    bar({ settingsSlot: <button type="button" aria-label="Settings" />, userSlot: null });
    const grid = screen.getByRole("region", { name: "Master bar" });
    expect(grid.children).toHaveLength(12);
    expect(grid.children[7]!.getAttribute("data-testid")).toBe("user-slot-off");
    expect(grid.children[8]!.getAttribute("aria-label")).toBe("Undo");
  });
});

describe("MasterBar in drawer mode (< 900 px)", () => {
  it("a closed drawer: no tab reads as pressed, and the strip is rounded all round", () => {
    bar({ drawerOpen: false });
    for (const name of ["Tools", "Gallery", "Review"])
      expect(button(name).getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("region", { name: "Master bar" }).className).toMatch(/\brounded-b-xl\b/);
  });

  it("an open drawer: the active tab reads as pressed", () => {
    bar({ drawerOpen: true, activeTab: "gallery" });
    expect(button("Gallery").getAttribute("aria-pressed")).toBe("true");
    expect(button("Tools").getAttribute("aria-pressed")).toBe("false");
  });
});
