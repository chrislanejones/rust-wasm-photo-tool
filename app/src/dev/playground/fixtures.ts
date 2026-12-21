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

/** One generated picture in the Gallery Lab. */
export interface GalleryPhotoSpec {
  name: string;
  w: number;
  h: number;
  hue: number;
  /** Drawn on a clear background, stored as PNG. */
  transparent?: boolean;
  /** The full-size read answers nothing: the load-failure view. */
  fails?: boolean;
  /** The full-size read takes this long: the thumbnail stand-in. */
  slowMs?: number;
  /** Edited on the canvas: the header says the view is the stored image. */
  edited?: boolean;
}

export interface GalleryFixture {
  photos: GalleryPhotoSpec[];
  /** Indexes ticked on arrival. */
  ticked: number[];
  /** The canvas photo's index. */
  canvas: number;
  mode?: "batch" | "compare";
  note: string;
}

const NINE: GalleryPhotoSpec[] = [
  ["Anastasia-shore.jpg", 190],
  ["Lighthouse.jpg", 210],
  ["Great-egret.jpg", 160],
  ["Red-barn.jpg", 5],
  ["Golden-hour.jpg", 28],
  ["Live-oaks.jpg", 100],
  ["Beach-patrol.jpg", 35],
  ["Salt-marsh.jpg", 15],
  ["Sailboat.jpg", 215],
].map(([name, hue]) => ({ name: name as string, w: 3072, h: 2048, hue: hue as number }));

export const GALLERY_FIXTURES: Record<string, GalleryFixture> = {
  "nine photos": {
    photos: NINE,
    ticked: [],
    canvas: 4,
    note: "Open it, tick three, check one at 100%, then Export (3). Every full-size read is logged.",
  },
  "nine, three ticked": {
    photos: NINE,
    ticked: [1, 4, 7],
    canvas: 4,
    note: "The selection from the brief: Selected (3), Clear selection, Export (3).",
  },
  "edge cases": {
    photos: [
      { name: "Portrait-dunes.jpg", w: 2000, h: 3000, hue: 40 },
      { name: "Transparent-logo.png", w: 1600, h: 1600, hue: 280, transparent: true },
      {
        name: "A-very-long-filename-from-a-camera-export-2026-12-20-golden-hour-final-final-v3.jpg",
        w: 3000,
        h: 2000,
        hue: 120,
      },
      { name: "Missing-original.jpg", w: 3000, h: 2000, hue: 0, fails: true },
      { name: "Tiny-icon.jpg", w: 320, h: 240, hue: 330 },
      { name: "Slow-to-read.jpg", w: 3000, h: 2000, hue: 260, slowMs: 2500 },
      { name: "Edited-and-compressed.jpg", w: 2400, h: 1600, hue: 60, edited: true },
    ],
    ticked: [],
    canvas: 0,
    note: "Portrait, transparent PNG, a long name, a load failure, a photo smaller than the stage, a slow read, an edited photo.",
  },
  "one photo": {
    photos: [NINE[4]!],
    ticked: [],
    canvas: 0,
    note: "One photo: no arrows, no filmstrip, no strip toggle.",
  },
  "long gallery (60)": {
    photos: Array.from({ length: 60 }, (_, i) => ({ name: `IMG_${String(4100 + i)}.jpg`, w: 1800, h: 1200, hue: (i * 23) % 360 })),
    ticked: [3, 4, 5, 40],
    canvas: 30,
    note: "Sixty photos, the canvas photo in the middle: the grid opens scrolled to it.",
  },
  "Batch open": {
    photos: NINE,
    ticked: [0, 2],
    canvas: 4,
    mode: "batch",
    note: "The ticks are Batch's Exceptions: the viewer browses, and draws no selection controls.",
  },
  "Compare picking": {
    photos: NINE,
    ticked: [0, 2],
    canvas: 4,
    mode: "compare",
    note: "Compare is picking: the viewer browses, and draws no selection controls.",
  },
};

/** Back to a clean slate: empty in-memory storage and the tool store's own
 *  initial state (the menu's settings rows read and write that store). */
export function resetPlaygroundState(): void {
  playgroundStorage.clear();
  useToolStore.setState(useToolStore.getInitialState(), true);
}
