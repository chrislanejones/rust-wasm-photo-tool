// @vitest-environment jsdom
//
// Enhance › AI, compact (UI Refinement Day 1, 12-09-2026). Idle: Remove
// Background and Remove Object are two full-width, icon-first action rows with
// the gold key at the row's end — still ACTION mode, still pressable without a
// plan (pressing says why), and nothing is uploaded by opening, hovering or a
// denied press. Masking: the bordered card is gone; the mode is said in words
// and the controls are the same ones. No real AI job runs here: useAIJob is a
// mock, and the keyless e2e build cannot reach Replicate at all.
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  vi.stubEnv("VITE_CONVEX_URL", "");
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "");
});
afterAll(() => vi.unstubAllEnvs());
afterEach(cleanup);

const job = vi.hoisted(() => ({
  run: vi.fn(),
  state: { phase: "idle" as string, busy: false, error: null as string | null },
}));
vi.mock("@/hooks/useAIJob", () => ({
  useAIJob: () => ({ run: job.run, retry: vi.fn(), ...job.state, textResult: null }),
}));
const toasts = vi.hoisted(() => ({ info: vi.fn() }));
vi.mock("@/components/ui/sonner", () => ({
  toast: { info: toasts.info, success: vi.fn(), error: vi.fn(), message: vi.fn(), warning: vi.fn() },
}));

import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultToolSettings } from "@/lib/defaultToolSettings";
import { useToolStore } from "@/stores/useToolStore";
import { useUIStore } from "@/stores/useUIStore";
import { AISettings } from "./AISettings";

const engine = { current: { export_png: async () => new Uint8Array([1, 2, 3]) } } as never;

function renderAI(aiEnabled: boolean) {
  return render(
    <AISettings
      aiEnabled={aiEnabled}
      activePhotoId="A"
      stampToolRef={engine}
      onAIResult={vi.fn()}
      settings={defaultToolSettings}
      onChange={vi.fn()}
    />,
    { wrapper: TooltipProvider },
  );
}

beforeEach(() => {
  job.run.mockReset();
  job.state = { phase: "idle", busy: false, error: null };
  toasts.info.mockReset();
  useToolStore.setState({ eraserMode: "rembg", objectRemovalMasking: false, objectRemovalStrokes: [] });
  useUIStore.setState({ onlineFeaturesEnabled: true, tierPending: false });
});

const removeBg = () => screen.getByRole("button", { name: /Remove Background/ });
const removeObj = () => screen.getByRole("button", { name: /Remove Object/ });

