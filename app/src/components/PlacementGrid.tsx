// A 3×3 placement grid — nine full-width buttons, one per cell of a 3×3 grid
// over the canvas. Clicking a cell centers the selected object in that ninth
// (the grid itself is never drawn). Same look as the other settings button rows
// (full-width `grid-cols-3` + `ToolButton`), with lucide align icons inside.
//
// Two uses, one component:
//   • persistent setting  — pass `value`; the chosen cell highlights (batch).
//   • momentary action     — omit `value`; clicking just fires (place now).
//
// Numpad maps spatially: 7/8/9 = top row, 4/5/6 = middle, 1/2/3 = bottom.
//
// INLINE (UI Refinement Day 5, 12-09-2026). `layout="inline"` is the compact
// form for a panel where placement is one setting among several (the Batch
// panels): the label on the left, a 3×3 of 28px dot cells on the right, one
// row of the panel instead of a full-width grid under its label. Same radio
// group, same names, same arrows and numpad. 28px is above WCAG 2.5.8's 24px
// minimum target; docs/06.3-UI-Exceptions.md records it. Default unchanged.
import { useEffect } from "react";
import type { ReactNode } from "react";
import {
  AlignVerticalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignLeft,
  AlignCenter,
  AlignRight,
} from "lucide-react";
import { ToolButton } from "@/components/ui/tool-button";
import { FieldLabel } from "@/components/ui/field-label";
import { useRadioGroup } from "@/components/ui/use-radio-group";
import { t, useT } from "@/lib/i18n";

export type PlacementCell =
  | "top-left"
  | "top-center"
  | "top-right"
  | "middle-left"
  | "center"
  | "middle-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

const CELLS: {
  id: PlacementCell;
  label: string;
  row: 0 | 1 | 2;
  /** Numpad code that maps to this cell (spatial layout). */
  numpad: string;
}[] = [
  { id: "top-left", get label() { return t("tools.placement.topLeft"); }, row: 0, numpad: "Numpad7" },
  { id: "top-center", get label() { return t("tools.placement.topCenter"); }, row: 0, numpad: "Numpad8" },
  { id: "top-right", get label() { return t("tools.placement.topRight"); }, row: 0, numpad: "Numpad9" },
  { id: "middle-left", get label() { return t("tools.placement.middleLeft"); }, row: 1, numpad: "Numpad4" },
  { id: "center", get label() { return t("tools.placement.center"); }, row: 1, numpad: "Numpad5" },
  { id: "middle-right", get label() { return t("tools.placement.middleRight"); }, row: 1, numpad: "Numpad6" },
  { id: "bottom-left", get label() { return t("tools.placement.bottomLeft"); }, row: 2, numpad: "Numpad1" },
  { id: "bottom-center", get label() { return t("tools.placement.bottomCenter"); }, row: 2, numpad: "Numpad2" },
  { id: "bottom-right", get label() { return t("tools.placement.bottomRight"); }, row: 2, numpad: "Numpad3" },
];

const CELL_IDS = CELLS.map((c) => c.id);

// Icon shows the vertical placement (top / middle / bottom row); the button's
// column within the 3-wide grid gives the horizontal placement.
const ROW_ICON = [
  AlignVerticalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
];

// `icons="text"`: where text sits in its box. The icon shows how the lines
// line up (the column); the button's row gives top, middle or bottom.
const COLUMN_ICON = [AlignLeft, AlignCenter, AlignRight];

export function PlacementGrid({
  value,
  onChange,
  disabled = false,
  label,
  /** Lightbulb-tooltip content shown next to `label`. Omit for a plain label. */
  info,
  numpadKeys = false,
  icons = "placement",
  name,
  layout = "stacked",
}: {
  value?: PlacementCell | null;
  onChange: (cell: PlacementCell) => void;
  disabled?: boolean;
  label?: string;
  info?: ReactNode;
  numpadKeys?: boolean;
  /** "placement" (default): row icons. "text": text-align icons by column. */
  icons?: "placement" | "text";
  /** The group's accessible name when there is no visible `label` (the
   *  section header already shows it). Defaults to `label`, then "Placement". */
  name?: string;
  /** `stacked` (default): label over a full-width grid of icon tiles.
   *  `inline`: label left, a compact 3×3 of dot cells right. */
  layout?: "stacked" | "inline";
}) {
  const t = useT();
  // One of nine, so a named radio group: the lit cell was the only thing that
  // said where the item sits, and a screen reader heard nine plain buttons.
  const radio = useRadioGroup({
    ids: CELL_IDS,
    selected: value ?? undefined,
    isDisabled: () => disabled,
    onSelect: onChange,
  });
  useEffect(() => {
    if (!numpadKeys || disabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable)
      )
        return;
      const cell = CELLS.find((c) => c.numpad === e.code);
      if (cell) {
        e.preventDefault();
        onChange(cell.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [numpadKeys, disabled, onChange]);

  if (layout === "inline") {
    return (
      <div data-slot="placement-inline" className="flex items-start justify-between gap-2">
        {label && <FieldLabel title={label} info={info} className="mt-1.5" />}
        <div
          {...radio.groupProps}
          aria-label={label ?? name ?? t("tools.placement.name")}
          className="ml-auto grid grid-cols-3 gap-1"
        >
          {CELLS.map(({ id, label: cellLabel }, i) => (
            <ToolButton
              key={id}
              {...radio.itemProps(i)}
              active={value === id}
              disabled={disabled}
              title={cellLabel}
              aria-label={cellLabel}
              onClick={() => onChange(id)}
              className="size-7 p-0"
            >
              <span aria-hidden className="size-1.5 rounded-full bg-current" />
            </ToolButton>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {label && <FieldLabel title={label} info={info} />}
      <div
        {...radio.groupProps}
        aria-label={label ?? name ?? t("tools.placement.name")}
        className="grid grid-cols-3 gap-2 [grid-auto-rows:1fr]"
      >
        {CELLS.map(({ id, label: cellLabel, row }, i) => {
          const Icon = icons === "text" ? COLUMN_ICON[i % 3] : ROW_ICON[row];
          return (
            <ToolButton
              key={id}
              {...radio.itemProps(i)}
              active={value === id}
              disabled={disabled}
              title={cellLabel}
              aria-label={cellLabel}
              onClick={() => onChange(id)}
            >
              <Icon />
            </ToolButton>
          );
        })}
      </div>
    </div>
  );
}
