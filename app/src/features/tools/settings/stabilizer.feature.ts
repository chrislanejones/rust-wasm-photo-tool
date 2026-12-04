// The Stroke Stabilizer: a setting, not a command. One leash strength shared
// by every stroke tool (Brush, Blur, Eraser, Stamp, Pen), read and written as
// `toolSettings.paintStabilizer`.
//
// Shown in two places, both reading this definition:
//   - the Tools panel row (StabilizerRow, labelled "Stroke Stabilizer", with
//     the level icons);
//   - the compact canvas menu's tile settings (tileSettings.tsx, labelled
//     "Stabilizer" to fit the narrower row, text only).
// Until Night 2 the menu kept its own copy of the level table.
import type { ToolSettings } from "@/lib/types";
import { defineFeature, type FeatureOption } from "@/features/registry/defineFeature";
import {
  StabilizerHighIcon,
  StabilizerLowIcon,
  StabilizerMedIcon,
  StabilizerOffIcon,
} from "./stabilizerIcons";

export type StabilizerLevel = ToolSettings["paintStabilizer"];

export const stabilizerFeature = defineFeature({
  id: "setting.paint-stabilizer",
  label: "Stroke Stabilizer",
  icon: StabilizerHighIcon,
  placement: {
    panel: {},
    contextMenu: { label: "Stabilizer" },
  },
  setting: {
    field: "paintStabilizer" satisfies keyof ToolSettings,
    options: [
      { id: "off", label: "Off", icon: StabilizerOffIcon },
      { id: "low", label: "Low", icon: StabilizerLowIcon },
      { id: "med", label: "Med", icon: StabilizerMedIcon },
      { id: "high", label: "High", icon: StabilizerHighIcon },
    ] satisfies readonly FeatureOption<StabilizerLevel>[],
  },
});
