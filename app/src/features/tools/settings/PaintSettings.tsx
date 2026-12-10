import { useState } from "react";
import { Brush, Droplet, Droplets, Grid3x3, PenTool, Blend, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ToolSettings } from "@/lib/types";
import type { BrushMode } from "@/stores/useToolStore";
import { useToolStore } from "@/stores/useToolStore";
import { TEXT_COLORS } from "@/lib/colors";
import { isSmartEdgeEnabled } from "@/lib/smartEdge";
import { SizeSlider } from "@/components/ui/size-slider";
import { ColorSwatchGrid } from "@/components/ColorSwatchGrid";
import { ToolButton } from "@/components/ui/tool-button";
import { ControlRow } from "@/components/ui/control-row";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { StabilizerRow } from "./StabilizerRow";
import { PresetsDisclosure } from "./PresetsDisclosure";
import { ControlCluster } from "@/components/ui/tool-panel";
import { PAINT_LIMITS } from "./paintLimits";
import { Kbd } from "@/components/ui/kbd";
import { ToolModeToggle } from "@/components/ui/tool-mode-toggle";
import type { ToolMode } from "@/components/ui/tool-mode-toggle";
import { PANEL_SECTION } from "@/lib/styles";
import { shortcutLabel } from "@/lib/platform";

const BRUSH_SIZE_PRESETS = [4, 8, 16, 32] as const;
const OPACITY_PRESETS = [25, 50, 75, 100] as const;
const HARDNESS_PRESETS = [25, 50, 75, 100] as const;
const BLUR_SIZE_PRESETS = [8, 16, 32, 64] as const;
/** Blur Intensity, px — the slider keeps its 1–20 range (the last preset). */
const BLUR_INTENSITY_PRESETS = [1, 4, 10, 20] as const;
const PIXEL_SIZE_PRESETS = [8, 16, 32, 48] as const;

/** Solid redaction's icon: a filled square, the box it paints over. */
function SolidSquare({ className }: { className?: string }) {
  return <Square aria-hidden className={cn("fill-current", className)} />;
}

// Blur-brush modes — gaussian (soften), pixelate (mosaic), solid (redact).
// Stacked icon tiles, like the Shape picker (Chris, 12-02-2026).
const BLUR_MODES = [
  { id: "gaussian", label: "Blur", icon: Droplet },
  { id: "pixelate", label: "Pixelate", icon: Grid3x3 },
  { id: "solid", label: "Solid", icon: SolidSquare },
] as const;

const PEN_WIDTH_PRESETS = [2, 4, 8, 16] as const;

/** Paint's sub-mode union — the store (`useToolStore.BrushMode`) is the
 *  canonical definition; this alias keeps the panel's public prop names. */
export type PaintMode = BrushMode;

/** Paint's sub-modes for the shared ToolModeToggle (icon tiles + per-mode
 *  SectionHeader title/info). Also consumed by the tool registry
 *  (features/tools/toolModules.ts) as the Paint module's `modes`. */
export const PAINT_MODES: readonly ToolMode<PaintMode>[] = [
  {
    id: "paint",
    label: "Brush",
    icon: Brush,
    info: (
      <>
        Freehand-paints the active layer in the selected color.{" "}
        <Kbd>{shortcutLabel("Ctrl+]")}</Kbd>/<Kbd>{shortcutLabel("Ctrl+[")}</Kbd> grows/shrinks the brush.
        Stroke Stabilizer smooths shaky drags.
      </>
    ),
  },
  {
    id: "blur",
    label: "Blur Brush",
    icon: Droplets,
    info: (
      <>
        Softens (Blur), mosaics (Pixelate), or fully redacts
        (Solid) whatever you drag over on the active layer.{" "}
        <Kbd>{shortcutLabel("Ctrl+]")}</Kbd>/<Kbd>{shortcutLabel("Ctrl+[")}</Kbd> grows/shrinks the brush.
      </>
    ),
  },
  {
    id: "pen",
    label: "Pen",
    icon: PenTool,
    info: (
      <>
        Click to drop points, drag to pull Bézier handles. The ring on your
        first point shows the join: dashed while the path is open, solid blue
        when a click there would connect the ends — or once they are.{" "}
        <Kbd>Enter</Kbd> closes the path and keeps it selected, so Stroke and
        Background restyle it. <Kbd>Esc</Kbd> finishes it open and deselects,{" "}
        <Kbd>Backspace</Kbd> undoes a point.
      </>
    ),
  },
];
// Eraser moved out of Paint's toggle row (now Paint/Blur/Pen, 1×3) — the
// tool formerly at the "ai" slot is now "Eraser": PatchMatch/Magic Eraser +
// Background Removal + Object Removal (AISettings.tsx). The brush-eraser
// case below stays intact in the switch body — dormant, not deleted — in
// case any surviving code path (a shortcut, persisted store state) still
// sets mode to "erase"; it just no longer has a tile in this row.

