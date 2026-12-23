// Settings: the window itself, General, Appearance, Layers and Canvas,
// Rulers & Grids, Security, Sync.

export const settings = {
  "settings.general.history.title": "Undo history",
  "settings.general.history.body":
    "How many undo steps the editor keeps. Higher = more undo, but more memory. Applied to the WASM engine on Apply (trims immediately if lowered).",
  "settings.general.history.depth": "History depth",
  "settings.general.history.steps": " steps",
  "settings.general.idle.title": "Idle screen",
  "settings.general.idle.body":
    "After this long with no activity, Image Horse dims to a “Continue” screen and pauses background work to save CPU. Your edits are kept.",
  "settings.general.idle.minutes": "{minutes} min",
  "settings.general.idle.never": "Never",
  "settings.general.return.title": "When you return",
  "settings.general.return.body":
    "After you close the tab and come back, reopen your last gallery right where you left off — or start with a clean upload. Either way your edits stay saved.",
  "settings.general.return.reopen": "Reopen last session",
  "settings.general.return.fresh": "Start fresh",
  "settings.general.language.title": "Language",
  "settings.general.language.body":
    "The language of the editor’s buttons and messages. Match browser follows this device’s own setting.",
  "settings.general.language.auto": "Match browser",
} as const;
