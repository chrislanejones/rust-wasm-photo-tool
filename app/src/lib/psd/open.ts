// Open a .psd (or .psb) as a NEW gallery photo with its layers. The codec
// reads it in the PSD worker (loaded on first use, with ag-psd); the shared
// layered funnel adds the photo and restores the stack, with the gallery-full
// and race guards.
import type { ImageHorseTool } from "stamp_tool";
import { toast } from "sonner";
import { errorText } from "@/lib/fileText";
import { t } from "@/lib/i18n";
import type { AddPhotoOutcome } from "@/lib/addPhotosResult";
import { isSuperseded } from "@/lib/engine/superseded";
import {
  assertCanImportLayered,
  importLayeredAsNewPhoto,
  LayeredImportError,
  type AddPhotosFn,
  type LayeredImportResult,
} from "@/lib/layered/importAsNewPhoto";
import type { LayeredDocument } from "@/lib/layered/document";
import { PsdError } from "./format";

interface OpenPsdResult extends LayeredImportResult {
  name: string;
  /** The file's own merged image, kept only when the open changed how the
   *  picture looks (`changedLook`), for "Open as Photoshop shows it". */
  merged: Pick<LayeredDocument, "width" | "height" | "composite"> | null;
}

async function openPsdAsNewPhoto(
  file: File,
  toolRef: { current: ImageHorseTool | null },
  addPhotos: AddPhotosFn,
): Promise<OpenPsdResult> {
  assertCanImportLayered(); // before the read: no point decoding a file that can't open
  // In the PSD worker when there is one (Night 2), else on this thread.
  const { readPsdFile } = await import("./worker");
  const doc = await readPsdFile(file);
  const name = file.name.replace(/\.ps[db]$/i, "") || "Photoshop file";
  const merged =
    doc.changedLook && doc.composite ? { width: doc.width, height: doc.height, composite: doc.composite } : null;
  return { ...(await importLayeredAsNewPhoto(doc, name, toolRef, addPhotos)), name, merged };
}

/** The file's merged image as one layer: what Photoshop shows, which the
 *  layered open could not rebuild (a blend mode, a layer style...). */
function mergedAsDocument(m: NonNullable<OpenPsdResult["merged"]>): LayeredDocument {
  return {
    width: m.width,
    height: m.height,
    layers: [{ name: "As Photoshop shows it", visible: true, opacity: 1, rgba: m.composite! }],
    activeIndex: 0,
    composite: m.composite,
    notes: [],
  };
}

/** The toast's message for a failed open: ours as written, the rest generic. */
function psdOpenErrorMessage(err: unknown, file: File): string {
  if (err instanceof PsdError || err instanceof LayeredImportError) return errorText(err);
  if (isSuperseded(err)) return t("files.open.busy");
  return t("toast.import.openFailed", { name: file.name });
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
    const merged = r.merged;
    toast.success(t("toast.layered.opened", { name: r.name, count: r.layers }), {
      description: r.notes.length ? r.notes.join(" ") : undefined,
      duration: merged ? 20000 : r.notes.length ? 10000 : undefined,
      // When the layers can't look the way Photoshop shows them, offer the
      // file's own picture as a second photo, one layer (Night 2). The open
      // above is kept either way: the layers are still worth having.
      action: merged
        ? { label: t("toast.psd.openMerged"), onClick: () => void openMergedWithToast(r.name, merged, deps) }
        : undefined,
    });
    return r.photoId ? { status: "added", photoId: r.photoId } : { status: "failed", message: "No photo id" };
  } catch (err) {
    const message = psdOpenErrorMessage(err, file);
    console.error("Open .psd failed:", err);
    toast.error(t("toast.psd.openFailed", { message }));
    return { status: "failed", message };
  }
}

/** "Open as Photoshop shows it": the merged image as a new one-layer photo. */
async function openMergedWithToast(
  name: string,
  merged: NonNullable<OpenPsdResult["merged"]>,
  deps: PsdOpenDeps,
): Promise<void> {
  try {
    await importLayeredAsNewPhoto(mergedAsDocument(merged), `${name} (as in Photoshop)`, deps.stampToolRef, deps.addImages);
    deps.flushToCanvas();
    deps.syncState();
    toast.success(t("toast.psd.mergedOpened", { name }));
  } catch (err) {
    console.error("Open .psd merged image failed:", err);
    toast.error(
      err instanceof LayeredImportError
        ? t("toast.psd.mergedFailedWhy", { message: errorText(err) })
        : isSuperseded(err)
          ? t("toast.psd.mergedBusy")
          : t("toast.psd.mergedFailed"),
    );
  }
}
