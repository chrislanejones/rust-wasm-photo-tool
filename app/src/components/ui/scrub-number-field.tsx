// THE SHARED NUMBER FIELD (Night 5) — one control for every editable number
// in the canvas menu (MenuNumberRow) and, opt-in, a sidebar slider's value
// (SizeSlider `editableValue`). A native `<input type="number">` inside a
// box that can also be DRAGGED sideways, the way design tools scrub.
//
//   Idle      fixed width, muted border, mono digits; the ↔ slot is
//             reserved but empty, so nothing moves when it appears.
//   Hover     accent border, faint fill, the ↔ glyph, ew-resize cursor —
//             and nothing else: no value change, no history.
//   Focus     the app's neutral dashed ring round the box (styles.css),
//             distinct from hover's accent.
//   Drag      a press that moves 4px is a drag (the pointer is captured from
//             the press, so a fast flick isn't lost), accent tint, value = start + Δx mapped to the step (measured
//             from the start every move, so rounding never accumulates),
//             clamped to [min, max].
//   Exact     a press that does NOT move is a click: the number is focused
//             and selected for typing. Drafts may be "", "-", "." — they
//             stay text until they are a number; Enter commits, Escape puts
//             back the value it had on focus, blur clamps.
//   Disabled  no pointer or key edits.
//
// Cancel restores: Escape mid-drag, pointercancel, lost capture, and an
// unmount mid-drag (the menu closing on a tool or photo switch) all put the
// start value back — an interrupted drag is not a decision. The page wheel is
// never captured (see the wheel note below).
import { useEffect, useId, useRef, useState } from "react";
import { MoveHorizontal } from "lucide-react";
import { FIELD_NUMERIC } from "@/lib/styles";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  NUMBER_DRAFT_ATTR,
  NUMBER_SCRUB_ATTR,
  SCRUB_THRESHOLD,
  parseDraft,
  quantize,
  scrubValue,
} from "@/lib/numberField";
import { draftClosed, draftOpen } from "@/lib/strokeGate";
import { registerPendingCommit } from "@/lib/pendingEdits";

/** Which edit a baseline belongs to: typing in the box, or a drag on it. */
export type ScrubEditKind = "type" | "drag";

export interface ScrubNumberFieldProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Shown after the digits ("px", "%"); not part of the typed value. */
  unit?: string;
  onChange: (v: number) => void;
  /** Called once when a drag is released or a typed value is committed —
   *  for a caller that records a step at the END (SizeSlider's onCommit). */
  onCommit?: (v: number) => void;
  /** For a number that stands for MORE than itself (Scale: one percent over a
   *  width AND a height, which may not be in proportion). Called whenever the
   *  field takes a value it may later put back: on focus, when Enter, a blur
   *  or a drag is accepted ("type"), and when a press starts ("drag"). The
   *  owner keeps what the number stands for then. */
  onBaseline?: (kind: ScrubEditKind) => void;
  /** With `onBaseline`: a canceled edit (Escape after typing; Escape,
   *  pointercancel or lost capture mid-drag) calls this INSTEAD of
   *  `onChange(start)`, and the owner puts back what it kept. Without it the
   *  field restores the number itself, as before. */
  onRestore?: (kind: ScrubEditKind) => void;
  /** The input's id, for an outside `<label htmlFor>`. */
  id?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
  disabled?: boolean;
  /** `md` (28px, the menu's rows) or `sm` (24px, a sidebar row's header). */
  size?: "md" | "sm";
  /** False: no reserved ↔ slot. For a compact row's fixed-width value box
   *  (SizeSlider `layout="inline"`), where those 18px are the track's. Hover
   *  still shows the accent border, fill and ew-resize cursor. */
  glyph?: boolean;
  /** Show the value with exactly this many decimals ("1.00", not "1") —
   *  for a decimal readout such as Levels' Midtones. Display only: what is
   *  typed and sent is still the number. */
  decimals?: number;
  className?: string;
}

