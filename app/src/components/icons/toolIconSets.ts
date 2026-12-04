// Lookup maps for the custom icons in ./ToolIcons. Kept in their own file so
// ToolIcons.tsx exports only components (react-refresh rule). Keys match the
// ids in features/tools/toolGroups.ts: group ids, and the Enhance sub-tool ids
// (Resize & Compress is `compress`).
import {
  GroupEnhanceIcon,
  GroupSelectIcon,
  GroupCreateIcon,
  GroupEditIcon,
  GroupBatchIcon,
  EnhanceResizeIcon,
  EnhanceAdjustmentsIcon,
  EnhanceLevelsIcon,
  EnhancePresetsIcon,
  EnhanceAiIcon,
} from "./ToolIcons";

export const GROUP_ICONS = {
  enhance: GroupEnhanceIcon,
  select: GroupSelectIcon,
  create: GroupCreateIcon,
  edit: GroupEditIcon,
  batch: GroupBatchIcon,
} as const;

export const ENHANCE_ICONS = {
  compress: EnhanceResizeIcon,
  adjustments: EnhanceAdjustmentsIcon,
  levels: EnhanceLevelsIcon,
  presets: EnhancePresetsIcon,
  ai: EnhanceAiIcon,
} as const;
