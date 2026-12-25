// ===== FILE: app/src/features/tools/toolModules.ts =====
// The tool REGISTRY shape (WT2 arc). A ToolModule is the self-contained
// description of one tool: identity, sub-modes, and its settings panel.
// Tools are migrated into this registry one per session (see the
// tool-module-migration skill); Paint is the first registered module and the
// reference implementation of the ToolModeToggle pattern.
//
// IMPORTANT — this file only LAYS THE SHAPE. Routing (ToolsSidebar's
// activeTool switch, keyboard shortcuts, persistence keys) is NOT wired
// through the registry yet; that happens per-tool in later sessions. Do not
// add AppShell wiring here or anywhere else.
import { t } from "@/lib/i18n";
import type { ToolType } from "@/lib/types";
import type { ToolMode } from "@/components/ui/tool-mode-toggle";
import {
  Paintbrush,
  Shrink,
  VectorSquare,
  SquareDashedMousePointer,
  Frame,
} from "lucide-react";
import { PaintSettings, PAINT_MODES } from "./settings/PaintSettings";
import type { PaintMode } from "./settings/PaintSettings";
import { ResizeSettings } from "./settings/ResizeSettings";
import { TransformCropSettings } from "./settings/TransformCropSettings";
import { SelectSettings, SELECT_MODES } from "./settings/SelectSettings";
import {
  PerspectiveSettings,
  PERSPECTIVE_MODES,
} from "./settings/PerspectiveSettings";
import type {
  PerspectiveMode,
  SelectionKind,
} from "@/stores/useToolStore";

/**
 * Minimal registry entry for one tool. Kept deliberately small — fields are
 * added only when a migration session actually needs them.
 */
interface ToolModule<M extends string = string> {
  /** Registry id. MUST equal the tool's legacy `ToolType` id (`brush`,
   *  `stamp`, `emoji`, `arrow`, …) — ids are renamed to match labels only
   *  during that tool's own migration session, never here (shortcuts and
   *  persistence keys depend on them). */
  id: ToolType;
  /** Display label. The rail and palette read `toolGroups.ts` since phase 3a
   *  (the old `toolConfig.ts` TOOLS table was retired with it). */
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Sub-modes rendered by the shared ToolModeToggle (icon-row + title +
   *  body). Empty array for single-mode tools. */
  modes: readonly ToolMode<M>[];
  /** The tool's settings panel (sidebar body). Props stay tool-specific until
   *  each tool's own migration session standardizes them — `never` makes that
   *  explicit: nothing renders panels FROM the registry yet, and anything that
   *  tries must first give modules a standardized props contract. */
  Settings: React.ComponentType<never>;
}

/** Paint — first registered module; consumer #1 of ToolModeToggle. */
const paintModule: ToolModule<PaintMode> = {
  id: "brush", // legacy id — see ToolModule.id
  get label() { return t("commands.module.paint"); },
  icon: Paintbrush,
  modes: PAINT_MODES,
  Settings: PaintSettings,
};

/** Resize/Compress — second registered module (tool-UI arc Session 2.1).
 *  Registered under its legacy id `compress` (shortcut `1` and the ToolType
 *  union depend on it); the display label has been "Resize" since
 *  before the registry existed.
 *
 *  SINGLE-MODE since the Compress/Resize merge: both halves feed the same two
 *  scores, so they share one panel and there is no sub-mode left to store.
 *  `useToolStore.resizeMode` went with the toggle. */
const resizeModule: ToolModule = {
  id: "compress", // legacy id — see ToolModule.id
  get label() { return t("commands.tool.enhance.compress"); },
  icon: Shrink,
  modes: [],
  Settings: ResizeSettings,
};

/** Adjust — third registered module (tool-UI arc Session 2.6). Registered
 *  under its legacy id `crop` (shortcut `2` + persistence depend on it).
 *  Single-mode again since the Select half split into its own tool — the
 *  Adjust/Select ToolModeToggle and `useToolStore.adjustMode` went with it. */
const adjustModule: ToolModule = {
  id: "crop", // legacy id — see ToolModule.id
  get label() { return t("commands.module.adjust"); },
  icon: VectorSquare,
  modes: [],
  Settings: TransformCropSettings,
};

/** Select — fourth registered module, and the first tool whose registry id
 *  matches its label from birth (it split OUT of Adjust & Select, so there is
 *  no legacy id to honour). Its `modes` are the selection kinds — what a
 *  canvas CLICK does; the marquee drag (rect/ellipse) is a separate axis in
 *  `useToolStore.selectionShape`. */
const selectModule: ToolModule<SelectionKind> = {
  id: "select",
  get label() { return t("commands.tool.select"); },
  icon: SquareDashedMousePointer,
  modes: SELECT_MODES,
  Settings: SelectSettings,
};

/** Perspective — fifth registered module, and the SECOND tool whose registry
 *  id matches its label from birth (after Select). There is no legacy id to
 *  honour because the tool is new in v8.42: the `perspective` sub-tool had sat
 *  in the Edit group as `comingSoon` since the five-group restructure, carrying
 *  no `tool` at all, so nothing downstream ever spoke a different name for it.
 *
 *  Its `modes` are the three DRAG RULES — what dragging a handle does to the
 *  quad's other corners — not three separate geometries. Sub-mode state lives
 *  in `useToolStore.perspectiveMode`. */
const perspectiveModule: ToolModule<PerspectiveMode> = {
  id: "perspective",
  get label() { return t("commands.tool.edit.perspective"); },
  icon: Frame,
  modes: PERSPECTIVE_MODES,
  Settings: PerspectiveSettings,
};

/**
 * The registry. Partial — tools appear here one migration session at a time
 * (emoji/Batch next per the skill order; clone stamp last).
 */
export const TOOL_MODULES: Partial<Record<ToolType, ToolModule>> = {
  brush: paintModule,
  compress: resizeModule,
  crop: adjustModule,
  select: selectModule,
  perspective: perspectiveModule,
};
