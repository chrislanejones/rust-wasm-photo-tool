// Only what British English says differently; every other key falls back to
// en-US. The tests refuse an entry that changes nothing, and an American
// spelling in en-US that has no entry here.
import type { Overlay } from "../t";
import type { EditorDictionary } from "./en-US";

export const editorEnGB = {
  // Settings
  "settings.appearance.motion.body":
    "Minimise animations — panel slides, fades and transitions — for a calmer, faster interface. Helpful if motion bothers you.",
  "settings.rulers.color": "Colour",
  "settings.security.online.body":
    "Off (the default): your photos stay in this tab. Editing and exporting run on your machine, and your photos and edits save in this browser. On adds the features that need a server. Settings sync and saved colours have their own rules, listed below. The New dialog has the same switch.",
  "settings.security.covers.note":
    "Off, those are greyed out and nothing uploads. On-device tools like Magic Eraser work either way, and deleting something you already uploaded still works.",

  // Shared, and its trash
  "account.shared.toast.trashed": "Moved to the bin",
  "account.shared.confirm.trashTitle": "Move this share link to the bin?",
  "account.shared.confirm.trashBody":
    "The link stops working for everyone right away. You can restore it from the Bin below until it is removed for good; until then it still counts towards your storage. Your own copy in the editor is not touched.",
  "account.shared.confirm.trash": "Move to bin",
  "account.shared.trash.emptied": "Bin emptied",
  "account.trash.title": "Bin",
  "account.trash.empty": "Empty bin",
  "account.trash.none": "Bin is empty.",
  "account.trash.list": "Items in the bin",
  "account.trash.confirm.title": "Empty the bin?",

  // Export, Connections
  "account.export.export.body":
    "Export the full project — every layer, with its mask and Colour Overlay — to OpenRaster (.ora), an open, layered format that opens in Krita, GIMP, and other editors. Text and shapes become pixels in the file and stay editable here.",
  "account.connections.can.body":
    "See your usage, shares, palette, recent text styles, export recipes, backup totals and Transfer inbox. Manage your shares and palette, save recipes, and send an image to your inbox. Deleting a share moves it to the bin.",

  // Toasts
  "toast.color.copyFailed": "Couldn't copy the colour.",
} as const satisfies Overlay<EditorDictionary>;
