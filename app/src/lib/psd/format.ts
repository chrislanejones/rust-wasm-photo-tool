// Photoshop PSD, built in (docs/22-Native-PSD-Plan.md, Night 1). This file is
// the cheap part every routing gate imports: how a .psd is recognized, the
// error type whose words the toasts show, and the limits. The codec itself
// (codec.ts) and ag-psd load only when a PSD is really opened or saved.

import { FileError, type FileMessage } from "@/lib/fileMessage";

export const PSD_EXTENSION = ".psd";
/** Photoshop's Large Document Format: the same file with wider fields, read
 *  by the same codec within the same limits (Night 2). Opened, never written. */
const PSB_EXTENSION = ".psb";
/** The registered type, and what the Download writes. */
export const PSD_MIME = "image/vnd.adobe.photoshop";
/** For file inputs' `accept`. Browsers disagree on a .psd's type, so the
 *  extension is listed too, and the gates below go by extension. */
export const PSD_ACCEPT = `${PSD_EXTENSION},${PSB_EXTENSION},${PSD_MIME}`;

/** Types browsers and OSes have been seen to give a .psd. */
const PSD_TYPES = new Set([
  PSD_MIME,
  "application/vnd.adobe.photoshop",
  "application/photoshop",
  "application/x-photoshop",
  "image/photoshop",
  "image/x-photoshop",
  "image/psd",
  "application/psd",
]);

/** Is this file a PSD (or a PSB)? By extension, or by a type a browser gives
 *  one. The type alone is not enough (a drop often has an empty one), and the
 *  bytes are checked by the codec ("8BPS"), so a misnamed file is refused there. */
export function isPsdFile(f: { name: string; type?: string }): boolean {
  return /\.ps[db]$/i.test(f.name) || PSD_TYPES.has((f.type ?? "").toLowerCase());
}

/** A refusal written for the person: the toast shows its words (`errorText`). */
export class PsdError extends FileError {
  constructor(said: FileMessage | string) {
    super(said);
    this.name = "PsdError";
  }
}

/** The same caps as .ihorse (ihorse/format.ts). */
export const PSD_MAX_SIDE = 16384;
export const PSD_MAX_LAYERS = 500;

/**
 * The memory cap, in bytes, applied twice: to the JS side of an open (what
 * ag-psd decodes plus the full-canvas planes the codec builds) and to the
 * engine side (the same planes again, in wasm memory). It is also the
 * decoder's own `totalMemoryLimit`. 1 GiB is where the plan starts the
 * discussion; it has not been measured on a phone yet.
 */
export const PSD_MEMORY_CAP = 1024 * 1024 * 1024;

// Written out: the workers read this file, and lib/format.ts brings in the
// dictionary.
const MB = 1_000_000;

/** Bytes as whole MB, rounded up, in decimal units (#204): the 1 GiB cap
 *  above reads "1,074" in English. A variable for a message that says "MB". */
export const wholeMB = (bytes: number) => ({ group: Math.ceil(bytes / MB) });
