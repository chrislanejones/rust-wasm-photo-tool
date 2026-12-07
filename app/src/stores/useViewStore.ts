// The canvas view's pan (Night 10-24).
//
// Zoom lives in the engine (`set_zoom`/`adjust_zoom`, read back through
// syncState). The pan is the CSS translate CanvasArea puts on the canvas, in
// screen px. It was CanvasArea's own useState, so Alt+0 (`handleZoomReset` in
// useCanvasActions) reset the zoom but could not reach the pan, and a photo
// dragged aside with the hand stayed aside. Here CanvasArea's hooks and Alt+0
// both reach it, and AppShell carries nothing.
//
// Not persisted, and not per photo: it is the view of the canvas on screen, so
// it survives a photo switch (as it always did) and goes back to (0, 0) when
// the canvas unmounts (useCanvasPanDrag), as the useState it replaced did.
import { create } from "zustand";

export type Pan = { x: number; y: number };

const HOME: Pan = { x: 0, y: 0 };

/** The engine's own zoom limits (`set_zoom` clamps to 0.1–10.0, src/lib.rs). */
export const ZOOM_MIN_PERCENT = 10;
export const ZOOM_MAX_PERCENT = 1000;

interface ViewState {
  pan: Pan;
  setPan: (pan: Pan) => void;
  /** Back to (0, 0). A no-op when already there, so nothing re-renders. */
  resetPan: () => void;
  /** Set the zoom to a percentage (12-07-2026: voice's "zoom to 150"). The
   *  road is registered by app/session/useCanvasActions while the editor is
   *  mounted, so it goes through the engine like the zoom buttons. Null with
   *  no editor. Returns false when it can't (Batch keeps its own zoom). */
  zoomTo: ((percent: number) => boolean) | null;
}

export const useViewStore = create<ViewState>()((set) => ({
  pan: HOME,
  setPan: (pan) => set({ pan }),
  resetPan: () => set((s) => (s.pan.x === 0 && s.pan.y === 0 ? s : { pan: HOME })),
  zoomTo: null,
}));
