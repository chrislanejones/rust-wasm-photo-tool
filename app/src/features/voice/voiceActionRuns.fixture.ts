// Tests only.
import type { VoiceAction } from "./matchVoiceCommand";

/** The starter-table actions that run a palette entry (VoiceHost `run`). The
 *  panels show rather than toggle, and grid/rulers set rather than flip, but
 *  each lands on the same command. */
export const ACTION_RUNS: Partial<Record<VoiceAction, string>> = {
  undo: "action.undo",
  redo: "action.redo",
  new: "action.new",
  export: "action.export",
  settings: "settings.open",
  "theme-dark": "settings.theme-dark",
  "theme-light": "settings.theme-light",
  "grid-show": "settings.toggle-grid",
  "grid-hide": "settings.toggle-grid",
  "rulers-show": "settings.toggle-rulers",
  "rulers-hide": "settings.toggle-rulers",
  "panel-tools": "action.toggle-tools",
  "panel-gallery": "action.toggle-gallery",
  "panel-review": "action.toggle-history",
};
