// The compact menu's rows: a label on the left, the control on the right, one
// line each. Built from the house primitives (ui/button, ToolButtonGroup, the
// field tokens) — only the row layout is new, because the sidebar's SizeSlider
// is a two-line control and the menu is a one-line-per-setting surface.
//
// Every number is a real `<input type="number">` with min / max / step, so
// typing, arrow keys and PageUp/PageDown all work; Night 3 added the drag
// scrub on its ↔ handle and the precision slider under it (MenuNumberRow).
import {
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
  type ReactNode,
} from "react";
import { ChevronDown, KeyRound, MoveHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToolButtonGroup, type ToolButtonOption } from "@/components/ui/tool-button-group";
import { FIELD_NUMERIC } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { MENU_DRAFT_ATTR, MENU_SCRUB_ATTR, PrecisionContext } from "./precision";

const ROW = "flex min-h-7 items-center justify-between gap-2";
const LABEL = "min-w-0 truncate text-xs text-text-secondary";
/** The right-hand box every value sits in, so numbers and colors line up. */
const BOX_W = "w-28 shrink-0";

function clampToRange(v: number, min: number, max: number, step = 1): number {
  const snapped = Math.round(v / step) * step;
  return Math.min(max, Math.max(min, snapped));
}

/** A drag of this many px is a scrub; less is a click (focus the number). */
const SCRUB_THRESHOLD = 3;

/** Pixels per step while scrubbing: a whole range in ~200px, but never
 *  coarser than 8px a step (a 0–8 width) or finer than 1px (a 1–100 size). */
function pxPerStep(min: number, max: number, step: number): number {
  const steps = Math.max(1, (max - min) / step);
  return Math.min(8, Math.max(1, 200 / steps));
}

/** A labelled number box with a unit — the menu's one numeric control.
 *
 *  THREE WAYS IN, ONE VALUE (Night 3). Type into the number (it commits every
 *  valid in-range keystroke, so the sidebar moves with it, and clamps on blur
 *  / Enter). Drag the ↔ handle sideways to scrub — pointer capture for that
 *  gesture only, a 3px threshold so a click never jumps, every update clamped
 *  and snapped to `step`. Or, in precision mode, the slider under the row.
 *  All three write the same store field through `onChange`; none is history.
 *
 *  ESCAPE CANCELS FIRST. While a scrub is in flight, or the number was edited
 *  since it took focus, the row carries MENU_DRAFT_ATTR and Escape puts the
 *  value back to where it started — the menu stays open. The next Escape
 *  closes it. A pointercancel / lost capture mid-scrub restores too: an
 *  interrupted drag is not a decision. */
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
  const id = useId();
  const precise = useContext(PrecisionContext);
  // What is being typed, and the value it was typed against. An outside change
  // (the sidebar, Ctrl+]) moves `value` off `base`, which retires the draft
  // without an effect.
  const [draft, setDraft] = useState<{ text: string; base: number } | null>(null);
  // The value when the number took focus — what Escape goes back to.
  const [focusStart, setFocusStart] = useState<number | null>(null);
  const scrub = useRef<{ id: number; x: number; start: number; moved: boolean } | null>(null);
  const [scrubbing, setScrubbing] = useState(false);
  const shown = draft && draft.base === value ? draft.text : String(value);
  const commit = (raw: string) => {
    const n = Number(raw);
    if (raw.trim() !== "" && Number.isFinite(n)) onChange(clampToRange(n, min, max, step));
    setDraft(null);
  };
  const dirty = scrubbing || (focusStart !== null && (draft !== null || value !== focusStart));

  const endScrub = (restore: boolean) => {
    const s = scrub.current;
    scrub.current = null;
    setScrubbing(false);
    if (restore && s?.moved && s.start !== value) onChange(s.start);
  };

  // Escape while scrubbing: the pointer is down and focus is wherever it was,
  // so the row listens on the window for the length of the drag only.
  useEffect(() => {
    if (!scrubbing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      endScrub(true);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  return (
    <div
      className="flex flex-col gap-1"
      {...(dirty ? { [MENU_DRAFT_ATTR]: "" } : {})}
      {...(scrubbing ? { [MENU_SCRUB_ATTR]: "" } : {})}
    >
      <div className={ROW}>
        <label htmlFor={id} className={LABEL}>
          {label}
        </label>
        <div
          className={cn(
            BOX_W,
            "flex items-center gap-1 rounded-md border border-border bg-bg-tertiary px-2",
            "focus-within:ring-1 focus-within:ring-theme-ring",
            scrubbing && "ring-1 ring-theme-ring",
          )}
        >
          {/* The scrub handle. Decorative to assistive tech — the number is
              the control, and arrows on it step the same way. */}
          <span
            aria-hidden
            data-scrub-handle=""
            title={`Drag to change ${label}`}
            className="-ml-1 flex h-6 w-5 shrink-0 cursor-ew-resize touch-none items-center justify-center text-text-muted hover:text-text-primary"
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.preventDefault(); // no text selection, no focus jump
              e.currentTarget.setPointerCapture(e.pointerId);
              scrub.current = { id: e.pointerId, x: e.clientX, start: value, moved: false };
              setScrubbing(true);
            }}
            onPointerMove={(e) => {
              const s = scrub.current;
              if (!s || s.id !== e.pointerId) return;
              const dx = e.clientX - s.x;
              if (!s.moved && Math.abs(dx) < SCRUB_THRESHOLD) return;
              s.moved = true;
              const next = clampToRange(s.start + Math.round(dx / pxPerStep(min, max, step)) * step, min, max, step);
              if (next !== value) onChange(next);
            }}
            onPointerUp={(e) => {
              if (scrub.current?.id !== e.pointerId) return;
              e.currentTarget.releasePointerCapture?.(e.pointerId);
              endScrub(false);
            }}
            onPointerCancel={() => endScrub(true)}
            onLostPointerCapture={() => {
              if (scrub.current) endScrub(true);
            }}
          >
            <MoveHorizontal className="h-3 w-3" />
          </span>
          <input
            id={id}
            type="number"
            inputMode="decimal"
            min={min}
            max={max}
            step={step}
            value={shown}
            onFocus={() => setFocusStart(value)}
            onBlur={(e) => {
              commit(e.target.value);
              setFocusStart(null);
            }}
            onChange={(e) => {
              const raw = e.target.value;
              const n = Number(raw);
              // Live while it is a valid in-range value, so the sidebar moves
              // with it; anything else waits for blur / Enter to be clamped.
              // Empty or garbage never reaches the store (no NaN).
              const live = raw.trim() !== "" && Number.isFinite(n) && n >= min && n <= max;
              const next = live ? clampToRange(n, min, max, step) : value;
              setDraft({ text: raw, base: next });
              if (live) onChange(next);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                commit(e.currentTarget.value);
                setFocusStart(value); // accepted: Escape no longer undoes it
              } else if (e.key === "Escape" && dirty) {
                // The menu's own Escape stood aside (MENU_DRAFT_ATTR): this
                // one cancels the edit. The next Escape closes the menu.
                e.preventDefault();
                setDraft(null);
                if (focusStart !== null && focusStart !== value) onChange(focusStart);
                setFocusStart(focusStart ?? value);
              }
            }}
            onClick={(e) => e.currentTarget.select()}
            className={cn(
              FIELD_NUMERIC,
              "min-w-0 flex-1 border-0 bg-transparent px-0 py-1 text-right font-mono text-xs focus:ring-0",
            )}
          />
          <span aria-hidden className="font-mono text-2xs text-text-muted">
            {unit}
          </span>
        </div>
      </div>
      {precise && (
        // Same bounds, step and value — a second view of one number, never
        // a second number. Native range: arrows, Home/End, PageUp/Down.
        <input
          type="range"
          data-precision-slider=""
          aria-label={`${label} slider`}
          aria-valuetext={`${value}${unit}`}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(clampToRange(Number(e.target.value), min, max, step))}
          className="w-full"
        />
      )}
    </div>
  );
}

