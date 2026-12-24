// Runs a canvas edit asked for in words (lib/canvasCommands.ts): draws and
// writes, then moves, recolors, resizes, copies or deletes what is there.
//
// THE SAME ENGINE CALLS A POINTER ENDS IN, each one undo step:
// `add_shape_annotation` with the Shapes panel's style (as `commitEdit`),
// `add_text_annotation`, and the multi-select's group calls for the rest. So a
// circle drawn by voice is an ordinary live shape: click it to edit it.
//
// WHAT "IT" IS. The multi-select's `picked`, else the Align target
// (`selectedObject`: the last shape or text drawn, clicked or listed). Whatever
// a command makes or changes becomes the pick, so the next "it" is that thing
// and the canvas shows which. A named thing ("the circle") that is not picked
// must be the only one on the layer: two circles is a question, never a guess.
//
// Mounted by AnnotationSelectionLayer, not AppShell; published to voice through
// the palette's action bridge (`setCanvasCommands`).
import { useCallback, useEffect, useRef } from "react";
import type { ImageHorseTool } from "stamp_tool";
import { setCanvasCommands } from "@/features/commandPalette/paletteActions";
import { isPhotoSwitching } from "@/hooks/usePhotoSwitching";
import { commitAnnotationEdits } from "@/lib/annotationEdits";
import { expand, NONE, pickedBounds, pickedCount, type Picked } from "@/lib/annotationSelection";
import {
  cellCenter,
  directionDelta,
  drawBox,
  keepInside,
  type CanvasCommand,
  type CanvasCommandOutcome,
  type CanvasTarget,
  type DrawName,
  type Rect,
} from "@/lib/canvasCommands";
import type { CalloutText } from "@/lib/callouts";
import { isTransparent } from "@/lib/colors";
import {
  editStateFromShape,
  FILL_FIRST_KINDS,
  FILL_MODE_KIND,
  FILLABLE_KINDS,
  panelShapeStyle,
  pendingStarAndCorners,
  SHAPE_NAME_KIND,
  type ShapeMeta,
} from "@/lib/drawEditState";
import { measureTextAwaited } from "@/lib/engine/textMetricsCache";
import type { AnnotationLook } from "@/lib/textLook";
import { useAnnotationStore } from "@/stores/useAnnotationStore";
import { useToolStore } from "@/stores/useToolStore";

const ARROW_KIND = 4;
/** Freehand lines and pen paths: points, not a box, so the shape update call
 *  can't resize or recolor them. */
const PATH_KINDS = new Set([6, 7]);
/** A side shorter than this (IMAGE px) is as small as "smaller" goes. */
const MIN_SIDE = 6;

interface TextMeta extends CalloutText, AnnotationLook {
  text: string;
  font_size: number;
  bold: boolean;
  rotation_deg: number;
}
interface Geometry {
  shapes: ShapeMeta[];
  texts: TextMeta[];
}

interface Options {
  toolRef: React.RefObject<ImageHorseTool | null>;
  flushToCanvas: () => void;
  syncState: () => void;
}

const kindOf = (n: DrawName) =>
  n === "arrow" || n === "doubleArrow" ? ARROW_KIND : (SHAPE_NAME_KIND[n === "rectangle" ? "rect" : n] ?? 0);

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  return Number.isNaN(n) ? [0, 0, 0] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

async function readGeometry(tool: ImageHorseTool): Promise<Geometry> {
  return {
    shapes: JSON.parse(await tool.get_shape_annotations()) as ShapeMeta[],
    texts: JSON.parse(await tool.get_text_annotations()) as TextMeta[],
  };
}

async function photoRect(tool: ImageHorseTool): Promise<Rect> {
  const b = await tool.photo_bounds();
  if (b && b[2]! > 0 && b[3]! > 0) return { x: b[0]!, y: b[1]!, width: b[2]!, height: b[3]! };
  return { x: 0, y: 0, width: await tool.width(), height: await tool.height() };
}

