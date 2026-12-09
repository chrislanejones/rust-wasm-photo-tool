// Transforms — everything that rewrites the pixel plane wholesale: geometric
// transforms (flip/rotate/crop/resize/canvas-size/artboard), the global
// adjustments (brightness/contrast/blur/saturation/shadows/highlights/
// sharpen), and cross-photo copy/paste (a pixel-plane op with an undo
// snapshot, which is why it lives here rather than in export).
//
// Extracted VERBATIM from useCloneStamp.ts in the clonestamp-split refactor.
// The flips remap the clone-source mirror (sourcePosRef) instead of dropping
// it; every other transform invalidates it — a stale source after a rotate
// would point at the wrong pixels.
import { useCallback, useEffect, useMemo, useRef } from "react";
import { webgpuEnabled, gpuUsable } from "@/lib/webgpu/detect";
import { gaussianBlurGpu } from "@/lib/webgpu/gpuBlur";
import type { EngineCore } from "./useEngineCore";
import { cropTracked } from "@/stores/useSvgSourceStore";
import { previewBusy, previewIdle } from "@/lib/strokeGate";

/** Enhance › Levels, as its panel drives it (see the `levels` block below). */
export interface LevelsControls {
  /** Open a live preview on the active layer. Resolves false with no engine. */
  begin: () => Promise<boolean>;
  /** Move the preview. Latest wins; never an undo step. */
  preview: (black: number, white: number, gamma: number) => void;
  /** Close the preview and put the photo back. */
  cancel: () => Promise<void>;
  /** Commit as one undo step. Resolves whether pixels changed. */
  apply: (black: number, white: number, gamma: number) => Promise<boolean>;
}

/** Enhance › Adjustments, in the panel's own units (src/adjust.rs). */
export interface AdjustValues {
  brightness: number;
  contrast: number;
  saturation: number;
  shadows: number;
  highlights: number;
  sharpen: number;
  blur: number;
}

export const ADJUST_DEFAULTS: AdjustValues = {
  brightness: 0,
  contrast: 100,
  saturation: 100,
  shadows: 0,
  highlights: 0,
  sharpen: 0,
  blur: 0,
};

/** A failed Adjustments cancel is retried in the background from this delay,
 *  doubling up to the cap, until one runs or a newer decision takes over. */
export const ADJ_CANCEL_RETRY_MS = 2000;
const ADJ_CANCEL_RETRY_MAX_MS = 30_000;

/** Adjustments as a preview session over an untouched copy (10-08) — the
 *  Levels shape. Moves recompute from the copy; Apply is one undo step. */
export interface AdjustControls {
  begin: () => Promise<boolean>;
  /** Move the preview. Latest wins; never an undo step. */
  preview: (v: AdjustValues) => void;
  /** Close the preview and put the photo back. */
  cancel: () => Promise<void>;
  /** Save the current settings as ONE undo step and keep the session —
   *  called on every slider release. Resolves whether a step was recorded. */
  commit: (v: AdjustValues) => Promise<boolean>;
  /** Commit and end the session. Resolves whether pixels changed. */
  apply: (v: AdjustValues) => Promise<boolean>;
  /** Auto (ticket 239): the four values the engine picks from the photo's
   *  histogram. Computes only; the panel commits them like a release. */
  auto: () => Promise<AutoToneValues | null>;
}

/** What Auto sets. Saturation, Sharpen and Blur are left as they are. */
type AutoToneValues = Pick<AdjustValues, "brightness" | "contrast" | "shadows" | "highlights">;

/** One color preset's five components, in the engine's own units: brightness
 *  is a -1..1 fraction, contrast and saturation are factors (1 = as-is), and
 *  shadows/highlights are ABSOLUTE 8-bit (-255..255) — see src/presets.rs. */
export interface PresetStack {
  brightness: number;
  contrast: number;
  saturation: number;
  shadows: number;
  highlights: number;
}

export interface PresetControls {
  /** Open a live preview on the active layer. Resolves false with no engine. */
  begin: () => Promise<boolean>;
  /** Show a preset on the photo. Latest wins; never an undo step. */
  preview: (p: PresetStack) => void;
  /** Close the preview and put the photo back. */
  cancel: () => Promise<void>;
  /** Commit as ONE undo step. Resolves whether pixels changed. */
  apply: (p: PresetStack) => Promise<boolean>;
}

