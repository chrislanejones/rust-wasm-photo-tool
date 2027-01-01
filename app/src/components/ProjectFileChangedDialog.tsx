// "This file has changed": asked by a save when its .ihorse file changed on
// disk since this app last wrote or opened it (Night 7, ADR-117 §8). Closing
// it any way but the two buttons cancels the save.
import { FileWarning } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useT } from "@/lib/i18n";
import { useFileChangedStore } from "@/lib/ihorse/fileChanged";

export function ProjectFileChangedDialog() {
  const t = useT();
  const question = useFileChangedStore((s) => s.question);
  return (
    <ConfirmDialog
      open={question !== null}
      onOpenChange={(open) => !open && question?.answer("cancel")}
      title={t("files.project.changed.title")}
      titleIcon={FileWarning}
      cancelLabel={t("dialog.cancel")}
      altLabel={t("files.project.changed.saveAs")}
      onAlt={() => question?.answer("saveAs")}
      confirmLabel={t("files.project.changed.replace")}
      tone="destructive"
      onConfirm={() => question?.answer("replace")}
    >
      {t("files.project.changed.body", { name: question?.name ?? "" })}
    </ConfirmDialog>
  );
}
