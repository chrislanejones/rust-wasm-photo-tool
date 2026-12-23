// Only what British English says differently; every other key falls back to
// en-US. The tests refuse an entry that changes nothing, and an American
// spelling in en-US that has no entry here.
import type { Overlay } from "../t";
import type { EditorDictionary } from "./en-US";

export const editorEnGB = {} satisfies Overlay<EditorDictionary>;
