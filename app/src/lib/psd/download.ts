// Export the live document as a .psd and hand it to the browser, the PSD twin
// of openraster/download.ts. Settings → Import / Export, the Download dialog
// and the command palette all call `downloadPsdWithToast`, so they cannot
// drift on how a file reaches disk.
//
// Live text and shapes are drawn into the file's layers, and the open photo
// keeps them live: no undo step, no redo lost (docs/22-Native-PSD-Plan.md,
// Night 2; Night 1 flattened them in place, as .ora export did until 12-16-2026).
import type { MutableRefObject } from "react";
import type { ImageHorseTool } from "stamp_tool";
import { toast } from "sonner";
import { FileError, fileMessage } from "@/lib/fileMessage";
import { errorText } from "@/lib/fileText";
import { t } from "@/lib/i18n";
import { captureLayeredDocument } from "@/lib/layered/bridge";
import { baseFileName } from "@/lib/openraster/download";
import { revokeObjectUrlLater } from "@/lib/revokeObjectUrlLater";
import { PSD_EXTENSION, PSD_MIME } from "./format";

interface DownloadPsdOptions {
  stampToolRef: MutableRefObject<ImageHorseTool | null>;
  /** Active photo's name, the file's name minus its own extension. */
  imageName?: string | null;
}

async function downloadPsd({ stampToolRef, imageName }: DownloadPsdOptions): Promise<{ drewAnnotations: boolean }> {
  const tool = stampToolRef.current;
  if (!tool) throw new FileError(fileMessage("files.save.noImage"));
  const { doc, drewAnnotations } = await captureLayeredDocument(tool);
  // In the PSD worker when there is one (Night 2). The planes are transferred
  // there: `doc` is not used after this line.
  const { writePsdFile } = await import("./worker");
  const bytes = await writePsdFile(doc);
  // `new Uint8Array(bytes)` copies onto a plain ArrayBuffer, the shape Blob takes.
  const blob = new Blob([new Uint8Array(bytes)], { type: PSD_MIME });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${baseFileName(imageName)}${PSD_EXTENSION}`;
  a.click();
  revokeObjectUrlLater(url);
  return { drewAnnotations };
}

/** Never throws: success and failure each end in a toast. */
export async function downloadPsdWithToast(opts: DownloadPsdOptions): Promise<void> {
  try {
    const { drewAnnotations } = await downloadPsd(opts);
    toast.success(t("toast.layered.exported", { ext: PSD_EXTENSION }), {
      description: drewAnnotations
        ? t("toast.layered.drewAnnotations")
        : undefined,
    });
  } catch (err) {
    console.error("Export .psd failed:", err);
    toast.error(err instanceof Error ? errorText(err) : t("toast.layered.exportFailed", { ext: PSD_EXTENSION }));
  }
}
