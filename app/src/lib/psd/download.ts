// Export the live document as a .psd and hand it to the browser, the PSD twin
// of openraster/download.ts. Settings → Import / Export, the Download dialog
// and the command palette all call `downloadPsdWithToast`, so they cannot
// drift on how a file reaches disk.
//
// Live text and shapes are flattened into pixels first, as .ora export does
// (decision 3 in docs/22-Native-PSD-Plan.md, "flatten for now").
import type { MutableRefObject } from "react";
import type { ImageHorseTool } from "stamp_tool";
import { toast } from "sonner";
import { captureLayeredDocument } from "@/lib/layered/bridge";
import { baseFileName } from "@/lib/openraster/download";
import { revokeObjectUrlLater } from "@/lib/revokeObjectUrlLater";
import { PSD_EXTENSION, PSD_MIME } from "./format";

interface DownloadPsdOptions {
  stampToolRef: MutableRefObject<ImageHorseTool | null>;
  flushToCanvas: () => void;
  syncState: () => void;
  /** Active photo's name, the file's name minus its own extension. */
  imageName?: string | null;
}

async function downloadPsd({
  stampToolRef,
  flushToCanvas,
  syncState,
  imageName,
}: DownloadPsdOptions): Promise<{ flattenedAnnotations: boolean }> {
  const tool = stampToolRef.current;
  if (!tool) throw new Error("Open or create an image first.");
  const { doc, flattenedAnnotations } = await captureLayeredDocument(tool);
  // Flattening touched the live document: refresh the layer panel and canvas.
  if (flattenedAnnotations) {
    flushToCanvas();
    syncState();
  }
  const { writePsdDocument } = await import("./codec");
  const bytes = await writePsdDocument(doc);
  // `new Uint8Array(bytes)` copies onto a plain ArrayBuffer, the shape Blob takes.
  const blob = new Blob([new Uint8Array(bytes)], { type: PSD_MIME });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${baseFileName(imageName)}${PSD_EXTENSION}`;
  a.click();
  revokeObjectUrlLater(url);
  return { flattenedAnnotations };
}

/** Never throws: success and failure each end in a toast. */
export async function downloadPsdWithToast(opts: DownloadPsdOptions): Promise<void> {
  try {
    const { flattenedAnnotations } = await downloadPsd(opts);
    toast.success("Exported .psd", {
      description: flattenedAnnotations
        ? "Live text/shape annotations were flattened into pixels for export."
        : undefined,
    });
  } catch (err) {
    console.error("Export .psd failed:", err);
    toast.error(err instanceof Error ? err.message : "Couldn't export the .psd file.");
  }
}
