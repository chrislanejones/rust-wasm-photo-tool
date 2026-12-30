// Running the voice commands that set a value or edit the photo (docs/19 2c,
// Day 2). Moved out of VoiceHost.tsx, which keeps the session, the bubble and
// the palette road; everything here goes through the road the owning control
// already uses, read at RUN time:
//
//   • sizes, opacity, hardness, Brush color → the tool store's
//     `setToolSettings`, as the Brush and Eraser panels' sliders and swatches
//     write them (no undo step, as theirs make none),
//   • "make the brush bigger" → Ctrl+] (`adjustBrushSize`, AppShell),
//   • flips and quarter turns → Alt+F / Alt+V and the Transform panel's
//     Rotate 90° (`flipH`, `flipV`, `rotateCw`),
//   • zoom → Alt+0, or the view store's set-zoom road.
//
// THE BRUSH'S AND THE ERASER'S FIELDS NEVER MIX (Day 2). Words that name a
// tool ("eraser size 30", "brush opacity 50") set only that tool's field, and
// only while it is on; otherwise they say which tool to pick and change
// nothing. Words that name none ("size 20") set the tool that is on.
//
// Nothing here runs while a photo is still opening (`isPhotoSwitching`, the
// guard Alt+F already has), and nothing reports a change it did not make.
import { usePaletteActionsStore } from "@/features/commandPalette";
import { navigateTo } from "@/features/routing";
import { PAINT_LIMITS } from "@/features/tools/settings/paintLimits";
import { isPhotoSwitching } from "@/hooks/usePhotoSwitching";
import { withAlpha } from "@/lib/colors";
import type { CanvasCommand } from "@/lib/canvasCommands";
import { canEncode } from "@/lib/encodeSupport";
import type { ToolSettings } from "@/lib/types";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useTextBoxStore } from "@/stores/useTextBoxStore";
import { useToolStore } from "@/stores/useToolStore";
import { useUIStore } from "@/stores/useUIStore";
import { useViewStore, ZOOM_MAX_PERCENT, ZOOM_MIN_PERCENT } from "@/stores/useViewStore";
import { useZipRecipeStore } from "@/stores/useZipRecipeStore";
import type { VoiceAction } from "./matchVoiceCommand";
import { canvasSteps, type VoiceCanvasMatch } from "./voiceCanvas";
import type { VoiceColorMatch } from "./voiceColors";
import type { VoiceNumberMatch, VoiceToolTarget } from "./voiceNumbers";
import type { VoiceExportMatch } from "./voiceSize";

/** What running a match came to: the label the bubble shows, or why not. */
export type RunResult = { label: string } | { error: string };

/** The Create tool a canvas edit's result belongs to, so a click on the new
 *  shape or text edits it. Null: stay where you are. */
function toolFor(command: CanvasCommand): { on: "shapes" | "text"; sub: string } | null {
  if (command.do === "draw") return { on: "shapes", sub: "shapes" };
  if (command.do === "write") return { on: "text", sub: "text" };
  if (command.do === "select") return { on: "shapes", sub: "select-objects" };
  return null;
}

/** A canvas edit, or several said in one breath, waiting for the engine's
 *  answer to each. The first that can't be done stops the rest, and the
 *  bubble says what was done before it. */
export async function runCanvas(m: VoiceCanvasMatch, ctx: RunContext): Promise<RunResult> {
  const steps = canvasSteps(m);
  const photo = useGalleryStore.getState().activePhotoId;
  let done = 0;
  for (const step of steps) {
    // Another photo was opened between two steps: the rest was about the old one.
    if (useGalleryStore.getState().activePhotoId !== photo) return { error: `Stopped after ${done} of ${steps.length} — the photo changed` };
    const why = await runStep(step, ctx);
    if (why !== null) return { error: done ? `Did ${done} of ${steps.length}. Then: ${why}` : why };
    done++;
  }
  return { label: m.label };
}

