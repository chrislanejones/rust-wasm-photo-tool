// Download All / ZIP, out of AppShell and into the one async grammar
// (Plan C §3). It used to show NOTHING: the dialog closed, N composites and
// encodes and a generateAsync ran with no progress, and a failure anywhere
// threw the whole ZIP away without a word (called bare, no catch).
//
// Now: a progress toast ("Zipping 3 of 12…"), a timeout, a photo that cannot
// be read is SKIPPED and counted instead of sinking the archive, and a real
// failure is an Error toast with Try again. The dialog has already closed, so
// the toast is this flow's surface; the states are the hook's.
import { useCallback, useRef } from "react";
import { toast } from "@/components/ui/sonner";
import { t } from "@/lib/i18n";
import { useAsyncTask } from "@/hooks/useAsyncTask";
import type { useEditPersistence } from "@/hooks/useEditPersistence";
import { getOriginal } from "@/lib/dexie/originalsAdapter";
import { compositeSavedEdit, encodeRgba, EXT, includeCanvasInExport } from "@/lib/exportImage";
import { resolveExportSource } from "@/lib/batchExportPlan";
import { untouchedZipEntry } from "@/lib/zipEntry";
import { readExifTiff } from "@/lib/exif";
import { CAMERA_INFO_LABEL, cameraInfoForReencoded, cameraInfoOf, carriesSourceTiff } from "@/lib/exif/cameraInfo";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import type { ImageHorseTool } from "stamp_tool";
import { makeWorkingCopy } from "@/lib/workingCopy";
import { findRecipe, recipeFileStem } from "@/lib/exportRecipes";
import { applyRecipe } from "@/lib/applyRecipe";
import { readPreferences } from "@/lib/preferences";
import { patternNeedsNameFacts } from "@/lib/nameTokens";
import { loadNameFacts } from "@/lib/photoNameFacts";
import { useZipRecipeStore } from "@/stores/useZipRecipeStore";

import { revokeObjectUrlLater } from "@/lib/revokeObjectUrlLater";
import { recipeName } from "@/lib/recipeText";

type Persistence = ReturnType<typeof useEditPersistence>;
type Format = Parameters<typeof encodeRgba>[3];

interface ZipDeps {
  activePhotoId: string | null;
  /** The active photo has edits not yet saved to the edit store. */
  activeChanged: boolean;
  toolRef: React.MutableRefObject<ImageHorseTool | null>;
  exportFormat: Format;
  quality: number;
  canvasBgTransparent: boolean;
  exportCanvasBackground: Parameters<typeof includeCanvasInExport>[0]["exportCanvasBackground"];
  loadPhotoEdit: Persistence["loadPhotoEdit"];
  savePhotoEdit: Persistence["savePhotoEdit"];
}

/** Ten minutes: a 100-photo gallery re-encoded on a slow laptop, with room. */
const ZIP_TIMEOUT_MS = 600_000;

/** Larger than any photo the pixel budget lets through: decode at full size. */
const FULL_RESOLUTION = Number.MAX_SAFE_INTEGER;

