// ===== FILE: app/src/components/StatusBar/StatusBar.tsx =====
// Item 8: Architecture link opens in new tab
// Item 2: Added spacebar hint
// Item 4: Added PgUp/PgDn hint
import { useLoadedDocument } from "@/hooks/useLoadedDocument";
import { Fragment, useEffect, useState } from "react";
import { ExternalLink, Hourglass } from "lucide-react";
import type { CloneStampState } from "@/hooks/useCloneStamp";
import { formatBytes } from "@/lib/format";
import { t, useT } from "@/lib/i18n";
import { shortcutLabel } from "@/lib/platform";
import { describeUndoDepth, type UndoDepth } from "@/lib/undoDepth";
import { useUploadDimensions } from "@/hooks/useUploadDimensions";
import { useBreakpoint } from "@/lib/useBreakpoint";
import type { UserMode } from "@/lib/tiers";
import { useToolStore } from "@/stores/useToolStore";
import { describeCoverage } from "@/lib/selectionCoverage";
import { useSaveStatus } from "@/lib/saveStatus";
import { usePreviewedWeight } from "@/lib/previewedWeight";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { retrySync, useSyncStatus } from "@/lib/sync/status";
import { usePageActivity } from "@/lib/activity";
import { useDelayedFlag } from "@/hooks/usePhotoSwitching";
import { PhotoSwitchAnnouncer } from "./PhotoSwitchAnnouncer";
import { StatusMark } from "@/components/ui/status-mark";
import { ProjectFileStatus } from "./ProjectFileStatus";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { PaneSwap } from "@/components/ui/dialog-pane";
import { redoFeature, undoFeature } from "@/features/history/undoRedo.feature";

export interface ShortcutHint {
  keys: string;
  label: string;
}

/** Pool of generic, tool-agnostic interface hints the status bar rotates
 *  through in the third slot (tool-specific shortcuts belong in
 *  `TOOL_SHORTCUT`/`TOOL_ACTION_SHORTCUT` in AppShell instead). */
const BASE_HINTS: ShortcutHint[] = [
  { keys: undoFeature.shortcut, get label() { return t("files.status.hint.undo"); } },
  { keys: redoFeature.shortcut, get label() { return t("files.status.hint.redo"); } },
  { get keys() { return t("files.status.hint.pan.keys"); }, get label() { return t("files.status.hint.pan"); } },
  { keys: "PgUp/Dn", get label() { return t("files.status.hint.photos"); } },
  { keys: "Alt+Scroll", get label() { return t("files.status.hint.zoom"); } },
  // Routing (v7.24) — the palette can copy a link straight to the view you're
  // in. Nothing else advertises that, and a URL you never see is a URL you
  // never use.
  { get keys() { return t("files.status.hint.share.keys"); }, get label() { return t("files.status.hint.share"); } },
];

/** The tail of the bar, pinned so the last slots are always in the same place.
 *  Neither cycles and neither is ever swapped out for a tool hint — the point
 *  is muscle memory: the two ways into everything else live at a fixed address.
 *
 *  ⚠️ Both are deliberately ABSENT from `BASE_HINTS`. A hint that is pinned and
 *  also in the rotation pool renders twice. */
const PINNED_SHORTCUTS: ShortcutHint = { keys: "Alt+/", get label() { return t("files.status.hint.shortcuts"); } };
const PINNED_COMMANDS: ShortcutHint = { keys: "Alt+,", get label() { return t("files.status.hint.commands"); } };

/** Loads shorter than this never show the indicator, so a quick request
 *  doesn't blink the bar. */
const LOADING_SHOW_DELAY_MS = 120;

const CYCLE_MS = 3 * 60 * 1000; // rotate the interface-hint slots every 3 minutes

/** The bar has a fixed shape at each size, and the shape is the point — a hint
 *  you reach for should be in the same place every time you look.
 *
 *      DESKTOP (≥ BP_COMPACT), six slots
 *        1–2  the active TOOL's own shortcuts
 *        3–4  the rotating pool (BASE_HINTS)
 *          5  Alt+/  locked
 *          6  Alt+,  locked
 *
 *      COMPACT / TABLET (< BP_COMPACT), two slots
 *          1  the rotating pool
 *          2  Alt+/  locked
 *
 *  On compact the tool hints are dropped rather than the locked ones: the tool
 *  you are holding is already visible in the sidebar, whereas the two ways into
 *  everything else are not advertised anywhere except here. */
const TOOL_SLOTS_DESKTOP = 2;
const BASE_SLOTS_DESKTOP = 2;
const BASE_SLOTS_COMPACT = 1;

