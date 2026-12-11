// @vitest-environment jsdom
//
// ADR-107, finished (Chris, 11-23-2026): the color palette is the FIRST row
// of Paint › Brush, Paint › Pen and Text, as it already was on Shapes.
//
//   Brush: Color · Brush Size · Opacity · Hardness
//   Pen:   Color · Stroke Width
//   Text:  Text Color · Font Size · Font Family (its weight beside it)
import { render } from "@testing-library/react";
import { afterAll, beforeEach, expect, it, vi } from "vitest";

// Demo mode, whatever the checkout's .env.local says (the color grid's
// useUserColors) — the same stub as ShapeSettings.fillFirst.test.tsx.
vi.hoisted(() => {
  vi.stubEnv("VITE_CONVEX_URL", "");
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "");
});
afterAll(() => vi.unstubAllEnvs());
// The Text panel's OCR row reaches for the AI job hook; it never runs here.
vi.mock("@/hooks/useAIJob", () => ({
  useAIJob: () => ({ run: vi.fn(), phase: "idle", busy: false, error: null, textResult: null }),
}));
import type { ReactNode } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PanelBudgetProvider, PanelFrameProvider, type PanelDensity } from "@/components/ui/panel-density";
import { defaultToolSettings } from "@/lib/defaultToolSettings";
import { useToolStore } from "@/stores/useToolStore";
import { PaintSettings } from "./PaintSettings";
import { TextSettings } from "./TextSettings";

beforeEach(() => useToolStore.setState({ textMode: "text" }));

/** The panel inside an adaptive Tools frame at `density`: the presets rule
 *  (usePresetsShown) draws preset rows only when it is not compact. */
const inFrame = (density: PanelDensity) =>
  function Frame({ children }: { children: ReactNode }) {
    return (
      <TooltipProvider>
        <PanelBudgetProvider value={{ density }}><PanelFrameProvider density={density}>{children}</PanelFrameProvider></PanelBudgetProvider>
      </TooltipProvider>
    );
  };

/** Every control row's label, top to bottom — the panel's order as read. */
const rowLabels = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('[data-slot="control-row"] [data-slot="label"]')).map(
    (el) => el.textContent?.trim(),
  );

it("Paint › Brush: Color first, then Brush Size, Opacity, Hardness", () => {
  const { container } = render(
    <PaintSettings settings={defaultToolSettings} onChange={vi.fn()} activeMode="paint" />,
    { wrapper: inFrame("comfortable") },
  );
  expect(rowLabels(container).slice(0, 4)).toEqual(["Color", "Brush Size", "Opacity", "Hardness"]);
  // Hardness and Opacity draw their glyphs (preset-row's icon set), not numbers.
  for (const name of ["Hardness presets", "Opacity presets"]) {
    const radios = [...container.querySelectorAll(`[role="radiogroup"][aria-label="${name}"] [role="radio"]`)];
    expect(radios.length, name).toBe(4);
    expect(radios.map((r) => r.textContent), name).toEqual(["", "", "", ""]);
  }
});

it("Paint › Brush, compact: the same rows, and no preset row at all (the presets rule)", () => {
  const { container } = render(
    <PaintSettings settings={defaultToolSettings} onChange={vi.fn()} activeMode="paint" />,
    { wrapper: inFrame("compact") },
  );
  expect(rowLabels(container).slice(0, 4)).toEqual(["Color", "Brush Size", "Opacity", "Hardness"]);
  for (const name of ["Brush Size presets", "Hardness presets", "Opacity presets"]) {
    expect(container.querySelector(`[role="radiogroup"][aria-label="${name}"]`), name).toBeNull();
  }
});

it("Paint › Pen: Color first, then Stroke Width", () => {
  const { container } = render(
    <PaintSettings settings={defaultToolSettings} onChange={vi.fn()} activeMode="pen" />,
    { wrapper: TooltipProvider },
  );
  expect(rowLabels(container).slice(0, 2)).toEqual(["Color", "Stroke Width"]);
});

it("Text: Text Color first, then Font Size, Font Family — the weight on its row, no row of its own", () => {
  const { container } = render(
    <TextSettings
      settings={defaultToolSettings}
      onChange={vi.fn()}
      activePhotoId={null}
      stampToolRef={{ current: null }}
    />,
    { wrapper: TooltipProvider },
  );
  expect(rowLabels(container).slice(0, 3)).toEqual(["Text Color", "Font Size", "Font Family"]);
  expect(rowLabels(container)).not.toContain("Font Weight");
  const weight = container.querySelector('[role="radiogroup"][aria-label="Font Weight"]')!;
  expect([...weight.querySelectorAll('[role="radio"]')].map((r) => r.getAttribute("aria-label"))).toEqual(["Normal", "Bold"]);
});
