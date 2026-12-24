// Create › Select objects — its own panel (Night 10-28).
//
// The sub-tool shares the `shapes` tool and carries no mode, so it used to
// render ShapesSettings in whatever mode came before it. After Arrows &
// Diagram Shapes that was the whole arrow and diagram picker under a second
// tile, which read as two tiles for one tool. Picking happens on the canvas
// and the actions live on the canvas's "N selected" bar
// (AnnotationSelectionLayer), so the panel only names the tool, says how to
// pick, and shows the count.
import { SectionHeader } from "@/components/ui/section-header";
import { ToolPanel } from "@/components/ui/tool-panel";
import { useT } from "@/lib/i18n";
import { pickedCount } from "@/lib/annotationSelection";
import { useAnnotationStore } from "@/stores/useAnnotationStore";

export function SelectObjectsSettings() {
  const t = useT();
  const count = useAnnotationStore((s) => pickedCount(s.picked));
  return (
    // Compact, as every Create panel is (UI Refinement Day 3).
    <ToolPanel density="adaptive">
      <SectionHeader
        title={t("selectObjects.title")}
        value={count > 0 ? t("selectObjects.count", { count }) : undefined}
        info={t("selectObjects.info")}
      />
    </ToolPanel>
  );
}
