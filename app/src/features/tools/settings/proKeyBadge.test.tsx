// @vitest-environment jsdom
//
// The key-icon design, everywhere a Pro / AI action lives (Chris, 12-01-2026:
// "yes, always use that key icon ui design"). The reference is Enhance › AI's
// Remove Background / Remove Object (10-07): the small gold KeyRound badge in
// the corner, the action stays PRESSABLE, and pressing it without a plan or
// with online features off says why in a toast. Never a greyed-out button
// under a Lock warning paragraph.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  vi.stubEnv("VITE_CONVEX_URL", "");
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "");
});
afterAll(() => vi.unstubAllEnvs());

const job = vi.hoisted(() => ({ run: vi.fn() }));
vi.mock("@/hooks/useAIJob", () => ({
  useAIJob: () => ({ run: job.run, phase: "idle", busy: false, error: null, textResult: null }),
}));
const toasts = vi.hoisted(() => ({ info: vi.fn() }));
vi.mock("@/components/ui/sonner", () => ({
  toast: { info: toasts.info, success: vi.fn(), error: vi.fn(), message: vi.fn(), warning: vi.fn() },
}));

import { TooltipProvider } from "@/components/ui/tooltip";
import { defaultToolSettings } from "@/lib/defaultToolSettings";
import { useToolStore } from "@/stores/useToolStore";
import { useUIStore } from "@/stores/useUIStore";
import { TextSettings } from "./TextSettings";
import { SubtoolRow } from "../SubtoolRow";

const engine = { current: { export_png: async () => new Uint8Array([1, 2, 3]) } } as never;

function renderOcr(aiEnabled: boolean) {
  return render(
    <TextSettings
      settings={defaultToolSettings}
      onChange={vi.fn()}
      aiEnabled={aiEnabled}
      activePhotoId="A"
      stampToolRef={engine}
    />,
    { wrapper: TooltipProvider },
  );
}
const extract = () => screen.getByRole("button", { name: /Extract Text/ });

beforeEach(() => {
  job.run.mockReset();
  toasts.info.mockReset();
  useToolStore.setState({ textMode: "ocr" });
  useUIStore.setState({ onlineFeaturesEnabled: true, tierPending: false });
});

describe("OCR › Extract Text", () => {
  it("wears the key badge and stays pressable without a plan; pressing says why", async () => {
    renderOcr(false);
    expect(within(extract()).getByText("Pro feature")).toBeTruthy();
    expect((extract() as HTMLButtonElement).disabled).toBe(false);
    expect(screen.queryByText(/needs/i)).toBeNull(); // no Lock warning paragraph
    fireEvent.click(extract());
    await Promise.resolve();
    expect(toasts.info).toHaveBeenCalledWith(expect.stringMatching(/sign-in and a Paid plan/));
    expect(job.run).not.toHaveBeenCalled();
  });

  it("stays pressable with online features off; pressing says the switch is off", async () => {
    useUIStore.setState({ onlineFeaturesEnabled: false });
    renderOcr(true);
    expect((extract() as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(extract());
    await Promise.resolve();
    expect(toasts.info).toHaveBeenCalledWith(expect.stringMatching(/Online features are off/));
    expect(job.run).not.toHaveBeenCalled();
  });

  it("says the editor is still loading when pressed before the engine is ready", () => {
    render(
      <TextSettings
        settings={defaultToolSettings}
        onChange={vi.fn()}
        aiEnabled
        activePhotoId="A"
        stampToolRef={{ current: null }}
      />,
      { wrapper: TooltipProvider },
    );
    fireEvent.click(extract());
    expect(toasts.info).toHaveBeenCalledWith(expect.stringMatching(/still loading/));
    expect(job.run).not.toHaveBeenCalled();
  });

  it("runs OCR when signed in on a plan with online features on", async () => {
    renderOcr(true);
    fireEvent.click(extract());
    await vi.waitFor(() => expect(job.run).toHaveBeenCalledWith("ocr", "A", expect.any(Uint8Array)));
    expect(toasts.info).not.toHaveBeenCalled();
  });
});

describe("the sub-tool row", () => {
  // Chris, 12-01-2026: "the key should not be on the tile — too hard to see
  // what it is". The key stays on the Pro BUTTONS inside the panels.
  it("puts no key on any tool tile, Pro ones included (OCR)", () => {
    useToolStore.setState({ activeTool: "text", activeSubTool: "create/ocr", textMode: "ocr" });
    render(<SubtoolRow />, { wrapper: TooltipProvider });
    const row = screen.getByRole("toolbar", { name: "Create sub-tools" });
    const ocr = within(row).getByRole("button", { name: /^OCR/ });
    expect(within(ocr).queryByText("Pro feature")).toBeNull();
    expect(row.querySelector(".lucide-key-round")).toBeNull();
  });
});
