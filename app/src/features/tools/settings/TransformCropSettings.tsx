import { toast } from "@/components/ui/sonner";
import { t } from "@/lib/i18n";
import { usePublishPanelActions } from "@/features/tools/panelActions";
import {
  RotateCcw,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  Maximize,
  Square,
  RectangleHorizontal,
  RectangleVertical,
} from "lucide-react";
import {
  PanelAction,
  PanelActionBar,
} from "@/components/ui/panel-action-bar";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { SectionHeader } from "@/components/ui/section-header";
import { ReselectBar } from "@/components/ui/reselect-bar";
import { ControlRow } from "@/components/ui/control-row";
import { ToolPanel } from "@/components/ui/tool-panel";
import { useToolStore } from "@/stores/useToolStore";
import type { CropSelection } from "@/hooks/useDrawingTools";
import { PANEL_DIVIDER } from "@/lib/styles";
import { Button } from "@/components/ui/button";

/* ── Aspect-ratio presets ─────────────────────────────────────────────
 * "free" leaves the user dragging without constraint; everything else
 * triggers a centered crop selection computed in Rust via the
 * `compute_aspect_crop` WASM export AND locks subsequent drags to that
 * ratio via `constrain_crop_to_ratio`.
 */
type RatioId =
  | "free"
  | "1:1"
  | "4:3"
  | "3:2"
  | "16:9"
  | "9:16";

const RATIO_OPTIONS: { id: RatioId; label: string; icon: typeof Square }[] = [
  { id: "free", label: "Free", icon: Maximize },
  { id: "1:1", label: "1:1", icon: Square },
  { id: "4:3", label: "4:3", icon: RectangleHorizontal },
  { id: "3:2", label: "3:2", icon: RectangleHorizontal },
  { id: "16:9", label: "16:9", icon: RectangleHorizontal },
  { id: "9:16", label: "9:16", icon: RectangleVertical },
];

const RATIO_DIMS: Record<Exclude<RatioId, "free">, [number, number]> = {
  "1:1": [1, 1],
  "4:3": [4, 3],
  "3:2": [3, 2],
  "16:9": [16, 9],
  "9:16": [9, 16],
};

function ratioIdFromLock(lock: [number, number] | null): RatioId {
  if (!lock) return "free";
  for (const [id, [w, h]] of Object.entries(RATIO_DIMS) as [
    Exclude<RatioId, "free">,
    [number, number],
  ][]) {
    if (lock[0] === w && lock[1] === h) return id;
  }
  return "free";
}

type TransformId = "flipH" | "flipV" | "rotCw" | "rotCcw";

// The tiles say "Flip H" / "Flip V" (two words fit a 2×2 tile at every
// width); the title spells the action out for hover and assistive tech.
const TRANSFORM_OPTIONS: { id: TransformId; label: string; icon: typeof Square; title: string }[] = [
  { id: "flipH", label: "Flip H", icon: FlipHorizontal, title: "Flip horizontal" },
  { id: "flipV", label: "Flip V", icon: FlipVertical, title: "Flip vertical" },
  { id: "rotCw", label: "Rotate 90°", icon: RotateCw, title: "Rotate 90° clockwise" },
  { id: "rotCcw", label: "Rotate −90°", icon: RotateCcw, title: "Rotate 90° counter-clockwise (three clockwise turns, three undo steps)" },
];

/* ── Main component ──────────────────────────────────────────────────── */

