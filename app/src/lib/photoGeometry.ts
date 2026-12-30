// The two photo edits a spoken command can't make on the engine alone, lent
// out by the hooks that own them (docs/19 Day 5):
//
//   • the crop box: the Crop tool's drawn rectangle is React state in
//     hooks/useDrawingTools. "Apply the crop" crops to it; a crop or resize
//     said in words takes it away, because it marks a place on the old photo.
//   • resize: a resize also re-saves the photo's stored file, which is
//     session/useResizeCompress's job, as the Resize panel's Apply.
//
// A module of slots, like lib/annotationEdits.ts, so neither needs AppShell.
import type { CanvasCommandOutcome } from "./canvasCommands";

interface CropBox {
  apply: () => Promise<void>;
  clear: () => void;
}
type ResizePhoto = (w: number, h: number) => Promise<CanvasCommandOutcome>;

let cropBox: CropBox | null = null;
let resizePhoto: ResizePhoto | null = null;

/** Returns the unregister function, for a useEffect. */
export function registerCropBox(box: CropBox): () => void {
  cropBox = box;
  return () => {
    if (cropBox === box) cropBox = null;
  };
}
export function registerResizePhoto(fn: ResizePhoto): () => void {
  resizePhoto = fn;
  return () => {
    if (resizePhoto === fn) resizePhoto = null;
  };
}
export const theCropBox = (): CropBox | null => cropBox;
export const theResizePhoto = (): ResizePhoto | null => resizePhoto;
