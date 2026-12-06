// Canvas2D rubber-band previews for the Shapes / Arrows tools. Moved out of
// useDrawingTools.ts unchanged: pure functions of a context and two points.
import type { ShapeName } from "@/lib/types";
import {
  closedOutline,
  hasRadius,
  shapeWobbleSeed,
  sloppyCirclePoints,
  sloppyFillOutline,
  sloppyOutlinePoints,
  sloppyPolylinePoints,
  type CornerRadii,
} from "@/lib/shapeSloppiness";
import { diagramFillOutline, diagramGeometry, diagramStrokes } from "@/lib/diagramShapes";
import { SHAPE_NAME_KIND } from "@/lib/drawEditState";
import { hexToRgba } from "@/lib/colorConvert";
import { rgbOf } from "@/lib/colors";

let scratch: HTMLCanvasElement | null = null;

/** Draw a stroke so a translucent `color` is laid down ONCE, the engine's
 *  rule (op log v18, ADR-114): `draw` paints it opaque on a scratch canvas
 *  the size of `ctx`'s, which then goes onto `ctx` at the color's alpha. A
 *  Canvas2D stroke and fill are each blended on their own, so drawn straight
 *  at 50% an arrowhead would darken where it meets the shaft and a diagram's
 *  detail where it crosses the outline; the committed pixels do neither. An
 *  opaque color (or no scratch canvas, e.g. jsdom) draws straight onto `ctx`
 *  with the color as given, exactly as before. */
function strokeOnce(
  ctx: CanvasRenderingContext2D,
  color: string,
  draw: (g: CanvasRenderingContext2D, color: string) => void,
) {
  const alpha = hexToRgba(color)?.a ?? 1;
  if (alpha >= 1 || typeof document === "undefined") return draw(ctx, color);
  scratch ??= document.createElement("canvas");
  const { width, height } = ctx.canvas;
  if (scratch.width !== width || scratch.height !== height) {
    scratch.width = width;
    scratch.height = height;
  }
  const g = scratch.getContext("2d");
  if (!g) return draw(ctx, color);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, width, height);
  g.setTransform(ctx.getTransform());
  draw(g, rgbOf(color));
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha *= alpha;
  ctx.drawImage(scratch, 0, 0);
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* JS preview functions (used during the initial rubber-band drag only).*/
/* These run on Canvas2D for real-time feedback. On mouseup the geometry */
/* becomes a DrawEditState (Figma-style overlay); the Rust commit happens */
/* in commitEdit via tool.add_shape_annotation / update_shape_annotation. */
/* ------------------------------------------------------------------ */

export function drawArrowPreview(
  ctx: CanvasRenderingContext2D,
  from: { x: number; y: number },
  to: { x: number; y: number },
  color: string,
  width: number,
  style: "single" | "double",
) {
  // The shaft and the heads are separate draws: one layer, so a translucent
  // head does not darken the shaft it overlaps (ADR-114).
  strokeOnce(ctx, color, (g, c) => arrowStrokes(g, from, to, c, width, style));
}

function arrowStrokes(
  ctx: CanvasRenderingContext2D,
  from: { x: number; y: number },
  to: { x: number; y: number },
  color: string,
  width: number,
  style: "single" | "double",
) {
  const headLength = Math.max(20, width * 3);
  const headWidth = Math.PI / 5;
  const angle = Math.atan2(to.y - from.y, to.x - from.x);

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const endX = to.x - headLength * 0.5 * Math.cos(angle);
  const endY = to.y - headLength * 0.5 * Math.sin(angle);
  const startX =
    style === "double" ? from.x + headLength * 0.5 * Math.cos(angle) : from.x;
  const startY =
    style === "double" ? from.y + headLength * 0.5 * Math.sin(angle) : from.y;

  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(endX, endY);
  ctx.stroke();

  const drawHead = (x: number, y: number, a: number) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(
      x - headLength * Math.cos(a - headWidth),
      y - headLength * Math.sin(a - headWidth),
    );
    ctx.lineTo(
      x - headLength * Math.cos(a + headWidth),
      y - headLength * Math.sin(a + headWidth),
    );
    ctx.closePath();
    ctx.fill();
  };

  drawHead(to.x, to.y, angle);
  if (style === "double") drawHead(from.x, from.y, angle + Math.PI);
}

