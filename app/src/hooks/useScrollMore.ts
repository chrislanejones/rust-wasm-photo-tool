// app/src/hooks/useScrollMore.ts
//
// "Is there more down there?" for a scroll box whose scrollbar you can't see.
//
// macOS (and Windows' "auto-hide scroll bars") draw OVERLAY scrollbars that only
// appear while you scroll. A panel that overflows by a few controls then looks
// exactly like one that fits: nothing says the Apply button is below the fold.
// This reports which edges have hidden content so the box can fade that edge
// (`.scroll-more` in styles.css) and offer a "more below" nudge that scrolls.
//
// Re-measures on scroll, on the box resizing, and on its content resizing or
// changing — a tool switch swaps the whole panel body without the box itself
// changing size, so observing the box alone would miss it.
import { useCallback, useEffect, useState, type RefObject } from "react";
import { SETTINGS_FLOOR_REM } from "@/lib/layout";

/** Under this many px of hidden content, treat the edge as reached — sub-pixel
 *  layout leaves 0.5px "overflows" that would otherwise flicker the cue on. */
const SLACK = 2;

export interface ScrollMore {
  /** Content is hidden above the visible top edge. */
  above: boolean;
  /** Content is hidden below the visible bottom edge. */
  below: boolean;
  /** Scroll down most of a page (smooth unless the user asked for less motion). */
  scrollDown: () => void;
  /** Height of a bar stuck to the box's bottom edge (a descendant marked
   *  `data-sticky-bottom`, e.g. Resize & Compress's Apply) while content is
   *  hidden below it; 0 otherwise. The fade, the nudge and focus scrolling
   *  (scroll-padding) end above it instead of under it. */
  insetBottom: number;
  /** A sticky-bottom bar would leave the visible settings under their 9rem
   *  floor (200% zoom), so it stays a plain footer at the end of the scroll:
   *  set `data-sticky-off` on the box. */
  stickyOff: boolean;
}

export function useScrollMore(ref: RefObject<HTMLElement | null>): ScrollMore {
  const [above, setAbove] = useState(false);
  const [below, setBelow] = useState(false);
  const [insetBottom, setInsetBottom] = useState(0);
  const [stickyOff, setStickyOff] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      setAbove(el.scrollTop > SLACK);
      const hidden = el.scrollHeight - el.clientHeight - el.scrollTop > SLACK;
      setBelow(hidden);
      // A bar sticks only while the settings above it keep their floor: it
      // must not turn a short box into a slit (at 200% zoom the docked body
      // is 95px and the bar 57). Read from the box and the bar's own sizes,
      // which sticking does not change, so the answer cannot flip-flop.
      const bar = el.querySelector<HTMLElement>("[data-sticky-bottom]");
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const off = !!bar && el.clientHeight - bar.offsetHeight < SETTINGS_FLOOR_REM * rem;
      setStickyOff(off);
      // Only while something is hidden below is the bar actually stuck over
      // content; at the end of the scroll it sits in its own place.
      setInsetBottom(bar && hidden && !off ? bar.offsetHeight : 0);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    el.addEventListener("scroll", schedule, { passive: true });

    const resize = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    const observeChildren = () => {
      if (!resize) return;
      resize.disconnect();
      resize.observe(el);
      for (const child of Array.from(el.children)) resize.observe(child);
    };
    observeChildren();
    const mutation =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(() => {
            observeChildren();
            schedule();
          })
        : null;
    mutation?.observe(el, { childList: true, subtree: true });

    return () => {
      if (frame) cancelAnimationFrame(frame);
      el.removeEventListener("scroll", schedule);
      resize?.disconnect();
      mutation?.disconnect();
    };
  }, [ref]);

  const scrollDown = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ top: Math.round(el.clientHeight * 0.75), behavior: reduce ? "auto" : "smooth" });
  }, [ref]);

  return { above, below, scrollDown, insetBottom, stickyOff };
}