/** Which annotations the words mean, or why that can't be told. */
export function resolveTarget(target: CanvasTarget, g: Geometry, current: Picked): Picked | string {
  const live: Picked = {
    shapes: current.shapes.filter((id) => g.shapes.some((s) => s.id === id)),
    texts: current.texts.filter((id) => g.texts.some((t) => t.id === id)),
  };
  if (target.of === "any") return pickedCount(live) ? live : "Nothing is selected — draw something, or click a shape first";
  if (target.of === "text" && live.texts.length) return { shapes: [], texts: live.texts };
  const kinds = target.of === "named" ? new Set(target.names.map(kindOf)) : null;
  const fits = (s: ShapeMeta) => !kinds || kinds.has(s.kind);
  const pool: Picked =
    target.of === "text"
      ? { shapes: [], texts: g.texts.map((t) => t.id) }
      : { shapes: g.shapes.filter(fits).map((s) => s.id), texts: [] };
  const chosen = pool.shapes.filter((id) => live.shapes.includes(id));
  if (chosen.length) return { shapes: chosen, texts: [] };
  const word = target.of === "named" ? target.word : target.of;
  if (pickedCount(pool) === 1) return pool;
  return pickedCount(pool) === 0 ? `There's no ${word} on this layer` : `There's more than one ${word} — click the one you mean first`;
}

type ShapeChange = { color?: string; by?: number };

/** Rewrite one shape with a new color or size, everything else its own. */
async function updateShape(tool: ImageHorseTool, sh: ShapeMeta, change: ShapeChange): Promise<boolean> {
  const es = editStateFromShape(sh);
  const st = es.style!;
  let { strokeColor, fillMode, fillColor } = st;
  if (change.color) {
    // The color you see: a filled shape's fill, otherwise the stroke.
    if (FILL_FIRST_KINDS.has(sh.kind) && fillMode !== "none") [fillMode, fillColor] = ["solid", change.color];
    else strokeColor = change.color;
  }
  const by = change.by ?? 1;
  const [cx, cy] = [(sh.x0 + sh.x1) / 2, (sh.y0 + sh.y1) / 2];
  const at = (v: number, c: number) => c + (v - c) * by;
  const { starPoints, cornerRadii } = pendingStarAndCorners(es, useToolStore.getState().toolSettings, sh.kind, st.shape);
  return await tool.update_shape_annotation(
    sh.id, sh.kind,
    at(sh.x0, cx), at(sh.y0, cy), at(sh.x1, cx), at(sh.y1, cy),
    strokeColor, st.strokeWidth, sh.arrow_style,
    FILLABLE_KINDS.has(sh.kind) ? FILL_MODE_KIND[fillMode] : 0,
    fillColor, st.fillColor2, st.gradientAngle, st.fillBlock,
    st.sloppiness, starPoints, es.rotation ?? 0, cornerRadii,
  );
}

async function updateText(tool: ImageHorseTool, t: TextMeta, change: ShapeChange): Promise<boolean> {
  const by = change.by ?? 1;
  const [r, g, b] = change.color ? rgb(change.color) : [t.r ?? 0, t.g ?? 0, t.b ?? 0];
  return await tool.update_text_annotation(
    t.id, t.text, Math.max(MIN_SIDE, t.font_size * by), r, g, b, t.bold,
    // Grown or shrunk about its middle, as a shape is.
    Math.round(t.x - (t.tile_w * (by - 1)) / 2), Math.round(t.y - (t.tile_h * (by - 1)) / 2),
    t.rotation_deg, t.background_kind ?? 0, t.bg_r ?? 0, t.bg_g ?? 0, t.bg_b ?? 0, t.bg_a ?? 0,
    t.bg_padding ?? 0, t.bg_corner_radius ?? 0, t.bg_tail ?? 0,
  );
}