export function ScrubNumberField({
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
  onCommit,
  onBaseline,
  onRestore,
  id: idProp,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  disabled = false,
  size = "md",
  glyph = true,
  decimals,
  className,
}: ScrubNumberFieldProps) {
  const t = useT();
  const autoId = useId();
  const id = idProp ?? autoId;
  const hintId = `${autoId}-hint`;
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // Typing. `draft` is what is in the box while it isn't the value; `base` is
  // the value it was typed against, so an outside change (the sidebar,
  // Ctrl+]) retires it without an effect.
  const [draft, setDraft] = useState<{ text: string; base: number } | null>(null);
  const [focusStart, setFocusStart] = useState<number | null>(null);
  const shown =
    draft && draft.base === value ? draft.text : decimals != null ? value.toFixed(decimals) : String(value);

  // Pointer. `press` exists from pointerdown; it becomes a drag at 4px.
  // `last` is the value the drag last sent, the one a release accepts.
  const press = useRef<{ id: number; x: number; start: number; last: number; moved: boolean } | null>(null);
  const [scrubbing, setScrubbing] = useState(false);
  const latest = useRef({ value, onChange, onRestore });
  useEffect(() => {
    latest.current = { value, onChange, onRestore };
  });
  /** Put a canceled edit back: the owner's baseline when it keeps one
   *  (`onRestore`), else the number this field started from. */
  const putBack = (kind: ScrubEditKind, start: number) => {
    const { value: now, onChange: change, onRestore: restore } = latest.current;
    if (restore) restore(kind);
    else if (start !== now) change(start);
  };

  const dirty = scrubbing || (focusStart !== null && (draft !== null || value !== focusStart));

  // A typed value is previewed live but not yet decided: hold autosave until
  // Enter, blur or Escape decides it (lib/strokeGate `draftOpen`), so a save
  // never captures a draft the user then cancels.
  //
  // While held, the draft is also a pending edit (lib/pendingEdits): a photo
  // switch, Paste look or leaving the page decides it the way Enter does
  // (commit, the committed value becomes the Escape baseline, the hold is
  // released), so the field never keeps an Escape that would undo a value
  // history already holds.
  const holdingDraft = useRef(false);
  const unregisterDraft = useRef<(() => void) | null>(null);
  const decideDraft = useRef<() => void>(() => {});
  const holdDraft = () => {
    if (holdingDraft.current) return;
    holdingDraft.current = true;
    draftOpen();
    unregisterDraft.current = registerPendingCommit(async () => decideDraft.current());
  };
  const releaseDraft = () => {
    if (!holdingDraft.current) return;
    holdingDraft.current = false;
    unregisterDraft.current?.();
    unregisterDraft.current = null;
    draftClosed();
  };
  useEffect(() => releaseDraft, []); // unmounted mid-draft (menu closed, tool switched)

  const endDrag = (restore: boolean) => {
    const p = press.current;
    press.current = null;
    setScrubbing(false);
    if (!p?.moved) return;
    if (restore) {
      putBack("drag", p.start);
    } else {
      onCommit?.(p.last);
      // Released while the number had focus: the drag is accepted, so it is
      // the new Escape baseline — the next Escape closes, it does not undo it.
      if (focusStart !== null) onBaseline?.("type");
      setFocusStart((f) => (f === null ? null : p.last));
      // It also decided any typed draft it started from.
      releaseDraft();
    }
  };

  // Escape mid-drag: focus is wherever it was, so the field listens on the
  // window for the length of the drag only, ahead of everyone (capture).
  useEffect(() => {
    if (!scrubbing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      endDrag(true);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  // Unmounted mid-drag (the menu closed on a tool or photo switch): restore.
  useEffect(
    () => () => {
      const p = press.current;
      if (p?.moved) putBack("drag", p.start);
      press.current = null;
    },
    [],
  );

  const commitText = (raw: string) => {
    const n = parseDraft(raw);
    let next = value;
    if (n !== null) {
      next = quantize(n, min, max, step);
      if (next !== value) onChange(next);
    }
    setDraft(null);
    return next;
  };

  // A pending-edit decision (see holdDraft): what Enter does, from outside.
  decideDraft.current = () => {
    const el = inputRef.current;
    const committed = draft !== null && el ? commitText(el.value) : value;
    if (focusStart !== null && committed !== focusStart) onCommit?.(committed);
    if (focusStart !== null) onBaseline?.("type");
    setFocusStart((f) => (f === null ? null : committed));
    releaseDraft();
  };

  const typing = () => document.activeElement === inputRef.current;
  /** Focus is in the text: the box is a text field now — a caret cursor, and
   *  no hover accent competing with the focus ring. */
  const focused = focusStart !== null;

  return (
    <div
      ref={rootRef}
      data-scrub-field=""
      title={disabled ? undefined : t("commands.ui.number.title")}
      {...(dirty ? { [NUMBER_DRAFT_ATTR]: "" } : {})}
      {...(scrubbing ? { [NUMBER_SCRUB_ATTR]: "" } : {})}
      aria-disabled={disabled || undefined}
      className={cn(
        "group/scrub relative flex items-center gap-1 rounded-md border px-1.5 transition-colors",
        "motion-reduce:transition-none",
        size === "md" ? "h-7" : "h-6",
        // Horizontal drags scrub; vertical ones still scroll the menu on touch.
        "touch-pan-y",
        disabled
          ? "cursor-not-allowed border-border bg-bg-tertiary/50 opacity-60"
          : scrubbing
            ? "cursor-ew-resize border-theme-primary bg-theme-primary/20"
            : focused
              ? "border-border bg-bg-tertiary"
              : // Hover is cosmetic: the accent, the glyph, the cursor.
                "cursor-ew-resize border-border bg-bg-tertiary hover:border-theme-primary hover:bg-theme-primary/10",
        // Focus: the app's neutral dashed ring, round the box (styles.css,
        // `[data-scrub-field]`), never the accent — hover owns the accent.
        className,
      )}
      onPointerDown={(e) => {
        // One pointer owns a press until it ends: a second finger on the same
        // box neither replaces nor cancels the first one's drag.
        if (disabled || e.button !== 0 || press.current) return;
        // Already typing and pressing in the text: that is caret placement
        // and selection, which the browser owns.
        if (typing() && e.target === inputRef.current) return;
        e.preventDefault(); // no focus, no selection — not yet
        press.current = { id: e.pointerId, x: e.clientX, start: value, last: value, moved: false };
        onBaseline?.("drag");
        // Captured from the press, not from the 4px mark: a quick flick's
        // FIRST move can already be outside the box, and without capture the
        // box would never hear it. A click is unaffected — release focuses
        // the number itself below.
        rootRef.current?.setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => {
        const p = press.current;
        if (!p || p.id !== e.pointerId) return;
        const dx = e.clientX - p.x;
        if (!p.moved) {
          if (Math.abs(dx) < SCRUB_THRESHOLD) return;
          p.moved = true;
          setScrubbing(true);
          // Typing turns into dragging: the draft is gone, the drag owns it.
          setDraft(null);
        }
        const next = scrubValue(p.start, dx, min, max, step);
        p.last = next;
        if (next !== latest.current.value) onChange(next);
      }}
      onPointerUp={(e) => {
        const p = press.current;
        if (!p || p.id !== e.pointerId) return;
        if (p.moved) {
          rootRef.current?.releasePointerCapture?.(e.pointerId);
          endDrag(false);
          return;
        }
        // A click: exact entry.
        press.current = null;
        rootRef.current?.releasePointerCapture?.(e.pointerId);
        inputRef.current?.focus();
        inputRef.current?.select();
      }}
      onPointerCancel={(e) => {
        if (press.current?.id === e.pointerId) endDrag(true);
      }}
      onLostPointerCapture={(e) => {
        if (press.current?.moved && press.current.id === e.pointerId) endDrag(true);
      }}
    >
      {/* The glyph's slot is always there; only the glyph appears. */}
      {glyph && <span aria-hidden className="flex w-3.5 shrink-0 justify-center text-theme-primary">
        <MoveHorizontal
          className={cn(
            "h-3 w-3 opacity-0 transition-opacity motion-reduce:transition-none",
            !disabled && !focused && "group-hover/scrub:opacity-100",
            scrubbing && "opacity-100",
          )}
        />
      </span>}
      <input
        ref={inputRef}
        id={id}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={shown}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-describedby={[describedBy, hintId].filter(Boolean).join(" ")}
        onFocus={() => {
          setFocusStart(value);
          onBaseline?.("type");
        }}
        onBlur={(e) => {
          // Only a typed draft is committed (and clamped). An untouched number
          // is left alone: Pins' Size (max 10) shares Pen's stroke width, and
          // tabbing past it must not cut a 20 down to 10.
          const committed = draft !== null ? commitText(e.target.value) : value;
          if (focusStart !== null && committed !== focusStart) onCommit?.(committed);
          setFocusStart(null);
          releaseDraft();
        }}
        onChange={(e) => {
          const raw = e.target.value;
          const n = parseDraft(raw);
          // Live while it is a valid in-range value, so whatever else shows
          // this number (the sidebar, the menu) moves with it. Anything else
          // waits for blur / Enter. No NaN ever reaches onChange.
          const live = n !== null && n >= min && n <= max;
          const next = live ? quantize(n, min, max, step) : value;
          setDraft({ text: raw, base: next });
          if (live && next !== value) {
            holdDraft();
            onChange(next);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            const committed = commitText(e.currentTarget.value);
            onCommit?.(committed);
            setFocusStart(committed); // accepted: Escape no longer undoes it
            onBaseline?.("type");
            releaseDraft();
          } else if (e.key === "Escape" && dirty) {
            // The surrounding surface stood aside (NUMBER_DRAFT_ATTR): this
            // Escape cancels the edit. The next one is the surface's.
            e.preventDefault();
            e.stopPropagation();
            setDraft(null);
            if (focusStart !== null) putBack("type", focusStart);
            releaseDraft();
          }
        }}
        className={cn(
          FIELD_NUMERIC,
          "min-w-0 flex-1 border-0 bg-transparent px-0 py-0 text-right font-mono tabular-nums focus:ring-0",
          // The box's focus ring is the focus indicator; no second outline
          // inside it, and no native ▲▼ (the drag and the arrow keys do that).
          "outline-none focus-visible:outline-none [appearance:textfield]",
          "[&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
          !focused && !disabled && "cursor-ew-resize",
          size === "md" ? "text-xs" : "text-2xs",
          disabled && "text-text-muted",
        )}
      />
      {unit && (
        <span aria-hidden className="font-mono text-2xs text-text-muted">
          {unit}
        </span>
      )}
      <span id={hintId} className="sr-only">
        {t("commands.ui.number.hint")}
      </span>
    </div>
  );
}
