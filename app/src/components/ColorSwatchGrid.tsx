import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { useUserColors } from "@/hooks/useUserColors";
import { useEditablePalette, MAX_PALETTE_COLORS } from "@/hooks/useEditablePalette";
import {
  OPACITY_STEPS,
  SWATCH_COLUMNS,
  SWATCH_ROWS,
  fitSwatchRows,
  tintsAndShades,
  keepAlpha,
  TRANSPARENT,
  alphaOf,
  isTransparent,
  rgbOf,
  withAlpha,
} from "@/lib/colors";
import { warmColorParser } from "@/lib/colorParser";
import { ColorPickerDialog } from "@/components/ColorPickerDialog";
import { Swatch, SwatchAction } from "@/components/ui/swatch";
import { ControlRow } from "@/components/ui/control-row";
import { RowModeButton, RowModes } from "@/components/ui/row-mode";
import { useRadioGroup } from "@/components/ui/use-radio-group";
import { useAltOverRow } from "@/hooks/useAltOverRow";
import { useKeepFocusOnSwap } from "@/hooks/useKeepFocusOnSwap";
import { ModeRing } from "@/components/ui/mode-ring";
import { useT } from "@/lib/i18n";

interface Props {
  colors: readonly string[];
  value: string;
  onChange: (color: string) => void;
  label?: string;
  /**
   * Set to false to hide the "+" custom-color button and the user-added
   * swatches. Defaults to true so all pickers share the global user palette.
   */
  allowCustom?: boolean;
  /** False when the thing being edited has NO color of this kind right now —
   *  a reselected gradient shape's Fill Color. No swatch is checked or lit;
   *  `value` is still what the "+" picker opens on. Default true. */
  selected?: boolean;
  /** Grays out every swatch and the "+" button, and stops them being
   *  keyboard-reachable. The CALLER owns the explanation — a disabled control
   *  with no stated reason is the thing this repo's a11y pass keeps finding. */
  disabled?: boolean;
  /** The checkerboard "transparent" swatch, last before the "+" — every grid
   *  shows it (Chris, 11-24-2026: one swatch UI everywhere). It emits
   *  `TRANSPARENT`. Set false where the color is INK and "transparent" would
   *  draw nothing: a stroke, text, a brush, a guide, a redaction. While it is
   *  on, a "transparent" entry in `colors` moves to this slot. */
  transparent?: boolean;
  /** Makes the presets an EDITABLE palette stored under this key
   *  (useEditablePalette): `colors` is what it starts as. It is edited in the
   *  "+" dialog — × on each color, + to add, Reset, then OK — never on the
   *  row itself (Chris, 11-25-2026). Grids sharing a key share the palette. */
  paletteKey?: string;
  /** The color carries an OPACITY (Chris, 11-25-2026 — mock-up D): the row's
   *  value slot shows it (100% by default), and while Alt (⌥ Option) is held
   *  with the pointer or focus on the row — or after a click on that % — the
   *  swatches turn into the current color at 100% … 0%. Emits `#rrggbb` at
   *  100%, `#rrggbbaa` below, `TRANSPARENT` at 0%; a color swatch picked
   *  keeps the opacity. Only for a value the engine stores alpha for (a
   *  shape's fill). */
  opacity?: boolean | OpacityBinding;
  /** The "Tints & Shades · Ctrl" mode under the swatches. Default true; false
   *  where a plain pick is all the row needs (Settings › Backing canvas):
   *  no words under the row and no Ctrl tap. With `opacity` off too, the row
   *  has no small print at all. */
  tints?: boolean;
}

/** A 0% color that still carries its RGB. */
const ZERO_ALPHA_HEX = /^#[0-9a-f]{6}00$/i;

/** The row's opacity kept OUTSIDE the color (Chris, 12-01-2026: every
 *  picker has Opacity · Alt): a text stroke's own `textStrokeOpacity`, the
 *  grid's `gridOpacity`, the brush's `brushOpacity`. The row shows and sets
 *  that percent; the color it emits stays opaque `#rrggbb`. */
interface OpacityBinding {
  /** 0–100. */
  value: number;
  onChange: (pct: number) => void;
}

type PickerTarget = { kind: "pick" } | { kind: "add" };

/** One circle in the row's radio group. */
interface Entry {
  key: string;
  /** What the swatch IS (its name). */
  color: string;
  /** What the swatch SHOWS — the lit color swatch at the row's opacity. */
  shows: string;
  /** The color (or step) the row started on, while a mode is on: drawn with
   *  a dashed border like the "+" (Swatch `original`). */
  original?: boolean;
  label?: string;
  text?: string;
  active: boolean;
  pick: () => void;
  title?: string;
}

