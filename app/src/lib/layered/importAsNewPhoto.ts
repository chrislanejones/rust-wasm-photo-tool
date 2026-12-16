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
import { encodePng, inDocumentQueue, restoreLayeredDocument } from "./bridge";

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

/** Writes `photoId`'s edit record from the engine, at once: it is called from
 *  INSIDE a document-queue turn, so it must not queue (the session's
 *  `savePhotoEdit`, never `flushEditArchive`, which queues and would wait on
 *  the turn that called it). Registered by the session; null in tests and on
 *  a page with no engine. */
type SaveOpened = (photoId: string) => Promise<boolean>;
let saveOpened: SaveOpened | null = null;

export function setLayeredOpenSave(save: SaveOpened | null): void {
  saveOpened = save;
}

/**
 * Rebuild the photo an open has just added (`photoId`) with `restore`, and
 * write its edit record, as ONE turn of the document queue. Call it with
 * nothing awaited since the add answered: the add queued the photo's load
 * synchronously, so this turn runs right behind it, on that photo, before any
 * load a click asks for.
 *
 * WHY THE SAVE IS IN THE TURN (CodeRabbit on #648). The restore used to run
 * outside the queue and the photo was marked modified after an awaited read.
 * A person who picked another photo in that window started a switch whose
 * outgoing save had already looked at the new photo and found nothing to save
 * (no undo step, not modified). The other photo then loaded, and the file's
 * layers were never written: reopening it showed the flat picture, after a
 * toast that had counted its layers. Now they are written before the queue
 * lets any other photo in, whatever the switch decided.
 *
 * Null when the engine does not hold the photo (its load failed, or another
 * load went first) or there is no engine: nothing was restored.
 */
export function restoreOpenedPhoto<T>(
  photoId: string | undefined,
  toolRef: { current: ImageHorseTool | null },
  restore: (tool: ImageHorseTool) => Promise<T>,
): Promise<{ tool: ImageHorseTool; value: T; saved: boolean } | null> {
  return inDocumentQueue(async () => {
    if (photoId && getEngineDocument() !== photoId) return null;
    const tool = toolRef.current;
    if (!tool) return null;
    const value = await restore(tool);
    const saved = photoId && saveOpened ? await saveOpened(photoId) : true;
    return { tool, value, saved };
  });
}

/**
 * After `restoreOpenedPhoto`: a save the turn could not make (the save refuses
 * while a number field holds an unconfirmed value) must still happen. While
 * the photo is on screen, mark it modified, and autosave or the next switch
 * writes it. Once the person has left it, nothing will: say the layers were
 * not kept rather than report them (CodeRabbit on #651).
 */
export function settleOpenedSave(photoId: string | undefined, saved: boolean, notKept: () => Error): void {
  const onScreen = !photoId || useGalleryStore.getState().activePhotoId === photoId;
  if (!saved && !onScreen) throw notKept();
  if (!saved) useGalleryStore.getState().setHasBeenModified(true);
}

/** Whether `photoId` is still both the photo asked for and the one loaded,
 *  with no switch in flight (`activePhotoId !== documentPhotoId` is one, see
 *  useGalleryStore), and the engine's own marker (null when unknown) names no
 *  other photo. Only then may an open restore again on a new engine instance. */
export function stillOnOpenedPhoto(photoId: string | undefined): boolean {
  if (!photoId) return true;
  const { activePhotoId, documentPhotoId } = useGalleryStore.getState();
  const holding = getEngineDocument();
  return activePhotoId === photoId && documentPhotoId === photoId && (holding === null || holding === photoId);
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

  // Restored and saved in one queue turn, right behind the photo's own load
  // (`restoreOpenedPhoto`). Nothing may be awaited between the add and this.
  const opened = await restoreOpenedPhoto(photoId, toolRef, (tool) => restoreLayeredDocument(tool, doc));
  if (!opened) {
    throw new LayeredImportError("The new photo didn't load, so the file's layers weren't added to it. Open the file again.");
  }
  const { tool, value: layers } = opened;
  settleOpenedSave(
    photoId,
    opened.saved,
    () =>
      new LayeredImportError(
        "Another photo was picked before the file's layers could be saved, so they weren't kept. Open the file again.",
      ),
  );

  // Race guard (it was .ora import's first): the "auto-select first photo"
  // effect can swap in a fresh engine instance between the add and the
  // restore. Restore is a full rebuild, so doing it again is safe, but ONLY
  // while the new photo is still both the one asked for and the one loaded,
  // with no switch in flight (`activePhotoId !== documentPhotoId` is one, see
  // useGalleryStore). The asked-for id moves on the click, before the other
  // photo's load starts, so a person who picks another photo meanwhile, even
  // one still loading, never gets this file restored over it. The engine's
  // own marker (null when unknown) must not name another photo either.
  if (toolRef.current && toolRef.current !== tool && stillOnOpenedPhoto(photoId)) {
    await restoreLayeredDocument(toolRef.current, doc);
  }
  // THE RESTORED STACK MUST REACH THE SAVE. The restore clears history, and
  // the add has just cleared the modified flag, so no save signal says this
  // photo differs from the flat picture the gallery stored: with no edit
  // after the open, autosave never wrote the layers and a reload brought back
  // the flat picture (e2e/psd.spec.ts, "through a reload"). The turn above
  // wrote them locally; marking the photo changed, as every other
  // whole-document change does (useCanvasOps), also gets it to the cloud and
  // covers a save the turn could not make. ONLY while it is still the photo
  // on screen: the flag is the session's, not the photo's, so setting it after
  // a switch marked the OTHER photo modified.
  // Asked again HERE, not before the second restore: a person can pick
  // another photo while it runs (CodeRabbit on #651).
  if (!photoId || useGalleryStore.getState().activePhotoId === photoId) {
    useGalleryStore.getState().setHasBeenModified(true);
  }
  return { photoId, layers, notes: doc.notes };
}
