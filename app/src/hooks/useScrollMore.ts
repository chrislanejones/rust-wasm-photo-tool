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
//
// And when a MOVE inside it ends. A transform changes the scrollable overflow
// without resizing anything: a panel sliding in pokes a few px past the floor
// for its first frames. Since 12-10-2026 a commit can sit flush on that floor
// (`PanelActionBar foot`, `[data-panel-foot]`), so the poke read as "more
// below" and, with nothing left to re-measure, the cue could stay up over the
// Batch Run button. The stretched wrapper's vertical clip (v9.98) stops that
// poke; this is the hook's own guard for any other move: a style or class
// change inside (a JS-driven animation's frames) re-measures, and so does the
// end of any Web Animation inside the box. From #603, 12-11-2026.
import { useCallback, useEffect, useState, type RefObject } from "react";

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
}

export function useScrollMore(ref: RefObject<HTMLElement | null>): ScrollMore {
  const [above, setAbove] = useState(false);
  const [below, setBelow] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      setAbove(el.scrollTop > SLACK);
      setBelow(el.scrollHeight - el.clientHeight - el.scrollTop > SLACK);
    };
    // Web Animations (CSS and WAAPI-driven motion) fire no DOM event when
    // they end: wait on each one's `finished`, once per animation.
    const watched = new WeakSet<Animation>();
    let alive = true;
    const watchAnimations = () => {
      for (const anim of el.getAnimations?.({ subtree: true }) ?? []) {
        if (watched.has(anim)) continue;
        watched.add(anim);
        anim.finished.then(
          () => alive && schedule(),
          () => alive && schedule(),
        );
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    watchAnimations();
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
        ? new MutationObserver((records) => {
            if (records.some((r) => r.type === "childList")) observeChildren();
            watchAnimations();
            schedule();
          })
        : null;
    mutation?.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class"] });

    return () => {
      alive = false;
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

  return { above, below, scrollDown };
}