interface TransformCropSettingsProps {
  disabled: boolean;
  onFlipH: () => void;
  onFlipV: () => void;
  onRotate90Cw: () => void;
  onApplyCrop?: () => void;
  imageWidth: number;
  imageHeight: number;
  onSetCropSelection?: (sel: CropSelection | null) => void;
  /** Currently-locked aspect ratio as `[w, h]`. `null` = Free. */
  cropRatio: [number, number] | null;
  onCropRatioChange: (lock: [number, number] | null) => void;
  /** Color Picker (bottom of the panel) — Alt+Click-style eyedropper that
   *  magnifies + samples a canvas pixel into the brush/text color. */
  colorPickerActive?: boolean;
  onSetColorPickerActive?: (active: boolean) => void;
  /** Currently-selected color to preview in the swatch (falls back to a
   *  neutral color if the caller hasn't picked one yet). */
  pickedColor?: string;
  /** Which section to render. The Edit group gives Crop, Transform and Color
   *  Picker each their own sub-tool tile, so each shows ONLY its own section
   *  rather than the whole panel three times over.
   *
   *  Omitted renders all three, stacked with separators — the pre-restructure
   *  behavior, kept so any other caller is unaffected. */
  section?: "crop" | "transform" | "colorPicker";
  /** Re-apply a color from the picker history (sets brush + text color, the
   *  same two fields a fresh pick writes). */
  onPickColor?: (hex: string) => void;
}

