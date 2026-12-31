// Save the open photo as a .ihorse file: build it, hand it to the browser as
// a download, and say what the file still holds that the picture does not.
import type { MutableRefObject } from "react";
import type { ImageHorseTool } from "stamp_tool";
import { toast } from "sonner";
import { fileMessage } from "@/lib/fileMessage";
import { errorText } from "@/lib/fileText";
import { t } from "@/lib/i18n";
import { baseFileName } from "@/lib/openraster/download";
import { revokeObjectUrlLater } from "@/lib/revokeObjectUrlLater";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { IHORSE_EXTENSION, IhorseError, projectPrivacyNotes } from "./format";
import { beginProjectFileSave, endProjectFileSave, projectFileSaved, projectMarkOf } from "./projectFile";
import { writeIhorse } from "./write";

export interface DownloadIhorseOptions {
  stampToolRef: MutableRefObject<ImageHorseTool | null>;
  /** The open photo's name; the file is named after it. */
  imageName?: string | null;
}

/** Save and download. Resolves with the file name and what the file holds
 *  that the picture hides. Throws `IhorseError` with a sentence for a person. */
async function downloadIhorse({ stampToolRef, imageName }: DownloadIhorseOptions): Promise<{
  fileName: string;
  privacy: string[];
}> {
  const tool = stampToolRef.current;
  if (!tool) throw new IhorseError(fileMessage("files.save.noImage"));
  const name = baseFileName(imageName);
  const g = useGalleryStore.getState();
  const photoId = g.documentPhotoId ?? g.activePhotoId ?? null;
  // Read before the build and watched while it runs: see save.ts.
  const tracked = photoId ? beginProjectFileSave(photoId, await projectMarkOf(tool)) : null;
  try {
    const { blob, manifest } = await writeIhorse(tool, { name });
    const fileName = `${name}${IHORSE_EXTENSION}`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    revokeObjectUrlLater(url);
    // The status bar names the copy, and says when the photo moves on from it.
    if (tracked) projectFileSaved(tracked, fileName, false);
    return { fileName, privacy: projectPrivacyNotes(manifest) };
  } finally {
    if (tracked) endProjectFileSave(tracked);
  }
}

/** `downloadIhorse` with its toast. The privacy note (ADR-117 §4) rides on
 *  the success message whenever the file holds something the picture hides. */
export async function downloadIhorseWithToast(opts: DownloadIhorseOptions): Promise<boolean> {
  try {
    const { fileName, privacy } = await downloadIhorse(opts);
    toast.success(t("toast.project.saved", { name: fileName }), {
      description: privacy.length
        ? t("toast.project.privacy", { list: privacy.join(", ") })
        : undefined,
      duration: privacy.length ? 10000 : undefined,
    });
    return true;
  } catch (err) {
    console.error("Save .ihorse failed:", err);
    toast.error(err instanceof IhorseError ? errorText(err) : t("toast.project.saveFailed"));
    return false;
  }
}
