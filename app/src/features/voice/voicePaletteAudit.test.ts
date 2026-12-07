// docs/19 2d: every palette command can be reached by voice.
//
// Walks the REAL palette (every entry commands.ts builds) and says each one's
// own label to the matcher. The label must name that command and nothing else:
// the palette entry itself, or the starter-table action that runs it. A label
// that names two commands, or none, is a command voice can't reach. The fix is
// a phrase added to the tables, never a looser matcher.
import { describe, expect, it } from "vitest";
import { buildPaletteCommands } from "@/features/commandPalette";
import { matchVoiceCommand, type VoiceAction } from "./matchVoiceCommand";

/** The starter-table actions that run a palette entry (VoiceHost `run`). The
 *  panels show rather than toggle, and grid/rulers set rather than flip, but
 *  each lands on the same command. */
const ACTION_RUNS: Partial<Record<VoiceAction, string>> = {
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

const palette = (grid: boolean) =>
  buildPaletteCommands({
    photoCount: 3,
    onlineFeatures: true,
    prefs: { rulers: grid, grid, theme: "system", set: () => {} },
    actions: { undo: () => {}, redo: () => {} },
    promptRoute: () => {},
  });

/** What the label reaches, as a palette id (or what went wrong). */
function reaches(label: string, all: ReturnType<typeof palette>): string {
  const m = matchVoiceCommand(label, all);
  if (!m) return "nothing";
  if (m.kind === "palette") return m.id;
  if (m.kind === "action") return ACTION_RUNS[m.action] ?? `action:${m.action}`;
  return m.kind;
}

describe("2d. every palette command is reachable by its own label", () => {
  // Both states of the label-flipping entries (Show Grid / Hide Grid).
  for (const grid of [false, true]) {
    const all = palette(grid);
    it.each(all.map((c) => [c.label, c.id] as const))(`grid ${grid ? "on" : "off"}: "%s" reaches %s`, (label, id) => {
      expect(reaches(label, all)).toBe(id);
    });
  }
});
