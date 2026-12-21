// The playground's plain values and helpers. Kept out of the .tsx files so
// every component module exports components only, and Vite's fast refresh
// keeps a lab's state across an edit (the reason the playground exists).
import type { CanvasMenuCommands } from "@/features/canvas/canvasMenu/CompactCanvasMenu";
import { COMPACT_TILES } from "@/features/canvas/canvasMenu/resolveCanvasMenu";
import type { ShapeZOrderMenu } from "@/hooks/useShapeZOrderMenu";
import type { ToolSettings } from "@/lib/types";
import { BRUSH_FIXTURES, GALLERY_FIXTURES, MENU_FIXTURES, VOICE_FIXTURES, type MenuState } from "./fixtures";
import { DISCOVERED_PANELS } from "./discoveredPanels";

export type Log = (line: string) => void;

export interface LabProps {
  /** The selected fixture's name (a key of the lab's fixture table). */
  fixture: string;
  log: Log;
  /** Panel width in px: 260 is the sidebar's, 220 a narrow check. */
  width: number;
  disabled: boolean;
}

export const PANEL_WIDTHS = [260, 220] as const;

/** The shipped panels the lab renders itself, then every scaffolded one
 *  (discoveredPanels.ts). */
const BUILT_IN_PANELS = ["Paint", "Shapes", "Perspective"] as const;
export const PANELS: readonly string[] = [...BUILT_IN_PANELS, ...DISCOVERED_PANELS.map((p) => p.label)];
export type PanelName = string;

/** Every Create tile with a compact menu, one tile of another chapter (the
 *  shared "panel" adapter), and Create's hidden Select objects (the
 *  long-standing menu). */
export const MENU_TILES = [...Object.keys(COMPACT_TILES), "edit/perspective", "create/select-objects"];

/** "brushSize: 20 → 32" for each field that changed. */
export function settingsDiff(before: ToolSettings, after: ToolSettings): string[] {
  const keys = Object.keys(after) as (keyof ToolSettings)[];
  return keys
    .filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]))
    .map((k) => `${String(k)}: ${JSON.stringify(before[k])} → ${JSON.stringify(after[k])}`);
}

/** The app-wide commands as recorders: each logs its id and does nothing. */
export function recorderCommands(state: MenuState, log: Log): CanvasMenuCommands {
  const rec = (id: string) => () => log(`command ${id}`);
  return {
    hasImage: state.docReady,
    canUndo: state.canUndo,
    canRedo: state.canRedo,
    hasActiveRegion: state.hasActiveRegion,
    photoCount: state.photoCount,
    activePhotoId: state.docReady ? "fixture-photo" : null,
    exportFormatLabel: "PNG",
    zoom: 1,
    undo: rec("undo"),
    redo: rec("redo"),
    zoomIn: rec("zoomIn"),
    zoomOut: rec("zoomOut"),
    copyRegion: rec("copyRegion"),
    copyToClipboard: rec("copyToClipboard"),
    exportImage: rec("exportImage"),
    exportAll: rec("exportAll"),
    activateEyedropper: rec("activateEyedropper"),
    selectObjects: rec("selectObjects"),
    flipHorizontal: rec("flipHorizontal"),
    openCommandPalette: rec("openCommandPalette"),
    requestDeleteImage: rec("requestDeleteImage"),
  };
}

/** A shape is "hit" exactly when the fixture's target is a shape. */
export function mockShapeZMenu(state: MenuState, log: Log): ShapeZOrderMenu {
  return {
    targetId: state.target === "shape" ? 1 : null,
    can: () => state.target === "shape",
    move: (dir) => log(`z-order ${dir}`),
    onContextMenu: () => {},
    onOpenChange: () => {},
  };
}

export const LABS = ["Brush", "Panel", "Menu", "Voice", "Gallery"] as const;
export type LabName = (typeof LABS)[number];

export interface PlaygroundState {
  lab: LabName;
  fixture: string;
  theme: "light" | "dark";
  width: number;
  disabled: boolean;
  panel: PanelName;
  tile: string;
}

/** The fixture table a lab picks from. */
export const fixturesFor = (lab: LabName): Record<string, unknown> =>
  lab === "Menu"
    ? MENU_FIXTURES
    : lab === "Voice"
      ? VOICE_FIXTURES
      : lab === "Gallery"
        ? GALLERY_FIXTURES
        : BRUSH_FIXTURES;

export const firstFixture = (lab: LabName) => Object.keys(fixturesFor(lab))[0];

export const INITIAL: PlaygroundState = {
  lab: "Brush",
  fixture: firstFixture("Brush"),
  theme: "dark",
  width: PANEL_WIDTHS[0],
  disabled: false,
  panel: "Paint",
  tile: "create/brush",
};

/** The lab and theme are read from the query string, so a screenshot or a
 *  link opens one view directly: ?lab=Menu&theme=light. */
export function initialFromUrl(search: string): PlaygroundState {
  const q = new URLSearchParams(search);
  const lab = (LABS as readonly string[]).includes(q.get("lab") ?? "") ? (q.get("lab") as LabName) : INITIAL.lab;
  const theme = q.get("theme") === "light" ? "light" : "dark";
  const fixture = q.get("fixture") ?? "";
  return { ...INITIAL, lab, theme, fixture: Object.prototype.hasOwnProperty.call(fixturesFor(lab), fixture) ? fixture : firstFixture(lab) };
}
