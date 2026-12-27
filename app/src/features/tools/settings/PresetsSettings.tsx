// Enhance › Presets — one click for a whole look, shown on your photo first.
//
// The engine does the work (src/presets.rs): hovering a preset recomputes the
// layer from an untouched copy, moving away puts the copy back, and clicking
// commits ONE undo step. This file holds the hover wiring (the presets are in
// lib/colorPresets); it has no pixel logic of its own.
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
import { COLOR_PRESETS } from "@/lib/colorPresets";
import { ToolPanel } from "@/components/ui/tool-panel";
import { shortcutLabel } from "@/lib/platform";
import { useT } from "@/lib/i18n";

type PresetId = (typeof COLOR_PRESETS)[number]["id"];

/** Each preset's tile icon; its numbers and names are in lib/colorPresets. */
const ICONS: Record<PresetId, typeof Flame> = {
  Enhance: Wand2,
  Vivid: Flame,
  Fade: Cloud,
  Dark: Moon,
  Warm: Sun,
  Cool: Snowflake,
  Mono: Contrast,
  Noir: Clapperboard,
  Airy: Feather,
  Moody: CloudRain,
  Recover: Eclipse,
  Lift: Sunrise,
};
const PRESETS = COLOR_PRESETS.map((p) => ({ ...p, Icon: ICONS[p.id] }));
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
