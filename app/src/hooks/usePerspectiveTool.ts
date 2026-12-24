import { useCallback, useEffect, useRef, useState } from "react";
import type { ImageHorseTool } from "stamp_tool";
import { usePerspectiveStore } from "@/stores/usePerspectiveStore";
import {
  IDENTITY_QUAD,
  denormalise,
  fromFlat,
  isIdentity,
  isValidQuad,
  normalise,
  toFlat,
  type Quad,
} from "@/lib/perspective";
import type { PerspectiveTargetBox } from "@/lib/perspectiveTarget";
import {
  layerFrame,
  planLayerWarp,
  readLayerContents,
  unwarpedBase,
  type LayerContents,
  type Rect,
} from "@/lib/perspectiveLayer";
import type { PerspectiveScope } from "@/stores/usePerspectiveStore";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useT } from "@/lib/i18n";

/**
 * The Perspective tool's state and its commit paths (v8.42, vector-wide v8.76,
 * layer-wide v9.89).
 *
 * LAYER SCOPE (v9.89, the default). The quad starts on everything the ACTIVE
 * layer holds — its pixels, its text, its shapes — and Apply moves all of it
 * together: the pixels through `perspective_warp_region`, and each text and
 * shape by composing the layer's homography onto its own stored quad, so the
 * words stay words (lib/perspectiveLayer.ts has the proof). One undo step.
 * The Layers panel is the picker; a hidden layer is refused, not warped blind.
 *
 * OBJECT SCOPE. One picked object, as below. With no pick it draws NO quad —
 * it never falls back to warping pixels the user did not ask for.
 *
 * ONE QUAD, TWO KINDS OF TARGET (object scope, and the pre-v9.89 history):
 *
 *   • A selected OBJECT — a text annotation, a square, a circle, any shape the
 *     app draws — warps NON-DESTRUCTIVELY. The engine stores the corners on
 *     the annotation itself, normalized across its own box, and renders
 *     through them. Edit the words or restyle the square afterwards and it
 *     re-renders and re-warps together — this is what "works with vector
 *     objects, just like Photoshop" actually requires, and it is why the
 *     corners are normalized rather than baked into a raster.
 *
 *   • With nothing selected the quad warps PIXELS, which is destructive: the
 *     region is lifted, resampled and put back, as one op in the log.
 *
 * The shape half is v8.76. Before it, "Perspective, Skew and Distort only work
 * with raster" was simply true of everything except text: a square you had
 * just drawn stayed exactly as drawn while the photo under it was resampled.
 *
 * RESELECT. Picking an object out of Review → Reselect, or clicking it on the
 * overlay, loads that annotation's existing quad back into the overlay, so a
 * perspective can be adjusted rather than only re-applied from scratch. The
 * engine is the source of truth for it (`text_perspective_of` /
 * `shape_perspective_of`); this hook never keeps a private copy that could
 * drift from what was committed.
 *
 * WHY EVERY ENGINE CALL IS AWAITED. Since ADR-024 the engine lives in a worker
 * and the main thread holds an async proxy. A non-awaited call returns a
 * Promise into a `void` slot, which `tsc` cannot catch — the trap documented
 * on the a10 arc. Each call below is awaited and feature-detected the same way
 * `useTextTool` does it.
 */
interface Opts {
  toolRef: React.RefObject<ImageHorseTool | null>;
  /** Full re-sync (history labels, layer list) — once per commit, not per frame. */
  syncState: () => void;
  /** Plain composite blit — cheap, safe to call after a warp lands. */
  flushToCanvas: () => void;
  /** The selected vector object with its basis rect, or null for the pixel
   *  path. The basis is where the quad starts and what it is normalized
   *  against — see `lib/perspectiveTarget.ts` for the shape rule, which the
   *  engine mirrors. */
  target: PerspectiveTargetBox | null;
  /** Canvas dimensions in image px — the default quad is a slice of the canvas
   *  when nothing is selected. */
  imgW: number;
  imgH: number;
  /** The active layer's id. Not used for geometry: a layer switch DROPS the
   *  target, because the object it named is not on the canvas the user is now
   *  looking at, and warping it from there would be an edit to a layer they
   *  cannot see. In layer scope it re-seeds the quad onto the new layer. */
  activeLayerId: number;
  /** Layer or object — see `PerspectiveScope`. */
  scope: PerspectiveScope;
  /** The active layer as the panel names it, and whether it is shown. A
   *  hidden layer is refused: warping what you cannot see is a blind edit. */
  layerName: string;
  layerVisible: boolean;
  /** Changes on every committed edit, undo and redo. Layer scope re-reads
   *  the layer on it, so an Apply or a Ctrl+Z puts the box on what is there
   *  NOW. Not per frame: a drag commits nothing, so it never changes mid-drag. */
  docRev: string;
}

