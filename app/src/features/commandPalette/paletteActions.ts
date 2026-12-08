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
}

interface PaletteActionsState {
  actions: PaletteActions | null;
}

export const usePaletteActionsStore = create<PaletteActionsState>(() => ({
  actions: null,
}));

/** Registration point — called by useKeyboardShortcuts' effect (mount →
 *  handlers, unmount → null). */
export function setPaletteActions(actions: PaletteActions | null): void {
  usePaletteActionsStore.setState({ actions });
}
