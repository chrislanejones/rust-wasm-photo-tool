// The A/B divider's look: the line and a side chip per half. Out of
// CompareSlider.tsx so Export's Edited | Export comparison (components/
// ExportCompare.tsx) draws the same divider — the canvas compare renders
// exactly what it rendered before.
import { ChevronLeft, ChevronRight } from "lucide-react";
import { COMPARE_LABEL_ROOM } from "@/lib/comparePhotoRect";

/** One side's chip. Left: plain white (untouched), squared against the
 *  divider; right: the warm accent (the edit). */
export function CompareChip({ side, children }: { side: "left" | "right"; children: React.ReactNode }) {
  return side === "left" ? (
    <span
      className="flex items-center gap-1 py-1 pl-2 pr-1.5 rounded-l-md border-r-2 border-on-photo bg-black/75 text-2xs text-on-photo font-mono whitespace-nowrap"
      style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.45)" }}
    >
      <ChevronLeft size={12} strokeWidth={2.5} aria-hidden="true" />
      {children}
    </span>
  ) : (
    <span
      className="flex items-center gap-1 py-1 pl-1.5 pr-2 rounded-r-md border-l-2 border-on-photo bg-black/75 text-2xs text-theme-primary font-mono whitespace-nowrap"
      style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.45)" }}
    >
      {children}
      <ChevronRight size={12} strokeWidth={2.5} aria-hidden="true" />
    </span>
  );
}

/**
 * The divider line at `position` (0..1) across a box `width` px wide, and the
 * two chips. Fills its positioned parent; draws nothing that takes a pointer.
 */
export function CompareDividerChrome({
  position,
  width,
  left,
  right,
}: {
  position: number;
  width: number;
  left: string;
  right: string;
}) {
  const clipPercent = position * 100;
  const leftRoom = width * position >= COMPARE_LABEL_ROOM;
  const rightRoom = width * (1 - position) >= COMPARE_LABEL_ROOM;
  return (
    <>
      {/* Divider line */}
      <div
        className="absolute top-0 bottom-0 w-0.5 bg-on-photo pointer-events-none"
        style={{
          left: `${clipPercent}%`,
          transform: "translateX(-50%)",
          boxShadow: "0 0 8px rgba(0,0,0,0.5), 0 0 2px rgba(0,0,0,0.3)",
        }}
      />

      {/*
        SIDE LABELS. They used to be children of the divider and centered on it
        (`left-1/2 -translate-x-1/2`), which is why they could not be read: each
        chip sat half over the original and half over the edit, so it named
        NEITHER side — and stacked diagonally (one top, one bottom) there was
        nothing left tying either word to a picture. Centered on the line they
        also hung off the photo onto the workspace backdrop once the handle
        neared an edge.

        Now each chip lives inside its OWN half and says so four ways at once:
        position (fully on its side), a chevron pointing out into that side, a
        tab shape squared off against the divider and rounded on the outside,
        and color (plain white = untouched, warm accent = the edit). Each half
        is its own overflow-clipped box, so a chip can never cross the divider
        or leave the image — the thing that put text on the canvas backdrop.
      */}
      <div className="absolute inset-x-0 top-3 flex items-start pointer-events-none select-none">
        <div
          className="flex min-w-0 justify-end overflow-hidden transition-opacity duration-150"
          style={{ width: `${clipPercent}%`, opacity: leftRoom ? 1 : 0 }}
        >
          <CompareChip side="left">{left}</CompareChip>
        </div>
        <div
          className="flex min-w-0 justify-start overflow-hidden transition-opacity duration-150"
          style={{ width: `${100 - clipPercent}%`, opacity: rightRoom ? 1 : 0 }}
        >
          <CompareChip side="right">{right}</CompareChip>
        </div>
      </div>
    </>
  );
}
