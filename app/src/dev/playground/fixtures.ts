// Deterministic states for the labs. Each is a plain value; a lab copies it in
// and "Reset" copies it in again, so every reset lands on the same state.
//
// Built from the app's own defaults (defaultToolSettings, the tool store's
// initial state), never a parallel copy of them: when a default changes, the
// fixtures follow.
import { defaultToolSettings } from "@/lib/defaultToolSettings";
import type { StampSettings, ToolSettings } from "@/lib/types";
import type { CanvasHitTarget } from "@/features/canvas/canvasMenu/resolveCanvasMenu";
import { useToolStore } from "@/stores/useToolStore";
import { playgroundStorage } from "./isolate";

/** Brush settings states: the shipped default, and the edges a control has to draw. */
export const BRUSH_FIXTURES: Record<string, ToolSettings> = {
  "shipped default": { ...defaultToolSettings },
  "big, soft, stabilized": {
    ...defaultToolSettings,
    brushSize: 50,
    brushHardness: 0,
    brushOpacity: 35,
    paintStabilizer: "high",
  },
  "smallest, hard": { ...defaultToolSettings, brushSize: 1, brushHardness: 100, brushOpacity: 100 },
};

export const STAMP_FIXTURE: StampSettings = { brushSize: 20, hardness: 0.8, opacity: 1.0 };

/** What the canvas looks like when the menu is asked for. */
export interface MenuState {
  docReady: boolean;
  target: CanvasHitTarget;
  gestureActive: boolean;
  canUndo: boolean;
  canRedo: boolean;
  hasActiveRegion: boolean;
  photoCount: number;
}

export const MENU_FIXTURES: Record<string, MenuState> = {
  "image, empty canvas": {
    docReady: true,
    target: "canvas",
    gestureActive: false,
    canUndo: true,
    canRedo: false,
    hasActiveRegion: false,
    photoCount: 1,
  },
  "on a shape": {
    docReady: true,
    target: "shape",
    gestureActive: false,
    canUndo: true,
    canRedo: true,
    hasActiveRegion: false,
    photoCount: 2,
  },
  "outside the image": {
    docReady: true,
    target: "outside",
    gestureActive: false,
    canUndo: false,
    canRedo: false,
    hasActiveRegion: true,
    photoCount: 1,
  },
  "no image (empty document)": {
    docReady: false,
    target: "outside",
    gestureActive: false,
    canUndo: false,
    canRedo: false,
    hasActiveRegion: false,
    photoCount: 0,
  },
  "mid-stroke": {
    docReady: true,
    target: "canvas",
    gestureActive: true,
    canUndo: true,
    canRedo: false,
    hasActiveRegion: false,
    photoCount: 1,
  },
};

/** Back to a clean slate: empty in-memory storage and the tool store's own
 *  initial state (the menu's settings rows read and write that store). */
export function resetPlaygroundState(): void {
  playgroundStorage.clear();
  useToolStore.setState(useToolStore.getInitialState(), true);
}
