// ===== FILE: app/src/features/commandPalette/paletteActions.ts =====
// Bridge for AppShell-scoped session handlers the palette can't reach through
// ordinary stores (undo/redo live on the engine hook instance inside
// AppShell). useKeyboardShortcuts ALREADY receives them as props — it is the
// existing home for shortcuts, and the palette is just another keyboard
// surface — so its registration effect publishes them here. Zero AppShell
// edits, zero CustomEvents. A Zustand store (not a bare module ref) so the
// palette re-renders when the bridge mounts/unmounts and can disable the
// entries while no session handlers exist.
import { create } from "zustand";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import type { CanvasCommand, CanvasCommandOutcome } from "@/lib/canvasCommands";

interface PaletteActions {
  undo: () => void;
  redo: () => void;
  /** Voice commands ("zoom in") reach zoom through the same bridge; the
   *  palette itself has no zoom entries. Optional so older registrations and
   *  tests that only publish undo/redo still type-check. */
  zoomIn?: () => void;
  zoomOut?: () => void;
  /** Alt+0's road: 100 % and no pan. Voice's "zoom to 100" (docs/19 2c). */
  zoomReset?: () => void;
  /** A quarter turn clockwise, the Transform panel's Rotate 90° road. Voice's
   *  "rotate right"; "rotate left" is three, as the panel's −90° is. */
  rotateCw?: () => void;
  /** Alt+F / Alt+V's roads: voice's "flip horizontally" (docs/19 Day 2). */
  flipH?: () => void;
  flipV?: () => void;
  /** Ctrl+] / Ctrl+['s road: one step of the active brush's size, clamped
   *  to its slider. Voice's "make the brush bigger" (docs/19 Day 2). */
  adjustBrushSize?: (direction: -1 | 1) => void;
  /** Alt+E's road: Export, for the photos ticked in the gallery. */
  openExport?: () => void | Promise<void>;
}

/** Save / Open Project (.ihorse, ADR-117), and the same pair for Photoshop
 *  (.psd, built in, docs/22). Published by useImageSession,
 *  which holds the engine and the add funnel, rather than through
 *  useKeyboardShortcuts: routing them there would mean more AppShell props on a
 *  file at its line cap. Ctrl+S and Ctrl+Shift+S (Night 4) read `save` and
 *  `saveAs` from this store instead. A separate field so the two registrations
 *  never overwrite each other. */
export interface ProjectActions {
  /** Into the file this photo was saved to or opened from; asks where the
   *  first time, or downloads where the browser can't write files (ADR-117 §6). */
  save: () => void;
  /** Always asks where (or downloads). */
  saveAs: () => void;
  /** Opens the browser's file picker: call it from a click or a key press. */
  open: () => void;
  /** A file already read, through the add funnel (a recent project, Night 8).
   *  Settles once the add has finished, either way. */
  openFile: (file: File) => Promise<unknown>;
  /** Switch to a photo in the gallery. */
  show: (photo: PhotoEntry) => void;
  /** Export the open photo, every layer, as a .psd. */
  savePsd: () => void;
  /** The file picker for a .psd, opened as a new photo with its layers. */
  openPsd: () => void;
}

interface PaletteActionsState {
  actions: PaletteActions | null;
  project: ProjectActions | null;
  /** Voice's "draw a circle", "make it bigger" (docs/19 Day 3). Null while no
   *  photo is on the canvas. Published by app/session/useCanvasCommands. */
  canvas: ((cmd: CanvasCommand) => Promise<CanvasCommandOutcome>) | null;
}

export const usePaletteActionsStore = create<PaletteActionsState>(() => ({
  actions: null,
  project: null,
  canvas: null,
}));

/** useImageSession's registration (mount → handlers, unmount → null). */
export function setProjectActions(project: ProjectActions | null): void {
  usePaletteActionsStore.setState({ project });
}

/** useCanvasCommands' registration (mount → runner, unmount → null). */
export function setCanvasCommands(canvas: PaletteActionsState["canvas"]): void {
  usePaletteActionsStore.setState({ canvas });
}

/** Registration point — called by useKeyboardShortcuts' effect (mount →
 *  handlers, unmount → null). */
export function setPaletteActions(actions: PaletteActions | null): void {
  usePaletteActionsStore.setState({ actions });
}
