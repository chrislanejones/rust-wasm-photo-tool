// What each typed voice command DOES. One handler per sayable feature id
// (voiceCommands.feature.ts, undoRedo.feature.ts), and every handler calls the
// action the keyboard or the panel already calls: the tool store's setter,
// the palette's action bridge, the UI store's switch. Nothing here talks to
// the engine, the op log or storage directly, so a voice edit is the same
// edit, with the same undo, as the manual one.
//
// CONTEXT IS READ HERE, AT RUN TIME. A handler looks at the active tool and
// the live bounds when it runs, not when the phrase was heard, and refuses
// rather than guesses ("opacity 50" with no brush open asks which opacity).
import type { PaletteActions } from "@/features/commandPalette/paletteActions";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useToolStore } from "@/stores/useToolStore";
import { useUIStore } from "@/stores/useUIStore";
import type { ToolSettings } from "@/lib/types";
import { formatVoiceValue, isVoiceValueValid, voiceExample, voiceFeature, type VoiceCustomAlias } from "./matchVoiceCommand";
import type { VoiceCapability } from "./voicePolicy";
import { brushHardnessVoice, brushOpacityVoice, brushSizeVoice } from "./voiceCommands.feature";

export interface VoiceRunContext {
  /** The palette's action bridge (undo, redo, zoom, photo, compare). */
  actions: PaletteActions | null;
  capability: VoiceCapability;
}

export type VoiceRunResult =
  /** It ran. `detail` is what changed ("20 px → 40 px"), where known. */
  | { ok: true; detail?: string; help?: false }
  /** "What can I say?": nothing ran; show the help. */
  | { ok: true; help: true }
  | { ok: false; message: string };

const unavailable = (label: string): VoiceRunResult => ({ ok: false, message: `${label} isn't available right now` });

/** The Brush is the active tool, in its paint mode: the panel whose sliders
 *  these three commands move. */
const brushOpen = () => {
  const t = useToolStore.getState();
  return t.activeTool === "brush" && t.brushMode === "paint";
};

function brushSetting(field: "brushSize" | "brushOpacity" | "brushHardness", id: string, which: string) {
  return (_ctx: VoiceRunContext, value: number | undefined): VoiceRunResult => {
    if (value === undefined) return { ok: false, message: `Say a number: ${which} 40` };
    // No brush open: several things have a size and an opacity. Ask, don't pick.
    if (!brushOpen()) return { ok: false, message: `Which ${which}? Open the Brush first, then say it again` };
    const store = useToolStore.getState();
    const before = store.toolSettings[field];
    store.setToolSettings((t: ToolSettings) => ({ ...t, [field]: value }));
    return { ok: true, detail: `${formatVoiceValue(id, before)} → ${formatVoiceValue(id, value)}` };
  };
}

/** Press the same undo (or redo) up to `n` times, one after the other, the
 *  way holding the key would. The engine ignores a press with nothing left to
 *  undo, and the run stops if the photo changes under it. */
function repeat(press: (() => unknown) | undefined, label: string) {
  return (_ctx: VoiceRunContext, value: number | undefined): VoiceRunResult => {
    if (!press) return unavailable(label);
    const n = value ?? 1;
    const photo = useGalleryStore.getState().activePhotoId;
    void (async () => {
      for (let i = 0; i < n; i++) {
        if (useGalleryStore.getState().activePhotoId !== photo) return;
        await press();
      }
    })();
    return { ok: true, detail: n > 1 ? `up to ${n} steps` : undefined };
  };
}

const bridged = (pick: (a: PaletteActions) => (() => void) | undefined, label: string) =>
  (ctx: VoiceRunContext): VoiceRunResult => {
    const fn = ctx.actions ? pick(ctx.actions) : undefined;
    if (!fn) return unavailable(label);
    fn();
    return { ok: true };
  };

type Handler = (ctx: VoiceRunContext, value: number | undefined) => VoiceRunResult;

const HANDLERS: Record<string, Handler> = {
  "voice.brush-size": brushSetting("brushSize", brushSizeVoice.id, "brush size"),
  "voice.brush-opacity": brushSetting("brushOpacity", brushOpacityVoice.id, "opacity"),
  "voice.brush-hardness": brushSetting("brushHardness", brushHardnessVoice.id, "hardness"),
  "voice.zoom-reset": bridged((a) => a.zoomReset, "Reset zoom"),
  "voice.next-photo": (ctx) =>
    useGalleryStore.getState().photos.length > 1
      ? bridged((a) => a.nextPhoto, "Next photo")(ctx)
      : { ok: false, message: "There is only one photo" },
  "voice.prev-photo": (ctx) =>
    useGalleryStore.getState().photos.length > 1
      ? bridged((a) => a.prevPhoto, "Previous photo")(ctx)
      : { ok: false, message: "There is only one photo" },
  "voice.compare": bridged((a) => a.toggleCompare, "Compare"),
  "voice.go-offline": () => {
    const ui = useUIStore.getState();
    if (!ui.onlineFeaturesEnabled) return { ok: true, detail: "already off" };
    // The same lock Settings › Security and the New dialog apply.
    if (ui.aiComposerOpen) {
      return { ok: false, message: "Locked while the New dialog is writing an AI prompt" };
    }
    ui.setOnlineFeaturesEnabled(false);
    return { ok: true, detail: "AI tools and uploads are off" };
  },
  "voice.help": () => ({ ok: true, help: true }),
  "action.undo": (ctx, n) => repeat(ctx.actions?.undo, "Undo")(ctx, n),
  "action.redo": (ctx, n) => repeat(ctx.actions?.redo, "Redo")(ctx, n),
};

/** The ids that can run. registry.test.ts checks every sayable definition
 *  is here, and nothing here is without a definition. */
export const VOICE_COMMAND_IDS: readonly string[] = Object.keys(HANDLERS);

/** Run one typed command. The value is checked against the command's bounds
 *  AGAIN here (a saved phrase or a stale match must not carry a bad number
 *  in), and so is what the command requires. */
export function runVoiceCommand(id: string, value: number | undefined, ctx: VoiceRunContext): VoiceRunResult {
  const feature = voiceFeature(id);
  const handler = HANDLERS[id];
  if (!feature || !handler) return { ok: false, message: "That command isn't available" };
  if (!isVoiceValueValid(id, value)) return { ok: false, message: `${feature.label}: that value is out of range` };
  for (const need of feature.voice?.requires ?? []) {
    if (need === "ai" && !ctx.capability.aiCommands) {
      return { ok: false, message: "AI tools are off: they need Online features on" };
    }
    if (need === "online" && !useUIStore.getState().onlineFeaturesEnabled) {
      return { ok: false, message: `${feature.label} needs Online features on` };
    }
  }
  return handler(ctx, value);
}

/** What can be said right now, most useful first: the open tool's own
 *  commands, then the ones that always work, then the user's own phrases. */
export function voiceHelpExamples(custom: readonly VoiceCustomAlias[] = [], limit = 6): string[] {
  const out: string[] = [];
  if (brushOpen()) out.push(voiceExample(brushSizeVoice), voiceExample(brushOpacityVoice));
  out.push("Zoom in", "Undo twice");
  if (useGalleryStore.getState().photos.length > 1) out.push("Next photo");
  out.push("Open gallery");
  if (!brushOpen()) out.push("Brush");
  out.push("Compare changes", "Export");
  for (const a of custom.slice(0, 2)) out.unshift(a.phrase.charAt(0).toUpperCase() + a.phrase.slice(1));
  return out.slice(0, limit);
}
