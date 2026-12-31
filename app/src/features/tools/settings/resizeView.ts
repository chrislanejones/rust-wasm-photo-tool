// Which quick values Resize & Compress shows when there is room for both: the
// circles over each track, or the one Scale × Quality grid.
//
// Outside the panel because the panel remounts on every new document revision
// (ToolsSidebar keys it), Apply included, and a choice of view must outlive
// that. Session only: it is never persisted, and Sliders is the default.
import { create } from "zustand";

export type ResizeView = "sliders" | "grid";

export const useResizeView = create<{ view: ResizeView; setView: (view: ResizeView) => void }>((set) => ({
  view: "sliders",
  setView: (view) => set({ view }),
}));
