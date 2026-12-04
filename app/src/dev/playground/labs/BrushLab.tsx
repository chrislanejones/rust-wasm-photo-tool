// Brush Lab: the real Paint panel (PaintSettings, with its sliders, scrub
// fields and the Stroke Stabilizer row) against a fixture's settings. Every
// change is logged as the field it would write, which is what the editor
// stores. Pixels are not here: what a setting PAINTS is the engine's job and
// is tested against the real engine (brush-color-exact.spec.ts and friends).
import { useState } from "react";
import { PaintSettings, PAINT_MODES } from "@/features/tools/settings/PaintSettings";
import type { PaintMode } from "@/features/tools/settings/PaintSettings";
import type { ToolSettings } from "@/lib/types";
import { BRUSH_FIXTURES } from "../fixtures";
import { PanelFrame } from "../shared";
import { settingsDiff, type LabProps } from "../model";

export function BrushLab({ fixture, log, width }: LabProps) {
  const [settings, setSettings] = useState<ToolSettings>(() => ({ ...BRUSH_FIXTURES[fixture] }));
  const [mode, setMode] = useState<PaintMode>(PAINT_MODES[0].id);
  return (
    <PanelFrame width={width}>
      <PaintSettings
        settings={settings}
        onChange={(next) => {
          for (const line of settingsDiff(settings, next)) log(`onChange ${line}`);
          setSettings(next);
        }}
        activeMode={mode}
        onModeChange={(m) => {
          log(`onModeChange ${mode} → ${m}`);
          setMode(m);
        }}
      />
    </PanelFrame>
  );
}
