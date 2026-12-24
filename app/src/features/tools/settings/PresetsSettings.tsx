// Enhance › Presets — one click for a whole look, shown on your photo first.
//
// The engine does the work (src/presets.rs): hovering a preset recomputes the
// layer from an untouched copy, moving away puts the copy back, and clicking
// commits ONE undo step. This file holds the preset table and the hover
// wiring; it has no pixel logic of its own.
//
// WHY HOVER AND NOT A THUMBNAIL PER PRESET. Lightroom and Google Photos render
// every preset onto a small copy of the photo. That is N remaps on load, which
// is the case that wants a dirty-rect path this engine does not have, so the
// cheaper middle is one preview at a time on the real canvas — the same
// machinery Levels already uses, at one remap per hover.
import { usePublishPanelActions } from "@/features/tools/panelActions";
import { useEffect, useRef, useState } from "react";
import {
  Flame,
  Cloud,
  Moon,
  Sun,
  Snowflake,
  Wand2,
  Contrast,
  Clapperboard,
  Feather,
  CloudRain,
  Eclipse,
  Sunrise,
} from "lucide-react";
import { SectionHeader } from "@/components/ui/section-header";
import { ToolButton } from "@/components/ui/tool-button";
import type { PresetControls, PresetStack } from "@/hooks/useTransforms";
import { ToolPanel } from "@/components/ui/tool-panel";
import { shortcutLabel } from "@/lib/platform";
import { useT, type MessageKey } from "@/lib/i18n";

/** The presets, in the engine's own units — brightness is a -1..1 fraction,
 *  contrast and saturation are factors (1 = as-is), and shadows/highlights are
 *  ABSOLUTE 8-bit (-255..255). That last pair is the trap: 0.1 there is a tenth
 *  of one level out of 255 and does nothing at all, so these are tens.
 *  Enhance/Vivid/Fade/Dark keep the brightness and contrast the Quick Adjust
 *  grid used, so the looks people already know do not change under them.
 *
 *  THERE IS NO HUE OR TEMPERATURE KNOB, and that is the shape of this table.
 *  Shadows and highlights add the SAME delta to R, G and B (see
 *  `simd::color`), so every component here moves luminance or saturation and
 *  none of them moves color. Warm and Cool are saturation, not temperature —
 *  a Sepia or a split-tone cannot be written as a row in this table at all, it
 *  needs a filter the engine does not have. So the twelve spread out over the
 *  axes that DO exist: how bright, how hard the curve, how much color, and
 *  which end of the range gets recovered. */
interface PresetRow extends PresetStack {
  /** Never shown and never translated: the canvas menu's action id. */
  id: string;
  /** Dictionary keys. */
  label: MessageKey;
  Icon: typeof Flame;
  blurb: MessageKey;
}

const PRESETS = [
  {
    id: "Enhance",
    label: "presets.enhance",
    Icon: Wand2,
    blurb: "presets.enhance.info",
    brightness: 0.08,
    contrast: 1.25,
    saturation: 1.05,
    shadows: 14,
    highlights: 6,
  },
  {
    id: "Vivid",
    label: "presets.vivid",
    Icon: Flame,
    blurb: "presets.vivid.info",
    brightness: 0,
    contrast: 1.5,
    saturation: 1.35,
    shadows: 0,
    highlights: 10,
  },
  {
    id: "Fade",
    label: "presets.fade",
    Icon: Cloud,
    blurb: "presets.fade.info",
    brightness: 0.06,
    contrast: 0.72,
    saturation: 0.85,
    shadows: 18,
    highlights: 0,
  },
  {
    id: "Dark",
    label: "presets.dark",
    Icon: Moon,
    blurb: "presets.dark.info",
    brightness: -0.12,
    contrast: 1.1,
    saturation: 1,
    shadows: -10,
    highlights: 14,
  },
  {
    id: "Warm",
    label: "presets.warm",
    Icon: Sun,
    blurb: "presets.warm.info",
    brightness: 0.05,
    contrast: 1.12,
    saturation: 1.22,
    shadows: 8,
    highlights: 12,
  },
  {
    id: "Cool",
    label: "presets.cool",
    Icon: Snowflake,
    blurb: "presets.cool.info",
    brightness: 0.02,
    contrast: 1.18,
    saturation: 0.78,
    shadows: 0,
    highlights: 8,
  },
  {
    id: "Mono",
    label: "presets.mono",
    Icon: Contrast,
    blurb: "presets.mono.info",
    brightness: 0.02,
    contrast: 1.2,
    saturation: 0,
    shadows: 10,
    highlights: 8,
  },
  {
    id: "Noir",
    label: "presets.noir",
    Icon: Clapperboard,
    blurb: "presets.noir.info",
    brightness: -0.05,
    contrast: 1.6,
    saturation: 0,
    shadows: -24,
    highlights: 18,
  },
  {
    id: "Airy",
    label: "presets.airy",
    Icon: Feather,
    blurb: "presets.airy.info",
    brightness: 0.16,
    contrast: 0.9,
    saturation: 0.95,
    shadows: 30,
    highlights: -8,
  },
  {
    id: "Moody",
    label: "presets.moody",
    Icon: CloudRain,
    blurb: "presets.moody.info",
    brightness: -0.1,
    contrast: 1.35,
    saturation: 1.15,
    shadows: -20,
    highlights: 20,
  },
  {
    id: "Recover",
    label: "presets.recover",
    Icon: Eclipse,
    blurb: "presets.recover.info",
    brightness: 0,
    contrast: 1.05,
    saturation: 1.05,
    shadows: 12,
    highlights: 45,
  },
  {
    id: "Lift",
    label: "presets.lift",
    Icon: Sunrise,
    blurb: "presets.lift.info",
    brightness: 0.1,
    contrast: 1.05,
    saturation: 1.05,
    shadows: 48,
    highlights: 6,
  },
] as const satisfies readonly PresetRow[];
type Preset = (typeof PRESETS)[number];

