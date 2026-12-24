import type { PinLabelStyle } from "@/lib/pinLabel";
import { useState } from "react";
import {
  Square,
  Circle,
  Minus,
  Hash,
  Type,
  ArrowRight,
  ArrowLeftRight,
  Shapes as ShapesIcon,
  MapPin,
  ArrowUpRight,
  Diamond,
  Star,
  Triangle,
} from "lucide-react";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { ToolModeToggle } from "@/components/ui/tool-mode-toggle";
import type { ToolMode } from "@/components/ui/tool-mode-toggle";
import { ColorSwatchGrid } from "@/components/ColorSwatchGrid";
import { SizeSlider } from "@/components/ui/size-slider";
import { ControlCluster } from "@/components/ui/tool-panel";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { PlacementGrid, type PlacementCell } from "@/components/PlacementGrid";
import type { ToolSettings } from "@/lib/types";
import type { ShapesMode } from "@/stores/useToolStore";
import { FILL_COLORS, FILL_PALETTE_KEY, TEXT_COLORS, TRANSPARENT, isTransparent } from "@/lib/colors";
import { useAnnotationStore } from "@/stores/useAnnotationStore";
import { FILL_FIRST_KINDS, SHAPE_KIND_NAME, SHAPE_NAME_KIND } from "@/lib/drawEditState";
import { cornerCount, strokeCornerOf } from "@/lib/shapeSloppiness";
import { CornerRadiusControl } from "./CornerRadiusControl";
import type { DiagramShapeName } from "@/lib/types";
import { isDiagramKind } from "@/lib/diagramShapes";
import { DIAGRAM_SHAPE_GROUPS } from "./diagramShapeIcons";
import { ControlRow } from "@/components/ui/control-row";
import { PinStepsControls } from "./PinStepsControls";
import { t, useT } from "@/lib/i18n";

// Six, laid out 3 × 2 — the same grid as Select → Selection, so the two
// "row of tiles" panels read as one family.
const SHAPES = [
  { id: "rect", get label() { return t("tools.shapes.rect"); }, icon: Square },
  { id: "circle", get label() { return t("tools.shapes.circle"); }, icon: Circle },
  { id: "line", get label() { return t("tools.shapes.line"); }, icon: Minus },
  { id: "diamond", get label() { return t("tools.shapes.diamond"); }, icon: Diamond },
  { id: "star", get label() { return t("tools.shapes.star"); }, icon: Star },
  { id: "triangle", get label() { return t("tools.shapes.triangle"); }, icon: Triangle },
] as const;

// Star points — numbers variant: a count, which a picture would not say better. 3 is the fewest that still
// reads as a star; 12 is where the tips start to blur into a sunburst.
const STAR_POINT_PRESETS = [3, 5, 8, 12] as const;

/** The Roman style's icon: lucide has none, so the numeral itself, drawn as
 *  an SVG on lucide's 24-unit box so the tile sizes it exactly like the icons
 *  beside it (Hash, Type) — `[&_svg]` sets every icon's size, stacked or not. */
function RomanGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <text x="12" y="17.5" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontSize="16" fontWeight="700">
        IV
      </text>
    </svg>
  );
}

const PIN_LABELS = [
  { id: "numbers", get label() { return t("tools.shapes.pinLabel.numbers"); }, icon: Hash },
  { id: "letters", get label() { return t("tools.shapes.pinLabel.letters"); }, icon: Type },
  { id: "roman", get label() { return t("tools.shapes.pinLabel.roman"); }, icon: RomanGlyph },
] as const;

const ARROW_STYLES = [
  { id: "single", get label() { return t("tools.shapes.arrowStyle.single"); }, icon: ArrowRight },
  { id: "double", get label() { return t("tools.shapes.arrowStyle.double"); }, icon: ArrowLeftRight },
] as const;

// The diagram groups' headings. `group` itself is an id, so it stays as it is.
const DIAGRAM_GROUP_NAME = {
  Flowchart: "tools.diagram.flowchart",
  Basic: "tools.diagram.basic",
  "Block arrows": "tools.diagram.blockArrows",
} as const;

const STROKE_WIDTH_PRESETS = [2, 4, 6, 8] as const;

