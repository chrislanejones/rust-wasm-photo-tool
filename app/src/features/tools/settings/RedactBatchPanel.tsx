// Batch › Redact (Night 11-21, 230, ADR-108). Draw boxes on the open photo
// (BatchRedactFrame), pick Pixelate · Blur · Solid, and every photo in the
// batch is redacted in the same place. Main | Exceptions like every Batch
// tool (ADR-079): each group has its own boxes, and a group with none is
// skipped — so ticking a photo as an Exception keeps it out until you draw
// boxes for it.
//
// The open photo is ONE undo step; the others are written over their stored
// files with no undo, which the panel says above the button. The rules for
// each photo live in lib/batchRedactRun.ts.
import { useCallback, useRef, useState } from "react";
import { PanelAction } from "@/components/ui/panel-action-bar";
import { ControlCluster } from "@/components/ui/tool-panel";
import { BatchActionRow, BatchResultList, BatchWarning } from "./BatchParts";
import { rowCounts } from "@/lib/batchScope";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { SectionHeader } from "@/components/ui/section-header";
import { ControlRow } from "@/components/ui/control-row";
import { SizeSlider } from "@/components/ui/size-slider";
import { Button } from "@/components/ui/button";
import { ErrorNote } from "@/components/ui/status-note";
import { toast } from "@/components/ui/sonner";
import { useT, type MessageKey } from "@/lib/i18n";
import { ColorSwatchGrid } from "@/components/ColorSwatchGrid";
import { PlacementGrid, type PlacementCell } from "@/components/PlacementGrid";
import { TEXT_COLORS } from "@/lib/colors";
import { batchFailed, batchOutcome } from "@/lib/batchOutcome";
import {
  BLOCK_MAX,
  BLOCK_MIN,
  BLUR_MAX,
  BLUR_MIN,
  MAX_BOXES,
  type RedactPlacement,
  type RedactStyle,
} from "@/lib/batchRedact";
import { redactOpen, redactStored, type RedactRow } from "@/lib/batchRedactRun";
import { useBatchRedactStore } from "@/stores/useBatchRedactStore";
import { groupOf } from "@/stores/useBatchGroupStore";
import { useBatchGroups } from "./useBatchGroups";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import type { ImageHorseTool } from "stamp_tool";
import { errorText } from "@/lib/fileText";

// Every `label`, `title` and word in the tables below is a dictionary key.

const STYLE_OPTIONS = [
  { id: "pixelate", label: "batch.redact.style.pixelate" },
  { id: "blur", label: "batch.redact.style.blur" },
  { id: "solid", label: "batch.redact.style.solid" },
] as const satisfies readonly { id: RedactStyle; label: MessageKey }[];

/** The Position summary's words for a pinned corner. */
const ANCHOR_WORDS = {
  "top-left": "batch.redact.corner.topLeft",
  "top-center": "batch.redact.corner.top",
  "top-right": "batch.redact.corner.topRight",
  "middle-left": "batch.redact.corner.left",
  center: "batch.redact.corner.center",
  "middle-right": "batch.redact.corner.right",
  "bottom-left": "batch.redact.corner.bottomLeft",
  "bottom-center": "batch.redact.corner.bottom",
  "bottom-right": "batch.redact.corner.bottomRight",
} as const satisfies Record<PlacementCell, MessageKey>;

const PLACEMENT_OPTIONS = [
  { id: "relative", label: "batch.redact.where.relative", title: "batch.redact.where.relative.title" },
  { id: "anchored", label: "batch.redact.where.anchored", title: "batch.redact.where.anchored.title" },
] as const satisfies readonly { id: RedactPlacement; label: MessageKey; title: MessageKey }[];

/** The run's button: the whole gallery, or one group's part of it. */
const APPLY_ALL = {
  pixelate: "batch.redact.applyAll.pixelate",
  blur: "batch.redact.applyAll.blur",
  solid: "batch.redact.applyAll.solid",
} as const;
const APPLY_GROUP = {
  pixelate: "batch.redact.apply.pixelate",
  blur: "batch.redact.apply.blur",
  solid: "batch.redact.apply.solid",
} as const;

