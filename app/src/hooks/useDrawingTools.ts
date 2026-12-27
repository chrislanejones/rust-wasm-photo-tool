import { importEngine } from "@/lib/engineGate";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { zTargetIndex, type ZMove } from "@/lib/shapeZOrder";
import type { ShapeName, ToolType, ToolSettings } from "@/lib/types";
import type { ImageHorseTool } from "stamp_tool";
import { cropTracked } from "@/stores/useSvgSourceStore"; // SVG export's crop record
import { useAnnotationStore } from "@/stores/useAnnotationStore";
import { useToolStore } from "@/stores/useToolStore";
import { findForeignAnnotation } from "@/lib/annotationHitTest";
import { canonicalCornerRadii, type Point } from "@/lib/shapeSloppiness";
import { normalizeDeg } from "@/lib/shapeRotation";
import { drawArrowPreview, drawCropPreview, drawShapePreview } from "@/lib/drawPreview";
import { constrainCropFallback, freeCropRect } from "@/lib/cropRatioFallback";
import { inModal } from "@/lib/inModal";
import { layoutOnly, ownsEnter, ownsEscape, ownsListKey } from "@/lib/ownsKeys";
import { PressQueue } from "@/lib/pressQueue";
import { removeCalloutOf, usePinSteps } from "@/hooks/usePinSteps";
import { liveDragActive, takeLiveEdit, takeLiveRadii } from "@/lib/liveEditGeometry";
import { noteCommit, registerAnnotationCommit } from "@/lib/annotationEdits";
import {
  drawnShapeFor,
  editStateFromShape,
  FILL_MODE_KIND,
  FILLABLE_KINDS,
  panelFieldsForStyle,
  panelShapeStyle,
  panelStylePatch,
  pendingStarAndCorners,
  pendingShapeType,
  SHAPE_NAME_KIND,
  withEditGeometry,
  withLatePanelRestyle,
  type CropSelection,
  type DrawEditState,
  type ShapeMeta,
} from "@/lib/drawEditState";

// The drawing stack's types and pure helpers live in lib/drawEditState.ts and
// are re-exported here, so every existing `@/hooks/useDrawingTools` import
// keeps working unchanged.
export type { CropSelection, DrawEditState, Point, ShapeMeta } from "@/lib/drawEditState";
export { pendingShapeType, panelStylePatch } from "@/lib/drawEditState";

interface UseDrawingToolsOptions {
  toolRef: React.RefObject<ImageHorseTool | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  /** The rubber-band preview surface (`DrawPreviewOverlay`) — a transparent
   *  sibling of the main canvas at the same resolution and transform.
   *
   *  Every preview stroke goes HERE, never on `canvasRef`. The main canvas is
   *  the engine's output surface and nothing in React may draw on it: that is
   *  the project's engine-owns-pixels invariant, and it is also what ADR-024
   *  Stage 4 needs, since a canvas handed to a worker via
   *  `transferControlToOffscreen()` can no longer return a 2D context here.
   *
   *  Optional so the hook still functions if the overlay has not mounted yet
   *  (first frame); the preview is simply not drawn until it has. */
  previewRef?: React.RefObject<HTMLCanvasElement | null>;
  activeTool: ToolType;
  settings: ToolSettings;
  flushToCanvas: () => void;
  syncState: () => void;
  /** "pins" when the Shapes tool's Pins tab is active (click drops a callout
   *  disc); `null` for the normal Shapes/Arrows rubber-band behavior. */
  penMode?: "pins" | null;
  /** Locked aspect ratio for crop drags as `[w, h]`. Null = free drag. */
  cropRatio?: [number, number] | null;
  /** Image dimensions used to clip the constrained crop to the canvas. */
  imageWidth?: number;
  imageHeight?: number;
}

