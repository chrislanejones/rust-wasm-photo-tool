// The full-screen gallery's zoom: Fit, 100% and the steps between.
//
// Pure arithmetic plus one small hook, so the rules can be tested without a
// layout engine (jsdom has none):
//
//   · FIT is the whole photo inside the stage, never upscaled (a photo
//     smaller than the stage shows at 100%, as it always has).
//   · 100% is one decoded image pixel to one CSS pixel. Browser zoom still
//     scales CSS pixels, which is what a reader at 200% asked for.
//   · Zoom in / out step through Fit and the fixed levels above it, so both
//     Fit and 100% are always one of the stops.
//   · PAN is the offset of the photo's centre from the stage's centre, in CSS
//     pixels. An axis the photo fits on is centred (offset 0); an axis it
//     overflows is held so no edge comes inside the stage. It is clamped on
//     every write AND on every read, so a resize or the filmstrip toggling
//     never leaves the photo stranded off one side.
//   · The state is keyed by photo: a flip to another photo reads as Fit
//     without an effect resetting it (the same trick useViewerOriginal uses
//     for its result).
//
// Zoom and pan only change the `<img>`'s CSS box. The source is decoded once,
// by useViewerOriginal; nothing here decodes again.
import { useCallback, useState } from "react";

export interface Size {
  w: number;
  h: number;
}
export interface Pan {
  x: number;
  y: number;
}

/** The stops above Fit. 100% is one of them on purpose. */
const ZOOM_LEVELS = [0.25, 0.5, 1, 2, 4] as const;
/** Two scales this close are the same stop (float noise from a division). */
const EPS = 1e-3;

const known = (s: Size | null): s is Size => !!s && s.w > 0 && s.h > 0;

/** The largest scale that shows the whole photo, capped at 1 (no upscale). */
export function fitScale(img: Size | null, stage: Size | null): number {
  if (!known(img) || !known(stage)) return 1;
  return Math.min(1, stage.w / img.w, stage.h / img.h);
}

/** Every stop for this photo in this stage, ascending: Fit, then each fixed
 *  level above it. */
export function zoomStops(fit: number): number[] {
  return [fit, ...ZOOM_LEVELS.filter((z) => z > fit + EPS)];
}

/** The next stop from `scale` in `dir`, or `scale` itself at either end. */
export function stepZoom(scale: number, fit: number, dir: 1 | -1): number {
  const stops = zoomStops(fit);
  if (dir > 0) return stops.find((z) => z > scale + EPS) ?? scale;
  return [...stops].reverse().find((z) => z < scale - EPS) ?? scale;
}

/** Hold the photo so no edge enters the stage; centre any axis that fits. */
export function clampPan(pan: Pan, img: Size | null, scale: number, stage: Size | null): Pan {
  if (!known(img) || !known(stage)) return { x: 0, y: 0 };
  const axis = (v: number, content: number, room: number) => {
    const spare = (content * scale - room) / 2;
    return spare <= 0 ? 0 : Math.max(-spare, Math.min(spare, v));
  };
  return { x: axis(pan.x, img.w, stage.w), y: axis(pan.y, img.h, stage.h) };
}

/** Change scale keeping the image point under `at` (offset from the stage's
 *  centre) where it is: double-click zooms "around the pointer". */
export function zoomAround(pan: Pan, from: number, to: number, at: Pan): Pan {
  // The image point under `at`, in image pixels from the photo's centre.
  const ux = (at.x - pan.x) / from;
  const uy = (at.y - pan.y) / from;
  return { x: at.x - ux * to, y: at.y - uy * to };
}

interface ZoomState {
  key: string | null;
  /** "fit" follows the stage as it resizes; a number is a fixed scale. */
  zoom: "fit" | number;
  pan: Pan;
}

export interface ViewerZoom {
  /** The scale the photo is drawn at right now. */
  scale: number;
  /** The scale Fit resolves to in this stage. */
  fit: number;
  atFit: boolean;
  /** Exactly one image pixel per CSS pixel. */
  atActual: boolean;
  /** Rounded, for the readout. */
  percent: number;
  /** The photo overflows the stage on some axis: drag and Shift+arrows pan. */
  pannable: boolean;
  /** The clamped offset to draw at. */
  pan: Pan;
  canZoomIn: boolean;
  canZoomOut: boolean;
  zoomIn: () => void;
  zoomOut: () => void;
  toFit: () => void;
  toActual: () => void;
  /** Double-click: Fit ↔ 100%, around this point (offset from the centre). */
  toggleAt: (at: Pan) => void;
  panBy: (dx: number, dy: number) => void;
}

/**
 * `key` is the photo; `img` its decoded size (null until it has decoded, and
 * then nothing zooms); `stage` the measured stage (null before the first
 * measurement).
 */
export function useViewerZoom(key: string | null, img: Size | null, stage: Size | null): ViewerZoom {
  const [raw, setRaw] = useState<ZoomState>({ key, zoom: "fit", pan: { x: 0, y: 0 } });
  // Another photo: Fit, at once (this render) and stored, so coming back to
  // the previous photo does not bring back its zoom.
  const state: ZoomState = raw.key === key ? raw : { key, zoom: "fit", pan: { x: 0, y: 0 } };
  if (raw !== state) setRaw(state);
  const ready = known(img) && known(stage);
  const fit = fitScale(img, stage);
  const scale = !ready || state.zoom === "fit" ? fit : state.zoom;
  const pan = clampPan(state.pan, img, scale, stage);
  const pannable = ready && (img.w * scale > stage.w + 0.5 || img.h * scale > stage.h + 0.5);

  const write = useCallback(
    (next: (s: ZoomState, scale: number) => ZoomState) =>
      setRaw((prev) => {
        const cur: ZoomState = prev.key === key ? prev : { key, zoom: "fit", pan: { x: 0, y: 0 } };
        const curScale = cur.zoom === "fit" ? fit : cur.zoom;
        const out = next(cur, curScale);
        const outScale = out.zoom === "fit" ? fit : out.zoom;
        return { ...out, pan: clampPan(out.pan, img, outScale, stage) };
      }),
    [key, fit, img, stage],
  );

  const to = useCallback(
    (target: number, at: Pan = { x: 0, y: 0 }) =>
      write((s, from) =>
        Math.abs(target - fit) < EPS
          ? { key, zoom: "fit", pan: { x: 0, y: 0 } }
          : { key, zoom: target, pan: zoomAround(clampPan(s.pan, img, from, stage), from, target, at) },
      ),
    [write, fit, key, img, stage],
  );

  const up = stepZoom(scale, fit, 1);
  const down = stepZoom(scale, fit, -1);
  const atFit = state.zoom === "fit" || Math.abs(scale - fit) < EPS;
  return {
    scale,
    fit,
    atFit,
    atActual: Math.abs(scale - 1) < EPS,
    percent: Math.round(scale * 100),
    pannable,
    pan,
    canZoomIn: ready && up > scale + EPS,
    canZoomOut: ready && down < scale - EPS,
    zoomIn: () => ready && to(up),
    zoomOut: () => ready && to(down),
    toFit: () => ready && to(fit),
    toActual: () => ready && to(1),
    toggleAt: (at) => {
      if (!ready) return;
      if (atFit) to(1, at);
      else to(fit);
    },
    panBy: (dx, dy) => {
      if (!pannable) return;
      // From where the photo is shown: a resize may have clamped the stored pan.
      write((s, from) => {
        const at = clampPan(s.pan, img, from, stage);
        return { ...s, pan: { x: at.x + dx, y: at.y + dy } };
      });
    },
  };
}