/** The summary over the rows, once a run has ended, in this order. */
const ROW_COUNT = {
  redacted: "batch.redact.count.redacted",
  skipped: "batch.redact.count.skipped",
  failed: "batch.redact.count.failed",
} as const;
const ROW_TEXT = {
  redacted: "batch.redact.row.redacted",
  skipped: "batch.redact.row.skipped",
  failed: "batch.redact.row.failed",
} as const;

interface Props {
  photos: PhotoEntry[];
  activePhotoId: string | null;
  setPhotos: React.Dispatch<React.SetStateAction<PhotoEntry[]>>;
  stampToolRef: React.MutableRefObject<ImageHorseTool | null>;
  flushToCanvas: () => void;
  syncState: () => void;
}

export function RedactBatchPanel({ photos, activePhotoId, stampToolRef, flushToCanvas, syncState }: Props) {
  const t = useT();
  const { exceptionIds, groups, hasExceptions, group: editing } = useBatchGroups(photos, activePhotoId);
  const looks = useBatchRedactStore((s) => s.looks);
  const setLook = useBatchRedactStore((s) => s.setLook);
  const clearBoxes = useBatchRedactStore((s) => s.clearBoxes);
  const look = looks[editing];

  const runningRef = useRef(false);
  const [running, setRunning] = useState(false);
  const [rows, setRows] = useState<RedactRow[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const run = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    setRunning(true);
    setErrorMsg(null);
    setRows([]);
    const all = useBatchRedactStore.getState().looks;
    const lookOf = (id: string) => all[groupOf(exceptionIds, id)];
    const out: RedactRow[] = [];
    const report = (row: RedactRow) => {
      out.push(row);
      setRows([...out]);
    };
    try {
      const mod = await import("stamp_tool");
      await mod.default();
      for (const photo of photos.filter((p) => p.id !== activePhotoId)) {
        try {
          report(await redactStored(mod, photo, lookOf(photo.id)));
        } catch (err) {
          console.error("Batch redact: failed on", photo.name, err);
          report({ id: photo.id, name: photo.name, status: "failed", note: err instanceof Error ? errorText(err) : t("batch.note.failed") });
        }
      }
      const open = photos.find((p) => p.id === activePhotoId);
      const tool = stampToolRef.current;
      if (open && tool) {
        try {
          report(await redactOpen(open, lookOf(open.id), { tool, flushToCanvas, syncState }));
        } catch (err) {
          console.error("Batch redact: failed on the open photo", err);
          report({ id: open.id, name: open.name, status: "failed", note: err instanceof Error ? errorText(err) : t("batch.note.failed") });
        }
      }
      const done = out.filter((r) => r.status === "redacted").length;
      const tried = out.filter((r) => r.status !== "skipped").length;
      const outcome = batchOutcome("redact", done, tried);
      (outcome.ok ? toast.success : toast.warning)(outcome.text);
    } catch (err) {
      console.error("Batch redact: fatal error", err);
      setErrorMsg(t("batch.error"));
      toast.error(batchFailed("redact"));
    } finally {
      runningRef.current = false;
      setRunning(false);
    }
  }, [photos, exceptionIds, activePhotoId, stampToolRef, flushToCanvas, syncState, t]);

  const withBoxes = (["main", "exceptions"] as const).filter((g) => groups[g].length > 0 && looks[g].boxes.length > 0);
  const notOpen = photos.filter((p) => p.id !== activePhotoId && looks[groupOf(exceptionIds, p.id)].boxes.length > 0).length;
  const buttonLabel = running
    ? t("batch.redact.running", { photo: Math.min(rows.length + 1, photos.length), total: photos.length })
    : withBoxes.length === 0
      ? t("batch.redact.drawFirst")
      : hasExceptions
        ? withBoxes
            .map((g) => t(APPLY_GROUP[looks[g].style], { count: looks[g].boxes.length, photos: groups[g].length }))
            .join(" · ")
        : t(APPLY_ALL[look.style], { count: look.boxes.length });

  // A group with photos but no boxes is part of the pass and skipped by its
  // own (empty) settings: said beside the action, never a surprise.
  const boxless = hasExceptions
    ? (["main", "exceptions"] as const).filter((g) => groups[g].length > 0 && looks[g].boxes.length === 0)
    : [];
  const detail =
    withBoxes.length > 0 && boxless.length > 0
      ? boxless[0] === "main"
        ? t("batch.redact.skipped.main")
        : t("batch.redact.skipped.exceptions")
      : null;

  // A fragment in ToolModeToggle's compact ToolPanel (12px between parts).
  return (
    <>
      <SectionHeader
        title={t("batch.redact.title")}
        info={t("batch.redact.info", { max: MAX_BOXES })}
      />

      <ControlRow label={t("batch.redact.style")}>
        {({ labelId }) => (
          <ToolButtonGroup
            aria-labelledby={labelId}
            options={STYLE_OPTIONS.map((o) => ({ ...o, label: t(o.label) }))}
            value={look.style}
            onChange={(style) => setLook(editing, { style })}
            columns={3}
          />
        )}
      </ControlRow>

      {look.style === "pixelate" && (
        <ControlCluster>
          <SizeSlider
            layout="inline"
            label={t("batch.redact.blockSize")}
            min={BLOCK_MIN}
            max={BLOCK_MAX}
            unit="px"
            value={look.block}
            onChange={(block) => setLook(editing, { block })}
          />
        </ControlCluster>
      )}
      {look.style === "blur" && (
        <ControlCluster>
          <SizeSlider
            layout="inline"
            label={t("batch.redact.blurStrength")}
            min={BLUR_MIN}
            max={BLUR_MAX}
            value={look.blur}
            onChange={(blur) => setLook(editing, { blur })}
          />
        </ControlCluster>
      )}
      {look.style === "solid" && (
        <ColorSwatchGrid colors={TEXT_COLORS} transparent={false} value={look.color} onChange={(color) => setLook(editing, { color })} />
      )}

      {/* Closed, the summary is where the boxes land on the other photos. */}
      <CollapsibleSection
        density="compact"
        label={t("batch.redact.position")}
        summary={
          look.placement === "anchored"
            ? t("batch.redact.position.pinned", { corner: t(ANCHOR_WORDS[look.anchor]) })
            : t("batch.redact.where.relative")
        }
      >
        <ControlRow label={t("batch.redact.where")}>
          {({ labelId }) => (
            <ToolButtonGroup
              aria-labelledby={labelId}
              options={PLACEMENT_OPTIONS.map((o) => ({ ...o, label: t(o.label), title: t(o.title) }))}
              value={look.placement}
              onChange={(placement) => setLook(editing, { placement })}
              columns={2}
            />
          )}
        </ControlRow>
        {look.placement === "anchored" && (
          <PlacementGrid
            layout="inline"
            label={t("batch.redact.corner")}
            value={look.anchor}
            onChange={(anchor) => setLook(editing, { anchor })}
            name="redact-anchor"
          />
        )}
      </CollapsibleSection>

      <div className="flex min-h-8 items-center justify-between gap-2 text-2xs text-theme-muted-foreground">
        <span data-testid="redact-box-count">
          {look.boxes.length === 0
            ? t("batch.redact.boxes.none")
            : t(look.boxes.length >= MAX_BOXES ? "batch.redact.boxes.full" : "batch.redact.boxes", {
                count: look.boxes.length,
                max: MAX_BOXES,
              })}
        </span>
        {look.boxes.length > 0 && (
          <Button size="default" onClick={() => clearBoxes(editing)}>
            {t("batch.redact.boxes.clear")}
          </Button>
        )}
      </div>

      {/* The warning sits right above the action, never folded away: these
          photos' stored files are replaced and there is no undo for them. */}
      {notOpen > 0 && (
        <BatchWarning testId="redact-no-undo">
          {t("batch.redact.warning", { photos: notOpen })}
        </BatchWarning>
      )}

      <BatchActionRow scope="both" detail={detail}>
        <PanelAction onClick={() => void run()} disabled={running || withBoxes.length === 0}>
          {buttonLabel}
        </PanelAction>
      </BatchActionRow>

      <BatchResultList
        label={t("batch.redact.results")}
        summary={running ? null : rowCounts(rows, ROW_COUNT)}
        rows={rows.map((r) => ({
          id: r.id,
          name: r.name,
          status: r.status,
          value: t(ROW_TEXT[r.status]),
          lines: r.note ? <span className="text-theme-muted-foreground">{r.note}</span> : undefined,
        }))}
      />

      {errorMsg && <ErrorNote>{errorMsg}</ErrorNote>}
    </>
  );
}
