// Public surface of the command-palette feature (repo-boundaries: other
// code imports from HERE, not from the feature's internals).
export { CommandPalette } from "./CommandPalette";
export { setPaletteActions } from "./paletteActions";
// Voice commands (features/voice) run the palette's own entries, so spoken
// "export" and Alt+, → Export are one road.
export { buildPaletteCommands } from "./commands";
export { usePaletteActionsStore } from "./paletteActions";
