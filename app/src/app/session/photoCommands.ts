// The spoken edits that change the photo or its layers (docs/19 Day 4):
// "make it brighter", "black and white", "vivid look", "hide this layer".
//
// The engine calls are the panels' own: Adjustments' and Presets' one-step
// commits (so Copy look carries them to other photos), and hooks/useLayers'
// calls, with its revision bump for the changes that make no undo step.
import type { ImageHorseTool } from "stamp_tool";
import type { LayerInfo } from "@/hooks/useEngineCore";
import type { AdjustName, CanvasCommandOutcome, LayerAct, PhotoCommand } from "@/lib/canvasCommands";
import { COLOR_PRESETS } from "@/lib/colorPresets";
import type { LookStep } from "@/lib/look";
import { commitPendingEdits } from "@/lib/pendingEdits";
import { TIERS } from "@/lib/tiers";
import { runSizing } from "./sizingCommands";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useUIStore } from "@/stores/useUIStore";

/** Each slider: its place in the engine's list, its "as it is", its ends. */
const SLIDER: Record<AdjustName, [index: number, neutral: number, min: number, max: number]> = {
  brightness: [0, 0, -100, 100],
  contrast: [1, 100, 10, 300],
  saturation: [2, 100, 0, 300],
  shadows: [3, 0, -100, 100],
  highlights: [4, 0, -100, 100],
  sharpen: [5, 0, 0, 100],
  blur: [6, 0, 0, 100],
};

/** The panel's seven values with one of them moved `by`. */
export function adjustValues(moves: Partial<Record<AdjustName, number>>): Extract<LookStep, { kind: "adjustments" }>["values"] {
  const v: Extract<LookStep, { kind: "adjustments" }>["values"] = [0, 100, 100, 0, 0, 0, 0];
  for (const [name, by] of Object.entries(moves) as [AdjustName, number][]) {
    const [i, neutral, min, max] = SLIDER[name];
    v[i] = Math.max(min, Math.min(max, neutral + by));
  }
  return v;
}

const layersOf = async (tool: ImageHorseTool) => JSON.parse(await tool.get_layers()) as LayerInfo[];

async function tone(tool: ImageHorseTool, step: Exclude<LookStep, { kind: "levels" }>): Promise<CanvasCommandOutcome> {
  const on = (await layersOf(tool)).find((l) => l.active);
  if (on?.kind === "canvas") return "The background layer is on — pick the photo's layer first";
  if (on && !on.visible) return "This layer is hidden — say “show layer” first";
  // An open Adjustments or Presets preview: what it has moved lands first,
  // then its session closes. This step measures from what is on screen, not
  // from the copy that session kept; the panel starts a new one by itself.
  await commitPendingEdits();
  await tool.tonal_preview_cancel();
  let changed: boolean;
  if (step.kind === "preset") changed = await tool.preset_apply(...step.values);
  else {
    // An Adjustments commit needs its session open; `adjust_apply` closes it.
    tool.tonal_preview_begin();
    changed = await tool.adjust_apply(...step.values);
  }
  return changed ? null : "Nothing changed";
}

async function layer(tool: ImageHorseTool, act: LayerAct, value = 100): Promise<CanvasCommandOutcome> {
  const layers = await layersOf(tool); // bottom → top
  const i = layers.findIndex((l) => l.active);
  const on = layers[i];
  if (!on) return "No layer is on";
  const bump = () => useGalleryStore.getState().bumpLayerRevision();
  const pick = async (to: number) => {
    if (to === i || !layers[to]) return "That's the only layer that way";
    if (!(await tool.set_active_layer(layers[to].id))) return "Nothing changed";
    bump();
    return null;
  };
  const done = (ok: boolean) => (ok ? null : "Nothing changed");
  switch (act) {
    case "add":
    case "duplicate": {
      const { devTierOverride, userMode, tierPending } = useUIStore.getState();
      const tier = TIERS[devTierOverride ?? userMode];
      if (layers.length >= tier.layersPerImage) {
        return tierPending ? "Checking your plan — try again in a moment" : `Layer limit reached (${tier.layersLabel})`;
      }
      return done((act === "add" ? await tool.add_layer("") : await tool.duplicate_layer(on.id)) > 0);
    }
    case "delete":
      return layers.length < 2 ? "It's the only layer" : done(await tool.remove_layer(on.id));
    case "merge":
      return i === 0 ? "There's no layer below" : done(await tool.merge_down(on.id));
    case "up":
    case "down": {
      const to = act === "up" ? i + 1 : i - 1;
      if (!layers[to]) return act === "up" ? "It's already the top layer" : "It's already the bottom layer";
      return done(await tool.move_layer(on.id, to));
    }
    case "hide":
    case "show": {
      const visible = act === "show";
      if (on.visible === visible) return visible ? "This layer is already showing" : "This layer is already hidden";
      if (!(await tool.set_layer_visible(on.id, visible))) return "Nothing changed";
      bump();
      return null;
    }
    case "show-all": {
      const hidden = layers.filter((l) => !l.visible);
      if (!hidden.length) return "Every layer is already showing";
      for (const l of hidden) await tool.set_layer_visible(l.id, true);
      bump();
      return null;
    }
    case "opacity":
      if (!(await tool.set_layer_opacity(on.id, Math.max(0, Math.min(100, value)) / 100))) return "Nothing changed";
      bump();
      return null;
    case "pick-above":
      return await pick(i + 1);
    case "pick-below":
      return await pick(i - 1);
    case "pick-top":
      return await pick(layers.length - 1);
    case "pick-bottom":
      return await pick(0);
  }
}

export async function runPhotoCommand(tool: ImageHorseTool, cmd: PhotoCommand): Promise<CanvasCommandOutcome> {
  switch (cmd.do) {
    case "adjust":
      return tone(tool, { kind: "adjustments", values: adjustValues({ [cmd.what]: cmd.by }) });
    case "auto": {
      const v = await tool.auto_tone();
      if (v.length !== 4) return "Auto isn't available right now";
      return tone(tool, { kind: "adjustments", values: [v[0]!, v[1]!, 100, v[2]!, v[3]!, 0, 0] });
    }
    case "preset": {
      const p = COLOR_PRESETS.find((x) => x.id === cmd.name);
      if (!p) return `There's no ${cmd.name} preset`;
      return tone(tool, { kind: "preset", values: [p.brightness, p.contrast, p.saturation, p.shadows, p.highlights] });
    }
    case "layer":
      return layer(tool, cmd.act, cmd.value);
    default:
      return runSizing(tool, cmd);
  }
}
