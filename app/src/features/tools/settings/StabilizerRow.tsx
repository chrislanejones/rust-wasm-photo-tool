import { ControlRow } from "@/components/ui/control-row";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { labelFor } from "@/features/registry/defineFeature";
import { stabilizerFeature, type StabilizerLevel as Level } from "./stabilizer.feature";

/** Stroke-stabilizer strength (off → high leash). Off by default.
 *
 *  THE SINGLE COPY of the level table is `stabilizer.feature.ts`, which the
 *  canvas menu reads too. The multi-tool plan
 *  (`docs/Stroke-Stabilizer-Multi-Tool-Plan.md` §2) is explicit that it must
 *  not be duplicated once a second surface renders it. */
const STABILIZER_LEVELS = stabilizerFeature.setting.options;

interface Props {
  /** Current level. `undefined` is tolerated and reads as "off" — the setting
   *  predates several of its consumers. */
  value: Level | undefined;
  onChange: (level: Level) => void;
  /** Overrides the label. The pen stabilizes anchor/handle DRAGGING rather
   *  than a painted line, so it needs to say something different (plan §6). */
  label?: string;
  /** Compact tiles (`ToolButton stacked compact`) for a compact panel
   *  (UI Refinement Day 3). Same four levels and labels; 8px padding and a
   *  20px icon instead of 12px and 24px, so a tile is still over 44px tall. */
  compact?: boolean;
}

/**
 * The Stroke Stabilizer control — a pulled-string "lazy mouse" leash that
 * smooths shaky drags.
 *
 * Presentational only: it owns the level table and nothing else. Every panel
 * that renders it reads and writes the SAME `ToolSettings` field, because a
 * person who turns stabilization on because their hand shakes wants it on
 * everywhere, not once per tool.
 */
export function StabilizerRow({ value, onChange, label = labelFor(stabilizerFeature, "panel"), compact = false }: Props) {
  return (
    // A ControlRow with no value slot: the lit tile already says the level.
    // The radio group is named by the label on screen, not a repeat of it.
    // Four stacked tiles in one row — the Shapes picker's icon-over-label
    // tile, so the trail behind the pen shows the level at a glance.
    <ControlRow label={label}>
      {({ labelId }) => (
        <ToolButtonGroup
          aria-labelledby={labelId}
          stacked
          compact={compact}
          columns={4}
          options={STABILIZER_LEVELS}
          value={value ?? "off"}
          onChange={(id) => onChange(id as Level)}
        />
      )}
    </ControlRow>
  );
}
