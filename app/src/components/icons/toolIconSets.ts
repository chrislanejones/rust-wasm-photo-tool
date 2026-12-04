// Lookup maps for the two custom icon sets in ./ToolIcons. Kept in their own
// file so ToolIcons.tsx exports only components (react-refresh rule).
// Keys match the ids in features/tools/toolGroups.ts: group ids, and the
// Enhance sub-tool ids (Resize & Compress is `compress`).
import {
  LineEnhanceIcon,
  LineSelectIcon,
  LineCreateIcon,
  LineEditIcon,
  LineBatchIcon,
  LineResizeIcon,
  LineAdjustmentsIcon,
  LineLevelsIcon,
  LinePresetsIcon,
  LineAiIcon,
  DuoEnhanceIcon,
  DuoSelectIcon,
  DuoCreateIcon,
  DuoEditIcon,
  DuoBatchIcon,
  DuoResizeIcon,
  DuoAdjustmentsIcon,
  DuoLevelsIcon,
  DuoPresetsIcon,
  DuoAiIcon,
} from "./ToolIcons";

export const LINE_GROUP_ICONS = {
  enhance: LineEnhanceIcon,
  select: LineSelectIcon,
  create: LineCreateIcon,
  edit: LineEditIcon,
  batch: LineBatchIcon,
} as const;

export const LINE_ENHANCE_ICONS = {
  compress: LineResizeIcon,
  adjustments: LineAdjustmentsIcon,
  levels: LineLevelsIcon,
  presets: LinePresetsIcon,
  ai: LineAiIcon,
} as const;

export const DUO_GROUP_ICONS = {
  enhance: DuoEnhanceIcon,
  select: DuoSelectIcon,
  create: DuoCreateIcon,
  edit: DuoEditIcon,
  batch: DuoBatchIcon,
} as const;

export const DUO_ENHANCE_ICONS = {
  compress: DuoResizeIcon,
  adjustments: DuoAdjustmentsIcon,
  levels: DuoLevelsIcon,
  presets: DuoPresetsIcon,
  ai: DuoAiIcon,
} as const;
