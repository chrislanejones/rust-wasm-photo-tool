// Batch › Strip info (Night 11-21, 231, ADR-108). Removes the location (or
// all camera info) from every photo's STORED copy, so every later export,
// phone Save and computer-to-phone pairing send carries the stripped file.
// Main | Exceptions like every Batch tool (ADR-079); Exceptions start on
// "Leave as is".
//
// It replaces stored files and has no undo, so it asks first. It is lossless
// (lib/batchStripInfo.ts): the pixels never change, which is why the open
// photo needs no engine step and no reload — only its stored keys move.
import { useCallback, useRef, useState } from "react";
import { MapPinOff } from "lucide-react";
import { PanelAction } from "@/components/ui/panel-action-bar";
import { BatchActionRow, BatchResultList, BatchWarning } from "./BatchParts";
import { rowCounts } from "@/lib/batchScope";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { SectionHeader } from "@/components/ui/section-header";
import { ControlRow } from "@/components/ui/control-row";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/sonner";
import { useT } from "@/lib/i18n";
import { getOriginal, putOriginal } from "@/lib/dexie/originalsAdapter";
import { deleteReplacedOriginal } from "@/lib/originalRefs";
import { collectExtraRoots } from "@/lib/extraRoots";
import { STRIP_CHOICES, confirmText, stripStoredCopy, type StripChoice } from "@/lib/batchStripInfo";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useBatchStripInfoStore } from "@/stores/useBatchStripInfoStore";
import { groupOf } from "@/stores/useBatchGroupStore";
import { useBatchGroups } from "./useBatchGroups";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";

interface Props {
  photos: PhotoEntry[];
  activePhotoId: string | null;
  setPhotos: React.Dispatch<React.SetStateAction<PhotoEntry[]>>;
}

type Row = { id: string; name: string; status: "stripped" | "clean" | "skipped" | "failed"; note?: string };

/** The summary over the rows, once a run has ended, in this order. */
const ROW_COUNT = {
  stripped: "batch.strip.count.stripped",
  clean: "batch.strip.count.clean",
  skipped: "batch.strip.count.skipped",
  failed: "batch.strip.count.failed",
} as const;

const ROW_TEXT = {
  stripped: "batch.strip.row.stripped",
  clean: "batch.strip.row.clean",
  skipped: "batch.strip.row.skipped",
  failed: "batch.strip.row.failed",
} as const;

const APPLY_ALL = {
  location: "batch.strip.applyAll.location",
  all: "batch.strip.applyAll.all",
  keep: "batch.strip.applyAll.keep",
} as const;

