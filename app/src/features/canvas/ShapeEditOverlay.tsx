// The Shapes tool's live edit box — preview, dashed bbox, move/resize/rotate
// handles — for a shape or arrow that is drawn but not yet committed.
//
// Lifted out of CanvasArea when rotation landed; the geometry math lives in
// lib/shapeRotation.ts so it can be tested without a DOM. A handle drag runs
// through lib/liveEditGeometry, not AppShell state: only this box and its
// action bar re-render per move, and React's edit state catches up on release.
//
// All sizes for grab targets are in SCREEN px so handles stay grabbable at any
// zoom; geometry maps through the canvas rect like the crop/text overlays. The
// preview is clipped to the canvas box to match Rust's raster clipping at commit.
import React, { useCallback, useEffect, useRef } from "react";
import { pendingShapeType } from "@/hooks/useDrawingTools";
import type { DrawEditState, Point } from "@/hooks/useDrawingTools";
import { lockAxisDelta, lockPointToAxis, lockScaleFactors } from "@/lib/aspectLock";
import type { ShapeName } from "@/lib/types";
import {
  canonicalCornerRadii,
  closedOutline,
  cornerCount,
  hasRadius,
  type CornerRadii,
} from "@/lib/shapeSloppiness";
import { cornerHandles, radiusAfterDrag, type CornerHandle } from "@/lib/cornerRadiusHandles";
import { useCornerFocusStore } from "@/stores/useCornerFocusStore";
import { SHAPE_NAME_KIND, shapeCanFill } from "@/lib/drawEditState";
import { alphaOf, rgbOf } from "@/lib/colors";
import { diagramFillOutline, diagramGeometry, diagramStrokes, strokesToPath } from "@/lib/diagramShapes";
import {
  boxCenter,
  pinAfterResize,
  rotateSegment,
  rotatedResizeCursor,
  rotationAfterDrag,
  toLocalDelta,
} from "@/lib/shapeRotation";
import { tooSmallForActions } from "@/lib/shapePorts";
import {
  moveLiveGeometry,
  setLiveGeometry,
  setLiveRadii,
  peekLiveRadii,
  takeLiveGeometry,
  useLiveEditState,
  useLiveRadii,
} from "@/lib/liveEditGeometry";
import { useToolStore } from "@/stores/useToolStore";
import { ROTATE_CURSOR } from "./canvasCursor";
import { closePanelsHitBy, panelsUnder, screenCorners } from "./panelYield";
import { arrowGeometry, fillOutlinePath, sloppyFillPath, sloppyShapePath } from "./shapeOverlayPath";
import { shapeFillPreview } from "./shapeFillPreview";

/** Live stroke/shape settings — read at render so panel tweaks update the
 *  pending shape immediately (same values commitEdit reads at commit). */
export interface ShapeDrawSettings {
    strokeColor: string;
    strokeWidth: number;
    arrowStyle: "single" | "double";
    shape: ShapeName;
    /** Stroke sloppiness 0-100 (how hand-drawn the outline is), read live so
     *  a panel tweak while the overlay is open immediately rewobbles it. */
    sloppiness: number;
    fillMode: "none" | "solid" | "gradient" | "pixelate";
    fillColor: string;
    fillColor2: string;
    gradientAngle: number;
}

interface Props {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  drawEditState: DrawEditState;
  drawSettings: ShapeDrawSettings;
  /** Handle drags push new geometry (canvas coords) up through this.
   *  `rotation` rides along only from the rotate handle, `shape` only from
   *  the oval handle (it turns a circle into an oval). */
  onDrawEditChange?: (start: Point, end: Point, rotation?: number, shape?: ShapeName) => void;
}