/** A color chip + its hex. The chip is the platform color input, so it is
 *  keyboard-reachable and announces as a color well. */
export function MenuColorRow({
  label,
  value,
  onChange,
  display,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  /** Shown instead of the hex while the color is off ("None": a shape with
   *  no fill or no stroke). The well still opens on the stored color. */
  display?: string;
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
          "flex items-center gap-2 rounded-md border border-border bg-bg-tertiary px-1 py-0.5",
          "focus-within:ring-1 focus-within:ring-theme-ring",
        )}
      >
        <input
          id={id}
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-5 w-5 shrink-0 cursor-pointer rounded-sm border border-border bg-transparent p-0 focus:outline-none"
        />
        <span className={cn("ml-auto font-mono text-2xs uppercase", display ? "text-text-muted" : "text-text-primary")}>
          {display ?? value}
        </span>
      </div>
    </div>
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
 *  run — the reason, in the same slot. A disabled row is never silent. */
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
  const reasonId = useId();
  const disabled = disabledReason !== undefined;
  return (
    <Button
      variant="ghost"
      disabled={disabled}
      aria-describedby={disabled ? reasonId : undefined}
      aria-keyshortcuts={shortcut && !disabled ? ariaKeys(shortcut) : undefined}
      onClick={onSelect}
      className={cn(
        "min-h-7 w-full justify-start gap-2 rounded-md px-2 py-1 font-normal",
        destructive && "text-destructive hover:text-destructive",
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{label}</span>
      {pro && (
        <>
          {/* The same key, size and gold as ToolButton's badge. */}
          <KeyRound aria-hidden style={{ height: 12, width: 12 }} className="shrink-0 text-theme-primary" />
          <span className="sr-only">Pro feature</span>
        </>
      )}
      {disabled ? (
        <span id={reasonId} className="ml-auto truncate text-2xs text-text-muted">
          {disabledReason}
        </span>
      ) : shortcut ? (
        <span aria-hidden className="ml-auto font-mono text-2xs tracking-wider text-text-muted">
          {shortcut}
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

/** "Ctrl+Shift+C" → "Control+Shift+C", the aria-keyshortcuts spelling. */
function ariaKeys(shortcut: string): string {
  return shortcut.replace(/\bCtrl\b/g, "Control");
}

/** A small labelled action button for a paired row (Undo / Redo / Zoom). */
export function MenuToolButton({
  icon: Icon,
  label,
  name,
  shortcut,
  disabled,
  onClick,
}: {
  icon: ComponentType<{ className?: string }>;
  label: ReactNode;
  /** Accessible name when the visible label is a symbol ("Zoom +"). */
  name?: string;
  shortcut: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant="secondary"
      disabled={disabled}
      aria-label={name}
      aria-keyshortcuts={ariaKeys(shortcut)}
      onClick={onClick}
      // Icon over label (Compact 01 / Night 3 board): four equal cells.
      className="h-auto flex-col gap-0.5 rounded-md px-1 py-1.5 text-2xs"
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{label}</span>
    </Button>
  );
}
