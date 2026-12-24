// Shapes › Corner Radius (Chris, 11-25-2026 — mock-up F).
//
//   Corner Radius            ↺  24px        ← the arrow squares every corner
//   ( 0 )  ( 8 )  ( 24 )  ( 64 )            ← presets …
//   ──────────●───────────────
//
// HOLD ALT (⌥ Option) with the pointer or focus on the row and the presets
// become the corners: All, then each corner with its own radius. Pick one and
// the slider and presets move THAT corner only — the label says which
// ("Corner Radius · Top Left") and the shape's edit overlay lights its dot —
// until All is picked again (Alt, All) or the arrow resets. The same move as
// Fill Color's opacity (Alt over the row shows its other form), and the panel
// spelling of the canvas's Shift-drag on one corner dot.
//
// A star rounds every point alike (one radius), so it has no corners to pick.
//
// ONE COMPONENT FOR EVERY CORNER RADIUS (Chris, 12-01-2026), two variants:
//   • `shape` (default) — the above, with small print under the track that is
//     also a button: "One corner · Alt" (RowModes, the swatch rows' spelling).
//     A click pins the corners open without the key; a corner picked, or
//     Escape, closes them.
//   • `box` — one radius for a whole box (Text › Background, Batch › Text).
//     A slider since the presets rule (12-10-2026: a control that was only
//     presets becomes a slider, its presets over the track when there is
//     room). It was three discrete radii; any radius is safe, since the
//     engine keeps the speech bubble's tail clear of the rounded corners
//     whatever their size (Rust `build_annotation_tile`, `rad_eff`). Pill is
//     the 999 sentinel, clamped to half the shorter side when drawn, so it IS
//     a pill on any box under 1998px; only it is labelled "· Pill". A typed
//     200–998 is drawn as that radius, clamped the same way: a pill on a
//     small box, a rounded rectangle on a big one, so it is not called a
//     pill and does not light the Pill preset.
import { useEffect, useRef, useState } from "react";
import { SizeSlider } from "@/components/ui/size-slider";
import { RowModeButton, RowModes } from "@/components/ui/row-mode";
import { ToolButton } from "@/components/ui/tool-button";
import { useRadioGroup } from "@/components/ui/use-radio-group";
import { useAltOverRow } from "@/hooks/useAltOverRow";
import { useKeepFocusOnSwap } from "@/hooks/useKeepFocusOnSwap";
import { ModeRing } from "@/components/ui/mode-ring";
import { usePanelFrame } from "@/components/ui/panel-density";
import { useCornerFocusStore } from "@/stores/useCornerFocusStore";
import { canonicalCornerRadii, cornerCount } from "@/lib/shapeSloppiness";
import type { ToolSettings } from "@/lib/types";
import { t, useT } from "@/lib/i18n";

/** Corner radius presets, px — numbers variant like Points. Square, a soft
 *  round, a card, and a pill on most shapes (the engine clamps to what fits). */
const CORNER_RADIUS_PRESETS = [0, 8, 24, 64] as const;

/** Each shape's corners, in `cornerRadii` order (shapeSloppiness.ts). */
const CORNER_NAMES = {
  rect: ["tools.corner.topLeft", "tools.corner.topRight", "tools.corner.bottomRight", "tools.corner.bottomLeft"],
  diamond: ["tools.corner.top", "tools.corner.right", "tools.corner.bottom", "tools.corner.left"],
  triangle: ["tools.corner.top", "tools.corner.bottomRight", "tools.corner.bottomLeft"],
} as const;
const cornerNames = (shape: string): string[] =>
  shape in CORNER_NAMES ? CORNER_NAMES[shape as keyof typeof CORNER_NAMES].map((key) => t(key)) : [];

/** A 16 px outline of the shape with a dot on each of `lit` vertices. */
const VERTICES: Record<string, readonly [number, number][]> = {
  rect: [[3, 3], [13, 3], [13, 13], [3, 13]],
  diamond: [[8, 2], [14, 8], [8, 14], [2, 8]],
  triangle: [[8, 2], [14, 13], [2, 13]],
};