/**
 * SEVEN ACROSS, TWO ROWS BY DEFAULT (Chris, 12-01-2026): the presets are
 * fitted (`fitSwatchRows`) so presets + checkerboard + "+" fill 14 slots,
 * the "+" last; the user's saved colors run on into a third row. Under the
 * swatches, small print that is also a button (RowModes): "Opacity N%" on
 * the left (rows with `opacity`; HOLD Alt) and "Tints & Shades" on the right
 * (every row; TAP Ctrl to turn on, tap again to turn off). Tints & Shades
 * swaps the swatches for the current color lightened (top row) and darkened
 * (bottom row); it stays until turned off, Escape, or the other mode.
 *
 * A row of preset swatches + the user's saved palette + the transparent
 * (checkerboard) swatch + a "+" that opens the
 * ColorPickerDialog (wheel / square, RGBA / HSL / hex fields). OK in
 * the dialog applies to THIS control; the dialog's own palette "+" saves to the
 * global list every grid shows (localStorage signed out, Convex signed in).
 */
export function ColorSwatchGrid({
  colors,
  value,
  onChange,
  label: ownLabel,
  allowCustom = true,
  selected = true,
  disabled = false,
  transparent = true,
  paletteKey,
  opacity = false,
  tints = true,
}: Props) {
  const t = useT();
  const label = ownLabel ?? t("tools.color");
  const { userColors } = useUserColors();
  // With the checkerboard swatch on, "transparent" lives in ITS slot (last
  // before the "+"), never among the presets or the saved colors.
  const keep = (c: string) => !transparent || !isTransparent(c);
  const showPlus = allowCustom;
  // Two full rows of 7: the defaults fitted round the checkerboard and "+".
  const defaults = fitSwatchRows(
    colors.filter(keep),
    SWATCH_COLUMNS * SWATCH_ROWS - (transparent ? 1 : 0) - (showPlus ? 1 : 0),
  );
  const palette = useEditablePalette(paletteKey ?? "", defaults);
  const editable = paletteKey !== undefined;
  const presets = editable ? palette.colors.filter(keep) : defaults;
  const saved = allowCustom ? userColors.filter(keep) : [];

  // The opacity row's color: the value's own, or — while the value is
  // transparent (0%) — the last solid color this row held. A 0% value that
  // still carries its RGB (`#rrggbb00`, a reopened see-through text) is its
  // own base, so raising its opacity brings back ITS color, not this row's
  // last one.
  const lastSolid = useRef<string | null>(null);
  if (value && (!isTransparent(value) || ZERO_ALPHA_HEX.test(value.trim()))) {
    lastSolid.current = rgbOf(value);
  }
  const base = lastSolid.current ?? presets[0] ?? "#000000";
  const [picker, setPicker] = useState<PickerTarget | null>(null);
  const pickerOpen = picker !== null;
  // The % was clicked: opacity mode without a held key (touch, or anyone
  // who'd rather click). A step picked closes it.
  const [pinned, setPinned] = useState(false);
  // Tints & Shades is on, made from THIS color — fixed when it turned on, so
  // picking a tint doesn't re-make the steps round the new pick.
  const [tintBase, setTintBase] = useState<string | null>(null);
  const toggleTints = () => {
    setPinned(false);
    setTintBase((from) => (from !== null ? null : base));
  };
  // `true`: the alpha lives in the color (`#rrggbbaa`, a shape's fill). An
  // OpacityBinding: it lives in its own setting and the color stays opaque.
  const hasOpacity = opacity !== false;
  const bound = typeof opacity === "object" ? opacity : null;
  const { alt, handlers } = useAltOverRow(hasOpacity && !disabled, {
    onCtrlTap: disabled || !tints ? undefined : toggleTints,
  });
  const opacityMode = hasOpacity && !disabled && (alt || pinned);
  // Holding Alt over Tints & Shades shows the opacity steps; letting go
  // brings the tints back.
  const tintsMode = tints && !disabled && tintBase !== null && !opacityMode;
  const mode = opacityMode ? "opacity" : tintsMode ? "tints" : "colors";
  // The swap unmounts a focused swatch: hand focus to the new set's lit one.
  const rowRef = useRef<HTMLDivElement>(null);
  useKeepFocusOnSwap(rowRef, mode, (root) =>
    root.querySelector<HTMLElement>('[role="radio"][tabindex="0"]') ??
    root.querySelector<HTMLElement>('[role="radio"]'),
  );

  // Warm the Rust parser once any picker mounts so the dialog's first open
  // (which may need it to read an rgba() value) is snappy.
  useEffect(() => {
    warmColorParser();
  }, []);

  const pct = bound ? Math.round(bound.value) : selected ? alphaOf(value) : 100;
  // The step the row was on when Opacity turned on: its original, marked
  // while the steps show. Set on the way in, so a step picked doesn't move it.
  const opacityStart = useRef<number | null>(null);
  if (!opacityMode) opacityStart.current = null;
  else if (opacityStart.current === null) opacityStart.current = pct;

  // A color swatch matches the value by its RGB when the row carries an
  // opacity (60% blue is still the blue swatch), exactly otherwise.
  const inColor = opacity === true;
  const matches = (c: string) =>
    inColor && !isTransparent(value) ? rgbOf(c) === rgbOf(value) : c === value;
  // A color picked keeps the row's opacity (its exact alpha byte, not the
  // rounded percent); from transparent it is solid.
  const emit = (c: string) =>
    onChange(inColor && !isTransparent(value) ? keepAlpha(c, value) : c);

  let entries: Entry[];
  if (tintsMode) {
    // Only the first step matching the value lights.
    let lit = false;
    const steps = tintsAndShades(tintBase ?? base);
    entries = (steps.length ? steps : tintsAndShades(presets[0] ?? "#000000")).map((c, i) => {
      const active = !lit && selected && !isTransparent(value) && rgbOf(value) === c;
      if (active) lit = true;
      const original = i === SWATCH_COLUMNS - 1;
      return {
        key: `tint:${i}`,
        color: c,
        shows: c,
        // The top row ends on the color itself: the original.
        original,
        label: t(
          original ? "tools.swatches.tintOriginal" : i < SWATCH_COLUMNS ? "tools.swatches.tint" : "tools.swatches.shade",
          { color: c },
        ),
        active,
        pick: () => emit(c),
      };
    });
  } else if (opacityMode) {
    entries = OPACITY_STEPS.map((n) => ({
      key: `opacity:${n}`,
      color: withAlpha(base, n),
      shows: withAlpha(base, n),
      original: n === opacityStart.current,
      label: t(n === opacityStart.current ? "tools.swatches.opacityOriginal" : "tools.swatches.opacity", { percent: n }),
      text: String(n),
      active: selected && pct === n,
      pick: () => {
        if (bound) {
          bound.onChange(n);
          // From Transparent, a step above 0 brings the last solid color back
          // (the steps already SHOW it): a percent on "no color" would change
          // nothing you can see (review of #555, Batch background).
          if (n > 0 && isTransparent(value)) onChange(base);
        } else onChange(withAlpha(base, n));
        setPinned(false);
      },
    }));
  } else {
    // Only the FIRST matching swatch lights (a preset the user also saved).
    let lit = false;
    const lights = (c: string) => {
      if (lit || !selected || !matches(c)) return false;
      lit = true;
      return true;
    };
    entries = [
      ...presets.map((color) => {
        const active = lights(color);
        return {
          key: color,
          color,
          shows: active && hasOpacity ? (bound ? withAlpha(color, pct) : value) : color,
          active,
          pick: () => emit(color),
        };
      }),
      ...saved.map((color) => {
        const active = lights(color);
        return {
          key: `user:${color}`,
          color,
          shows: active && hasOpacity ? (bound ? withAlpha(color, pct) : value) : color,
          active,
          pick: () => emit(color),
        };
      }),
      ...(transparent
        ? [
            {
              key: TRANSPARENT,
              color: TRANSPARENT,
              shows: TRANSPARENT,
              active: selected && isTransparent(value),
              pick: () => onChange(TRANSPARENT),
              title: t("tools.swatches.transparent"),
            },
          ]
        : []),
    ];
  }

  // Every swatch is ONE radio group: picking a color is exactly one of N
  // (UI_CONSISTENCY §7). One Tab stop, arrows move and pick. The "+" (and
  // Reset) are actions, not colors, so they stay outside the group.
  const radioIds = entries.map((e) => e.key);
  const litIndex = entries.findIndex((e) => e.active);
  const radio = useRadioGroup({
    ids: radioIds,
    selected: litIndex >= 0 ? radioIds[litIndex] : undefined,
    isDisabled: () => disabled,
    onSelect: (id) => entries[radioIds.indexOf(id)]?.pick(),
  });

  const onPick = (color: string) => onChange(color);

  const plusLabel = editable ? t("tools.swatches.editLabel", { label }) : t("tools.swatches.custom");

  const modes = !hasOpacity && !tints ? null : (
    <RowModes>
      {hasOpacity ? (
        <RowModeButton
          keyHint="Alt"
          how="hold"
          active={opacityMode}
          onClick={() => {
            setTintBase(null);
            setPinned((p) => !p);
          }}
          disabled={disabled}
          aria-label={t("tools.swatches.opacityName", { label, percent: pct })}
        >
          {t("tools.swatches.opacity", { percent: pct })}
        </RowModeButton>
      ) : (
        <span />
      )}
      {tints && (
        <RowModeButton
          keyHint="Ctrl"
          how="tap"
          active={tintsMode}
          onClick={toggleTints}
          disabled={disabled}
          aria-label={t("tools.swatches.tintsName", { label })}
        >
          {t("tools.swatches.tints")}
        </RowModeButton>
      )}
    </RowModes>
  );

  // A pinned mode (Opacity clicked, or Tints & Shades from a Ctrl tap or the
  // words) also leaves on an Escape pressed with focus outside the row; the
  // row's own onKeyDown only hears keys from inside it (CodeRabbit, #550).
  const modeOpen = pinned || tintBase !== null;
  useEffect(() => {
    if (!modeOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setPinned(false);
      setTintBase(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modeOpen]);

  return (
    <>
      <div
        {...handlers}
        ref={rowRef}
        className="relative"
        onKeyDown={(e) => {
          // Escape leaves a clicked-on mode (a held Alt leaves on its own).
          if (e.key !== "Escape" || (!pinned && tintBase === null)) return;
          e.stopPropagation();
          setPinned(false);
          setTintBase(null);
        }}
      >
        {/* The mode ring (Compare's): the swatches are opacity steps, or
            tints & shades, now. */}
        {mode !== "colors" && <ModeRing inset={6} radius={10} thickness={2} />}
        <ControlRow
          label={label}
          // No lightbulb (Chris, 11-25-2026: "not little light bulbs just
          // everywhere"): the small print under the swatches carries the hints.
        >
          {({ labelId }) => (
            <>
            <div className="grid grid-cols-7 justify-items-center gap-y-2 py-1">
              {/* `contents`: the group has no box of its own, so the swatches
                  and the "+" keep wrapping as ONE row of circles. The role
                  survives (checked in Chromium's accessibility tree, Night 3). */}
              <div {...radio.groupProps} aria-labelledby={labelId} className="contents">
                {entries.map((e, i) => (
                  <Swatch
                    key={e.key}
                    color={e.color}
                    shows={e.shows}
                    text={e.text}
                    original={e.original}
                    label={e.label}
                    title={e.title}
                    active={e.active}
                    onClick={e.pick}
                    disabled={disabled}
                    radio={radio.itemProps(i)}
                  />
                ))}
              </div>
              {showPlus && mode === "colors" && (
                <SwatchAction
                  onClick={() => setPicker({ kind: editable ? "add" : "pick" })}
                  disabled={disabled}
                  aria-label={plusLabel}
                  title={editable ? t("tools.swatches.edit") : undefined}
                  aria-haspopup="dialog"
                  aria-expanded={pickerOpen}
                  open={pickerOpen}
                  dashed
                >
                  <Plus className="h-3.5 w-3.5" />
                </SwatchAction>
              )}
            </div>
            {modes}
            </>
          )}
        </ControlRow>
      </div>

      {(allowCustom || editable) && (
        <ColorPickerDialog
          open={pickerOpen}
          onOpenChange={(open) => {
            if (!open) setPicker(null);
          }}
          // Opened on a transparent value it would show black at 0%: open
          // on the row's last solid color instead.
          initialColor={isTransparent(value) ? base : value}
          onPick={onPick}
          title={
            picker?.kind === "add"
              ? t("tools.swatches.editLabel", { label })
              : label === t("tools.color")
                ? t("tools.picker.title")
                : t("tools.picker.titleFor", { label })
          }
          palette={
            editable
              ? {
                  label,
                  colors: palette.colors,
                  defaults,
                  max: MAX_PALETTE_COLORS,
                  save: palette.set,
                }
              : undefined
          }
        />
      )}
    </>
  );
}
