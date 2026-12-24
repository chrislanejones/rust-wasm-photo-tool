// The histogram as a fixed footer on Enhance › Adjustments, Levels and
// Presets (10-08). It sits OUTSIDE the sidebar's scrolling body, so it stays
// still while the sliders above it — down to Highlights, Blur and Sharpen —
// scroll. Same chart as Review › Histogram (HistogramView), same inputs.
//
// …unless the card is too short to give both a readable height. The chart
// keeps a 9rem floor (under it, it stops being readable), and so does the
// settings body: when pinning the footer would leave the settings under 9rem
// — 200% zoom docks a 264px card whose rail alone takes 132px, and the pinned
// floor left the sliders a 22px window — the footer joins the end of the
// body's scroll instead, at its floor. Nothing is hidden or shrunk: the
// settings get the whole height and the chart is one scroll away
// (docs/06.1-UI-Consistency.md §12.3).
import { useEffect, useState, type RefObject } from "react";
import { useT } from "@/lib/i18n";
import { HistogramView, type HistMode } from "@/features/canvas/HistogramView";

export interface HistogramFooterProps {
  getHistogram: () => Promise<Uint32Array | null>;
  /** Changes whenever the pixels may have — the chart re-reads on a change. */
  signature: string;
  photoKey: string;
  /** The chart's channel, owned above the footer so moving between pinned
   *  and inline (a remount) keeps Luma as Luma. */
  mode?: HistMode;
  onModeChange?: (mode: HistMode) => void;
}

/** The floor shared by the chart and the settings body, in rem (`min-h-36`). */
const HISTOGRAM_FLOOR_REM = 9;
/** What the pinned footer's basis takes off a third of the column
 *  (`basis-[calc(33.333%_-_13px)]`; see the note in the component). */
export const HISTOGRAM_BASIS_TRIM_PX = 13;

/**
 * Whether the footer can stay pinned under the scrolling body.
 *
 * `columnPx` is the content height of the column holding rail, body and
 * footer (what the footer's `33.333%` basis resolves against); `railPx` the
 * tool rail above the body; `floorPx` 9rem in px. Pinned, the footer is
 * max(floor, a third less 13px), and the body gets what remains: it stays
 * pinned while that remainder is at least the same floor.
 *
 * Read from the layout, never from where the footer currently is, so the
 * answer cannot flip-flop as it moves.
 */
export function histogramFits(columnPx: number, railPx: number, floorPx: number): boolean {
  const footer = Math.max(floorPx, columnPx / 3 - HISTOGRAM_BASIS_TRIM_PX);
  return columnPx - railPx - footer >= floorPx;
}

/** Measures the column and the rail and says where the footer goes. Pinned
 *  until measured, which is where it was before this existed. */
export function useHistogramPinned(
  columnRef: RefObject<HTMLElement | null>,
  railRef: RefObject<HTMLElement | null>,
  enabled: boolean,
): boolean {
  const [pinned, setPinned] = useState(true);
  useEffect(() => {
    const column = columnRef.current;
    const rail = railRef.current;
    if (!enabled || !column || !rail || typeof ResizeObserver === "undefined") return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const cs = getComputedStyle(column);
      const content = column.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      setPinned(histogramFits(content, rail.offsetHeight, HISTOGRAM_FLOOR_REM * rem));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    const ro = new ResizeObserver(schedule);
    ro.observe(column);
    ro.observe(rail);
    return () => {
      ro.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [columnRef, railRef, enabled]);
  return pinned;
}

export function HistogramFooter({
  getHistogram,
  signature,
  photoKey,
  mode,
  onModeChange,
  pinned = true,
}: HistogramFooterProps & {
  /** false: rendered as the last thing INSIDE the scrolling body, at its
   *  floor, because pinned it would leave the settings under 9rem. */
  pinned?: boolean;
}) {
  const t = useT();
  return (
    // Pinned: a THIRD of the card, not a fixed 144px (10-08): sized like
    // Review's histogram when it holds one of three slots — measured 187 /
    // 220 / 280px of chart at 800 / 900 / 1080px windows, where the fixed
    // footer drew 110 at every size. Less 13px: Review's section head is
    // taller than this label, so a plain third drew the chart 13px taller
    // than Review's. The 9rem floor keeps a short window readable.
    // Inline: the same floor and rule, its own height, and -mx so the rule
    // runs edge to edge like the pinned one inside the body's padding.
    <div
      data-testid="histogram-footer"
      data-placement={pinned ? "pinned" : "inline"}
      className={
        pinned
          ? "flex shrink-0 basis-[calc(33.333%_-_13px)] min-h-36 flex-col gap-1.5 border-t border-border px-panel pt-3"
          : "-mx-panel flex h-36 shrink-0 flex-col gap-1.5 border-t border-border px-panel pt-3"
      }
    >
      <span className="text-2xs text-theme-muted-foreground">{t("commands.toolbar.histogram")}</span>
      <HistogramView getHistogram={getHistogram} signature={signature} photoKey={photoKey} active mode={mode} onModeChange={onModeChange} />
    </div>
  );
}
