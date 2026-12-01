import { Frame, Grid3x3, LayoutGrid, Ruler } from "lucide-react";
import { SizeSlider } from "@/components/ui/size-slider";
import { PALETTE } from "@/lib/colors";
import { ColorSwatchGrid } from "@/components/ColorSwatchGrid";
import { SectionHeader } from "@/components/ui/section-header";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import type { GridKind, Preferences, RulerUnit } from "@/lib/preferences";
import { ControlRow } from "@/components/ui/control-row";
import { usePublishPanelActions } from "@/features/tools/panelActions";

/**
 * Rulers & Grid — non-destructive canvas overlays persisted via
 * `lib/preferences.ts` (`usePreferences`, localStorage `image-horse-prefs`):
 * - Rulers — top + left rulers whose tick labels track the zoom level.
 * - Grid — a composition overlay: uniform squares, golden-ratio guides, or an
 *   N×M division. Color + opacity apply to every layout.
 *
 * ⚠️ RENDERED IN TWO PLACES AT TWO WIDTHS: the Settings modal (wide) and the
 * tool sidebar (narrow, Edit → Rulers and Grid). It is built for the NARROW
 * one, because that is the one that breaks — the previous version used
 * full-width `ToggleButtonGroup` rows and the third Layout button was clipped
 * off the right edge in the sidebar.
 *
 * So it uses the same primitives every other tool panel uses rather than its
 * own: `SectionHeader` for the title + lightbulb, `ToolButtonGroup` for the
 * pick-one rows (the Stroke Stabilizer pattern — it wraps on a `columns` grid
 * instead of one squeezed row), and `ColorSwatchGrid` for the color.
 *
 * And the prose is in the lightbulbs, not the panel. A tool panel is
 * button-only; the explanation hides behind the info icon (`SectionHeader`'s
 * own doc says so, and the paragraphs here were what pushed the controls out
 * of the visible area).
 */
interface RulersGridsPaneProps {
  /** The draft being edited (owned by the Settings modal). */
  value: Preferences;
  /** Patch the draft; the Settings footer's Apply commits it. */
  onChange: (patch: Partial<Preferences>) => void;
}

const RULER_UNITS: { id: RulerUnit; label: string }[] = [
  { id: "px", label: "Pixels" },
  { id: "in", label: "Inches" },
  { id: "cm", label: "Cm" },
];

const GRID_LAYOUTS: { id: GridKind; label: string; icon: typeof Grid3x3 }[] = [
  { id: "square", label: "Square", icon: Grid3x3 },
  { id: "golden", label: "Golden", icon: Frame },
  { id: "grid", label: "Grid", icon: LayoutGrid },
];

/** Fixed, high-contrast set — a grid overlay has to read against an arbitrary
 *  photo, so this is a functional palette, not a creative one. `allowCustom`
 *  is off for that reason: the user's saved paint colors are the wrong list
 *  to offer here. Two full rows of 7 (no checkerboard, no "+"): the
 *  high-contrast five first, then the site's hues and grays. */
const GRID_COLORS: readonly string[] = [
  "#ffffff", "#000000", "#ef4444", "#22c55e", "#06b6d4", PALETTE.yellow, PALETTE.orange,
  PALETTE.blue, PALETTE.violet, PALETTE.pink, PALETTE.teal, PALETTE.brown, PALETTE.gray, "#d4d4d4",
];

