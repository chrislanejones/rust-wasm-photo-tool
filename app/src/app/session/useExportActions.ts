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
//
// ONE PHOTO, BOTH SIDES (12-21-2026). The dialog names the photo the gallery
// says is open (`activePhotoId`) while Download, Clipboard, Share and the
// layered formats read the engine (`documentPhotoId`). They must be the same
// photo, so a single-image Export:
//   · opens only once both are its photo. After a failed load the gallery
//     already says B while the engine still holds A, so "B is active" is not
//     enough: the load is retried, and Export stays shut if it fails again;
//   · closes, and says why, if either moves while it is open (an import that
//     was already pending lands, another photo is picked).
// A ZIP of ticked photos reads each photo itself, so a switch leaves it open.
import { useCallback, useEffect, useRef } from "react";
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
  // The photo an open single-image Export is for (null: none is open);
  // undefined while no such Export is open.
  const exportingFor = useRef<string | null | undefined>(undefined);

  useEffect(
    () =>
      useGalleryStore.subscribe((g) => {
        const id = exportingFor.current;
        if (id === undefined) return;
        const ui = useUIStore.getState();
        if (!ui.exportDialogOpen) {
          exportingFor.current = undefined;
          return;
        }
        if (g.activePhotoId === id && g.documentPhotoId === id) return;
        exportingFor.current = undefined;
        ui.setExportDialogOpen(false);
        toast.info("The open photo changed, so Export closed. Choose Export again to export it.");
      }),
    [],
  );

  /** Every way into the Export dialog: the top bar, Alt+E, the gallery, the
   *  command palette. Nothing open, nothing to export. */
  const openExport = useCallback(async () => {
    const { photos, activePhotoId, documentPhotoId } = useGalleryStore.getState();
    if (photos.length === 0) return;
    const ticks = exportTicks();
    const ticked = photos.filter((p) => ticks.has(p.id));
    const zip = ticked.length > 1;
    // The one photo a single-image Export is for: the ticked one, else the
    // one the gallery says is open.
    const target = zip ? null : (ticked[0] ?? photos.find((p) => p.id === activePhotoId) ?? null);
    if (target && (target.id !== activePhotoId || target.id !== documentPhotoId)) {
      // Not open, or open in the gallery only (a failed or unfinished load):
      // open it, which retries a failed load.
      await depsRef.current.openPhoto(target);
      // It failed to load (its own toast says so), or another photo was
      // picked meanwhile: the document isn't that photo, so don't offer to
      // export it as if it were.
      const now = useGalleryStore.getState();
      if (now.activePhotoId !== target.id || now.documentPhotoId !== target.id) return;
    }
    exportingFor.current = zip ? undefined : (target?.id ?? null);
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
