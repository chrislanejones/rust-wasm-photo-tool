// Zoom in and Zoom out: the app-wide view commands.
//
// One definition, three surfaces: the top bar's Zoom group, the compact canvas
// menu's App-wide row and the long-standing (fallback) canvas menu's App-wide
// row. Each keeps its own `run` (the top bar's props, the menus'
// CanvasMenuCommands). Not in the command palette.
//
// The KEY BINDING is not here: Alt+= and Alt+- are bound once, in
// app/useKeyboardShortcuts.ts (by `e.code`, Equal and Minus). `shortcut` is the
// hint the surfaces print, and registry.test.ts checks that pressing it
// reaches that binding.
import { ZoomIn, ZoomOut } from "lucide-react";
import { defineFeature } from "@/features/registry/defineFeature";

/** The view's zoom range (1 = 100%): the buttons disable at each end. */
export const ZOOM_LIMITS = { min: 0.25, max: 4 } as const;

export const zoomInFeature = defineFeature({
  id: "view.zoom-in",
  label: "Zoom in",
  icon: ZoomIn,
  shortcut: "Alt+=",
  placement: { contextMenu: {}, toolbar: true },
});

export const zoomOutFeature = defineFeature({
  id: "view.zoom-out",
  label: "Zoom out",
  icon: ZoomOut,
  shortcut: "Alt+-",
  placement: { contextMenu: {}, toolbar: true },
});