/** Read what the active layer holds, fresh from the engine: its pixel box and
 *  both object lists, with their stored quads. */
async function readActiveLayer(
  t: ImageHorseTool,
  imgW: number,
  imgH: number,
): Promise<LayerContents> {
  // Feature-detected like every newer engine call: a stale pkg/ without it
  // treats the whole document as the pixel box, which is the old behaviour.
  const bounds =
    typeof t.active_layer_content_bounds === "function"
      ? await t.active_layer_content_bounds()
      : [0, 0, imgW, imgH];
  const texts = await t.get_text_annotations();
  const shapes = await t.get_shape_annotations();
  return readLayerContents(bounds, texts, shapes);
}

/** The starting rectangle, as a quad. Every gesture begins here. */
function rectQuad(x: number, y: number, w: number, h: number): Quad {
  return [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ];
}

export function usePerspectiveTool({
  toolRef,
  syncState,
  flushToCanvas,
  target,
  imgW,
  imgH,
  activeLayerId,
  scope,
  layerName,
  layerVisible,
  docRev,
}: Opts) {
  // The live quad lives in the store, not local state — the overlay and the
  // panel both read it and they are in different subtrees (see the note on
  // usePerspectiveStore).
  const quad = usePerspectiveStore((s) => s.quad);
  const setQuad = usePerspectiveStore((s) => s.setQuad);
  const setStatus = usePerspectiveStore((s) => s.setStatus);
  const registerApi = usePerspectiveStore((s) => s.registerApi);
  const dismissed = usePerspectiveStore((s) => s.dismissed);
  const dismiss = usePerspectiveStore((s) => s.dismiss);
  const arm = usePerspectiveStore((s) => s.arm);
  const setTarget = usePerspectiveStore((s) => s.setTarget);
  // The rectangle the quad started from. Reset returns here, and it is also
  // the box the corners are normalized against for the vector path.
  const baseRef = useRef<{ x: number; y: number; w: number; h: number } | null>(
    null,
  );

  /** OBJECT scope's frame: the picked object's box, or nothing. (Before
   *  v9.89 "nothing picked" seeded a pixel quad on the middle half of the
   *  canvas; layer scope replaced that, and object scope no longer guesses.) */
  const frame =
    scope === "object" && target
      ? { x: target.x, y: target.y, w: target.w, h: target.h }
      : null;
  /** LAYER scope's seed: the frame the quad started on and what was under it.
   *  Apply maps through THIS frame — the one the user dragged from. */
  const layerRef = useRef<{ frame: Rect; contents: LayerContents } | null>(null);
  /** True when the layer has nothing to warp — the panel says so. */
  const [layerEmpty, setLayerEmpty] = useState(false);
  /** Whether the layer's seed includes pixels (destructive) or only objects. */
  const [layerHasPixels, setLayerHasPixels] = useState(false);

  /**
   * ⚠️ THE SEED EFFECT KEYS ON THIS STRING, NOT ON `frame`, AND THAT IS
   * LOAD-BEARING — it is the difference between the tool working and the tool
   * silently discarding every drag.
   *
   * `target` is derived from the annotation PROPS, which CanvasArea receives
   * fresh from AppShell on every render. A new array identity means a new
   * target object, which means a new `frame` object — even when every number
   * in it is unchanged. Key the seed effect on that object and it re-runs
   * constantly, and each run calls `setQuad(rectQuad(...))`, wiping the user's
   * in-progress drag back to a plain rectangle. Apply then commits the
   * IDENTITY and nothing appears to happen.
   *
   * That is exactly what shipped in the first browser run: tsc clean, 591 tests
   * green, engine verified correct through the worker by hand — and the feature
   * still did nothing, because the reset raced the drag. A primitive key makes
   * the effect fire when the target actually changes and not when React merely
   * re-rendered.
   */
  const targetKey = target ? `${target.kind}:${target.id}` : "px";
  // The photo is part of the frame's identity: two photos of the same size
  // have equal frames, and a dirty quad from one used to survive onto the next.
  const photoId = useGalleryStore((s) => s.activePhotoId);
  const frameKey = frame
    ? `${photoId}|${targetKey}|${frame.x}|${frame.y}|${frame.w}|${frame.h}`
    : "none";
  // Read inside the effect without widening its dependency list.
  const frameRef = useRef(frame);
  frameRef.current = frame;
  const targetRef = useRef(target);
  targetRef.current = target;

  /**
   * Seed the quad whenever the TARGET changes — including on reselect.
   *
   * For a vector object the engine is asked for its stored quad first, so
   * re-selecting an already-warped item picks its corners back up instead of
   * snapping them to a fresh rectangle. Both `*_perspective_of` calls answer
   * with an empty array for an unknown id, which `fromFlat` reports as null —
   * that is deliberately distinguishable from "found it, and it is unwarped".
   */
  useEffect(() => {
    // Layer scope seeds in its own effect below; this one owns object scope.
    if (scope !== "object") return;
    let cancelled = false;
    const frame = frameRef.current;
    const target = targetRef.current;
    // Dismissed: the user pressed Cancel or Esc and wants the canvas clear.
    // Seeding anyway is the bug that makes the box un-cancellable.
    if (!frame || dismissed) {
      setQuad(null);
      baseRef.current = null;
      return;
    }
    baseRef.current = frame;

    const seed = async () => {
      const t = toolRef.current;
      const fresh = rectQuad(frame.x, frame.y, frame.w, frame.h);
      if (!target || !t) {
        if (!cancelled) setQuad(fresh);
        return;
      }
      // ⚠️ TWO SPELLED-OUT CALLS, NOT ONE THROUGH A PICKED-OUT METHOD.
      // `const read = t.text_perspective_of ?? t.shape_perspective_of` then
      // `read.call(t, id)` reads better and is wrong twice over: the Stage-3.5
      // audit matches a call's RECEIVER, so an aliased method is invisible to
      // it and silently absent from the gate (the blind spot documented in
      // engineAsyncMigration.contract.test.ts — it caught exactly this here),
      // and rebinding `this` on a worker proxy's method is not something the
      // proxy contract promises.
      let flat: Float32Array | null = null;
      if (target.kind === "text") {
        if (typeof t.text_perspective_of === "function") {
          flat = await t.text_perspective_of(target.id);
        }
      } else if (typeof t.shape_perspective_of === "function") {
        flat = await t.shape_perspective_of(target.id);
      }
      if (cancelled) return;
      const stored = fromFlat(flat);
      // No stored quad, or a stored identity, both mean "start from the
      // rectangle" — the identity IS the rectangle, expressed normalized.
      if (!stored || isIdentity(stored)) {
        setQuad(fresh);
        return;
      }
      // ⚠️ RECOVER THE UNWARPED RECT FIRST, for TEXT. `frame` is the
      // annotation's LIVE bounds, and once a warp is applied those are the
      // bounding box of the WARPED tile — while the engine stores corners
      // normalized against the UNWARPED one (the warp is the last stage of the
      // tile pipeline, so the quad describes the input to it, not the output).
      //
      // Denormalising straight onto `frame` therefore draws the handles in the
      // wrong place, and — worse — a second Apply would re-normalise against
      // the warped box and COMPOUND the transform, so each visit would shear
      // the text further with no way back.
      //
      // No engine round trip is needed to fix it: the warped bbox IS the
      // bounding box of the stored quad, so the unwarped rect falls straight
      // out of the two. Scale `frame` up by the quad's own normalized extent
      // and shift its origin back by the quad's offset.
      //
      // A SHAPE NEEDS NONE OF THIS, and that is a property of the basis, not
      // luck: `x0,y0,x1,y1` are the shape's own geometry and the warp never
      // writes back to them, so a shape's bbox means the same thing warped or
      // not. Recovering a "pre-warp" rect from it would be undoing a transform
      // that was never applied — the handles would land off the shape.
      const base = target.kind === "shape" ? frame : unwarpedBase(frame, stored);
      // Apply normalizes against THIS, so a re-applied quad replaces the stored
      // one rather than stacking on top of it.
      baseRef.current = base;
      const local = denormalise(stored, base.w, base.h);
      setQuad(local.map((p) => ({ x: base.x + p.x, y: base.y + p.y })) as Quad);
    };
    void seed();
    return () => {
      cancelled = true;
    };
    // `frameKey` is the VALUE-identity of `frame`, which is read through a ref
    // inside. Depending on `frame` itself re-runs this on every parent render
    // and wipes the drag — see the ⚠️ above. (No eslint-disable needed: the
    // rule cannot see through the ref, so it has nothing to complain about,
    // and adding a disable comment here would itself be flagged as unused.)
  }, [frameKey, targetKey, dismissed, toolRef, setQuad, scope]);

  /**
   * LAYER scope: seed the quad on everything the active layer holds.
   *
   * Keyed on primitives for the same reason as above — `docRev` moves on a
   * commit, an undo or a redo, never mid-drag — so the user's drag is never
   * wiped, but an Apply re-seeds on the result instead of leaving a stale box
   * whose next Apply would map through a frame that no longer exists.
   */
  const layerKey = `${photoId}|${activeLayerId}|${docRev}|${imgW}x${imgH}`;
  const imgRef = useRef({ imgW, imgH });
  imgRef.current = { imgW, imgH };
  useEffect(() => {
    if (scope !== "layer") {
      layerRef.current = null;
      return;
    }
    if (dismissed) {
      setQuad(null);
      baseRef.current = null;
      layerRef.current = null;
      return;
    }
    let cancelled = false;
    const seed = async () => {
      const t = toolRef.current;
      const { imgW, imgH } = imgRef.current;
      if (!t || imgW <= 0 || imgH <= 0) return;
      const contents = await readActiveLayer(t, imgW, imgH);
      if (cancelled) return;
      const f = layerFrame(contents);
      layerRef.current = f ? { frame: f, contents } : null;
      baseRef.current = f;
      setLayerEmpty(!f);
      setLayerHasPixels(contents.raster !== null);
      setQuad(f ? rectQuad(f.x, f.y, f.w, f.h) : null);
    };
    void seed();
    return () => {
      cancelled = true;
    };
  }, [layerKey, scope, dismissed, toolRef, setQuad]);

  /**
   * Drop the target when the ACTIVE LAYER changes.
   *
   * Both annotation lists are per-layer (`get_text_annotations` and
   * `get_shape_annotations` answer for the active layer only), so an id picked
   * on layer 2 names nothing on layer 1 — or, worse, names a DIFFERENT object
   * that happens to share the number. Holding the pick across the switch would
   * leave the box floating over an object that is no longer there and commit
   * into a layer the user cannot see.
   */
  const firstLayerRef = useRef(activeLayerId);
  useEffect(() => {
    if (firstLayerRef.current === activeLayerId) return;
    firstLayerRef.current = activeLayerId;
    // Object scope STAYS object scope with no pick — the panel asks for one.
    // Dropping silently to a pixel warp is the bug this tool used to have.
    setTarget(null);
  }, [activeLayerId, setTarget]);

  /** True once a handle has moved off the starting rectangle. */
  const dirty = (() => {
    const base = baseRef.current;
    if (!quad || !base) return false;
    const start = rectQuad(base.x, base.y, base.w, base.h);
    return quad.some(
      (p, i) =>
        Math.abs(p.x - start[i].x) > 0.5 || Math.abs(p.y - start[i].y) > 0.5,
    );
  })();

  const valid = quad ? isValidQuad(quad) : false;

  const reset = useCallback(() => {
    const base = baseRef.current;
    if (!base) return;
    setQuad(rectQuad(base.x, base.y, base.w, base.h));
  }, [setQuad]);

  /**
   * Commit the quad.
   *
   * Returns true when the engine accepted it. A refusal is not an error path
   * to swallow: the engine rejects degenerate and self-crossing quads, and the
   * caller keeps the overlay live so the user can drag a handle back rather
   * than losing the gesture.
   */
  const apply = useCallback(async (): Promise<boolean> => {
    const t = toolRef.current;
    const base = baseRef.current;
    if (!t || !quad || !base || !isValidQuad(quad) || !layerVisible) return false;

    /**
     * Layer scope: the pixels, then every object, as ONE undo step.
     *
     * The first real change opens the step; `continue_step` right before each
     * later setter joins it (ADR-088 — the same move a Smart Callout makes).
     * The plan skips objects whose quad would not change, so every setter
     * sent here is a real edit that snaps and so CONSUMES its join, rather
     * than leaving it armed for the user's next, unrelated edit.
     *
     * The objects are re-read now, not taken from the seed: they are mapped
     * through the seed's FRAME (what the quad was dragged from), but the
     * corners each one is drawn at must be today's.
     */
    const commitLayer = async (): Promise<boolean> => {
      const seed = layerRef.current;
      if (!seed) return false;
      const { imgW, imgH } = imgRef.current;
      const contents = await readActiveLayer(t, imgW, imgH);
      const plan = planLayerWarp(contents, seed.frame, quad);
      if (!plan) return false;
      let opened = false;
      if (plan.raster) {
        if (typeof t.perspective_warp_region !== "function") return false;
        const r = plan.raster;
        if (!(await t.perspective_warp_region(r.x, r.y, r.w, r.h, toFlat(quad)))) {
          return false; // refused before any change: nothing to undo
        }
        opened = true;
      }
      for (const o of plan.objects) {
        const flat = toFlat(o.quad);
        if (opened) t.continue_step();
        const ok =
          o.kind === "text"
            ? await t.set_text_perspective(o.id, flat)
            : await t.set_shape_perspective(o.id, flat);
        opened = opened || ok;
      }
      return opened;
    };

    const commit = async (): Promise<boolean> => {
      if (scope === "layer") return commitLayer();
      if (target) {
        // Normalise against the object's own box before storing — the engine
        // keeps fractions, not pixels, which is what lets the warp survive a
        // later edit that changes the object's size.
        const local = quad.map((p) => ({
          x: p.x - base.x,
          y: p.y - base.y,
        })) as Quad;
        const flat = toFlat(normalise(local, base.w, base.h));
        if (target.kind === "text") {
          if (typeof t.set_text_perspective !== "function") return false;
          return await t.set_text_perspective(target.id, flat);
        }
        if (typeof t.set_shape_perspective !== "function") return false;
        return await t.set_shape_perspective(target.id, flat);
      }
      // Object scope with no pick has no quad, so it never gets here — and if
      // it somehow did, it must NOT warp pixels nobody asked to warp.
      return false;
    };
    const ok = await commit();
    if (!ok) return false;
    flushToCanvas();
    // One sync per commit: this is what puts the engine's "Perspective"
    // snapshot label into Review → History. The label comes from the engine
    // (`snap("Perspective")` / `Op::label`), not from here, so the two undo
    // engines cannot disagree about what the step is called.
    syncState();
    return true;
  }, [toolRef, quad, target, scope, layerVisible, flushToCanvas, syncState]);

  /**
   * Esc CANCELS — it takes the box and its grid off the canvas entirely,
   * rather than resetting the corners.
   *
   * It used to reset, and only when the quad was already dirty, which meant a
   * freshly-placed box could not be dismissed at all: Esc did nothing, and the
   * six-handle frame stayed over the picture until the tool was switched away.
   * Reset still exists — it is a button, where an undo-shaped action belongs —
   * and Esc now does the thing every other overlay in the app makes it do.
   */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !quad) return;
      // Same guard the crop rect's Escape uses: a field has its own idea of
      // what Escape means, and stealing it there would cancel the box while
      // someone was clearing a text input.
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      e.preventDefault();
      dismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [quad, dismiss]);

  /**
   * Re-entering the tool ARMS it.
   *
   * Cancel dismisses this visit's box, not the tool itself — leaving the flag
   * set across a tool switch would mean picking Perspective again and getting
   * a blank canvas with no explanation. The panel's "Place box" is the way
   * back WITHIN a visit; this is the way back across one.
   */
  useEffect(() => {
    arm();
    // Mount only: `arm` is a stable store action, so this runs once per visit.
  }, [arm]);

  /** What the commit will move, as the panel and the action bar name it: the
   *  layer's name in layer scope, the object's kind in object scope. */
  const targetLabel = scope === "layer" ? layerName : (target?.label ?? null);
  const translate = useT();
  /** Why Apply cannot run however the corners sit, or null. */
  const blocked = !layerVisible
    ? translate("tools.perspective.blocked.hidden")
    : scope === "layer" && layerEmpty
      ? translate("tools.perspective.blocked.empty")
      : scope === "object" && !target
        ? translate("tools.perspective.blocked.noObject")
        : null;
  /** True when Apply leaves everything editable (no pixels resampled). */
  const vector = scope === "object" ? target !== null : !layerHasPixels;

  // Publish the derived flags for the panel. `setStatus` no-ops when nothing
  // changed, so this is safe to run on every render including mid-drag.
  useEffect(() => {
    setStatus({ dirty, valid, targetLabel, blocked, vector });
  }, [setStatus, dirty, valid, targetLabel, blocked, vector]);

  // Hand the panel its three actions. Cleared on unmount so the buttons
  // disable themselves rather than calling into a stale closure over a dead
  // engine.
  useEffect(() => {
    registerApi({ apply, reset, cancel: dismiss });
    return () => registerApi(null);
  }, [registerApi, apply, reset, dismiss]);

  return {
    quad,
    setQuad,
    dirty,
    valid,
    reset,
    apply,
    cancel: dismiss,
    targetLabel,
    blocked,
    vector,
    /** The identity, exported so callers can express "no warp" without
     *  importing the geometry module themselves. */
    IDENTITY_QUAD,
  };
}
