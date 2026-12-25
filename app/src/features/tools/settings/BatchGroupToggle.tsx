// Batch › Main | Exceptions — the one switch every Batch tool shares. Same
// control as the top bar's Tools | Gallery | Review. Logo, Text, Rename and AI
// Rename run on the group that is showing; Crop, Strip info, Resize & Compress
// and Redact keep settings for each group and run both at once. Each panel
// says which beside its action (BatchParts › BatchActionRow).
import { Images, SquareDashed } from "lucide-react";
import { ToggleButtonGroup } from "@/components/ui/toggle-button-group";
import { useT } from "@/lib/i18n";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import { useBatchGroups } from "./useBatchGroups";

export function BatchGroupToggle({
  photos,
  activePhotoId,
}: {
  photos: PhotoEntry[];
  activePhotoId: string | null;
}) {
  const t = useT();
  const { groups, hasExceptions, group, stored, setGroup } = useBatchGroups(photos, activePhotoId);
  return (
    <div className="space-y-2">
      <ToggleButtonGroup
        mode="select"
        aria-label={t("batch.groups")}
        // Label-only, the count in a badge, the two halves sharing the row.
        noIcons
        fill
        items={[
          {
            key: "main",
            icon: Images,
            label: t("batch.main"),
            count: groups.main.length,
            active: group === "main",
            onToggle: () => setGroup("main"),
          },
          {
            key: "exceptions",
            icon: SquareDashed,
            label: t("batch.exceptions"),
            count: groups.exceptions.length,
            active: group === "exceptions",
            onToggle: () => setGroup("exceptions"),
          },
        ]}
      />
      {!hasExceptions && stored === "exceptions" && (
        <p className="text-2xs text-theme-muted-foreground">
          {t("batch.groups.empty")}
        </p>
      )}
    </div>
  );
}
