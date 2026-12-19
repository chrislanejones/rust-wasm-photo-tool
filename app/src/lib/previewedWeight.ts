// The file size the Resize & Compress panel is showing right now, so the
// status bar can show the same one.
//
// The panel reads what the photo would weigh as the previewed format, size and
// quality. The status bar read the stored file. Two sizes for one photo, on
// screen together: 96 KB in the panel, 15 KB in the bar (12-18-2026). While
// the panel is open the bar now prints the panel's own text; with it closed
// there is only the stored file, and the bar goes back to that.
//
// The TEXT is shared, not the byte count, so the two can't round differently.
// A module store like lib/saveStatus.ts: this must never be persisted.
import { useSyncExternalStore } from "react";

export interface PreviewedWeight {
  photoId: string;
  /** Exactly what the panel prints ("≈ 96 KB"); null while it measures. */
  text: string | null;
}

let current: PreviewedWeight | null = null;
const listeners = new Set<() => void>();

export function setPreviewedWeight(next: PreviewedWeight | null): void {
  if (next?.photoId === current?.photoId && next?.text === current?.text) return;
  current = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function usePreviewedWeight(): PreviewedWeight | null {
  return useSyncExternalStore(subscribe, () => current, () => null);
}
