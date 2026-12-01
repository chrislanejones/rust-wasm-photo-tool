// The row of quick values above a slider — Brush Size's four dots, Opacity's
// four fills. ONE component for every preset row in the app; it used to be
// inlined in SizeSlider as four raw buttons.
//
// THE ICON SET (Chris, 12-01-2026: "Hardness 25 50 75 100 — what is this
// again? … look at blur brush size … maybe come up with an iconography set").
// A row of bare numbers says nothing the value beside the label doesn't
// already say, and it doesn't say WHAT the number is. Each glyph draws the
// property itself, so the row reads at a glance, and only the property that
// varies changes along it:
//
//   dots      size      •  ●  ⬤        grows — Brush Size, Eraser Size
//   hardness  edge      the same dot, its edge feathered → crisp
//   opacity   fill      the same dot, its fill faint → solid
//   numbers   (none)    the value printed, for a count (Points) or a
//                       quantity with no picture (Sloppiness)
//
// `blurredDots` is the blur brush's soft footprint on the `dots` glyph.
// The name of each option is still "<label> <preset><unit>" for a screen reader.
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

export type PresetGlyph = "dots" | "hardness" | "opacity" | "numbers";

/** The one size the hardness and opacity dots share: the largest size dot,
 *  so a row of them reads as "this brush", varying only in edge or fill. */
const GLYPH_DOT = 12;

/** One preset's picture, by the row's glyph. */
function PresetGlyphMark({ variant, preset, index, blurred }: { variant: PresetGlyph; preset: number; index: number; blurred: boolean }) {
  if (variant === "numbers") {
    return <span className="font-mono text-xs text-theme-foreground">{preset}</span>;
  }
  if (variant === "hardness") {
    // Solid out to `preset`% of the radius, then a feather to nothing at the
    // edge. 100 is a crisp disc; 0 is all feather. Never less than a 10%
    // core, or a 0 preset draws a smudge too faint to see on the sidebar.
    const core = Math.max(10, Math.min(100, preset));
    return (
      <span
        aria-hidden
        className="rounded-full"
        style={{
          width: GLYPH_DOT,
          height: GLYPH_DOT,
          background:
            core >= 100
              ? "var(--color-theme-foreground)"
              : `radial-gradient(circle closest-side, var(--color-theme-foreground) ${core}%, transparent 100%)`,
        }}
      />
    );
  }
  if (variant === "opacity") {
    // A faint outline keeps the low end findable: a 25% fill alone sits close
    // to the panel colour.
    return (
      <span
        aria-hidden
        className="rounded-full border border-theme-foreground/40"
        style={{ width: GLYPH_DOT, height: GLYPH_DOT }}
      >
        <span
          className="block size-full rounded-full bg-theme-foreground"
          style={{ opacity: Math.max(0, Math.min(100, preset)) / 100 }}
        />
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className="rounded-full bg-theme-foreground"
      // Computed per index (4, 6, 8, 10px), so a style and not a
      // class: four arbitrary-value utilities would be the drift.
      style={{
        width: 4 + index * 2,
        height: 4 + index * 2,
        ...(blurred ? { opacity: 0.5, filter: "blur(1.5px)" } : {}),
      }}
    />
  );
}

export interface PresetRowProps {
  /** The control's name: the group is "<label> presets", each option
   *  "<label> <preset><unit>". */
  label: string;
  presets: readonly number[];
  value: number;
  onChange: (v: number) => void;
  unit?: string;
  /** The glyph each preset draws (see the icon set above). */
  variant?: PresetGlyph;
  /** Soft, half-opacity dots — the blur brush's footprint. */
  blurredDots?: boolean;
  /** Draw your own glyph per preset (Shapes, Stamps). */
  renderPreset?: (preset: number, index: number, isActive: boolean) => React.ReactNode;
  disabled?: boolean;
  "aria-describedby"?: string;
}

export function PresetRow({
  label,
  presets,
  value,
  onChange,
  unit = "",
  variant = "dots",
  blurredDots = false,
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
      className="flex items-center justify-between px-1"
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
            className={cn(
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
              <PresetGlyphMark variant={variant} preset={preset} index={i} blurred={blurredDots} />
            )}
          </button>
        );
      })}
    </div>
  );
}
