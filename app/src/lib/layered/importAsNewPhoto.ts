// Open a layered file (PSD, OpenRaster, or a plugin format) as a NEW gallery
// photo with its layers restored. One funnel for every codec that reads to a
// LayeredDocument, so the guards below are written once.
//
// Two steps: (1) the file's flat picture becomes an ordinary new photo through
// `addPhotos`, with the canvas-artboard padding skipped so the canvas is
// exactly the file's size (`push_restored_layer` has no x/y offset, so any
// padding would misalign every restored layer); (2) once that photo is the
// live document, the real layer stack is rebuilt over it. Never overwrites
// the open photo: every import funnel adds rather than replaces.
import type { ImageHorseTool } from "stamp_tool";
import type { AddPhotosResult } from "@/lib/addPhotosResult";
import { getEngineDocument } from "@/lib/engineDocument";
import { engineWanted } from "@/lib/engineGate";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { compositeLayers, type LayeredDocument } from "./document";
import { encodePng, restoreLayeredDocument } from "./bridge";

/** useImageSession's add-images step, narrowed. Its result says whether the
 *  photo really went in: the gallery cap can refuse it. */
export type AddPhotosFn = (
  files: File[],
  opts?: { skipArtboard?: boolean },
) => Promise<unknown>;

export interface LayeredImportResult {
  /** The new gallery entry, when the add funnel reported one. */
  photoId?: string;
  layers: number;
  /** What the codec could not keep, for the toast. */
  notes: string[];
}

/** A refusal the person should read as it is (the toast shows its message). */
export class LayeredImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LayeredImportError";
  }
}

/** How long the new photo may take to reach the engine before the open gives up. */
const DOCUMENT_WAIT_MS = 60_000;

/**
 * Resolve once the ENGINE holds `photoId` (`documentPhotoId`, which moves when
 * a load has finished, not when it was asked for).
 *
 * WHY. The add funnel starts the new photo's engine load and does NOT wait for
 * it (`void loadImageFromPixels(...)` in useImageSession's addImages). A
 * restore sent before that load lands is overwritten by it: the file opened
 * with every layer, then showed only its flat picture. .ora and .ihorse
 * restores happen to await decodes between the add and the restore, which
 * hides the race; a PSD's layers are already decoded, so it hit it every time.
 */
function waitForDocument(photoId: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (useGalleryStore.getState().documentPhotoId === photoId) return resolve();
    const timer = window.setTimeout(() => {
      unsubscribe();
      reject(new LayeredImportError("The new photo didn't finish loading, so its layers weren't restored. Try again."));
    }, DOCUMENT_WAIT_MS);
    const unsubscribe = useGalleryStore.subscribe((s) => {
      if (s.documentPhotoId !== photoId) return;
      window.clearTimeout(timer);
      unsubscribe();
      resolve();
    });
  });
}

/**
 * Refuse a layered open where it cannot finish. A phone-width window never
 * loads the engine (lib/engineGate): the flat photo would go in, the wait for
 * the document could never end, and the open would fail a minute later with
 * that photo left behind. Callers may run it before reading the file, so a
 * large one is not decoded only to be refused.
 */
export function assertCanImportLayered(): void {
  if (!engineWanted()) {
    throw new LayeredImportError(
      "Layered files open in the editor, which doesn't load on a screen this narrow. Open it on a computer or in a wider window.",
    );
  }
}

function firstOutcome(added: unknown) {
  const outcomes = (added as AddPhotosResult | undefined)?.outcomes;
  return Array.isArray(outcomes) ? outcomes[0] : undefined;
}

/**
 * Add `doc`'s flat picture as a new photo named `stem`, then rebuild that
 * photo's layer stack from `doc`.
 */
export async function importLayeredAsNewPhoto(
  doc: LayeredDocument,
  stem: string,
  toolRef: { current: ImageHorseTool | null },
  addPhotos: AddPhotosFn,
): Promise<LayeredImportResult> {
  assertCanImportLayered();
  if (doc.layers.length === 0) {
    // Checked BEFORE the add: `restoreLayeredDocument` throws on zero layers,
    // and by then the flat photo would already be in the gallery.
    throw new LayeredImportError("The file has no layers to open.");
  }
  const flat = doc.composite ?? compositeLayers(doc);
  const png = await encodePng(flat, doc.width, doc.height);
  const flatFile = new File([new Uint8Array(png)], `${stem}.png`, { type: "image/png" });

  const added = await addPhotos([flatFile], { skipArtboard: true });
  // THE NEW PHOTO MUST EXIST BEFORE ANYTHING IS RESTORED. When the gallery is
  // full the add funnel refuses (and says so), the open photo stays in the
  // engine, and a restore now would overwrite it with the file. Stop here.
  // (The same guard as ihorse/open.ts.)
  const outcome = firstOutcome(added);
  if (outcome && outcome.status !== "added") {
    throw new LayeredImportError(
      outcome.status === "failed" ? outcome.message : "The gallery is full, so the file was not opened.",
    );
  }
  const photoId = outcome?.status === "added" ? outcome.photoId : undefined;
  // Restore over the NEW photo once it is in the engine, never before.
  if (photoId) await waitForDocument(photoId);

  const tool = toolRef.current;
  if (!tool) {
    throw new LayeredImportError("The editor was not ready to restore the file's layers. Try again.");
  }
  const layers = await restoreLayeredDocument(tool, doc);

  // Race guard (it was .ora import's first): the "auto-select first photo"
  // effect can swap in a fresh engine instance between the add and the
  // restore. Restore is a full rebuild, so doing it again is safe, but ONLY
  // while the new photo is still both the one asked for and the one loaded,
  // with no switch in flight (`activePhotoId !== documentPhotoId` is one, see
  // useGalleryStore). The asked-for id moves on the click, before the other
  // photo's load starts, so a person who picks another photo meanwhile, even
  // one still loading, never gets this file restored over it. The engine's
  // own marker (null when unknown) must not name another photo either.
  const { activePhotoId, documentPhotoId } = useGalleryStore.getState();
  const holding = getEngineDocument();
  const stillThisPhoto =
    !photoId ||
    (activePhotoId === photoId && documentPhotoId === photoId && (holding === null || holding === photoId));
  if (toolRef.current && toolRef.current !== tool && stillThisPhoto) {
    await restoreLayeredDocument(toolRef.current, doc);
  }
  // THE RESTORED STACK MUST REACH THE SAVE. The restore clears history, and
  // the add has just cleared the modified flag, so no save signal says this
  // photo differs from the flat picture the gallery stored: with no edit
  // after the open, autosave never wrote the layers and a reload brought back
  // the flat picture (e2e/psd.spec.ts, "through a reload"). Mark it changed,
  // as every other whole-document change does (useCanvasOps).
  useGalleryStore.getState().setHasBeenModified(true);
  return { photoId, layers, notes: doc.notes };
}
