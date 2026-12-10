import { useState } from "react";
import Picker from "@emoji-mart/react";
import { Copy, Smile } from "lucide-react";
import type { StampSettings } from "@/lib/types";
import { SizeSlider } from "@/components/ui/size-slider";
import { StabilizerRow } from "./StabilizerRow";
import { PresetsDisclosure } from "./PresetsDisclosure";
import { ControlCluster } from "@/components/ui/tool-panel";
import { useToolStore } from "@/stores/useToolStore";
import { ToolModeToggle } from "@/components/ui/tool-mode-toggle";
import type { ToolMode } from "@/components/ui/tool-mode-toggle";
import { useResolvedTheme } from "@/lib/useTheme";
import { shortcutLabel } from "@/lib/platform";

// The emoji list is ~80 KB gzipped. Imported at the top it rode in the main
// chunk on every load; emoji-mart takes `data` as an async function, so the
// list is fetched the first time the picker opens and never before.
const loadEmojiData = async () => (await import("@emoji-mart/data")).default;

const SIZE_PRESETS = [8, 16, 24, 32] as const;
const HARDNESS_PRESETS = [0, 33, 66, 100] as const;
const OPACITY_PRESETS = [25, 50, 75, 100] as const;
const EMOJI_SIZE_PRESETS = [32, 48, 64, 96] as const;
/** The preset dots' glyph sizes, px — one per EMOJI_SIZE_PRESETS entry. */
const EMOJI_GLYPH_PX = [10, 13, 16, 20] as const;

interface StampSettingsPanelProps {
  settings: StampSettings;
  onChange: (s: StampSettings) => void;
  emoji?: string;
  emojiSize?: number;
  onEmojiChange?: (e: string) => void;
  onEmojiSizeChange?: (s: number) => void;
  activeMode?: StampMode;
  onModeChange?: (mode: StampMode) => void;
}

/** "red" (Red Stamps) moved to the Text tool as its Stamps mode in v17
 *  (ADR-109): a stamp is an editable text now. */
export type StampMode = "clone" | "emojis";

/** Stamp's sub-modes for the shared ToolModeToggle — the icon-grid pattern
 *  the Ratio picker uses (see ShapeSettings.tsx's SHAPES_TOOL_MODES for the
 *  identical treatment). */
const STAMP_TOOL_MODES: readonly ToolMode<StampMode>[] = [
  {
    id: "clone",
    label: "Clone Stamp",
    icon: Copy,
    info: shortcutLabel("Alt+Click to set the clone source, then paint elsewhere on the canvas to stamp copies of it."),
  },
  {
    id: "emojis",
    label: "Emoji",
    icon: Smile,
    info: "Pick an emoji, then click on the canvas to place it at the chosen size.",
  },
];