export function RulersGridsPane({ value, onChange }: RulersGridsPaneProps) {
  // The right-click menu's two switches (panelActions.ts): this pane's own.
  usePublishPanelActions("edit/rulers", [
    { id: "rulers", label: value.rulers ? "Hide rulers" : "Show rulers", run: () => onChange({ rulers: !value.rulers }) },
    { id: "grid", label: value.grid ? "Hide grid" : "Show grid", run: () => onChange({ grid: !value.grid }) },
  ]);
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <SectionHeader
          title="Rulers and Grid"
          info={
            <>
              <strong className="font-semibold text-theme-foreground">
                Rulers
              </strong>{" "}
              draws top and left rulers along the canvas; the tick labels track
              the zoom level. Inches and centimetres are derived at 96&nbsp;DPI
              — a web image has no physical size of its own, so that is a fixed
              convention rather than a print measurement.{" "}
              <strong className="font-semibold text-theme-foreground">
                Grid
              </strong>{" "}
              is a non-destructive overlay to guide composition and alignment.
              It is drawn over the canvas and never touches the image, so it is
              absent from every export.
            </>
          }
        />
        {/* ONE button per feature, lit when it is on — not two Off/On pairs.
            Four buttons to say two booleans meant the segmented control had to
            spell out the state it was already showing, and "Off" lit up is a
            confusing thing to look at. Both toggles live in one group now
            because they are peers, which is also what puts them side by side.
            Per-option `active` is what makes an independent pair expressible
            in this primitive at all. */}
        <ToolButtonGroup<"rulers" | "grid">
          options={[
            { id: "rulers", label: "Rulers", icon: Ruler, active: value.rulers },
            { id: "grid", label: "Grid", icon: Grid3x3, active: value.grid },
          ]}
          onChange={(id) =>
            id === "rulers"
              ? onChange({ rulers: !value.rulers })
              : onChange({ grid: !value.grid })
          }
        />
        {/* Units stay hidden while the rulers are off — a unit picker for an
            invisible ruler is a control with no visible effect, which is how a
            panel starts feeling broken. */}
        {value.rulers && (
          <ControlRow label="Units">
            {({ labelId }) => (
              <ToolButtonGroup
                aria-labelledby={labelId}
                options={RULER_UNITS}
                columns={3}
                value={value.rulerUnit}
                onChange={(id) => onChange({ rulerUnit: id })}
              />
            )}
          </ControlRow>
        )}
      </div>

      {value.grid && (
        <div className="space-y-2">
          <SectionHeader
            title="Layout"
            info={
              <>
                <strong className="font-semibold text-theme-foreground">
                  Square
                </strong>{" "}
                lays uniform squares at the spacing you set.{" "}
                <strong className="font-semibold text-theme-foreground">
                  Golden
                </strong>{" "}
                draws golden-ratio guides and takes no parameters.{" "}
                <strong className="font-semibold text-theme-foreground">
                  Grid
                </strong>{" "}
                divides the canvas into a fixed column × row split. Colour and
                opacity apply to all three.
              </>
            }
          />
          <ToolButtonGroup
            aria-label="Layout"
            options={GRID_LAYOUTS}
            columns={3}
            stacked
            value={value.gridKind}
            onChange={(id) => onChange({ gridKind: id })}
          />

          {value.gridKind === "square" && (
            <SizeSlider
              label="Spacing"
              value={value.gridSpacing}
              onChange={(v) => onChange({ gridSpacing: v })}
              min={8}
              max={200}
              step={2}
              unit=" px"
            />
          )}

          {value.gridKind === "grid" && (
            <>
              <SizeSlider
                label="Columns"
                value={value.gridCols}
                onChange={(v) => onChange({ gridCols: v })}
                min={1}
                max={16}
                step={1}
                unit=""
              />
              <SizeSlider
                label="Rows"
                value={value.gridRows}
                onChange={(v) => onChange({ gridRows: v })}
                min={1}
                max={16}
                step={1}
                unit=""
              />
            </>
          )}

          <ColorSwatchGrid
            label="Color"
            colors={GRID_COLORS}
            transparent={false}
            value={value.gridColor}
            // The grid's own Opacity (5–100): a 0 step keeps the floor.
            opacity={{ value: value.gridOpacity, onChange: (v) => onChange({ gridOpacity: Math.max(5, v) }) }}
            onChange={(hex) => onChange({ gridColor: hex })}
            allowCustom={false}
          />

          <SizeSlider
            label="Opacity"
            value={value.gridOpacity}
            onChange={(v) => onChange({ gridOpacity: v })}
            min={5}
            max={100}
            step={5}
            unit="%"
          />
        </div>
      )}
    </div>
  );
}
