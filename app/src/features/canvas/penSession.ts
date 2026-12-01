// The Pen's in-progress path, as seen from OUTSIDE PenOverlay.
//
// The anchors of a path being drawn are local React state in PenOverlay until
// `finish()` commits them — no engine op, no history step (see the overlay's
// own notes). The canvas context menu needs two things from that state: whether
// a path is in progress at all (so idle shows no path actions), and a way to
// end it the same way Enter / Escape already do. This store is that window and
// nothing more: the overlay PUBLISHES here, and `finish` is the overlay's own
// function, so the menu cannot end a path any way the keyboard can't.
//
// Not persisted, and holds no geometry. When the overlay unmounts (leaving the
// Pen) it clears itself, so a stale `finish` can never be called.
import { create } from "zustand";

/** How a path ends — the overlay's own modes, unchanged. */
export type PenFinishMode = "commit-close" | "commit-open" | "cancel";

export interface PenSessionState {
  /** Anchors down on the path in progress (new or re-opened). 0 = idle. */
  anchorCount: number;
  /** A COMMITTED path was re-opened for editing, rather than a new one drawn. */
  editing: boolean;
  /** The overlay's `finish`, or null while no overlay is mounted. */
  finish: ((mode: PenFinishMode, keepSelection?: boolean) => void) | null;
  publish: (s: { anchorCount: number; editing: boolean }) => void;
  setFinish: (fn: PenSessionState["finish"]) => void;
}

export const usePenSession = create<PenSessionState>()((set) => ({
  anchorCount: 0,
  editing: false,
  finish: null,
  publish: ({ anchorCount, editing }) => set({ anchorCount, editing }),
  setFinish: (finish) =>
    set(finish ? { finish } : { finish: null, anchorCount: 0, editing: false }),
}));
