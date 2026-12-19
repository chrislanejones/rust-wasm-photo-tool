import { useCallback, useEffect, useRef, type RefObject } from "react";

// SCROLL ANCHOR. The tiles change size with the window (styles.css,
// "ADAPTIVE GALLERY"): 96px to 80px in a short window, and the docked
// grid's gaps by its height. A scroll offset in pixels then points at a
// different photo, so the strip remembers WHICH tile was first in view and
// how far into it, and puts that tile back after a resize. Layout only:
// nothing is re-selected, re-opened or re-decoded.
export function useScrollAnchor(
  stripRef: RefObject<HTMLDivElement | null>,
  vertical: boolean,
  updateScrollState: () => void,
  /** Changes when tiles are added or removed, or the strip moves: re-attach. */
  attachKey: string,
): void {
  // null: the photos are at their start, and stay there.
  const anchorRef = useRef<{ id: string; into: number } | null>(null);
  // What scrolls the photos. Docked, under 360px of column (the "very short"
  // band) the grid stops scrolling and the whole card does, so the anchor is
  // read from, and put back on, whichever of the two scrolls right now. That
  // is what carries the first photo in view across that band in both
  // directions.
  const scroller = useCallback((): HTMLElement | null => {
    const el = stripRef.current;
    if (!el) return null;
    if (vertical && getComputedStyle(el).overflowY === "visible") {
      return el.closest<HTMLElement>(".gallery-dock-card") ?? el;
    }
    return el;
  }, [stripRef, vertical]);
  const readAnchor = useCallback(() => {
    const el = stripRef.current;
    const sc = scroller();
    if (!el || !sc) return;
    if ((vertical ? sc.scrollTop : sc.scrollLeft) <= 1) {
      anchorRef.current = null;
      return;
    }
    const box = sc.getBoundingClientRect();
    const start = vertical ? box.top : box.left;
    for (const tile of el.querySelectorAll<HTMLElement>("[data-id]")) {
      const r = tile.getBoundingClientRect();
      const [a, b] = vertical ? [r.top, r.bottom] : [r.left, r.right];
      if (b > start + 1) {
        anchorRef.current = { id: tile.dataset.id!, into: b > a ? Math.max(0, (start - a) / (b - a)) : 0 };
        return;
      }
    }
    anchorRef.current = null;
  }, [stripRef, vertical, scroller]);
  const restoreAnchor = useCallback(() => {
    const el = stripRef.current;
    const sc = scroller();
    const anchor = anchorRef.current;
    if (!el || !sc || !anchor) return;
    const tile = el.querySelector<HTMLElement>(`[data-id="${CSS.escape(anchor.id)}"]`);
    if (!tile) return;
    const box = sc.getBoundingClientRect();
    const r = tile.getBoundingClientRect();
    const delta = vertical
      ? r.top + anchor.into * r.height - box.top
      : r.left + anchor.into * r.width - box.left;
    if (Math.abs(delta) < 1) return;
    if (vertical) sc.scrollTop += delta;
    else sc.scrollLeft += delta;
  }, [stripRef, vertical, scroller]);

  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;
    updateScrollState();
    readAnchor();
    // A scroll counts only from the element that scrolls the photos now: when
    // the band changes, the one that stopped scrolling snaps to its start and
    // says so, and that must not wipe the anchor before it is put back.
    const card = vertical ? el.closest<HTMLElement>(".gallery-dock-card") : null;
    const onScroll = (e: Event) => {
      updateScrollState();
      if (e.currentTarget === scroller()) readAnchor();
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    card?.addEventListener("scroll", onScroll, { passive: true });
    // The strip AND its last tile: a tile that changes size while the strip's
    // own box does not (a short window's 80px tiles in the same-width strip)
    // changes how far it can scroll, and the chevrons must follow.
    const ro = new ResizeObserver(() => {
      restoreAnchor();
      updateScrollState();
    });
    ro.observe(el);
    if (el.lastElementChild) ro.observe(el.lastElementChild);
    return () => {
      el.removeEventListener("scroll", onScroll);
      card?.removeEventListener("scroll", onScroll);
      ro.disconnect();
    };
  }, [updateScrollState, readAnchor, restoreAnchor, scroller, vertical, stripRef, attachKey]);
}
