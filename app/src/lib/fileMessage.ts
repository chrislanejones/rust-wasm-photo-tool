// What a file reader or writer says to the person, as a dictionary key and its
// variables instead of a finished sentence.
//
// The readers run where there is no language (the PSD codec in a Web Worker),
// so they never call `t`. The key and variables cross to the main thread as
// plain data, and lib/fileText.ts turns them into the reader's language when
// they are shown. This module is safe in a worker: it knows only English, for
// `error.message`, which logs and tests read.
import { files } from "../../../shared/i18n/editor/en-US/files";
import { formatNumber } from "../../../shared/i18n/format";
import { createTranslate, type MessageArgs } from "../../../shared/i18n/t";

type Files = typeof files;
export type FileKey = keyof Files;

/** A variable: text or a number as it is, a number to group ("16,384"),
 *  another message, or a list of messages joined with commas. */
type FileVar = string | number | { group: number } | FileMessage | FileMessage[];

export interface FileMessage {
  key: FileKey;
  vars?: Readonly<Record<string, FileVar>>;
}

type FileArgs<K extends FileKey> =
  MessageArgs<Files[K]> extends [] ? [] : [vars: { [N in keyof MessageArgs<Files[K]>[0]]: FileVar }];

export function fileMessage<K extends FileKey>(key: K, ...args: FileArgs<K>): FileMessage {
  return args[0] ? { key, vars: args[0] } : { key };
}

/** The message through one language's `t` and number format. A plain string is
 *  somebody else's words (a plugin's note, the engine's error): shown as it is. */
export function renderFileMessage(
  said: FileMessage | string,
  t: (key: FileKey, vars: Record<string, string | number>) => string,
  group: (value: number) => string,
): string {
  if (typeof said === "string") return said;
  const text = (v: FileVar): string | number => {
    if (typeof v !== "object") return v;
    if (Array.isArray(v)) return v.map((m) => renderFileMessage(m, t, group)).join(", ");
    return "group" in v ? group(v.group) : renderFileMessage(v, t, group);
  };
  return t(said.key, Object.fromEntries(Object.entries(said.vars ?? {}).map(([name, v]) => [name, text(v)])));
}

const english = createTranslate("en-US", files) as Parameters<typeof renderFileMessage>[1];

export const englishFileText = (said: FileMessage | string): string =>
  renderFileMessage(said, english, (v) => formatNumber("en-US", v));

/** A refusal written for the person. `message` is its English; what a toast
 *  shows is `errorText(err)` (lib/fileText.ts). */
export class FileError extends Error {
  readonly said: FileMessage | string;
  constructor(said: FileMessage | string) {
    super(englishFileText(said));
    this.name = "FileError";
    this.said = said;
  }
}