function stackOf(p: Preset): PresetStack {
  return {
    brightness: p.brightness,
    contrast: p.contrast,
    saturation: p.saturation,
    shadows: p.shadows,
    highlights: p.highlights,
  };
}

interface PresetsSettingsProps {
  presets?: PresetControls;
  imageReady: boolean;
}

export function PresetsSettings({ presets, imageReady }: PresetsSettingsProps) {
  const t = useT();
  const [hovered, setHovered] = useState<Preset | null>(null);
  const [applied, setApplied] = useState<Preset | null>(null);

  // The preview is opened lazily on the first hover rather than on mount: the
  // slot is shared with Levels, and a panel that grabbed it just by being open
  // would block the other tool for as long as it stayed open.
  const openedRef = useRef(false);
  const presetsRef = useRef(presets);
  presetsRef.current = presets;

  // Leaving the panel mid-hover must put the photo back. Without this, closing
  // the panel on a hover would leave the previewed pixels on screen with no
  // undo step behind them.
  useEffect(() => {
    return () => {
      if (openedRef.current) {
        openedRef.current = false;
        void presetsRef.current?.cancel();
      }
    };
  }, []);

  const enter = async (p: Preset) => {
    if (!imageReady || !presets) return;
    setHovered(p);
    if (!openedRef.current) {
      openedRef.current = true;
      await presets.begin();
    }
    presets.preview(stackOf(p));
  };

  const leave = async () => {
    setHovered(null);
    if (!openedRef.current) return;
    openedRef.current = false;
    await presets?.cancel();
  };

  const commit = async (p: Preset) => {
    if (!imageReady || !presets) return;
    openedRef.current = false;
    setHovered(null);
    const changed = await presets.apply(stackOf(p));
    if (changed) {
      setApplied(p);
      window.setTimeout(() => setApplied(null), 1400);
    }
  };

  // Every preset is one click in the right-click menu too, through this
  // panel's own commit (one undo step each, as here).
  usePublishPanelActions(
    "enhance/presets",
    PRESETS.map((p) => ({
      id: `preset-${p.id}`,
      label: t(p.label),
      disabledReason: imageReady ? undefined : t("panelAction.noImage"),
      run: () => void commit(p),
    })),
  );

  // Compact (UI Refinement Day 1, 12-09-2026): the same twelve tiles, three
  // across, as compact stacked tiles (8px padding, 20px icon — the label size
  // and the tile width are unchanged). Hover, focus, click and the one status
  // line behave exactly as before.
  return (
    <ToolPanel density="adaptive">
      <SectionHeader
        title={t("presets.title")}
        info={t("presets.info")}
      />

      <div
        className="grid grid-cols-3 gap-2 [grid-auto-rows:1fr]"
        onMouseLeave={() => void leave()}
      >
        {PRESETS.map((p) => (
          <ToolButton
            key={p.id}
            stacked
            compact
            disabled={!imageReady}
            title={t(p.blurb)}
            aria-label={t("presets.apply", { preset: t(p.label), info: t(p.blurb) })}
            onMouseEnter={() => void enter(p)}
            onFocus={() => void enter(p)}
            onBlur={() => void leave()}
            onClick={() => void commit(p)}
          >
            <p.Icon /> {t(p.label)}
          </ToolButton>
        ))}
      </div>

      <p className="text-xs text-muted-foreground" aria-live="polite">
        {applied
          ? t("presets.status.applied", { preset: t(applied.label), shortcut: shortcutLabel("Ctrl+Z") })
          : hovered
            ? t("presets.status.previewing", { preset: t(hovered.label) })
            : imageReady
              ? t("presets.status.ready")
              : t("presets.status.noPhoto")}
      </p>
    </ToolPanel>
  );
}