/** Change every picked annotation, as ONE undo step. */
async function updateAll(tool: ImageHorseTool, p: Picked, g: Geometry, change: ShapeChange): Promise<CanvasCommandOutcome> {
  const shapes = g.shapes.filter((s) => p.shapes.includes(s.id));
  if (shapes.some((s) => PATH_KINDS.has(s.kind))) return "A drawn line can't be changed by voice yet — only moved, copied or deleted";
  if (change.by && change.by < 1) {
    const tooSmall = shapes.some((s) => Math.max(Math.abs(s.x1 - s.x0), Math.abs(s.y1 - s.y0)) * change.by! < MIN_SIDE);
    if (tooSmall) return "That's as small as it goes";
  }
  const calls = [
    ...shapes.map((s) => () => updateShape(tool, s, change)),
    ...g.texts.filter((t) => p.texts.includes(t.id)).map((t) => () => updateText(tool, t, change)),
  ];
  let any = false;
  for (const call of calls) {
    // Joins the step the first one opened. Sent in the same tick as the call
    // it joins, so no recomposite lands between them (lib/commitSteps).
    if (any) tool.continue_step();
    if (await call()) any = true;
  }
  return any ? null : "Nothing changed";
}

async function draw(tool: ImageHorseTool, cmd: Extract<CanvasCommand, { do: "draw" }>): Promise<Picked | null> {
  const s = useToolStore.getState().toolSettings;
  const name: DrawName = cmd.shape ?? s.shape ?? "rect";
  const kind = kindOf(name);
  const photo = await photoRect(tool);
  const { shapes } = await readGeometry(tool);
  const box = drawBox(cmd, name, photo, shapes);

  let { strokeColor, strokeWidth, fillMode, fillColor } = panelShapeStyle(s, kind);
  const thin = Math.max(2, Math.round(Math.min(photo.width, photo.height) * 0.006));
  if (FILL_FIRST_KINDS.has(kind)) {
    if (cmd.outline) {
      strokeColor = cmd.color ?? (strokeWidth > 0 ? strokeColor : fillColor);
      fillMode = "none";
    } else if (cmd.color) [fillMode, fillColor] = ["solid", cmd.color];
  } else {
    if (cmd.color) strokeColor = cmd.color;
    if (cmd.outline) fillMode = "none";
  }
  // Whatever the panel was left on, a shape asked for has to show.
  const filled = FILLABLE_KINDS.has(kind) && fillMode !== "none" && !(fillMode === "solid" && isTransparent(fillColor));
  if (!filled) {
    strokeWidth = Math.max(strokeWidth, thin);
    if (isTransparent(strokeColor)) strokeColor = "#000000";
  }
  const { starPoints, cornerRadii } = pendingStarAndCorners({}, s, kind, name as never);
  const id = await tool.add_shape_annotation(
    kind, box.x0, box.y0, box.x1, box.y1,
    strokeColor, strokeWidth,
    name === "doubleArrow" ? 1 : 0,
    FILLABLE_KINDS.has(kind) ? FILL_MODE_KIND[fillMode] : 0,
    fillColor, s.fillColor2, s.gradientAngle, s.fillBlock,
    s.sloppiness, starPoints, 0, cornerRadii,
  );
  return id >= 0 ? { shapes: [id], texts: [] } : null;
}

async function write(tool: ImageHorseTool, text: string): Promise<Picked | null> {
  const s = useToolStore.getState().toolSettings;
  const photo = await photoRect(tool);
  const bold = s.fontWeight === "bold";
  // Readable on the photo it is on: the panel's 24 px is a speck on 24 MP.
  let size = Math.max(s.fontSize, Math.round(Math.min(photo.width, photo.height) * 0.06));
  const measure = async () => (await measureTextAwaited(tool, text, size, bold, s.textFontId ?? ""))?.[0] ?? size * text.length * 0.55;
  let w = await measure();
  const room = photo.width * 0.9;
  if (w > room) {
    size = Math.max(8, Math.floor((size * room) / w));
    w = await measure();
  }
  const h = size * 1.3;
  const c = keepInside(cellCenter("center", photo), w, h, photo);
  const [r, g, b] = rgb(s.textColor);
  const id = await tool.add_text_annotation(
    text, size, r, g, b, bold,
    Math.round(c.x - w / 2), Math.round(c.y - h / 2), 0,
    0, 0, 0, 0, 0, 0, 0, 0, s.textFontId ?? "",
  );
  return id >= 0 ? { shapes: [], texts: [id] } : null;
}

