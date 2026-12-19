// Which of the gallery's ticks Export acts on.
//
// While Batch is open the same checkboxes are named "Exception": they mark the
// photos a Batch run leaves out or treats differently, the opposite of "these
// are the ones I want". So there Export ignores them and offers the open photo
// or all, as it always did.
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useToolStore } from "@/stores/useToolStore";

const NONE: ReadonlySet<string> = new Set();
const batchOpen = (s: { activeTool: string }) => s.activeTool === "emoji"; // the Batch tool's id

export function exportTicks(): ReadonlySet<string> {
  return batchOpen(useToolStore.getState()) ? NONE : useGalleryStore.getState().selectedIds;
}

export function useExportTicks(): ReadonlySet<string> {
  const ids = useGalleryStore((s) => s.selectedIds);
  return useToolStore(batchOpen) ? NONE : ids;
}
