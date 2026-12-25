// What the Previous / Next photo pair knows and does (drawn by PhotoNav.tsx).
import { useLayoutEffect, useRef, type RefObject } from "react";
import { useIsPresent } from "framer-motion";
import { toast } from "sonner";
import { usePenSession } from "@/features/canvas/penSession";
import { t, useT } from "@/lib/i18n";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { useScreenshotCompareStore } from "@/stores/useScreenshotCompareStore";
import { useToolStore } from "@/stores/useToolStore";
import type { PhotoEntry } from "./GalleryBar";
import type { NavPlacement } from "./photoNavPlacement";
import { usePhotoNavPlacement } from "./usePhotoNavPlacement";

export type PhotoNavDir = -1 | 1;

export interface PhotoNavState {
  placement: NavPlacement;
  /** 0-based place of the open photo, and how many there are. */
  index: number;
  total: number;
  /** Why both arrows wait, or null. */
  held: string | null;
  step: (dir: PhotoNavDir, byKeyboard: boolean) => void;
}

/** A pasted picture, pen path or Smart Callout that is still being placed. An
 *  open shape or text is not one: the switch commits it to its own photo. */
function placementOpen(): boolean {
  return (
    usePenSession.getState().anchorCount > 0 ||
    document.querySelector("[data-paste-overlay], [data-callout-pending]") !== null
  );
}

/** Null when there is nothing to step to: under two photos, no open photo, the
 *  phone (MobileShell has its own arrows), or a Gallery on its way out. */
export function usePhotoNav(
  photos: PhotoEntry[],
  activeId: string | null,
  onSelect: (entry: PhotoEntry) => void,
  stripRef: RefObject<HTMLElement | null>,
  vertical: boolean,
): PhotoNavState | null {
  const text = useT();
  const { mobile } = useBreakpoint();
  const present = useIsPresent();
  const batch = useToolStore((s) => s.activeTool === "emoji");
  // Opening another photo ends a comparison and forgets its two picks.
  const comparing = useScreenshotCompareStore((s) => s.otherId !== null || s.pending !== null);
  const index = photos.findIndex((p) => p.id === activeId);
  const shown = !mobile && present && photos.length > 1 && index >= 0;

  // When the pair moves between the stage and the bar its buttons are new
  // ones: the focused arrow hands focus to its twin.
  const refocus = useRef<string | null>(null);
  const placement = usePhotoNavPlacement(photos, stripRef, vertical, shown && !batch, () => {
    refocus.current =
      document.activeElement?.closest<HTMLElement>("[data-photo-nav]")?.dataset.photoNav ?? null;
  });
  useLayoutEffect(() => {
    if (!refocus.current) return;
    document.querySelector<HTMLElement>(`[data-photo-nav="${refocus.current}"]`)?.focus({ preventScroll: true });
    refocus.current = null;
  }, [placement.mode]);

  if (!shown) return null;
  return {
    placement,
    index,
    total: photos.length,
    held: comparing ? text("gallery.nav.comparing") : null,
    step: (dir, byKeyboard) => {
      const next = photos[index + dir];
      if (!next || comparing) return;
      // A mouse press outside one has already placed it on this photo, as a
      // press on a thumbnail does. A key press has not, and must not: switching
      // now would carry it onto the next photo. So stay.
      if (byKeyboard && placementOpen()) {
        toast.info(t("gallery.nav.finishEdit"), { id: "photo-nav-open-edit" });
        return;
      }
      onSelect(next);
    },
  };
}
