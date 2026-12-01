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
//   sloppiness outline  a ring, true → hand-drawn: it wobbles more with the
//                       value, and at the top its stroke overshoots where it
//                       began, like a quick pen loop. An outline, not a dot,
//                       because Sloppiness only ever moves the stroke.
//   numbers   (none)    the value printed, for a count (Points)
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

export type PresetGlyph = "dots" | "hardness" | "opacity" | "sloppiness" | "numbers";

/** The one size the hardness and opacity dots share: the largest size dot,
 *  so a row of them reads as "this brush", varying only in edge or fill. */
const GLYPH_DOT = 16;

/**
 * The sloppiness ring's outline, as an SVG path in a 16 × 16 box.
 *
 * `amount` 0–1. The radius wobbles by two fixed, out-of-phase waves (so every
 * preset is the same hand, just shakier) and, past halfway, the pen keeps
 * going a little past where it started, drifting outward, so the loop does
 * not quite close. 0 is a true circle. Deterministic: the same preset always
 * draws the same ring.
 */
function sloppyRingPath(amount: number): string {
  const a = Math.max(0, Math.min(1, amount));
  const R = 6;
  const C = 8;
  const overshoot = a > 0.5 ? (a - 0.5) * 2 * 0.9 : 0; // radians past the start
  const end = Math.PI * 2 + overshoot;
  const steps = 56;
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * end;
    // a^0.6, not a: at 16 px a linear wobble left 25 and 50 looking alike.
    const wobble = a ** 0.6 * 0.22 * (0.6 * Math.sin(3 * t + 0.7) + 0.4 * Math.sin(5 * t + 2.1));
    // The overshoot drifts outward, so the tail passes OUTSIDE the start.
    const drift = t > Math.PI * 2 ? ((t - Math.PI * 2) / 0.9) * 0.12 : 0;
    const r = R * (1 + wobble + drift);
    const x = C + r * Math.cos(t - Math.PI / 2);
    const y = C + r * Math.sin(t - Math.PI / 2);
    pts.push(`${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return pts.join("") + (a === 0 ? "Z" : "");
}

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
  if (variant === "sloppiness") {
    return (
      <svg aria-hidden width={GLYPH_DOT} height={GLYPH_DOT} viewBox="0 0 16 16" className="overflow-visible text-theme-foreground">
        <path
          d={sloppyRingPath(preset / 100)}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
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