function CornerGlyph({ shape, lit }: { shape: string; lit: readonly number[] }) {
  const v = VERTICES[shape] ?? VERTICES.rect;
  return (
    <svg viewBox="0 0 16 16" aria-hidden className="size-4">
      <polygon
        points={v.map(([x, y]) => `${x},${y}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.25}
        strokeLinejoin="round"
        opacity={0.6}
      />
      {lit.map((i) => (
        <circle key={i} cx={v[i][0]} cy={v[i][1]} r={1.9} fill="currentColor" />
      ))}
    </svg>
  );
}

interface ShapeProps {
  variant?: "shape";
  /** The shape whose corners these are (the reselected one, else the tile). */
  shape: string;
  settings: ToolSettings;
  onChange: (s: ToolSettings) => void;
}

interface BoxProps {
  variant: "box";
  /** The box's one radius, px (999 = pill). */
  value: number;
  onChange: (radius: number) => void;
  label?: string;
}

export type CornerRadiusControlProps = ShapeProps | BoxProps;

export function CornerRadiusControl(props: CornerRadiusControlProps) {
  return props.variant === "box" ? <BoxCornerRadius {...props} /> : <ShapeCornerRadius {...props} />;
}

/** A box's corner presets: Square, Rounded, Round, Pill. The track is on
 *  their scale (an equal segment each), so most of it is the useful 0–64px
 *  and the last stretch runs out to Pill. */
const BOX_CORNER_RADII = [0, 16, 64, 999] as const;
/** The Pill sentinel (the engine clamps it to half the shorter side). */
const PILL = 999;
const boxName = (r: number) =>
  t(r <= 0 ? "tools.corner.square" : r >= PILL ? "tools.corner.pill" : r <= 16 ? "tools.corner.rounded" : "tools.corner.round");

function BoxCornerRadius({ value, onChange, label: ownLabel }: BoxProps) {
  const t = useT();
  const label = ownLabel ?? t("tools.corner.label");
  const pill = value >= PILL;
  return (
    <SizeSlider
      layout="inline"
      // The label names the pill; the range keeps one name throughout.
      label={pill ? t("tools.corner.labelPill", { label }) : label}
      name={label}
      value={Math.max(0, value)}
      min={0}
      max={999}
      onChange={onChange}
      presets={BOX_CORNER_RADII}
      variant="numbers"
      unit="px"
      renderPreset={(r) => (
        <span className="font-mono text-xs text-theme-foreground" title={boxName(r)}>
          {r === 999 ? t("tools.corner.pill") : r}
        </span>
      )}
      edited={{ isEdited: value > 0, onReset: () => onChange(0), dot: false }}
    />
  );
}

function ShapeCornerRadius({ shape, settings, onChange }: ShapeProps) {
  const t = useT();
  const radii = canonicalCornerRadii(shape, settings.cornerRadii);
  const cornersUsed = cornerCount(shape);
  const names = cornerNames(shape);
  const perCorner = cornersUsed > 1 && names.length === cornersUsed;

  const stored = useCornerFocusStore((s) => s.corner);
  const setCorner = useCornerFocusStore((s) => s.setCorner);
  const corner = perCorner && stored !== null && stored < cornersUsed ? stored : null;
  // A different shape in hand has different corners: start from All. And the
  // panel closing leaves no corner lit on the canvas.
  useEffect(() => setCorner(null), [shape, setCorner]);
  useEffect(() => () => setCorner(null), [setCorner]);

  const { alt: altHeld, handlers } = useAltOverRow(perCorner);
  // "One corner" was clicked: the corners without a held key (touch, or
  // anyone who'd rather click). A corner picked closes them.
  const [pinned, setPinned] = useState(false);
  const alt = perCorner && (altHeld || pinned);
  const pick = (c: number | null) => {
    setCorner(c);
    setPinned(false);
  };
  // The swap unmounts a focused preset (Alt down) or corner tile (Alt up):
  // hand focus to the picked corner, or back to the slider.
  const rowRef = useRef<HTMLDivElement>(null);
  useKeepFocusOnSwap(rowRef, alt, (root) =>
    alt
      ? root.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')
      : root.querySelector<HTMLElement>('input[type="range"]'),
  );

  // IN A TOOLS PANEL (owner, 12-14-2026) the row is the inline one, like
  // every other Tools slider: in a short window (compact, or a laptop's
  // regular) it is label | track | ↺ · box on ONE line, and only a tall
  // window stacks it with its presets over the track. On one line the label
  // stays "Corner Radius" (a corner's name would crush the track; the small
  // print under the row names it) while the range and its box keep the full
  // name. Outside a Tools panel the row keeps its stacked form.
  const frame = usePanelFrame();
  const framed = frame != null;
  const oneLine = framed && frame !== "comfortable";
  const fullLabel = corner !== null ? t("tools.corner.labelOne", { corner: names[corner] }) : t("tools.corner.label");

  const used = radii.slice(0, cornersUsed);
  const mixed = used.some((r) => r !== used[0]);
  const value = corner !== null ? radii[corner] : Math.max(...used);
  const set = (v: number) =>
    onChange({
      ...settings,
      cornerRadii:
        corner !== null
          ? [0, 1, 2, 3].map((i) => (i === corner ? v : radii[i])) as [number, number, number, number]
          : [v, v, v, v],
    });

  // The tiles: one radio group, like every row of tiles (UI_CONSISTENCY §7).
  const ids = ["all", ...names.map((_, i) => String(i))];
  const radio = useRadioGroup({
    ids,
    selected: corner === null ? "all" : String(corner),
    isDisabled: () => false,
    onSelect: (id) => pick(id === "all" ? null : Number(id)),
  });
  const tiles = alt ? (
    <div
      {...radio.groupProps}
      aria-label={t("tools.corner.group")}
      className={`grid gap-1.5 ${cornersUsed === 4 ? "grid-cols-5" : "grid-cols-4"}`}
    >
      {ids.map((id, i) => {
        const all = id === "all";
        const name = all ? t("tools.corner.allCorners") : names[i - 1];
        const radius = all ? used[0] : radii[i - 1];
        return (
          <ToolButton
            key={id}
            {...radio.itemProps(i)}
            active={all ? corner === null : corner === i - 1}
            aria-label={
              all && mixed
                ? t("tools.corner.tileMixed", { corner: name })
                : t("tools.corner.tile", { corner: name, radius })
            }
            title={name}
            onClick={() => pick(all ? null : i - 1)}
            className="flex-col gap-1 px-0 py-1.5"
          >
            <CornerGlyph
              shape={shape}
              lit={all ? names.map((_, k) => k) : [i - 1]}
            />
            <span className="font-mono text-2xs font-normal">{all ? t("tools.corner.all") : radius}</span>
          </ToolButton>
        );
      })}
    </div>
  ) : undefined;

  return (
    <div
      {...handlers}
      ref={rowRef}
      className="relative space-y-1.5"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !pinned) return;
        e.stopPropagation();
        setPinned(false);
      }}
    >
      {/* The mode ring (Compare's): Alt is showing the corners, or one
          corner is being edited on its own. */}
      {(alt || corner !== null) && <ModeRing inset={6} radius={10} thickness={2} />}
      <SizeSlider
        layout={framed ? "inline" : "stacked"}
        label={oneLine ? t("tools.corner.label") : fullLabel}
        name={fullLabel}
        value={value}
        valueDisplay={corner === null && mixed ? t("tools.corner.mixed") : undefined}
        valueHint={perCorner ? (corner !== null ? t("tools.corner.hintOne") : t("tools.corner.hintAll")) : undefined}
        onChange={set}
        presets={CORNER_RADIUS_PRESETS}
        presetsSlot={oneLine ? undefined : tiles}
        variant="numbers"
        unit="px"
        // The drag-or-type number box, as on every slider in the Tools card
        // (the presets rule, 12-10-2026); "Mixed" shows as text.
        editableValue
        min={0}
        max={999}
        // The reset arrow (as on Scale and Quality) squares every corner in
        // one click — the way back from a one-corner Shift-drag. No "changed
        // on this photo" dot: a shape's corners aren't per-photo.
        edited={{
          isEdited: used.some((r) => r > 0),
          onReset: () => {
            pick(null);
            onChange({ ...settings, cornerRadii: [0, 0, 0, 0] });
          },
          dot: false,
        }}
      />
      {/* On one line the corners need the row's full width, so they open
          under it instead of in the track's column. */}
      {oneLine && tiles}
      {/* The small print: the Alt form, said where it can be clicked. */}
      {perCorner && (
        <RowModes>
          <RowModeButton
            keyHint="Alt"
            how="hold"
            active={alt || corner !== null}
            onClick={() => setPinned((p) => !p)}
            // The name holds the words shown: "One corner", or once a corner is
            // picked, its name (axe label-content-name-mismatch).
            aria-label={
              corner !== null
                ? t("tools.corner.pickedName", { corner: names[corner] })
                : t("tools.corner.oneName")
            }
          >
            {corner !== null ? names[corner] : t("tools.corner.one")}
          </RowModeButton>
        </RowModes>
      )}
    </div>
  );
}
