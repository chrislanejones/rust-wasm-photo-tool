// The canonical slider row: a `ControlRow` (label left, value right) around an
// optional `PresetRow` and a range input.
//
// Lived in `components/` until Night 3 with 14 importers — ranked by
// importers it would have been the fifth primitive in `ui/`, so the folder
// was lying about what a primitive is (UI_INVENTORY Finding 5).
//
// WHAT THE RANGE ANNOUNCES. With presets, the input's own value is a TRACK
// POSITION (0–100, each preset an equal segment), not the setting: a Brush
// Size of 20 sits at position 67. A screen reader read "67". `aria-valuetext`
// now carries the same text the value slot shows, so what is heard is what
// is seen.
//
// INLINE (UI Refinement Day 1, 12-09-2026). `layout="inline"` is the compact
// row: label | track | value on one line (ControlRow's inline layout), the
// value ALWAYS the shared ScrubNumberField (drag it, or click and type) in a
// fixed-width box, so 7 and -100 and 100% take the same room and the track
// never shifts.
//
// PRESETS (12-10-2026). Whether the preset row is drawn is ONE rule for the
// whole app, `usePresetsShown` (components/ui/panel-density.tsx): above the
// track in a tall Tools panel (comfortable), gone in a regular or compact
// one, and by layout outside the Tools card (stacked keeps them, inline does
// not). While drawn, the circles span the line end to end and the thumb sits
// under the one it matches (trackStops below). The input is never remounted.
//
// `valueScale` is the adapter for a setting held as a scaled integer: Levels'
// Midtones is gamma ×100 (an integer slider, 10–500) shown as 0.10–5.00. The
// field works in the shown units (step 0.01, two decimals) and hands back
// `Math.round(n × valueScale)`, so a typed 1.15 is exactly 115 and a 115 is
// exactly "1.15" — no drift either way.
import { formatNumber, useT } from "@/lib/i18n";
import { strokeDown } from "@/lib/strokeGate";
import { useId, useRef, useState, type ReactNode } from "react";
import { ControlRow, type ControlRowProps } from "@/components/ui/control-row";
import { PresetRow } from "@/components/ui/preset-row";
import type { PresetGlyphVariant } from "@/components/ui/preset-glyph";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ScrubNumberField, type ScrubNumberFieldProps } from "@/components/ui/scrub-number-field";
import { usePresetsShown } from "@/components/ui/panel-density";

// THE TRACK'S STOPS. A preset track is piecewise: each stop gets an equal
// segment, so the common values get useful travel (Brush Size 4 · 8 · 16 · 32
// is not crushed into the first tenth of a 1–200 line). The stops are the
// presets PLUS the legal ends (`min`, `max`) when they lie past the first or
// last preset (12-10-2026): Quality's presets are 50 · 70 · 80 · 90, its
// range 10–100, and a track that stopped at 50 and 90 could not be dragged to
// a value the box takes.
//
// WHILE THE CIRCLES ARE DRAWN (12-11-2026, owner) the stops are the presets
// alone: the first circle sits at the very start of the line and the last at
// its very end, evenly spaced, and the thumb lands exactly under the circle
// it matches. A value past the first or last preset is typed or scrubbed in
// the number box, and the thumb rests at that end. Without the circles (a
// regular or compact panel) the legal ends are back on the track, so the
// whole range drags.
function trackStops(presets: readonly number[], min: number, max: number, drawn: boolean): number[] {
  const inRange = Array.from(new Set(presets)).filter((v) => v >= min && v <= max);
  if (drawn && inRange.length >= 2) return inRange.sort((a, b) => a - b);
  return Array.from(new Set([min, ...inRange, max])).sort((a, b) => a - b);
}

/** Track resolution: positions 0–TRACK_STEPS. Finer than 0–100 so a long
 *  last segment (Batch Size's 2048 → 16384) still moves in usable steps. */
const TRACK_STEPS = 1000;