export function TransformCropSettings({
  disabled,
  onFlipH,
  onFlipV,
  onRotate90Cw,
  onApplyCrop,
  imageWidth,
  imageHeight,
  onSetCropSelection,
  cropRatio,
  onCropRatioChange,
  colorPickerActive = false,
  onSetColorPickerActive,
  pickedColor,
  section,
  onPickColor,
}: TransformCropSettingsProps) {
  const pickedColorHistory = useToolStore((s) => s.pickedColorHistory);
  const removePickedColor = useToolStore((s) => s.removePickedColor);
  const clearPickedColors = useToolStore((s) => s.clearPickedColors);
  // Apply Crop is only live with a rectangle to crop to — the same gate the
  // Enter shortcut already had.
  const hasCropSelection = useToolStore((s) => s.cropSelectionActive);
  /** Render this section? All of them when unscoped. */
  const show = (s: NonNullable<TransformCropSettingsProps["section"]>) =>
    section === undefined || section === s;
  /** The separator rule only earns its keep when sections are stacked; scoped
   *  to one section it would be a hairline above nothing. */
  const sep = section === undefined ? PANEL_DIVIDER : "";
  const ratio = ratioIdFromLock(cropRatio);
  const displayColor = pickedColor ?? "#000000";

  const handleRatioChange = async (id: RatioId) => {
    if (id === "free") {
      onCropRatioChange(null);
      onSetCropSelection?.(null);
      return;
    }
    const [rw, rh] = RATIO_DIMS[id];
    onCropRatioChange([rw, rh]);
    if (!imageWidth || !imageHeight || !onSetCropSelection) return;
    // Delegate the centered-crop math to Rust so it stays consistent with
    // the drag-snap math driven by `constrain_crop_to_ratio`.
    const mod = await import("stamp_tool");
    await mod.default();
    const out = mod.compute_aspect_crop(imageWidth, imageHeight, rw, rh);
    if (!out || out.length !== 4) return;
    const [x, y, w, h] = out;
    onSetCropSelection({ x, y, width: w, height: h });
  };

  // Single-mode again: the Select half split into its own tool, so the
  // ToolModeToggle wrapper (and its AdjustBody closure) went with it — this
  // is the tool's original Adjust content, returned directly.
  // The canvas menu's Apply Crop and flips / turns (panelActions.ts): the
  // panel's own handlers and gates. Each is a deliberate press — nothing here
  // runs on opening the menu.
  usePublishPanelActions(show("crop") && onApplyCrop ? "edit/crop" : null, [
    {
      id: "apply-crop",
      label: "Apply Crop",
      disabledReason: disabled ? "No image" : !hasCropSelection ? "Drag a crop box first" : undefined,
      run: () => onApplyCrop?.(),
    },
  ]);
  // Color Picker: the eyedropper on/off, and the picked color copied as hex.
  usePublishPanelActions(show("colorPicker") && onSetColorPickerActive ? "edit/color-picker" : null, [
    {
      id: "eyedropper",
      label: colorPickerActive ? "Stop picking" : "Activate Eyedropper",
      disabledReason: disabled ? "No image" : undefined,
      run: () => onSetColorPickerActive?.(!colorPickerActive),
    },
    {
      id: "copy-hex",
      label: `Copy ${displayColor.toUpperCase()}`,
      run: () => {
        const hex = displayColor.toUpperCase();
        // No clipboard API (an insecure context, an old browser): say so,
        // rather than a press that does nothing (CodeRabbit, #554).
        if (!navigator.clipboard?.writeText) {
          toast.error(t("toast.color.copyFailed"));
          return;
        }
        void navigator.clipboard.writeText(hex).then(
          () => toast.success(t("toast.color.copied", { hex })),
          () => toast.error(t("toast.color.copyFailed")),
        );
      },
    },
  ]);
  const turnOff = disabled ? "No image" : undefined;
  usePublishPanelActions(show("transform") ? "edit/transform" : null, [
    { id: "rot-cw", label: "Rotate 90°", disabledReason: turnOff, run: onRotate90Cw },
    // −90° is three quarter turns, exactly as the panel's own tile does it.
    {
      id: "rot-ccw",
      label: "Rotate −90°",
      disabledReason: turnOff,
      run: () => {
        onRotate90Cw();
        onRotate90Cw();
        onRotate90Cw();
      },
    },
    { id: "flip-h", label: "Flip horizontal", disabledReason: turnOff, run: onFlipH },
    { id: "flip-v", label: "Flip vertical", disabledReason: turnOff, run: onFlipV },
  ]);

  return (
    <div className="space-y-6">
      {/* ── Crop (first; no verbiage — just the ratio + apply) ───────────── */}
      {/* ToolPanel, not `space-y-3 -mt-2`: the negative margin tucked the
          header under the old in-panel icon row, which moved to the sidebar
          header long ago. Paint and Eraser dropped it then; Crop kept it, and
          sat 8px higher at 12px spacing where they sit at 16px. */}
      {show("crop") && onApplyCrop && (
        // Compact (docs/06.1 §12.7): the ratio's state sits beside its label
        // ("4:3 · locked"), where the old full-width badge said the same thing
        // in a box tall enough to clip it ("drags snap to thi…" at 226px).
        <ToolPanel density="adaptive">
          <SectionHeader
            title="Crop"
            info={
              <>
                Pick a ratio (or Free), drag the crop box on the canvas, then
                Apply Crop to bake it in. With a ratio picked, the box starts
                centered at that ratio and every drag snaps to it; Free drags
                without a constraint. Picking a ratio changes no pixels.
              </>
            }
          />

          <ControlRow
            label="Ratio"
            value={
              <span data-testid="crop-ratio-state">
                {ratio === "free" ? "Free" : `${ratio} · locked`}
              </span>
            }
          >
            {({ labelId }) => (
              <ToolButtonGroup
                stacked
                compact
                aria-labelledby={labelId}
                options={RATIO_OPTIONS}
                value={ratio}
                onChange={(id) => void handleRatioChange(id)}
                columns={3}
              />
            )}
          </ControlRow>

          {/* The reference footer action. It used to carry a <Crop/> glyph,
              which was the only icon in any of the six panel action bars —
              and "Apply Crop" was already saying it. */}
          {/* Disabled says why, under the button and as its description —
              a greyed "Apply Crop" with nothing else was a dead end. */}
          <PanelActionBar
            foot
            reason={
              disabled
                ? "Open an image to crop it."
                : !hasCropSelection
                  ? "Drag a crop box on the canvas, or pick a ratio."
                  : undefined
            }
          >
            <PanelAction disabled={disabled || !hasCropSelection} onClick={onApplyCrop}>
              Apply Crop
            </PanelAction>
          </PanelActionBar>
        </ToolPanel>
      )}

      {/* ── Transform ───────────────────────────────────────────────────── */}
      {show("transform") && (
      <ToolPanel density="adaptive" className={sep}>
        <SectionHeader
          title="Transform"
          info={
            <>
              Flip or rotate the active layer in place. Rotate −90° is three
              90° turns, so undo steps back one quarter-turn at a time.
            </>
          }
        />
        {/* The same stacked ToolButtonGroup as Crop's ratios above, in its
            2×2 layout and ACTION mode (no `value`, so no tile ever lights). */}
        <ToolButtonGroup<TransformId>
          stacked
          compact
          columns={2}
          disabled={disabled}
          options={TRANSFORM_OPTIONS}
          onChange={(id) => {
            if (id === "flipH") onFlipH();
            else if (id === "flipV") onFlipV();
            else if (id === "rotCw") onRotate90Cw();
            else {
              onRotate90Cw();
              onRotate90Cw();
              onRotate90Cw();
            }
          }}
        />
      </ToolPanel>
      )}

      {/* ── Color Picker ────────────────────────────────────────────────── */}
      {show("colorPicker") && onSetColorPickerActive && (
        <ToolPanel density="adaptive" className={sep}>
          <SectionHeader
            title="Color Picker"
            info="Activate the eyedropper, then hover over the image: a magnifier follows the cursor. Click to pick — the color becomes your brush and text color. Esc stops picking. Recent Colors re-applies a pick; ✕ forgets one."
          />

          {/* One button whose LABEL carries the state, not two buttons. The lit
              treatment is unchanged; what is new is the `aria-pressed` that
              goes with it — before this, a screen-reader user got a button
              whose name changed under them with nothing saying it was on. */}
          <PanelActionBar>
            <PanelAction
              pressed={colorPickerActive}
              pressedLabel="Click image to pick"
              disabled={disabled}
              onClick={() => onSetColorPickerActive(!colorPickerActive)}
            >
              Activate Eyedropper
            </PanelAction>
          </PanelActionBar>

          {/* The picked color and where it went, in one row. While the
              eyedropper is on, the row's second line is the one instruction
              that matters (it replaced a two-line box under the swatch). */}
          <div className="flex items-center gap-3" data-testid="picked-color">
            <div
              className="h-9 w-9 rounded-lg border-2 border-theme-muted shrink-0"
              style={{ backgroundColor: displayColor }}
            />
            <div className="min-w-0 space-y-0.5">
              <span className="block text-sm font-mono text-theme-foreground uppercase">
                {displayColor}
              </span>
              <span className="block text-2xs text-theme-muted-foreground" role="status">
                {colorPickerActive ? "Hover to magnify · click to pick" : "brush & text color"}
              </span>
            </div>
          </div>

          {/* ── Picked-color history ──────────────────────────────────────
              Same UI vocabulary as the Guides list in LayerSettings: a
              `.history-list` of ReselectBar rows, click to re-apply, ✕ to
              forget. Reusing ReselectBar rather than rolling a swatch list
              means the two histories stay visually identical for free — its
              `label` takes a ReactNode, so the swatch rides along with the
              hex.

              SESSION-ONLY: `pickedColorHistory` is deliberately outside the
              store's persist allowlist, so this list empties on reload.
              Surviving a reload needs the dexie-migration procedure, not a
              one-line change. */}
          {pickedColorHistory.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-2xs font-semibold font-mono text-theme-muted-foreground">
                  Recent Colors
                </span>
                <Button
                  variant="link"
                  className="text-2xs text-theme-muted-foreground hover:text-theme-foreground"
                  onClick={clearPickedColors}
                >
                  Clear
                </Button>
              </div>
              <div className="history-list max-h-40">
                {pickedColorHistory.map((hex) => (
                  // `split` and `type="undo"`, as the Guides list: the ✕
                  // beside the row's button, and no "redo" fade (2.07:1).
                  <ReselectBar
                    key={hex}
                    split
                    type="undo"
                    label={
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="h-3.5 w-3.5 rounded-sm border border-theme-muted shrink-0"
                          style={{ backgroundColor: hex }}
                        />
                        <span className="font-mono uppercase">{hex}</span>
                      </span>
                    }
                    selected={hex.toUpperCase() === displayColor.toUpperCase()}
                    disabled={disabled}
                    onSelect={() => onPickColor?.(hex)}
                    onDelete={() => removePickedColor(hex)}
                    title="Re-apply this color"
                    deleteLabel="Forget this color"
                  />
                ))}
              </div>
            </div>
          )}
        </ToolPanel>
      )}
    </div>
  );
}