export function drawShapePreview(
  ctx: CanvasRenderingContext2D,
  from: { x: number; y: number },
  to: { x: number; y: number },
  shape: ShapeName,
  color: string,
  width: number,
  sloppiness: number,
  starPoints: number,
  cornerRadii?: CornerRadii,
  /** A solid interior, painted under the stroke — on the clean outline, or
   *  on the hand-drawn one the stroke wobbles along when sloppy, as the
   *  engine fills it (`sloppy_fill_outline`). */
  fill?: string,
) {
  // A diagram shape (11..=40): its outline and detail strokes, firm or
  // sketchy, exactly as the engine's diagram arm strokes them.
  const diagram = diagramGeometry(SHAPE_NAME_KIND[shape] ?? -1, from, to);
  const x = Math.min(from.x, to.x);
  const y = Math.min(from.y, to.y);
  const w = Math.abs(to.x - from.x);
  const h = Math.abs(to.y - from.y);
  // rect / diamond / star / triangle — the exact vertex list Rust strokes.
  const outline = diagram ? null : closedOutline(shape, from, to, starPoints, cornerRadii);
  const rounded = hasRadius(cornerRadii);

  /** The clean outline as a path: the fill's clip, and the firm stroke. */
  const cleanPath = (g: CanvasRenderingContext2D) => {
    g.beginPath();
    if (outline) {
      g.moveTo(outline[0].x, outline[0].y);
      for (let i = 1; i < outline.length; i++) g.lineTo(outline[i].x, outline[i].y);
      g.closePath();
    } else if (shape === "circle") {
      g.arc(x + w / 2, y + h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
    } else if (shape === "oval") {
      g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else {
      g.moveTo(from.x, from.y);
      g.lineTo(to.x, to.y);
    }
  };
  if (fill && shape !== "line") {
    // Sketchy → the outline the stroke wobbles along; firm (or a circle too
    // small to wobble) → the clean one.
    const sloppyFill = diagram
      ? diagramFillOutline(diagram, from, to, sloppiness, width)
      : sloppyFillOutline(shape, from, to, sloppiness, width, starPoints, cornerRadii);
    ctx.fillStyle = fill;
    if (sloppyFill && sloppyFill.length > 2) {
      ctx.beginPath();
      ctx.moveTo(sloppyFill[0].x, sloppyFill[0].y);
      for (let i = 1; i < sloppyFill.length; i++) ctx.lineTo(sloppyFill[i].x, sloppyFill[i].y);
      ctx.closePath();
      ctx.fill("evenodd");
    } else {
      cleanPath(ctx);
      ctx.fill();
    }
  }
  if (!diagram && width <= 0) {
    // A shape with no stroke has only its fill to be seen by, and a white
    // fill dragged over a white page is not seen at all. So the band gets a
    // guide of its own: a two-tone dashed outline, dark then light, which
    // shows on any photo. It is the band's, not the shape's — the edit box
    // takes over on release and nothing of it is committed. Sized off the
    // canvas because this context is in IMAGE pixels: 1 px of a 4000 px photo
    // fitted to the window is a quarter of a screen pixel.
    const px = Math.max(1, ctx.canvas.width / 800);
    ctx.save();
    ctx.lineWidth = px;
    ctx.setLineDash([4 * px, 4 * px]);
    ctx.strokeStyle = "rgba(0,0,0,0.55)";
    cleanPath(ctx);
    ctx.stroke();
    ctx.lineDashOffset = 4 * px;
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    cleanPath(ctx);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // The stroke, laid down once at the color's alpha (ADR-114). The fill
  // above keeps its own.
  strokeOnce(ctx, color, (g, c) => {
    g.strokeStyle = c;
    g.lineWidth = width;
    g.lineCap = "round";
    g.lineJoin = "round";

    if (diagram) {
      for (const { pts, closed } of diagramStrokes(diagram, from, to, sloppiness, width)) {
        if (pts.length < 2) continue;
        g.beginPath();
        g.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
        if (closed) g.closePath();
        g.stroke();
      }
      return;
    }

    if (sloppiness > 0) {
      // Mirrors Rust: at sloppiness > 0 EVERY shape routes through the
      // sketchy path generator so the preview and the committed pixels match
      // (draw_shape, drawing.rs). Firm shapes (0) take the clean branches below.
      const seed = shapeWobbleSeed(from.x, from.y, to.x, to.y);
      const pts = outline
        ? sloppyOutlinePoints(outline, rounded, seed, sloppiness, width)
        : shape === "circle" || shape === "oval"
          ? sloppyCirclePoints(from, to, sloppiness, width, shape === "oval")
          : sloppyPolylinePoints(
              [
                { x: from.x, y: from.y },
                { x: to.x, y: to.y },
              ],
              seed,
              sloppiness,
              width,
              false,
            );
      if (pts && pts.length > 1) {
        g.beginPath();
        g.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
        g.stroke();
        return;
      }
      // No sketchy path (a circle too small to wobble) — fall through to the
      // clean branch, which is what the engine does.
    }

    cleanPath(g);
    g.stroke();
  });
}

/** The crop rubber band: everything outside `r` dimmed, `r` outlined with a
 *  dashed white line. Draws over the whole preview surface (`ctx.canvas`). */
export function drawCropPreview(
  ctx: CanvasRenderingContext2D,
  r: { x: number; y: number; w: number; h: number },
) {
  const { width, height } = ctx.canvas;
  const { x, y, w, h } = r;
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(0, 0, width, y);
  ctx.fillRect(0, y + h, width, height - (y + h));
  ctx.fillRect(0, y, x, h);
  ctx.fillRect(x + w, y, width - (x + w), h);
  ctx.strokeStyle = "white";
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.setLineDash([]);
}