export function StampSettingsPanel({
  settings,
  onChange,
  emoji = "",
  emojiSize = 48,
  onEmojiChange,
  onEmojiSizeChange,
  activeMode,
  onModeChange,
}: StampSettingsPanelProps) {
  const [internalMode, setInternalMode] = useState<StampMode>("clone");
  const mode = activeMode ?? internalMode;
  const emojiTheme = useResolvedTheme();
  // The stroke stabilizer is a ToolSettings field shared by paint, eraser,
  // blur and the clone stamp; this panel is handed StampSettings, so it reads
  // and writes the one shared field directly rather than growing a copy.
  const stabilizer = useToolStore((st) => st.toolSettings.paintStabilizer);
  const setToolSettings = useToolStore((st) => st.setToolSettings);

  const handleModeChange = (id: string) => {
    const m = id as StampMode;
    setInternalMode(m);
    onModeChange?.(m);
  };

  return (
    <ToolModeToggle
      modes={STAMP_TOOL_MODES}
      columns={2}
      activeMode={mode}
      onModeChange={handleModeChange}
      // Compact (UI Refinement Day 3): inline rows, presets one disclosure away.
      // Adaptive (Day 6): follows the Tools body's height.
      density="adaptive"
    >
      {(m) => {
        switch (m) {
          // ── Clone Stamp ──
          case "clone":
            return (
              <>
                {/* Size, Hardness, Opacity: inline rows, one cluster. Hardness
                    and Opacity are held 0–1 and shown as whole percents, as
                    before; the track keeps each row's presets' scale. */}
                <ControlCluster>
                  <SizeSlider
                    layout="inline"
                    label="Brush Size"
                    value={settings.brushSize}
                    min={4}
                    max={64}
                    onChange={(v) => onChange({ ...settings, brushSize: v })}
                    presets={SIZE_PRESETS}
                  />
                  <SizeSlider
                    layout="inline"
                    label="Hardness"
                    min={0}
                    max={100}
                    value={Math.round(settings.hardness * 100)}
                    onChange={(v) => onChange({ ...settings, hardness: v / 100 })}
                    presets={HARDNESS_PRESETS}
                    unit="%"
                  />
                  <SizeSlider
                    layout="inline"
                    label="Opacity"
                    min={1}
                    max={100}
                    value={Math.round(settings.opacity * 100)}
                    onChange={(v) => onChange({ ...settings, opacity: v / 100 })}
                    presets={OPACITY_PRESETS}
                    unit="%"
                  />
                </ControlCluster>

                {/* Reads the STORE, not `settings`: the stabilizer lives on
                    ToolSettings (shared with paint, eraser and blur) while
                    this panel is handed StampSettings. One dial everywhere is
                    the whole point, so it must not be copied onto a second
                    settings object to make a prop line up. */}
                <StabilizerRow
                  compact
                  value={stabilizer}
                  onChange={(paintStabilizer) =>
                    setToolSettings((p) => ({ ...p, paintStabilizer }))
                  }
                />

                {/* Hardness draws the same dot feathered → crisp, Opacity faint
                    → solid, so the two rows never read as Brush Size's. */}
                <PresetsDisclosure
                  label="Brush presets"
                  rows={[
                    { label: "Brush Size", presets: SIZE_PRESETS, value: settings.brushSize, onChange: (v) => onChange({ ...settings, brushSize: v }) },
                    { label: "Hardness", presets: HARDNESS_PRESETS, value: Math.round(settings.hardness * 100), onChange: (v) => onChange({ ...settings, hardness: v / 100 }), unit: "%", variant: "hardness" },
                    { label: "Opacity", presets: OPACITY_PRESETS, value: Math.round(settings.opacity * 100), onChange: (v) => onChange({ ...settings, opacity: v / 100 }), unit: "%", variant: "opacity" },
                  ]}
                />
              </>
            );

          // ── Emojis ──
          case "emojis":
            return (
              <>
                <div className="emoji-picker-host">
                  <Picker
                    data={loadEmojiData}
                    onEmojiSelect={(e: { native: string }) =>
                      onEmojiChange?.(e.native)
                    }
                    theme={emojiTheme}
                    previewPosition="none"
                    skinTonePosition="none"
                    navPosition="top"
                    perLine={7}
                    maxFrequentRows={1}
                    dynamicWidth={true}
                  />
                </div>
                {/* The pick, said in one line, not a tinted card (the only
                    bordered box left in Create). Polite, so a new pick is heard. */}
                <p role="status" data-testid="emoji-picked" className="flex items-center gap-2 text-2xs text-text-secondary">
                  {emoji ? (
                    <>
                      <span role="img" aria-label={`Emoji ${emoji}`} className="text-xl leading-none">{emoji}</span>
                      <span>Selected · click the canvas to place it</span>
                    </>
                  ) : (
                    <span>Pick an emoji, then click the canvas</span>
                  )}
                </p>
                <ControlCluster>
                  <SizeSlider
                    layout="inline"
                    label="Size"
                    // "Size" alone reads as nothing out of context.
                    name="Emoji size"
                    value={emojiSize}
                    min={16}
                    max={128}
                    onChange={(v) => onEmojiSizeChange?.(v)}
                    presets={EMOJI_SIZE_PRESETS}
                  />
                </ControlCluster>
                <PresetsDisclosure
                  label="Size presets"
                  rows={[
                    {
                      label: "Size",
                      presets: EMOJI_SIZE_PRESETS,
                      value: emojiSize,
                      onChange: (v) => onEmojiSizeChange?.(v),
                      // Each glyph fits INSIDE its 28px circle (the biggest was
                      // 38px and pushed the ring off center — Chris, 12-01-2026).
                      // Growing, not to scale: 32 → 96 reads as 10 → 20px.
                      renderPreset: (_size, i) => (
                        <span aria-hidden className="block leading-none" style={{ fontSize: EMOJI_GLYPH_PX[i] }}>
                          😀
                        </span>
                      ),
                    },
                  ]}
                />
              </>
            );
        }
      }}
    </ToolModeToggle>
  );
}
