// The preset rows of a compact paint panel, behind one named disclosure
// (UI Refinement Day 3, 12-09-2026).
//
// A compact panel draws its numeric settings as inline rows (`SizeSlider
// layout="inline"` in a `ControlCluster`), and an inline row draws no preset
// dots: its track keeps the presets' scale, and the value box takes any value
// in bounds. The presets themselves stay one Tab away here, each a named radio
// group, exactly as Day 1 moved Resize's Scale and Quality presets into
// "Method & presets" (docs/06.1 §12). Composition only: CollapsibleSection,
// ControlRow and PresetRow, no new primitive. Height-aware since Day 6: open
// by default in a comfortable panel, shut otherwise.
import type { ReactNode } from "react";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { ControlRow } from "@/components/ui/control-row";
import { PresetRow } from "@/components/ui/preset-row";
import type { PresetGlyphVariant } from "@/components/ui/preset-glyph";

export interface PresetRowSpec {
  /** The row's name; the radio group is "<label> presets". */
  label: string;
  presets: readonly number[];
  value: number;
  onChange: (v: number) => void;
  unit?: string;
  variant?: PresetGlyphVariant;
  /** `stroke` only: the shape's corner radius, so the glyph bends with it. */
  corner?: number;
  renderPreset?: (preset: number, index: number, isActive: boolean) => ReactNode;
}

export function PresetsDisclosure({
  label = "Presets",
  rows,
}: {
  label?: string;
  rows: readonly PresetRowSpec[];
}) {
  return (
    <CollapsibleSection
      label={label}
      density="compact"
      // Open by default only when the panel is comfortable (UI Refinement
      // Day 6): a tall body has room for the circles, and the fit check
      // (usePanelBudget) drops a panel that would then overflow back to
      // regular, where this is shut. A click is remembered for the session.
      autoOpen="comfortable"
      // No closed summary, as Placement has none: presets keep no state of
      // their own, and listing the rows wrapped the header onto two lines.
    >
      {rows.map((r) => (
        <ControlRow key={r.label} label={`${r.label} presets`}>
          <PresetRow
            label={r.label}
            presets={r.presets}
            value={r.value}
            onChange={r.onChange}
            unit={r.unit}
            variant={r.variant}
            corner={r.corner}
            renderPreset={r.renderPreset}
          />
        </ControlRow>
      ))}
    </CollapsibleSection>
  );
}