/** Null: done. */
async function runStep({ command, label }: VoiceCanvasMatch, ctx: RunContext): Promise<string | null> {
  const run = usePaletteActionsStore.getState().canvas;
  const { activeTool, maskEditing } = useToolStore.getState();
  // Batch ("emoji") edits every photo at once and shows no single canvas.
  if (activeTool === "emoji") return "Voice edits one photo — leave Batch first";
  if (maskEditing) return "Finish painting the layer mask first";
  if (!run || !photoReady(ctx)) return `${label} isn't available right now`;
  const tool = toolFor(command);
  if (tool && activeTool !== tool.on) navigateTo({ kind: "tool", group: "create", subTool: tool.sub });
  try {
    return await run(command);
  } catch (e) {
    console.warn("[voice] canvas command failed", e);
    return `${label} didn't work — try again`;
  }
}

/** "Export as WebP at 80 percent quality": Alt+E's road, with the format and
 *  quality picked first. Nothing downloads here: the window's button does.
 *  Edits said before it run first; what can't be exported is refused before
 *  any of them. */
export async function runExport(m: VoiceExportMatch, ctx: RunContext): Promise<RunResult> {
  const open = ctx.actions?.openExport;
  if (!open || !photoReady(ctx)) return { error: "Export isn't available right now" };
  if (useUIStore.getState().exportDialogOpen) return { error: "Export is already open — pick it there" };
  if (m.format === "avif" && !(await canEncode("image/avif"))) return { error: "This browser can't write AVIF — say WebP or JPEG" };
  if (m.quality !== undefined && m.format === "png") return { error: "PNG keeps every pixel, so it has no quality — say JPEG or WebP" };
  if (m.quality !== undefined && (m.quality < 10 || m.quality > 100)) return { error: "Quality goes from 10 to 100" };
  if (m.first) {
    const photo = useGalleryStore.getState().activePhotoId;
    const r = await runCanvas(m.first, ctx);
    if ("error" in r) return { error: `${r.error} — Export wasn't opened` };
    if (useGalleryStore.getState().activePhotoId !== photo) return { error: "The photo changed, so Export wasn't opened" };
  }
  if (m.quality !== undefined) {
    const why = await runStep({ kind: "canvas", command: { do: "quality", value: m.quality }, label: m.label }, ctx);
    // Already at that quality is what was asked for.
    if (why !== null && !why.startsWith("Quality is already")) return { error: why };
  }
  if (m.format) useToolStore.getState().setExportFormat(m.format);
  await open();
  if (!useUIStore.getState().exportDialogOpen) return { error: "Export didn't open — try again" };
  // A recipe picked earlier would write its own format and quality instead.
  useZipRecipeStore.getState().setRecipeId(null);
  return { label: m.label };
}

type PaletteActions = ReturnType<typeof usePaletteActionsStore.getState>["actions"];

/** What a run reads from the editor, at run time. */
export interface RunContext {
  actions: PaletteActions;
  photoCount: number;
}

/** "Brush size 50 (the most)": a number said out of range is clamped, and the
 *  bubble says so. */
function clampSaid(name: string, said: number, lo: number, hi: number, unit = ""): { value: number; label: string } {
  const value = Math.max(lo, Math.min(hi, Math.round(said)));
  const note = said > hi ? " (the most)" : said < lo ? " (the least)" : "";
  return { value, label: `${name} ${value}${unit}${note}` };
}

/** The brush-like tool that is on, as voice sees it, or null. */
type ActiveBrush = "paint" | "blur" | "pen" | "text" | "eraser" | "magic-eraser" | null;

function activeBrush(): ActiveBrush {
  const t = useToolStore.getState();
  if (t.activeTool === "brush") return t.brushMode;
  if (t.activeTool === "text") return "text";
  // The Eraser tool's id is "ai" (useToolStore); only its two canvas brushes
  // have a size. Background and Object Removal are buttons.
  if (t.activeTool === "ai") return t.eraserMode === "brush" ? "eraser" : t.eraserMode === "magic" ? "magic-eraser" : null;
  return null;
}

const isEraser = (b: ActiveBrush) => b === "eraser" || b === "magic-eraser";

