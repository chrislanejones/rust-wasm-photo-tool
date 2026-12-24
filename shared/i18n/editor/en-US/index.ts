// The editor's words, in the language they are written in. Every other
// dictionary is checked against this one.
import { account } from "./account";
import { chrome } from "./chrome";
import { settings } from "./settings";
import { toasts } from "./toasts";

export const editorEnUS = { ...settings, ...account, ...chrome, ...toasts } as const;
export type EditorDictionary = typeof editorEnUS;
