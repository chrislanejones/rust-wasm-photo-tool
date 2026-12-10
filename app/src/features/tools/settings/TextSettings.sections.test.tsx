// @vitest-environment jsdom
//
// Background, Stroke and Drop Shadow are dropdowns now (Chris, 10-31-2026:
// "it's just so much stuff on here"). Shut in the Text mode, open in the
// Background mode, and a setting that is ON still shows in the shut header.
import { fireEvent, render, screen } from "@testing-library/react";
import { afterAll, beforeEach, expect, it, vi } from "vitest";

// Demo mode, whatever the checkout's .env.local says. lib/cloud.ts picks real
// or inert Convex hooks once, at import, from the two keys; with keys set, the
// panel's color grid (useUserColors) calls the real useConvexAuth and throws
// for want of a provider. Hoisted so the keys are blank before that import.
vi.hoisted(() => {
  vi.stubEnv("VITE_CONVEX_URL", "");
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "");
});
afterAll(() => vi.unstubAllEnvs());
import { PanelBudgetProvider, type PanelDensity } from "@/components/ui/panel-density";
import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultToolSettings } from "@/lib/defaultToolSettings";
import { useToolStore } from "@/stores/useToolStore";
import type { ToolSettings } from "@/lib/types";
import { TextSettings } from "./TextSettings";

vi.mock("@/hooks/useAIJob", () => ({
  useAIJob: () => ({ run: vi.fn(), phase: "idle", busy: false, error: null, textResult: null }),
}));

const SECTIONS = ["Background", "Stroke", "Drop Shadow"] as const;

// `density` is the sidebar's band: compact (a short window) draws no preset
// rows; regular and comfortable draw each under its slider (12-10-2026).
function renderPanel(overrides: Partial<ToolSettings> = {}, density: PanelDensity = "compact") {
  const onChange = vi.fn();
  const settings = { ...defaultToolSettings, ...overrides };
  render(
    <PanelBudgetProvider value={{ density }}>
      <TextSettings
        settings={settings}
        onChange={onChange}
        activePhotoId={null}
        stampToolRef={{ current: null }}
      />
    </PanelBudgetProvider>,
    { wrapper: TooltipProvider },
  );
  return { onChange, settings };
}

/** The disclosure button (the one with `aria-expanded`) whose accessible
 *  name starts with `label` — not the lightbulb beside it. */
const header = (label: string) => {
  const found = screen
    .getAllByRole("button", { name: new RegExp(`^${label}`) })
    .filter((b) => b.hasAttribute("aria-expanded"));
  expect(found, `one "${label}" header`).toHaveLength(1);
  return found[0]!;
};

beforeEach(() => useToolStore.setState({ textMode: "text" }));

it("the Text mode starts with all three sections shut", () => {
  renderPanel();
  for (const label of SECTIONS) {
    expect(header(label).getAttribute("aria-expanded"), label).toBe("false");
  }
  // In the DOM (so `aria-controls` resolves) but inside the `hidden` region.
  expect(screen.getByText("Stroke Width").closest("[hidden]")).not.toBeNull();
});

it("the Background mode starts with them open", () => {
  useToolStore.setState({ textMode: "background" });
  renderPanel();
  for (const label of SECTIONS) {
    expect(header(label).getAttribute("aria-expanded"), label).toBe("true");
  }
});

it("a shut header still says what is on", () => {
  renderPanel({ bgKind: "bubble", textStrokeWidth: 3, shadowText: true });
  expect(header("Background").textContent).toContain("Bubble");
  expect(header("Stroke").textContent).toContain("3 px");
  expect(header("Drop Shadow").textContent).toContain("Text");
});

it("a short panel draws no Stroke Width presets, even with Stroke open", () => {
  renderPanel();
  fireEvent.click(header("Stroke"));
  expect(screen.queryByRole("radiogroup", { name: "Stroke Width presets" })).toBeNull();
  expect(screen.getByRole("slider", { name: "Stroke Width" })).toBeTruthy();
});

it("opening Stroke and picking a width turns the stroke on", () => {
  const { onChange } = renderPanel({}, "regular");
  expect(header("Stroke").textContent).toContain("Off");
  fireEvent.click(header("Stroke"));
  // The row has presets (Off · 2 · 6 · 20, drawn as stroke corners) under
  // the slider when the panel has room: pick a width by its preset.
  fireEvent.click(screen.getByRole("radio", { name: "Stroke Width 6px" }));
  expect(onChange).toHaveBeenLastCalledWith(
    expect.objectContaining({ textStrokeWidth: 6 }),
  );
});
