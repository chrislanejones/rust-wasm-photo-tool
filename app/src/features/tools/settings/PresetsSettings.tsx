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
import { COLOR_PRESETS, type ColorPreset } from "@/lib/colorPresets";
import { ToolPanel } from "@/components/ui/tool-panel";
import { shortcutLabel } from "@/lib/platform";

interface Preset extends ColorPreset {
  Icon: typeof Flame;
}

/** Each preset's tile icon; its numbers are in lib/colorPresets. */
const ICONS: Record<string, typeof Flame> = {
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
const PRESETS: Preset[] = COLOR_PRESETS.map((p) => ({ ...p, Icon: ICONS[p.label] ?? Wand2 }));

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
  const [hovered, setHovered] = useState<string | null>(null);
  const [applied, setApplied] = useState<string | null>(null);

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
    setHovered(p.label);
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
      setApplied(p.label);
      window.setTimeout(() => setApplied(null), 1400);
    }
  };

  // Every preset is one click in the right-click menu too, through this
  // panel's own commit (one undo step each, as here).
  usePublishPanelActions(
    "enhance/presets",
    PRESETS.map((p) => ({
      id: `preset-${p.label}`,
      label: p.label,
      disabledReason: imageReady ? undefined : "No image",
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
        title="Presets"
        info="Hover a preset to see it on your photo; click to keep it. Each one is a single undo-able step, and they stack if you apply more than one."
      />

      <div
        className="grid grid-cols-3 gap-2 [grid-auto-rows:1fr]"
        onMouseLeave={() => void leave()}
      >
        {PRESETS.map((p) => (
          <ToolButton
            key={p.label}
            stacked
            compact
            disabled={!imageReady}
            title={p.blurb}
            aria-label={`Apply ${p.label} — ${p.blurb}`}
            onMouseEnter={() => void enter(p)}
            onFocus={() => void enter(p)}
            onBlur={() => void leave()}
            onClick={() => void commit(p)}
          >
            <p.Icon /> {p.label}
          </ToolButton>
        ))}
      </div>

      <p className="text-xs text-muted-foreground" aria-live="polite">
        {applied
          ? `${applied} applied — ${shortcutLabel("Ctrl+Z")} puts it back.`
          : hovered
            ? `Previewing ${hovered}. Click to keep it.`
            : imageReady
              ? "Hover a preset to try it on your photo."
              : "Load a photo to use presets."}
      </p>
    </ToolPanel>
  );
}
