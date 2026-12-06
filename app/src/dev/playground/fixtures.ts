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
import type { VoicePreference } from "@/features/voice";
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

/** What the Voice Lab starts from: the three switches the capability policy
 *  reads, what the fake browser can do, and how its fake recognizer behaves. */
export interface VoiceFixture {
  preference: VoicePreference;
  online: boolean;
  /** The fake browser: no recognizer at all, one without the on-device API,
   *  or one with it. */
  browser: "none" | "remote-only" | "local-capable";
  /** What the fake `available()` answers (local-capable only). */
  pack: "available" | "downloadable" | "downloading" | "unavailable";
  /** The fake recognizer refuses the microphone on start. */
  micDenied?: boolean;
  /** Commands that ask first in this fixture (by label). */
  confirm?: string;
  /** The Brush is the open tool. */
  brush?: boolean;
  note: string;
}

export const VOICE_FIXTURES: Record<string, VoiceFixture> = {
  "browser recognition, online on": {
    preference: "browser", online: true, browser: "local-capable", pack: "available",
    note: "The supported case. Press the mic, then feed the fake recognizer.",
  },
  "on-device ready, online off": {
    preference: "local", online: false, browser: "local-capable", pack: "available", brush: true,
    note: "Local speech with AI and online off. Every start must be processLocally.",
  },
  "never chosen": {
    preference: "unset", online: true, browser: "local-capable", pack: "available",
    note: "A new device. The mic opens Settings; nothing is constructed.",
  },
  "unsupported browser": {
    preference: "browser", online: true, browser: "none", pack: "unavailable",
    note: "No SpeechRecognition at all (Firefox).",
  },
  "permission denied": {
    preference: "browser", online: true, browser: "remote-only", pack: "unavailable", micDenied: true,
    note: "The recognizer answers not-allowed on start.",
  },
  "local pack missing": {
    preference: "local", online: false, browser: "local-capable", pack: "downloadable",
    note: "On-device chosen, pack not installed, online off: blocked, and no download offered.",
  },
  "local unsupported": {
    preference: "local", online: true, browser: "remote-only", pack: "unavailable",
    note: "On-device chosen in a browser without it. It must not fall back.",
  },
  "remote blocked (online off)": {
    preference: "browser", online: false, browser: "remote-only", pack: "unavailable",
    note: "Browser recognition with online features off.",
  },
  "confirmation": {
    preference: "browser", online: true, browser: "remote-only", pack: "unavailable", confirm: "Reset zoom",
    note: "Say 'reset zoom': it asks first here. Enter runs it, Escape cancels.",
  },
};

/** Back to a clean slate: empty in-memory storage and the tool store's own
 *  initial state (the menu's settings rows read and write that store). */
export function resetPlaygroundState(): void {
  playgroundStorage.clear();
  useToolStore.setState(useToolStore.getInitialState(), true);
}