/** The approach to compact. The bar doesn't jump from six slots to two at
 *  BP_COMPACT: the readouts on the right keep their width, so the hints give
 *  way first, FIRST slots first (the tool's own, then a pool hint), leaving
 *  the locked tail where it always is.
 *
 *      ≥ HINTS_FULL_MIN      tool ×2 + pool ×2 + locked ×2
 *      ≥ HINTS_TRIMMED_MIN   pool ×2 + locked ×2          (tool hints off)
 *      ≥ BP_COMPACT          pool ×1 + locked ×2          (one pool hint off)
 *      < BP_COMPACT          pool ×1 + locked ×1          (compact, as before) */
const HINTS_FULL_MIN = 1320;
const HINTS_TRIMMED_MIN = 1160;

const MARKETING_URL = "https://imagehorse.app";

/** After this long the brand's words slide away and only the horse stays —
 *  still the same link. Five minutes is long enough to have read it once and
 *  short enough that it stops taking room from the hints for the rest of the
 *  session. */
const BRAND_COLLAPSE_MS = 5 * 60 * 1000;

/** Tier of the current user. Lived here historically; now defined beside the
 *  tier table in `lib/tiers.ts` (which imported it from here — a component
 *  under a lib module) and re-exported so importers keep working. */
export type { UserMode };

interface Props {
  state: CloneStampState;
  /** Active photo's file size in bytes; shown as a human-readable size.
   *  `null`: the saved file is not this picture (`savedFileSize`). */
  fileSize?: number | null;
  /** The PHOTO's size (#81) — NOT the document's. Omitted falls back to the
   *  document, which is what this showed before, so nothing flickers on load. */
  photoWidth?: number;
  photoHeight?: number;
  /** Digit-key shortcut for the currently-active tool (1st dynamic slot). */
  activeToolHint?: ShortcutHint;
  /** The active tool's own distinctive action shortcut, when it has one (2nd
   *  dynamic slot). Falls through to the cycling interface-hint pool when
   *  absent, so that slot never sits empty. */
  activeToolHint2?: ShortcutHint;
  /** How deep undo can go right now (#37). `null` until the engine has a
   *  document and has told us its byte budget — see `useUndoDepth`. */
  undoDepth?: UndoDepth | null;
}