// A fill-first shape's optional stroke: None first, because none is the
// default, then three widths. The width a stroke is turned on at when its
// color is picked while it is still None is the first real one.
const SHAPE_STROKE_PRESETS = [0, 2, 4, 8] as const;
const SHAPE_STROKE_ON = SHAPE_STROKE_PRESETS[1];

// Sloppiness presets — a ring per preset, true → hand-drawn (the preset-row
// icon set), same 4-above-the-track layout as Opacity. 0 (firm) is a real
// preset, then 25/50/100, so the hand-drawn range tops out at 100%.
const SLOPPINESS_PRESETS = [0, 25, 50, 100] as const;

const FILL_MODES = [
  { id: "none", get label() { return t("tools.shapes.fill.none"); } },
  { id: "solid", get label() { return t("tools.shapes.fill.solid"); } },
  { id: "gradient", get label() { return t("tools.shapes.fill.gradient"); } },
  { id: "pixelate", get label() { return t("tools.shapes.fill.pixelate"); } },
] as const;

// Gradient direction presets. `id` is the angle in degrees (string for the
// button group), label is a glyph hinting the direction.
const GRADIENT_DIRS = [
  { id: "0",   label: "→" },
  { id: "45",  label: "↘" },
  { id: "90",  label: "↓" },
  { id: "135", label: "↙" },
] as const;

type ShapeType = (typeof SHAPES)[number]["id"];

/** Shapes' sub-modes for the shared ToolModeToggle (icon tiles + per-mode
 *  SectionHeader title/info) — same 2-column icon-grid pattern Paint/Resize/
 *  Select/Crop already use. `shapes` isn't in the tool registry yet (still a
 *  LEGACY_SUBMODES entry in features/tools/toolModes.ts), so this stays local
 *  rather than exported — a registry migration is a separate session. */
const SHAPES_TOOL_MODES: readonly ToolMode<ShapesMode>[] = [
  {
    id: "shapes",
    get label() { return t("tools.shapes.title"); },
    icon: ShapesIcon,
    get info() { return t("tools.shapes.info"); },
  },
  {
    id: "pens",
    get label() { return t("tools.shapes.pins"); },
    icon: MapPin,
    get info() { return t("tools.shapes.pins.info"); },
  },
  {
    id: "arrows",
    get label() { return t("tools.shapes.arrows"); },
    icon: ArrowUpRight,
    get info() { return t("tools.shapes.arrows.info"); },
  },
];

interface ShapesSettingsProps {
  settings: ToolSettings;
  onChange: (s: ToolSettings) => void;
  activeMode?: ShapesMode;
  onModeChange?: (mode: ShapesMode) => void;
  /** Place the selected shape into one of the nine grid cells. */
  onPlace?: (cell: PlacementCell) => void;
  /** A shape is selected (created & selected / clicked / Reselect) → grid enabled. */
  canPlace?: boolean;
}

