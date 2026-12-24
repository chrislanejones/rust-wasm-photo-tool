import { useId } from "react";
import { Frame, Image as ImageIcon } from "lucide-react";
import { SizeSlider } from "@/components/ui/size-slider";
import { PALETTE } from "@/lib/colors";
import { ColorSwatchGrid } from "@/components/ColorSwatchGrid";
import { ToggleButtonGroup } from "@/components/ui/toggle-button-group";
import type { Preferences } from "@/lib/preferences";
import { PaneHeading } from "@/components/ui/pane-heading";
import { useT } from "@/lib/i18n";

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
  const t = useT();
  const importId = useId();
  const exportId = useId();
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <PaneHeading id={importId} title={t("settings.canvas.import.title")}>
          {t("settings.canvas.import.body")}
        </PaneHeading>
        <ToggleButtonGroup
          fill
          mode="select"
          aria-labelledby={importId}
          items={[
            {
              key: "artboard",
              icon: Frame,
              label: t("settings.canvas.import.canvas"),
              active: value.canvasArtboard,
              onToggle: () => onChange({ canvasArtboard: true }),
            },
            {
              key: "photo",
              icon: ImageIcon,
              label: t("settings.canvas.photoOnly"),
              active: !value.canvasArtboard,
              onToggle: () => onChange({ canvasArtboard: false }),
            },
          ]}
        />
        {value.canvasArtboard && (
          <>
            <SizeSlider
              label={t("settings.canvas.border")}
              value={value.canvasPadding}
              onChange={(n) => onChange({ canvasPadding: n })}
              min={0}
              max={200}
              step={5}
              unit=" px"
            />
            <ColorSwatchGrid
              label={t("settings.canvas.backing.title")}
              colors={BACKING_COLORS}
              value={value.canvasBgColor}
              // A plain pick (Chris, 12-07-2026): no Opacity · Alt and no
              // Tints & Shades · Ctrl, but the "+" for any other color.
              tints={false}
              onChange={(canvasBgColor) => onChange({ canvasBgColor })}
            />
            <p className="text-2xs text-text-muted leading-relaxed">
              {t("settings.canvas.backing.body")}
            </p>
          </>
        )}
      </section>

      <section className="space-y-3">
        <PaneHeading id={exportId} title={t("settings.canvas.export.title")}>
          {t("settings.canvas.export.body")}
        </PaneHeading>
        <ToggleButtonGroup
          fill
          mode="select"
          aria-labelledby={exportId}
          items={[
            {
              key: "photo-only",
              icon: ImageIcon,
              label: t("settings.canvas.photoOnly"),
              active: !value.exportCanvasBackground,
              onToggle: () => onChange({ exportCanvasBackground: false }),
            },
            {
              key: "with-canvas",
              icon: Frame,
              label: t("settings.canvas.export.include"),
              active: value.exportCanvasBackground,
              onToggle: () => onChange({ exportCanvasBackground: true }),
            },
          ]}
        />
      </section>
    </div>
  );
}