interface PaintSettingsProps {
  settings: ToolSettings;
  onChange: (s: ToolSettings) => void;
  activeMode?: PaintMode;
  onModeChange?: (mode: PaintMode) => void;
}

export function PaintSettings({ settings, onChange, activeMode, onModeChange }: PaintSettingsProps) {
  const [internalMode, setInternalMode] = useState<PaintMode>("paint");
  const mode = activeMode ?? internalMode;

  // Smart Brush lives in the tool store (like the selection kind), not in
  // ToolSettings — it's a mode, not a brush dimension, and ToolSettings is a
  // persisted shape I'd rather not widen for a flagged-off feature.
  const smartEdge = isSmartEdgeEnabled();
  const smartBrush = useToolStore((s) => s.smartBrush);
  const setSmartBrush = useToolStore((s) => s.setSmartBrush);
  const smartBrushStrength = useToolStore((s) => s.smartBrushStrength);
  const setSmartBrushStrength = useToolStore((s) => s.setSmartBrushStrength);

  const handleModeChange = (m: PaintMode) => {
    setInternalMode(m);
    onModeChange?.(m);
  };

  return (
    <ToolModeToggle
      modes={PAINT_MODES}
      columns={3}
      activeMode={mode}
      onModeChange={handleModeChange}
      // Compact (UI Refinement Day 3, 12-09-2026): inline rows in one
      // cluster, the preset dots one disclosure away (docs/06.1 §12.10).
      // Adaptive (Day 6): compact in a short window, stacked rows taller.
      density="adaptive"
    >
      {(m) => {
        switch (m) {
          case "paint":
            return (
              <>
                {/* Color first (ADR-107, Chris 11-23-2026): the palette is the
                    panel's first row, then Brush Size. */}
                <ColorSwatchGrid
                  colors={TEXT_COLORS}
                  transparent={false}
                  value={settings.brushColor}
                  // The brush's own Opacity (1–100), the same value as the slider below.
                  opacity={{ value: settings.brushOpacity, onChange: (v) => onChange({ ...settings, brushOpacity: Math.max(1, v) }) }}
                  onChange={(color) => onChange({ ...settings, brushColor: color })}
                />

                {/* Size, Opacity, Hardness: inline rows, one cluster. The
                    value box is the shared scrub field with the canvas
                    menu's bounds; the track keeps the presets' scale. */}
                <ControlCluster>
                  <SizeSlider
                    layout="inline"
                    label="Brush Size"
                    value={settings.brushSize}
                    min={PAINT_LIMITS.brushSize.min}
                    max={PAINT_LIMITS.brushSize.max}
                    onChange={(v) => onChange({ ...settings, brushSize: v })}
                    presets={BRUSH_SIZE_PRESETS}
                  />
                  {/* The same 1–100 the canvas menu and Alt shortcuts allow. */}
                  <SizeSlider
                    layout="inline"
                    label="Opacity"
                    value={settings.brushOpacity}
                    min={PAINT_LIMITS.brushOpacity.min}
                    max={PAINT_LIMITS.brushOpacity.max}
                    onChange={(v) => onChange({ ...settings, brushOpacity: v })}
                    presets={OPACITY_PRESETS}
                    unit="%"
                  />
                  {/* Edge softness of the dab (100% = crisp). */}
                  <SizeSlider
                    layout="inline"
                    label="Hardness"
                    value={settings.brushHardness}
                    min={0}
                    max={100}
                    onChange={(v) => onChange({ ...settings, brushHardness: v })}
                    presets={HARDNESS_PRESETS}
                    unit="%"
                  />
                </ControlCluster>

                {/* ── Smart Brush (behind ih_smart_edge; see lib/smartEdge.ts) ──
                    The second consumer of the edge core that already powers the
                    edge-aware wand: the stroke is walled in by strong edges, so
                    it can't bleed across an object's outline. Absent entirely
                    when the switch is off — with it off the engine takes its
                    original brush path and paints byte-for-byte what it did
                    before. */}
                {smartEdge && (
                  <div className={PANEL_SECTION}>
                    <ToolButton
                      active={smartBrush}
                      // An independent on/off, so a TOGGLE (UI_CONSISTENCY §7):
                      // the lit tile was never announced as on.
                      aria-pressed={smartBrush}
                      onClick={() => setSmartBrush(!smartBrush)}
                      className="w-full"
                      title="Stop the brush bleeding across object edges"
                    >
                      <Blend />{" "}
                      {smartBrush ? "Smart Brush: on" : "Smart Brush"}
                    </ToolButton>
                    <p className="px-0.5 text-2xs leading-relaxed text-theme-muted-foreground">
                      The stroke stops at strong edges instead of spilling across
                      them — same edge detection the Edge-aware wand uses.
                    </p>
                    {smartBrush && (
                      <SizeSlider
                        label="Edge strength"
                        value={smartBrushStrength}
                        min={10}
                        max={255}
                        onChange={setSmartBrushStrength}
                      />
                    )}
                  </div>
                )}

                {/* Layer-mask painting used to render its Hide/Reveal
                    controls here, because entering mask edit switched the
                    app to this panel. Since 09-24-2026 the mask brush lives
                    entirely in the Layers panel's Layer Mask section —
                    strokes, value, size and feather — and `maskEditing`
                    can no longer be on while the Paint brush is. */}

                {/* Stroke Stabilizer — pulled-string "lazy mouse" smoothing. Off
                    by default, a set-once preference rather than a per-stroke
                    dial — and shown in the panel, not collapsed (#283), so ON
                    is never hidden. The level table lives in StabilizerRow,
                    the single copy. */}
                <StabilizerRow
                  compact
                  value={settings.paintStabilizer}
                  onChange={(paintStabilizer) => onChange({ ...settings, paintStabilizer })}
                />

                <PresetsDisclosure
                  label="Brush presets"
                  rows={[
                    { label: "Brush Size", presets: BRUSH_SIZE_PRESETS, value: settings.brushSize, onChange: (v) => onChange({ ...settings, brushSize: v }) },
                    { label: "Opacity", presets: OPACITY_PRESETS, value: settings.brushOpacity, onChange: (v) => onChange({ ...settings, brushOpacity: v }), unit: "%", variant: "opacity" },
                    { label: "Hardness", presets: HARDNESS_PRESETS, value: settings.brushHardness, onChange: (v) => onChange({ ...settings, brushHardness: v }), unit: "%", variant: "hardness" },
                  ]}
                />
              </>
            );

          case "blur":
            return (
              <>
                {/* Mode: Gaussian blur / Pixelate / Solid redaction */}
                <ToolButtonGroup
                  aria-label="Blur mode"
                  stacked
                  compact
                  columns={3}
                  options={BLUR_MODES}
                  value={settings.blurMode ?? "gaussian"}
                  onChange={(id) =>
                    onChange({ ...settings, blurMode: id as ToolSettings["blurMode"] })
                  }
                />

                {/* Brush footprint (every mode), then the mode's own amount. */}
                <ControlCluster>
                  <SizeSlider
                    layout="inline"
                    label="Brush Size"
                    value={settings.blurSize}
                    min={PAINT_LIMITS.blurSize.min}
                    max={PAINT_LIMITS.blurSize.max}
                    onChange={(v) => onChange({ ...settings, blurSize: v })}
                    presets={BLUR_SIZE_PRESETS}
                  />
                  {(settings.blurMode ?? "gaussian") === "gaussian" && (
                    <SizeSlider
                      layout="inline"
                      label="Blur Intensity"
                      value={settings.blurIntensity}
                      onChange={(v) => onChange({ ...settings, blurIntensity: v })}
                      presets={BLUR_INTENSITY_PRESETS}
                      unit="px"
                    />
                  )}
                  {settings.blurMode === "pixelate" && (
                    <SizeSlider
                      layout="inline"
                      label="Block Size"
                      value={settings.pixelSize ?? 16}
                      onChange={(v) => onChange({ ...settings, pixelSize: v })}
                      min={4}
                      max={64}
                      unit="px"
                      presets={PIXEL_SIZE_PRESETS}
                    />
                  )}
                </ControlCluster>

                {settings.blurMode === "solid" && (
                  <ColorSwatchGrid
                    colors={TEXT_COLORS}
                    transparent={false}
                    value={settings.redactColor ?? "#000000"}
                    onChange={(color) => onChange({ ...settings, redactColor: color })}
                  />
                )}

                {/* Applies to all three blur modes — it leashes the STROKE,
                    not the effect, so blur, pixelate and redact all steady
                    the same way. Same field the Paint brush and Eraser read:
                    one dial, on everywhere. Last, and visible, as in Paint. */}
                <StabilizerRow
                  compact
                  value={settings.paintStabilizer}
                  onChange={(paintStabilizer) => onChange({ ...settings, paintStabilizer })}
                />

                <PresetsDisclosure
                  label="Brush presets"
                  rows={[
                    { label: "Brush Size", presets: BLUR_SIZE_PRESETS, value: settings.blurSize, onChange: (v) => onChange({ ...settings, blurSize: v }), variant: "soft-dots" },
                    ...((settings.blurMode ?? "gaussian") === "gaussian"
                      ? [{ label: "Blur Intensity", presets: BLUR_INTENSITY_PRESETS, value: settings.blurIntensity, onChange: (v: number) => onChange({ ...settings, blurIntensity: v }), unit: "px", variant: "blur" as const }]
                      : []),
                    ...(settings.blurMode === "pixelate"
                      ? [{ label: "Block Size", presets: PIXEL_SIZE_PRESETS, value: settings.pixelSize ?? 16, onChange: (v: number) => onChange({ ...settings, pixelSize: v }), unit: "px" }]
                      : []),
                  ]}
                />
              </>
            );

          case "pen":
            return (
              <>
                <ColorSwatchGrid
                  colors={TEXT_COLORS}
                  transparent={false}
                  value={settings.strokeColor}
                  // The pen line's opacity, in the color (op log v18).
                  opacity
                  onChange={(color) => onChange({ ...settings, strokeColor: color })}
                />

                <ControlCluster>
                  <SizeSlider
                    layout="inline"
                    label="Stroke Width"
                    value={settings.strokeWidth}
                    min={1}
                    max={40}
                    onChange={(v) => onChange({ ...settings, strokeWidth: v })}
                    presets={PEN_WIDTH_PRESETS}
                  />
                </ControlCluster>

                {/* Background — fills the closed path's interior (under the
                    stroke). Two choices sit open, no dropdown (Chris,
                    12-01-2026: "none | solid does not need a dropdown"). */}
                <ControlRow label="Background">
                  {({ labelId }) => (
                    <ToolButtonGroup
                      aria-labelledby={labelId}
                      options={[
                        { id: "none", label: "None" },
                        { id: "solid", label: "Solid" },
                      ]}
                      value={settings.fillMode === "none" ? "none" : "solid"}
                      onChange={(id) =>
                        onChange({ ...settings, fillMode: id as ToolSettings["fillMode"] })
                      }
                    />
                  )}
                </ControlRow>
                {settings.fillMode !== "none" && (
                  <ColorSwatchGrid
                    label="Background Color"
                    colors={TEXT_COLORS}
                    value={settings.fillColor}
                    opacity
                    onChange={(color) => onChange({ ...settings, fillColor: color })}
                  />
                )}

                {/* The pen was already stabilized (PenOverlay leashes anchor
                    moves and handle pulls off this same field) but had no
                    control here, so the only way to set it was from another
                    tool. Last and visible, as in Paint and Blur. */}
                <StabilizerRow
                  compact
                  value={settings.paintStabilizer}
                  onChange={(paintStabilizer) => onChange({ ...settings, paintStabilizer })}
                />

                <PresetsDisclosure
                  label="Stroke presets"
                  rows={[
                    { label: "Stroke Width", presets: PEN_WIDTH_PRESETS, value: settings.strokeWidth, onChange: (v) => onChange({ ...settings, strokeWidth: v }), variant: "stroke" },
                  ]}
                />
              </>
            );

        }
      }}
    </ToolModeToggle>
  );
}
