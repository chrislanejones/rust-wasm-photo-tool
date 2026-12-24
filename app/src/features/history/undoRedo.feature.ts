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
// photo-switch guard. `shortcut` is the hint the surfaces print, `boundTo`
// names the handler it reaches, and registry.test.ts presses the one and
// expects the other.
import { Redo2, Undo2 } from "lucide-react";
import { defineFeature } from "@/features/registry/defineFeature";
import { t } from "@/lib/i18n";

export const undoFeature = defineFeature({
  id: "action.undo",
  get label() {
    return t("canvas.command.undo");
  },
  icon: Undo2,
  shortcut: "Ctrl+Z",
  boundTo: "onUndo",
  placement: {
    commandPalette: { group: "actions", keywords: ["revert", "back"] },
    contextMenu: {},
    toolbar: true,
  },
});

export const redoFeature = defineFeature({
  id: "action.redo",
  get label() {
    return t("canvas.command.redo");
  },
  icon: Redo2,
  shortcut: "Ctrl+Shift+Z",
  boundTo: "onRedo",
  placement: {
    commandPalette: { group: "actions", keywords: ["forward", "again"] },
    contextMenu: {},
    toolbar: true,
  },
});
