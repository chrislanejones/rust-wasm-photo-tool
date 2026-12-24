// Export the live document as a .ora and hand it to the browser, the twin of
// psd/download.ts. Settings → Import / Export and the Download dialog both
// call `downloadOraWithToast`, so they cannot drift on how a file reaches disk.
//
// The capture is the PSD one (`captureLayeredDocument`): live text and shapes
// are drawn into the FILE's layers and the open photo keeps them live, with no
// undo step and no redo lost. (Until 12-16-2026 this flattened them into the
// open photo first, and lost every mask and Color Overlay.)
import type { MutableRefObject } from "react";
import type { ImageHorseTool } from "stamp_tool";
import { toast } from "sonner";
import { FileError, fileMessage } from "@/lib/fileMessage";
import { errorText } from "@/lib/fileText";
import { t } from "@/lib/i18n";
import { captureLayeredDocument, encodePng } from "@/lib/layered/bridge";
import { revokeObjectUrlLater } from "@/lib/revokeObjectUrlLater";
import { encodeOra } from "./codec";
import { ORA_EXTENSION } from "./format";

/** Strip a trailing extension (".png", ".jpg", …) so "Vacation Photo.png" →
 *  "Vacation Photo"; falls back to "image-horse" when there's nothing usable. */
export function baseFileName(name: string | null | undefined): string {
  const stripped = (name ?? "").replace(/\.[a-z0-9]{2,5}$/i, "").trim();
  return stripped || "image-horse";
}

export interface DownloadOraOptions {
  stampToolRef: MutableRefObject<ImageHorseTool | null>;
  /** Active photo's name, used as the downloaded .ora's filename (minus its
   *  own extension). Falls back to "image-horse" when there's no active photo. */
  imageName?: string | null;
}

async function downloadOraProject({ stampToolRef, imageName }: DownloadOraOptions): Promise<{ drewAnnotations: boolean }> {
  const tool = stampToolRef.current;
  if (!tool) throw new FileError(fileMessage("files.save.noImage"));
  const { doc, drewAnnotations } = await captureLayeredDocument(tool);
  const blob = await encodeOra(doc, encodePng);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${baseFileName(imageName)}${ORA_EXTENSION}`;
  a.click();
  revokeObjectUrlLater(url);
  return { drewAnnotations };
}

/** Never throws: success and failure each end in a toast. */
export async function downloadOraWithToast(opts: DownloadOraOptions): Promise<void> {
  try {
    const { drewAnnotations } = await downloadOraProject(opts);
    toast.success(t("toast.layered.exported", { ext: ORA_EXTENSION }), {
      description: drewAnnotations ? t("toast.layered.drewAnnotations") : undefined,
    });
  } catch (err) {
    console.error("Export .ora failed:", err);
    toast.error(err instanceof Error ? errorText(err) : t("toast.layered.exportFailed", { ext: ORA_EXTENSION }));
  }
}
