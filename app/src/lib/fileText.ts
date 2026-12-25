// lib/fileMessage.ts in the reader's language. Main thread only.
import { FileError, renderFileMessage, type FileMessage } from "@/lib/fileMessage";
import { formatNumber, t } from "@/lib/i18n";

export const fileText = (said: FileMessage | string): string =>
  renderFileMessage(said, t as Parameters<typeof renderFileMessage>[1], (v) => formatNumber(v));

/** What to show for a failure: a FileError in the reader's language, anything
 *  else by its own message. */
export const errorText = (err: Error): string => (err instanceof FileError ? fileText(err.said) : err.message);
