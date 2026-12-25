// OpenRaster (.ora): the cheap part every routing gate imports, as
// psd/format.ts is for PSD. How a .ora is recognized, the error whose words
// the toasts show, and the limits. The codec (codec.ts) and JSZip load only
// when a .ora is really opened or saved.
import { FileError, type FileMessage } from "@/lib/fileMessage";
import { PSD_MAX_LAYERS, PSD_MAX_SIDE, PSD_MEMORY_CAP } from "@/lib/psd/format";

export const ORA_EXTENSION = ".ora";
/** The `mimetype` entry every .ora starts with, and what the Download writes. */
export const ORA_MIME = "image/openraster";

/** Is this file an OpenRaster? By extension, or by its registered type. A
 *  desktop drop usually has no type at all, and the codec checks the
 *  `mimetype` entry, so a misnamed file is refused there. */
export function isOraFile(f: { name: string; type?: string }): boolean {
  return /\.ora$/i.test(f.name) || (f.type ?? "").toLowerCase() === ORA_MIME;
}

/** A refusal written for the person: the toast shows its words (`errorText`). */
export class OraError extends FileError {
  constructor(said: FileMessage | string) {
    super(said);
    this.name = "OraError";
  }
}

/** The same caps as PSD and .ihorse: a .ora is the same planes in a zip. */
export const ORA_MAX_SIDE = PSD_MAX_SIDE;
export const ORA_MAX_LAYERS = PSD_MAX_LAYERS;
export const ORA_MEMORY_CAP = PSD_MEMORY_CAP;
