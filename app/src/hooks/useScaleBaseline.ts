import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import type { ScrubEditKind, ScrubNumberFieldProps } from "@/components/ui/scrub-number-field";

type Dims = { width: string; height: string };

/**
 * What a Scale box puts back on a cancelled edit: the WIDTH AND HEIGHT it
 * started from, not the percent (CodeRabbit on #607, 12-11-2026).
 *
 * Scale is one percent over two sides. With the aspect lock off the sides need
 * not be in proportion (1000×1000 set to 500×700), and the percent handler
 * sets both from the original, so restoring the starting percent (50) gave
 * 500×500. The Scale box now reports each baseline it takes
 * (`ScrubNumberField` `onBaseline`) and calls `onRestore` instead of
 * `onChange(start)`; this hook keeps the two sides at each baseline and puts
 * them back. Shared by Edit › Canvas Size (`CanvasResize`) and Resize &
 * Compress (`ResizeSettings`), the two places that draw the box.
 *
 * `setBoth` is the owner's percent handler's setter: it records the sides the
 * moment they are set, so a baseline taken in the same event (Enter on a value
 * the field clamps) keeps the sides that value set, not the last render's.
 */
export function useScaleBaseline(
  width: string,
  height: string,
  setWidth: (v: string) => void,
  setHeight: (v: string) => void,
) {
  const now = useRef<Dims>({ width, height });
  // Changes from elsewhere (the W/H boxes, Reset, a new photo).
  useLayoutEffect(() => {
    now.current = { width, height };
  }, [width, height]);
  const kept = useRef<Partial<Record<ScrubEditKind, Dims>>>({});

  const setBoth = useCallback(
    (w: string, h: string) => {
      now.current = { width: w, height: h };
      setWidth(w);
      setHeight(h);
    },
    [setWidth, setHeight],
  );
  const onBaseline = useCallback((kind: ScrubEditKind) => {
    kept.current[kind] = now.current;
  }, []);
  const onRestore = useCallback(
    (kind: ScrubEditKind) => {
      const k = kept.current[kind];
      if (k) setBoth(k.width, k.height);
    },
    [setBoth],
  );
  const restoreBaseline = useMemo<Pick<ScrubNumberFieldProps, "onBaseline" | "onRestore">>(
    () => ({ onBaseline, onRestore }),
    [onBaseline, onRestore],
  );
  return { setBoth, restoreBaseline };
}
