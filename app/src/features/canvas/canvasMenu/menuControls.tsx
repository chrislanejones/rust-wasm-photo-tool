// The compact menu's rows: a label on the left, the control on the right, one
// line each. Built from the house primitives (ui/button, ToolButtonGroup, the
// field tokens) — only the row layout is new, because the sidebar's SizeSlider
// is a two-line control and the menu is a one-line-per-setting surface.
//
// Every number is the shared ScrubNumberField (components/ui): a real
// `<input type="number">` with min / max / step that can also be dragged
// sideways; MenuNumberRow adds the precision slider under it.
import {
  forwardRef,
  useContext,
  useId,
  useState,
  type ComponentProps,
  type ComponentType,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import * as ContextMenuPrimitive from "@radix-ui/react-context-menu";
import { ChevronDown, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { BUTTON_PILL } from "@/lib/styles";
import { ToolButtonGroup, type ToolButtonOption } from "@/components/ui/tool-button-group";
import { shortcutLabel } from "@/lib/platform";
import { cn } from "@/lib/utils";
import { PrecisionContext } from "./precision";
import { ScrubNumberField } from "@/components/ui/scrub-number-field";
import { ColorSwatchGrid } from "@/components/ColorSwatchGrid";
import { TEXT_COLORS } from "@/lib/colors";
import { quantize } from "@/lib/numberField";
import { redoFeature, undoFeature } from "@/features/history/undoRedo.feature";
import { ZOOM_LIMITS, zoomInFeature, zoomOutFeature } from "@/features/canvas/zoom.feature";
import { useT } from "@/lib/i18n";

const ROW = "flex min-h-7 items-center justify-between gap-2";
const LABEL = "min-w-0 truncate text-xs text-text-secondary";
/** The right-hand box every value sits in, so numbers and colors line up. */
const BOX_W = "w-28 shrink-0";


/** A labelled number in the menu: the shared ScrubNumberField (Night 5 —
 *  the same field a sidebar slider's value uses: drag it sideways, click to
 *  type, Escape cancels first), and in precision mode a slider under it. */
export function MenuNumberRow({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  const t = useT();
  const id = useId();
  const precise = useContext(PrecisionContext);
  return (
    <div className="flex flex-col gap-1">
      <div className={ROW}>
        <label htmlFor={id} className={LABEL}>
          {label}
        </label>
        <ScrubNumberField
          id={id}
          value={value}
          min={min}
          max={max}
          step={step}
          unit={unit}
          onChange={onChange}
          className={BOX_W}
        />
      </div>
      {precise && (
        // Same bounds, step and value — a second view of one number, never
        // a second number. Native range: arrows, Home/End, PageUp/Down.
        <input
          type="range"
          data-precision-slider=""
          aria-label={t("canvas.menu.precisionSlider", { setting: label })}
          aria-valuetext={`${value}${unit}`}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(quantize(Number(e.target.value), min, max, step))}
          className="w-full"
        />
      )}
    </div>
  );
}

/** A color in the menu: THE app's one color picker, `ColorSwatchGrid` —
 *  swatches, Opacity · Alt where the setting has one, Tints & Shades · Ctrl,
 *  the "+" dialog — the same component as the panel's row (Chris,
 *  12-01-2026: "all should be same ui component"). In the menu the modes are
 *  reached by clicking their words under the row: the open menu keeps its
 *  keys to itself (Alt is its precision sliders there). */
export function MenuColorRow({
  label,
  value,
  onChange,
  display,
  colors = TEXT_COLORS,
  transparent = false,
  opacity,
  paletteKey,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  /** Set while the color is OFF ("None": a shape with no fill or no
   *  stroke): no swatch is lit, and a pick turns it on. */
  display?: string;
  colors?: readonly string[];
  /** The checkerboard swatch (fills and backgrounds; ink rows leave it off). */
  transparent?: boolean;
  opacity?: ComponentProps<typeof ColorSwatchGrid>["opacity"];
  /** Shares an editable palette with the panel's row of the same key. */
  paletteKey?: string;
}) {
  return (
    <ColorSwatchGrid
      label={label}
      colors={colors}
      value={value}
      onChange={onChange}
      selected={display === undefined}
      transparent={transparent}
      opacity={opacity}
      paletteKey={paletteKey}
    />
  );
}

/** A labelled dropdown in the value box (Font, Shape): the platform
 *  `<select>`, so it is keyboard- and screen-reader-native. `style` lets an
 *  option list preview itself (the font faces). */
export function MenuSelectRow<T extends string>({
  label,
  options,
  value,
  onChange,
  optionStyle,
}: {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  optionStyle?: (id: T) => CSSProperties | undefined;
}) {
  const id = useId();
  return (
    <div className={ROW}>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <div
        className={cn(
          BOX_W,
          "relative flex items-center rounded-md border border-border bg-bg-tertiary",
          "focus-within:ring-1 focus-within:ring-theme-ring",
        )}
      >
        <ChevronDown aria-hidden className="pointer-events-none absolute left-2 h-3 w-3 text-text-muted" />
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value as T)}
          style={optionStyle?.(value)}
          className="min-w-0 flex-1 appearance-none truncate bg-transparent py-1 pl-6 pr-2 text-right text-xs text-text-primary focus:outline-none"
        >
          {options.map((o) => (
            <option key={o.id} value={o.id} style={optionStyle?.(o.id)}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

/** A labelled short text box (a stamp's word, the next pin). Commits on blur
 *  and Enter, like the sidebar's own fields; `live` commits every keystroke
 *  instead, for a field the sidebar also updates as you type. */
export function MenuTextRow({
  label,
  value,
  onChange,
  maxLength,
  live = false,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  maxLength?: number;
  live?: boolean;
  placeholder?: string;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null && draft !== value) onChange(draft);
    setDraft(null);
  };
  return (
    <div className={ROW}>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={live ? value : (draft ?? value)}
        maxLength={maxLength}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => (live ? onChange(e.target.value) : setDraft(e.target.value))}
        onBlur={live ? undefined : commit}
        onKeyDown={(e) => {
          if (live) return;
          if (e.key === "Enter") commit();
        }}
        className={cn(
          BOX_W,
          "rounded-md border border-border bg-bg-tertiary px-2 py-1 text-right font-mono text-xs text-text-primary",
          "focus:outline-none focus:ring-1 focus:ring-theme-ring",
        )}
      />
    </div>
  );
}

/** A label and a value that is shown, not edited here (the chosen emoji: its
 *  picker is the Tools panel's). Same box, so the column still lines up. */
export function MenuReadoutRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={ROW}>
      <span className={LABEL}>{label}</span>
      <span
        className={cn(
          BOX_W,
          "flex min-h-7 items-center justify-end rounded-md border border-border bg-bg-tertiary/50 px-2 text-xs text-text-primary",
        )}
      >
        {children}
      </span>
    </div>
  );
}

/** A labelled single-choice row (Stabilizer, Effect, Fill): a radio group,
 *  one Tab stop, arrows move — ToolButtonGroup's SELECT mode, unchanged. */
export function MenuChoiceRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly ToolButtonOption<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <span id={id} className="text-2xs text-text-muted">
        {label}
      </span>
      <ToolButtonGroup
        aria-labelledby={id}
        columns="row"
        options={options}
        value={value}
        onChange={onChange}
        className="[&_button]:px-1 [&_button]:py-1"
      />
    </div>
  );
}

