// The gallery's Compress Image / Selected / All. Moved out of AppShell on
// 12-27, when it had to change:
//
// It compressed `originalKey`, the photo's stored file. While an edit is open
// or saved beside it, that file is still the picture from BEFORE the edit, so
// Compress wrote the old picture back and the thumbnail showed it. It now
// compresses the picture Export would write: the live canvas for the open
// photo, the saved edit for any other, the stored file when there is neither.
//
// Like every internal save it stores the PHOTO, never the artboard's canvas.
import { useCallback, useRef } from "react";
import type { ImageHorseTool } from "stamp_tool";
import { useAutoCompress, type CompressSource } from "@/hooks/useAutoCompress";
import type { useEditPersistence } from "@/hooks/useEditPersistence";
import { isPhotoSwitching } from "@/hooks/usePhotoSwitching";
import { toast } from "@/components/ui/sonner";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import { resolveExportSource } from "@/lib/batchExportPlan";
import { getOriginal, putOriginal } from "@/lib/dexie/originalsAdapter";
import { compositeSavedEdit, encodeRgba, hasTransparency, type ExportFormat } from "@/lib/exportImage";
import { t } from "@/lib/i18n";
import { deleteReplacedOriginal } from "@/lib/originalRefs";
import { autoCompressedPatch } from "@/lib/sizeDelta";
import { makeThumbnail } from "@/lib/workingCopy";
import { useGalleryStore } from "@/stores/useGalleryStore";

interface Deps {
  /** The open photo has edits the edit store may not hold yet. */
  activeChanged: boolean;
  toolRef: React.MutableRefObject<ImageHorseTool | null>;
  exportFormat: ExportFormat;
  quality: number;
  loadPhotoEdit: ReturnType<typeof useEditPersistence>["loadPhotoEdit"];
  loadPhotoFromEntry: (entry: PhotoEntry) => Promise<unknown> | void;
}

export function useGalleryCompress(deps: Deps) {
  const { progress, compressAll } = useAutoCompress();
  const depsRef = useRef(deps);
  depsRef.current = deps;

  /** The picture to compress, read when its turn comes: a batch takes a while,
   *  and the open photo can be edited or left in the meantime. */
  const loadSource = useCallback(async (id: string, format: ExportFormat): Promise<CompressSource | null> => {
    const d = depsRef.current;
    const entry = useGalleryStore.getState().photos.find((p) => p.id === id);
    if (!entry) return null;
    const orig = await getOriginal(entry.originalKey);
    if (!orig) return null;
    const storedSize = orig.bytes.byteLength;

    let picture: { pixels: Uint8Array; w: number; h: number } | null = null;
    const isOpen = () => !isPhotoSwitching() && useGalleryStore.getState().activePhotoId === id;
    if (d.activeChanged && isOpen() && d.toolRef.current) {
      const cap = await d.toolRef.current.capture_composite_excluding_background();
      // Left while the engine answered: the pixels may be the next photo's.
      if (isOpen()) picture = { pixels: cap.rgba, w: cap.width, h: cap.height };
      cap.free();
    }
    if (!picture) {
      const { edit } = await resolveExportSource(id, d.loadPhotoEdit);
      if (edit) picture = await compositeSavedEdit(edit, { excludeBackground: true });
    }
    if (!picture) return { file: new File([orig.bytes], orig.name, { type: orig.mimeType }), storedSize };

    // JPEG has no see-through pixels, so such a picture is saved as WebP
    // instead, the same as Apply (usePersistActiveCanvas).
    const seeThrough = format === "jpeg" && hasTransparency(picture.pixels);
    const png = await encodeRgba(picture.pixels, picture.w, picture.h, "png", 1);
    return {
      file: new File([png], `${orig.name.replace(/\.[^.]+$/, "")}.png`, { type: "image/png" }),
      storedSize,
      ...(seeThrough ? { format: "image/webp" } : {}),
    };
  }, []);

  const compress = useCallback(
    async (scope: "selected" | "all" = "all") => {
      const { photos, selectedIds, activePhotoId } = useGalleryStore.getState();
      // "selected" compresses the gallery multi-selection, or — when nothing is
      // multi-selected — just the active photo in the ring. "all" does everything.
      const targets =
        scope === "selected"
          ? selectedIds.size > 0
            ? photos.filter((p) => selectedIds.has(p.id))
            : photos.filter((p) => p.id === activePhotoId)
          : photos;
      const { quality, exportFormat } = depsRef.current;
      const format: ExportFormat = exportFormat === "png" ? "webp" : exportFormat;
      let savedAsWebp = false;

      await compressAll(
        targets.map((p) => ({
          id: p.id,
          name: p.name,
          load: async () => {
            const source = await loadSource(p.id, format);
            if (source?.format) savedAsWebp = true;
            return source;
          },
        })),
        // maxWidth/maxHeight ride the hook defaults (2500 a side) — Auto
        // Compress means "make it web-ready", and the budget loop inside the
        // hook owns the real size decisions.
        { quality: quality / 100, format: `image/${format}` },
        (id, nf, nu, encoded) => {
          URL.revokeObjectURL(nu); // We store to IDB, don't need the blob URL
          void (async () => {
            const photo = useGalleryStore.getState().photos.find((p) => p.id === id);
            if (!photo) return;
            const oldKey = photo.originalKey;
            const [newKey, newThumb] = await Promise.all([
              // The WRITTEN dims — the budget loop may have downscaled.
              putOriginal(nf, encoded.width, encoded.height),
              makeThumbnail(nf),
            ]);
            const updated = autoCompressedPatch(photo, nf, newKey, newThumb, encoded);
            useGalleryStore.getState().setPhotos((prev) => prev.map((x) => (x.id !== id ? x : { ...x, ...updated })));
            // The ACTIVE photo's canvas still holds the pre-compress pixels, and
            // the next persist (Apply Resize, a canvas op) would re-encode it over
            // the compressed file — undoing the compression and sending the
            // PageSpeed score into the red. Reload from the new bytes unless the
            // canvas has edits of its own (those win on the next save).
            const st = useGalleryStore.getState();
            if (st.activePhotoId === id && !st.hasBeenModified && !st.modifiedPhotos.has(id)) {
              const fresh = st.photos.find((x) => x.id === id);
              if (fresh) void depsRef.current.loadPhotoFromEntry(fresh);
            }
            // Collect the file this photo stopped pointing at, AFTER the state
            // update so the gallery read here already sees the new key.
            void deleteReplacedOriginal({
              oldKey,
              newKey,
              photoId: id,
              photos: useGalleryStore.getState().photos,
            });
          })();
        },
      );
      if (savedAsWebp) toast.info(t("toast.canvas.savedAsWebp"));
      // NOTE: intentionally does NOT set `hasBeenModified` — Auto Compress is a
      // batch op over stored files and must not light the active photo's modified
      // dot. Its result is tracked separately via `imageSavings`.
    },
    [compressAll, loadSource],
  );

  return { progress, compress };
}