/** The hint when the words named a tool that isn't on. */
const pickFirst = (tool: VoiceToolTarget) =>
  tool === "eraser"
    ? { error: "That's the Eraser's — say “select eraser” first" }
    : { error: "That's the Brush's — say “select brush” first" };

type Field = { key: keyof ToolSettings; min: number; max: number; name: string; unit: string };

/** The one field a size, opacity or hardness command sets now, or why none. */
function fieldFor(command: "brush-size" | "opacity" | "hardness", tool: VoiceToolTarget | undefined): Field | { error: string } {
  const b = activeBrush();
  // A named tool must be the one that's on.
  if (tool === "eraser" && !isEraser(b)) return pickFirst("eraser");
  if (tool === "brush" && b !== "paint" && b !== "blur" && b !== "pen") return pickFirst("brush");
  const L = PAINT_LIMITS;
  switch (command) {
    case "brush-size":
      if (b === "paint") return { key: "brushSize", ...L.brushSize, name: "Brush size", unit: "" };
      if (b === "blur") return { key: "blurSize", ...L.blurSize, name: "Brush size", unit: "" };
      // Magic Eraser's brush is the Eraser's own size (AISettings).
      if (isEraser(b)) return { key: "eraserSize", ...L.eraserSize, name: "Eraser size", unit: "" };
      return { error: "Pick a brush first" };
    case "opacity":
      if (b === "paint") return { key: "brushOpacity", ...L.brushOpacity, name: tool ? "Brush opacity" : "Opacity", unit: " %" };
      // Magic Eraser paints a mask: it has no opacity (AISettings).
      if (b === "eraser") return { key: "eraserOpacity", ...L.eraserOpacity, name: "Eraser opacity", unit: " %" };
      if (b === "magic-eraser") return { error: "Magic Eraser has no opacity" };
      return { error: "Opacity works with Brush, Pen, Text or Eraser — pick one first" };
    case "hardness":
      if (b === "paint") return { key: "brushHardness", ...L.brushHardness, name: tool ? "Brush hardness" : "Hardness", unit: " %" };
      if (isEraser(b)) return { key: "eraserHardness", ...L.eraserHardness, name: "Eraser hardness", unit: " %" };
      return { error: "Hardness works with the Brush or the Eraser — pick one first" };
  }
}

/** Set one tool field through the panels' own road; the label says what it
 *  came to. */
function setField(f: Field, said: number): RunResult {
  const c = clampSaid(f.name, said, f.min, f.max, f.unit);
  useToolStore.getState().setToolSettings((p) => ({ ...p, [f.key]: c.value }));
  return { label: c.label };
}

/** A photo is there and has finished opening: what an edit to it needs. */
function photoReady(ctx: RunContext): boolean {
  return ctx.photoCount > 0 && !isPhotoSwitching();
}