/** One command row: icon, label, and either its shortcut or — when it cannot
 *  run — the reason, in the same slot. A disabled row is never silent.
 *  The menu grows to its longest row (CompactCanvasMenu); past its widest, a
 *  row wraps. Neither text is ever cut.
 *  The shortcut is a visible hint only, never `aria-keyshortcuts`: the panel
 *  stops every key, so none of them works while the menu is open. */
export function MenuCommand({
  icon: Icon,
  label,
  shortcut,
  disabledReason,
  destructive,
  pro,
  onSelect,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  shortcut?: string;
  disabledReason?: string;
  destructive?: boolean;
  /** The gold key (v9.85): a Paid / online action, still pressable. */
  pro?: boolean;
  onSelect: () => void;
}) {
  const t = useT();
  const reasonId = useId();
  const disabled = disabledReason !== undefined;
  return (
    <Button
      variant="ghost"
      disabled={disabled}
      aria-describedby={disabled ? reasonId : undefined}
      onClick={onSelect}
      className={cn(
        "min-h-7 w-full justify-start gap-2 rounded-md px-2 py-1 font-normal",
        destructive && "text-destructive hover:text-destructive",
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span className="min-w-0 text-left">{label}</span>
      {pro && (
        <>
          {/* The same key, size and gold as ToolButton's badge. */}
          <KeyRound aria-hidden style={{ height: 12, width: 12 }} className="shrink-0 text-theme-primary" />
          <span className="sr-only">{t("canvas.menu.pro")}</span>
        </>
      )}
      {disabled ? (
        <span id={reasonId} className="ml-auto min-w-0 text-right text-2xs text-text-muted">
          {disabledReason}
        </span>
      ) : shortcut ? (
        <span aria-hidden className="ml-auto font-mono text-2xs tracking-wider text-text-muted">
          {shortcutLabel(shortcut)}
        </span>
      ) : null}
    </Button>
  );
}

/** A thin rule between groups, with an optional caps label (APP-WIDE). */
export function MenuSection({ label, children }: { label?: string; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={label ? id : undefined} className="flex flex-col gap-1 border-t border-border pt-2">
      {label && (
        <span id={id} className="px-1 font-mono text-2xs font-semibold uppercase tracking-wider text-text-muted">
          {label}
        </span>
      )}
      {children}
    </div>
  );
}

/** One App-wide history/zoom button — the TOP BAR's button, not a menu cell.
 *  Undo, Redo and both Zooms are the same `IconButton` here as in the bar
 *  (30px, 18px glyph, transparent at rest inside a `BUTTON_PILL`), so the
 *  four controls look identical wherever they appear. They used to be a
 *  4-cell grid of icon-over-label secondary buttons that only existed here. */
export const MenuToolButton = forwardRef<
  HTMLButtonElement,
  {
    icon: ComponentType<{ className?: string }>;
    /** Accessible name — icon-only now, so this is the only text. */
    label: string;
    shortcut: string;
    disabled?: boolean;
    onClick: () => void;
  } & Omit<ComponentProps<typeof IconButton>, "icon" | "label" | "onClick" | "disabled">
>(function MenuToolButton({ icon, label, shortcut, disabled, onClick, ...rest }, ref) {
  // `rest` and the ref are for a parent that makes the button a menu item
  // (AppWideRow in the fallback menu wraps it in a Radix item with asChild).
  return (
    <IconButton
      ref={ref}
      icon={icon}
      label={label}
      disabled={disabled}
      // The shortcut as hover text: a hint for outside the menu (see MenuCommand).
      title={shortcutLabel(shortcut)}
      onClick={onClick}
      {...rest}
    />
  );
});

/** The top bar's group container: the shared pill, kept on one row. */
const MENU_GROUP_PILL = `flex items-center shrink-0 ${BUTTON_PILL}`;

/** What the App-wide row needs: history and zoom, as the menus carry them. */
export interface AppWideRowCommands {
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  /** Current zoom (1 = 100%); the readout and the limits need it. */
  zoom?: number;
  zoomIn: () => void;
  zoomOut: () => void;
}

/** Make one App-wide button a Radix menu item: the arrow keys reach it in
 *  screen order and Enter presses it, while pressing it KEEPS the menu open
 *  (`preventDefault` on select), so Zoom in can be pressed three times. The
 *  bare primitive, not ui/context-menu's styled item: the button keeps the
 *  top bar's look. `textValue` is the name for typeahead (typing `u` reaches
 *  Undo): Radix reads it, else the item's text, never aria-label, and these
 *  buttons draw only a glyph. */
function asMenuItem(button: ReactElement, disabled: boolean | undefined, textValue: string) {
  return (
    <ContextMenuPrimitive.Item asChild disabled={disabled} textValue={textValue} onSelect={(e) => e.preventDefault()}>
      {button}
    </ContextMenuPrimitive.Item>
  );
}

/** The App-wide row every canvas menu shares: the top bar's two groups,
 *  **Undo · Redo** pinned left and **Zoom out · % · Zoom in** pinned right.
 *  Names, glyphs and hints come from the feature definitions
 *  (undoRedo.feature.ts, zoom.feature.ts), the buttons are the top bar's
 *  `IconButton`, and pressing one never closes the menu.
 *
 *  `menuItems`: set inside a Radix context menu (the fallback menu), where only
 *  menu items take keyboard focus. The compact menu is a dialog and leaves it
 *  off. */
export function AppWideRow({
  commands: c,
  menuItems = false,
  className,
}: {
  commands: AppWideRowCommands;
  menuItems?: boolean;
  /** Replaces the row's small side inset (the fallback menu pins the groups
   *  to its own padding instead). */
  className?: string;
}) {
  const t = useT();
  const wrap = (button: ReactElement, disabled: boolean | undefined, name: string) =>
    menuItems ? asMenuItem(button, disabled, name) : button;
  const zoomOutOff = c.zoom !== undefined && c.zoom <= ZOOM_LIMITS.min;
  const zoomInOff = c.zoom !== undefined && c.zoom >= ZOOM_LIMITS.max;
  return (
    <div className={cn("flex items-center justify-between gap-2", className ?? "px-1")}>
      <div role="group" aria-label={t("canvas.menu.history")} className={MENU_GROUP_PILL}>
        {wrap(
          <MenuToolButton icon={undoFeature.icon} label={undoFeature.label} shortcut={undoFeature.shortcut} disabled={!c.canUndo} onClick={c.undo} />,
          !c.canUndo,
          undoFeature.label,
        )}
        {wrap(
          <MenuToolButton icon={redoFeature.icon} label={redoFeature.label} shortcut={redoFeature.shortcut} disabled={!c.canRedo} onClick={c.redo} />,
          !c.canRedo,
          redoFeature.label,
        )}
      </div>
      <div role="group" aria-label={t("canvas.menu.zoom")} className={MENU_GROUP_PILL}>
        {wrap(
          <MenuToolButton icon={zoomOutFeature.icon} label={zoomOutFeature.label} shortcut={zoomOutFeature.shortcut} disabled={zoomOutOff} onClick={c.zoomOut} />,
          zoomOutOff,
          zoomOutFeature.label,
        )}
        {c.zoom !== undefined && (
          <span className="w-12 text-center font-mono text-xs font-semibold tabular-nums text-text-primary">
            {Math.round(c.zoom * 100)}%
          </span>
        )}
        {wrap(
          <MenuToolButton icon={zoomInFeature.icon} label={zoomInFeature.label} shortcut={zoomInFeature.shortcut} disabled={zoomInOff} onClick={c.zoomIn} />,
          zoomInOff,
          zoomInFeature.label,
        )}
      </div>
    </div>
  );
}
