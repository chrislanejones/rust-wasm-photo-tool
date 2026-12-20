// Opening Export, and the ZIP it downloads: ONE rule for the gallery's ticks
// (Chris, 12-18-2026). If you ticked photos, you get those photos.
//
//   0 ticked   the open photo, or All images
//   1 ticked   THAT photo. The dialog's File Name, Share link, Clipboard and
//              layered formats all read the open document, so a ticked photo
//              that isn't open is opened first, then exported.
//   2 or more  the dialog's left tab is "Selected images (N)", a ZIP of them
//
// The gallery said "Export or Share Images" over three ticks and the dialog
// then offered the open photo or all 14.
import { useCallback, useRef } from "react";
import { toast } from "@/components/ui/sonner";
import type { useEditPersistence } from "@/hooks/useEditPersistence";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useSvgSourceStore } from "@/stores/useSvgSourceStore";
import { useUIStore } from "@/stores/useUIStore";
import { exportTicks } from "@/lib/exportTicks";
import type { ImageHorseTool } from "stamp_tool";
import { downloadSvgZip } from "./svgDownload";

interface Deps {
  openPhoto: (entry: PhotoEntry) => Promise<void>;
  exportZip: (list: PhotoEntry[], filename: string) => Promise<void>;
  toolRef: React.MutableRefObject<ImageHorseTool | null>;
  loadPhotoEdit: ReturnType<typeof useEditPersistence>["loadPhotoEdit"];
}

export function useExportActions(deps: Deps) {
  const depsRef = useRef(deps);
  depsRef.current = deps;

  /** Every way into the Export dialog: the top bar, Alt+E, the gallery, the
   *  command palette. Nothing open, nothing to export. */
  const openExport = useCallback(async () => {
    const { photos, activePhotoId } = useGalleryStore.getState();
    if (photos.length === 0) return;
    const ticks = exportTicks();
    const ticked = photos.filter((p) => ticks.has(p.id));
    const only = ticked.length === 1 ? ticked[0]! : null;
    if (only && only.id !== activePhotoId) {
      await depsRef.current.openPhoto(only);
      // It failed to load (its own toast says so), or another photo was
      // picked meanwhile: the document isn't the ticked photo, so don't offer
      // to export it as if it were.
      const now = useGalleryStore.getState();
      if (now.activePhotoId !== only.id || now.documentPhotoId !== only.id) return;
    }
    useUIStore.getState().setExportDialogOpen(true);
  }, []);

  /** Zip these photos: in the export format, or the SVG uploads as SVG. */
  const downloadZip = useCallback(async (photos: PhotoEntry[], asSvg = false) => {
    const { exportZip, toolRef, loadPhotoEdit } = depsRef.current;
    const { sources } = useSvgSourceStore.getState();
    if (!asSvg || !photos.some((p) => p.id in sources)) return exportZip(photos, "photos.zip");
    const { written, skipped } = await downloadSvgZip({
      photos,
      activePhotoId: useGalleryStore.getState().activePhotoId,
      tool: toolRef.current,
      loadPhotoEdit,
      filename: "svgs.zip",
    });
    if (skipped > 0) {
      toast.error(
        written > 0
          ? `${skipped} SVG${skipped === 1 ? " was" : "s were"} left out — changed beyond a crop.`
          : "No SVG could be saved — each has been changed beyond a crop.",
      );
    }
  }, []);

  /** Alt+Shift+E and the canvas menu's Export All: every photo, ticks or not. */
  const exportAll = useCallback(() => downloadZip(useGalleryStore.getState().photos), [downloadZip]);

  return { openExport, downloadZip, exportAll };
}
