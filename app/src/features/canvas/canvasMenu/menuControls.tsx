// The compact menu's rows: a label on the left, the control on the right, one
// line each. Built from the house primitives (ui/button, ToolButtonGroup, the
// field tokens) — only the row layout is new, because the sidebar's SizeSlider
// is a two-line control and the menu is a one-line-per-setting surface.
//
// No drag-scrub yet (Night 3). Every number is a real `<input type="number">`
// with min / max / step, so typing, arrow keys and PageUp/PageDown all work.
import { useId, useState, type ComponentType, type ReactNode } from "react";
import { MoveHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToolButtonGroup, type ToolButtonOption } from "@/components/ui/tool-button-group";
import { FIELD_NUMERIC } from "@/lib/styles";
import { cn } from "@/lib/utils";

const ROW = "flex min-h-7 items-center justify-between gap-2";
const LABEL = "min-w-0 truncate text-xs text-text-secondary";
/** The right-hand box every value sits in, so numbers and colors line up. */
const BOX_W = "w-28 shrink-0";

function clampToRange(v: number, min: number, max: number, step = 1): number {
  const snapped = Math.round(v / step) * step;
  return Math.min(max, Math.max(min, snapped));
}

/** A labelled number box with a unit. Commits every valid keystroke (so the
 *  sidebar slider moves with it) and clamps to the range on blur / Enter. */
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
  // What is being typed, and the value it was typed against. An outside change
  // (the sidebar, Ctrl+]) moves `value` off `base`, which retires the draft
  // without an effect.
  const [draft, setDraft] = useState<{ text: string; base: number } | null>(null);
  const shown = draft && draft.base === value ? draft.text : String(value);
  const commit = (raw: string) => {
    const n = Number(raw);
    if (raw.trim() !== "" && Number.isFinite(n)) onChange(clampToRange(n, min, max, step));
    setDraft(null);
  };
  return (
    <div className={ROW}>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <div
        className={cn(
          BOX_W,
          "flex items-center gap-1 rounded-md border border-border bg-bg-tertiary px-2",
          "focus-within:ring-1 focus-within:ring-theme-ring",
        )}
      >
        <MoveHorizontal aria-hidden className="h-3 w-3 shrink-0 text-text-muted" />
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          step={step}
          value={shown}
          onChange={(e) => {
            const raw = e.target.value;
            const n = Number(raw);
            // Live while it is a valid in-range value, so the sidebar moves
            // with it; anything else waits for blur / Enter to be clamped.
            const live = raw.trim() !== "" && Number.isFinite(n) && n >= min && n <= max;
            const next = live ? clampToRange(n, min, max, step) : value;
            setDraft({ text: raw, base: next });
            if (live) onChange(next);
          }}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit(e.currentTarget.value);
          }}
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
  );
}

/** A color chip + its hex. The chip is the platform color input, so it is
 *  keyboard-reachable and announces as a color well. */
export function MenuColorRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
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
        <span className="ml-auto font-mono text-2xs uppercase text-text-primary">{value}</span>
      </div>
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
  onSelect,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  shortcut?: string;
  disabledReason?: string;
  destructive?: boolean;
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
      className="gap-1 rounded-md px-1 py-1.5 text-2xs"
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span className="truncate">{label}</span>
    </Button>
  );
}