export function ShapesSettings({ settings, onChange, activeMode, onModeChange, onPlace, canPlace = false }: ShapesSettingsProps) {
  const t = useT();
  const [internalMode, setInternalMode] = useState<ShapesMode>("shapes");
  const mode = activeMode ?? internalMode;
  const currentShape = (settings.shape ?? "rect") as ShapeType;
  // A reselected star needs its Points slider even when the panel's tile says
  // something else — the tile is what you draw NEXT, not what is selected.
  const starSelected = useAnnotationStore((s) => s.editingShapeKind === 9);
  // Same for corners: a reselected rounded square shows its radius even when
  // the tile says Circle. Pins (5) re-edit as circles and have none.
  const editingKind = useAnnotationStore((s) => s.editingShapeKind);
  const editingShape = editingKind == null ? undefined : SHAPE_KIND_NAME[editingKind];
  const radiusOf = (name: string | undefined) =>
    name && cornerCount(name) > 0 ? name : null;
  const radiusShape = editingKind == null ? radiusOf(currentShape) : radiusOf(editingShape);
  // Fill first, or stroke first? The shape in hand decides — the reselected
  // one if there is one, else the tile. Everything with an interior on this
  // tab is fill first; the line (and a reselected pin or arrow) has only a
  // stroke, so it leads with that, like the Arrows tab.
  const fillFirst = FILL_FIRST_KINDS.has(editingKind ?? SHAPE_NAME_KIND[currentShape] ?? -1);
  // Arrows panel: the line arrow is picked (the default), or a diagram shape.
  // A reselected diagram shape shows its own controls whatever is picked —
  // the starPoints rule above.
  const arrowPicked = (settings.arrowShape ?? "arrow") === "arrow";
  const diagramInHand = !arrowPicked || (editingKind != null && isDiagramKind(editingKind));

  return (
    // data-draw-panel: clicking inside this panel must NOT commit a pending
    // shape edit, so stroke/color/shape tweaks live-update the overlay.
    <div data-draw-panel>
      <ToolModeToggle
        modes={SHAPES_TOOL_MODES}
        columns={3}
        // Compact (UI Refinement Day 3): compact tiles, inline rows, each
        // tab's preset dots in one disclosure at its foot. Adaptive (Day 6):
        // follows the Tools body's height.
        density="adaptive"
        activeMode={mode}
        onModeChange={(m) => {
          setInternalMode(m);
          onModeChange?.(m);
        }}
      >
        {(m) => {
          switch (m) {
            // ── Shapes ──
            case "shapes":
              return (
                <>
                  {/* Shape selector — stacked tiles (icon on top, label below). */}
                  <ToolButtonGroup
                    aria-label={t("tools.shapes.shape")}
                    stacked
                    compact
                    columns={3}
                    options={SHAPES}
                    value={currentShape}
                    onChange={(id) => onChange({ ...settings, shape: id })}
                  />

                  {/* THE COLOR PALETTE COMES FIRST (Chris, 11-19-2026) — a
                      design-system rule since, UI_CONSISTENCY §8: the color is
                      the first thing chosen about a shape, so it is the first
                      control under the tiles. A shape with an interior is
                      FILL FIRST: this is its fill, and its stroke is the
                      closed Stroke section at the foot. The line has no
                      interior, so its one color is its stroke and the width
                      follows it directly, as on the Arrows tab. */}
                  {fillFirst ? (
                    <ColorSwatchGrid
                      label={t("tools.fillColor")}
                      // Every site color, and the user's own edits of it
                      // (Chris, 11-24-2026) — one palette with the Arrows
                      // tab's Fill Color.
                      colors={FILL_COLORS}
                      paletteKey={FILL_PALETTE_KEY}
                      // Hold Alt over it for opacity steps (mock-up D).
                      opacity
                      value={
                        settings.shapeFillMode === "none" ? TRANSPARENT : settings.shapeFillColor
                      }
                      // A reselected older shape may be a gradient or a
                      // pixelate box: then no swatch is its fill, and picking
                      // one makes it a solid. An outline-only one lights the
                      // checkerboard: no fill IS a transparent fill.
                      selected={
                        settings.shapeFillMode === "solid" || settings.shapeFillMode === "none"
                      }
                      onChange={(color) =>
                        onChange(
                          isTransparent(color)
                            ? {
                                ...settings,
                                // Transparent is NO fill — so a shape with no
                                // stroke either gets one, or it would be an
                                // invisible object (ShapeStrokeSection's rule).
                                shapeFillMode: "none",
                                shapeStrokeWidth: settings.shapeStrokeWidth || SHAPE_STROKE_ON,
                              }
                            : { ...settings, shapeFillMode: "solid", shapeFillColor: color },
                        )
                      }
                    />
                  ) : (
                    <StrokeFirst settings={settings} onChange={onChange} shape={editingShape ?? currentShape} />
                  )}

                  {/* Points — the star only. The count lives on the star rather
                      than the triangle because a star with 4 or 8 points is
                      still a star; a triangle with 5 is a pentagon. */}
                  {(currentShape === "star" || starSelected) && (
                    <ControlCluster>
                      <SizeSlider
                        layout="inline"
                        label={t("tools.shapes.points")}
                        value={settings.starPoints ?? 5}
                        onChange={(v) => onChange({ ...settings, starPoints: v })}
                        presets={STAR_POINT_PRESETS}
                        variant="numbers"
                      />
                    </ControlCluster>
                  )}

                  {/* Corner Radius — every shape with corners (not the circle
                      or the line). Sets all corners at once; the dots inside
                      the corners on the canvas do the same, and Shift-drag on
                      one rounds that corner only, which reads here as Mixed.
                      Hold Alt over it to pick one corner, and the reset
                      arrow squares them all (CornerRadiusControl). */}
                  {radiusShape && (
                    <CornerRadiusControl shape={radiusShape} settings={settings} onChange={onChange} />
                  )}

                  {/* Sloppiness — how hand-drawn the shape is, firm (0) →
                      hand-drawn (100). The stroke roams, and the fill roams
                      with it (`sloppy_fill_outline`), so a strokeless
                      fill-first shape is hand-drawn too. */}
                  <ControlCluster>
                    <SizeSlider
                      layout="inline"
                      label={t("tools.shapes.sloppiness")}
                      value={settings.sloppiness ?? 0}
                      onChange={(v) => onChange({ ...settings, sloppiness: v })}
                      presets={SLOPPINESS_PRESETS}
                      variant="sloppiness"
                      unit="%"
                    />
                  </ControlCluster>

                  {fillFirst && <ShapeStrokeSection settings={settings} onChange={onChange} shape={editingShape ?? currentShape} />}
                </>
              );

            // ── Pins ── click the image to drop an auto-sequenced callout
            // disc. A static body: pin label style → size → color.
            case "pens":
              return (
                <>
                  {/* Pin label style: Numbers / Letters / Roman, three in one
                      row (Chris, 12-01-2026) — first, above the size. Stacked
                      tiles like the Shape picker (Chris, 12-02-2026). */}
                  <ToolButtonGroup
                    aria-label={t("tools.shapes.pinLabel")}
                    stacked
                    compact
                    columns={3}
                    options={PIN_LABELS}
                    value={settings.pinLabel ?? "numbers"}
                    onChange={(id) =>
                      onChange({ ...settings, pinLabel: id as PinLabelStyle })
                    }
                  />

                  {/* Next number (insert a step) and Renumber. */}
                  <PinStepsControls style={settings.pinLabel ?? "numbers"} />

                  {/* Color (pin fill), then the pin's size — which reuses the
                      Stroke Width slider. Palette first, as on every tab. */}
                  <StrokeFirst settings={settings} onChange={onChange} colorLabel={t("tools.color")} />
                </>
              );

            // ── Arrows & Diagram Shapes ── the line arrow (Single / Double),
            // then 30 diagram shapes in three groups. One pick across all
            // four rows: `arrowShape` is "arrow" or a diagram shape's name.
            case "arrows":
              return (
                <>
                  {/* Stroke Color, then Stroke Width, ABOVE the shape tiles
                      (Chris, 11-23-2026): an arrow is only a stroke and a
                      diagram shape is read by its outline, so the color and
                      width come first, then Arrows · Flowchart · Basic ·
                      Block arrows. */}
                  <StrokeFirst settings={settings} onChange={onChange} shape={editingShape} />

                  <ControlRow label={t("tools.shapes.arrowStyle")}>
                    {({ labelId }) => (
                      <ToolButtonGroup
                        aria-labelledby={labelId}
                        stacked
                        compact
                        options={ARROW_STYLES}
                        value={arrowPicked ? (settings.arrowStyle ?? "single") : undefined}
                        onChange={(id) =>
                          onChange({
                            ...settings,
                            arrowShape: "arrow",
                            arrowStyle: id as "single" | "double",
                          })
                        }
                      />
                    )}
                  </ControlRow>

                  {DIAGRAM_SHAPE_GROUPS.map(({ group, options }) => (
                    <ControlRow label={t(DIAGRAM_GROUP_NAME[group])}>
                      {({ labelId }) => (
                        <ToolButtonGroup
                          key={group}
                          aria-labelledby={labelId}
                          stacked
                          compact
                          columns={3}
                          options={options}
                          value={arrowPicked ? undefined : (settings.arrowShape as DiagramShapeName)}
                          onChange={(id) => onChange({ ...settings, arrowShape: id })}
                        />
                      )}
                    </ControlRow>
                  ))}

                  {/* Sloppiness — a diagram shape only; the arrow has none. */}
                  {diagramInHand && (
                    <ControlCluster>
                      <SizeSlider
                        layout="inline"
                        label={t("tools.shapes.sloppiness")}
                        value={settings.sloppiness ?? 0}
                        onChange={(v) => onChange({ ...settings, sloppiness: v })}
                        presets={SLOPPINESS_PRESETS}
                        variant="sloppiness"
                        unit="%"
                      />
                    </ControlCluster>
                  )}

                  {/* Every diagram shape is closed, so every one fills. */}
                  {diagramInHand && <FillSection settings={settings} onChange={onChange} />}
                </>
              );
          }
        }}
      </ToolModeToggle>

      {/* Placement, collapsed (Chris, 09-30-2026). It took the disclosure
          FROM the Stroke Stabilizer, which people should see rather than have
          to open; placing from a 9-cell grid is the recognisable thing that
          can wait. Since 10-05-2026 the header is named for what is inside,
          so the grid carries no second heading; its accessible name is still
          "Placement". No closed summary: the grid holds no state between
          uses. */}
      {onPlace && (
        <CollapsibleSection
          label={t("tools.placement.name")}
          density="compact"
          info={
            canPlace
              ? t("tools.shapes.place.info")
              : t("tools.shapes.place.none")
          }
        >
          <PlacementGrid
            disabled={!canPlace}
            numpadKeys={canPlace}
            onChange={onPlace}
          />
        </CollapsibleSection>
      )}
    </div>
  );
}