export function useDrawingTools({
  toolRef,
  canvasRef,
  previewRef,
  activeTool,
  settings,
  flushToCanvas,
  syncState,
  penMode,
  cropRatio,
  imageWidth,
  imageHeight,
}: UseDrawingToolsOptions) {
  // Pins sub-mode kept in a ref so the stable mouse callbacks read the freshest
  // value.
  const penModeRef = useRef(penMode);
  penModeRef.current = penMode;
  // Keep ratio + image dims in a ref so onMouseMove/Up closures see the
  // freshest values without forcing a reattach of all the handlers.
  const cropRatioRef = useRef(cropRatio);
  cropRatioRef.current = cropRatio;
  const imageDimsRef = useRef({ w: imageWidth ?? 0, h: imageHeight ?? 0 });
  imageDimsRef.current = { w: imageWidth ?? 0, h: imageHeight ?? 0 };

  // Cache the synchronous Rust constrain entry point. WASM is already
  // initialized by the time the crop tool is reachable, but we fall back
  // to a JS computation if it's somehow missing.
  const constrainRef = useRef<
    | ((
        sx: number, sy: number, ex: number, ey: number,
        rw: number, rh: number, iw: number, ih: number,
      ) => Uint32Array | undefined)
    | null
  >(null);
  // Warm the cache from an effect, not from the render body. The import is
  // async either way, so `constrainRef.current` is null immediately after the
  // first render in both versions, and the only reader (`constrainDrag`) runs
  // from pointer handlers long after mount — with a JS fallback if the cache is
  // still cold. Starting it during render was a side effect in the render
  // phase, which a discarded/replayed render would fire spuriously.
  useEffect(() => {
    if (constrainRef.current) return;
    // importEngine waits until the engine is wanted: a phone never loads it.
    void importEngine().then((mod) => { constrainRef.current = mod.constrain_crop_to_ratio; }).catch(() => {});
  }, []);

  /** Apply the locked-ratio constraint to a raw drag rect. Returns null
   *  when no ratio is locked so callers fall back to the free path. */
  const constrainDrag = useCallback(
    (start: Point, end: Point): { x: number; y: number; w: number; h: number } | null => {
      const ratio = cropRatioRef.current;
      const dims = imageDimsRef.current;
      if (!ratio || !dims.w || !dims.h) return null;
      const fn = constrainRef.current;
      if (fn) {
        const out = fn(
          Math.round(start.x), Math.round(start.y),
          Math.round(end.x), Math.round(end.y),
          ratio[0], ratio[1],
          dims.w, dims.h,
        );
        if (out && out.length === 4) {
          return { x: out[0], y: out[1], w: out[2], h: out[3] };
        }
      }
      // Cold-cache JS fallback — equivalent geometry.
      return constrainCropFallback(start, end, ratio);
    },
    [],
  );
  const isDrawing = useRef(false);
  const startPoint = useRef<Point | null>(null);
  const lastPoint = useRef<Point | null>(null);
  // Presses wait on the engine; their moves and release are buffered and
  // they are handled in order (lib/pressQueue.ts — the dropped-drag fix).
  const [presses] = useState(() => new PressQueue());
  const finishDragRef = useRef<(atPress?: ToolSettings) => void>(() => {});

  // The preview surface's 2D context, or null while it is unmounted.
  //
  // There used to be a `preSnapshot` ImageData ref here holding a full-canvas
  // copy taken on mousedown, restored on every pointermove and again on mouseup
  // to erase the rubber band. Drawing on a transparent overlay removes the need
  // for it entirely — `clearRect` erases in constant time instead of blitting a
  // 12-megapixel copy back.
  const previewCtx = useCallback(() => {
    const c = previewRef?.current;
    if (!c) return null;
    return c.getContext("2d");
  }, [previewRef]);

  /** Wipe the rubber band. Safe to call when nothing is drawn or unmounted. */
  const clearPreviewSurface = useCallback(() => {
    const c = previewRef?.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
  }, [previewRef]);
  const [cropSelection, setCropSelection] = useState<CropSelection | null>(
    null,
  );

  // ── Shape/arrow edit overlay state ─────────────────────────────────
  const [editState, setEditState] = useState<DrawEditState | null>(null);
  const editStateRef = useRef<DrawEditState | null>(null);
  editStateRef.current = editState;
  // A committed edit, drawn (click-through) until the engine has drawn it — never live again.
  const [settlingEdit, setSettlingEdit] = useState<DrawEditState | null>(null);
  // Fresh settings for commit-time reads from stable callbacks.
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // True once the user actually drags an existing-shape selection — lets
  // commitEdit skip a no-op "Edit Shape" history entry when a selection is
  // committed without being moved.
  const editDirtyRef = useRef(false);

  // Baseline the panel is diffed against by `panelStylePatch`. Declared up here
  // with the other refs because `selectShape` re-seeds it from the shape it is
  // opening, and reading it from below its own declaration is needlessly
  // fragile.
  const prevStyleSettingsRef = useRef(settings);
  // The panel as `selectShape` synced it, never advanced: see `withLatePanelRestyle`.
  const selectedStyleBaselineRef = useRef<ToolSettings | null>(null);
  // Live shape annotations (for the Reselect list + canvas hit-test).
  const [shapes, setShapes] = useState<ShapeMeta[]>([]);
  // Mirror for callbacks that read the CURRENT draw order without being re-created
  // on every refresh (`moveShape`, its keydown effect); like `editStateRef`.
  const shapesRef = useRef<ShapeMeta[]>([]);
  useEffect(() => {
    shapesRef.current = shapes;
  }, [shapes]);
  // ADR-024 Stage 3.5: a rejected engine call and malformed JSON share the
  // catch below and its empty-list fallback.
  const refreshShapes = useCallback(async () => {
    const tool = toolRef.current;
    if (!tool) return setShapes([]);
    try {
      setShapes(JSON.parse(await tool.get_shape_annotations()) as ShapeMeta[]);
    } catch {
      setShapes([]);
    }
  }, [toolRef]);

  // width() is outside the worker's BLIT_CAN_WAIT_FOR, so its reply means any owed blit has drawn.
  const settle = useCallback((es: DrawEditState) => {
    const ghost = { ...es, settling: true };
    setEditState(null);
    setSettlingEdit(ghost);
    return async () => (await toolRef.current?.width(),
      setSettlingEdit((cur) => (cur === ghost ? null : cur)));
  }, [toolRef]);

  /**
   * Commit the pending shape/arrow as a live (non-destructive) annotation:
   * `add_shape_annotation` for a freshly drawn shape, or
   * `update_shape_annotation` when re-editing an existing one. All pixel work
   * stays in Rust; the shape remains re-selectable. No-op when nothing is
   * pending, so every trigger can call it unconditionally.
   */
  const commitEdit = useCallback(async () => {
    const live = takeLiveEdit(editStateRef.current, editDirtyRef); // a drag in flight included
    const es = withLatePanelRestyle(live, selectedStyleBaselineRef.current, useToolStore.getState().toolSettings, editDirtyRef);
    if (!es) return;
    editStateRef.current = null;
    const settled = settle(es); // cleared before the engine drew it, shapes vanished on Apply
    const tool = toolRef.current;
    if (!tool) return settled();
    const s = settingsRef.current;
    // Existing-shape edits keep the shape's own style; new shapes read the
    // current toolbar settings live — except the TYPE, which every pending
    // shape pins at draw time (see `pendingShapeType` / `drawnShape`).
    const shapeName = pendingShapeType(es, s.shape);
    const arrowStyle = es.style?.arrowStyle ?? s.arrowStyle;
    // Keep the real kind across an edit (a pin = kind 5 shows as a circle handle, commits as a pin).
    const kind =
      es.style?.kindByte ??
      (es.kind === "arrow" ? 4 : (SHAPE_NAME_KIND[shapeName] ?? 0));
    const arrowByte = arrowStyle === "double" ? 1 : 0;
    // Stroke and interior fill (FILLABLE_KINDS; line/arrow/pin commit 0). Edits keep the captured
    // style so move/resize doesn't swap it; new shapes read the live panel, by kind.
    const { strokeColor, strokeWidth, fillMode, fillColor } = es.style ?? panelShapeStyle(s, kind);
    const fillColor2 = es.style?.fillColor2 ?? s.fillColor2;
    const gradientAngle = es.style?.gradientAngle ?? s.gradientAngle;
    const fillBlock = es.style?.fillBlock ?? s.fillBlock;
    // FILLABLE_KINDS mirrors `annotations::is_fillable_kind` — change both.
    const fillKind = FILLABLE_KINDS.has(kind) ? FILL_MODE_KIND[fillMode] : 0;
    const fillHex = fillColor ?? "#000000";
    const fill2Hex = fillColor2 ?? "#000000";
    const fillAngle = gradientAngle ?? 0;
    const fillBlockVal = fillBlock ?? 16;
    // Sloppiness: reselected shapes keep theirs, new shapes read the panel live (like strokeColor).
    const sloppiness = es.style?.sloppiness ?? s.sloppiness ?? 0;
    const { starPoints, cornerRadii } = pendingStarAndCorners(es, s, kind, shapeName);
    const rotation = normalizeDeg(es.rotation ?? 0);
    if (es.editId != null) {
      // Re-selection committed without a drag → just un-hide it, no history.
      if (!editDirtyRef.current) {
        tool.set_editing_shape(-1);
        flushToCanvas();
        await refreshShapes().then(settled);
        return;
      }
      tool.update_shape_annotation(
        es.editId,
        kind,
        es.start.x,
        es.start.y,
        es.end.x,
        es.end.y,
        strokeColor,
        strokeWidth,
        arrowByte,
        fillKind,
        fillHex,
        fill2Hex,
        fillAngle,
        fillBlockVal,
        sloppiness,
        starPoints,
        rotation,
        cornerRadii,
      );
      tool.set_editing_shape(-1);
    } else {
      const newId = await tool.add_shape_annotation(
        kind,
        es.start.x,
        es.start.y,
        es.end.x,
        es.end.y,
        strokeColor,
        strokeWidth,
        arrowByte,
        fillKind,
        fillHex,
        fill2Hex,
        fillAngle,
        fillBlockVal,
        sloppiness,
        starPoints,
        rotation,
        cornerRadii,
      );
      // The just-drawn shape becomes the Align/Placement target, so the
      // grid (and numpad 1-9) can place it immediately after drawing.
      if (newId >= 0) {
        useAnnotationStore.getState().setSelectedObject({
          key: `s${newId}`,
          type: "shape",
          id: newId,
          label: shapeName,
        });
      }
    }
    flushToCanvas();
    syncState();
    await refreshShapes().then(settled);
  }, [toolRef, flushToCanvas, syncState, refreshShapes, settle]);

  /** Escape: drop the pending edit. For an existing-shape edit this also
   *  un-hides the committed shape (clears the Rust editing flag) and repaints. */
  const cancelEdit = useCallback(() => {
    const es = takeLiveEdit(editStateRef.current);
    editStateRef.current = null;
    if (es?.editId == null || !toolRef.current) return setEditState(null);
    const settled = settle(es); // drawn until the un-hide is
    toolRef.current.set_editing_shape(-1);
    flushToCanvas();
    void refreshShapes().finally(settled);
  }, [toolRef, flushToCanvas, refreshShapes, settle]);

  /** Load an existing live shape into the edit overlay so it can be moved,
   *  resized, or re-angled. The committed shape is suppressed from the Rust
   *  render while editing (the overlay preview stands in for it). */
  const selectShape = useCallback(
    async (id: number) => {
      const tool = toolRef.current;
      if (!tool) return;
      // AWAITED, not fire-and-forget. `commitEdit` writes the pending shape into
      // the engine, and the very next line reads the annotation list back — so
      // dropping the await would race the read against the write and the list
      // could arrive without the shape just committed.
      if (editStateRef.current) await commitEdit();
      let list: ShapeMeta[];
      try {
        list = JSON.parse(await tool.get_shape_annotations()) as ShapeMeta[];
      } catch {
        list = [];
      }
      const sh = list.find((s) => s.id === id);
      if (!sh) return;
      // Freehand polylines (kind 6) have no bbox-handle representation — they're
      // delete-only via the Reselect panel. Ignore reselect for them.
      if (sh.kind === 6) return;
      // Bézier pen paths (kind 7) are edited by the PenOverlay (anchors +
      // control points), never by the rect-bbox handles. They used to fall
      // through `SHAPE_KIND_NAME[kind] ?? "rect"` below, which hid the baked
      // path via set_editing_shape and drew a rectangle in its place — so
      // reselecting a path made it VANISH. AppShell routes kind 7 to the pen
      // overlay instead (see handleSelectObject).
      if (sh.kind === 7) return;
      const next = editStateFromShape(sh);
      tool.set_editing_shape(id);
      flushToCanvas();
      editDirtyRef.current = false;
      editStateRef.current = next;
      setEditState(next);
      // Load the shape's style INTO the panel, and seed the diff baseline with
      // the same values so this sync is not mistaken for a user edit.
      //
      // Without this the panel keeps whatever was last used, which made
      // `panelStylePatch` unable to see a real edit: reselect an orange shape
      // while the panel still reads purple, click purple because that is the
      // color you want, and the panel's value does not change — so the diff
      // returned null, the shape stayed orange, and nothing reached history.
      // Syncing here makes "the panel value changed" mean exactly "the user
      // changed a control", which is the invariant the diff depends on. It also
      // stops the panel lying about what is selected, and makes the baseline
      // the SHAPE's style, so changing only the width can no longer drag a
      // stale panel color along with it.
      const synced: ToolSettings = {
        ...settingsRef.current,
        ...panelFieldsForStyle(next.style!),
        arrowStyle: next.style!.arrowStyle,
        sloppiness: next.style!.sloppiness,
        fillColor2: next.style!.fillColor2,
        gradientAngle: next.style!.gradientAngle,
        fillBlock: next.style!.fillBlock,
        starPoints: next.style!.starPoints,
        cornerRadii: next.style!.cornerRadii,
      };
      prevStyleSettingsRef.current = synced;
      selectedStyleBaselineRef.current = synced;
      useToolStore.getState().setToolSettings((p) => ({ ...p, ...synced }));
      // Selecting a shape — from the canvas OR the Reselect list — makes it
      // the object the Align/Placement grid acts on. Previously only the
      // Reselect list set this, so the grid stayed disabled for objects
      // selected directly on canvas.
      useAnnotationStore.getState().setSelectedObject({
        key: `s${id}`,
        type: "shape",
        id,
        label: next.style?.shape ?? "rect",
      });
    },
    [toolRef, commitEdit, flushToCanvas],
  );

  /** Restack a live shape — bring forward / send backward / to front / to
   *  back. One "Reorder Shape" history step; resolves false (and touches
   *  nothing) when the move is already satisfied. Z-order is the engine's
   *  list order, so this is one `move_shape_annotation` call — ADR-044. */
  const moveShape = useCallback(
    async (id: number, dir: ZMove): Promise<boolean> => {
      const tool = toolRef.current;
      if (!tool) return false;
      const to = zTargetIndex(
        shapesRef.current.map((s) => s.id),
        id,
        dir,
      );
      if (to === null) return false;
      if (!(await tool.move_shape_annotation(id, to))) return false;
      flushToCanvas();
      syncState();
      await refreshShapes();
      return true;
    },
    [toolRef, flushToCanvas, syncState, refreshShapes],
  );

  // Pins: drop (at the Next number), delete, Renumber, Smart Callouts — usePinSteps.
  const afterPinChange = useCallback(async () => {
    flushToCanvas();
    syncState();
    await refreshShapes();
  }, [flushToCanvas, syncState, refreshShapes]);
  const { dropPin, removePin } = usePinSteps({ toolRef, settingsRef, shapes, afterChange: afterPinChange });

  /** Delete a live shape (from the Reselect list X). One history step. */
  const removeShape = useCallback(
    async (id: number) => {
      const tool = toolRef.current;
      if (!tool) return;
      if (editStateRef.current?.editId === id) {
        editStateRef.current = null;
        setEditState(null);
        tool.set_editing_shape(-1);
      }
      // A pin closes the gap it leaves, and takes a callout's leader and label
      // with it (usePinSteps); so does a callout's leader. Anything else just goes.
      if (shapesRef.current.some((s) => s.id === id && s.kind === 5)) await removePin(id);
      else if (!(await removeCalloutOf(tool, { shape: id }))) tool.remove_shape_annotation(id);
      // A deleted shape can't stay the Align target.
      useAnnotationStore
        .getState()
        .setSelectedObject((prev) =>
          prev?.type === "shape" && prev.id === id ? null : prev,
        );
      flushToCanvas();
      syncState();
      await refreshShapes();
    },
    [toolRef, flushToCanvas, syncState, refreshShapes, removePin],
  );

  // Refresh the shape list after any external history change (undo/redo/jump
  // restore a different shape overlay). Same event the text tool listens to.
  // If the shape currently being edited vanished (undone away), drop the
  // overlay so we don't leave a hidden shape with no preview.
  // Was a `text-annotations-changed` window event before stage 4; now driven by
  // the annotation-revision counter in the store. prevRev skips the mount run so
  // this fires only on an actual bump (matching the old event-only semantics).
  const annotationsRevision = useAnnotationStore((s) => s.annotationsRevision);
  const prevAnnotationsRev = useRef(annotationsRevision);
  useEffect(() => {
    if (prevAnnotationsRev.current === annotationsRevision) return;
    prevAnnotationsRev.current = annotationsRevision;
    // ADR-024 Stage 3.5. An effect callback cannot be `async` — React reads the
    // returned Promise as its cleanup — so this is an async IIFE with a
    // cancellation flag.
    //
    // THE FLAG MATTERS HERE. This fires on every undo/redo/history jump, so two
    // revisions can be in flight at once behind the worker and land in either
    // order. The stale one would tear down an edit overlay the newer revision
    // had just confirmed is still valid, leaving a hidden shape with no preview
    // — exactly the state this effect exists to prevent.
    //
    // `await tool?.get_shape_annotations() ?? "[]"` keeps the optional chain's
    // short-circuit: with no tool the await yields `undefined` and `??` supplies
    // the empty list, same as before.
    let cancelled = false;
    void (async () => {
      await refreshShapes();
      const editId = editStateRef.current?.editId;
      if (cancelled || editId == null) return;
      const tool = toolRef.current;
      let stillThere: boolean;
      try {
        stillThere = (
          JSON.parse((await tool?.get_shape_annotations()) ?? "[]") as ShapeMeta[]
        ).some((s) => s.id === editId);
      } catch {
        stillThere = false;
      }
      if (cancelled) return;
      if (!stillThere) {
        editStateRef.current = null;
        setEditState(null);
        tool?.set_editing_shape(-1);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [annotationsRevision, refreshShapes, toolRef]);

  // Publish which RESELECTED shape the edit box holds (see the store field).
  // Derived here, from the one piece of state that knows, so every path that
  // opens or clears the box — select, commit, cancel, undo removing it — is
  // covered without each remembering to write it.
  const editingKind = editState?.editId != null ? (editState.style?.kindByte ?? null) : null;
  const editingId = editState?.editId ?? null;
  useEffect(() => {
    useAnnotationStore.getState().setEditingShapeKind(editingKind);
    useAnnotationStore.getState().setEditingShapeId(editingId);
  }, [editingKind, editingId]);

  // A Shift-click on a second shape took the open one into a group: the
  // group's bar acts on both now, so the edit box commits and closes rather
  // than staying up over one of them (Night 10-23).
  const picked = useAnnotationStore((st) => st.picked);
  useEffect(() => {
    if (editingId != null && picked.shapes.length + picked.texts.length > 1 && picked.shapes.includes(editingId)) {
      noteCommit(commitEdit());
    }
  }, [picked, editingId, commitEdit]);

  /** Overlay handle drags push new geometry here (canvas coords). `rotation`
   *  is passed only by the rotate handle; every other drag leaves it as is. */
  const updateEditGeometry = useCallback((start: Point, end: Point, rotation?: number, shape?: ShapeName) => {
    editDirtyRef.current = true;
    setEditState((prev) => {
      if (!prev) return prev;
      const next = withEditGeometry(prev, start, end, rotation, shape);
      editStateRef.current = next;
      return next;
    });
  }, []);

  // Panel restyles of a RESELECTED shape — see `panelStylePatch`.
  useEffect(() => {
    const prev = prevStyleSettingsRef.current;
    prevStyleSettingsRef.current = settings;
    const dot = takeLiveRadii(); // a corner-dot drag's final radii, applied even if the panel already had them
    const es = editStateRef.current;
    // No snapshot = a brand-new shape, which already reads the panel live.
    if (!es?.style) return;
    const restyle = panelStylePatch(prev, settings, es.style.kindByte);
    const patch = dot ? { ...restyle, cornerRadii: dot } : restyle;
    if (!patch) return;
    editDirtyRef.current = true;
    setEditState((cur) => {
      if (!cur?.style) return cur;
      const next = { ...cur, style: { ...cur.style, ...patch } };
      editStateRef.current = next;
      return next;
    });
  }, [settings]);

  // Key triggers — listeners exist only while an edit is pending.
  // Enter commits, Escape cancels, Delete/Backspace deletes, and Ctrl+Z
  // drops an UNCOMMITTED change instead of reaching the engine.
  //
  // CAPTURE: runs before useKeyboardShortcuts' bubble Ctrl+Z (below). LAYOUT effect: bound before
  // the pending shape paints (an Enter in that frame was dropped). Not bound once at mount: the
  // later-registered ShapeActionsOverlay mid-drag Escape must keep running first and stop this.
  useLayoutEffect(() => {
    if (!editState) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || inModal(t) || (e.key === "Enter" && ownsEnter(t)) || ownsListKey(e)) return;
      const es = editStateRef.current;
      if (!es) return;
      if (e.key === "Enter") {
        e.preventDefault();
        // A DOM listener cannot await, and since Stage 3.5 this returns a
        // Promise. Noted rather than ignored — same as the pointerdown below.
        noteCommit(commitEdit());
      } else if (e.key === "Escape") {
        // The Review chooser's Escape cancels the chooser, not the edit.
        if (ownsEscape(t)) return;
        e.preventDefault();
        cancelEdit();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        // The Reselect list's ✕ row handles its own Delete and calls
        // preventDefault — yield to it, or one keypress deletes two shapes.
        if (e.defaultPrevented) return;
        e.preventDefault();
        if (es.editId != null) {
          // A selected committed shape: one "Delete Shape" history step.
          void removeShape(es.editId);
        } else {
          // A drawn-but-uncommitted shape: nothing is in the engine yet, so
          // there is nothing to snap — just drop it.
          cancelEdit();
        }
      } else if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        (e.code === "ArrowUp" || e.code === "ArrowDown") &&
        es.editId != null
      ) {
        // Restack the SELECTED committed shape. Ctrl+Shift+↑/↓ one step, add
        // Alt to go all the way. The bracket chords were the obvious choice
        // and every one of them is taken — Ctrl+[ ] is brush size and
        // Ctrl+Shift+[ ] is LAYER front/back — so shapes get the arrows.
        e.preventDefault();
        const up = e.code === "ArrowUp";
        void moveShape(es.editId, e.altKey ? (up ? "front" : "back") : up ? "forward" : "backward");
      } else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === "z" || e.key === "Z")) {
        // Ctrl+Z with an uncommitted change: the change the user SEES is the
        // pending one, and it is not in the engine. Letting the engine undo
        // run would step back over the PREVIOUS action while the pending
        // shape stayed on screen — "undo skipped one". So the pending change
        // is the step: discard it (same as Escape) and stop the engine undo.
        // A clean re-selection has no pending change and falls through.
        if (es.editId == null || editDirtyRef.current || liveDragActive()) {
          e.preventDefault();
          e.stopImmediatePropagation();
          cancelEdit();
        }
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [editState, commitEdit, cancelEdit, removeShape, moveShape]);

  // Escape releases a pending crop selection (Edit & Transform tool) without
  // applying it — bound only while a crop rect actually exists.
  useEffect(() => {
    if (activeTool !== "crop" || !cropSelection) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      e.preventDefault();
      setCropSelection(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeTool, cropSelection]);

  // Publish only WHETHER a crop rectangle exists, for the panel's Apply Crop.
  // The Enter shortcut is already gated on the same condition (`hasCropSelection`
  // in useKeyboardShortcuts); the button was not, so it clicked through to
  // `applyCrop`'s early return and did nothing, silently (QC §3, 09-22).
  useEffect(() => {
    useToolStore.setState({ cropSelectionActive: cropSelection !== null });
  }, [cropSelection]);

  // Menu Copy / Export commit a shape under edit first (lib/annotationEdits.ts).
  useEffect(() => registerAnnotationCommit(commitEdit), [commitEdit]);
  // Pointerdown anywhere outside the overlay commits, except:
  //   • the overlay itself (handles/body — `[data-draw-overlay]`),
  //   • the shapes/arrows settings panel (`[data-draw-panel]`) so stroke and
  //     color tweaks can live-update the pending shape (text-tool pattern),
  //   • the canvas — onMouseDown owns that path (commit, then start the
  //     next rubber-band drag) and pan mode must not commit.
  useEffect(() => {
    if (!editState) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (target === canvasRef.current) return;
      if (target.closest("[data-draw-overlay]")) return;
      if (target.closest("[data-draw-panel]") || layoutOnly(target)) return;
      noteCommit(commitEdit());
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [editState, commitEdit, canvasRef]);

  // Switching tools commits the pending edit. This also covers the
  // Shapes ⇄ Arrows tab, which flips the effective tool passed in here.
  const prevToolRef = useRef(activeTool);
  useEffect(() => {
    if (prevToolRef.current !== activeTool) {
      prevToolRef.current = activeTool;
      noteCommit(commitEdit()); // no-op when nothing is pending
    }
  }, [activeTool, commitEdit]);

  // ONE definition of the viewport -> canvas-space transform. Both the drag
  // path (`getCoords`) and the right-click path (`shapeAtClient`) go through
  // it. This file already warns about rules that several surfaces re-derive
  // and then disagree about; a second copy of this arithmetic is exactly that.
  const clientToCanvas = useCallback(
    (clientX: number, clientY: number): Point => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      // A canvas laid out at zero size divides by zero and hands the engine a
      // NaN -- and `f64::clamp` does NOT sanitise NaN (#79), so it would land
      // in geometry rather than being rejected at the boundary.
      if (rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
      return {
        x: ((clientX - rect.left) * canvas.width) / rect.width,
        y: ((clientY - rect.top) * canvas.height) / rect.height,
      };
    },
    [canvasRef],
  );

  const getCoords = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>): Point =>
      clientToCanvas(e.clientX, e.clientY),
    [clientToCanvas],
  );

  /** Hit-test the shape under a VIEWPORT point, for the canvas context menu,
   *  where no drag is starting. Deliberately the SAME engine call the
   *  left-click path uses, so a right-click targets the shape a left-click
   *  would have selected. `shape_annotation_at`, `get_shape_annotations` and
   *  `move_shape_annotation` are all scoped to `layers[active]`, so an id this
   *  returns is always one `moveShape` can actually restack -- a shape that is
   *  visible but lives on another layer misses here, which is the honest
   *  answer (#50) rather than a menu item that would silently do nothing. */
  const shapeAtClient = useCallback(
    async (clientX: number, clientY: number): Promise<number> => {
      const p = clientToCanvas(clientX, clientY);
      return (await toolRef.current?.shape_annotation_at(p.x, p.y)) ?? -1;
    },
    [clientToCanvas, toolRef],
  );

  const onMouseDown = useCallback(
    async (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (e.button !== 0) return;
      if (!["arrow", "shapes", "crop"].includes(activeTool)) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const p = getCoords(e); // read off the event before any await
      isDrawing.current = false; // a new press ends any gesture still open
      const atPress = settingsRef.current; // what to draw, if it finishes late
      await presses.run(p, async (press) => {
        // Starting a new drag on empty canvas commits the pending edit first, so
        // the committed geometry is in the engine before a new one begins.
        //
        // AWAITED, and this one is load-bearing: the comment above states the
        // ordering as a requirement, and the hit-test two lines down reads the
        // annotation list that `commitEdit` writes to. Fire-and-forget here would
        // let the hit-test run against a list that does not yet contain the shape
        // just committed — the click would miss it and start a new drag instead
        // of re-selecting.
        if (editStateRef.current) await commitEdit();
        // Pins tab: clicking drops a callout disc, or re-selects an existing pin.
        if (activeTool === "shapes" && penModeRef.current === "pins") {
          // `await` outside the optional chain keeps the short-circuit: with no
          // tool the await yields `undefined` and `?? -1` supplies the miss.
          const hit = (await toolRef.current?.shape_annotation_at(p.x, p.y)) ?? -1;
          if (hit >= 0) {
            await selectShape(hit); // click an existing pin → move it
            return;
          }
          // #50 — a miss on the ACTIVE layer is not proof the canvas is empty.
          // Without this, clicking a pin that lives on another layer drops a
          // SECOND pin on top of it. See lib/annotationHitTest.ts.
          if (toolRef.current && (await findForeignAnnotation(toolRef.current, p.x, p.y))) {
            return;
          }
          await dropPin(p);
          return;
        }
        // Shape/arrow tools: clicking an existing live shape re-selects it for
        // editing instead of starting a brand-new rubber-band drag.
        if (activeTool === "arrow" || activeTool === "shapes") {
          const hit = (await toolRef.current?.shape_annotation_at(p.x, p.y)) ?? -1;
          if (hit >= 0) {
            await selectShape(hit);
            return;
          }
          // #50, same rule as the pins branch: a shape on another visible layer
          // is something the user can see and was aiming at. Starting a fresh
          // rubber-band drag across it is the one wrong answer.
          if (toolRef.current && (await findForeignAnnotation(toolRef.current, p.x, p.y))) {
            return;
          }
        }
        presses.settle(press);
        isDrawing.current = true;
        startPoint.current = p;
        lastPoint.current = press.last;
        clearPreviewSurface(); // a stale band from an aborted drag must not linger
        if (activeTool === "crop") setCropSelection(null);
        // Lifted while the checks ran: finish now, at the point it travelled to.
        if (press.released) finishDragRef.current(atPress);
      });
    },
    [
      activeTool,
      canvasRef,
      getCoords,
      commitEdit,
      toolRef,
      selectShape,
      dropPin,
      clearPreviewSurface,
      presses,
    ],
  );

  const onMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (presses.move(getCoords(e))) return; // a press is still waiting
      if (!isDrawing.current || !startPoint.current) return;
      const canvas = canvasRef.current;
      const ctx = previewCtx();
      if (!canvas || !ctx) return;
      const p = getCoords(e);
      lastPoint.current = p;
      const start = startPoint.current;
      // Erase last frame's band. The overlay is transparent, so this reveals
      // the engine's pixels underneath rather than needing them blitted back.
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const drawn = drawnShapeFor(activeTool, settings);
      if (activeTool === "arrow" && !drawn) {
        drawArrowPreview(
          ctx,
          start,
          p,
          settings.strokeColor,
          settings.strokeWidth,
          settings.arrowStyle,
        );
      } else if (drawn) {
        const style = panelShapeStyle(settings, SHAPE_NAME_KIND[drawn]);
        drawShapePreview(
          ctx,
          start,
          p,
          drawn,
          style.strokeColor,
          style.strokeWidth,
          settings.sloppiness ?? 0,
          settings.starPoints ?? 5,
          canonicalCornerRadii(drawn, settings.cornerRadii),
          style.fillMode === "solid" ? style.fillColor : undefined,
        );
      } else if (activeTool === "crop") {
        // If a ratio is locked, snap the drag rect via Rust; otherwise free.
        drawCropPreview(ctx, constrainDrag(start, p) ?? freeCropRect(start, p));
      }
    },
    [activeTool, canvasRef, getCoords, settings, constrainDrag, previewCtx, presses],
  );

  const finishDrag = useCallback((atPress?: ToolSettings) => {
    if (!isDrawing.current || !startPoint.current) return;
    isDrawing.current = false;
    const start = startPoint.current;
    const end = lastPoint.current ?? start;
    // One clear covers every branch — the band is gone the moment the drag
    // ends, whether it produced a crop rect, an edit overlay, or nothing.
    clearPreviewSurface();
    if (activeTool === "crop") {
      const { x, y, w, h } = constrainDrag(start, end) ?? freeCropRect(start, end);
      if (w > 5 && h > 5) {
        setCropSelection({
          x: Math.round(x),
          y: Math.round(y),
          width: Math.round(w),
          height: Math.round(h),
        });
      }
    } else if (activeTool === "arrow" || activeTool === "shapes") {
      // Edit-overlay flow: the rubber band is already gone (cleared above) and
      // the geometry goes to the SVG overlay instead of being committed. Rust
      // rasterization happens once, in commitEdit.
      // Ignore stray clicks / sub-3px drags: they'd be invisible geometry.
      if (Math.hypot(end.x - start.x, end.y - start.y) > 3) {
        const drawn = drawnShapeFor(activeTool, atPress ?? settingsRef.current);
        const next: DrawEditState = {
          kind: drawn ? "shape" : "arrow",
          start,
          end,
          // Pin the type drawn; everything else tracks the panel live.
          drawnShape: drawn ?? undefined,
        };
        editStateRef.current = next;
        setEditState(next);
      }
    }
    startPoint.current = null;
    lastPoint.current = null;
  }, [activeTool, constrainDrag, clearPreviewSurface]);

  finishDragRef.current = finishDrag;
  const onMouseUp = useCallback(() => {
    if (!presses.release()) finishDrag();
  }, [presses, finishDrag]);

  const applyCrop = useCallback(async () => {
    const [tool, sel] = [toolRef.current, cropSelection];
    if (!tool || !sel) return;
    await cropTracked(tool, sel.x, sel.y, sel.width, sel.height);
    flushToCanvas();
    // FIX (issue #3): call syncState so new dimensions + history entry
    // propagate to React. Without this, Apply Crop appears to do nothing
    // and the undo stack stays stuck at the previous count.
    syncState();
    setCropSelection(null);
  }, [toolRef, cropSelection, flushToCanvas, syncState]);

  return {
    onMouseDown,
    onMouseMove,
    onMouseUp,
    cropSelection,
    setCropSelection,
    applyCrop,
    clearCropSelection: () => setCropSelection(null),
    editState,
    settlingEdit,
    updateEditGeometry,
    commitEdit,
    cancelEdit,
    // Live shape annotations (Reselect list + selection)
    shapes,
    refreshShapes,
    selectShape,
    removeShape,
    moveShape,
    shapeAtClient,
  };
}

