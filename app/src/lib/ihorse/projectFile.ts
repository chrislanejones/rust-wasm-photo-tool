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

/** A save, or an open, under way: what the file will hold (`mark`, read
 *  before the build), and whether the photo has changed since. A save can
 *  take seconds; an edit in that time is seen by the observer, but the
 *  photo's own entry can't hold it (there may be none yet, or it already
 *  reads edited and is about to be cleared), so it is held here. */
export interface ProjectSave {
  readonly photoId: string;
  /** null: an older wasm that can't say, which reads edited. */
  readonly mark: ProjectMark | null;
  /** Where the current load started, for a photo switched away from and
   *  back while the save runs: each load is compared only with itself. */
  since: ProjectMark | null;
  changed: boolean;
}

const saving = new Map<string, Set<ProjectSave>>();

/** Start watching for changes made while `photoId` is saved (or opened). End
 *  it with `projectFileSaved`, or `endProjectFileSave` if nothing was saved. */
export function beginProjectFileSave(photoId: string, mark: ProjectMark | null): ProjectSave {
  const save: ProjectSave = { photoId, mark, since: mark, changed: false };
  let all = saving.get(photoId);
  if (!all) saving.set(photoId, (all = new Set()));
  all.add(save);
  return save;
}

export function endProjectFileSave(save: ProjectSave): void {
  const all = saving.get(save.photoId);
  all?.delete(save);
  if (all && !all.size) saving.delete(save.photoId);
}

/** The save landed: the file `name` holds the photo as `save.mark` read it.
 *  It reads edited if the photo changed while the save ran. */
export function projectFileSaved(save: ProjectSave, name: string, inPlace: boolean): void {
  endProjectFileSave(save);
  const { photoId, mark } = save;
  if (mark) baselines.set(photoId, mark);
  else baselines.delete(photoId);
  const edited = !mark || save.changed;
  setFile(photoId, { name, inPlace, edited });
  if (inPlace) void setStoredProjectEdited(photoId, edited);
}

/** The photo's content was replaced outside its history (an AI result
 *  reloads the engine with new pixels). A new load reads as the same
 *  document coming back, so this has to be said out loud. */
export function projectFileChanged(photoId: string): void {
  for (const s of saving.get(photoId) ?? []) s.changed = true;
  const file = useProjectFileStore.getState().files[photoId];
  if (!file || file.edited) return;
  setFile(photoId, { ...file, edited: true });
  if (file.inPlace) void setStoredProjectEdited(photoId, true);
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
  saving.clear();
  useProjectFileStore.setState({ files: {} });
}

const sameLoad = (a: ProjectMark, b: ProjectMark) =>
  a.tool === b.tool && a.documentRevision === b.documentRevision;

/** Both counters only go up, so newer is greater. A look that started before
 *  the mark was taken can land after it with the older numbers: that is not
 *  an edit (CodeRabbit on #804). */
const moved = (now: ProjectMark, then: ProjectMark) =>
  now.editRevision > then.editRevision || now.layerRevision > then.layerRevision;

/** The document of `photoId` is now `mark`. Called on every change the
 *  session sees, while that photo is the one in the engine and no switch is
 *  in flight. */
export function observeProjectDocument(photoId: string, mark: ProjectMark): void {
  if (useGalleryStore.getState().activePhotoId !== photoId) return;
  observe(photoId, mark);
}

/** The last look at the photo a switch is leaving, after the switch has
 *  committed what was still open on it (an unapplied adjustment, a text being
 *  typed) and before the next photo is loaded. The selection has already
 *  moved, so `observeProjectDocument` would not look; the engine still holds
 *  this photo's document, which the checks below make sure of. */
export function observeLeavingProjectDocument(photoId: string, mark: ProjectMark): void {
  observe(photoId, mark);
}

function observe(photoId: string, mark: ProjectMark): void {
  const g = useGalleryStore.getState();
  if (g.documentPhotoId !== photoId) return;
  if (g.documentRevision !== mark.documentRevision) return; // read before a load landed
  for (const s of saving.get(photoId) ?? []) {
    if (!s.since) continue; // reads edited already
    // A later load (a switch back while the save runs) starts from its own
    // first look; revisions are never compared across loads.
    if (!sameLoad(mark, s.since)) s.since = mark;
    else if (moved(mark, s.since)) s.changed = true;
  }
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

/** Tests only: saves (and opens) still being watched. */
export function projectSavesInFlightForTests(): number {
  let n = 0;
  for (const all of saving.values()) n += all.size;
  return n;
}

/** Tests only. */
export function resetProjectFilesForTests(): void {
  forgetAllProjectFiles();
}
