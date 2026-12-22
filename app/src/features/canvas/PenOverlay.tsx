import { useCallback, useEffect, useRef, useState } from "react";
import { StrokeLeash, getStrokeLeash, NO_LEASH } from "@/lib/strokeLeash";
import { useToolStore } from "@/stores/useToolStore";
import { alphaOf } from "@/lib/colors";
import { inModal } from "@/lib/inModal";
import { layoutOnly, ownsEnter } from "@/lib/ownsKeys";
import { usePenSession } from "./penSession";
import type { Anchor, Pt } from "./penPath";
import { serialize, deserialize, runExclusive, resolveHit } from "./penPath";

// Pen-nib cursor (data-URI), mirroring CanvasArea's rotate-cursor pattern.
/** Screen-pixel radius around the first anchor that snaps a click into closing
 *  the path. The hit test and the on-canvas ring MUST read this same number —
 *  a ring that promises a close the click doesn't perform is worse than no ring
 *  at all. */
const CLOSE_RADIUS = 10;
const CLOSE_RADIUS_SQ = CLOSE_RADIUS * CLOSE_RADIUS;

const PEN_CURSOR =
  'url("data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='white' stroke='black' stroke-width='1' stroke-linejoin='round'>
      <path d='M3 21 L5.5 20.3 L17 8.8 L15.2 7 L3.7 18.5 Z'/>
      <path d='M15.5 6.7 L17.3 8.5 L19 6.8 L17.2 5 Z'/>
    </svg>`,
  ) +
  '") 3 21, crosshair';

type Drag = { kind: "create" | "out" | "in" | "anchor"; index: number } | null;
type FinishMode = "commit-close" | "commit-open" | "cancel";

interface PenOverlayProps {
  canvasEl: HTMLCanvasElement | null;
  color: string;
  strokeWidth: number;
  /** Live fill preview (Paint → Pen → Background). "none" = outline only.
   *  SVG auto-closes the fill, mirroring Rust's `fill_polygon` on commit. */
  fillMode?: "none" | "solid" | "gradient" | "pixelate";
  fillColor?: string;
  /** Commit a NEW path: flat control sequence + whether it closes. Returns the
   *  new annotation's id so the overlay can KEEP it selected — without that id
   *  a finished path went straight back to nothing selected, and the only route
   *  to its color was the Reselect list. */
  onCommit: (flatPoints: number[], close: boolean) => Promise<number | void>;
  /** Hit-test an image-space point against committed kind-7 paths. */
  onHitTest?: (
    imgX: number,
    imgY: number,
  ) => Promise<{ id: number; points: number[] } | null>;
  /** A committed path was picked for editing (hide the baked copy). */
  onEditStart?: (id: number) => void;
  /** Commit a reshape of a committed path. */
  onEditCommit?: (id: number, flatPoints: number[]) => void;
  /** Abandon an edit (un-hide, leave the original). */
  onEditCancel?: (id: number) => void;
  /** Open a committed path for editing from OUTSIDE the canvas — the Reselect
   *  list in Review. Without this, reselect had no way to reach the overlay, so
   *  a picked path was hidden (`set_editing_shape`) with nothing drawn in its
   *  place. Consumed once, then cleared via `onEditRequestHandled`. */
  editRequest?: { id: number; points: number[] } | null;
  onEditRequestHandled?: () => void;
}

/**
 * Photoshop-style Bézier pen overlay. Two modes:
 * - **Create**: click empty canvas = corner anchor, click-drag = smooth handles.
 * - **Edit**: click a committed path to re-open it; its anchors/handles load in.
 * In both modes any anchor or control handle can be grabbed and dragged. Finish
 * with Enter (close / commit) / Esc (open / cancel) / click-first-anchor / click
 * off-canvas; Backspace drops the last point.
 */
export function PenOverlay({
  canvasEl,
  color,
  strokeWidth,
  fillMode,
  fillColor,
  onCommit,
  onHitTest,
  onEditStart,
  onEditCommit,
  onEditCancel,
  editRequest,
  onEditRequestHandled,
}: PenOverlayProps) {
  const [anchors, publishAnchors] = useState<Anchor[]>([]);
  const anchorsRef = useRef<Anchor[]>([]);
  const previewFrame = useRef<number | null>(null);
  const viewportRef = useRef<DOMRect | null>(null);
  // The current draft is updated synchronously; React paints it once per frame.
  // Finish/release can therefore serialize a move not yet shown on screen.
  const setAnchors = useCallback((update: Anchor[] | ((a: Anchor[]) => Anchor[])) => {
    if (previewFrame.current !== null) cancelAnimationFrame(previewFrame.current);
    previewFrame.current = null;
    const next = typeof update === "function" ? update(anchorsRef.current) : update;
    anchorsRef.current = next;
    publishAnchors(next);
  }, []);
  useEffect(() => () => {
    if (previewFrame.current !== null) cancelAnimationFrame(previewFrame.current);
  }, []);
  // #82 Phase 4a — the pen has no dabs to lag, so "stabilize" here means the
  // DRAG: anchor moves and handle pulls, which is the twitchiness the setting
  // actually answers on a mouse. Same `paintStabilizer` field every brush
  // reads; the leash LENGTH comes from the engine so the table has one home.
  const stabilizer = useToolStore((st) => st.toolSettings.paintStabilizer);
  const leashPxRef = useRef(NO_LEASH);
  useEffect(() => {
    let cancelled = false;
    void getStrokeLeash(stabilizer)
      .then((px) => {
        if (!cancelled) leashPxRef.current = px;
      })
      .catch(() => {
        // Engine unavailable: no smoothing, which is the default anyway.
        if (!cancelled) leashPxRef.current = NO_LEASH;
      });
    return () => {
      cancelled = true;
    };
  }, [stabilizer]);
  /** Live leash for the drag in flight. Built at drag START so a mid-drag
   *  settings change cannot move the tip under the user's hand. */
  const leashRef = useRef<StrokeLeash | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [closed, setClosed] = useState(false);
  /** Pointer is inside the radius that would close the path. Drives the ring on
   *  the first anchor, so "clicking here joins the ends" is shown rather than
   *  guessed at. Stored as a boolean, not a position, so moving the mouse only
   *  re-renders on the two frames where the answer actually changes. */
  const [nearStart, setNearStart] = useState(false);
  const editingIdRef = useRef(editingId);
  editingIdRef.current = editingId;
  const closedRef = useRef(closed);
  closedRef.current = closed;
  const dragRef = useRef<Drag>(null);
  const [, setTick] = useState(0);
  /** `finish()` is async now, so it can overlap itself — see the guard in it. */
  const finishingRef = useRef(false);
  /** Monotonic click counter, bumped by EVERY canvas pointerdown. An in-flight
   *  hit test compares against it and discards its own result if a later click
   *  has landed, so a slow answer can never overwrite newer state. */
  const hitSeqRef = useRef(0);

  const mapImg = useCallback(
    (cx: number, cy: number): Pt => {
      if (!canvasEl) return { x: 0, y: 0 };
      const r = viewportRef.current ?? canvasEl.getBoundingClientRect();
      return {
        x: (cx - r.left) / (r.width / canvasEl.width),
        y: (cy - r.top) / (r.height / canvasEl.height),
      };
    },
    [canvasEl],
  );

  /** Finish the path in progress.
   *
   *  `keepSelection` is the difference between "I'm done with this path" and
   *  "I've finished drawing it and now I want to style it". Finishing used to
   *  always drop the selection, which is why changing a pen path's color meant
   *  hunting for the Reselect list: the path you had just drawn was already
   *  deselected by the time you reached for a swatch. Enter and closing the
   *  loop now keep it live; Escape and clicking away still let go, so there is
   *  still an obvious way OUT of a selection.
   *
   *  ── WHY THE RE-ENTRANCY GUARD (ADR-024 Stage 3.5, the pen redesign) ──
   *
   *  `onCommit` is awaited now, and that is the ONLY new failure mode in this
   *  file. While this function was synchronous it could not overlap itself: the
   *  anchors were cleared before any second call could read them. Async, the
   *  window between issuing the commit and clearing `anchorsRef` is open to
   *  every other caller — and there are five, two of which auto-repeat.
   *
   *  Hold `Enter` down and, unguarded, the second keydown finds `editingIdRef`
   *  still null and `anchorsRef` still full, takes the create branch a second
   *  time, and commits THE SAME ANCHORS AGAIN: two identical paths stacked
   *  exactly on top of each other, one undo step each, indistinguishable on
   *  screen until you delete one and the other is still there. Same shape for
   *  `Enter` racing a pointerdown-outside.
   *
   *  Nothing else in the repo can catch this: the migration ratchet counts
   *  engine calls (both commits ARE awaited), tsc sees a well-typed async
   *  function, and eslint has no rule for it. It is a state-machine bug and
   *  only a gesture or a mutation test finds it. */
  const finish = useCallback(
    (mode: FinishMode, keepSelection = false) =>
      runExclusive(finishingRef, async () => {
        const id = editingIdRef.current;
        const a = anchorsRef.current;
        let stayOn: number | null = null;

        if (id !== null) {
          if (mode === "cancel" || a.length < 2) onEditCancel?.(id);
          else {
            onEditCommit?.(id, serialize(a, closedRef.current));
            // The commit released the engine's editing lock, so re-take it below
            // or the baked path reappears underneath the overlay's own preview.
            if (keepSelection) stayOn = id;
          }
        } else if (mode !== "cancel" && a.length >= 2) {
          const close = mode === "commit-close";
          const newId = await onCommit(serialize(a, close), close);
          // `typeof newId === "number"` is kept exactly as it was. It is correct
          // for an awaited number, and it is also the reason a botched version of
          // this change degrades to "the path is not kept selected" instead of
          // corrupting anything — `typeof` a Promise is "object". A safety net,
          // not the fix.
          if (keepSelection && typeof newId === "number" && newId >= 0) {
            stayOn = newId;
            setClosed(close);
          }
        }

        dragRef.current = null;
        if (stayOn === null) {
          setEditingId(null);
          setClosed(false);
          setAnchors([]);
        } else {
          onEditStart?.(stayOn); // hide the baked copy; the overlay keeps drawing it
          setEditingId(stayOn);
        }
      }),
    [onCommit, onEditCommit, onEditCancel, onEditStart, setAnchors],
  );

  // Publish the path in progress for the canvas context menu (penSession.ts):
  // whether one exists, and THIS `finish`, so the menu's Finish / Close /
  // Cancel end it exactly as Enter and Escape do. Cleared on unmount, so a
  // stale `finish` is never reachable once the Pen is left.
  const anchorCount = anchors.length;
  useEffect(() => {
    usePenSession.getState().publish({ anchorCount, editing: editingId !== null });
  }, [anchorCount, editingId]);
  useEffect(() => {
    usePenSession.getState().setFinish((mode, keep) => void finish(mode, keep));
  }, [finish]);
  useEffect(() => () => usePenSession.getState().setFinish(null), []);

  // Leaving the pen unmounts this overlay, and a finished path now stays
  // selected — so the engine can be holding `editing_shape_id` at that moment,
  // hiding the baked path while the only thing drawing it disappears. The path
  // would look deleted. Commit what's in flight (or release the lock) on the
  // way out. Deliberately NOT `finish`: this runs during teardown, where the
  // setState calls in `finish` have nothing left to update. Callbacks come
  // through a ref so the effect can be a true run-once.
  //
  // ── "A REACT CLEANUP CANNOT AWAIT" IS NOT A BLOCKER HERE ──
  //
  // It reads like one, and it is why these two sites were deferred for six
  // releases. But fire-and-forget is CORRECT in this specific place, for the
  // reason it is correct anywhere: nothing here consumes the result. The
  // cleanup discards the id — only `finish()` ever wanted it — so there is no
  // value to wait for. The op itself is not at risk either: the request is
  // POSTED synchronously at call time and the port is FIFO (one port per
  // document, `MessagePort` is ordered — `lib/engine/port.ts`), so the commit
  // is queued ahead of anything the teardown does next. Identical ordering to
  // the synchronous version; only the reply is late, and nobody is listening
  // for it. The blocker was always `finish()`, which DOES consume the id.
  const exitRef = useRef({ onCommit, onEditCommit, onEditCancel });
  exitRef.current = { onCommit, onEditCommit, onEditCancel };
  useEffect(
    () => () => {
      const id = editingIdRef.current;
      const a = anchorsRef.current;
      const cb = exitRef.current;
      if (id !== null) {
        if (a.length >= 2) cb.onEditCommit?.(id, serialize(a, closedRef.current));
        else cb.onEditCancel?.(id);
      } else if (a.length >= 2) {
        void cb.onCommit(serialize(a, closedRef.current), closedRef.current);
      }
    },
    [],
  );

  // Reselect from the Review list: load the requested path's geometry into the
  // overlay so its curve AND control points come back, editable. The baked copy
  // is hidden by onEditStart, exactly as for a click-to-reselect on canvas.
  useEffect(() => {
    if (!editRequest) return;
    const { anchors: a, closed: cl } = deserialize(editRequest.points);
    if (a.length >= 2) {
      onEditStart?.(editRequest.id);
      setEditingId(editRequest.id);
      setClosed(cl);
      setAnchors(a);
    }
    onEditRequestHandled?.();
  }, [editRequest, onEditStart, onEditRequestHandled, setAnchors]);

  // Window-level drag for every drag kind (anchors + handles, create + edit).
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const raw = mapImg(e.clientX, e.clientY);
      // Leashed: a move the tip has not cleared yet updates NOTHING, so the
      // anchor simply does not twitch. `advance` returns the tip to use.
      const leash = leashRef.current;
      let ix = raw.x;
      let iy = raw.y;
      if (leash?.isOn) {
        // No explicit `begin`: the FIRST move anchors the tip at the cursor and
        // returns null, so that one event is swallowed and every move after it
        // trails properly. Anchoring at the drag's start point instead would
        // make the first pull cover the whole gap between the anchor and where
        // the pointer already was, which is a jump, not smoothing.
        const tip = leash.advance(raw.x, raw.y);
        if (!tip) return;
        ix = tip.x;
        iy = tip.y;
      }
      anchorsRef.current = ((a: Anchor[]) => {
        if (d.index >= a.length) return a;
        const next = a.slice();
        const an = { ...next[d.index] };
        if (d.kind === "create" || d.kind === "out") {
          an.out = { x: ix, y: iy };
          an.in = { x: 2 * an.x - ix, y: 2 * an.y - iy };
        } else if (d.kind === "in") {
          an.in = { x: ix, y: iy };
          an.out = { x: 2 * an.x - ix, y: 2 * an.y - iy };
        } else {
          const dx = ix - an.x;
          const dy = iy - an.y;
          an.x = ix;
          an.y = iy;
          if (an.in) an.in = { x: an.in.x + dx, y: an.in.y + dy };
          if (an.out) an.out = { x: an.out.x + dx, y: an.out.y + dy };
        }
        next[d.index] = an;
        return next;
      })(anchorsRef.current);
      if (previewFrame.current === null) {
        previewFrame.current = requestAnimationFrame(() => {
          previewFrame.current = null;
          publishAnchors(anchorsRef.current);
        });
      }
    };
    const onUp = (e: PointerEvent) => {
      // THE RAW CURSOR, never the tip. Handing `flush` the tip compares a
      // point against itself, returns nothing, and silently leaves the anchor
      // a leash-length short of where the user let go. That exact bug appeared
      // twice in the engine in one night (`effect_last`, `end_stroke`), so the
      // pen gets it checked rather than inherited.
      const d = dragRef.current;
      const leash = leashRef.current;
      if (d && leash?.isOn) {
        const raw = mapImg(e.clientX, e.clientY);
        const snap = leash.flush(raw.x, raw.y);
        if (snap) {
          setAnchors((a) => {
            if (d.index >= a.length) return a;
            const next = a.slice();
            const an = { ...next[d.index] };
            if (d.kind === "create" || d.kind === "out") {
              an.out = { x: snap.x, y: snap.y };
              an.in = { x: 2 * an.x - snap.x, y: 2 * an.y - snap.y };
            } else if (d.kind === "in") {
              an.in = { x: snap.x, y: snap.y };
              an.out = { x: 2 * an.x - snap.x, y: 2 * an.y - snap.y };
            } else {
              const dx = snap.x - an.x;
              const dy = snap.y - an.y;
              an.x = snap.x;
              an.y = snap.y;
              if (an.in) an.in = { x: an.in.x + dx, y: an.in.y + dy };
              if (an.out) an.out = { x: an.out.x + dx, y: an.out.y + dy };
            }
            next[d.index] = an;
            return next;
          });
        }
      }
      if (d) setAnchors(anchorsRef.current);
      leashRef.current = null;
      dragRef.current = null;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [mapImg, setAnchors]);

  // Keyboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // A key something above already handled is not the Pen's: Escape in a
      // dialog (the canvas menu's color picker — Radix closes it on document
      // capture and marks it handled) must close that dialog only, never
      // also commit the path underneath (review of #555). Paste placement
      // follows the same rule.
      if (e.defaultPrevented) return;
      if (e.key === "Enter") {
        if (ownsEnter(e.target)) return; // a Review control's own Enter
        // Closes the loop AND keeps it selected, so the panel's color and
        // Background controls are pointing at the path you just drew.
        e.preventDefault();
        // Fire-and-forget, and the re-entrancy guard inside `finish` is what
        // makes key REPEAT safe — holding Enter fires this many times a second.
        void finish("commit-close", true);
      } else if (e.key === "Escape") {
        // The deliberate way OUT: bake and deselect. Since Enter now holds the
        // selection, there has to be one.
        //
        // Escape used to CANCEL whenever a path was selected, which was right
        // when the only way to be selected was to deliberately re-open a
        // committed path. Now that drawing one leaves it selected, that rule
        // threw away every restyle: pick a color, press Escape, and the path
        // snapped back to the color it was drawn in — the exact frustration
        // this change is meant to remove. Escape commits; Ctrl+Z is how you
        // take back a reshape you didn't want.
        e.preventDefault();
        void finish(closedRef.current ? "commit-close" : "commit-open");
      } else if (e.key === "Backspace") {
        e.preventDefault();
        setAnchors((a) => a.slice(0, -1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finish, setAnchors]);

  // Ctrl+Z steps back ONE anchor while a path is in progress, the way every
  // other pen tool behaves. Backspace already did this; Ctrl+Z is what people
  // actually reach for, and it fell straight through to the global shortcut —
  // which undoes the ENGINE, so it deleted a whole committed path while the
  // one being drawn sat there untouched.
  //
  // In-progress anchors are not engine state. They live in this component
  // until `finish()` commits them, so there is no History step to walk back
  // and this cannot be fixed on the Rust side.
  //
  // ── WHY THIS IS A SEPARATE, CAPTURE-PHASE LISTENER ──────────────────────
  //
  // Both this and `useKeyboardShortcuts` bind keydown on `window` in the
  // bubble phase, and AppShell mounts before PenOverlay — so the global
  // handler is registered FIRST and runs FIRST. From the bubble phase there is
  // nothing this can do about that: `stopImmediatePropagation` only stops
  // handlers registered after it on the same target, and the engine undo would
  // already have happened.
  //
  // Capture runs before every bubble listener on window regardless of
  // registration order, which is the only ordering that works here. It is a
  // second listener rather than moving the handler above into capture, because
  // that one owns Enter / Escape / Backspace and preempting the rest of the
  // app for those would break things that legitimately answer them first.
  useEffect(() => {
    const onUndoKey = (e: KeyboardEvent) => {
      if (e.shiftKey || !(e.ctrlKey || e.metaKey)) return;
      // A text field keeps its own Ctrl+Z (the canvas menu's number boxes), and
      // an open dialog's keys are the dialog's.
      const t = e.target;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || inModal(t)) return;
      if (e.key !== "z" && e.key !== "Z") return;
      // Only swallow it when there is something to swallow it for. With no
      // anchors down, this must reach the global handler so Ctrl+Z still
      // undoes the last committed path.
      if (anchorsRef.current.length === 0) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setAnchors((a) => a.slice(0, -1));
    };
    window.addEventListener("keydown", onUndoKey, true);
    return () => window.removeEventListener("keydown", onUndoKey, true);
  }, [setAnchors]);

  // Click off the canvas → finish (commit when editing, finish-open when drawing).
  //
  // EXCEPT on the tool panel. This listener fires on raw coordinates, so every
  // click on the Pen panel counted as "off the canvas" and finished the path —
  // including the click on the color swatch you opened the panel to reach. The
  // path was gone by the time the picker appeared, which is what made Reselect
  // feel mandatory. Panels marked `data-pen-keep-selection` operate ON the
  // selection, so they must not end it; the workspace around the canvas still
  // does, and remains the quick way to let go.
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (!canvasEl) return;
      const target = e.target as Element | null;
      if (target?.closest?.("[data-pen-keep-selection]") || layoutOnly(target)) return;
      const r = canvasEl.getBoundingClientRect();
      const inside =
        e.clientX >= r.left &&
        e.clientX <= r.right &&
        e.clientY >= r.top &&
        e.clientY <= r.bottom;
      if (!inside)
        void finish(editingIdRef.current !== null ? "commit-close" : "commit-open");
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [canvasEl, finish]);

  // Track the canvas box through zoom/pan/resize/scroll.
  useEffect(() => {
    const f = () => setTick((t) => t + 1);
    window.addEventListener("resize", f);
    window.addEventListener("scroll", f, true);
    return () => {
      window.removeEventListener("resize", f);
      window.removeEventListener("scroll", f, true);
    };
  }, []);

  if (!canvasEl) return null;
  const rect = canvasEl.getBoundingClientRect();
  viewportRef.current = rect;
  const sx = rect.width / canvasEl.width;
  const sy = rect.height / canvasEl.height;
  const toSX = (ix: number) => rect.left + ix * sx;
  const toSY = (iy: number) => rect.top + iy * sy;

  // Proximity to the closing target. Scoped to the capture rect rather than a
  // window listener, and it only writes state when the boolean flips, so
  // sweeping across the canvas doesn't re-render on every frame.
  const onCanvasMove = (e: React.PointerEvent) => {
    if (closed || anchors.length < 2) {
      if (nearStart) setNearStart(false);
      return;
    }
    const f = anchors[0];
    const dx = toSX(f.x) - e.clientX;
    const dy = toSY(f.y) - e.clientY;
    const near = dx * dx + dy * dy < CLOSE_RADIUS_SQ;
    if (near !== nearStart) setNearStart(near);
  };

  const onCanvasDown = async (e: React.PointerEvent) => {
    // Primary button only. A right-click opens the canvas menu, which offers
    // Finish / Close / Cancel for the path in progress — it must not also drop
    // an anchor under the menu as it opens.
    if (e.button !== 0) return;
    e.preventDefault();
    // Read the pointer position BEFORE any await — after one, `e` may have been
    // reused and the coordinates are no longer the ones that were clicked.
    const { x: ix, y: iy } = mapImg(e.clientX, e.clientY);
    // Every canvas click supersedes a hit test still in flight, whichever branch
    // this click ends up taking.
    const seq = ++hitSeqRef.current;

    // Building a new path: close when clicking near the first anchor.
    if (editingId === null && anchors.length >= 2) {
      const f = anchors[0];
      const dx = toSX(f.x) - e.clientX;
      const dy = toSY(f.y) - e.clientY;
      if (dx * dx + dy * dy < CLOSE_RADIUS_SQ) {
        void finish("commit-close", true); // closing the loop keeps it selected too
        return;
      }
    }

    // Idle (nothing in progress): try to re-open a committed path under the click.
    //
    // ── WHY THIS SPECULATES INSTEAD OF AWAITING FIRST ──
    //
    // The obvious version is `const hit = await onHitTest(...)` before deciding
    // anything, and it costs the gesture that makes a pen feel like a pen:
    // click-DRAG on the first anchor to pull its handles out of it. That drag is
    // only picked up if `dragRef.current` is set in the same tick as the
    // pointerdown — the window listener starts firing `pointermove` immediately,
    // and anything set a tick later has already missed the beginning of the
    // stroke. So: act first, correct after.
    //
    // Placing the anchor early is free to undo. Anchors are local React state
    // until `finish()` commits them — no engine op, no history step — so a
    // speculative one that turns out to be wrong is dropped with a `setAnchors`
    // and costs nothing but the frame it was visible for.
    if (anchors.length === 0 && onHitTest) {
      leashRef.current = new StrokeLeash(leashPxRef.current);
      dragRef.current = { kind: "create", index: 0 };
      setAnchors([{ x: ix, y: iy, in: null, out: null }]);
      const outcome = resolveHit(await onHitTest(ix, iy), seq, hitSeqRef.current);
      // A later click landed while this was in flight — that click owns the
      // overlay's state now, so this answer is stale and must not be applied.
      if (outcome.kind === "stale") return;
      if (outcome.kind === "open") {
        // Abandon the speculative anchor and the drag it armed; `setAnchors`
        // below replaces it wholesale. (The pointermove handler is safe
        // either way — it opens with `if (d.index >= a.length) return a;`.)
        dragRef.current = null;
        onEditStart?.(outcome.id);
        setEditingId(outcome.id);
        setClosed(outcome.closed);
        setAnchors(outcome.anchors);
      }
      // Either way this click is spent: on a miss the speculative anchor IS the
      // new path's first anchor, which is what the fall-through below used to
      // add. Adding it again here would give every fresh path a doubled point.
      return;
    }

    // Create mode only: drop a new anchor (drag pulls its handles).
    if (editingId === null) {
      leashRef.current = new StrokeLeash(leashPxRef.current);
      dragRef.current = { kind: "create", index: anchors.length };
      setAnchors((arr) => [...arr, { x: ix, y: iy, in: null, out: null }]);
    }
  };

  // SVG path (screen coords), including the closing segment when closed.
  let d = "";
  if (anchors.length > 0) {
    d = `M ${toSX(anchors[0].x)} ${toSY(anchors[0].y)}`;
    for (let i = 1; i < anchors.length; i++) {
      const prev = anchors[i - 1];
      const cur = anchors[i];
      const c1 = prev.out ?? prev;
      const c2 = cur.in ?? cur;
      d += ` C ${toSX(c1.x)} ${toSY(c1.y)}, ${toSX(c2.x)} ${toSY(c2.y)}, ${toSX(cur.x)} ${toSY(cur.y)}`;
    }
    if (closed && anchors.length > 1) {
      const last = anchors[anchors.length - 1];
      const first = anchors[0];
      const c1 = last.out ?? last;
      const c2 = first.in ?? first;
      d += ` C ${toSX(c1.x)} ${toSY(c1.y)}, ${toSX(c2.x)} ${toSY(c2.y)}, ${toSX(first.x)} ${toSY(first.y)} Z`;
    }
  }

  const startDrag =
    (kind: "anchor" | "in" | "out", index: number) => (e: React.PointerEvent) => {
      // Primary button only: a right-click is the canvas menu, and on the
      // FIRST anchor it used to close the path as the menu opened. Stopped
      // here too: a handle can stick out past the canvas, and the window's
      // outside-click listener would finish the path before the menu opens.
      if (e.button !== 0) {
        e.stopPropagation();
        return;
      }
      e.stopPropagation();
      e.preventDefault();
      // Closing a path by clicking the FIRST anchor — the Photoshop gesture, and
      // the one `onCanvasDown` documents. That handler never saw the click: this
      // 8×8 handle sits ON TOP of the capture rect and stops propagation, so the
      // click started an anchor drag instead. The path then never committed, so
      // neither the stroke NOR the Background fill ever appeared — the "closed
      // path refuses to fill" bug. Close here, where the click actually lands.
      if (
        kind === "anchor" &&
        index === 0 &&
        editingIdRef.current === null &&
        anchorsRef.current.length >= 2
      ) {
        // Keep it selected, same as Enter. This is the close gesture that
        // actually fires — the twin in `onCanvasDown` is shadowed by this
        // handle — so missing the flag here meant clicking the first anchor
        // still dropped you straight back to nothing selected.
        void finish("commit-close", true);
        return;
      }
      leashRef.current = new StrokeLeash(leashPxRef.current);
      dragRef.current = { kind, index };
    };

  const sw = Math.max(1.5, strokeWidth * sx);

  return (
    <svg
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        // Below the chrome (TopBar z-30, Tools/Gallery/Status z-40) so the
        // full-canvas capture rect can't block panel clicks on tall images,
        // yet above the canvas-wrapper (z-1) so anchors/handles stay visible.
        zIndex: 29,
        overflow: "hidden",
      }}
      // On the ROOT, not the capture rect. The anchor handles sit on top of
      // that rect and take `pointerEvents: all`, so the pointer went "quiet"
      // at exactly the moment that matters — hovering the first anchor, the
      // one place the close hint has to light up. Children bubble to here
      // whatever they are, and `pointerEvents: none` on this element only
      // stops it being its own hit target; it doesn't block the bubble.
      onPointerMove={onCanvasMove}
    >
      <rect
        x={rect.left}
        y={rect.top}
        width={rect.width}
        height={rect.height}
        fill="transparent"
        style={{ pointerEvents: "all", cursor: PEN_CURSOR }}
        onPointerDown={onCanvasDown}
      />

      {d && (
        <>
          {/* Live Background fill — drawn under the stroke. SVG auto-closes the
              path, matching the committed result (Rust fill_polygon). Semi-
              transparent so the image stays visible while you place points. */}
          {fillMode && fillMode !== "none" && (
            <path d={d} fill={fillColor ?? "#000000"} fillOpacity={0.7} stroke="none" />
          )}
          {/* The contrast halo, only under an OPAQUE line: a translucent one (ADR-114) would show it through and preview darker than it commits. */}
          {alphaOf(color) === 100 && <path d={d} fill="none" stroke="rgba(0,0,0,0.55)" strokeWidth={sw + 2} strokeLinecap="round" strokeLinejoin="round" />}
          <path d={d} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}

      {/* Is the beginning joined to the end? Nothing said so before: a closed
          loop and an open path that happened to end near its start looked the
          same, and there was no hint that clicking the first anchor would join
          them. Three states, all static — an animated dash would be one more
          moving thing over the photo, and would need a reduced-motion escape:
            open, out of range  → dashed ring: "this is the closing point"
            open, in range      → solid accent ring + fill: "click joins it"
            closed              → solid ring, filled node: "the ends are joined"
          The ring's radius IS the click radius (CLOSE_RADIUS), so what it
          promises and what the hit test does cannot drift apart. */}
      {anchors.length >= 2 && (
        <circle
          cx={toSX(anchors[0].x)}
          cy={toSY(anchors[0].y)}
          r={CLOSE_RADIUS}
          fill={closed || nearStart ? "rgba(90,170,255,0.30)" : "none"}
          stroke={closed || nearStart ? "#5af" : "rgba(255,255,255,0.75)"}
          strokeWidth={closed || nearStart ? 2 : 1}
          strokeDasharray={closed || nearStart ? undefined : "3 3"}
          pointerEvents="none"
        />
      )}

      {anchors.map((a, i) => {
        const ax = toSX(a.x);
        const ay = toSY(a.y);
        return (
          <g key={i}>
            {a.in && (
              <>
                <line x1={ax} y1={ay} x2={toSX(a.in.x)} y2={toSY(a.in.y)} stroke="#5af" strokeWidth={1} />
                <circle cx={toSX(a.in.x)} cy={toSY(a.in.y)} r={4} fill="#5af" stroke="#fff" strokeWidth={1} style={{ pointerEvents: "all", cursor: "grab" }} onPointerDown={startDrag("in", i)} />
              </>
            )}
            {a.out && (
              <>
                <line x1={ax} y1={ay} x2={toSX(a.out.x)} y2={toSY(a.out.y)} stroke="#5af" strokeWidth={1} />
                <circle cx={toSX(a.out.x)} cy={toSY(a.out.y)} r={4} fill="#5af" stroke="#fff" strokeWidth={1} style={{ pointerEvents: "all", cursor: "grab" }} onPointerDown={startDrag("out", i)} />
              </>
            )}
            <rect
              x={ax - 4}
              y={ay - 4}
              width={8}
              height={8}
              // The joined start reads as the accent, matching its ring, so the
              // connection is one signal rather than two competing ones.
              fill={i === 0 ? (closed || nearStart ? "#5af" : "#fcdfc2") : "#fff"}
              stroke="#000"
              strokeWidth={1}
              style={{ pointerEvents: "all", cursor: "grab" }}
              onPointerDown={startDrag("anchor", i)}
            />
          </g>
        );
      })}
    </svg>
  );
}
