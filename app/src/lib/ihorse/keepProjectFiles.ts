// The photo → file pairs across a page's life (Night 5, ADR-117 §6): read the
// stored ones when the editor starts, and forget a photo's file when the photo
// leaves the gallery (deleted, or Delete All), so the store never names a file
// for a photo that is gone.
import { useGalleryStore } from "@/stores/useGalleryStore";
import { loadRecentProjects } from "./recentProjects";
import { forgetProjectHandle, loadRememberedProjectHandles } from "./saveTarget";

/** Start keeping them. Returns the unsubscribe. */
export function keepProjectFiles(): () => void {
  void loadRememberedProjectHandles();
  void loadRecentProjects(); // what outlives its photo (ADR-117 §9)
  return useGalleryStore.subscribe((now, before) => {
    if (now.photos === before.photos) return;
    const still = new Set(now.photos.map((p) => p.id));
    for (const p of before.photos) if (!still.has(p.id)) forgetProjectHandle(p.id);
  });
}