export function ShapeEditOverlay({
  canvasRef,
  drawEditState: committedEditState,
  drawSettings,
  onDrawEditChange,
}: Props) {
  const drawEditState = useLiveEditState(committedEditState); // + the drag in flight
  // Read here rather than threaded through `drawSettings`, which AppShell
  // builds — and AppShell is being dismantled, not extended.
  const liveStarPoints = useToolStore((s) => s.toolSettings.starPoints);
  const liveCornerRadii = useToolStore((s) => s.toolSettings.cornerRadii);
  const focusedCorner = useCornerFocusStore((s) => s.corner);
  const dotRadii = useLiveRadii(); // a corner-dot drag in flight
  const actionMode = useToolStore((s) => s.shapeActionMode);

  // ── Shape/arrow edit-overlay drag ──────────────────────────────────
  // Same window-listener pattern as the crop handles. Geometry math is
  // plain JS (trivial); Rust does all pixel rendering at commit.
  const drawDragRef = useRef<{
    mode: "resize" | "move" | "endpoint" | "rotate" | "radius" | "oval";
    /** resize: nw|n|ne|e|se|s|sw|w · endpoint: start|end · move: body ·
     *  oval: "w" (the stretch handle left of a circle or oval's box) ·
     *  rotate: "shape" (turns `rotation`) or "segment" (turns a line's
     *  endpoints — see lib/shapeRotation.ts) */
    handle: string;
    startX: number;
    startY: number;
    startGeom: { sx: number; sy: number; ex: number; ey: number };
    scaleX: number;
    scaleY: number;
    /** The shape's rotation when the drag began (degrees). */
    startRotation: number;
    /** Canvas rect origin at drag start — turns a client point into canvas
     *  px for the rotate handle, which needs a position, not a delta. */
    originX: number;
    originY: number;
    /** radius: the corner dot being dragged, and the radii when it began.
     *  `shape` also tells the oval handle whether it starts from a circle. */
    corner?: CornerHandle;
    startRadii?: CornerRadii;
    shape?: ShapeName;
    spared: Set<Element>; // panels already under the shape at grab
  } | null>(null);

  const onDrawEditChangeRef = useRef(onDrawEditChange);
  useEffect(() => { onDrawEditChangeRef.current = onDrawEditChange; });

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const drag = drawDragRef.current;
      const cb = onDrawEditChangeRef.current ? moveLiveGeometry : null;
      if (!drag || !cb) return;
      // Move/resize frames: apply, then close any panel the shape ran into.
      const emit = (s: Point, end: Point, rotation?: number, shape?: ShapeName) => {
        cb(s, end, rotation, shape);
        const at = { x: e.clientX, y: e.clientY };
        closePanelsHitBy(screenCorners(s, end, drag.startRotation, drag), at, drag.spared);
      };
      let dx = (e.clientX - drag.startX) / drag.scaleX;
      let dy = (e.clientY - drag.startY) / drag.scaleY;
      const g = drag.startGeom;
      if (drag.mode === "radius" && drag.corner && drag.startRadii && drag.shape) {
        // Figma's corner dot. The pointer delta is read in the shape's own
        // frame and along the corner's bisector; Shift rounds this corner
        // only, otherwise every corner takes the dragged one's new radius.
        // Written to lib/liveEditGeometry while the dot moves, so only this
        // box re-renders; the panel's value takes it once, on release, and is
        // then the slider by other means — a new shape reads it live and a
        // reselected one takes it through `panelStylePatch`.
        const local = toLocalDelta(dx, dy, drag.startRotation);
        const r = radiusAfterDrag(drag.corner, drag.startRadii, local.dx, local.dy);
        const next = canonicalCornerRadii(
          drag.shape,
          e.shiftKey
            ? drag.startRadii.map((v, i) => (i === drag.corner!.index ? r : v))
            : [r, r, r, r],
        );
        setLiveRadii(next);
        return;
      }
      if (drag.mode === "oval") {
        // Stretch a circle into an oval (or an oval wider/narrower) about
        // its own center, along the box's horizontal axis. A circle starts
        // from the circle it SHOWS — the inscribed `min(w, h)` one, not its
        // bbox — so nothing jumps on grab. The center never moves, so the
        // rotation pivot does not either. Dragging the left handle left
        // widens it; Shift snaps back to round within a few px.
        const { dx: ldx } = toLocalDelta(dx, dy, drag.startRotation);
        const c = boxCenter({ x: g.sx, y: g.sy }, { x: g.ex, y: g.ey });
        const w0 = Math.abs(g.ex - g.sx) / 2;
        const h0 = Math.abs(g.ey - g.sy) / 2;
        const round = drag.shape === "circle";
        const ry = round ? Math.min(w0, h0) : h0;
        let rx = Math.max(1, (round ? ry : w0) - ldx);
        if (e.shiftKey && Math.abs(rx - ry) < 8 / drag.scaleX) rx = ry;
        emit({ x: c.x - rx, y: c.y - ry }, { x: c.x + rx, y: c.y + ry }, undefined, "oval");
        return;
      }
      if (drag.mode === "rotate") {
        // Angle about the box center, in CANVAS px so a zoomed view turns
        // at the same rate as an unzoomed one.
        const c = boxCenter({ x: g.sx, y: g.sy }, { x: g.ex, y: g.ey });
        const toCanvas = (cx: number, cy: number) => ({
          x: (cx - drag.originX) / drag.scaleX,
          y: (cy - drag.originY) / drag.scaleY,
        });
        const grab = toCanvas(drag.startX, drag.startY);
        const now = toCanvas(e.clientX, e.clientY);
        if (drag.handle === "segment") {
          const turned = rotateSegment(
            { x: g.sx, y: g.sy },
            { x: g.ex, y: g.ey },
            rotationAfterDrag(c, grab, now, 0, e.shiftKey),
          );
          cb(turned.start, turned.end);
        } else {
          cb(
            { x: g.sx, y: g.sy },
            { x: g.ex, y: g.ey },
            rotationAfterDrag(c, grab, now, drag.startRotation, e.shiftKey),
          );
        }
        return;
      }
      if (drag.mode === "move") {
        // Translate the whole geometry. Shift constrains the drag to
        // whichever axis (horizontal/vertical) is moving more.
        const { dx: mdx, dy: mdy } = e.shiftKey
          ? lockAxisDelta(dx, dy)
          : { dx, dy };
        emit({ x: g.sx + mdx, y: g.sy + mdy }, { x: g.ex + mdx, y: g.ey + mdy });
        return;
      }
      if (drag.mode === "endpoint") {
        // Re-angle a line/arrow by dragging one endpoint freely. Shift
        // snaps the resulting angle (relative to the fixed endpoint) to
        // the nearest 90° — lets an arrow go cleanly left/right/up/down.
        if (drag.handle === "start") {
          const free = { x: g.sx + dx, y: g.sy + dy };
          const p = e.shiftKey
            ? lockPointToAxis(g.ex, g.ey, free.x, free.y)
            : free;
          emit(p, { x: g.ex, y: g.ey });
        } else {
          const free = { x: g.ex + dx, y: g.ey + dy };
          const p = e.shiftKey
            ? lockPointToAxis(g.sx, g.sy, free.x, free.y)
            : free;
          emit({ x: g.sx, y: g.sy }, p);
        }
        return;
      }
      // Resize: scale both endpoints about the bbox side(s) opposite the
      // dragged handle. Corner handles scale both axes, edge handles one.
      // Degenerate axes (perfectly horizontal/vertical segments) keep
      // scale 1 — the endpoint circles re-angle those instead.
      //
      // A TURNED box resizes in its own frame: the pointer delta is read
      // along the box's axes, and the result is shifted back so the edge
      // opposite the handle stays put on screen (`pinAfterResize`).
      if (drag.startRotation) {
        ({ dx, dy } = toLocalDelta(dx, dy, drag.startRotation));
      }
      const x0 = Math.min(g.sx, g.ex);
      const y0 = Math.min(g.sy, g.ey);
      const x1 = Math.max(g.sx, g.ex);
      const y1 = Math.max(g.sy, g.ey);
      const MIN = 2; // canvas px — don't let the bbox collapse or flip
      const h = drag.handle;
      let kx = 1;
      let ax = x0;
      if (h.includes("w")) {
        ax = x1;
        if (x1 - x0 > 0.5) kx = Math.max(MIN, x1 - (x0 + dx)) / (x1 - x0);
      } else if (h.includes("e")) {
        ax = x0;
        if (x1 - x0 > 0.5) kx = Math.max(MIN, x1 + dx - x0) / (x1 - x0);
      }
      let ky = 1;
      let ay = y0;
      if (h.includes("n")) {
        ay = y1;
        if (y1 - y0 > 0.5) ky = Math.max(MIN, y1 - (y0 + dy)) / (y1 - y0);
      } else if (h.includes("s")) {
        ay = y0;
        if (y1 - y0 > 0.5) ky = Math.max(MIN, y1 + dy - y0) / (y1 - y0);
      }
      // Shift-lock only makes sense on corner handles — edge handles leave
      // one of kx/ky at exactly 1 by construction above, and forcing it
      // toward the other would pull a single-axis drag off its own axis.
      if (e.shiftKey && h.length === 2) {
        ({ kx, ky } = lockScaleFactors(kx, ky));
      }
      const pinned = pinAfterResize(
        { x: g.sx, y: g.sy },
        { x: g.ex, y: g.ey },
        { x: ax + (g.sx - ax) * kx, y: ay + (g.sy - ay) * ky },
        { x: ax + (g.ex - ax) * kx, y: ay + (g.ey - ay) * ky },
        drag.startRotation,
      );
      emit(pinned.start, pinned.end);
    };
    const onUp = () => { // React catches up once, in the commit that empties the store
      const r = drawDragRef.current?.mode === "radius" ? peekLiveRadii() : null; // kept until the patch lands
      if (r) useToolStore.getState().setToolSettings((p) => ({ ...p, cornerRadii: r }));
      const g = drawDragRef.current && takeLiveGeometry();
      drawDragRef.current = null;
      if (g) onDrawEditChangeRef.current?.(g.start, g.end, g.rotation, g.shape);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (drawDragRef.current) {
        setLiveGeometry(null);
        setLiveRadii(null);
      }
    };
  }, []);

  const handleDrawPointerDown = useCallback(
    (
      e: React.PointerEvent<SVGElement>,
      mode: "resize" | "move" | "endpoint" | "rotate" | "radius" | "oval",
      handle: string,
      corner?: { handle?: CornerHandle; radii?: CornerRadii; shape: ShapeName },
    ) => {
      if (!drawEditState || !canvasRef.current) return;
      e.preventDefault();
      e.stopPropagation();
      const canvas = canvasRef.current;
      const rect = canvas.getBoundingClientRect();
      const frame = {
        scaleX: rect.width / canvas.width,
        scaleY: rect.height / canvas.height,
        originX: rect.left,
        originY: rect.top,
      };
      const startRotation = drawEditState.rotation ?? 0;
      drawDragRef.current = {
        mode,
        handle,
        startX: e.clientX,
        startY: e.clientY,
        startGeom: {
          sx: drawEditState.start.x,
          sy: drawEditState.start.y,
          ex: drawEditState.end.x,
          ey: drawEditState.end.y,
        },
        ...frame,
        startRotation,
        corner: corner?.handle,
        startRadii: corner?.radii,
        shape: corner?.shape,
        spared: panelsUnder(
          screenCorners(drawEditState.start, drawEditState.end, startRotation, frame),
        ),
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [drawEditState, canvasRef],
  );

  if (!canvasRef.current) return null;
  const canvas = canvasRef.current!;
  const r = canvas.getBoundingClientRect();
  const sx = r.width / canvas.width;
  const sy = r.height / canvas.height;
  const toSX = (x: number) => r.left + x * sx;
  const toSY = (y: number) => r.top + y * sy;

  const { start, end, kind } = drawEditState;
  // When re-editing an existing shape, render with its own captured
  // style rather than the live toolbar settings (a new shape has no
  // `style` and reads the toolbar).
  const eff = drawEditState.style ?? drawSettings;
  // Type comes from the shape itself, never from the live panel — same
  // rule the commit uses, so preview and pixels cannot disagree. See
  // `pendingShapeType`; reading `drawSettings.shape` here is what let a
  // Square click retype the circle already on the canvas.
  const shape =
    kind === "arrow"
      ? "line"
      : pendingShapeType(drawEditState, drawSettings.shape);
  const isSegment = kind === "arrow" || shape === "line";
  // Star point count: the reselected star's own, else the live panel.
  const starPoints = drawEditState.style?.starPoints ?? liveStarPoints;
  // Rotation. A line's lives in its endpoints (rotation stays 0), so
  // only the box shapes get a turned group. Pins (kind 5) and the
  // legacy hand circle (3) re-edit as circles but the engine does not
  // turn them, so they get no hook.
  const kindByte = drawEditState.style?.kindByte;
  // Corner radii: the reselected shape's own, else the live panel — the
  // starPoints rule. Canonical for this shape, as the engine will store it.
  const radii = canonicalCornerRadii(
    kindByte === 5 ? "circle" : shape,
    dotRadii ?? drawEditState.style?.cornerRadii ?? liveCornerRadii,
  );
  const rounded = hasRadius(radii);
  const rotatable = kind !== "arrow" && kindByte !== 5 && kindByte !== 3;
  const deg = isSegment ? 0 : (drawEditState.rotation ?? 0);

  // Bounding box (canvas coords → viewport coords)
  const bx0 = Math.min(start.x, end.x);
  const by0 = Math.min(start.y, end.y);
  const bx1 = Math.max(start.x, end.x);
  const by1 = Math.max(start.y, end.y);
  const vx = toSX(bx0);
  const vy = toSY(by0);
  const vw = (bx1 - bx0) * sx;
  const vh = (by1 - by0) * sy;
  // Everything but the clip turns about the box center — the same
  // pivot the engine uses, so the preview and the commit agree.
  const turn = deg ? `rotate(${deg} ${vx + vw / 2} ${vy + vh / 2})` : undefined;
  // While the action bar's Duplicate/Connect ring is open, its N and S ports
  // sit where the move stem and the rotate hook are. The ring wins: the body
  // still drags to move, and closing the ring brings both back. Same
  // condition ShapeActionsOverlay draws the ring under.
  const ringOpen =
    actionMode !== "none" &&
    !isSegment &&
    kindByte !== 5 &&
    kindByte !== 3 &&
    !tooSmallForActions(vw, vh);

  const HS = 9;   // resize-square size — screen px, zoom-independent
  const EP_R = 6; // endpoint-circle radius — screen px
  const RADIUS_DOT_R = 4; // corner-radius dot — screen px, smaller than a resize square
  const strokeW = Math.max(1, eff.strokeWidth * sx);
  // Width 0 is "no stroke" (a fill-first shape's default), not a hairline.
  const color = eff.strokeWidth > 0 ? eff.strokeColor : "none";
  // Sketchy outline? Read live so a panel tweak while the overlay is
  // open immediately rewobbles the preview. Mirrors the engine rule:
  // 0 → clean strokes, > 0 → the wobbly path generator.
  const sloppyAmt = eff.sloppiness ?? 0;
  const sloppy = sloppyAmt > 0;

  // Live interior-fill preview. `eff` is the shape's captured style on
  // reselect, or the live panel for a new shape — both carry fill, so a
  // reselected shape previews its fill too. Every shape that encloses an area
  // gets one (`shapeCanFill`); the line is the one that does not.
  const fillCfg = eff;
  const { fill: fillAttr, defs: gradientDef } = shapeFillPreview(fillCfg, shapeCanFill(shape));
  // A sketchy shape's fill follows the hand-drawn outline its stroke wobbles
  // along — the engine's clip (`sloppy_fill_outline`). "" = the clean fill.
  // even-odd, the rule the engine's point-in-polygon test fills by.
  const sloppyFillD = sloppy && shape !== "line" && kind !== "arrow"
    ? sloppyFillPath(start, end, shape, sloppyAmt, eff.strokeWidth, toSX, toSY, starPoints, radii)
    : "";
  const sloppyFillLayer = (d: string) => <path d={d} fill={fillAttr} fillRule="evenodd" />;

  // Move handle (line + dot above the box) — same geometry as the
  // text overlay's "balloon string".
  const STEM_GAP = 4;
  const STEM_LEN = 18;
  // Oval handle (stem + small oval grip LEFT of the box), screen px.
  const OVAL_STEM = 12;
  const OVAL_RX = 7;
  const OVAL_RY = 4.5;
  const DOT_OFFSET = 4;
  const DOT_R = 5;

  const handles = [
    { id: "nw", hx: vx,          hy: vy,          cursor: "nw-resize" },
    { id: "n",  hx: vx + vw / 2, hy: vy,          cursor: "n-resize"  },
    { id: "ne", hx: vx + vw,     hy: vy,          cursor: "ne-resize" },
    { id: "e",  hx: vx + vw,     hy: vy + vh / 2, cursor: "e-resize"  },
    { id: "se", hx: vx + vw,     hy: vy + vh,     cursor: "se-resize" },
    { id: "s",  hx: vx + vw / 2, hy: vy + vh,     cursor: "s-resize"  },
    { id: "sw", hx: vx,          hy: vy + vh,     cursor: "sw-resize" },
    { id: "w",  hx: vx,          hy: vy + vh / 2, cursor: "w-resize"  },
  ];

  // Geometry preview + invisible body hit-area (drag body = move).
  const bodyProps = {
    style: { cursor: "move", pointerEvents: "all" } as React.CSSProperties,
    onPointerDown: (e: React.PointerEvent<SVGElement>) =>
      handleDrawPointerDown(e, "move", "body"),
  };
  let preview: React.ReactNode;
  let bodyHit: React.ReactNode;
  // A diagram shape (11..=40), flattened once; null for every other shape.
  const diagram = kind === "arrow" ? null : diagramGeometry(SHAPE_NAME_KIND[shape] ?? -1, start, end);

  if (kind === "arrow") {
    const g = arrowGeometry(
      start,
      end,
      eff.strokeWidth,
      eff.arrowStyle === "double",
    );
    preview = ( // ONE layer at the color's alpha, as the engine composites a stroke (ADR-114)
      <g opacity={alphaOf(color) / 100}>
        <line
          x1={toSX(g.shaftStart.x)} y1={toSY(g.shaftStart.y)}
          x2={toSX(g.shaftEnd.x)}   y2={toSY(g.shaftEnd.y)}
          stroke={rgbOf(color)} strokeWidth={strokeW} strokeLinecap="round"
        />
        {g.heads.map((head, i) => (
          <polygon
            key={i}
            points={head.map((p) => `${toSX(p.x)},${toSY(p.y)}`).join(" ")}
            fill={rgbOf(color)}
          />
        ))}
      </g>
    );
    bodyHit = (
      <line
        x1={toSX(start.x)} y1={toSY(start.y)}
        x2={toSX(end.x)}   y2={toSY(end.y)}
        stroke="transparent" strokeWidth={Math.max(strokeW, 14)}
        {...bodyProps}
      />
    );
  } else if (shape === "line") {
    const strokeLayer = sloppy ? (
      <path
        d={sloppyShapePath(start, end, "line", sloppyAmt, eff.strokeWidth, toSX, toSY)}
        fill="none" stroke={color} strokeWidth={strokeW}
        strokeLinecap="round"
      />
    ) : (
      <line
        x1={toSX(start.x)} y1={toSY(start.y)}
        x2={toSX(end.x)}   y2={toSY(end.y)}
        stroke={color} strokeWidth={strokeW} strokeLinecap="round"
      />
    );
    preview = strokeLayer;
    bodyHit = (
      <line
        x1={toSX(start.x)} y1={toSY(start.y)}
        x2={toSX(end.x)}   y2={toSY(end.y)}
        stroke="transparent" strokeWidth={Math.max(strokeW, 14)}
        {...bodyProps}
      />
    );
  } else if (shape === "circle") {
    // Rust parity: radius = half the SHORTER bbox dimension.
    const cr = (Math.min(bx1 - bx0, by1 - by0) / 2) * sx;
    const ccx = vx + vw / 2;
    const ccy = vy + vh / 2;
    // The fill is that same circle, or — sketchy — the wobbly ring the
    // stroke draws, closed across the gap where the pen's ends miss.
    const fillLayer = sloppyFillD ? sloppyFillLayer(sloppyFillD) : (
      <circle cx={ccx} cy={ccy} r={cr} fill={fillAttr} />
    );
    // An empty sketchy path means the circle is too small to wobble;
    // fall back to the clean arc, which is what the engine does.
    const sloppyD = sloppy
      ? sloppyShapePath(start, end, "circle", sloppyAmt, eff.strokeWidth, toSX, toSY)
      : "";
    const strokeLayer = sloppyD ? (
      <path
        d={sloppyD}
        fill="none" stroke={color} strokeWidth={strokeW}
        strokeLinecap="round" strokeLinejoin="round"
      />
    ) : (
      <circle cx={ccx} cy={ccy} r={cr} fill="none" stroke={color} strokeWidth={strokeW} />
    );
    preview = (
      <>
        {gradientDef}
        {fillLayer}
        {strokeLayer}
      </>
    );
    bodyHit = (
      <circle cx={ccx} cy={ccy} r={Math.max(cr, 8)} fill="transparent" {...bodyProps} />
    );
  } else if (shape === "oval") {
    // The circle stretched to its whole bbox (kind 41) — one radius per axis.
    const ccx = vx + vw / 2;
    const ccy = vy + vh / 2;
    const fillLayer = sloppyFillD
      ? sloppyFillLayer(sloppyFillD)
      : <ellipse cx={ccx} cy={ccy} rx={vw / 2} ry={vh / 2} fill={fillAttr} />;
    const sloppyD = sloppy
      ? sloppyShapePath(start, end, "oval", sloppyAmt, eff.strokeWidth, toSX, toSY)
      : "";
    const strokeLayer = sloppyD ? (
      <path
        d={sloppyD}
        fill="none" stroke={color} strokeWidth={strokeW}
        strokeLinecap="round" strokeLinejoin="round"
      />
    ) : (
      <ellipse
        cx={ccx} cy={ccy} rx={vw / 2} ry={vh / 2}
        fill="none" stroke={color} strokeWidth={strokeW}
      />
    );
    preview = (
      <>
        {gradientDef}
        {fillLayer}
        {strokeLayer}
      </>
    );
    bodyHit = (
      <ellipse
        cx={ccx} cy={ccy} rx={Math.max(vw / 2, 8)} ry={Math.max(vh / 2, 8)}
        fill="transparent" {...bodyProps}
      />
    );
  } else if (diagram) {
    // A diagram shape: the fill on the outline `fill_shape` clips to (the
    // clean one, or the hand-drawn one when sketchy), then the outline and
    // its detail strokes — firm or sketchy, the points the engine strokes.
    const g = diagram;
    const toS = (p: Point) => ({ x: toSX(p.x), y: toSY(p.y) });
    preview = (
      <>
        {gradientDef}
        {sloppy ? (
          sloppyFillLayer(
            fillOutlinePath(diagramFillOutline(g, start, end, sloppyAmt, eff.strokeWidth), toSX, toSY),
          )
        ) : (
          <polygon
            points={g.outline.map((p) => `${toSX(p.x)},${toSY(p.y)}`).join(" ")}
            fill={fillAttr}
          />
        )}
        <path
          d={strokesToPath(diagramStrokes(g, start, end, sloppyAmt, eff.strokeWidth), toS)}
          fill="none" stroke={color} strokeWidth={strokeW}
          strokeLinecap="round" strokeLinejoin="round"
        />
      </>
    );
    bodyHit = (
      <rect x={vx} y={vy} width={vw} height={vh} fill="transparent" {...bodyProps} />
    );
  } else if (shape === "diamond" || shape === "star" || shape === "triangle") {
    // Firm → clean polygon over the exact vertex list Rust rasterises;
    // sketchy → the same vertices pushed through the wobble path generator.
    const verts = closedOutline(shape, start, end, starPoints, radii) ?? [];
    const pts = verts.map((p) => `${toSX(p.x)},${toSY(p.y)}`).join(" ");
    // The fill is the polygon on the SAME vertices — or, sketchy, the
    // hand-drawn outline the stroke wobbles along, which is what
    // `fill_shape` clips to on the Rust side.
    const fillLayer = sloppyFillD ? sloppyFillLayer(sloppyFillD) : (
      <polygon points={pts} fill={fillAttr} />
    );
    const strokeLayer = sloppy ? (
      <path
        d={sloppyShapePath(start, end, shape, sloppyAmt, eff.strokeWidth, toSX, toSY, starPoints, radii)}
        fill="none" stroke={color} strokeWidth={strokeW}
        strokeLinecap="round" strokeLinejoin="round"
      />
    ) : (
      <polygon
        points={pts}
        fill="none" stroke={color} strokeWidth={strokeW} strokeLinejoin="round"
      />
    );
    preview = (
      <>
        {gradientDef}
        {fillLayer}
        {strokeLayer}
      </>
    );
    bodyHit = (
      <rect x={vx} y={vy} width={vw} height={vh} fill="transparent" {...bodyProps} />
    );
  } else {
    // rect — a rounded one is a polygon over the engine's own arc points.
    const roundPts = rounded
      ? (closedOutline("rect", start, end, undefined, radii) ?? [])
          .map((p) => `${toSX(p.x)},${toSY(p.y)}`)
          .join(" ")
      : "";
    const fillLayer = sloppyFillD ? sloppyFillLayer(sloppyFillD) : rounded ? (
      <polygon points={roundPts} fill={fillAttr} />
    ) : (
      <rect x={vx} y={vy} width={vw} height={vh} fill={fillAttr} />
    );
    const strokeLayer = rounded && !sloppy ? (
      <polygon
        points={roundPts}
        fill="none" stroke={color} strokeWidth={strokeW} strokeLinejoin="round"
      />
    ) : sloppy ? (
      <path
        d={sloppyShapePath(start, end, "rect", sloppyAmt, eff.strokeWidth, toSX, toSY, undefined, radii)}
        fill="none" stroke={color} strokeWidth={strokeW}
        strokeLinecap="round" strokeLinejoin="round"
      />
    ) : (
      <rect
        x={vx} y={vy} width={vw} height={vh}
        fill="none" stroke={color} strokeWidth={strokeW} strokeLinejoin="round"
      />
    );
    preview = (
      <>
        {gradientDef}
        {fillLayer}
        {strokeLayer}
      </>
    );
    bodyHit = (
      <rect x={vx} y={vy} width={vw} height={vh} fill="transparent" {...bodyProps} />
    );
  }

  // A circle's ink does not turn unless a gradient shows it — the
  // engine draws an upright circle for every other fill (a circle is
  // the same at any angle), so the preview must too or a sketchy
  // circle's wobble would jump on commit.
  const inkTurn =
    shape === "circle" && fillCfg?.fillMode !== "gradient" ? undefined : turn;

  // Rotate hook: arc + stem + dot BELOW the box — the move handle's
  // mirror image, and the same glyph the text box uses.
  const HOOK_GAP = 4;
  const HOOK_ARC_R = 6;
  const HOOK_STEM = 16;

  return (
    <svg
      data-draw-overlay
      data-settling={drawEditState.settling || undefined}
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        // UNDER the Tools / Gallery / Review panels, like the paste box (it
        // was 45, over Tools). Drag the shape into one and it closes.
        zIndex: "var(--z-topbar)",
        overflow: "hidden",
      }}
    >
      <defs>
        <clipPath id="draw-edit-clip">
          <rect x={r.left} y={r.top} width={r.width} height={r.height} />
        </clipPath>
      </defs>
      {/* Live preview, clipped to the canvas box. The clip sits OUTSIDE
          the turn: a clipPath is read in the user space of whatever
          references it, so inside the rotation it would turn too. */}
      <g clipPath="url(#draw-edit-clip)">
        <g transform={inkTurn}>{preview}</g>
      </g>

      <g transform={turn}>
        {/* Dashed bounding box */}
        <rect
          x={vx} y={vy} width={vw} height={vh}
          fill="none"
          stroke="rgba(255,255,255,0.85)"
          strokeWidth={1.5}
          strokeDasharray="5 4"
        />

        {/* Body hit-area — drag anywhere on the shape to move it */}
        {bodyHit}

        {/* Move handle: vertical line + dot above the box (same markup
            as the text overlay's move handle) */}
        {!ringOpen && (() => {
          const cx = vx + vw / 2;
          const stemTop = vy - STEM_GAP;
          const stemBot = stemTop - STEM_LEN;
          const dotCy = stemBot - DOT_OFFSET;
          const filter = "drop-shadow(0 1px 2px rgba(0,0,0,0.35))";
          return (
            <g
              style={{ cursor: "move", pointerEvents: "all", filter }}
              onPointerDown={(e) => handleDrawPointerDown(e, "move", "body")}
            >
              {/* Invisible fat hit target for easier grabbing */}
              <rect
                x={cx - 8}
                y={dotCy - DOT_R - 2}
                width={16}
                height={vy - (dotCy - DOT_R - 2)}
                fill="transparent"
              />
              <line x1={cx} y1={stemTop} x2={cx} y2={stemBot} stroke="white" strokeWidth={2} />
              <circle cx={cx} cy={dotCy} r={DOT_R} fill="white" stroke="rgba(0,0,0,0.5)" strokeWidth={1} />
            </g>
          );
        })()}

        {/* Rotate hook — every rotatable shape. Drag to turn about the
            box center; Shift snaps to 15°. A line turns its endpoints. */}
        {rotatable && !ringOpen && (() => {
          const cx = vx + vw / 2;
          const bottom = vy + vh;
          const arcTop = bottom + HOOK_GAP;
          const stemTop = arcTop + HOOK_ARC_R;
          const stemBot = stemTop + HOOK_STEM - HOOK_ARC_R;
          const dotCy = stemBot + DOT_OFFSET;
          const filter = "drop-shadow(0 1px 2px rgba(0,0,0,0.35))";
          const arcD = `M ${cx - HOOK_ARC_R} ${arcTop} A ${HOOK_ARC_R} ${HOOK_ARC_R} 0 1 0 ${cx + HOOK_ARC_R} ${arcTop}`;
          return (
            <g
              data-shape-rotate-handle
              style={{ cursor: ROTATE_CURSOR, pointerEvents: "all", filter }}
              onPointerDown={(e) =>
                handleDrawPointerDown(e, "rotate", isSegment ? "segment" : "shape")
              }
            >
              {/* Invisible fat hit target */}
              <rect
                x={cx - 10}
                y={bottom}
                width={20}
                height={dotCy + DOT_R + 2 - bottom}
                fill="transparent"
              />
              <path d={arcD} fill="none" stroke="white" strokeWidth={2} />
              <line x1={cx} y1={stemTop} x2={cx} y2={stemBot} stroke="white" strokeWidth={2} />
              <circle cx={cx} cy={dotCy} r={DOT_R} fill="white" stroke="rgba(0,0,0,0.5)" strokeWidth={1} />
            </g>
          );
        })()}

        {/* Oval handle — a circle or an oval only (not a pin): a stem out
            of the box's left edge ending in a small oval. Drag it to
            stretch the circle into an oval about its center. */}
        {(shape === "circle" || shape === "oval") && kindByte !== 5 && (() => {
          const cy = vy + vh / 2;
          const stemRight = vx - STEM_GAP - HS / 2;
          const stemLeft = stemRight - OVAL_STEM;
          const gripCx = stemLeft - OVAL_RX;
          const filter = "drop-shadow(0 1px 2px rgba(0,0,0,0.35))";
          return (
            <g
              data-shape-oval-handle
              style={{
                cursor: deg ? rotatedResizeCursor("w", deg) : "ew-resize",
                pointerEvents: "all",
                filter,
              }}
              onPointerDown={(e) => handleDrawPointerDown(e, "oval", "w", { shape })}
            >
              {/* Invisible fat hit target */}
              <rect
                x={gripCx - OVAL_RX - 2}
                y={cy - 8}
                width={stemRight - (gripCx - OVAL_RX - 2)}
                height={16}
                fill="transparent"
              />
              <line x1={stemLeft} y1={cy} x2={stemRight} y2={cy} stroke="white" strokeWidth={2} />
              <ellipse
                cx={gripCx} cy={cy} rx={OVAL_RX} ry={OVAL_RY}
                fill="white" stroke="rgba(0,0,0,0.5)" strokeWidth={1}
              />
              <title>Oval — drag to stretch the circle into an oval (Shift snaps back to round)</title>
            </g>
          );
        })()}

        {/* Resize squares — corners scale both axes, edges one axis.
            The cursor turns with the box so it points across the edge. */}
        {handles.map((h) => (
          <rect
            key={h.id}
            x={h.hx - HS / 2} y={h.hy - HS / 2}
            width={HS} height={HS}
            fill="white"
            stroke="rgba(0,0,0,0.4)"
            strokeWidth={1}
            rx={1}
            style={{ cursor: deg ? rotatedResizeCursor(h.id, deg) : h.cursor, pointerEvents: "all" }}
            onPointerDown={(e) => handleDrawPointerDown(e, "resize", h.id)}
          />
        ))}

        {/* Corner-radius dots (Figma's): one inside each corner of a rect,
            diamond or triangle, one at a star's top tip. Drag toward the
            middle to round every corner; Shift-drag rounds this one only. */}
        {cornerCount(shape) > 0 && kindByte !== 5 &&
          cornerHandles(shape, start, end, starPoints, radii, sx, sy).map((c) => (
            <circle
              key={`radius-${c.index}`}
              data-shape-radius-handle={c.index}
              cx={toSX(c.dot.x)} cy={toSY(c.dot.y)}
              // The corner the Corner Radius row is editing alone (Alt →
              // a corner tile) is lit, so you can see which one moves.
              r={focusedCorner === c.index ? RADIUS_DOT_R + 1.5 : RADIUS_DOT_R}
              fill={focusedCorner === c.index ? "var(--color-theme-primary)" : "white"}
              stroke="rgba(0,0,0,0.5)"
              strokeWidth={1}
              data-focused={focusedCorner === c.index ? "" : undefined}
              style={{ cursor: "default", pointerEvents: "all" }}
              onPointerDown={(e) =>
                handleDrawPointerDown(e, "radius", String(c.index), {
                  handle: c,
                  radii,
                  shape,
                })
              }
            >
              <title>
                {cornerCount(shape) > 1
                  ? "Corner radius — drag to round every corner, Shift-drag to round only this one"
                  : "Corner radius — drag to round the corners"}
              </title>
            </circle>
          ))}
      </g>

      {/* Endpoint circles — line/arrow only: drag to re-angle the
          segment. Never inside the turn: a segment's angle IS its
          endpoints, so it has no rotation to be drawn inside. */}
      {isSegment && (
        <>
          <circle
            cx={toSX(start.x)} cy={toSY(start.y)} r={EP_R}
            fill="white" stroke="rgba(0,0,0,0.5)" strokeWidth={1.5}
            style={{ cursor: "crosshair", pointerEvents: "all" }}
            onPointerDown={(e) => handleDrawPointerDown(e, "endpoint", "start")}
          />
          <circle
            cx={toSX(end.x)} cy={toSY(end.y)} r={EP_R}
            fill="white" stroke="rgba(0,0,0,0.5)" strokeWidth={1.5}
            style={{ cursor: "crosshair", pointerEvents: "all" }}
            onPointerDown={(e) => handleDrawPointerDown(e, "endpoint", "end")}
          />
        </>
      )}
    </svg>
  );
}
