// Measures the stage for the Previous / Next pair and keeps the answer in step
// with it (the rule itself: photoNavPlacement.ts). Reads layout only; the
// canvas, its Fit and every panel are left exactly as they are.
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { PhotoEntry } from "./GalleryBar";
import { NAV_SIZE, placePhotoNav, type NavBox, type NavPlacement } from "./photoNavPlacement";

/** Long enough for a panel's slide to settle. */
const FOLLOW_MS = 700;
const BAR: NavPlacement = { mode: "bar" };

const boxOf = (el: Element): NavBox => {
  const r = el.getBoundingClientRect();
  return { l: r.left, t: r.top, r: r.right, b: r.bottom };
};

/** Does anything on the stage but its empty backdrop take a press in `box`? */
function stageTakes(main: Element, wrapper: Element, box: NavBox): boolean {
  if (typeof document.elementsFromPoint !== "function") return false;
  const xs = box.r - box.l > 2 * NAV_SIZE ? [0.02, 0.2, 0.35, 0.5, 0.65, 0.8, 0.98] : [0.02, 0.5, 0.98];
  for (const fx of xs) {
    for (const fy of [0.02, 0.5, 0.98]) {
      const at = document.elementsFromPoint(box.l + fx * (box.r - box.l), box.t + fy * (box.b - box.t));
      // The loading veil covers the whole stage for a moment: not an obstacle.
      if (at.some((el) => main.contains(el) && !el.contains(wrapper) && !el.closest('[data-testid="switch-loading-veil"]')))
        return true;
    }
  }
  return false;
}

function measure(photos: readonly PhotoEntry[], strip: HTMLElement | null): NavPlacement {
  const main = document.getElementById("main-canvas");
  const wrapper = main?.querySelector<HTMLElement>(".canvas-wrapper");
  if (!main || !wrapper) return BAR;
  const free = boxOf(main);
  free.l = Math.max(0, free.l);
  free.r = Math.min(window.innerWidth, free.r);
  free.b = Math.min(window.innerHeight, free.b);
  // The strip floats over the foot of the stage. Its RESTING top, from layout:
  // a rect would follow its slide up and drag the arrows along.
  if (strip) {
    const bottom = parseFloat(getComputedStyle(strip).bottom) || 0;
    free.b = Math.min(free.b, window.innerHeight - bottom - strip.offsetHeight);
  }
  const pad = getComputedStyle(wrapper);
  const w = boxOf(wrapper);
  const fit: NavBox = {
    l: w.l + (parseFloat(pad.paddingLeft) || 0),
    r: w.r - (parseFloat(pad.paddingRight) || 0),
    t: w.t + (parseFloat(pad.paddingTop) || 0),
    b: w.b - (parseFloat(pad.paddingBottom) || 0),
  };
  const canvas = wrapper.querySelector("canvas.main-canvas");
  return placePhotoNav({
    free,
    fit,
    photos: photos.map((p) => ({ w: p.workingWidth || p.origWidth, h: p.workingHeight || p.origHeight })),
    canvas: canvas ? boxOf(canvas) : null,
    blocked: (box) => stageTakes(main, wrapper, box),
  });
}

const same = (a: NavPlacement, b: NavPlacement) => JSON.stringify(a) === JSON.stringify(b);

/** `active` false (one photo, Batch's grid, the phone) stays in the bar.
 *  `strip` is the wide Gallery's fixed box; null in the dock, where the
 *  Gallery is beside the stage, not over it. `onMove` runs just before the
 *  pair moves, while the old buttons are still in the page. */
export function usePhotoNavPlacement(
  photos: readonly PhotoEntry[],
  stripRef: RefObject<HTMLElement | null>,
  vertical: boolean,
  active: boolean,
  onMove: () => void,
): NavPlacement {
  const [placement, setPlacement] = useState<NavPlacement>(BAR);
  const latest = useRef({ photos, onMove, placement });
  latest.current = { photos, onMove, placement };
  const sizes = photos.map((p) => `${p.workingWidth || p.origWidth}x${p.workingHeight || p.origHeight}`).join();

  useLayoutEffect(() => {
    const apply = (next: NavPlacement) => {
      const now = latest.current;
      if (same(now.placement, next)) return;
      if (now.placement.mode !== next.mode) now.onMove();
      now.placement = next;
      setPlacement(next);
    };
    const main = active ? document.getElementById("main-canvas") : null;
    if (!main) {
      apply(BAR);
      return;
    }
    let raf = 0;
    let until = 0;
    // A press in progress (a handle drag, a pan) never moves the arrows; the
    // release measures again.
    let held = false;
    let canvas: Element | null = null;
    const watch = () => {
      const el = main.querySelector("canvas.main-canvas");
      if (el === canvas) return;
      if (canvas) ro.unobserve(canvas);
      canvasMo.disconnect();
      canvas = el;
      if (!el) return;
      ro.observe(el);
      // Zoom and pan are a transform, which no ResizeObserver sees.
      canvasMo.observe(el, { attributes: true, attributeFilter: ["style", "width", "height"] });
    };
    const read = () => {
      watch();
      if (!held) apply(measure(latest.current.photos, vertical ? null : stripRef.current));
    };
    const tick = () => {
      read();
      raf = performance.now() < until ? requestAnimationFrame(tick) : 0;
    };
    const soon = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const follow = () => {
      until = performance.now() + FOLLOW_MS;
      soon();
    };
    const down = () => { held = true; };
    const up = () => { held = false; soon(); };
    const ro = new ResizeObserver(soon);
    const canvasMo = new MutationObserver(soon);
    // An edit box, an action bar or the rulers coming or going.
    const stageMo = new MutationObserver(soon);
    read();
    follow();
    ro.observe(main);
    if (stripRef.current) ro.observe(stripRef.current);
    stageMo.observe(main, { childList: true, subtree: true });
    window.addEventListener("resize", follow);
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", up, true);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvasMo.disconnect();
      stageMo.disconnect();
      window.removeEventListener("resize", follow);
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", up, true);
    };
  }, [active, vertical, stripRef, sizes]);

  return placement;
}