export function runNumber(m: VoiceNumberMatch, ctx: RunContext): RunResult {
  const unavailable = { error: `${m.label} isn't available right now` };
  const tools = useToolStore.getState();
  switch (m.command) {
    case "zoom": {
      // 100 is Alt+0's road: zoom AND pan back home, as the help sheet says.
      if (m.value === 100) {
        if (!ctx.actions?.zoomReset) return unavailable;
        ctx.actions.zoomReset();
        return { label: "Zoom 100 %" };
      }
      // Any other N: the view store's set-zoom road (useCanvasActions), to
      // the engine's own limits.
      const zoomTo = useViewStore.getState().zoomTo;
      const c = clampSaid("Zoom", m.value, ZOOM_MIN_PERCENT, ZOOM_MAX_PERCENT, " %");
      if (!zoomTo || !zoomTo(c.value)) return unavailable;
      return { label: c.label };
    }
    case "opacity": {
      // The Pen's and Text's opacity are in their colors (op log v18,
      // ADR-114), as their color rows set them. Only when no other tool was
      // named: "eraser opacity" never touches them.
      const b = activeBrush();
      if (m.tool !== "eraser" && b === "pen") {
        const c = clampSaid(m.tool ? "Brush opacity" : "Opacity", m.value, 0, 100, " %");
        tools.setToolSettings((p) => ({ ...p, strokeColor: withAlpha(p.strokeColor, c.value) }));
        return { label: c.label };
      }
      if (!m.tool && b === "text") {
        // A box being typed takes it as well, as the panel's change does.
        const c = clampSaid("Opacity", m.value, 0, 100, " %");
        const color = withAlpha(tools.toolSettings.textColor, c.value);
        tools.setToolSettings((p) => ({ ...p, textColor: color }));
        useTextBoxStore.getState().setLiveTextColor?.(color);
        return { label: c.label };
      }
      const f = fieldFor("opacity", m.tool);
      return "error" in f ? f : setField(f, m.value);
    }
    case "brush-size":
    case "hardness": {
      const f = fieldFor(m.command, m.tool);
      return "error" in f ? f : setField(f, m.value);
    }
    case "rotate": {
      const turns = (((m.value / 90) % 4) + 4) % 4;
      if (!Number.isInteger(turns) || turns === 0) {
        return { error: "Rotate turns a quarter at a time — say rotate left or rotate right" };
      }
      if (!ctx.actions?.rotateCw || !photoReady(ctx)) return unavailable;
      // Left is three quarter turns, exactly as the Transform panel's −90°
      // (so undo steps back one quarter turn at a time, as it does there).
      for (let i = 0; i < turns; i++) ctx.actions.rotateCw();
      return { label: turns === 1 ? "Rotate right" : turns === 3 ? "Rotate left" : "Rotate 180°" };
    }
  }
}

/** "brush color blue": the Brush's paint color, as its swatch row sets it.
 *  Never the Pen's, Text's or a shape's. */
export function runColor(m: VoiceColorMatch): RunResult {
  if (activeBrush() !== "paint") return pickFirst("brush");
  useToolStore.getState().setToolSettings((p) => ({ ...p, brushColor: m.hex }));
  return { label: m.label };
}

/** The actions run here, rather than through the palette. */
export type VoiceEditAction = Extract<
  VoiceAction,
  "flip-h" | "flip-v" | "brush-bigger" | "brush-smaller" | "eraser-bigger" | "eraser-smaller"
>;

export function isVoiceEditAction(a: VoiceAction): a is VoiceEditAction {
  return a === "flip-h" || a === "flip-v" || a.endsWith("-bigger") || a.endsWith("-smaller");
}

/** A flip (Alt+F / Alt+V's road), or one Ctrl+] / Ctrl+[ step of the named
 *  tool's size. The step is AppShell's own (`adjustBrushSize`: 5, clamped to
 *  the slider); the label reads what it came to. */
export function runEditAction(a: VoiceEditAction, ctx: RunContext): RunResult {
  if (a === "flip-h" || a === "flip-v") {
    const flip = a === "flip-h" ? ctx.actions?.flipH : ctx.actions?.flipV;
    if (!flip || !photoReady(ctx)) return { error: "Flip isn't available right now" };
    flip();
    return { label: a === "flip-h" ? "Flip horizontal" : "Flip vertical" };
  }
  const tool: VoiceToolTarget = a.startsWith("eraser") ? "eraser" : "brush";
  const b = activeBrush();
  const ok = tool === "eraser" ? isEraser(b) : b === "paint" || b === "blur";
  if (!ok) return b === "pen" && tool === "brush" ? { error: "The Pen has no brush size" } : pickFirst(tool);
  // Ctrl+] sizes the layer-mask brush while a mask is being painted; that
  // is not the brush these words named.
  if (useToolStore.getState().maskEditing) return { error: "Finish painting the layer mask first" };
  const adjust = ctx.actions?.adjustBrushSize;
  if (!adjust) return { error: "Brush size isn't available right now" };
  const f = fieldFor("brush-size", tool);
  if ("error" in f) return f;
  const before = useToolStore.getState().toolSettings[f.key] as number;
  adjust(a.endsWith("bigger") ? 1 : -1);
  const after = useToolStore.getState().toolSettings[f.key] as number;
  const note = after === before ? (a.endsWith("bigger") ? " (the most)" : " (the least)") : "";
  return { label: `${f.name} ${after}${note}` };
}