function valueToPos(val: number, presets: readonly number[]): number {
  const n = presets.length;
  if (val <= presets[0]) return 0;
  if (val >= presets[n - 1]) return 100;
  for (let i = 0; i < n - 1; i++) {
    if (val <= presets[i + 1]) {
      const segStart = (i / (n - 1)) * 100;
      const segEnd = ((i + 1) / (n - 1)) * 100;
      const t = (val - presets[i]) / (presets[i + 1] - presets[i]);
      return segStart + t * (segEnd - segStart);
    }
  }
  return 100;
}

function posToValue(pos: number, presets: readonly number[]): number {
  const n = presets.length;
  const segSize = 100 / (n - 1);
  if (pos <= 0) return presets[0];
  if (pos >= 100) return presets[n - 1];
  const segIdx = Math.min(Math.floor(pos / segSize), n - 2);
  const t = (pos - segIdx * segSize) / segSize;
  return Math.round(presets[segIdx] + t * (presets[segIdx + 1] - presets[segIdx]));
}

interface CommonProps {
  label: string;
  /** Renders a lightbulb info tooltip immediately after the label text (not
   *  pushed to the far right, since that side already shows the live value). */
  labelInfo?: ReactNode;
  value: number;
  onChange: (v: number) => void;
  unit?: string;
  valueDisplay?: string;
  disabled?: boolean;
  /** Why the slider is disabled — visible under it, and its description.
   *  Pass it only while `disabled` is true. */
  reason?: ReactNode;
  onCommit?: (v: number) => void;
  /** The value box's baseline hooks (ScrubNumberField `onBaseline` /
   *  `onRestore`), for a value that stands for more than itself: Scale. */
  restoreBaseline?: Pick<ScrubNumberFieldProps, "onBaseline" | "onRestore">;
  /** Per-photo values only: the edited dot + reset (see ControlRow). */
  edited?: ControlRowProps["edited"];
  /** A one-click icon between the reset arrow and the value (see ControlRow). */
  action?: ControlRowProps["action"];
  /** Hover text on the value — how to reach the row's Alt form, said where
   *  the eye already is instead of in a lightbulb (Chris, 11-25-2026). */
  valueHint?: string;
  /** The value slot is the shared ScrubNumberField (Night 5) instead of
   *  text: drag it sideways or click to type — the same field the canvas
   *  menu uses, bounded by `min`/`max` (or the presets' ends). Opt-in, and
   *  ignored while `valueDisplay` replaces the number ("Mixed"). */
  editableValue?: boolean;
  /** `stacked` (default): label and value over the presets and track.
   *  `inline`: label | track | value box on one line; put it in a
   *  `ControlCluster`. The value is the editable field. Presets follow the
   *  one rule (`usePresetsShown`), in either layout. */
  layout?: "stacked" | "inline";
  /** The value is held ×valueScale (an integer) and shown divided by it with
   *  log10(valueScale) decimals: gamma 115 shows, types and announces 1.15. */
  valueScale?: number;
  /** What the range announces instead of the number, e.g. "Keep" for a
   *  batch width at 0. The number box still shows the number. */
  valueText?: string;
  /** Inline only: a 64px value box instead of 48px, for a value of four or
   *  five digits beside its unit ("4096px", a batch width up to 16384). Give
   *  it to a row alone in its cluster: the box decides the value column. */
  wideValue?: boolean;
  /** The range's accessible name when the visible label leans on its
   *  section for context: Layers › Color Overlay shows "Strength" and names
   *  the range "Color overlay strength" (and its box "… value"). Default:
   *  the label. */
  name?: string;
  className?: string;
}

interface PlainSliderProps extends CommonProps {
  variant?: "slider";
  min: number;
  max: number;
  step?: number;
  presets?: undefined;
}

interface DotsSliderProps extends CommonProps {
  /** The preset glyph (components/ui/preset-glyph.tsx has the icon set). */
  variant?: PresetGlyphVariant;
  presets: readonly number[];
  min?: number;
  max?: number;
  /** `stroke` only: the shape's corner radius, px — the glyph bends with it. */
  corner?: number;
  renderPreset?: (preset: number, index: number, isActive: boolean) => ReactNode;
  /** Shown IN PLACE of the preset row, the track keeping the presets' scale —
   *  a row's alternate form while Alt is held (Corner Radius's corners). */
  presetsSlot?: ReactNode;
  /** False: the caller draws these quick values itself (Resize & Compress's
   *  grid), so this row never does. The track is the no-circles one, legal
   *  ends included, and the input stays the same element. */
  presetRow?: boolean;
}

