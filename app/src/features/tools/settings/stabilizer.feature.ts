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
import { t } from "@/lib/i18n";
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
  get label() { return t("tools.stabilizer"); },
  icon: StabilizerHighIcon,
  placement: {
    panel: {},
    contextMenu: { get label() { return t("tools.stabilizer.short"); } },
  },
  setting: {
    field: "paintStabilizer" satisfies keyof ToolSettings,
    options: [
      { id: "off", get label() { return t("tools.stabilizer.off"); }, icon: StabilizerOffIcon },
      { id: "low", get label() { return t("tools.stabilizer.low"); }, icon: StabilizerLowIcon },
      { id: "med", get label() { return t("tools.stabilizer.med"); }, icon: StabilizerMedIcon },
      { id: "high", get label() { return t("tools.stabilizer.high"); }, icon: StabilizerHighIcon },
    ] satisfies readonly FeatureOption<StabilizerLevel>[],
  },
});
