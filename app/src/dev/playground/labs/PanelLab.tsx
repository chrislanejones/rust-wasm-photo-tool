// Panel Lab: real settings panels (and every scaffolded one, see
// discoveredPanels.ts) at the sidebar's width or a narrow one, in
// either theme, with the disabled state where the panel has one. For layout,
// spacing and control states; the panel's effect on a document is the
// editor's specs' business.
import { Suspense, useState } from "react";
import { PaintSettings, PAINT_MODES } from "@/features/tools/settings/PaintSettings";
import type { PaintMode } from "@/features/tools/settings/PaintSettings";
import { ShapesSettings } from "@/features/tools/settings/ShapeSettings";
import { PerspectiveSettings } from "@/features/tools/settings/PerspectiveSettings";
import type { ShapesMode } from "@/stores/useToolStore";
import type { ToolSettings } from "@/lib/types";
import { BRUSH_FIXTURES } from "../fixtures";
import { PanelFrame } from "../shared";
import { settingsDiff, type LabProps, type PanelName } from "../model";
import { DISCOVERED_PANELS } from "../discoveredPanels";

export function PanelLab({ fixture, log, width, disabled, panel }: LabProps & { panel: PanelName }) {
  const [settings, setSettings] = useState<ToolSettings>(() => ({ ...BRUSH_FIXTURES[fixture] }));
  const [paintMode, setPaintMode] = useState<PaintMode>(PAINT_MODES[0].id);
  const [shapesMode, setShapesMode] = useState<ShapesMode>("shapes");
  const onChange = (next: ToolSettings) => {
    for (const line of settingsDiff(settings, next)) log(`${panel} onChange ${line}`);
    setSettings(next);
  };
  return (
    <PanelFrame width={width}>
      {panel === "Paint" && (
        <PaintSettings
          settings={settings}
          onChange={onChange}
          activeMode={paintMode}
          onModeChange={(m) => {
            log(`Paint onModeChange ${paintMode} → ${m}`);
            setPaintMode(m);
          }}
        />
      )}
      {panel === "Shapes" && (
        <ShapesSettings
          settings={settings}
          onChange={onChange}
          activeMode={shapesMode}
          onModeChange={(m) => {
            log(`Shapes onModeChange ${shapesMode} → ${m}`);
            setShapesMode(m);
          }}
          onPlace={(cell) => log(`Shapes onPlace ${JSON.stringify(cell)}`)}
          canPlace={!disabled}
        />
      )}
      {panel === "Perspective" && <PerspectiveSettings disabled={disabled} />}
      {DISCOVERED_PANELS.filter((p) => p.label === panel).map(({ label, Component }) => (
        <Suspense key={label} fallback={<p className="text-xs text-text-secondary">Loading {label}…</p>}>
          <Component disabled={disabled} />
        </Suspense>
      ))}
    </PanelFrame>
  );
}
