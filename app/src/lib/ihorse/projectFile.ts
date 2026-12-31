// Which .ihorse file each photo is in, and whether it has changed since
// (Night 6, ADR-117 §7). The status bar reads this: "Holiday card.ihorse" when
// the file holds the photo as it is, "Holiday card.ihorse · edited" when it
// doesn't.
//
// WHAT COUNTS AS AN EDIT. Two counters that only go up, read together: the
// engine's edit revision (every history change: an edit, an undo, a redo, a
// branch; texts, arrows and pins are history steps too) and the gallery's
// `layerRevision` (visibility, opacity, a rename, the active layer: changes
// with no undo step). A project holds both kinds. Not `annotationsRevision`:
// a load bumps it a moment before it says the document changed, which would
// mark the photo being left as edited. The engine's revision is only
// comparable within one load of one engine (autosaveMark.ts says why), so a
// photo that comes back from a switch, or from a reload, starts a new
// baseline, and keeps its "edited" from before. Nothing is compared while a
// switch is in flight (`activePhotoId !== documentPhotoId`): the engine may
// already hold the next photo's document.
//
// ⚠️ THE MISTAKE TO AVOID IS A FALSE "SAVED". A false "edited" costs one
// needless Ctrl+S; a false "saved" lets someone close the tab on work that
// is not in the file. So once edited, a photo stays edited until a save, even
// if Undo comes back to the saved state; a stored file whose state is not
// known reads edited; and a save takes its baseline BEFORE the project is
// built, so an edit made during the build shows as edited.
import { create } from "zustand";
import type { ImageHorseTool } from "stamp_tool";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { setStoredProjectEdited } from "./handleStore";

/** The document at one moment, as far as a project file is concerned. */
export interface ProjectMark {
  /** The engine and which load of it: revisions compare only within one. */
  tool: object;
  documentRevision: number;
  editRevision: number;
  layerRevision: number;
}

export interface ProjectFile {
  /** The file's name, as the browser gives it. */
  name: string;
  /** true: Ctrl+S writes into this file. false: it was a download, and Ctrl+S
   *  downloads a new copy. */
  inPlace: boolean;
  /** The photo has changed since it was saved into this file. */
  edited: boolean;
}

interface ProjectFileState {
  files: Record<string, ProjectFile>;
}

export const useProjectFileStore = create<ProjectFileState>()(() => ({ files: {} }));

/** photoId → the mark the file holds. Absent: not known yet (a reload), so
 *  the next observation of that photo sets it. */
const baselines = new Map<string, ProjectMark>();

function setFile(photoId: string, file: ProjectFile | null): void {
  useProjectFileStore.setState((s) => {
    const files = { ...s.files };
    if (file) files[photoId] = file;
    else delete files[photoId];
    return { files };
  });
}

/** The document as it is now, read from the engine itself rather than its
 *  React mirror, which can be a frame behind. null: no document, or an older
 *  wasm that can't say. */
export async function projectMarkOf(tool: ImageHorseTool): Promise<ProjectMark | null> {
  const g = useGalleryStore.getState();
  const layerRevision = g.layerRevision;
  const documentRevision = g.documentRevision;
  const editRevision = await tool.oplog_edit_revision?.();
  if (typeof editRevision !== "number") return null;
  return { tool, documentRevision, editRevision, layerRevision };
}

/** The photo was just saved into `name`, or opened from it: the file holds
 *  `mark`. undefined: the file holds the document, and the next observation
 *  sets the baseline (an open whose photo isn't loaded yet). null: an older
 *  wasm that can't say, which reads edited at once. */
export function projectFileSaved(
  photoId: string,
  name: string,
  inPlace: boolean,
  mark: ProjectMark | null | undefined,
): void {
  if (mark) baselines.set(photoId, mark);
  else baselines.delete(photoId);
  const edited = mark === null;
  setFile(photoId, { name, inPlace, edited });
  if (inPlace) void setStoredProjectEdited(photoId, edited);
}

/** A file kept from before the reload. Its state was stored with it; a file
 *  stored before Night 6 doesn't say, and reads edited. A file this page has
 *  already given the photo wins. */
export function projectFileRemembered(photoId: string, name: string, edited: boolean | undefined): void {
  if (useProjectFileStore.getState().files[photoId]) return;
  baselines.delete(photoId);
  setFile(photoId, { name, inPlace: true, edited: edited ?? true });
}

/** The photo no longer saves to a file: deleted, its file taken by another
 *  photo, or gone from the disk. */
export function forgetProjectFile(photoId: string): void {
  baselines.delete(photoId);
  if (useProjectFileStore.getState().files[photoId]) setFile(photoId, null);
}

export function forgetAllProjectFiles(): void {
  baselines.clear();
  useProjectFileStore.setState({ files: {} });
}

const sameLoad = (a: ProjectMark, b: ProjectMark) =>
  a.tool === b.tool && a.documentRevision === b.documentRevision;

const moved = (now: ProjectMark, then: ProjectMark) =>
  now.editRevision !== then.editRevision || now.layerRevision !== then.layerRevision;

/** The document of `photoId` is now `mark`. Called on every change the
 *  session sees, while that photo is the one in the engine and no switch is
 *  in flight. */
export function observeProjectDocument(photoId: string, mark: ProjectMark): void {
  const g = useGalleryStore.getState();
  if (g.documentPhotoId !== photoId || g.activePhotoId !== photoId) return;
  if (g.documentRevision !== mark.documentRevision) return; // read before a load landed
  const file = useProjectFileStore.getState().files[photoId];
  if (!file || file.edited) return;
  const then = baselines.get(photoId);
  // A new load (a switch back, a reload) of a document that matched its file
  // still matches it: start counting again from here.
  if (!then || !sameLoad(mark, then)) {
    baselines.set(photoId, mark);
    return;
  }
  if (!moved(mark, then)) return;
  setFile(photoId, { ...file, edited: true });
  if (file.inPlace) void setStoredProjectEdited(photoId, true);
}

/** Tests only. */
export function resetProjectFilesForTests(): void {
  forgetAllProjectFiles();
}
