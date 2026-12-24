// Open a .ora as a NEW gallery photo with its layers, masks and Color
// Overlays: the codec reads it to a LayeredDocument, and the shared layered
// funnel (importLayeredAsNewPhoto) adds the photo and restores the stack, with
// the gallery-full and race guards PSD has. A drop, Browse Files, the New
// dialog and Settings → Import / Export all land here.
import type { ImageHorseTool } from "stamp_tool";
import { toast } from "sonner";
import { errorText } from "@/lib/fileText";
import { t } from "@/lib/i18n";
import type { AddPhotoOutcome } from "@/lib/addPhotosResult";
import { isSuperseded } from "@/lib/engine/superseded";
import { decodePng } from "@/lib/layered/bridge";
import {
  assertCanImportLayered,
  importLayeredAsNewPhoto,
  LayeredImportError,
  type AddPhotosFn,
  type LayeredImportResult,
} from "@/lib/layered/importAsNewPhoto";
import { decodeOra } from "./codec";
import { OraError } from "./format";

export interface OpenOraResult extends LayeredImportResult {
  name: string;
}

/** Open `file` as a new photo. Throws `OraError` / `LayeredImportError` with
 *  a message written for the person, anything else for a failure they can't act on. */
export async function openOraAsNewPhoto(
  file: File,
  toolRef: { current: ImageHorseTool | null },
  addPhotos: AddPhotosFn,
): Promise<OpenOraResult> {
  assertCanImportLayered(); // before the read: no point decoding a file that can't open
  const doc = await decodeOra(file, decodePng);
  const name = file.name.replace(/\.ora$/i, "") || "OpenRaster file";
  return { ...(await importLayeredAsNewPhoto(doc, name, toolRef, addPhotos)), name };
}

/** The message for a failed open: ours as written, the rest generic. */
export function oraOpenErrorMessage(err: unknown, file: File): string {
  if (err instanceof OraError || err instanceof LayeredImportError) return errorText(err);
  if (isSuperseded(err)) return t("files.open.busy");
  return t("toast.import.openFailed", { name: file.name });
}

interface OraOpenDeps {
  stampToolRef: { current: ImageHorseTool | null };
  flushToCanvas: () => void;
  syncState: () => void;
  /** The add-images step, NOT the funnel that routes .ora files (no loop). */
  addImages: AddPhotosFn;
}

/** Open one .ora with its toast. Never throws: the outcome says what
 *  happened, as the add funnel's outcomes do. */
export async function openOraWithToast(file: File, deps: OraOpenDeps): Promise<AddPhotoOutcome> {
  try {
    const r = await openOraAsNewPhoto(file, deps.stampToolRef, deps.addImages);
    deps.flushToCanvas();
    deps.syncState();
    toast.success(t("toast.layered.opened", { name: r.name, count: r.layers }), {
      description: r.notes.length ? r.notes.join(" ") : undefined,
      duration: r.notes.length ? 10000 : undefined,
    });
    return r.photoId ? { status: "added", photoId: r.photoId } : { status: "failed", message: "No photo id" };
  } catch (err) {
    const message = oraOpenErrorMessage(err, file);
    console.error("Open .ora failed:", err);
    toast.error(t("toast.ora.openFailed", { message }));
    return { status: "failed", message };
  }
}
