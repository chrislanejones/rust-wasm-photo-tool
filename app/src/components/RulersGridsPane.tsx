import { Frame, Grid3x3, LayoutGrid, Ruler } from "lucide-react";
import { SizeSlider } from "@/components/ui/size-slider";
import { PALETTE } from "@/lib/colors";
import { ColorSwatchGrid } from "@/components/ColorSwatchGrid";
import { SectionHeader } from "@/components/ui/section-header";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import type { GridKind, Preferences, RulerUnit } from "@/lib/preferences";
import { RichText } from "@/components/ui/rich-text";
import { ControlRow } from "@/components/ui/control-row";
import { ControlCluster, ToolPanel } from "@/components/ui/tool-panel";
import { PANEL_DIVIDER } from "@/lib/styles";
import { usePublishPanelActions } from "@/features/tools/panelActions";
import { useT } from "@/lib/i18n";

/**
 * Rulers & Grid — non-destructive canvas overlays persisted via
 * `lib/preferences.ts` (`usePreferences`, localStorage `image-horse-prefs`):
 * - Rulers — top + left rulers whose tick labels track the zoom level.
 * - Grid — a composition overlay: uniform squares, golden-ratio guides, or an
 *   N×M division. Color + opacity apply to every layout.
 *
 * ONE CALLER NOW: the tool sidebar (Edit → Rulers and Grid), at the Tools
 * card's 226px column. It used to render in the Settings modal as well, as a
 * draft its footer's Apply committed; that tab moved out, and the sidebar
 * writes the preferences live (`onChange` patches them at once). It was
 * built for the NARROW column, because that is the one that breaks — the
 * previous version used full-width `ToggleButtonGroup` rows and the third
 * Layout button was clipped off the right edge in the sidebar.
 *
 * COMPACT (UI Refinement Day 4): `ToolPanel density="compact"`, the Layout
 * tiles on the compact tile, and the numbers (Spacing, or Columns and Rows,
 * then Opacity) as inline rows in one `ControlCluster`. Same bounds and
 * steps: Spacing 8–200 step 2, Columns and Rows 1–16, Opacity 5–100 step 5.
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
  /** The preferences shown. */
  value: Preferences;
  /** Patch them (the sidebar applies a patch at once). */
  onChange: (patch: Partial<Preferences>) => void;
  /** `compact` (default) anywhere; the Tools sidebar passes `adaptive` so the
   *  pane follows its measured height there and only there. */
  density?: "compact" | "adaptive";
}

const RULER_UNITS: readonly RulerUnit[] = ["px", "in", "cm"];

const GRID_LAYOUTS: { id: GridKind; icon: typeof Grid3x3 }[] = [
  { id: "square", icon: Grid3x3 },
  { id: "golden", icon: Frame },
  { id: "grid", icon: LayoutGrid },
];

const INFO_TAGS = {
  b: (text: string) => <strong className="font-semibold text-theme-foreground">{text}</strong>,
};

/** Fixed, high-contrast set — a grid overlay has to read against an arbitrary
 *  photo, so this is a functional palette, not a creative one. `allowCustom`
 *  is off for that reason: the user's saved paint colors are the wrong list
 *  to offer here. Two full rows of 7 (no checkerboard, no "+"): the
 *  high-contrast five first, then the site's hues and grays. */
const GRID_COLORS: readonly string[] = [
  "#ffffff", "#000000", "#ef4444", "#22c55e", "#06b6d4", PALETTE.yellow, PALETTE.orange,
  PALETTE.blue, PALETTE.violet, PALETTE.pink, PALETTE.teal, PALETTE.brown, PALETTE.gray, "#d4d4d4",
];

export function RulersGridsPane({ value, onChange, density = "compact" }: RulersGridsPaneProps) {
  const t = useT();
  // The right-click menu's two switches (panelActions.ts): this pane's own.
  usePublishPanelActions("edit/rulers", [
    { id: "rulers", label: value.rulers ? t("settings.rulers.menu.rulers.hide") : t("settings.rulers.menu.rulers.show"), run: () => onChange({ rulers: !value.rulers }) },
    { id: "grid", label: value.grid ? t("settings.rulers.menu.grid.hide") : t("settings.rulers.menu.grid.show"), run: () => onChange({ grid: !value.grid }) },
  ]);
  return (
    <ToolPanel density={density} data-panel="rulers">
      <SectionHeader
        title={t("settings.rulers.title")}
        info={
          <RichText text={t("settings.rulers.info")} tags={INFO_TAGS} />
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
          { id: "rulers", label: t("settings.rulers.rulers"), icon: Ruler, active: value.rulers },
          { id: "grid", label: t("settings.rulers.grid"), icon: Grid3x3, active: value.grid },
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
        <ControlRow label={t("settings.rulers.units.title")}>
          {({ labelId }) => (
            <ToolButtonGroup
              aria-labelledby={labelId}
              options={RULER_UNITS.map((id) => ({ id, label: t(`settings.rulers.units.${id}`) }))}
              columns={3}
              value={value.rulerUnit}
              onChange={(id) => onChange({ rulerUnit: id })}
            />
          )}
        </ControlRow>
      )}

      {value.grid && (
        <div className={`space-y-3 ${PANEL_DIVIDER}`} data-testid="grid-settings">
          <SectionHeader
            title={t("settings.rulers.layout.title")}
            info={
              <RichText text={t("settings.rulers.layout.info")} tags={INFO_TAGS} />
            }
          />
          <ToolButtonGroup
            aria-label={t("settings.rulers.layout.title")}
            options={GRID_LAYOUTS.map((o) => ({ ...o, label: t(`settings.rulers.layout.${o.id}`) }))}
            columns={3}
            stacked
            compact
            value={value.gridKind}
            onChange={(id) => onChange({ gridKind: id })}
          />

          <ControlCluster label={t("settings.rulers.grid")}>
            {value.gridKind === "square" && (
              <SizeSlider
                layout="inline"
                label={t("settings.rulers.spacing")}
                value={value.gridSpacing}
                onChange={(v) => onChange({ gridSpacing: v })}
                min={8}
                max={200}
                step={2}
                unit="px"
              />
            )}
            {value.gridKind === "grid" && (
              <>
                <SizeSlider
                  layout="inline"
                  label={t("settings.rulers.columns")}
                  value={value.gridCols}
                  onChange={(v) => onChange({ gridCols: v })}
                  min={1}
                  max={16}
                  step={1}
                  unit=""
                />
                <SizeSlider
                  layout="inline"
                  label={t("settings.rulers.rows")}
                  value={value.gridRows}
                  onChange={(v) => onChange({ gridRows: v })}
                  min={1}
                  max={16}
                  step={1}
                  unit=""
                />
              </>
            )}
            <SizeSlider
              layout="inline"
              label={t("settings.rulers.opacity")}
              value={value.gridOpacity}
              onChange={(v) => onChange({ gridOpacity: Math.max(5, v) })}
              min={5}
              max={100}
              step={5}
              unit="%"
            />
          </ControlCluster>

          <ColorSwatchGrid
            label={t("settings.rulers.color")}
            colors={GRID_COLORS}
            transparent={false}
            value={value.gridColor}
            // The grid's own Opacity (5–100): a 0 step keeps the floor. The
            // same value as the Opacity row above, not a second one.
            opacity={{ value: value.gridOpacity, onChange: (v) => onChange({ gridOpacity: Math.max(5, v) }) }}
            onChange={(hex) => onChange({ gridColor: hex })}
            allowCustom={false}
          />
        </div>
      )}
    </ToolPanel>
  );
}
