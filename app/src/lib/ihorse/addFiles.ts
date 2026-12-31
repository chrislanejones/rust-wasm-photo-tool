// .ihorse files in the gallery's add funnel (Night 2, ADR-117). A drop, Browse
// Files and the New dialog all hand their files to `handleAddPhotos`; a project
// in that list opens as a project instead of failing to decode as an image.
// A .psd takes the same road (docs/22-Native-PSD-Plan.md), through lib/psd,
// and a .ora through lib/openraster.
import type { MutableRefObject } from "react";
import type { ImageHorseTool } from "stamp_tool";
import { toast } from "sonner";
import { errorText } from "@/lib/fileText";
import { t } from "@/lib/i18n";
import type { AddPhotoOutcome, AddPhotosResult } from "@/lib/addPhotosResult";
import { isSuperseded } from "@/lib/engine/superseded";
import { isOraFile } from "@/lib/openraster/format";
import { openOraWithToast } from "@/lib/openraster/open";
import { isPsdFile } from "@/lib/psd/format";
import { openPsdWithToast } from "@/lib/psd/open";
import { isProjectFile } from "@/lib/projectFiles";
import { attachFileHandle } from "./fileHandles";
import { IHORSE_EXTENSION, IhorseError, isIhorseFile } from "./format";
import { openIhorseAsNewPhoto } from "./open";
import { canOpenWithHandle, pickOpenTarget } from "./saveTarget";

type AddImages = (files: File[], opts?: { skipArtboard?: boolean }) => Promise<AddPhotosResult>;

export interface ProjectOpenDeps {
  stampToolRef: MutableRefObject<ImageHorseTool | null>;
  flushToCanvas: () => void;
  syncState: () => void;
  /** The add-images step, NOT the funnel that routes projects (no loop). */
  addImages: AddImages;
}

/** Open one project as a new photo, with its toast. Never throws: the
 *  outcome says what happened, as the add funnel's outcomes do. */
async function openIhorseWithToast(file: File, deps: ProjectOpenDeps): Promise<AddPhotoOutcome> {
  try {
    const r = await openIhorseAsNewPhoto(file, deps.stampToolRef, deps.addImages);
    deps.flushToCanvas();
    deps.syncState();
    const objects = r.texts + r.shapes;
    toast.success(t("toast.project.opened", { name: r.name }), {
      description: [
        t("toast.project.layers", { count: r.layers }),
        objects ? t("toast.project.objects", { count: objects }) : "",
        r.masks ? t("toast.project.masks", { count: r.masks }) : "",
      ]
        .filter(Boolean)
        .join(" · "),
    });
    return r.photoId ? { status: "added", photoId: r.photoId } : { status: "failed", message: "No photo id" };
  } catch (err) {
    const message =
      err instanceof IhorseError
        ? errorText(err)
        : isSuperseded(err)
          ? t("files.open.busy")
          : t("toast.import.openFailed", { name: file.name });
    console.error("Open .ihorse failed:", err);
    toast.error(t("toast.project.openFailed", { message }));
    return { status: "failed", message };
  }
}

/**
 * The add funnel with projects in it. Images go through `addImages` as one
 * batch (the tier cap and the outgoing save behave exactly as before); each
 * project, PSD or .ora then opens on its own, in order. One outcome per file, in the
 * order the files came, as `AddPhotosResult` promises.
 */
export async function addFilesWithProjects(
  files: File[],
  opts: { skipArtboard?: boolean } | undefined,
  deps: ProjectOpenDeps,
): Promise<AddPhotosResult> {
  const outcomes: AddPhotoOutcome[] = files.map(() => ({ status: "over-limit" }));
  const imageIdx = files.map((f, i) => (isProjectFile(f) ? -1 : i)).filter((i) => i >= 0);
  if (imageIdx.length) {
    const r = await deps.addImages(imageIdx.map((i) => files[i]), opts);
    imageIdx.forEach((fileIndex, k) => {
      if (r.outcomes[k]) outcomes[fileIndex] = r.outcomes[k];
    });
  }
  for (let i = 0; i < files.length; i++) {
    if (isIhorseFile(files[i])) outcomes[i] = await openIhorseWithToast(files[i], deps);
    else if (isPsdFile(files[i])) outcomes[i] = await openPsdWithToast(files[i], deps);
    else if (isOraFile(files[i])) outcomes[i] = await openOraWithToast(files[i], deps);
  }
  return { outcomes };
}

/** Ask for a project file with the browser's picker. Call it from a click or
 *  a key press: a file picker only opens inside a user gesture. `accept`
 *  defaults to .ihorse; the palette's Open PSD… passes the PSD one.
 *
 *  For a .ihorse in Chrome and Edge, the open picker gives the file itself
 *  too, attached to the `File` (fileHandles.ts), so the photo it becomes saves
 *  back into it (Night 5, ADR-117 §6). Elsewhere, and for a PSD, a file input:
 *  a copy, whose first save asks where. */
export function pickProjectFile(onFile: (f: File) => void, accept: string = IHORSE_EXTENSION): void {
  if (accept === IHORSE_EXTENSION && canOpenWithHandle()) {
    void pickWithHandle(onFile);
    return;
  }
  const input = document.createElement("input");
  input.type = "file";
  input.accept = accept;
  input.addEventListener("change", () => {
    const f = input.files?.[0];
    if (f) onFile(f);
  });
  input.click();
}

async function pickWithHandle(onFile: (f: File) => void): Promise<void> {
  try {
    const handle = await pickOpenTarget();
    if (!handle) return; // the person closed the picker
    const file = await handle.getFile();
    attachFileHandle(file, handle);
    onFile(file);
  } catch (err) {
    console.error("Open project picker failed:", err);
    toast.error(t("toast.project.openFailed", { message: t("files.project.pickFailed") }));
  }
}
