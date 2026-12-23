// Measures the stage for the Previous / Next pair and keeps the answer in step
// with it (the rule itself: photoNavPlacement.ts). Reads layout only; the
// canvas, its Fit and every panel are left exactly as they are.
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { PhotoEntry } from "./GalleryBar";
import { placePhotoNav, type NavBox, type NavPlacement } from "./photoNavPlacement";

/** Long enough for a panel's slide to settle. */
const FOLLOW_MS = 700;
/** Closer together than the smallest edit handle (9px) is wide. */
const PROBE_GAP = 8;
const BAR: NavPlacement = { mode: "bar" };

const boxOf = (el: Element): NavBox => {
  const r = el.getBoundingClientRect();
  return { l: r.left, t: r.top, r: r.right, b: r.bottom };
};

/** Does anything on the stage but its empty backdrop take a press in `box`? */
function stageTakes(main: Element, wrapper: Element, box: NavBox): boolean {
  if (typeof document.elementsFromPoint !== "function") return false;
  const along = (from: number, to: number) => {
    const steps = Math.ceil((to - from - 2) / PROBE_GAP);
    return Array.from({ length: steps + 1 }, (_, i) => from + 1 + (i * (to - from - 2)) / steps);
  };
  const ys = along(box.t, box.b);
  for (const x of along(box.l, box.r)) {
    for (const y of ys) {
      const at = document.elementsFromPoint(x, y);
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
    // They take no press, so the hit test below can't see them.
    rulers: Number(main.querySelector<SVGElement>("[data-canvas-rulers]")?.dataset.canvasRulers ?? 0),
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

  // A press in progress (a handle drag, a pan) never moves the arrows; the
  // release measures again. Kept out of the effect below, which starts over
  // when a photo's size changes and would forget the press.
  const held = useRef(false);
  const remeasure = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    const down = () => { held.current = true; };
    const up = () => { held.current = false; remeasure.current?.(); };
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", up, true);
    return () => {
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointerup", up, true);
      window.removeEventListener("pointercancel", up, true);
    };
  }, []);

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
      if (!held.current) apply(measure(latest.current.photos, vertical ? null : stripRef.current));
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
    remeasure.current = soon;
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
    return () => {
      remeasure.current = null;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvasMo.disconnect();
      stageMo.disconnect();
      window.removeEventListener("resize", follow);
    };
  }, [active, vertical, stripRef, sizes]);

  return placement;
}
