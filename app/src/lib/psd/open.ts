// Open a .psd as a NEW gallery photo with its layers. The codec reads it
// (loaded on first use, with ag-psd); the shared layered funnel adds the
// photo and restores the stack, with the gallery-full and race guards.
import type { ImageHorseTool } from "stamp_tool";
import { toast } from "sonner";
import type { AddPhotoOutcome } from "@/lib/addPhotosResult";
import { isSuperseded } from "@/lib/engine/superseded";
import {
  assertCanImportLayered,
  importLayeredAsNewPhoto,
  LayeredImportError,
  type AddPhotosFn,
  type LayeredImportResult,
} from "@/lib/layered/importAsNewPhoto";
import { PsdError } from "./format";

interface OpenPsdResult extends LayeredImportResult {
  name: string;
}

async function openPsdAsNewPhoto(
  file: File,
  toolRef: { current: ImageHorseTool | null },
  addPhotos: AddPhotosFn,
): Promise<OpenPsdResult> {
  assertCanImportLayered(); // before the read: no point decoding a file that can't open
  const { readPsdDocument } = await import("./codec");
  const doc = await readPsdDocument(new Uint8Array(await file.arrayBuffer()));
  const name = file.name.replace(/\.psd$/i, "") || "Photoshop file";
  return { ...(await importLayeredAsNewPhoto(doc, name, toolRef, addPhotos)), name };
}

/** The toast's message for a failed open: ours as written, the rest generic. */
function psdOpenErrorMessage(err: unknown, file: File): string {
  if (err instanceof PsdError || err instanceof LayeredImportError) return err.message;
  if (isSuperseded(err)) return "Another photo was loading at the same time.";
  return `Couldn't open ${file.name}.`;
}

interface PsdOpenDeps {
  stampToolRef: { current: ImageHorseTool | null };
  flushToCanvas: () => void;
  syncState: () => void;
  /** The add-images step, NOT the funnel that routes .psd files (no loop). */
  addImages: AddPhotosFn;
}

/** Open one .psd with its toast. Never throws: the outcome says what
 *  happened, as the add funnel's outcomes do. */
export async function openPsdWithToast(file: File, deps: PsdOpenDeps): Promise<AddPhotoOutcome> {
  try {
    const r = await openPsdAsNewPhoto(file, deps.stampToolRef, deps.addImages);
    deps.flushToCanvas();
    deps.syncState();
    toast.success(`Opened ${r.name}: ${r.layers} layer${r.layers === 1 ? "" : "s"}`, {
      description: r.notes.length ? r.notes.join(" ") : undefined,
      duration: r.notes.length ? 10000 : undefined,
    });
    return r.photoId ? { status: "added", photoId: r.photoId } : { status: "failed", message: "No photo id" };
  } catch (err) {
    const message = psdOpenErrorMessage(err, file);
    console.error("Open .psd failed:", err);
    toast.error(`Couldn't open that PSD. ${message}`);
    return { status: "failed", message };
  }
}
