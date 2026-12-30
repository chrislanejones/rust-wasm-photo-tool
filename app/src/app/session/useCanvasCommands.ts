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
import { expand, NONE, pickedBounds, pickedCount, rotates, type Picked } from "@/lib/annotationSelection";
import {
  cellCenter,
  directionDelta,
  drawBox,
  keepInside,
  type CanvasCommand,
  type CanvasCommandOutcome,
  isPhotoCommand,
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
import { t } from "@/lib/i18n";
import { rotateSegment } from "@/lib/shapeRotation";
import { zTargetIndex, type ZMove } from "@/lib/shapeZOrder";
import { measureTextAwaited } from "@/lib/engine/textMetricsCache";
import type { AnnotationLook } from "@/lib/textLook";
import { runPhotoCommand } from "./photoCommands";
import { useAnnotationStore } from "@/stores/useAnnotationStore";
import { useToolStore } from "@/stores/useToolStore";

const LINE_KIND = 2;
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

/** What a message calls it: the word said for a shape, else a general one. */
function thingOf(target: CanvasTarget): string {
  const word = "word" in target ? target.word : target.of;
  return word === "everything" ? t("voice.noun.any") : word === "text" ? t("voice.noun.text") : word === "shape" ? t("voice.noun.shape") : word;
}

/** The picked ones that still exist. */
const stillThere = (g: Geometry, current: Picked): Picked => ({
  shapes: current.shapes.filter((id) => g.shapes.some((s) => s.id === id)),
  texts: current.texts.filter((id) => g.texts.some((x) => x.id === id)),
});
const livePick = async (tool: ImageHorseTool, current: Picked) => stillThere(await readGeometry(tool), current);

/** Which annotations the words mean, or why that can't be told. */
export function resolveTarget(target: CanvasTarget, g: Geometry, current: Picked): Picked | string {
  const live = stillThere(g, current);
  if (target.of === "any") return pickedCount(live) ? live : t("voice.edit.nothingPicked");
  if (target.of === "text" && live.texts.length) return { shapes: [], texts: live.texts };
  const names = target.of === "named" || target.of === "all" ? target.names : undefined;
  const kinds = names ? new Set(names.map(kindOf)) : null;
  const fits = (s: ShapeMeta) => !kinds || kinds.has(s.kind);
  if (target.of === "all") {
    const all: Picked = {
      shapes: target.only === "text" ? [] : g.shapes.filter(fits).map((s) => s.id),
      texts: kinds || target.only === "shape" ? [] : g.texts.map((t) => t.id),
    };
    return pickedCount(all) ? all : t("voice.edit.none", { thing: thingOf(target) });
  }
  const pool: Picked =
    target.of === "text"
      ? { shapes: [], texts: g.texts.map((t) => t.id) }
      : { shapes: g.shapes.filter(fits).map((s) => s.id), texts: [] };
  const chosen = pool.shapes.filter((id) => live.shapes.includes(id));
  if (chosen.length) return { shapes: chosen, texts: [] };
  if (pickedCount(pool) === 1) return pool;
  const thing = thingOf(target);
  return pickedCount(pool) === 0 ? t("voice.edit.none", { thing }) : t("voice.edit.several", { thing });
}

interface Change {
  color?: string;
  /** The color goes inside, even where there is no fill yet. */
  fill?: boolean;
  by?: number;
  /** Degrees clockwise. */
  turn?: number;
  outline?: { color?: string; by?: number; off?: boolean };
  unfill?: boolean;
  /** An outline wide enough to see on this photo, IMAGE px. */
  thin: number;
}

/** Rewrite one shape with a new color, size, turn or edge, the rest its own. */
async function updateShape(tool: ImageHorseTool, sh: ShapeMeta, change: Change): Promise<boolean> {
  const es = editStateFromShape(sh);
  const st = es.style!;
  let { strokeColor, strokeWidth, fillMode, fillColor } = st;
  if (change.color) {
    // The color you see: a filled shape's fill, otherwise the stroke.
    if (FILL_FIRST_KINDS.has(sh.kind) && (change.fill || fillMode !== "none")) [fillMode, fillColor] = ["solid", change.color];
    else strokeColor = change.color;
  }
  if (change.unfill) {
    // An edge has to be left to see: its own, or the fill's color.
    if (strokeWidth <= 0 || isTransparent(strokeColor)) [strokeColor, strokeWidth] = [fillColor, change.thin];
    fillMode = "none";
  }
  const o = change.outline;
  if (o?.off) strokeWidth = 0;
  else if (o) {
    if (o.color) strokeColor = o.color;
    if (o.by && strokeWidth > 0) strokeWidth = Math.max(1, Math.round(o.by > 1 ? Math.max(strokeWidth + 1, strokeWidth * o.by) : strokeWidth * o.by));
    else strokeWidth = Math.max(strokeWidth, change.thin);
  }
  const by = change.by ?? 1;
  const [cx, cy] = [(sh.x0 + sh.x1) / 2, (sh.y0 + sh.y1) / 2];
  const at = (v: number, c: number) => c + (v - c) * by;
  const { starPoints, cornerRadii } = pendingStarAndCorners(es, useToolStore.getState().toolSettings, sh.kind, st.shape);
  let [a, b] = [{ x: at(sh.x0, cx), y: at(sh.y0, cy) }, { x: at(sh.x1, cx), y: at(sh.y1, cy) }];
  let rotation = es.rotation ?? 0;
  if (change.turn) {
    // A line's turn is in its two ends (lib/shapeRotation), and so is an arrow's.
    if (isSegment(sh)) ({ start: a, end: b } = rotateSegment(a, b, change.turn));
    else rotation = (((rotation + change.turn) % 360) + 360) % 360;
  }
  return await tool.update_shape_annotation(
    sh.id, sh.kind,
    a.x, a.y, b.x, b.y,
    strokeColor, strokeWidth, sh.arrow_style,
    FILLABLE_KINDS.has(sh.kind) ? FILL_MODE_KIND[fillMode] : 0,
    fillColor, st.fillColor2, st.gradientAngle, st.fillBlock,
    st.sloppiness, starPoints, rotation, cornerRadii,
  );
}

async function updateText(tool: ImageHorseTool, t: TextMeta, change: Change): Promise<boolean> {
  const by = change.by ?? 1;
  const [r, g, b] = change.color ? rgb(change.color) : [t.r ?? 0, t.g ?? 0, t.b ?? 0];
  return await tool.update_text_annotation(
    t.id, t.text, Math.max(MIN_SIDE, t.font_size * by), r, g, b, t.bold,
    // Grown or shrunk about its middle, as a shape is.
    Math.round(t.x - (t.tile_w * (by - 1)) / 2), Math.round(t.y - (t.tile_h * (by - 1)) / 2),
    (((t.rotation_deg + (change.turn ?? 0)) % 360) + 360) % 360, t.background_kind ?? 0, t.bg_r ?? 0, t.bg_g ?? 0, t.bg_b ?? 0, t.bg_a ?? 0,
    t.bg_padding ?? 0, t.bg_corner_radius ?? 0, t.bg_tail ?? 0,
  );
}

const isSegment = (s: ShapeMeta) => s.kind === LINE_KIND || s.kind === ARROW_KIND;

/** Why this change can't be made to these shapes, or null. */
function refusal(shapes: ShapeMeta[], texts: readonly unknown[], change: Change): string | null {
  const edge = change.outline || change.unfill;
  if (edge && !shapes.length && texts.length) return t("voice.edit.textOutline");
  if (change.turn && shapes.some((s) => !rotates(s.kind) && !isSegment(s))) return t("voice.edit.noTurn");
  if ((change.unfill || change.outline?.off) && shapes.some(isSegment)) return t("voice.edit.lineEdge");
  if (change.outline?.off && shapes.some((s) => s.fill_kind === 0)) return t("voice.edit.nothingLeft");
  if (change.outline?.by && shapes.some((s) => s.stroke_width <= 0)) return t("voice.edit.noOutline");
  return null;
}

/** Change every picked annotation, as ONE undo step. */
async function updateAll(tool: ImageHorseTool, p: Picked, g: Geometry, asked: Omit<Change, "thin">): Promise<CanvasCommandOutcome> {
  const change: Change = { ...asked, thin: thinLine(await photoRect(tool)) };
  const shapes = g.shapes.filter((s) => p.shapes.includes(s.id));
  if (shapes.some((s) => PATH_KINDS.has(s.kind))) return t("voice.edit.drawnLine");
  if (change.by && change.by < 1) {
    const tooSmall = shapes.some((s) => Math.max(Math.abs(s.x1 - s.x0), Math.abs(s.y1 - s.y0)) * change.by! < MIN_SIDE);
    if (tooSmall) return t("voice.edit.smallest");
  }
  const texts = g.texts.filter((t) => p.texts.includes(t.id));
  const why = refusal(shapes, texts, change);
  if (why) return why;
  const calls = [
    ...shapes.map((s) => () => updateShape(tool, s, change)),
    ...(change.outline || change.unfill ? [] : texts).map((t) => () => updateText(tool, t, change)),
  ];
  let any = false;
  for (const call of calls) {
    // Joins the step the first one opened. Sent in the same tick as the call
    // it joins, so no recomposite lands between them (lib/commitSteps).
    if (any) tool.continue_step();
    if (await call()) any = true;
  }
  return any ? null : t("voice.edit.unchanged");
}

/** Stack the shapes higher or lower, keeping their order among themselves, as
 *  one undo step. */
async function reorder(tool: ImageHorseTool, p: Picked, g: Geometry, to: ZMove): Promise<CanvasCommandOutcome> {
  if (!p.shapes.length) return t("voice.edit.textOnTop");
  const ids = g.shapes.map((s) => s.id);
  // The one that moves first must not be in the next one's way.
  const mine = ids.filter((id) => p.shapes.includes(id));
  if (to === "forward" || to === "back") mine.reverse();
  let any = false;
  for (const id of mine) {
    const at = zTargetIndex(ids, id, to);
    // Its neighbor is one of these too, already as far as it goes.
    if (at === null || ((to === "forward" || to === "backward") && mine.includes(ids[at]!) && !any)) continue;
    if (any) tool.continue_step();
    if (!(await tool.move_shape_annotation(id, at))) continue;
    any = true;
    ids.splice(ids.indexOf(id), 1);
    ids.splice(at, 0, id);
  }
  return any ? null : to === "front" || to === "forward" ? t("voice.edit.atFront") : t("voice.edit.atBack");
}

/** A line wide enough to see on this photo, IMAGE px. */
const thinLine = (photo: Rect) => Math.max(2, Math.round(Math.min(photo.width, photo.height) * 0.006));

async function draw(tool: ImageHorseTool, cmd: Extract<CanvasCommand, { do: "draw" }>): Promise<Picked | null> {
  const s = useToolStore.getState().toolSettings;
  const name: DrawName = cmd.shape ?? s.shape ?? "rect";
  const kind = kindOf(name);
  const photo = await photoRect(tool);
  const { shapes } = await readGeometry(tool);
  const box = drawBox(cmd, name, photo, shapes);

  let { strokeColor, strokeWidth, fillMode, fillColor } = panelShapeStyle(s, kind);
  const thin = thinLine(photo);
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
  if (cmd.do === "draw") return (await draw(tool, cmd)) ?? t("voice.edit.noDraw");
  if (cmd.do === "write") return (await write(tool, cmd.text)) ?? t("voice.edit.noWrite");
  if (cmd.do === "resize" && cmd.it && pickedCount(await livePick(tool, current))) {
    return t("voice.size.whichIt");
  }
  if (isPhotoCommand(cmd)) {
    const why = await runPhotoCommand(tool, cmd);
    // A pick is a pick on ONE layer; the photo's colors leave it alone.
    return why ?? (cmd.do === "layer" ? NONE : current);
  }
  if (cmd.do === "deselect") return pickedCount(current) ? NONE : t("voice.edit.nonePicked");

  const g = await readGeometry(tool);
  const found = resolveTarget(cmd.target, g, current);
  if (typeof found === "string") return found;
  // A callout goes as a whole, as it does for the multi-select.
  const p = expand(found, g.shapes, g.texts);
  const [sIds, tIds] = [Uint32Array.from(p.shapes), Uint32Array.from(p.texts)];
  switch (cmd.do) {
    case "recolor":
      return (await updateAll(tool, found, g, { color: cmd.color, fill: cmd.fill })) ?? found;
    case "scale":
      return (await updateAll(tool, found, g, { by: cmd.by })) ?? found;
    case "turn":
      return (await updateAll(tool, found, g, { turn: cmd.degrees })) ?? found;
    case "outline":
      return (await updateAll(tool, found, g, { outline: { color: cmd.color, by: cmd.by, off: cmd.off } })) ?? found;
    case "unfill":
      return (await updateAll(tool, found, g, { unfill: true })) ?? found;
    case "order":
      return (await reorder(tool, found, g, cmd.to)) ?? found;
    case "select":
      return p;
    case "move": {
      const photo = await photoRect(tool);
      const [dx, dy] = directionDelta(cmd.direction, cmd.px ?? Math.round(Math.min(photo.width, photo.height) / 10));
      return (await tool.move_annotations(sIds, tIds, dx, dy)) ? p : t("voice.edit.noMove");
    }
    case "place": {
      const box = pickedBounds(p, g.shapes, g.texts);
      if (!box) return t("voice.edit.noMove");
      const photo = await photoRect(tool);
      const c = keepInside(cellCenter(cmd.cell, photo), box.x1 - box.x0, box.y1 - box.y0, photo);
      const [dx, dy] = [Math.round(c.x - (box.x0 + box.x1) / 2), Math.round(c.y - (box.y0 + box.y1) / 2)];
      if (!dx && !dy) return t("voice.edit.already");
      return (await tool.move_annotations(sIds, tIds, dx, dy)) ? p : t("voice.edit.noMove");
    }
    case "delete":
      return (await tool.remove_annotations(sIds, tIds)) > 0 ? NONE : t("voice.edit.noDelete");
    case "duplicate": {
      const photo = await photoRect(tool);
      const off = Math.max(20, Math.round(Math.min(photo.width, photo.height) / 20));
      const ids = Array.from(await tool.duplicate_annotations(sIds, tIds, off, off));
      if (!ids.length) return t("voice.edit.noCopy");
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
        if (!tool || isPhotoSwitching()) return t("voice.edit.unavailable");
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
