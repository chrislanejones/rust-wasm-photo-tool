// The upper, tile-specific settings of the five compact canvas menus.
//
// Every value here is the LIVE setting the sidebar panel shows — read from and
// written to the same store fields (useToolStore.toolSettings, and the stamp
// settings through AppShell's `handleStampSettingsChange`, which is also what
// pushes them to the engine). There is no second copy to drift, so the menu
// and the sidebar move together. Editing a setting writes the store only: no
// engine op, no history step.
//
// Ranges match the ones already enforced elsewhere — the sidebar sliders' own
// min/max and the Ctrl+] / Ctrl+[ clamps in AppShell — so the menu cannot set
// a value the panel could not.
import type { StampSettings, ToolSettings } from "@/lib/types";
import { useToolStore } from "@/stores/useToolStore";
import { MenuChoiceRow, MenuColorRow, MenuNumberRow } from "./menuControls";
import type { CompactTile } from "./resolveCanvasMenu";

const STABILIZER = [
  { id: "off", label: "Off" },
  { id: "low", label: "Low" },
  { id: "med", label: "Med" },
  { id: "high", label: "High" },
] as const;
type Stabilizer = ToolSettings["paintStabilizer"];

const BLUR_EFFECTS = [
  { id: "gaussian", label: "Blur" },
  { id: "pixelate", label: "Pixelate" },
  { id: "solid", label: "Solid" },
] as const;
type BlurMode = NonNullable<ToolSettings["blurMode"]>;

const PEN_FILL = [
  { id: "none", label: "None" },
  { id: "solid", label: "Solid" },
] as const;

function StabilizerChoice() {
  const value = useToolStore((s) => s.toolSettings.paintStabilizer) ?? "off";
  const setToolSettings = useToolStore((s) => s.setToolSettings);
  return (
    <MenuChoiceRow
      label="Stabilizer"
      options={STABILIZER}
      value={value}
      onChange={(v: Stabilizer) => setToolSettings((p) => ({ ...p, paintStabilizer: v }))}
    />
  );
}

export function TileSettings({
  tile,
  stampSettings,
  onStampSettingsChange,
}: {
  tile: CompactTile;
  stampSettings: StampSettings;
  onStampSettingsChange: (s: StampSettings) => void;
}) {
  const t = useToolStore((s) => s.toolSettings);
  const setToolSettings = useToolStore((s) => s.setToolSettings);
  const set = <K extends keyof ToolSettings>(k: K, v: ToolSettings[K]) =>
    setToolSettings((p) => ({ ...p, [k]: v }));

  switch (tile) {
    case "brush":
      return (
        <>
          <MenuColorRow label="Color" value={t.brushColor} onChange={(v) => set("brushColor", v)} />
          <MenuNumberRow label="Size" value={t.brushSize} min={1} max={50} unit="px" onChange={(v) => set("brushSize", v)} />
          <MenuNumberRow label="Opacity" value={t.brushOpacity} min={1} max={100} unit="%" onChange={(v) => set("brushOpacity", v)} />
          <MenuNumberRow label="Hardness" value={t.brushHardness} min={0} max={100} unit="%" onChange={(v) => set("brushHardness", v)} />
          <StabilizerChoice />
        </>
      );
    case "pen":
      return (
        <>
          <MenuColorRow label="Stroke color" value={t.strokeColor} onChange={(v) => set("strokeColor", v)} />
          <MenuNumberRow label="Stroke width" value={t.strokeWidth} min={1} max={40} unit="px" onChange={(v) => set("strokeWidth", v)} />
          <MenuChoiceRow
            label="Fill"
            options={PEN_FILL}
            value={t.fillMode === "none" ? "none" : "solid"}
            onChange={(v) => set("fillMode", v as ToolSettings["fillMode"])}
          />
          {t.fillMode !== "none" && (
            <MenuColorRow label="Fill color" value={t.fillColor} onChange={(v) => set("fillColor", v)} />
          )}
        </>
      );
    case "clone-stamp":
      return (
        <>
          <MenuNumberRow
            label="Size"
            value={stampSettings.brushSize}
            min={4}
            max={64}
            unit="px"
            onChange={(v) => onStampSettingsChange({ ...stampSettings, brushSize: v })}
          />
          <MenuNumberRow
            label="Opacity"
            value={Math.round(stampSettings.opacity * 100)}
            min={1}
            max={100}
            unit="%"
            onChange={(v) => onStampSettingsChange({ ...stampSettings, opacity: v / 100 })}
          />
          <MenuNumberRow
            label="Hardness"
            value={Math.round(stampSettings.hardness * 100)}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => onStampSettingsChange({ ...stampSettings, hardness: v / 100 })}
          />
        </>
      );
    case "blur-brush": {
      const mode: BlurMode = t.blurMode ?? "gaussian";
      return (
        <>
          <MenuNumberRow label="Size" value={t.blurSize} min={4} max={128} unit="px" onChange={(v) => set("blurSize", v)} />
          {/* The one mode-appropriate parameter, as the sidebar shows it. */}
          {mode === "gaussian" && (
            <MenuNumberRow label="Intensity" value={t.blurIntensity} min={1} max={20} unit="px" onChange={(v) => set("blurIntensity", v)} />
          )}
          {mode === "pixelate" && (
            <MenuNumberRow label="Block size" value={t.pixelSize ?? 16} min={4} max={64} unit="px" onChange={(v) => set("pixelSize", v)} />
          )}
          {mode === "solid" && (
            <MenuColorRow label="Color" value={t.redactColor ?? "#000000"} onChange={(v) => set("redactColor", v)} />
          )}
          <MenuChoiceRow label="Effect" options={BLUR_EFFECTS} value={mode} onChange={(v: BlurMode) => set("blurMode", v)} />
        </>
      );
    }
    case "eraser":
      return (
        <>
          <MenuNumberRow label="Size" value={t.eraserSize} min={1} max={100} unit="px" onChange={(v) => set("eraserSize", v)} />
          <MenuNumberRow label="Opacity" value={t.eraserOpacity} min={1} max={100} unit="%" onChange={(v) => set("eraserOpacity", v)} />
          <MenuNumberRow label="Hardness" value={t.eraserHardness} min={0} max={100} unit="%" onChange={(v) => set("eraserHardness", v)} />
          <StabilizerChoice />
        </>
      );
  }
}
