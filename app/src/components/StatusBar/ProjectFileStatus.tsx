// The .ihorse file the open photo is saved in, and whether it has changed
// since (Night 6, ADR-117 §7). Absent until the photo is saved into a project
// file, or opened from one that it saves back into.
import { StatusMark } from "@/components/ui/status-mark";
import { useT } from "@/lib/i18n";
import { shortcutLabel } from "@/lib/platform";
import { useProjectFileStore } from "@/lib/ihorse/projectFile";
import { useGalleryStore } from "@/stores/useGalleryStore";

export function ProjectFileStatus() {
  const t = useT();
  const photoId = useGalleryStore((s) => s.activePhotoId);
  const file = useProjectFileStore((s) => (photoId ? s.files[photoId] : undefined));
  if (!file) return null;
  const { name, edited, inPlace } = file;
  // As this computer writes it: ⌘S on a Mac. Formatted on its own, so a file
  // name that looks like a shortcut is left as it is.
  const key = shortcutLabel("Ctrl+S");
  const title = edited
    ? t(inPlace ? "files.status.project.edited.title" : "files.status.project.edited.title.download", { name, key })
    : t(inPlace ? "files.status.project.title" : "files.status.project.title.download", { name, key });
  return (
    <>
      <span
        className="status-zoom inline-flex min-w-0 items-center gap-1"
        data-testid="status-project-file"
        data-edited={edited ? "true" : "false"}
        title={title}
      >
        {edited ? (
          <StatusMark kind="localOnly" />
        ) : (
          <StatusMark kind="complete" label={t("files.status.project.saved")} />
        )}
        <span className="truncate">{edited ? t("files.status.project.edited", { name }) : name}</span>
      </span>
      <span className="status-divider" />
    </>
  );
}