type PanelProps = Pick<ShapesSettingsProps, "settings" | "onChange">;

/** Stroke Color, then Stroke Width — the two controls of everything that is
 *  drawn as a stroke: the line, the arrow, a diagram shape's outline, and a
 *  pin (whose "stroke width" is its size, and whose color is just Color).
 *  One component so the order is one decision: the palette first. */
function StrokeFirst({
  settings,
  onChange,
  colorLabel,
  shape,
}: PanelProps & {
  colorLabel?: string;
  /** The shape the width is for: its presets are drawn as that shape's own
   *  corner, bent by its Corner Radius. */
  shape?: string;
}) {
  const t = useT();
  return (
    <>
      <ColorSwatchGrid
        label={colorLabel ?? t("tools.strokeColor")}
        colors={TEXT_COLORS}
        transparent={false}
        // The stroke's opacity, in the color: drawn opaque into a tile and
        // composited once, so joins never darken (op log v18, ADR-114).
        opacity
        value={settings.strokeColor}
        onChange={(color) => onChange({ ...settings, strokeColor: color })}
      />
      <ControlCluster>
        <SizeSlider
          layout="inline"
          label={t("tools.strokeWidth")}
          value={settings.strokeWidth}
          min={1}
          max={10}
          onChange={(v) => onChange({ ...settings, strokeWidth: v })}
          presets={STROKE_WIDTH_PRESETS}
          variant="stroke"
          corner={strokeCornerOf(shape, settings.cornerRadii)}
        />
      </ControlCluster>
    </>
  );
}