type SizeSliderProps = PlainSliderProps | DotsSliderProps;

export function SizeSlider(props: SizeSliderProps) {
  const { label, labelInfo, value, onChange, unit = "", valueDisplay, disabled, reason, onCommit, restoreBaseline, edited, action, valueHint, layout = "stacked", valueScale, name, className } = props;
  const t = useT();
  const rangeName = name ?? label;
  const inline = layout === "inline";
  const presetsShown = usePresetsShown(layout);
  // A preset that has focus when the rule hides the row (see preset-track).
  const [presetFocus, setPresetFocus] = useState(false);
  const valueText = props.valueText;
  const editableValue = props.editableValue || inline;
  const scale = valueScale && valueScale > 1 ? valueScale : 1;
  const decimals = scale > 1 ? Math.round(Math.log10(scale)) : undefined;
  const toField = (v: number) => v / scale;
  const fromField = (n: number) => Math.round(n * scale);
  const display = valueDisplay ?? `${decimals != null ? formatNumber(toField(value), { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: false }) : value}${unit}`;
  const fieldMin = props.min ?? (props.presets ? props.presets[0] : 0);
  const fieldMax = props.max ?? (props.presets ? props.presets[props.presets.length - 1] : 100);
  const shownValue = editableValue && valueDisplay === undefined ? (
    <ScrubNumberField
      size="sm"
      value={toField(value)}
      min={toField(fieldMin)}
      max={toField(fieldMax)}
      step={(props.presets ? 1 : (props.step ?? 1)) / scale}
      decimals={decimals}
      unit={unit}
      onChange={scale > 1 ? (n) => onChange(fromField(n)) : onChange}
      onCommit={onCommit && scale > 1 ? (n) => onCommit(fromField(n)) : onCommit}
      onBaseline={restoreBaseline?.onBaseline}
      onRestore={restoreBaseline?.onRestore}
      disabled={disabled}
      aria-label={t("commands.ui.value", { label: rangeName })}
      // Inline: a fixed box with no ↔ slot — 48px holds "-100", "100%" and
      // "5.00" at text-2xs mono, and the same width on every row is what
      // lines the tracks up (ControlCluster).
      glyph={!inline}
      className={inline ? (props.wideValue ? "w-16" : "w-12") : "w-20"}
    />
  ) : valueHint ? (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={-1} className="cursor-help">{display}</span>
      </TooltipTrigger>
      <TooltipContent side="left" className="max-w-56 text-2xs leading-relaxed">
        {valueHint}
      </TooltipContent>
    </Tooltip>
  ) : display;
  const keyboardValue = useRef<number | null>(null);
  // The hint is hover text on the value, which a keyboard can't reach: the
  // range reads it as its description instead (Corner Radius's Alt form).
  const hintId = useId();
  const describe = (reasonId?: string) =>
    [reasonId, valueHint ? hintId : undefined].filter(Boolean).join(" ") || undefined;
  const hint = valueHint ? <span id={hintId} className="sr-only">{valueHint}</span> : null;

  // A slider drag counts as a stroke for the autosave gate (lib/strokeGate):
  // releasing Quality records a history step, and the save it woke held the
  // engine ~1.6 s on a 12 MP photo — right while the panel re-measured. The
  // gate closes on the window pointerup CanvasArea already listens for, and
  // autosave then waits for 2.5 s of quiet, the same as after a brush stroke.
  const markAdjusting = onCommit ? () => strokeDown() : undefined;

  // Arrow keys on a PRESET track: native arrows step the track position,
  // which can round back to the same setting, so step the actual value.
  const stepByKey = (e: React.KeyboardEvent<HTMLInputElement>, lo: number, hi: number) => {
    const delta = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1
      : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    if (disabled) return;
    const next = Math.max(lo, Math.min(hi, value + delta));
    if (next === value) return;
    keyboardValue.current = next;
    onChange(next);
  };
  const commitKeyStep = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!["ArrowRight", "ArrowUp", "ArrowLeft", "ArrowDown"].includes(e.key)) return;
    const next = keyboardValue.current;
    keyboardValue.current = null;
    if (!disabled && next !== null) onCommit?.(next);
  };

  const onPointerUp = onCommit
    ? (e: React.PointerEvent<HTMLInputElement>) =>
        onCommit(Number((e.target as HTMLInputElement).value))
    : undefined;

  return (
    <ControlRow label={label} info={labelInfo} value={shownValue} reason={reason} edited={edited} action={action} layout={layout} className={className}>
      {({ reasonId }) => {
        if (props.presets) {
          // ONE branch for both layouts: the preset row (when the rule says
          // so, or the Alt form in its place) over the track, which keeps the
          // presets' scale. The row is a sibling slot BEFORE the input, so
          // the input stays the same element when the circles come and go.
          const { presets, corner, renderPreset, variant = "dots", presetsSlot, presetRow = true } = props;
          const rowDrawn = presetRow && presetsSlot == null && (presetsShown || presetFocus);
          const stops = trackStops(presets, fieldMin, fieldMax, rowDrawn);
          return (
            <>
            {hint}
            <div
              data-slot="preset-track"
              className="w-full space-y-1.5"
              // A focused preset is not pulled out from under the keyboard
              // when the panel turns compact: it stays until focus leaves it
              // (onBlur below), then the rule applies. Only the ORDINARY row
              // counts: focus in the alternate form (presetsSlot) or on the
              // track clears it, so closing the alternate form at compact
              // (its tile unmounts without a blur; focus goes to the track)
              // brings back no presets.
              onFocus={(e) => {
                setPresetFocus(presetsSlot == null && e.target !== e.currentTarget.lastElementChild);
              }}
              onBlur={(e) => {
                const next = e.relatedTarget as Node | null;
                const row = e.currentTarget.firstElementChild;
                if (!next || !row || row === e.currentTarget.lastElementChild || !row.contains(next)) setPresetFocus(false);
              }}
            >
              {/* The ALTERNATE FORM (presetsSlot, e.g. Corner Radius's
                  corners while Alt is held or pinned) is an editing mode, not
                  a shortcut: it shows at every density. Only the ordinary
                  preset row follows the presets rule. */}
              {presetsSlot ?? (rowDrawn && <PresetRow
                label={label}
                presets={presets}
                value={value}
                onChange={onChange}
                unit={unit}
                variant={variant}
                corner={corner}
                renderPreset={renderPreset}
                disabled={disabled}
                aria-describedby={reasonId}
              />)}
              <input
                type="range"
                aria-label={rangeName}
                aria-valuetext={valueText ?? display}
                aria-describedby={describe(reasonId)}
                min={0}
                max={TRACK_STEPS}
                step={1}
                value={Math.round((valueToPos(value, stops) / 100) * TRACK_STEPS)}
                disabled={disabled}
                onChange={(e) => onChange(posToValue((Number(e.target.value) / TRACK_STEPS) * 100, stops))}
                // The arrows step the SETTING by one, across the legal range
                // (past the circles' ends too, when they are drawn).
                onKeyDown={(e) => stepByKey(e, fieldMin, fieldMax)}
                onKeyUp={commitKeyStep}
                // The input's value is a TRACK POSITION here, not the setting:
                // committing it raw stored 67 for a knob sitting on the 80
                // preset (10-07). Commit the same mapped value onChange sends.
                onPointerDown={markAdjusting}
                onPointerUp={
                  onCommit
                    ? (e) => onCommit(posToValue((Number((e.target as HTMLInputElement).value) / TRACK_STEPS) * 100, stops))
                    : undefined
                }
                className="w-full"
              />
            </div>
            </>
          );
        }
        const { min, max, step = 1 } = props as PlainSliderProps;
        return (
          <>
          {hint}
          <input
            type="range"
            aria-label={rangeName}
            aria-valuetext={display}
            aria-describedby={describe(reasonId)}
            min={min}
            max={max}
            step={step}
            value={value}
            disabled={disabled}
            onChange={(e) => onChange(Number(e.target.value))}
            onPointerDown={markAdjusting}
            onPointerUp={onPointerUp}
            className="w-full"
          />
          </>
        );
      }}
    </ControlRow>
  );
}
