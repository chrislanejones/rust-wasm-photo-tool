// Save the open photo as a project (Night 4, ADR-117 §6). Where the browser can
// write files, the first save asks where and every later one writes into that
// same file; Save As asks again. Where it can't, a save is a download, as in
// version 1 (download.ts).
//
// The ORDER matters. The picker and the permission prompt need a user gesture,
// and building a large project takes seconds, long enough for a key press to
// stop counting as one. So the file is chosen first, then the project built,
// then written.
import type { MutableRefObject } from "react";
import type { ImageHorseTool } from "stamp_tool";
import { toast } from "sonner";
import { fileMessage } from "@/lib/fileMessage";
import { errorText } from "@/lib/fileText";
import { t } from "@/lib/i18n";
import { baseFileName } from "@/lib/openraster/download";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { downloadIhorseWithToast } from "./download";
import { IHORSE_EXTENSION, IhorseError, projectPrivacyNotes } from "./format";
import {
  canSaveInPlace,
  ensureWritable,
  forgetProjectHandle,
  isMissingFile,
  isUserCancel,
  pickSaveTarget,
  projectHandleFor,
  projectHandlesSettled,
  rememberProjectHandle,
  writeToHandle,
  type ProjectFileHandle,
} from "./saveTarget";
import { beginProjectFileSave, endProjectFileSave, projectFileSaved, projectMarkOf, type ProjectSave } from "./projectFile";
import { writeIhorse } from "./write";

export interface SaveIhorseOptions {
  stampToolRef: MutableRefObject<ImageHorseTool | null>;
  /** The open photo's name; a new file is named after it. */
  imageName?: string | null;
  /** "save" writes into the file this photo was saved to or opened from, and
   *  asks only the first time. "saveAs" always asks. */
  mode?: "save" | "saveAs";
}

/** The photo the ENGINE holds, which is the one a save writes. */
function enginePhotoId(): string | null {
  const g = useGalleryStore.getState();
  return g.documentPhotoId ?? g.activePhotoId ?? null;
}

/** What the privacy note last said for each file, so a second Ctrl+S into the
 *  same file doesn't repeat ten seconds of warning the person has just read.
 *  It comes back the moment the list changes (ADR-117 §6). */
const lastNote = new WeakMap<ProjectFileHandle, string>();

/** One save at a time: a held or double-pressed Ctrl+S would otherwise build
 *  the project twice and race two writes into one file. */
let running: Promise<boolean> | null = null;

export function saveIhorseWithToast(opts: SaveIhorseOptions): Promise<boolean> {
  // Ctrl+S works with an empty gallery too; an engine can outlive the last
  // photo, and saving it would write an empty project.
  if (useGalleryStore.getState().photos.length === 0) {
    toast.error(t("files.save.noImage"));
    return Promise.resolve(false);
  }
  if (!canSaveInPlace()) return downloadIhorseWithToast(opts);
  if (running) return running;
  running = saveInPlace(opts).finally(() => {
    running = null;
  });
  return running;
}

async function saveInPlace({ stampToolRef, imageName, mode = "save" }: SaveIhorseOptions): Promise<boolean> {
  // The pairs kept across a reload, and any "one file, one photo" check still
  // running. Started when the page opened, so this is normally done already:
  // one small IndexedDB read and a few file comparisons, well inside the key
  // press's gesture.
  await projectHandlesSettled();
  const photoId = enginePhotoId();
  const known = projectHandleFor(photoId);
  const suggestedName = known?.name ?? `${baseFileName(imageName)}${IHORSE_EXTENSION}`;

  // 1. The file, while the gesture still counts.
  let handle: ProjectFileHandle | null = mode === "save" ? (known ?? null) : null;
  try {
    if (!stampToolRef.current) throw new IhorseError(fileMessage("files.save.noImage"));
    if (handle && !(await ensureWritable(handle))) {
      toast.error(t("toast.project.notAllowed", { name: handle.name }), saveAsAction({ stampToolRef, imageName }));
      return false;
    }
    if (!handle) handle = await pickSaveTarget(suggestedName, known);
    if (!handle) return false; // the person closed the picker
  } catch (err) {
    if (isUserCancel(err)) return false;
    return failed(err);
  }
  const target = handle;

  // 2. Build, then 3. write.
  let tracked: ProjectSave | null = null;
  try {
    const tool = stampToolRef.current;
    if (!tool) throw new IhorseError(fileMessage("files.save.noImage"));
    // What the file will hold, read BEFORE the build, and watched while it
    // runs: an edit made meanwhile shows as edited, never as saved
    // (projectFile.ts).
    if (photoId) tracked = beginProjectFileSave(photoId, await projectMarkOf(tool));
    // The project's own name is the photo's, as in version 1, whatever the
    // file is called.
    const { blob, manifest } = await writeIhorse(tool, { name: baseFileName(imageName) });
    await writeToHandle(target, blob);
    if (photoId && tracked) {
      rememberProjectHandle(photoId, target);
      projectFileSaved(tracked, target.name, true);
    }

    const privacy = projectPrivacyNotes(manifest);
    const note = privacy.join(", ");
    const repeat = lastNote.get(target) === note;
    lastNote.set(target, note);
    toast.success(t("toast.project.saved", { name: target.name }), {
      description: privacy.length && !repeat ? t("toast.project.privacy", { list: note }) : undefined,
      duration: privacy.length && !repeat ? 10000 : undefined,
    });
    return true;
  } catch (err) {
    if (isMissingFile(err)) {
      if (photoId) forgetProjectHandle(photoId);
      toast.error(t("toast.project.fileGone", { name: target.name }), saveAsAction({ stampToolRef, imageName }));
      return false;
    }
    return failed(err);
  } finally {
    if (tracked) endProjectFileSave(tracked);
  }
}

/** A Save As… button on the toast: a fresh click is a fresh gesture, which the
 *  picker needs and the original key press no longer is. */
function saveAsAction(opts: SaveIhorseOptions) {
  return {
    duration: 10000,
    action: {
      label: t("toast.project.saveAs"),
      onClick: () => void saveIhorseWithToast({ ...opts, mode: "saveAs" }),
    },
  };
}

function failed(err: unknown): false {
  console.error("Save .ihorse failed:", err);
  toast.error(err instanceof IhorseError ? errorText(err) : t("toast.project.saveFailed"));
  return false;
}