/** Stroke — a fill-first shape's optional outline, closed like Placement.
 *  None is the default (Chris, 11-19-2026: "default stroke is none"), and the
 *  shut header says so, or says the width once there is one, so a stroke
 *  that is ON is never hidden.
 *
 *  Picking a Stroke Color while the stroke is still None turns it on at the
 *  first width: a color click that changed nothing on the canvas would read
 *  as broken. An OUTLINE-ONLY shape (a reselected older one) cannot go back
 *  to None — with no fill either it would be an invisible object. */
function ShapeStrokeSection({ settings, onChange, shape }: PanelProps & { shape: string | undefined }) {
  const t = useT();
  const width = settings.shapeStrokeWidth;
  const least = settings.shapeFillMode === "none" ? 1 : 0;
  return (
    <CollapsibleSection label={t("tools.shapes.stroke")} density="compact" summary={width > 0 ? `${width} px` : t("tools.shapes.stroke.none")}>
      <ColorSwatchGrid
        label={t("tools.strokeColor")}
        colors={TEXT_COLORS}
        transparent={false}
        opacity
        value={settings.shapeStrokeColor}
        selected={width > 0}
        onChange={(color) =>
          onChange({
            ...settings,
            shapeStrokeColor: color,
            shapeStrokeWidth: width > 0 ? width : SHAPE_STROKE_ON,
          })
        }
      />
      <ControlCluster>
        <SizeSlider
          layout="inline"
          label={t("tools.strokeWidth")}
          value={width}
          valueDisplay={width > 0 ? undefined : t("tools.shapes.stroke.none")}
          onChange={(v) => onChange({ ...settings, shapeStrokeWidth: Math.max(least, v) })}
          presets={SHAPE_STROKE_PRESETS}
          // Each width is drawn as the shape's own corner, bent by its
          // Corner Radius; 0 draws "no stroke".
          variant="stroke"
          corner={strokeCornerOf(shape, settings.cornerRadii)}
        />
      </ControlCluster>
    </CollapsibleSection>
  );
}

