// @vitest-environment jsdom
//
// Every live tile of Enhance, Select, Edit and Batch gets the compact menu,
// with its own heading, a status line, its chapter marker and the shared
// App-wide footer, and never the long-standing Radix menu.
//
// Moved down from e2e/canvas-context-menu-chapters.spec.ts (Night 2, Part D):
// the browser walked all 29 tiles through a real editor (9.8 s alone, 11.6 s
// in the full run) to check what is decided here, by the resolver and the
// menu component, in milliseconds. The spec keeps one tile per chapter for
// what only a browser can show: a real right-click opens it, and opening
// edits no pixel.
import { render, screen, within } from "@testing-library/react";
import { afterAll, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  vi.stubEnv("VITE_CONVEX_URL", "");
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "");
});
afterAll(() => vi.unstubAllEnvs());

import { TooltipProvider } from "@/components/ui/tooltip";
import { LIVE_SUB_TOOLS } from "@/features/tools/toolGroups";
import { CompactCanvasMenu, type CanvasMenuCommands } from "./CompactCanvasMenu";
import { resolveCanvasMenu } from "./resolveCanvasMenu";

/** The rail's tiles, as the spec named them. Pinned: a tile added to or
 *  dropped from these chapters fails here until this list says so. */
const CHAPTERS: Record<string, string[]> = {
  Enhance: ["Resize & Compress", "Adjustments", "Levels", "Presets", "AI"],
  Select: ["Magic Wand", "Edge-aware", "Magnetic Lasso", "Color Range", "Rectangle", "Ellipse"],
  Edit: ["Crop", "Transform", "Perspective", "Distort", "Skew", "Color Picker", "Layers", "Canvas Size", "Guides", "Rulers and Grid"],
  Batch: ["Logo", "Text", "Crop", "Rename", "AI Rename", "Strip info", "Resize & Compress", "Redact"],
};

const onRail = LIVE_SUB_TOOLS.filter((t) => t.group.id !== "create" && !t.subTool.hiddenFromRail);

const noop = () => {};
const commands = (canUndo: boolean): CanvasMenuCommands => ({
  hasImage: true,
  canUndo,
  canRedo: false,
  hasActiveRegion: false,
  photoCount: 2,
  activePhotoId: "p1",
  exportFormatLabel: "PNG",
  undo: noop,
  redo: noop,
  zoomIn: noop,
  zoomOut: noop,
  copyRegion: noop,
  copyToClipboard: noop,
  exportImage: noop,
  exportAll: noop,
  activateEyedropper: noop,
  selectObjects: noop,
  flipHorizontal: noop,
  openCommandPalette: noop,
  requestDeleteImage: noop,
});

function openMenu(key: string, canUndo = true) {
  // What CanvasContextMenu asks the resolver on a right-click on the image.
  const resolution = resolveCanvasMenu({
    subToolKey: key,
    docReady: true,
    target: "canvas",
    gestureActive: false,
    toolsPanelOpen: true,
    photoCount: 2,
  });
  if (resolution.surface !== "compact") return { resolution };
  render(
    <TooltipProvider>
      <CompactCanvasMenu
        open
        anchor={{ x: 100, y: 100 }}
        subToolKey={key}
        resolution={resolution}
        commands={commands(canUndo)}
        shapeZMenu={{ targetId: null, can: () => false, move: noop, onContextMenu: noop, onOpenChange: noop }}
        stampSettings={{ brushSize: 20, hardness: 0.8, opacity: 1 }}
        onStampSettingsChange={noop}
        engineRef={{ current: null }}
        onCommand={noop}
        onClose={noop}
        onReopenAt={noop}
      />
    </TooltipProvider>,
  );
  return { resolution, menu: screen.getByRole("dialog") };
}

it("the four chapters have exactly the 29 tiles the rail shows", () => {
  const named = Object.entries(CHAPTERS).flatMap(([g, names]) => names.map((n) => `${g} › ${n}`));
  expect(onRail.map((t) => `${t.group.label} › ${t.subTool.label}`)).toEqual(named);
  expect(named).toHaveLength(29);
});

describe.each(onRail.map((t) => [`${t.group.label} › ${t.subTool.label}`, t] as const))("%s", (_, t) => {
  it("opens the compact menu: heading, status, chapter, App-wide footer, no Radix menu", () => {
    const { resolution, menu } = openMenu(t.key);
    expect(resolution).toMatchObject({ surface: "compact", tile: "panel" });
    expect(menu).toBeDefined();
    const m = menu!;
    expect(within(m).getByRole("heading", { name: t.subTool.label })).toBeTruthy();
    expect(m.querySelector("#canvas-menu-status")!.textContent).not.toBe("");
    expect(within(m).getAllByText(t.group.label, { exact: true }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("menu")).toBeNull();
    const footer = within(m).getByRole("group", { name: "App-wide" });
    const buttons = within(footer).getAllByRole("button");
    // Undo/Redo/Zoom are the top bar's icon-only buttons: named, not labelled.
    expect(buttons.slice(0, 4).map((b) => b.getAttribute("aria-label"))).toEqual(["Undo", "Redo", "Zoom out", "Zoom in"]);
    const words = buttons.slice(4).map((b) => b.textContent ?? "");
    expect(words).toHaveLength(4);
    [/Copy to Clipboard/, /Select Objects/, /Export /, /Command Palette/].forEach((re, i) => expect(words[i]).toMatch(re));
  });
});

it("Undo in the footer is disabled when there is nothing to undo", () => {
  const { menu } = openMenu(onRail[0]!.key, false);
  const footer = within(menu!).getByRole("group", { name: "App-wide" });
  expect(within(footer).getByRole("button", { name: "Undo" })).toHaveProperty("disabled", true);
});
