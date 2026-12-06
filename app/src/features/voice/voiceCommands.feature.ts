// The voice-only commands: things you can say that are not a palette entry.
// Each is metadata (features/registry/defineFeature.ts) and nothing else: the
// phrases, the number it takes and what it needs. What it DOES is the handler
// with the same id in voiceActions.ts, which calls the action the keyboard or
// the panel already calls.
//
// IDS ARE STABLE. A custom phrase a user saved (voiceAliases.ts) stores the
// id, so renaming one orphans it.
import { defineFeature, type FeatureDefinition } from "@/features/registry/defineFeature";
import { BRUSH_LIMITS } from "@/features/tools/settings/paintLimits";
import { redoFeature, undoFeature } from "@/features/history/undoRedo.feature";

export const brushSizeVoice = defineFeature({
  id: "voice.brush-size",
  label: "Brush size",
  placement: {},
  voice: {
    aliases: ["brush size {n}", "brush size to {n}", "set brush size {n}", "set brush size to {n}"],
    param: { unit: "px", ...BRUSH_LIMITS.size },
  },
});

export const brushOpacityVoice = defineFeature({
  id: "voice.brush-opacity",
  label: "Opacity",
  placement: {},
  voice: {
    aliases: ["opacity {n}", "opacity to {n}", "set opacity {n}", "set opacity to {n}", "brush opacity {n}"],
    param: { unit: "percent", ...BRUSH_LIMITS.opacity },
  },
});

export const brushHardnessVoice = defineFeature({
  id: "voice.brush-hardness",
  label: "Hardness",
  placement: {},
  voice: {
    aliases: ["hardness {n}", "hardness to {n}", "set hardness {n}", "set hardness to {n}", "brush hardness {n}"],
    param: { unit: "percent", ...BRUSH_LIMITS.hardness },
  },
});

export const zoomResetVoice = defineFeature({
  id: "voice.zoom-reset",
  label: "Reset zoom",
  placement: {},
  voice: {
    aliases: ["reset zoom", "zoom reset", "zoom to 100 percent", "zoom 100 percent", "actual size", "fit image", "zoom to fit", "fit to screen"],
  },
});

export const nextPhotoVoice = defineFeature({
  id: "voice.next-photo",
  label: "Next photo",
  placement: {},
  voice: { aliases: ["next photo", "next picture", "next image", "next", "go to next photo"] },
});

export const prevPhotoVoice = defineFeature({
  id: "voice.prev-photo",
  label: "Previous photo",
  placement: {},
  voice: { aliases: ["previous photo", "previous picture", "previous image", "previous", "go to previous photo"] },
});

export const compareVoice = defineFeature({
  id: "voice.compare",
  label: "Compare with original",
  placement: {},
  voice: { aliases: ["compare", "compare changes", "show original", "before and after", "show before"] },
});

export const goOfflineVoice = defineFeature({
  id: "voice.go-offline",
  label: "Online features off",
  placement: {},
  // Only ever OFF. Nothing said aloud turns online features or AI on.
  voice: {
    aliases: ["disable ai", "turn off ai", "ai off", "go offline", "turn off online features", "online features off", "disable online features"],
  },
});

export const helpVoice = defineFeature({
  id: "voice.help",
  label: "What can I say?",
  placement: {},
  voice: { aliases: ["what can i say", "help", "voice help", "what can i do", "commands", "show commands"] },
});

/** Every definition that can be said, in match order. */
export const VOICE_FEATURES: readonly FeatureDefinition[] = [
  brushSizeVoice,
  brushOpacityVoice,
  brushHardnessVoice,
  zoomResetVoice,
  nextPhotoVoice,
  prevPhotoVoice,
  compareVoice,
  goOfflineVoice,
  helpVoice,
  undoFeature,
  redoFeature,
];
