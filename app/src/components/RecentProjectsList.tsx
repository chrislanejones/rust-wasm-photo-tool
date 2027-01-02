// Recent projects (Night 8, ADR-117 §9): the .ihorse files this app saved into
// or opened, newest first. A click opens one again (after a reload, the
// browser asks once); X takes it off the list. Nothing renders while the list
// is empty, so browsers that download their saves never see it.
//
// One list in two places: Settings → Import / Export, under Save / Open project,
// with "Clear list"; and the New dialog, the first few, where a session starts.
import { useId } from "react";
import { FileStack, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { formatDate, useT } from "@/lib/i18n";
import {
  clearRecentProjects,
  openRecentProject,
  removeRecentProject,
  useRecentProjectsStore,
} from "@/lib/ihorse/recentProjects";

export function RecentProjectsList({
  limit,
  canClear = false,
  disabled = false,
  onOpened,
}: {
  /** Show at most this many. */
  limit?: number;
  /** Offer "Clear list" (Settings). */
  canClear?: boolean;
  disabled?: boolean;
  /** After a click opened the project or showed its photo. */
  onOpened?: () => void;
}) {
  const t = useT();
  const headingId = useId();
  const list = useRecentProjectsStore((s) => s.list);
  if (list.length === 0) return null;
  const shown = limit ? list.slice(0, limit) : list;
  return (
    <section aria-labelledby={headingId} className="w-full space-y-1.5" data-testid="recent-projects">
      <h3 id={headingId} className="text-xs text-text-secondary">
        {t("files.recent.title")}
      </h3>
      <ul className="space-y-1">
        {shown.map((entry) => {
          const when = formatDate(entry.usedAt, { dateStyle: "medium", timeStyle: "short" });
          return (
            <li key={entry.id} className="flex items-center gap-1">
              <Button
                variant="ghost"
                disabled={disabled}
                onClick={() => void openRecentProject(entry.id).then((ok) => ok && onOpened?.())}
                className="min-w-0 flex-1 justify-start gap-2 text-left"
                title={t("files.recent.open", { name: entry.name })}
              >
                <FileStack className="h-4 w-4 shrink-0" />
                <span className="truncate text-text-primary">{entry.name}</span>
                <span className="ml-auto shrink-0 text-xs text-text-secondary">{when}</span>
              </Button>
              <IconButton
                icon={X}
                label={t("files.recent.remove", { name: entry.name })}
                onClick={() => void removeRecentProject(entry.id)}
              />
            </li>
          );
        })}
      </ul>
      {canClear && (
        <Button variant="ghost" className="w-full" onClick={() => void clearRecentProjects()}>
          {t("files.recent.clear")}
        </Button>
      )}
    </section>
  );
}
