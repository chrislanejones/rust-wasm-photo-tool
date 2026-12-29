// Spanish, in the same files as en-US. Drafted from shared/i18n/GLOSSARY.md.
// The app loads it only for a person who reads it (app/src/lib/i18n.ts).
import type { Overlay } from "../../t";
import type { EditorDictionary } from "../en-US";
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

/** What Voice hears (ADR-126). Beside the dictionary: nothing shows it. */
export { voiceWords } from "./voiceWords";

/** Has a native speaker read it? */
export const reviewed = false;

export const editorES = { ...settings, ...account, ...chrome, ...toasts, ...tools, ...text, ...canvas, ...gallery, ...commands, ...files, ...voice } satisfies Overlay<EditorDictionary>;
