// The editor's words, in the language they are written in. Every other
// dictionary is checked against this one.
import { account } from "./account";
import { canvas } from "./canvas";
import { chrome } from "./chrome";
import { commands } from "./commands";
import { files } from "./files";
import { gallery } from "./gallery";
import { settings } from "./settings";
import { text } from "./text";
import { toasts } from "./toasts";
import { tools } from "./tools";
import { voice } from "./voice";

/** By file, so the tests can find a key that is in two of them. */
export const editorParts = { settings, account, chrome, toasts, tools, text, canvas, gallery, commands, files, voice };

export const editorEnUS = { ...settings, ...account, ...chrome, ...toasts, ...tools, ...text, ...canvas, ...gallery, ...commands, ...files, ...voice } as const;
export type EditorDictionary = typeof editorEnUS;
