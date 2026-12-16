// The Download dialog's whole-project formats: .ihorse (the native project,
// ADR-117), .ora (OpenRaster, for other editors) and .psd (Photoshop, built
// in, docs/22-Native-PSD-Plan.md). One entry point so the
// dialog's download branch, file extension and button label stay one line
// each in AppShell, which sits at its line cap.
import { downloadIhorseWithToast } from "@/lib/ihorse/download";
import { downloadOraWithToast, type DownloadOraOptions } from "@/lib/openraster/download";
import { downloadPsdWithToast } from "@/lib/psd/download";

export type LayeredDownload = "ihorse" | "ora" | "psd";

const LAYERED: Record<LayeredDownload, { ext: string; label: string }> = {
  ihorse: { ext: ".ihorse", label: "Save Project" },
  ora: { ext: ".ora", label: "Download ORA" },
  psd: { ext: ".psd", label: "Download PSD" },
};

/** The extension and button label for a whole-project pick, or null for any
 *  other format. */
export function layeredDownload(format: string): { ext: string; label: string } | null {
  return format === "ihorse" || format === "ora" || format === "psd" ? LAYERED[format] : null;
}

export function downloadLayeredWithToast(format: string, opts: DownloadOraOptions): void {
  if (format === "ihorse") void downloadIhorseWithToast(opts);
  else if (format === "psd") void downloadPsdWithToast(opts);
  else void downloadOraWithToast(opts);
}
