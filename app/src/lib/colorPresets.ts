// The color presets' numbers: Enhance › Presets shows them as tiles, and voice
// applies one by name ("vivid look", docs/19 Day 4). One table for both.
import type { PresetStack } from "@/hooks/useTransforms";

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
export interface ColorPreset extends PresetStack {
  label: string;
  blurb: string;
}

export const COLOR_PRESETS: readonly ColorPreset[] = [
  {
    label: "Enhance",
    blurb: "Lifts contrast a little and opens the shadows",
    brightness: 0.08,
    contrast: 1.25,
    saturation: 1.05,
    shadows: 14,
    highlights: 6,
  },
  {
    label: "Vivid",
    blurb: "Pushes contrast and color hard",
    brightness: 0,
    contrast: 1.5,
    saturation: 1.35,
    shadows: 0,
    highlights: 10,
  },
  {
    label: "Fade",
    blurb: "Flattens contrast for a soft, matte look",
    brightness: 0.06,
    contrast: 0.72,
    saturation: 0.85,
    shadows: 18,
    highlights: 0,
  },
  {
    label: "Dark",
    blurb: "Deepens the shadows and holds the highlights",
    brightness: -0.12,
    contrast: 1.1,
    saturation: 1,
    shadows: -10,
    highlights: 14,
  },
  {
    label: "Warm",
    blurb: "Brighter and more saturated, with softer highlights",
    brightness: 0.05,
    contrast: 1.12,
    saturation: 1.22,
    shadows: 8,
    highlights: 12,
  },
  {
    label: "Cool",
    blurb: "Pulls color back for a cleaner, cooler picture",
    brightness: 0.02,
    contrast: 1.18,
    saturation: 0.78,
    shadows: 0,
    highlights: 8,
  },
  {
    label: "Mono",
    blurb: "Black and white, with the tones left where they were",
    brightness: 0.02,
    contrast: 1.2,
    saturation: 0,
    shadows: 10,
    highlights: 8,
  },
  {
    label: "Noir",
    blurb: "Black and white with hard contrast and heavy blacks",
    brightness: -0.05,
    contrast: 1.6,
    saturation: 0,
    shadows: -24,
    highlights: 18,
  },
  {
    label: "Airy",
    blurb: "Opens the picture up bright and light",
    brightness: 0.16,
    contrast: 0.9,
    saturation: 0.95,
    shadows: 30,
    highlights: -8,
  },
  {
    label: "Moody",
    blurb: "Dark and saturated, with the shadows closed down",
    brightness: -0.1,
    contrast: 1.35,
    saturation: 1.15,
    shadows: -20,
    highlights: 20,
  },
  {
    label: "Recover",
    blurb: "Pulls detail back out of a blown-out sky",
    brightness: 0,
    contrast: 1.05,
    saturation: 1.05,
    shadows: 12,
    highlights: 45,
  },
  {
    label: "Lift",
    blurb: "Opens deep shadows on a dark or backlit photo",
    brightness: 0.1,
    contrast: 1.05,
    saturation: 1.05,
    shadows: 48,
    highlights: 6,
  },
];
