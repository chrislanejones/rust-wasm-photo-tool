import { useId } from "react";
import { Frame, Image as ImageIcon } from "lucide-react";
import { SizeSlider } from "@/components/ui/size-slider";
import { PALETTE } from "@/lib/colors";
import { ColorSwatchGrid } from "@/components/ColorSwatchGrid";
import { ToggleButtonGroup } from "@/components/ui/toggle-button-group";
import type { Preferences } from "@/lib/preferences";
import { PaneHeading } from "@/components/ui/pane-heading";

/**
 * Settings → Layers and Canvas pane. Controls how a freshly-imported photo lands
 * on the document, persisted via `lib/preferences.ts` (`usePreferences`,
 * localStorage key `image-horse-prefs`):
 * - Canvas on import — "Canvas + photo" (Photoshop-style two-layer artboard,
 *   `canvasArtboard`) vs. "Photo only" (classic single full-bleed layer).
 * - Canvas border — the per-side padding (`canvasPadding`) added around the
 *   photo when the artboard is on.
 * - Backing canvas color — the Background layer's fill (`canvasBgColor`); the
 *   first swatch is the transparent/checkerboard default. The fill itself is
 *   done in Rust (`set_artboard_border`); this only picks the color.
 * - Canvas background on export and copy to clipboard
 *   (`exportCanvasBackground`) — whether the backing canvas is baked into
 *   downloads/shares/copies, or left out. LEFT OUT is the default again
 *   (ADR-040, 2026-08-18, reversing ADR-016). Between 2026-07-13 and then it
 *   was INCLUDE while this header and the panel copy both still said
 *   "photo only … the default" — which is how a padded artboard shipped in
 *   every export without anyone choosing it, and how the JPEG black border
 *   (ADR-039) went unnoticed. The crop-to-content
 *   compositing is Rust-side (`get_image_data_excluding_background`);
 *   selection copies use `copy_region_composited`, which takes the same flag
 *   without tight-cropping (its rect is in document coordinates).
 */
interface LayersCanvasPaneProps {
  /** The draft being edited (owned by the Settings modal). */
  value: Preferences;
  /** Patch the draft; the Settings footer's Apply commits it. */
  onChange: (patch: Partial<Preferences>) => void;
}

// First entry is the transparent/checkerboard backing (the default), followed by
// the neutral solid fills, then the site's hues — fitted to two full rows of 7
// with the checkerboard and the "+" (any other color). `ColorSwatchGrid`
// renders these and tracks the active one against `value.canvasBgColor`.
const BACKING_COLORS: string[] = [
  "transparent", "#ffffff", "#d4d4d4", "#737373", "#000000",
  PALETTE.red, PALETTE.orange, PALETTE.yellow, PALETTE.green, PALETTE.cyan,
  PALETTE.blue, PALETTE.violet, PALETTE.pink, PALETTE.brown,
];

export function LayersCanvasPane({
  value,
  onChange,
}: LayersCanvasPaneProps) {
  const importId = useId();
  const exportId = useId();
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <PaneHeading id={importId} title="Importing: Canvas on every new image or background">
          How a freshly-opened photo lands. “Canvas + photo” places the image
          on a slightly larger backing canvas as two layers (a Background and
          the Photo on top), Photoshop-style. “Photo only” keeps the classic
          single full-bleed layer at the exact photo size. Applies to new
          imports.
        </PaneHeading>
        <ToggleButtonGroup
          fill
          mode="select"
          aria-labelledby={importId}
          items={[
            {
              key: "artboard",
              icon: Frame,
              label: "Canvas + photo",
              active: value.canvasArtboard,
              onToggle: () => onChange({ canvasArtboard: true }),
            },
            {
              key: "photo",
              icon: ImageIcon,
              label: "Photo only",
              active: !value.canvasArtboard,
              onToggle: () => onChange({ canvasArtboard: false }),
            },
          ]}
        />
        {value.canvasArtboard && (
          <>
            <SizeSlider
              label="Canvas border"
              value={value.canvasPadding}
              onChange={(n) => onChange({ canvasPadding: n })}
              min={0}
              max={200}
              step={5}
              unit=" px"
            />
            <ColorSwatchGrid
              label="Backing canvas"
              colors={BACKING_COLORS}
              value={value.canvasBgColor}
              // A plain pick (Chris, 12-07-2026): no Opacity · Alt and no
              // Tints & Shades · Ctrl, but the "+" for any other color.
              tints={false}
              onChange={(canvasBgColor) => onChange({ canvasBgColor })}
            />
            <p className="text-2xs text-text-muted leading-relaxed">
              The Background layer’s fill. “Transparent” shows the checkerboard
              through the border.
            </p>
          </>
        )}
      </section>

      <section className="space-y-3">
        <PaneHeading id={exportId} title="Exporting: Export Canvas as a background (copy canvas to clipboard)">
          The backing canvas above (“Canvas + photo”) is a compositional
          guide. “Photo only” — the default — leaves it out of downloads,
          shares, and copies, so an export is the photo at the photo’s own
          size. “Include canvas” bakes the full padded backing in instead.
          This applies to copying a selection as well as the whole canvas.
          JPEG has no transparency, so a transparent backing is left out of a
          JPEG either way — it would otherwise be written as a black border.
        </PaneHeading>
        <ToggleButtonGroup
          fill
          mode="select"
          aria-labelledby={exportId}
          items={[
            {
              key: "photo-only",
              icon: ImageIcon,
              label: "Photo only",
              active: !value.exportCanvasBackground,
              onToggle: () => onChange({ exportCanvasBackground: false }),
            },
            {
              key: "with-canvas",
              icon: Frame,
              label: "Include canvas",
              active: value.exportCanvasBackground,
              onToggle: () => onChange({ exportCanvasBackground: true }),
            },
          ]}
        />
      </section>
    </div>
  );
}
