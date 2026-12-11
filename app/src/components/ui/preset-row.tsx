// The row of quick values above a slider — Brush Size's four dots, Opacity's
// four fills. ONE component for every preset row in the app; it used to be
// inlined in SizeSlider as four raw buttons.
//
// Each preset draws a PresetGlyph (preset-glyph.tsx: the icon set, one
// component with a variant per property). The name of each option is still
// "<label> <preset><unit>" for a screen reader.
//
// A SELECT, so a radio group (UI_CONSISTENCY §7). Picking a preset is exactly
// one of N, and the ring on the matching one is a checked state that was
// never announced: a screen reader heard four unrelated "Opacity 25, button"s
// and no way to tell which was current. Now it is one Tab stop, arrows move
// and pick, and the matching preset is `aria-checked`. When the value sits
// between presets nothing is checked, and the first preset is the Tab stop
// (use-radio-group.ts).
import * as React from "react";
import { useRadioGroup } from "@/components/ui/use-radio-group";
import { cn } from "@/lib/utils";
import { PresetGlyph, type PresetGlyphVariant } from "@/components/ui/preset-glyph";

export interface PresetRowProps {
  /** The control's name: the group is "<label> presets", each option
   *  "<label> <preset><unit>". */
  label: string;
  presets: readonly number[];
  /** Each preset's place on the track under it, 0–100 (SizeSlider passes
   *  its stops' positions), so a circle sits over the value it sets. Without
   *  it the circles spread evenly (justify-between). */
  positions?: readonly number[];
  value: number;
  onChange: (v: number) => void;
  unit?: string;
  /** The glyph each preset draws (preset-glyph.tsx). */
  variant?: PresetGlyphVariant;
  /** `stroke` only: the shape's corner radius, px (see PresetGlyph). */
  corner?: number;
  /** Draw your own glyph per preset (Shapes, Stamps). */
  renderPreset?: (preset: number, index: number, isActive: boolean) => React.ReactNode;
  disabled?: boolean;
  "aria-describedby"?: string;
}

export function PresetRow({
  label,
  presets,
  positions,
  value,
  onChange,
  unit = "",
  variant = "dots",
  corner,
  renderPreset,
  disabled = false,
  "aria-describedby": describedBy,
}: PresetRowProps) {
  const ids = presets.map(String);
  const radio = useRadioGroup({
    ids,
    selected: presets.includes(value) ? String(value) : undefined,
    isDisabled: () => disabled,
    onSelect: (id) => onChange(Number(id)),
  });
  return (
    // Compact "dots above the track" row — tight 28px targets so it sits
    // close to a plain slider's height.
    <div
      {...radio.groupProps}
      aria-label={`${label} presets`}
      aria-describedby={describedBy}
      className={positions ? "relative h-7" : "flex items-center justify-between px-1"}
    >
      {presets.map((preset, i) => {
        const isActive = value === preset;
        return (
          <button
            key={preset}
            type="button"
            {...radio.itemProps(i)}
            onClick={() => onChange(preset)}
            disabled={disabled}
            aria-label={`${label} ${preset}${unit}`}
            // Over its stop: the thumb's center runs from 8px to 100% − 8px
            // (a 16px thumb), and the 28px circle stays inside the row.
            style={positions ? { left: `clamp(0px, calc(8px + (100% - 16px) * ${positions[i] / 100} - 14px), calc(100% - 28px))` } : undefined}
            className={cn(
              positions && "absolute top-0",
              "flex size-7 items-center justify-center rounded-full transition-all",
              "disabled:pointer-events-none disabled:opacity-40",
              isActive
                ? "ring-2 ring-theme-ring ring-offset-1 ring-offset-theme-sidebar"
                : "hover:bg-theme-muted",
            )}
          >
            {renderPreset ? (
              renderPreset(preset, i, isActive)
            ) : (
              <PresetGlyph variant={variant} preset={preset} index={i} corner={corner} />
            )}
          </button>
        );
      })}
    </div>
  );
}
