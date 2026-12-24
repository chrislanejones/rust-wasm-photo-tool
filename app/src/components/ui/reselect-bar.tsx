import { forwardRef, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { Copy } from "lucide-react";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { ChevronGlyph, DeleteGlyph, RowAction } from "@/components/ui/row-actions";

/**
 * A full-width, clickable "reselect" bar — a labeled row with an optional
 * trailing ✕ delete affordance — extracted from the History/Reselect list so
 * the same look (token colors, height, hover, hover-revealed ✕) is the single
 * source of truth wherever we list re-selectable things (History entries,
 * placed text/shapes, guides…).
 *
 * Two variants: pass `onDelete` for a deletable row (Reselect, guides, undo-
 * type History entries); omit it for a plain jump-to-state row with no ✕
 * (History's "current"/"redo" entries).
 *
 * Visual: reuses the existing `.full-width-badge .type-*` / `.large-badge` /
 * `.history-delete` classes (styles.css), plus an `.is-selected` highlight
 * for lists that keep a persistent selection.
 *
 * The colored dot is gone (2026-09-11): the leading slot is the INDEX, and a
 * dot beside a number said the same thing twice. `type-*` still colors the
 * row itself, so the state it carried is not lost.
 *
 * Trailing buttons live in one `.row-actions` cluster, hidden until the row is
 * hovered OR focus enters it. The focus half is not optional — hover-only
 * reveal hides a focusable control from every keyboard user.
 *
 * a11y: the bar is a `role="button"` (Enter/Space → select; Delete/Backspace →
 * delete when a delete handler is present); the ✕ is a real `<button>` with an
 * `aria-label` that stops propagation so deleting never also selects.
 */
export interface ReselectBarProps {
  /** Row label (text/shape name, "H · 120px", a history step's label…). */
  label: ReactNode;
  /** Leading slot: a History step index, a Reselect ordinal, or — in `lg` —
   *  a layer's name. Omit to skip it. */
  index?: ReactNode;
  /** `lg` is the Layers list: a taller row whose leading slot carries a name
   *  rather than a number, and which may render `children` beneath itself. */
  size?: "sm" | "lg";
  /** Extra trailing buttons, rendered inside `.row-actions` BEFORE the
   *  built-in duplicate/delete. Lets a caller (Layers) bring its own without
   *  a second row component drifting away from this one. */
  actions?: ReactNode;
  /** Rendered below the row inside the same badge — the Layers opacity
   *  slider. It stays inside so it inherits the row's selected/hover state. */
  children?: ReactNode;
  /** Row color/dot variant — `.full-width-badge.type-*`. Default "redo". */
  type?: "undo" | "redo" | "current";
  current?: boolean;
  /** Persistent-selection highlight (lists without selection just omit it). */
  selected?: boolean;
  onSelect: () => void;
  /** Shift-click / Shift+Enter: add the row to a multi-selection, or take it
   *  out. Omit and Shift does what a plain click does. */
  onShiftSelect?: () => void;
  /** Part of a multi-selection of two or more: shows a check and announces
   *  "selected". Undefined when no multi-selection is open. */
  checked?: boolean;
  /** Omit entirely for the no-✕ variant. */
  onDelete?: () => void;
  /** Duplicate affordance, rendered immediately BEFORE the ✕. Omit for rows
   *  that cannot be duplicated (History entries, guides) — only placed
   *  objects have a meaningful copy. */
  onDuplicate?: () => void;
  /** aria-label for the duplicate button. Default "Duplicate". */
  duplicateLabel?: string;
  /** F2 on the focused row. A rename that only answers a double-click has no
   *  keyboard path at all (WCAG 2.1.1). Announced via `aria-keyshortcuts`. */
  onRename?: () => void;
  disabled?: boolean;
  /** Title/tooltip for the row. */
  title?: string;
  /** For a list with ONE tab stop that arrow keys move (roving tabindex):
   *  the list sets 0 on one row and -1 on the rest. Default 0. */
  tabIndex?: number;
  /** The button is the index and label only, and the trailing actions sit
   *  BESIDE it in the row rather than inside it: no button inside a button
   *  (axe `nested-interactive`), and the row's name is just its own text.
   *  Same look; `ref` and the keys go to that inner button. The History, Time
   *  Machine, Layers, Guides and Recent Colors lists use it; every other list
   *  is as before. */
  split?: boolean;
  /** With `split`: the row's name is being edited in place (a text box in
   *  `index` or `label`). The inner part is then not a button — no role, no
   *  tab stop, no keys — so the box sits inside no button (axe
   *  nested-interactive). Focus returns to it through `ref` once editing
   *  ends. The Layers list renames this way. */
  editing?: boolean;
  /** aria-label for the ✕ button. Default "Delete". */
  deleteLabel?: string;
  /** Restack controls (▲ / ▼), shown only when provided — shape rows have a
   *  draw order, text rows do not. The handler receives `shiftKey` so a
   *  Shift-click can mean "all the way" (ADR-044, shape z-order). */
  onMoveUp?: (shiftKey: boolean) => void;
  onMoveDown?: (shiftKey: boolean) => void;
  /** False disables the matching arrow — the row is already at that end. */
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  /** aria-labels for the arrows (icon-only buttons need one — #64). */
  moveUpLabel?: string;
  moveDownLabel?: string;
  className?: string;
}

export const ReselectBar = forwardRef<HTMLDivElement, ReselectBarProps>(
  (
    {
      label,
      index,
      size = "sm",
      actions,
      children,
      type = "redo",
      current = false,
      selected = false,
      onSelect,
      onShiftSelect,
      checked,
      onDelete,
      onDuplicate,
      disabled = false,
      title,
      tabIndex = 0,
      split = false,
      editing = false,
      deleteLabel,
      duplicateLabel,
      onRename,
      onMoveUp,
      onMoveDown,
      canMoveUp = true,
      canMoveDown = true,
      moveUpLabel,
      moveDownLabel,
      className,
    },
    ref,
  ) => {
    const t = useT();
    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (e.shiftKey && onShiftSelect) onShiftSelect();
        else onSelect();
      } else if ((e.key === "Delete" || e.key === "Backspace") && onDelete) {
        e.preventDefault();
        onDelete();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d" && onDuplicate) {
        // Keyboard parity with the ✕, which already answers Delete/Backspace.
        // An icon-only button that only works with a mouse is half a control.
        e.preventDefault();
        onDuplicate();
      } else if (e.key === "F2" && onRename) {
        e.preventDefault();
        onRename();
      }
    };

    const buttonProps = {
      role: "button" as const,
      tabIndex: disabled ? -1 : tabIndex,
      "aria-pressed": selected,
      "aria-current": current ? ("step" as const) : undefined,
      "aria-disabled": disabled || undefined,
      "aria-keyshortcuts": onRename ? "F2" : undefined,
      title,
      onClick: disabled
        ? undefined
        : (e: MouseEvent<HTMLDivElement>) => (e.shiftKey && onShiftSelect ? onShiftSelect() : onSelect()),
      onKeyDown,
    };
    const rowClass = cn(
      `full-width-badge type-${type}`,
      size === "lg" && "full-width-badge-lg",
      (selected || checked) && "is-selected",
      disabled && "is-disabled",
      className,
    );
    const content = (
      <>
        {checked !== undefined && (
          <input type="checkbox" checked={checked} readOnly tabIndex={-1} aria-hidden className="pointer-events-none" />
        )}
        {index !== undefined && <span className="history-index">{index}</span>}
        <span className="large-badge">
          {label}
          {checked && <span className="sr-only">{t("commands.ui.row.selected")}</span>}
        </span>
      </>
    );
    const rowActions = (
      <div className="row-actions">
        {actions}
        {onMoveUp && (
          <RowAction
            label={t("commands.ui.row.toFront", { move: moveUpLabel ?? t("commands.ui.row.forward") })}
            disabled={disabled || !canMoveUp}
            onClick={(e) => onMoveUp(e.shiftKey)}
          >
            <ChevronGlyph up />
          </RowAction>
        )}
        {onMoveDown && (
          <RowAction
            label={t("commands.ui.row.toBack", { move: moveDownLabel ?? t("commands.ui.row.backward") })}
            disabled={disabled || !canMoveDown}
            onClick={(e) => onMoveDown(e.shiftKey)}
          >
            <ChevronGlyph up={false} />
          </RowAction>
        )}
        {/* Duplicate then delete; delete stays rightmost, where it has
            always been. Reselect rows dropped both the d-pad and Duplicate
            for the canvas action bar (ShapeActionsOverlay); Layers keeps
            its Duplicate. */}
        {onDuplicate && (
          <RowAction
            icon={Copy}
            label={duplicateLabel ?? t("commands.ui.row.duplicate")}
            disabled={disabled}
            onClick={onDuplicate}
          />
        )}
        {onDelete && (
          <RowAction
            icon={DeleteGlyph}
            label={deleteLabel ?? t("commands.ui.row.delete")}
            disabled={disabled}
            onClick={onDelete}
          />
        )}
      </div>
    );

    if (split) {
      // The click stays on the row, so its padding opens it as before; a
      // click on the button bubbles here once, and the ✕ stops its own.
      const { onClick, ...keyboard } = buttonProps;
      return (
        <div className={rowClass} onClick={onClick}>
          <div ref={ref} {...(editing ? {} : keyboard)} className="reselect-bar-main">
            {content}
          </div>
          {rowActions}
          {children}
        </div>
      );
    }
    return (
      <div ref={ref} {...buttonProps} className={rowClass}>
        {content}
        {rowActions}
        {children}
      </div>
    );
  },
);
ReselectBar.displayName = "ReselectBar";