describe("idle: two icon-first action rows", () => {
  it("renders both as full-width rows with the key at the end, in a compact panel", () => {
    const { container } = renderAI(false);
    expect(container.querySelector('[data-slot="tool-panel"]')!.getAttribute("data-density")).toBe("compact");
    for (const b of [removeBg(), removeObj()]) {
      expect(b.className).toContain("justify-start");
      expect(b.className).not.toContain("flex-col"); // not a stacked tile
      expect(within(b).getByText("Pro feature")).toBeTruthy();
      const key = b.querySelector(".lucide-key-round")!.parentElement!;
      expect(key.className).toContain("right-3");
      expect(key.className).not.toContain("left-1.5");
      // ACTION mode: no pressed / checked state on either.
      expect(b.getAttribute("aria-pressed")).toBeNull();
      expect(b.getAttribute("role")).toBeNull();
    }
    // One column: the two rows share a parent grid.
    expect(removeBg().parentElement).toBe(removeObj().parentElement);
    expect(removeBg().parentElement!.className).toContain("grid-cols-1");
  });

  it("opening and hovering start nothing; a press without a plan says why and uploads nothing", async () => {
    renderAI(false);
    fireEvent.pointerEnter(removeBg());
    fireEvent.mouseEnter(removeObj());
    expect(job.run).not.toHaveBeenCalled();
    expect((removeBg() as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(removeBg());
    fireEvent.click(removeObj());
    await Promise.resolve();
    expect(toasts.info).toHaveBeenCalledWith(expect.stringMatching(/sign-in and a Paid plan/));
    expect(job.run).not.toHaveBeenCalled();
    expect(useToolStore.getState().objectRemovalMasking).toBe(false);
  });

  it("with online features off, a press says the switch is off", async () => {
    useUIStore.setState({ onlineFeaturesEnabled: false });
    renderAI(true);
    fireEvent.click(removeObj());
    await Promise.resolve();
    expect(toasts.info).toHaveBeenCalledWith(expect.stringMatching(/Online features are off/));
    expect(useToolStore.getState().objectRemovalMasking).toBe(false);
  });
});

describe("masking: compact controls, no card", () => {
  it("replaces the rows with the mask controls, unboxed, the mode named in words", () => {
    renderAI(true);
    fireEvent.click(removeObj());
    expect(useToolStore.getState().objectRemovalMasking).toBe(true);
    const group = screen.getByRole("group", { name: "Remove Object mask" });
    expect(group.className).not.toMatch(/\bborder\b|rounded-lg|\bp-3\b/);
    expect(group.textContent).toMatch(/^Remove Object · Paint over the object/);
    expect(screen.queryByRole("button", { name: /Remove Background/ })).toBeNull();
    // Brush Size is an inline row with the shared value box.
    const row = group.querySelector('[data-slot="control-row"]')!;
    expect(row.getAttribute("data-layout")).toBe("inline");
    expect(screen.getByRole("spinbutton", { name: "Brush Size value" })).toBeTruthy();
    // Nothing painted yet: the stroke tools and Remove Object are off.
    for (const name of ["Undo Stroke", "Clear Mask"]) {
      expect((screen.getByRole("button", { name: new RegExp(name) }) as HTMLButtonElement).disabled).toBe(true);
    }
    expect((within(group).getByRole("button", { name: "Remove Object" }) as HTMLButtonElement).disabled).toBe(true);
    expect(job.run).not.toHaveBeenCalled();
  });

  it("Undo Stroke and Clear Mask act on the strokes; Cancel leaves the mode", async () => {
    renderAI(true);
    fireEvent.click(removeObj());
    const stroke = { size: 40, points: [{ x: 1, y: 1 }] };
    await act(async () => {
      useToolStore.setState({ objectRemovalStrokes: [stroke, stroke] } as never);
    });
    expect((screen.getByRole("button", { name: /Undo Stroke/ }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: /Undo Stroke/ }));
    expect(useToolStore.getState().objectRemovalStrokes).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: /Clear Mask/ }));
    expect(useToolStore.getState().objectRemovalStrokes).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(useToolStore.getState().objectRemovalMasking).toBe(false);
    expect(job.run).not.toHaveBeenCalled();
  });
});

describe("Create's eraser shares the file and, since UI Refinement Day 3, the compact rhythm", () => {
  // Day 1 kept Create's Eraser regular; Day 3 (docs/06.1 §12.10) compacts
  // every Create tile, so the same panel now goes compact in both tabs.
  it("goes compact in Brush mode: inline Eraser Size, and no preset row (the presets rule)", () => {
    useToolStore.setState({ eraserMode: "brush" });
    const { container } = renderAI(false);
    expect(container.querySelector('[data-slot="tool-panel"]')!.getAttribute("data-density")).toBe("compact");
    expect(container.querySelector('[data-layout="inline"]')).not.toBeNull();
    // No "Eraser presets" disclosure any more, and compact draws no circles.
    expect(screen.queryByRole("button", { name: /^Eraser presets/ })).toBeNull();
    expect(container.querySelector('[role="radiogroup"][aria-label$=" presets"]')).toBeNull();
  });

  it("types the canvas menu's bounds, not the presets' ends (Opacity 1–100, Hardness 0–100)", () => {
    // An inline row's value box is editable. Without its own bounds it would
    // clamp to the first preset (25): typing 10% would store 25%.
    useToolStore.setState({ eraserMode: "brush" });
    renderAI(false);
    const field = (name: string) => screen.getByRole("spinbutton", { name });
    expect([field("Opacity value").getAttribute("min"), field("Opacity value").getAttribute("max")]).toEqual(["1", "100"]);
    expect([field("Hardness value").getAttribute("min"), field("Hardness value").getAttribute("max")]).toEqual(["0", "100"]);
    cleanup();
    useToolStore.setState({ eraserMode: "magic" });
    renderAI(false);
    expect(screen.queryByRole("spinbutton", { name: "Opacity value" }), "Magic Eraser has no Opacity").toBeNull();
    expect([field("Hardness value").getAttribute("min"), field("Hardness value").getAttribute("max")]).toEqual(["0", "100"]);
  });
});
