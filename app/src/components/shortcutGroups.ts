// The keyboard-shortcut reference table, as data.
//
// Split out of ShortcutModal.tsx so the component file exports only a component
// — `react-refresh/only-export-components` flags the mixed module, and the rule
// is right: a constant shared between a component and a test wants its own file.
//
// The tool-groups section is DERIVED from the five-group registry rather than
// written by hand. It used to be its own copy of the tool table and drifted,
// silently omitting Select for three releases after the `S` binding was
// removed. `toolSurfaces.contract.test.ts` now fails if that recurs.
import { t } from "@/lib/i18n";
import { TOOL_GROUPS } from "@/features/tools/toolGroups";

export interface ShortcutEntry {
  keys: string[];
  action: string;
  /** The keys on a Mac, when they are not just `keys` in Mac symbols — a
   *  browser binding the app does not own (Back is ⌘← there, not ⌥←). */
  macKeys?: string[];
}

/** The table, in the person's language. A function: a constant would keep the
 *  language the tab opened in. */
export const shortcutGroups = (): { title: string; shortcuts: ShortcutEntry[] }[] => [
  {
    title: t("commands.shortcuts.groups"),
    // DERIVED from the five-group registry, not hand-written. This list used to
    // be its own copy of the tool table and drifted: it silently omitted Select
    // for three releases after `S` was removed. Generating it means a group
    // that gains, loses or changes a key updates here for free.
    //
    // Sub-tools are deliberately absent: 33 of them have no bare-key bindings
    // (palette and click only), so there is nothing here to list for them and
    // no way for this table to fall behind one.
    shortcuts: TOOL_GROUPS.map((g) => ({
      keys: [g.shortcutKey],
      action: g.label,
    })),
  },
  {
    title: t("commands.shortcuts.nav"),
    shortcuts: [
      { keys: [t("commands.shortcuts.key.space")], action: t("commands.shortcuts.nav.pan") },
      { keys: ["H"], action: t("commands.shortcuts.nav.panToggle") },
      { keys: ["PgUp"], action: t("commands.shortcuts.nav.previousPhoto") },
      { keys: ["PgDn"], action: t("commands.shortcuts.nav.nextPhoto") },
      // Not an app binding: the browser's own Back / Forward. Every tool you
      // pick writes the address (`#/create/brush`, …), so Back steps through
      // the tools you used. Listed because it works and nothing said so. A
      // Mac browser's Back is ⌘← (⌥← moves by a word), hence `macKeys`.
      { keys: ["Alt", "←"], macKeys: ["Cmd", "←"], action: t("commands.shortcuts.nav.previousTool") },
      { keys: ["Alt", "→"], macKeys: ["Cmd", "→"], action: t("commands.shortcuts.nav.nextTool") },
    ],
  },
  {
    title: t("commands.shortcuts.panels"),
    shortcuts: [
      { keys: ["Alt", ","], action: t("commands.shortcuts.panels.commandPalette") },
      { keys: ["Alt", "N"], action: t("commands.shortcuts.panels.toggleNew") },
      { keys: ["Alt", "T"], action: t("commands.shortcuts.panels.toggleTools") },
      { keys: ["Alt", "G"], action: t("commands.shortcuts.panels.toggleGallery") },
      { keys: ["Alt", "R"], action: t("commands.shortcuts.panels.toggleReview") },
      { keys: ["Alt", "C"], action: t("commands.shortcuts.panels.compare") },
      { keys: ["Alt", "M"], action: t("commands.shortcuts.panels.voiceCommand") },
      { keys: ["Alt", "/"], action: t("commands.shortcuts.panels.help") },
    ],
  },
  {
    title: t("commands.shortcuts.edit"),
    shortcuts: [
      { keys: ["Ctrl", "Z"], action: t("commands.shortcuts.edit.undo") },
      { keys: ["Ctrl", "Shift", "Z"], action: t("commands.shortcuts.edit.redo") },
      { keys: ["Ctrl", "Y"], action: t("commands.shortcuts.edit.redo") },
      { keys: ["Ctrl", "C"], action: t("commands.shortcuts.edit.copySelection") },
      { keys: ["Ctrl", "Shift", "C"], action: t("commands.shortcuts.edit.copyToClipboard") },
      { keys: ["Ctrl", "S"], action: t("commands.shortcuts.edit.saveProject") },
      { keys: ["Ctrl", "Shift", "S"], action: t("commands.shortcuts.edit.saveProjectAs") },
      { keys: ["Ctrl", "O"], action: t("commands.shortcuts.edit.openProject") },
      { keys: ["Alt", "D"], action: t("commands.shortcuts.edit.deleteAllImages") },
      { keys: ["Ctrl", "Alt", "C"], action: t("commands.shortcuts.edit.copyLook") },
      { keys: ["Ctrl", "Alt", "V"], action: t("commands.shortcuts.edit.pasteLookToSelected") },
    ],
  },
  {
    // Bound in useKeyboardShortcuts. Ctrl+J only claims the key while there is
    // a selection, so the browser keeps its own Ctrl+J otherwise.
    title: t("commands.shortcuts.layers"),
    shortcuts: [
      { keys: ["Ctrl", "M"], action: t("commands.shortcuts.layers.toggleMoveLayer") },
      { keys: ["Ctrl", "J"], action: t("commands.shortcuts.layers.newLayerViaCopy") },
      { keys: ["Ctrl", "Shift", "J"], action: t("commands.shortcuts.layers.newLayerViaCut") },
      { keys: ["Ctrl", "Shift", "]"], action: t("commands.shortcuts.layers.layerToFront") },
      { keys: ["Ctrl", "Shift", "["], action: t("commands.shortcuts.layers.layerToBack") },
    ],
  },
  {
    // With a shape SELECTED. Brackets were the natural chord and every one
    // is taken (brush size, layer front/back), so shapes take the arrows.
    title: t("commands.shortcuts.shapes"),
    shortcuts: [
      { keys: ["V"], action: t("commands.shortcuts.shapes.selectObjects") },
      { keys: ["Ctrl", "Shift", "↑"], action: t("commands.shortcuts.shapes.bringShapeForward") },
      { keys: ["Ctrl", "Shift", "↓"], action: t("commands.shortcuts.shapes.sendShapeBackward") },
      { keys: ["Ctrl", "Shift", "Alt", "↑"], action: t("commands.shortcuts.shapes.bringShapeToFront") },
      { keys: ["Ctrl", "Shift", "Alt", "↓"], action: t("commands.shortcuts.shapes.sendShapeToBack") },
    ],
  },
  {
    title: t("commands.shortcuts.transform"),
    shortcuts: [
      { keys: ["Alt", "F"], action: t("commands.shortcuts.transform.flipHorizontal") },
      { keys: ["Alt", "V"], action: t("commands.shortcuts.transform.flipVertical") },
      { keys: ["Alt", "S"], action: t("commands.shortcuts.transform.openSettings") },
    ],
  },
  {
    // The bracket keys were filed under "Stamps (Clone)" and read as a
    // clone-only binding. They are not: `adjustBrushSize` covers Paint's brush,
    // its blur brush, its eraser, the Eraser tool's two canvas-brush modes, the
    // emoji stamp and the clone/redaction stamp — every brush that draws a size
    // ring. Filed under their own heading so they can be found by someone
    // painting, not only by someone cloning.
    title: t("commands.shortcuts.brushSize"),
    shortcuts: [
      { keys: ["Ctrl", "["], action: t("commands.shortcuts.brushSize.decreaseBrushSize") },
      { keys: ["Ctrl", "]"], action: t("commands.shortcuts.brushSize.increaseBrushSize") },
    ],
  },
  {
    title: t("commands.shortcuts.clone"),
    shortcuts: [{ keys: ["Alt", t("commands.shortcuts.key.click")], action: t("commands.shortcuts.clone.setSourcePoint") }],
  },
  {
    title: t("commands.shortcuts.view"),
    shortcuts: [
      { keys: ["Alt", t("commands.shortcuts.key.scroll")], action: t("commands.shortcuts.view.zoom") },
      { keys: ["Alt", "="], action: t("commands.shortcuts.view.zoomIn") },
      { keys: ["Alt", "-"], action: t("commands.shortcuts.view.zoomOut") },
      { keys: ["Alt", "0"], action: t("commands.shortcuts.view.reset") },
    ],
  },
  {
    title: t("commands.shortcuts.export"),
    shortcuts: [
      { keys: ["Alt", "E"], action: t("commands.shortcuts.export.open") },
      { keys: ["Alt", "Shift", "E"], action: t("commands.shortcuts.export.all") },
    ],
  },
  {
    // Always shown — the Diagnostics Window is open to everyone.
    title: t("commands.shortcuts.dev"),
    shortcuts: [
      { keys: ["Alt", "Delete"], action: t("commands.shortcuts.dev.toggleDiagnosticsWindow") },
      // Bound in useKeyboardShortcuts as Ctrl/Cmd + Backslash. It was an
      // undocumented easter egg; listing it costs the surprise once and stops
      // it being a key combination nothing in the app admits exists.
      { keys: ["Ctrl", "\\"], action: t("commands.shortcuts.dev.celebration") },
    ],
  },
];