export function StatusBar({
  state,
  fileSize,
  photoWidth,
  photoHeight,
  activeToolHint,
  activeToolHint2,
  undoDepth,
}: Props) {
  const t = useT();
  // While Resize & Compress is open this is the panel's own Image weight, so
  // the two always agree; otherwise the stored file's size.
  const activePhotoId = useGalleryStore((s) => s.activePhotoId);
  const weight = usePreviewedWeight();
  const previewed = weight !== null && weight.photoId === activePhotoId ? weight : null;
  const sizeLabel = previewed
    ? (previewed.text ?? t("size.kb", { size: "…" }))
    : fileSize === null ? t("size.kb", { size: "—" }) : formatBytes(fileSize);
  // Read from the gallery store rather than two more props out of AppShell —
  // see the hook for why `entry.origWidth` is NOT the upload size.
  const uploadDims = useUploadDimensions();
  // Read from the tool store, like uploadDims above, so AppShell gains no prop.
  const coverage = useToolStore((s) => s.selectionCoverage);
  // The ONE publisher of "what will the next brush stroke change" — the same
  // value the canvas cursor reads. Neither computes its own answer; that drift
  // is what this pass exists to stop.
  const maskEditing = useToolStore((s) => s.maskEditing);
  // Night 5 feedback hierarchy: two errors that used to live ONLY in a toast.
  // Each reads its single publisher; neither computes its own answer.
  const { failed: saveFailed, backupFailed } = useSaveStatus();
  const sync = useSyncStatus();
  const syncFailed = sync.state === "error";
  // Anything on the page loading — fetches, engine loads, async tasks, the
  // gallery decoding (lib/activity is the one publisher).
  const loading = useDelayedFlag(usePageActivity(), LOADING_SHOW_DELAY_MS);
  // #81 — the PHOTO's size, passed in rather than asked for here: AppShell
  // already holds the engine and the same numbers feed the Resize panel, so
  // one hook answers both and they cannot disagree. `state.width/height` is
  // the DOCUMENT, which on a default artboard import is photo + 2 ×
  // canvasPadding — a number 20px bigger than the file that was opened.
  // Through the loaded-document accessor: mid-switch the engine still holds
  // the OUTGOING photo, so its size reads "—" rather than the wrong numbers.
  const doc = useLoadedDocument(state);
  const photoW = doc ? (photoWidth ?? doc.width) : 0;
  const photoH = doc ? (photoHeight ?? doc.height) : 0;

  // TWO things vary here, and they are independent:
  //   • the TOOL — `activeToolHint` / `activeToolHint2` change the moment the
  //     active tool does, so the first slots follow what you are holding.
  //   • TIME — the remaining slots rotate through BASE_HINTS every 3 minutes,
  //     so the bar eventually shows you everything rather than the same two
  //     shortcuts forever.
  // The LOCKED TAIL participates in neither. `Alt+/` is last at every size;
  // `Alt+,` follows it on desktop only.
  const { compact, width } = useBreakpoint();
  const showToolHints = !compact && width >= HINTS_FULL_MIN;
  const poolSlots = compact
    ? BASE_SLOTS_COMPACT
    : width >= HINTS_TRIMMED_MIN
      ? BASE_SLOTS_DESKTOP
      : BASE_SLOTS_COMPACT;
  const locked: ShortcutHint[] = compact
    ? [PINNED_SHORTCUTS]
    : [PINNED_SHORTCUTS, PINNED_COMMANDS];
  const [cycle, setCycle] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setCycle((c) => c + 1), CYCLE_MS);
    return () => window.clearInterval(id);
  }, []);

  // One-way: once the words have gone they stay gone for the session.
  const [brandCollapsed, setBrandCollapsed] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setBrandCollapsed(true), BRAND_COLLAPSE_MS);
    return () => window.clearTimeout(id);
  }, []);

  // Tool slots first — desktop only. Compact drops them (see the slot map).
  const dynamic: ShortcutHint[] = [];
  if (showToolHints) {
    if (activeToolHint) dynamic.push(activeToolHint);
    if (activeToolHint2 && !dynamic.some((d) => d.label === activeToolHint2.label)) {
      dynamic.push(activeToolHint2);
    }
    dynamic.splice(TOOL_SLOTS_DESKTOP);
  }

  // Then the rotating pool. A tool with fewer than two shortcuts leaves its
  // slot free and the pool takes it, so the row is never short — the same
  // fall-through the second tool slot has always had.
  const fillTo = showToolHints ? TOOL_SLOTS_DESKTOP + poolSlots : poolSlots;
  for (let i = 0; dynamic.length < fillTo && i < BASE_HINTS.length; i++) {
    const h = BASE_HINTS[(cycle + i) % BASE_HINTS.length];
    if (!dynamic.some((d) => d.label === h.label)) dynamic.push(h);
  }
  const hints: ShortcutHint[] = [...dynamic.slice(0, fillTo), ...locked];
  return (
    <footer className="status-bar">
      <PhotoSwitchAnnouncer />
      <div className="status-section">
        {/* The name is spelled out in aria-label because after five minutes
            the visible words are gone and a bare 🐴 would be announced as
            "horse face". It starts with the visible words, so speech input
            ("click Image Horse") still matches while they are showing. */}
        <a
          href={MARKETING_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="status-brand-link whitespace-nowrap"
          data-collapsed={brandCollapsed || undefined}
          title={t("files.status.site")}
          aria-label={t("files.status.site.aria")}
        >
          <span aria-hidden="true">🐴</span>
          <span className="status-brand-name" aria-hidden="true">
            <span>Image Horse</span>
            <ExternalLink size={12} />
          </span>
        </a>
      </div>

      <div className="status-section status-center">
        {/* Keyed by SLOT, so a slot whose hint changes (the tool you hold,
            or the 3-minute rotation) plays the swap instead of remounting.
            The swap is `PaneSwap` — the Export dialog's own blur-and-slide
            (lib/animations `panelSwap`), not a second effect for the same
            job. A pinned slot never changes key, so it never animates. */}
        {hints.map((h, i) => (
          <Fragment key={i}>
            {i > 0 && <span className="status-divider" />}
            <PaneSwap
              paneKey={`${h.keys}-${h.label}`}
              direction={1}
              className="status-shortcut-hint"
            >
              <Kbd>{shortcutLabel(h.keys)}</Kbd> {h.label}
            </PaneSwap>
          </Fragment>
        ))}
      </div>

      <div className="status-section status-right">
        {/* Left of every size readout, so the two dimension readouts stay
            side by side. Neutral on purpose at every value: this replaced a
            toast that read as a warning, and a readout that turns red at 4%
            would just be the toast again. */}
        {/* Same slot rules as Undo NN% beside it: here while something is
            selected, gone when nothing is, and neutral at every value — a
            0.02% selection is information, not an error. */}
        {/* Same slot rules as Undo NN% and the selection readout: present
            while true, absent when not, never alarming. Before this, the tile
            label in Layer Settings ("Paint mask" / "Painting mask") was the
            ONLY place in the app that said a stroke would change the mask
            instead of the pixels, and you had to go looking at it. */}
        {/* Errors that need action, held here until they clear. A toast is
            gone before you look; these are what is still TRUE after it has
            gone. Leftmost, because a failure outranks a readout. */}
        {saveFailed && (
          <>
            <span className="status-zoom inline-flex items-center gap-1" data-testid="status-save-failed" role="status">
              <StatusMark kind="failed" />
              {t("files.status.saveFailed")}
            </span>
            <span className="status-divider" />
          </>
        )}
        {backupFailed && !saveFailed && (
          <>
            {/* Signed in only. The edit IS saved on this device; the cloud
                copy is what failed, and the next save retries it. */}
            <span
              className="status-zoom inline-flex items-center gap-1"
              data-testid="status-backup-failed"
              role="status"
              title={t("files.status.backupFailed.title")}
            >
              <StatusMark kind="attention" />
              {t("files.status.backupFailed")}
            </span>
            <span className="status-divider" />
          </>
        )}
        {syncFailed && (
          <>
            {/* The ONE place a sync failure is reported (UI Night 6 §4): it
                sits here until it clears. It used to be a toast as well, and
                a toast is gone in five seconds while the failure is not. */}
            <span className="status-zoom inline-flex items-center gap-1" data-testid="status-sync-failed" role="status">
              <StatusMark kind="attention" />
              {t("files.status.syncFailed")}
              {/* Only when a retry can succeed. A change the server REFUSED is
                  not retried on a timer and would be refused again, so a
                  Retry there would be a button that does nothing. */}
              {sync.willRetry && (
                <Button
                  variant="link"
                  data-testid="status-sync-retry"
                  onClick={() => retrySync()}
                  className="ml-1 rounded-sm px-1 text-2xs font-semibold hover:text-theme-foreground"
                >
                  {t("files.status.syncRetry")}
                </Button>
              )}
            </span>
            <span className="status-divider" />
          </>
        )}
        {/* The project file this photo is saved in: a readout, so after the
            errors and with the other readouts. */}
        {doc && <ProjectFileStatus />}
        {doc && maskEditing && (
          <>
            <span className="status-zoom" data-testid="status-mask-editing">
              {t("files.status.maskEditing")}
            </span>
            <span className="status-divider" />
          </>
        )}
        {doc && coverage && (
          <>
            <span className="status-zoom" data-testid="status-selection">
              {describeCoverage(coverage)}
            </span>
            <span className="status-divider" />
          </>
        )}
        {/* Left of Undo NN%: an hourglass that flips and an 18px bar,
            present only while something on the page is loading. */}
        {loading && (
          <>
            <span
              className="status-loading"
              data-testid="status-loading"
              role="status"
              aria-label={t("files.status.loading")}
              title={t("files.status.loading.title")}
            >
              <Hourglass size={12} className="status-loading-hourglass" aria-hidden="true" />
              <span className="status-loading-bar" aria-hidden="true" />
            </span>
            <span className="status-divider" />
          </>
        )}
        {doc && undoDepth && (
          <>
            <span className="status-zoom" title={describeUndoDepth(undoDepth)}>
              {t("files.status.undo", { percent: undoDepth.percent })}
            </span>
            <span className="status-divider" />
          </>
        )}
        {doc && sizeLabel && (
          <>
            <span
              className="status-zoom"
              data-testid="status-file-size"
              title={
                previewed
                  ? t("files.status.size.previewed")
                  : fileSize === null
                    ? t("files.status.size.stale")
                    : t("files.status.size")
              }
            >
              {sizeLabel}
            </span>
            <span className="status-divider" />
          </>
        )}
        {doc && uploadDims && (
          <>
            <span className="status-zoom" title={t("files.status.original.title")}>
              {t("files.status.original", { width: uploadDims.width, height: uploadDims.height })}
            </span>
            <span className="status-divider" />
          </>
        )}
        {/* The zoom percentage used to end this row. Removed 2026-09-10 at
            Chris's request — the canvas size beside it is the number that
            matters, and Alt+Scroll's hint on the left already says zoom. */}
        {/* "Photo:", not "Current:" (#81). The label was honest only while the
            number was the document AND the document was photo + padding. It now
            reports the PHOTO's own bounds, so it says which thing it measured —
            which is the question that started this: a freshly imported 800×600
            file read 820×620 and nothing said why.

            Falls back to the document until the engine has answered, which is
            what this showed before #81, so nothing flickers on load. */}
        <span className="status-zoom" title={t("files.status.photo.title")}>
          {t("files.status.photo", { size: photoW && photoH ? `${photoW}×${photoH}` : "—" })}
        </span>
      </div>
    </footer>
  );
}
