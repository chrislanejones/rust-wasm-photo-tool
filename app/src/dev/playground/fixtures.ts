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

/** What the Voice Lab starts from: the switches voice reads, what the fake
 *  browser can do, and how its fake recognizer behaves. */
export interface VoiceFixture {
  /** Settings › Voice commands › This device only. */
  localOnly: boolean;
  online: boolean;
  /** The fake browser: no recognizer at all, one without the on-device API,
   *  or one with it. */
  browser: "none" | "remote-only" | "local-capable";
  /** What the fake `available()` answers (local-capable only). Asked only
   *  from the "Set up on this device" click, never on load. */
  pack: "available" | "downloadable" | "downloading" | "unavailable";
  /** The fake recognizer fails with this error as it starts. */
  failOnStart?: string;
  /** The Brush is the open tool. */
  brush?: boolean;
  note: string;
}

export const VOICE_FIXTURES: Record<string, VoiceFixture> = {
  "browser speech service": {
    localOnly: false, online: true, browser: "local-capable", pack: "available",
    note: "The default. Press the mic, then feed the fake recognizer.",
  },
  "this device only, ready": {
    localOnly: true, online: false, browser: "local-capable", pack: "available", brush: true,
    note: "On-device speech. Every start must be processLocally.",
  },
  "this device only, pack missing": {
    localOnly: true, online: true, browser: "local-capable", pack: "downloadable", failOnStart: "language-not-supported",
    note: "On-device chosen, the pack isn't there: it says so and never falls back to the service.",
  },
  "unsupported browser": {
    localOnly: false, online: true, browser: "none", pack: "unavailable",
    note: "No SpeechRecognition at all (Firefox): the mic opens the field to type a command.",
  },
  "permission denied": {
    localOnly: false, online: true, browser: "remote-only", pack: "unavailable", failOnStart: "not-allowed",
    note: "The recognizer answers not-allowed on start.",
  },
  "no microphone": {
    localOnly: false, online: true, browser: "remote-only", pack: "unavailable", failOnStart: "audio-capture",
    note: "No microphone found: the bubble says so, with the field.",
  },
};

/** Back to a clean slate: empty in-memory storage and the tool store's own
 *  initial state (the menu's settings rows read and write that store). */
export function resetPlaygroundState(): void {
  playgroundStorage.clear();
  useToolStore.setState(useToolStore.getInitialState(), true);
}
