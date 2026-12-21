import type { ComponentType, SVGProps } from "react";
import { ChartColumn, History, Layers, MousePointerSquareDashed, SquaresUnite } from "lucide-react";
import { groupById, subToolByKey } from "@/features/tools/toolGroups";
import type { SectionKey } from "./reviewLayout";

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

/** One glyph per section, shared by the section heads and the picker.
 *  Layers and Reselect come from the tool registry, so the Review heading and
 *  the Tools tile that does the same job always draw the same thing: Layers is
 *  Edit → Layers (`edit/resize-layer`), Reselect is the Select group's
 *  circular marquee. History, Histogram and Combine keep their own symbols —
 *  Histogram is a reading, not the Levels tool, so it must not borrow Levels'
 *  glyph. The lucide fallbacks only matter if a registry key is renamed;
 *  ReviewPanel.sections.test.ts pins that they are not in use. */
export const SECTION_ICONS: Readonly<Record<SectionKey, IconComponent>> = {
  history: History,
  layers: (subToolByKey("edit/resize-layer")?.subTool.icon as IconComponent | undefined) ?? Layers,
  reselect: (groupById("select")?.icon as IconComponent | undefined) ?? MousePointerSquareDashed,
  // Bars, not an area: a histogram is a bar chart, and the area glyph read as
  // "a graph of something".
  histogram: ChartColumn,
  combine: SquaresUnite,
};

/** The picker's heading id; its slot is labelled by it. */
export const PICKER_TITLE_ID = "review-picker-title";