export function useTransforms(engine: EngineCore) {
  const {
    toolRef,
    sourcePosRef,
    syncState,
    flushToCanvas,
    broadcastAnnotationsChanged,
  } = engine;

  /**
   * Geometry transforms move live text/shape overlays in Rust (crop and
   * resize_canvas translate them; resize_with_filter scales them), but
   * `syncState` does NOT bump the annotation revision — it reports canvas
   * dimensions and history, not overlay geometry. Without this the engine
   * holds the corrected coordinates while React keeps drawing the overlay from
   * the list it cached before the transform, so the fix is invisible until an
   * undo or a tool switch happens to refresh it.
   *
   * Applied to every transform that moves annotations, not just resize: crop
   * had exactly the same staleness and would show the same "annotations in the
   * wrong place" symptom by a different route.
   */
  const commitGeometryChange = useCallback(() => {
    flushToCanvas();
    syncState();
    broadcastAnnotationsChanged();
  }, [flushToCanvas, syncState, broadcastAnnotationsChanged]);

  // ── Cross-photo copy / paste ──────────────────────────────────────────────
  /**
   * Extracts a rectangular region as a plain Uint8ClampedArray (RGBA).
   * Nothing consumes it yet; its old partner, `pasteRegion`, baked pixels into
   * the active layer for "Merge into layer" and was removed with it (10-14-2026).
   */
  // ADR-024 Stage 3.5 (a8). NOTE: this is a SPEC AWAITING A CONSUMER, not a
  // live path — `git log --all -G "\.copyRegion\("` returns no commits, so
  // nothing has ever called it (contrast `useRealTier`, which was a lost wire).
  // Converted anyway because leaving one un-awaited read in an otherwise
  // converted file is how the next reader concludes the file is unfinished.
  const copyRegion = useCallback(
    async (x: number, y: number, w: number, h: number): Promise<Uint8ClampedArray | null> => {
      const t = toolRef.current;
      if (!t) return null;
      return new Uint8ClampedArray(await t.copy_region(x, y, w, h));
    },
    [toolRef],
  );

  // ── Geometric transforms ──────────────────────────────────────────────────
  const flipHorizontal = useCallback(async () => {
    const t = toolRef.current;
    if (!t) return;
    t.flip_horizontal();
    // Mirror the tracked source position in React state too.
    // The width read is deliberately AFTER the flip and must stay there — it is
    // the post-flip width that mirrors the point. Ordering survives the worker
    // because the port is FIFO, so the read is queued behind the mutation.
    if (sourcePosRef.current) {
      sourcePosRef.current = {
        x: (await t.width()) - 1 - sourcePosRef.current.x,
        y: sourcePosRef.current.y,
      };
    }
    flushToCanvas();
    syncState();
  }, [toolRef, sourcePosRef, flushToCanvas, syncState]);

  const flipVertical = useCallback(async () => {
    const t = toolRef.current;
    if (!t) return;
    t.flip_vertical();
    // Post-flip height, same ordering rule as flipHorizontal above.
    if (sourcePosRef.current) {
      sourcePosRef.current = {
        x: sourcePosRef.current.x,
        y: (await t.height()) - 1 - sourcePosRef.current.y,
      };
    }
    flushToCanvas();
    syncState();
  }, [toolRef, sourcePosRef, flushToCanvas, syncState]);

  const rotate90Cw = useCallback(() => {
    const t = toolRef.current;
    if (!t) return;
    t.rotate_90_cw();
    sourcePosRef.current = null;
    flushToCanvas();
    syncState();
  }, [toolRef, sourcePosRef, flushToCanvas, syncState]);

  const rotate90Ccw = useCallback(() => {
    const t = toolRef.current;
    if (!t) return;
    t.rotate_90_ccw();
    sourcePosRef.current = null;
    flushToCanvas();
    syncState();
  }, [toolRef, sourcePosRef, flushToCanvas, syncState]);

  const crop = useCallback(
    async (x: number, y: number, w: number, h: number) => {
      const t = toolRef.current;
      if (!t || w < 1 || h < 1) return;
      // Tracked: an SVG image records the crop for SVG export.
      await cropTracked(t, x, y, w, h);
      sourcePosRef.current = null;
      commitGeometryChange();
    },
    [toolRef, sourcePosRef, commitGeometryChange],
  );

  const resize = useCallback(
    (newW: number, newH: number) => {
      const t = toolRef.current;
      if (!t || newW < 1 || newH < 1) return;
      t.resize(newW, newH);
      sourcePosRef.current = null;
      commitGeometryChange();
    },
    [toolRef, sourcePosRef, commitGeometryChange],
  );

  /** Resize with a selectable resampling filter (0=nearest, 1=bilinear, 2=catmull-rom, 3=lanczos3). */
  const resizeWithFilter = useCallback(
    (newW: number, newH: number, filter: number) => {
      const t = toolRef.current;
      if (!t || newW < 1 || newH < 1) return;
      t.resize_with_filter(newW, newH, filter);
      sourcePosRef.current = null;
      commitGeometryChange();
    },
    [toolRef, sourcePosRef, commitGeometryChange],
  );

  /**
   * Photoshop-style **Canvas Size**: resize the document WITHOUT resampling any
   * layer. Re-blits each layer's native pixels at the anchor (4 = center) and
   * refills the backing layer with the given color (a = 0 ⇒ transparent ⇒
   * checkerboard). Undoable; mirrors `resize`/`resizeWithFilter` bookkeeping.
   */
  const resizeCanvas = useCallback(
    (
      newW: number,
      newH: number,
      anchor: number,
      r: number,
      g: number,
      b: number,
      a: number,
    ) => {
      const t = toolRef.current;
      if (!t || newW < 1 || newH < 1) return;
      t.resize_canvas(newW, newH, anchor, r, g, b, a);
      sourcePosRef.current = null;
      commitGeometryChange();
    },
    [toolRef, sourcePosRef, commitGeometryChange],
  );

  /**
   * Normalize the CURRENT document to an artboard: the photo at native size,
   * centered, with a `pad`-px border filled with (r,g,b,a) (a = 0 ⇒ transparent
   * ⇒ checkerboard). ABSOLUTE + IDEMPOTENT — the doc becomes exactly
   * photo + 2×pad no matter its current size, so it both shrinks a "jumbo"
   * canvas back to size and re-applies cleanly without accumulating. Backs the
   * live "Canvas border" / "Backing color" re-apply.
   */
  const setArtboardBorder = useCallback(
    (pad: number, r: number, g: number, b: number, a: number) => {
      const t = toolRef.current;
      if (!t) return;
      t.set_artboard_border(pad, r, g, b, a);
      sourcePosRef.current = null;
      commitGeometryChange();
    },
    [toolRef, sourcePosRef, commitGeometryChange],
  );

  // ── Pixel adjustments ─────────────────────────────────────────────────────
  /**
   * Adjusts brightness by `delta` (−1.0 to +1.0).
   * Each call is individually undo-able.
   */
  const adjustBrightness = useCallback(
    (delta: number) => {
      const t = toolRef.current;
      if (!t) return;
      t.adjust_brightness(delta);
      flushToCanvas();
      syncState();
    },
    [toolRef, flushToCanvas, syncState],
  );

  /**
   * Adjusts contrast by `factor` (0 = gray, 1 = original, 2 = doubled).
   * Each call is individually undo-able.
   */
  const adjustContrast = useCallback(
    (factor: number) => {
      const t = toolRef.current;
      if (!t) return;
      t.adjust_contrast(factor);
      flushToCanvas();
      syncState();
    },
    [toolRef, flushToCanvas, syncState],
  );

  /**
   * Blurs the whole image. `intensity` is the Effects panel's Blur slider as
   * a 0..1 fraction. Rust's `blur_region` takes an *integer* Gaussian kernel
   * radius (u32, clamped 1..30) — passing the raw fraction got truncated to 0
   * by the wasm-bindgen ABI and clamped up to a radius-1 kernel, i.e. a
   * visually imperceptible blur. Map the fraction onto the 1..30 radius range
   * before crossing into WASM. One "Blur" history snapshot per call.
   *
   * Runs on the GPU when `ih_webgpu` is on AND the machine has a real adapter;
   * CPU otherwise and on every failure. See the body and ADR-030.
   */
  // One GPU blur at a time — see the guard in the body.
  const gpuBlurInFlight = useRef(false);
  const applyGlobalBlur = useCallback(
    (intensity: number) => {
      const t = toolRef.current;
      if (!t) return;
      const kernelRadius = Math.max(1, Math.round(intensity * 30));
      // ADR-024 Stage 2. This was four crossings — read width, read height,
      // compute the center and radius here, then hand them back to
      // blur_region. That is a read-modify-write: synchronously nothing can
      // change in between, but once the reads resolve on a later task a resize
      // landing in the gap blurs the new image around the old image's center.
      // `blur_whole_image` computes the geometry where the dimensions live, so
      // there is no gap to narrow. Same snapshot, same kernel, same result.
      const cpu = () => {
        t.blur_whole_image(kernelRadius);
        flushToCanvas();
        syncState();
      };

      // ── GPU path (ADR-030), opt-in and fallback-covered ────────────────
      //
      // `webgpuEnabled()` first, and it is the SYNCHRONOUS localStorage read on
      // purpose. `gpuUsable()` awaits an adapter probe, so checking it first
      // would push the DEFAULT path — flag off, which is everyone — behind an
      // await it has never had. Off stays exactly as fast as it is today.
      //
      // Whole-image blur is the only place the GPU can help: the effects BRUSH
      // stamps dabs far below the 23.2 ms transfer floor and `gaussianBlurGpu`
      // has no region concept at all. ADR-030 has the measurements.
      //
      // ⚠️ EVERY failure falls back to the CPU, and that is permanent, not a
      // spike affordance — no adapter, a software adapter, a lost device, a
      // dispatch error, an older engine without the hand-off methods. A GPU
      // path in this app needs a CPU twin forever.
      if (!webgpuEnabled() || typeof t.active_layer_rgba !== "function") {
        cpu();
        return;
      }
      if (gpuBlurInFlight.current) {
        // A second call while one is in flight would race two async writes onto
        // the same layer and could land them out of order. The CPU path is
        // synchronous and cannot, so it takes over rather than queueing.
        cpu();
        return;
      }
      gpuBlurInFlight.current = true;
      void (async () => {
        try {
          if (!(await gpuUsable())) {
            cpu();
            return;
          }
          // Every engine call is awaited because under ADR-024's worker proxy
          // these return Promises, and a `void` return slot swallows one
          // without tsc noticing — the a8/a13 trap.
          const [w, h] = [await t.width(), await t.height()];
          // The ENGINE's kernel, not the port. `build_gaussian_kernel` calls
          // `f32::exp` and JavaScript cannot reproduce it — a ported kernel put
          // the GPU 1 LSB off the engine on 3 bytes at 512² r5 (measured, ADR-030).
          // Fetched here because this is the only layer holding an engine handle;
          // under the worker proxy it is a Promise, hence the await.
          const engineKernel =
            typeof t.gaussian_kernel === "function"
              ? await t.gaussian_kernel(kernelRadius)
              : undefined;
          const src = await t.active_layer_rgba();
          // VIEWS, not copies, in both directions. The engine speaks
          // Uint8Array and gpuBlur speaks Uint8ClampedArray over the same
          // bytes; a `new Uint8ClampedArray(src)` would duplicate 4 MB twice
          // per blur and hand back a slice of the win it was paying for.
          const { pixels } = await gaussianBlurGpu(
            new Uint8ClampedArray(src.buffer, src.byteOffset, src.length),
            w,
            h,
            kernelRadius,
            engineKernel,
          );
          // ⚠️ w/h were read, then awaited across. A resize landing in that gap
          // is the read-modify-write ADR-024 Stage 2 removed from this very
          // function — it cannot be removed here, because the pixels have to
          // leave the engine. It is CAUGHT instead: the engine refuses a buffer
          // whose length no longer matches the layer, writes nothing, takes no
          // snapshot, and we redo it on the CPU.
          const out = new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.length);
          if (!(await t.apply_blurred_layer_rgba(out))) {
            cpu();
            return;
          }
          flushToCanvas();
          syncState();
        } catch {
          cpu();
        } finally {
          gpuBlurInFlight.current = false;
        }
      })();
    },
    [toolRef, flushToCanvas, syncState, gpuBlurInFlight],
  );

  /**
   * Adjusts saturation by `factor` (0 = grayscale, 1 = unchanged, >1 = more
   * saturated) — grayscale-lerp against the pixel's own luminance, same
   * technique as CSS `filter: saturate()`. Each call is individually undo-able.
   */
  const adjustSaturation = useCallback(
    (factor: number) => {
      const t = toolRef.current;
      if (!t) return;
      t.adjust_saturation(factor);
      flushToCanvas();
      syncState();
    },
    [toolRef, flushToCanvas, syncState],
  );

  /**
   * Lifts (brightens) shadows by `amount`, masked to peak in dark tones and
   * taper to ~0 in bright tones. Each call is individually undo-able.
   */
  const adjustShadows = useCallback(
    (amount: number) => {
      const t = toolRef.current;
      if (!t) return;
      t.adjust_shadows(amount);
      flushToCanvas();
      syncState();
    },
    [toolRef, flushToCanvas, syncState],
  );

  /**
   * Recovers (darkens) blown highlights by `amount`, masked to peak in bright
   * tones and taper to ~0 in dark tones. Each call is individually undo-able.
   */
  const adjustHighlights = useCallback(
    (amount: number) => {
      const t = toolRef.current;
      if (!t) return;
      t.adjust_highlights(amount);
      flushToCanvas();
      syncState();
    },
    [toolRef, flushToCanvas, syncState],
  );

  /**
   * Unsharp-mask sharpen over the whole image. `amount` 0 = no sharpening.
   * Each call is individually undo-able.
   */
  const adjustSharpen = useCallback(
    (amount: number) => {
      const t = toolRef.current;
      if (!t) return;
      t.adjust_sharpen(amount);
      flushToCanvas();
      syncState();
    },
    [toolRef, flushToCanvas, syncState],
  );

  // ── Levels (Enhance › Levels) ─────────────────────────────────────────────
  // A live preview the panel drives while it is open, then one commit. The
  // engine keeps a copy of the layer and recomputes from it on every move
  // (src/levels.rs), so moves never compound and a preview is never an undo
  // step.
  //
  // STABLE IDENTITY ON PURPOSE. The panel opens its preview in an effect keyed
  // on this object. If the object changed whenever `flushToCanvas` did, that
  // effect would cancel and reopen the preview in the middle of a drag, so the
  // callbacks read flush and sync through refs and the object depends on
  // `toolRef` alone.
  //
  // LATEST WINS. Slider input outruns the worker, so at most one
  // `levels_preview_set` is in flight and newer values overwrite the unsent
  // one, the backpressure the brushes use (lib/strokeCoalescer.ts). `open`
  // gates the loop: once the panel cancels or applies, a queued move must not
  // quietly reopen a preview behind it.
  const levelsFlushRef = useRef(flushToCanvas);
  levelsFlushRef.current = flushToCanvas;
  const levelsSyncRef = useRef(syncState);
  levelsSyncRef.current = syncState;
  const levelsOpenRef = useRef(false);
  const levelsPendingRef = useRef<[number, number, number] | null>(null);
  const levelsBusyRef = useRef(false);

  const levels = useMemo<LevelsControls>(
    () => ({
      begin: async () => {
        const t = toolRef.current;
        if (!t) return false;
        levelsOpenRef.current = true;
        await t.tonal_preview_begin();
        return true;
      },
      preview: (black, white, gamma) => {
        levelsPendingRef.current = [black, white, gamma];
        if (levelsBusyRef.current) return;
        levelsBusyRef.current = true;
        void (async () => {
          try {
            while (levelsPendingRef.current && levelsOpenRef.current) {
              const [b, w, g] = levelsPendingRef.current;
              levelsPendingRef.current = null;
              const t = toolRef.current;
              if (!t) break;
              let ok = await t.levels_preview_set(b, w, g);
              if (!ok && levelsOpenRef.current) {
                // The engine dropped a stale preview: history moved under it
                // (an undo, say). Start again from the document as it is now.
                await t.tonal_preview_begin();
                ok = await t.levels_preview_set(b, w, g);
              }
              if (ok) levelsFlushRef.current();
            }
          } finally {
            levelsBusyRef.current = false;
          }
        })();
      },
      cancel: async () => {
        levelsOpenRef.current = false;
        levelsPendingRef.current = null;
        const t = toolRef.current;
        if (!t) return;
        if (await t.tonal_preview_cancel()) levelsFlushRef.current();
      },
      apply: async (black, white, gamma) => {
        levelsOpenRef.current = false;
        levelsPendingRef.current = null;
        const t = toolRef.current;
        if (!t) return false;
        const changed = await t.levels_apply(black, white, gamma);
        levelsFlushRef.current();
        levelsSyncRef.current();
        return changed;
      },
    }),
    [toolRef],
  );

  // Color presets share ONE preview slot with Levels (src/tonal_preview.rs),
  // so only one of the two panels may hold a preview open at a time. The panel
  // opens on first hover and closes when the pointer leaves the grid.
  //
  // LATEST WINS, same as Levels: sweeping the pointer across the grid outruns
  // the worker, so at most one `preset_preview_set` is in flight and a newer
  // preset overwrites the unsent one. `open` gates the loop so a queued hover
  // cannot reopen a preview after the panel has canceled or applied.
  // ── Adjustments session (10-08): same one-in-flight, latest-wins shape as
  // Levels above, on the same tonal_preview copy.
  const adjFlushRef = useRef(flushToCanvas);
  adjFlushRef.current = flushToCanvas;
  const adjSyncRef = useRef(syncState);
  adjSyncRef.current = syncState;
  const adjOpenRef = useRef(false);
  const adjPendingRef = useRef<AdjustValues | null>(null);
  const adjBusyRef = useRef(false);
  // A preview send failed and nothing has landed since: what the canvas shows
  // is unknown (the draft's preview, or Escape's restore that never ran), so
  // the loop keeps one `previewBusy` hold until a later preview lands or the
  // panel commits, applies or cancels (CodeRabbit on #594).
  const adjStaleRef = useRef(false);
  const releaseAdjStale = () => {
    if (!adjStaleRef.current) return;
    adjStaleRef.current = false;
    previewIdle();
  };
  // A decision (commit, apply, cancel) holds the canvas until it has run: a
  // preview in flight may land or fail (and still paint) meanwhile, and only
  // the decision settles the canvas. One that fails keeps the hold.
  const holdAdjDecision = () => {
    if (adjStaleRef.current) return;
    adjStaleRef.current = true;
    previewBusy();
  };
  // Bumped when the panel decides (commit, apply, cancel) or opens again
  // (begin). A send that fails after a decision began is superseded: neither
  // retried (it would paint old values over the committed ones) nor counted
  // as a failure; one that lands after it does not release the hold either.
  const adjDecisionRef = useRef(0);
  // A cancel that failed twice is tried again in the background, with
  // backoff, until one runs or a newer decision takes over: the panel calls
  // cancel as it unmounts, so no later slider move may come to settle the
  // canvas (CodeRabbit on #594).
  const adjCancelTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (adjCancelTimerRef.current) clearTimeout(adjCancelTimerRef.current);
  }, []);
  const adjArgs = (v: AdjustValues) =>
    [v.brightness, v.contrast, v.saturation, v.shadows, v.highlights, v.sharpen, v.blur] as const;

  const adjust = useMemo<AdjustControls>(
    () => ({
      begin: async () => {
        const t = toolRef.current;
        if (!t) return false;
        // A reopened session owns the canvas: a background cancel retry must
        // not revert it. (After a failed cancel the engine keeps the old
        // session; the hold stays until a preview lands or a cancel runs.)
        adjDecisionRef.current += 1;
        adjOpenRef.current = true;
        await t.tonal_preview_begin();
        return true;
      },
      preview: (v) => {
        adjPendingRef.current = v;
        if (adjBusyRef.current) return;
        adjBusyRef.current = true;
        // Busy until drained: a number box's Escape restore can be queued
        // here behind its draft's preview, so autosave must not capture
        // until it lands (lib/strokeGate `previewBusy`).
        previewBusy();
        void (async () => {
          let lastFailed = false;
          let landed = false;
          let landedGen = -1;
          let retriedFor: AdjustValues | null = null;
          try {
            while (adjPendingRef.current && adjOpenRef.current) {
              const next = adjPendingRef.current;
              adjPendingRef.current = null;
              const t = toolRef.current;
              if (!t) break;
              // A rejected send (a worker timeout, say) must not end the
              // loop: Escape's restore may be queued behind it, and the
              // draft pixels stay on the canvas until it is sent. Reporting
              // idle then would let autosave capture them (CodeRabbit on
              // #594). Move on to whatever is queued; with nothing newer
              // and no decision since, send the failed values once more (a
              // call that timed out before the worker ran it left the canvas
              // unchanged). Each request gets its own one retry.
              const gen = adjDecisionRef.current;
              try {
                let ok = await t.adjust_preview_set(...adjArgs(next));
                if (!ok && adjOpenRef.current) {
                  await t.tonal_preview_begin();
                  ok = await t.adjust_preview_set(...adjArgs(next));
                }
                if (ok) adjFlushRef.current();
                lastFailed = false;
                landed = true;
                landedGen = gen;
              } catch (err) {
                console.warn("Adjustments preview failed", err);
                landed = false;
                if (gen !== adjDecisionRef.current) {
                  lastFailed = false; // superseded by the decision
                  continue;
                }
                lastFailed = true;
                if (!adjPendingRef.current && retriedFor !== next) {
                  retriedFor = next;
                  adjPendingRef.current = next;
                }
              }
            }
          } finally {
            adjBusyRef.current = false;
            if (lastFailed && adjOpenRef.current && !adjStaleRef.current) {
              adjStaleRef.current = true; // this loop's hold stays (see adjStaleRef)
            } else {
              previewIdle();
              // Only a preview of the current session settles the canvas; one
              // that lands after a decision is the decision's to settle.
              if (landed && landedGen === adjDecisionRef.current) releaseAdjStale();
            }
          }
        })();
      },
      cancel: async () => {
        adjDecisionRef.current += 1;
        const gen = adjDecisionRef.current;
        adjOpenRef.current = false;
        adjPendingRef.current = null;
        const t = toolRef.current;
        if (!t) { releaseAdjStale(); return; }
        // Only a cancel that ran puts the committed pixels back.
        holdAdjDecision();
        const runCancel = async () => {
          if (await t.tonal_preview_cancel()) adjFlushRef.current();
          releaseAdjStale();
        };
        // One that rejects is tried once more, then in the background with
        // backoff (a failing engine pauses autosave, it does not archive a
        // value the user rejected).
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            await runCancel();
            return;
          } catch (err) {
            console.warn("Adjustments cancel failed", err);
          }
        }
        const retry = (delay: number) => {
          if (adjCancelTimerRef.current) clearTimeout(adjCancelTimerRef.current);
          adjCancelTimerRef.current = setTimeout(() => {
            adjCancelTimerRef.current = null;
            if (gen !== adjDecisionRef.current || !adjStaleRef.current) return;
            runCancel().catch((err: unknown) => {
              console.warn("Adjustments cancel failed", err);
              retry(Math.min(delay * 2, ADJ_CANCEL_RETRY_MAX_MS));
            });
          }, delay);
        };
        retry(ADJ_CANCEL_RETRY_MS);
      },
      commit: async (v) => {
        // A preview move still queued would land AFTER the commit and paint
        // stale values over it, so it is dropped: the commit carries the
        // newest values anyway.
        adjDecisionRef.current += 1;
        adjPendingRef.current = null;
        const t = toolRef.current;
        if (!t) return false;
        holdAdjDecision();
        let changed = await t.adjust_commit(...adjArgs(v));
        if (!changed && adjOpenRef.current && !(await t.tonal_preview_active())) {
          // The session went stale (an undo, a load): start one and retry.
          await t.tonal_preview_begin();
          await t.adjust_preview_set(...adjArgs(v));
          changed = await t.adjust_commit(...adjArgs(v));
        }
        adjFlushRef.current();
        if (changed) adjSyncRef.current();
        releaseAdjStale(); // the canvas holds the committed values
        return changed;
      },
      apply: async (v) => {
        adjDecisionRef.current += 1;
        adjOpenRef.current = false;
        adjPendingRef.current = null;
        const t = toolRef.current;
        if (!t) return false;
        holdAdjDecision();
        const changed = await t.adjust_apply(...adjArgs(v));
        adjFlushRef.current();
        adjSyncRef.current();
        releaseAdjStale();
        return changed;
      },
      auto: async () => {
        const t = toolRef.current;
        if (!t) return null;
        const v = await t.auto_tone();
        if (v.length !== 4) return null;
        return { brightness: v[0]!, contrast: v[1]!, shadows: v[2]!, highlights: v[3]! };
      },
    }),
    [toolRef],
  );

  const presetsFlushRef = useRef(flushToCanvas);
  presetsFlushRef.current = flushToCanvas;
  const presetsSyncRef = useRef(syncState);
  presetsSyncRef.current = syncState;
  const presetsOpenRef = useRef(false);
  const presetsPendingRef = useRef<PresetStack | null>(null);
  const presetsBusyRef = useRef(false);

  const presets = useMemo<PresetControls>(
    () => ({
      begin: async () => {
        const t = toolRef.current;
        if (!t) return false;
        presetsOpenRef.current = true;
        await t.tonal_preview_begin();
        return true;
      },
      preview: (p) => {
        presetsPendingRef.current = p;
        if (presetsBusyRef.current) return;
        presetsBusyRef.current = true;
        void (async () => {
          try {
            while (presetsPendingRef.current && presetsOpenRef.current) {
              const q = presetsPendingRef.current;
              presetsPendingRef.current = null;
              const t = toolRef.current;
              if (!t) break;
              let ok = await t.preset_preview_set(
                q.brightness,
                q.contrast,
                q.saturation,
                q.shadows,
                q.highlights,
              );
              if (!ok && presetsOpenRef.current) {
                // The engine dropped a stale preview: history moved under it
                // (an undo, say). Start again from the document as it is now.
                await t.tonal_preview_begin();
                ok = await t.preset_preview_set(
                  q.brightness,
                  q.contrast,
                  q.saturation,
                  q.shadows,
                  q.highlights,
                );
              }
              if (ok) presetsFlushRef.current();
            }
          } finally {
            presetsBusyRef.current = false;
          }
        })();
      },
      cancel: async () => {
        presetsOpenRef.current = false;
        presetsPendingRef.current = null;
        const t = toolRef.current;
        if (!t) return;
        if (await t.tonal_preview_cancel()) presetsFlushRef.current();
      },
      apply: async (p) => {
        presetsOpenRef.current = false;
        presetsPendingRef.current = null;
        const t = toolRef.current;
        if (!t) return false;
        const changed = await t.preset_apply(
          p.brightness,
          p.contrast,
          p.saturation,
          p.shadows,
          p.highlights,
        );
        presetsFlushRef.current();
        presetsSyncRef.current();
        return changed;
      },
    }),
    [toolRef],
  );

  return useMemo(
    () => ({
      copyRegion,
      flipHorizontal,
      flipVertical,
      rotate90Cw,
      rotate90Ccw,
      crop,
      resize,
      resizeWithFilter,
      resizeCanvas,
      setArtboardBorder,
      adjustBrightness,
      adjustContrast,
      applyGlobalBlur,
      adjustSaturation,
      adjustShadows,
      adjustHighlights,
      adjustSharpen,
      levels,
      adjust,
      presets,
    }),
    [
      copyRegion,
      flipHorizontal,
      flipVertical,
      rotate90Cw,
      rotate90Ccw,
      crop,
      resize,
      resizeWithFilter,
      resizeCanvas,
      setArtboardBorder,
      adjustBrightness,
      adjustContrast,
      applyGlobalBlur,
      adjustSaturation,
      adjustShadows,
      adjustHighlights,
      adjustSharpen,
      levels,
      adjust,
      presets,
    ],
  );
}
