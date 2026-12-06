// Undo and Redo: the app-wide history commands.
//
// One definition, five surfaces: the command palette, the compact canvas
// menu's App-wide row, the long-standing canvas menu, the top bar and the
// status bar's rotating hints. Each still owns its own layout and its own
// `run` (the palette's goes through ctx.actions, the menus' through
// CanvasMenuCommands, the top bar's through props), so nothing here reaches
// past the worker, document or undo contracts.
//
// The KEY BINDING is not here and must not move here: Ctrl+Z / Ctrl+Shift+Z
// (and Ctrl+Y) are bound once, in app/useKeyboardShortcuts.ts, behind the
// photo-switch guard. `shortcut` is the hint the surfaces print, and
// registry.test.ts checks that pressing it reaches that binding.
import { Redo2, Undo2 } from "lucide-react";
import { defineFeature } from "@/features/registry/defineFeature";

export const undoFeature = defineFeature({
  id: "action.undo",
  label: "Undo",
  icon: Undo2,
  shortcut: "Ctrl+Z",
  placement: {
    commandPalette: { group: "actions", keywords: ["revert", "back"] },
    contextMenu: {},
    toolbar: true,
  },
  // "Undo twice": the same undo, pressed up to ten times. Plain "undo" is in
  // the voice feature's starter table (matchVoiceCommand.ts).
  voice: {
    aliases: ["undo {n}", "undo {n} steps", "undo last {n}", "go back {n}"],
    param: { unit: "count", min: 1, max: 10 },
  },
});

export const redoFeature = defineFeature({
  id: "action.redo",
  label: "Redo",
  icon: Redo2,
  shortcut: "Ctrl+Shift+Z",
  placement: {
    commandPalette: { group: "actions", keywords: ["forward", "again"] },
    contextMenu: {},
    toolbar: true,
  },
  voice: {
    aliases: ["redo {n}", "redo {n} steps"],
    param: { unit: "count", min: 1, max: 10 },
  },
});
