// Hand-maintained — features.ts is regenerated from docs/04-Features.md, this
// isn't. Add an entry here whenever a new feature lands; a card falls back
// to a plain dot for anything unmapped rather than erroring.

import type { ElementType } from "react";
import {
  BadgeCheck,
  LayoutDashboard,
  Stamp,
  Move,
  Layers2,
  ShieldCheck,
  MonitorSmartphone,
  Keyboard,
  SlidersHorizontal,
  BarChart3,
  Zap,
  Pipette,
  Droplets,
  ArrowUpRight,
  Shapes,
  Paintbrush,
  PenTool,
  Type,
  SmilePlus,
  Download,
  Square,
  Images,
  ClipboardPaste,
  History,
  Save,
  Sparkles,
  Hand,
  GitCompare,
  GalleryHorizontalEnd,
  PanelRight,
  Upload,
  FileDown,
  Command,
  SunMoon,
  Ruler,
  Database,
  PanelLeft,
  Route,
  MousePointerClick,
  Palette,
  ScanText,
  CopyPlus,
  Magnet,
  CircleSmall,
  SquareDashedMousePointer,
  Grid3x3,
  Aperture,
  SwatchBook,
  Frame,
  Layers,
  FileArchive,
  ScrollText,
  Eraser,
  PackageOpen,
  RectangleHorizontal,
  SquarePen,
  FileCode,
  Shrink,
  Undo2,
} from "lucide-react";

const FEATURE_ICONS: Record<string, ElementType> = {
  "Clone Stamp": Stamp,
  "Stamps": BadgeCheck,
  "Edit group (Crop · Transform · Perspective · Color Picker · Layers · Canvas Size · Guides · Rulers and Grid)": Move,
  "Select group": SquareDashedMousePointer,
  "Placement grid": Grid3x3,
  "Text Shadow": Layers2,
  "Security tab": ShieldCheck,
  "Responsive / snapped windows": MonitorSmartphone,
  "Keyboard accessibility": Keyboard,
  // Shrink, the editor's own Resize & Compress glyph since v9.85.
  "Resize & Compress": Shrink,
  Adjustments: SlidersHorizontal,
  Levels: Aperture,
  Presets: SwatchBook,
  Histogram: BarChart3,
  "Fast integer compositing": Zap,
  "Color Picker": Pipette,
  "Blur Brush": Droplets,
  Arrows: ArrowUpRight,
  Shapes: Shapes,
  "Brush": Paintbrush,
  "Pen (Vector Paths)": PenTool,
  "Perspective / Distort / Skew": Frame,
  Text: Type,
  "Emoji Stamp": SmilePlus,
  Export: Download,
  "Blank Canvas": Square,
  Thumbnails: Images,
  "Copy/Paste Regions": ClipboardPaste,
  History: History,
  "Per-photo Edit Persistence": Save,
  Layers: Layers,
  "OpenRaster export and import": FileArchive,

  "Animated Panels": Sparkles,
  "Pan (H or Space)": Hand,
  "A/B Compare Slider": GitCompare,
  "Multi-photo Gallery": GalleryHorizontalEnd,
  "Review Panel": PanelRight,
  Upload: Upload,
  "Export formats": FileDown,
  "Keyboard Shortcut Modal": Command,
  "Diagnostics Log": ScrollText,
  "Erasers and AI removal": Eraser,
  "Light / Dark / System theme": SunMoon,
  "Rulers & Grids": Ruler,
  "State management (Zustand)": Database,

  // v8.6x tool-registry arc. These shipped in docs/04-Features.md — which
  // regenerates features.ts — while this file, which is hand-maintained, was
  // not updated, so all eight rendered as the fallback.
  "Five-group toolbar": PanelLeft,
  "Sub-tool routing": Route,
  "Sub-tool canvas dispatch": MousePointerClick,
  "Color picker history": Palette,
  OCR: ScanText,
  "Shape action bar": CopyPlus,
  "Stroke Stabilizer, everywhere": Magnet,
  // Without this the Batch › Crop card renders the fallback dot.
  "Batch Crop": PackageOpen,
  "Compare two photos": GitCompare,
  "Masonry view": LayoutDashboard,
  // v9.71–v9.74.
  "Text Border": RectangleHorizontal,
  "Re-editing keeps a text's look": SquarePen,
  "Paste SVG": FileCode,
  // v9.85.
  "Undo survives a reload, objects and all": Undo2,
};

// A DOT, not a square — deliberately. `Square` was the fallback, and "Blank
// Canvas" legitimately maps to `Square` too, so an unmapped feature was
// indistinguishable from a real one and just looked like a broken tile. A dot
// reads as "no icon yet" and matches what the header above has always claimed.
const FALLBACK_ICON = CircleSmall;

export function getFeatureIcon(name: string): ElementType {
  return FEATURE_ICONS[name] ?? FALLBACK_ICON;
}

/** The anchor id a feature renders under on /features.
 *
 *  Lives HERE, not in features.ts — that file is regenerated from
 *  docs/04-Features.md and anything added to it is wiped on the next run. It sits
 *  beside the icon map because both are the hand-written half of the feature
 *  data.
 *
 *  Shared with the command palette, which deep-links to these ids: two copies
 *  of this rule is exactly how a palette result quietly becomes a dead anchor. */
export const featureSlug = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