/** Run one command. Resolves with what to pick next, or why nothing changed. */
async function runCanvasCommand(tool: ImageHorseTool, cmd: CanvasCommand, current: Picked): Promise<Picked | string> {
  if (cmd.do === "draw") return (await draw(tool, cmd)) ?? "Couldn't draw on this layer";
  if (cmd.do === "write") return (await write(tool, cmd.text)) ?? "Couldn't write on this layer";

  const g = await readGeometry(tool);
  const found = resolveTarget(cmd.target, g, current);
  if (typeof found === "string") return found;
  // A callout goes as a whole, as it does for the multi-select.
  const p = expand(found, g.shapes, g.texts);
  const [sIds, tIds] = [Uint32Array.from(p.shapes), Uint32Array.from(p.texts)];
  switch (cmd.do) {
    case "recolor":
    case "scale":
      return (await updateAll(tool, found, g, cmd.do === "scale" ? { by: cmd.by } : { color: cmd.color })) ?? found;
    case "move": {
      const photo = await photoRect(tool);
      const [dx, dy] = directionDelta(cmd.direction, cmd.px ?? Math.round(Math.min(photo.width, photo.height) / 10));
      return (await tool.move_annotations(sIds, tIds, dx, dy)) ? p : "It didn't move";
    }
    case "place": {
      const box = pickedBounds(p, g.shapes, g.texts);
      if (!box) return "It didn't move";
      const photo = await photoRect(tool);
      const c = keepInside(cellCenter(cmd.cell, photo), box.x1 - box.x0, box.y1 - box.y0, photo);
      const [dx, dy] = [Math.round(c.x - (box.x0 + box.x1) / 2), Math.round(c.y - (box.y0 + box.y1) / 2)];
      if (!dx && !dy) return "It's already there";
      return (await tool.move_annotations(sIds, tIds, dx, dy)) ? p : "It didn't move";
    }
    case "delete":
      return (await tool.remove_annotations(sIds, tIds)) > 0 ? NONE : "Nothing was deleted";
    case "duplicate": {
      const photo = await photoRect(tool);
      const off = Math.max(20, Math.round(Math.min(photo.width, photo.height) / 20));
      const ids = Array.from(await tool.duplicate_annotations(sIds, tIds, off, off));
      if (!ids.length) return "Nothing was copied";
      const nShapes = ids.length - Math.min(p.texts.length, ids.length);
      return { shapes: ids.slice(0, nShapes), texts: ids.slice(nShapes) };
    }
  }
}

/** What "it" is now: the pick, else the last thing drawn, clicked or listed. */
function currentPick(): Picked {
  const { picked, selectedObject: o } = useAnnotationStore.getState();
  if (pickedCount(picked) || !o) return picked;
  return o.type === "text" ? { shapes: [], texts: [o.id] } : { shapes: [o.id], texts: [] };
}

export function useCanvasCommands({ toolRef, flushToCanvas, syncState }: Options, refresh: () => Promise<unknown>) {
  const latest = useRef({ flushToCanvas, syncState, refresh });
  useEffect(() => {
    latest.current = { flushToCanvas, syncState, refresh };
  });
  // One at a time: "make it red" must see what "draw a circle" drew.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const run = useCallback(
    (cmd: CanvasCommand): Promise<CanvasCommandOutcome> => {
      const job = queue.current.then(async () => {
        const tool = toolRef.current;
        if (!tool || isPhotoSwitching()) return "That isn't available right now";
        // An open text box or shape is not in the engine yet, and "it" is
        // usually that one.
        await commitAnnotationEdits();
        const next = await runCanvasCommand(tool, cmd, currentPick());
        if (typeof next === "string") return next;
        latest.current.flushToCanvas();
        latest.current.syncState();
        const store = useAnnotationStore.getState();
        store.bumpAnnotations();
        await latest.current.refresh();
        store.setPicked(next);
        const [shape, text] = [next.shapes[0], next.texts[0]];
        store.setSelectedObject(
          shape !== undefined
            ? { key: `s${shape}`, type: "shape", id: shape, label: "Shape" }
            : text !== undefined
              ? { key: `t${text}`, type: "text", id: text, label: "Text" }
              : null,
        );
        return null;
      });
      queue.current = job.catch(() => {});
      return job;
    },
    [toolRef],
  );

  useEffect(() => {
    setCanvasCommands(run);
    return () => setCanvasCommands(null);
  }, [run]);
}