export function StripInfoBatchPanel({ photos, activePhotoId, setPhotos }: Props) {
  const t = useT();
  const { exceptionIds, groups, hasExceptions, group: editing } = useBatchGroups(photos, activePhotoId);
  const choices = useBatchStripInfoStore((s) => s.choices);
  const setChoice = useBatchStripInfoStore((s) => s.setChoice);
  const choice = choices[editing];

  const runningRef = useRef(false);
  const [running, setRunning] = useState(false);
  const [asking, setAsking] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);

  const choiceOf = useCallback(
    (id: string): StripChoice => useBatchStripInfoStore.getState().choices[groupOf(exceptionIds, id)],
    [exceptionIds],
  );
  const counts = { location: 0, all: 0 };
  for (const p of photos) {
    const c = choices[groupOf(exceptionIds, p.id)];
    if (c !== "keep") counts[c]++;
  }
  const touched = counts.location + counts.all;

  const run = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    setRunning(true);
    setRows([]);
    const out: Row[] = [];
    try {
      for (const photo of photos) {
        const r = await stripStoredCopy(photo, choiceOf(photo.id), { getOriginal, putOriginal });
        if (r.status === "stripped") {
          setPhotos((prev) => prev.map((x) => (x.id === photo.id ? { ...x, ...r.patch } : x)));
          for (const [oldKey, newKey] of r.replaced) {
            void deleteReplacedOriginal({
              oldKey,
              newKey,
              photoId: photo.id,
              photos: useGalleryStore.getState().photos,
              extraRoots: collectExtraRoots(),
            });
          }
          out.push({ id: photo.id, name: photo.name, status: "stripped" });
        } else {
          out.push({ id: photo.id, name: photo.name, status: r.status, note: r.note });
        }
        setRows([...out]);
      }
      const stripped = out.filter((r) => r.status === "stripped").length;
      const failed = out.filter((r) => r.status === "failed").length;
      (failed > 0 ? toast.warning : toast.success)(
        failed > 0
          ? t("toast.batch.strippedSome", { done: stripped, count: failed })
          : t("toast.batch.stripped", { count: stripped }),
      );
    } finally {
      runningRef.current = false;
      setRunning(false);
    }
  }, [photos, choiceOf, setPhotos, t]);

  const label = (c: StripChoice) => t(STRIP_CHOICES.find((o) => o.id === c)!.label);
  const buttonLabel = running
    ? t("batch.strip.running", { photo: Math.min(rows.length + 1, photos.length), total: photos.length })
    : hasExceptions
      ? (["main", "exceptions"] as const)
          .filter((g) => groups[g].length > 0)
          .map((g) => t("batch.strip.applyGroup", { choice: label(choices[g]), photos: groups[g].length }))
          .join(" · ")
      : t(APPLY_ALL[choice]);
  // A group on "Leave as is" is part of the pass and skipped by its own
  // choice: said beside the action, so the run never surprises.
  const leftAlone = hasExceptions
    ? (["main", "exceptions"] as const).filter((g) => groups[g].length > 0 && choices[g] === "keep")
    : [];
  const detail =
    leftAlone.length === 0
      ? null
      : leftAlone.length === 2
        ? t("batch.strip.keeps.both")
        : leftAlone[0] === "main"
          ? t("batch.strip.keeps.main")
          : t("batch.strip.keeps.exceptions");

  // A fragment in ToolModeToggle's compact ToolPanel (12px between parts).
  return (
    <>
      <SectionHeader
        title={t("batch.strip.title")}
        info={t("batch.strip.info")}
      />

      <ControlRow label={t("batch.strip.choice")}>
        {({ labelId }) => (
          <ToolButtonGroup
            aria-labelledby={labelId}
            options={STRIP_CHOICES.map((o) => ({ ...o, label: t(o.label) }))}
            value={choice}
            onChange={(c) => setChoice(editing, c)}
            columns={3}
          />
        )}
      </ControlRow>

      <BatchWarning>{t("batch.strip.warning")}</BatchWarning>

      <BatchActionRow
        scope="both"
        detail={detail}
        reason={touched === 0 && !running ? t("batch.strip.nothing") : undefined}
      >
        <PanelAction onClick={() => setAsking(true)} disabled={running || touched === 0}>
          {buttonLabel}
        </PanelAction>
      </BatchActionRow>

      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title={t("batch.strip.confirm.title")}
        titleIcon={MapPinOff}
        confirmLabel={t("batch.strip.confirm.yes")}
        confirmIcon={MapPinOff}
        tone="destructive"
        cancelLabel={t("dialog.cancel")}
        onConfirm={() => {
          setAsking(false);
          void run();
        }}
      >
        {confirmText(counts)} {t("batch.strip.confirm.body")}
      </ConfirmDialog>

      <BatchResultList
        label={t("batch.strip.results")}
        summary={running ? null : rowCounts(rows, ROW_COUNT)}
        rows={rows.map((r) => ({
          id: r.id,
          name: r.name,
          status: r.status,
          value: (
            <span className="text-theme-muted-foreground">{r.note && r.status !== "clean" ? r.note : t(ROW_TEXT[r.status])}</span>
          ),
        }))}
      />
    </>
  );
}