/** Fill — None / Solid / Gradient / Pixelate, and each one's controls. The
 *  DIAGRAM shapes' section only since 11-19-2026: the Shapes tab's shapes are
 *  fill first, so their fill is the Fill Color palette at the top of the
 *  panel and this dropdown left that tab.
 *
 *  Collapsed, like Placement (Chris, 11-07-2026: "treat like placement and
 *  do a closed dropdown"). The header is the word itself, so the mode tiles
 *  carry no second heading; their accessible name is still "Fill". The
 *  closed summary shows the mode, so a fill that is ON is never hidden. */
function FillSection({ settings, onChange }: PanelProps) {
  const t = useT();
  const mode = settings.fillMode ?? "none";
  return (
    <CollapsibleSection
      label={t("tools.shapes.fill")}
      density="compact"
      summary={FILL_MODES.find((m) => m.id === mode)?.label}
    >
      <ToolButtonGroup
        aria-label={t("tools.shapes.fill")}
        options={FILL_MODES}
        value={mode}
        onChange={(id) =>
          onChange({ ...settings, fillMode: id as ToolSettings["fillMode"] })
        }
      />

      {settings.fillMode === "solid" && (
        <ColorSwatchGrid
          label={t("tools.fillColor")}
          colors={FILL_COLORS}
          paletteKey={FILL_PALETTE_KEY}
          opacity
          value={settings.fillColor}
          onChange={(color) => onChange({ ...settings, fillColor: color })}
        />
      )}

      {settings.fillMode === "gradient" && (
        <div className="space-y-3">
          {/* The grid's own label slot, not a span above a grid that also
              said "Color": two words for one row, and two radio groups both
              named "Color". */}
          <ColorSwatchGrid
            label={t("tools.shapes.from")}
            opacity
            colors={TEXT_COLORS}
            value={settings.fillColor}
            onChange={(color) => onChange({ ...settings, fillColor: color })}
          />
          <ColorSwatchGrid
            label={t("tools.shapes.to")}
            opacity
            colors={TEXT_COLORS}
            value={settings.fillColor2}
            onChange={(color) => onChange({ ...settings, fillColor2: color })}
          />
          <ControlRow label={t("tools.shapes.direction")}>
            {({ labelId }) => (
              <ToolButtonGroup
                aria-labelledby={labelId}
                options={GRADIENT_DIRS}
                value={
                  String(settings.gradientAngle ?? 0) as
                    (typeof GRADIENT_DIRS)[number]["id"]
                }
                onChange={(id) =>
                  onChange({ ...settings, gradientAngle: Number(id) })
                }
              />
            )}
          </ControlRow>
        </div>
      )}

      {settings.fillMode === "pixelate" && (
        <div className="space-y-2">
          <ControlCluster>
            <SizeSlider
              layout="inline"
              label={t("tools.blockSize")}
              value={settings.fillBlock ?? 16}
              min={4}
              max={64}
              unit="px"
              onChange={(v) => onChange({ ...settings, fillBlock: v })}
            />
          </ControlCluster>
          <p className="text-2xs leading-relaxed text-theme-muted-foreground">
            {t("tools.shapes.fill.pixelate.body")}
          </p>
        </div>
      )}
    </CollapsibleSection>
  );
}