export function useZipExport(deps: ZipDeps) {
  const { run, state } = useAsyncTask();
  const toastId = useRef<string | number | undefined>(undefined);
  const submitting = useRef(false);
  const depsRef = useRef(deps);
  depsRef.current = deps;

  const exportZip = useCallback(
    async (list: PhotoEntry[], filename: string): Promise<void> => {
      if (list.length === 0 || submitting.current) return;
      submitting.current = true;
      try {
        const d = depsRef.current;
        toast.dismiss(toastId.current);
        toastId.current = toast.loading(t("toast.zip.progress", { n: 1, total: list.length }));
        const result = await run(
          async ({ setProgress, isCurrent }) => {
            // Persist the active photo's in-progress edits so every photo reads
            // uniformly from the edit store below.
            if (d.activeChanged && d.activePhotoId && d.toolRef.current) {
              await d.savePhotoEdit(d.activePhotoId, d.toolRef);
            }
            // No `isChanged` gate: the presence of a saved edit in storage is
            // the question, and it outlives a reload (see batchExportPlan.ts).
            const { default: JSZip } = await import("jszip");
            const zip = new JSZip();
            const usedNames = new Set<string>();
            let skipped = 0;
            // A recipe picked in the Export dialog reshapes every file in the
            // ZIP; without one this is the plain format-and-quality ZIP.
            const prefs = readPreferences();
            const recipe = findRecipe(useZipRecipeStore.getState().recipeId, prefs.exportRecipes);
            // Camera info (ADR-108): a recipe that saved its own choice uses
            // it; otherwise the one in the dialog / Settings › Security.
            const mode = recipe?.cameraInfo ?? cameraInfoOf(prefs);

            for (const [i, photo] of list.entries()) {
              if (!isCurrent()) return { skipped, mode };
              toast.loading(t("toast.zip.progress", { n: i + 1, total: list.length }), { id: toastId.current });
              setProgress(i / list.length);
              try {
                let bytes: Uint8Array<ArrayBuffer>;
                let mime: string;
                let ext: string;
                const { source, edit } = await resolveExportSource(photo.id, d.loadPhotoEdit);
                if (recipe) {
                  // The photo's pixels as they stand — its saved edit, else its
                  // stored file at full size — then the recipe on a copy.
                  let src: { pixels: Uint8Array; w: number; h: number };
                  if (source === "edit" && edit) {
                    src = await compositeSavedEdit(edit, {
                      excludeBackground: !includeCanvasInExport({
                        exportCanvasBackground: d.exportCanvasBackground,
                        format: recipe.format,
                        canvasBgTransparent: d.canvasBgTransparent,
                      }),
                    });
                  } else {
                    const orig = await getOriginal(photo.originalKey);
                    if (!orig) {
                      skipped++;
                      continue;
                    }
                    const decoded = await makeWorkingCopy(
                      new File([orig.bytes], orig.name, { type: orig.mimeType }),
                      FULL_RESOLUTION,
                    );
                    src = {
                      pixels: new Uint8Array(decoded.pixels.buffer, decoded.pixels.byteOffset, decoded.pixels.byteLength),
                      w: decoded.width,
                      h: decoded.height,
                    };
                  }
                  const made = await applyRecipe(src.pixels, src.w, src.h, recipe);
                  bytes = new Uint8Array(await made.blob.arrayBuffer());
                  mime = made.blob.type || "application/octet-stream";
                  ext = EXT[recipe.format];
                  let sourceTiff: Uint8Array<ArrayBuffer> | null = null;
                  if (carriesSourceTiff(mode, recipe.format)) {
                    const exifSrc = await getOriginal(photo.uploadKey ?? photo.originalKey);
                    if (exifSrc) sourceTiff = readExifTiff(new Uint8Array(exifSrc.bytes), exifSrc.mimeType);
                  }
                  bytes = cameraInfoForReencoded(bytes, recipe.format, mode, sourceTiff, made.width, made.height);
                  // `{date}` / `{original}` read the upload original once (cached by key).
                  const facts = patternNeedsNameFacts(recipe.pattern) ? await loadNameFacts(photo) : {};
                  const stem = recipeFileStem(recipe.pattern, {
                    name: photo.name || "image",
                    n: i + 1,
                    w: made.width,
                    h: made.height,
                    ext: ext.replace(/^\./, ""),
                    ...facts,
                  });
                  let name = `${stem}${ext}`;
                  for (let n = 2; usedNames.has(name); n++) name = `${stem}-${n}${ext}`;
                  usedNames.add(name);
                  zip.file(name, new Blob([bytes], { type: mime }));
                  continue;
                }
                if (source === "edit" && edit) {
                  // Honors Settings → "Photo only" like every other export path.
                  const { pixels, w, h } = await compositeSavedEdit(edit, {
                    excludeBackground: !includeCanvasInExport({
                      exportCanvasBackground: d.exportCanvasBackground,
                      format: d.exportFormat,
                      canvasBgTransparent: d.canvasBgTransparent,
                    }),
                  });
                  const enc = await encodeRgba(pixels, w, h, d.exportFormat, d.quality / 100);
                  bytes = new Uint8Array(await enc.arrayBuffer());
                  mime = enc.type || "application/octet-stream";
                  ext = EXT[d.exportFormat];
                  // The re-encode carries no EXIF; Keep all / Remove location
                  // transplant the original's (upright; GPS-free for location).
                  let sourceTiff: Uint8Array<ArrayBuffer> | null = null;
                  if (carriesSourceTiff(mode, d.exportFormat)) {
                    const src = await getOriginal(photo.uploadKey ?? photo.originalKey);
                    if (src) sourceTiff = readExifTiff(new Uint8Array(src.bytes), src.mimeType);
                  }
                  bytes = cameraInfoForReencoded(bytes, d.exportFormat, mode, sourceTiff, w, h);
                } else {
                  // Never edited, or compressed only: originalKey already holds
                  // the bytes to ship (lib/zipEntry.ts re-encodes when needed).
                  const orig = await getOriginal(photo.originalKey);
                  if (!orig) {
                    skipped++;
                    continue;
                  }
                  ({ bytes, mime, ext } = await untouchedZipEntry(orig, d.exportFormat, d.quality / 100, mode));
                }
                const base = photo.name || "image";
                let name = `${base}${ext}`;
                for (let n = 2; usedNames.has(name); n++) name = `${base}-${n}${ext}`;
                usedNames.add(name);
                zip.file(name, new Blob([bytes], { type: mime }));
              } catch (err) {
                // One unreadable photo is a skip, not the end of the archive.
                console.error("ZIP: skipped", photo.name, err);
                skipped++;
              }
            }
            if (skipped === list.length) throw new Error(t("toast.zip.noneRead"));
            if (!isCurrent()) return { skipped, mode };
            setProgress(null);
            toast.loading(t("toast.zip.packaging"), { id: toastId.current });
            const out = await zip.generateAsync({ type: "blob" }, ({ percent }) => {
              if (!isCurrent()) return;
              setProgress(percent / 100);
              toast.loading(t("toast.zip.packagingPercent", { percent: Math.round(percent) }), { id: toastId.current });
            });
            if (!isCurrent()) return { skipped, mode };
            const url = URL.createObjectURL(out);
            const a = document.createElement("a");
            a.href = url;
            a.download = filename;
            a.click();
            revokeObjectUrlLater(url);
            return { skipped, mode };
          },
          { timeoutMs: ZIP_TIMEOUT_MS, timeoutMessage: t("toast.zip.timedOut") },
        );

        toast.dismiss(toastId.current);
        if (result.status === "done") {
          const { skipped, mode } = result.value;
          const done = list.length - skipped;
          const usedRecipe = findRecipe(useZipRecipeStore.getState().recipeId, readPreferences().exportRecipes);
          toast.success(
            skipped > 0
              ? t("toast.zip.savedSome", { done, total: list.length, count: skipped })
              : t("toast.zip.saved", { count: list.length }),
            {
              description: usedRecipe
                ? t("toast.zip.recipe", { recipe: recipeName(usedRecipe), cameraInfo: CAMERA_INFO_LABEL[mode] })
                : mode === "location"
                  ? t("toast.zip.gpsRemoved")
                  : mode === "all"
                    ? t("toast.zip.exifRemoved")
                    : undefined,
            },
          );
        } else if (result.status === "failed") {
          toast.error(t("toast.zip.failed", { reason: result.error }), {
            duration: Infinity,
            action: { label: t("toast.tryAgain"), onClick: () => void exportZip(list, filename) },
          });
        }
      } finally { submitting.current = false; }
    },
    [run],
  );

  return { exportZip, state };
}
