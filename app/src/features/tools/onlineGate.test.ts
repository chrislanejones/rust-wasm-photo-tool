// The "Everything in your browser" switch gates every sub-tool that sends the
// image to a server — the ones toolGroups.ts flags `requiresNetwork`. These pin
// the three places it is enforced (activation, the switch-off move, the
// palette) against the real stores, with a positive and a negative case each.
import { describe, it, expect, beforeEach } from "vitest";
import { useToolStore } from "@/stores/useToolStore";
import { useUIStore } from "@/stores/useUIStore";
import { activateSubTool, isBlockedOffline } from "./activateSubTool";
import { LIVE_SUB_TOOLS, resolveSubTool } from "./toolGroups";
import { buildPaletteCommands } from "@/features/commandPalette/commands";

const ai = () => resolveSubTool("enhance", "ai")!;
const ocr = () => resolveSubTool("create", "ocr")!;
const brush = () => resolveSubTool("create", "brush")!;

beforeEach(() => {
  useUIStore.setState({ onlineFeaturesEnabled: false });
  useToolStore.setState({
    activeTool: "brush",
    activeSubTool: "create/brush",
    brushMode: "paint",
    eraserMode: "brush",
    textMode: "text",
    colorPickerActive: false,
  });
});

describe("which sub-tools the switch gates", () => {
  it("is the requiresNetwork set minus the openOffline tiles: none today, OCR opens too", () => {
    const gated = LIVE_SUB_TOOLS.filter((r) => isBlockedOffline(r.subTool, false));
    expect(gated.map((r) => r.key).sort()).toEqual([]);
    // OCR opens with the switch off (12-01-2026, Chris: "make OCR at least
    // open up"), like AI: its panel shows the online-features notice and a
    // disabled button, and useAIJob refuses the upload.
    expect(ocr().subTool.requiresNetwork).toBe(true);
    expect(isBlockedOffline(ocr().subTool, false)).toBe(false);
    // Enhance › AI opens with the switch off (10-08): online features are off
    // by default, and a tile nobody could open hid the AI buttons from
    // everyone. Its panel refuses every request instead (AISettings).
    expect(ai().subTool.requiresNetwork).toBe(true);
    expect(isBlockedOffline(ai().subTool, false)).toBe(false);
  });

  it("gates nothing when online features are on", () => {
    expect(LIVE_SUB_TOOLS.some((r) => isBlockedOffline(r.subTool, true))).toBe(false);
  });
});

describe("activation", () => {
  it("opens OCR and Enhance › AI while the switch is off; their panels refuse the request", () => {
    activateSubTool(ocr());
    expect(useToolStore.getState().activeTool).toBe("text");
    expect(useToolStore.getState().textMode).toBe("ocr");
    activateSubTool(ai());
    expect(useToolStore.getState().activeTool).toBe("ai");
  });

  it("allows them once the switch is on", () => {
    useUIStore.setState({ onlineFeaturesEnabled: true });
    activateSubTool(ai());
    expect(useToolStore.getState().activeTool).toBe("ai");
    expect(useToolStore.getState().eraserMode).toBe("rembg");
  });

  it("never blocks a local tool", () => {
    useToolStore.setState({ activeTool: "compress", activeSubTool: "enhance/compress" });
    activateSubTool(brush());
    expect(useToolStore.getState().activeTool).toBe("brush");
  });
});

describe("turning the switch off", () => {
  it("leaves OCR open — its panel refuses the request, not the tile", () => {
    useUIStore.setState({ onlineFeaturesEnabled: true });
    activateSubTool(ocr());
    useUIStore.getState().setOnlineFeaturesEnabled(false);
    expect(useToolStore.getState().activeSubTool).toBe("create/ocr");
  });

  it("leaves Enhance › AI open — its panel refuses the request, not the tile", () => {
    useUIStore.setState({ onlineFeaturesEnabled: true });
    activateSubTool(ai());
    useUIStore.getState().setOnlineFeaturesEnabled(false);
    expect(useToolStore.getState().activeTool).toBe("ai");
  });

  it("leaves a local tool alone", () => {
    useUIStore.setState({ onlineFeaturesEnabled: true });
    activateSubTool(brush());
    useUIStore.getState().setOnlineFeaturesEnabled(false);
    expect(useToolStore.getState().activeTool).toBe("brush");
  });
});

describe("command palette", () => {
  const entry = (online: boolean | undefined, id: string) =>
    buildPaletteCommands({ photoCount: 1, onlineFeatures: online }).find((c) => c.id === id)!;

  it("keeps OCR and AI enabled while off: both open, and their panels refuse the request", () => {
    expect(entry(false, "sub.create.ocr").disabled).toBe(false);
    expect(entry(undefined, "sub.create.ocr").disabled).toBe(false);
    expect(entry(false, "sub.enhance.ai").disabled).toBe(false);
  });

  it("enables them when on, and never disables a local entry for this", () => {
    expect(entry(true, "sub.enhance.ai").disabled).toBe(false);
    expect(entry(true, "sub.create.ocr").disabled).toBe(false);
    expect(entry(false, "sub.create.brush").disabled).toBe(false);
  });
});
