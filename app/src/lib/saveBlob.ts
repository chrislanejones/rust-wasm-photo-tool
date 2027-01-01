import { revokeObjectUrlLater } from "@/lib/revokeObjectUrlLater";

/** Hand these bytes to the browser's own download, under this name. */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  revokeObjectUrlLater(url);
}
