// Image-session domain hook, extracted verbatim from AppShell (stage 2). Owns
// the per-photo lifecycle callbacks: pixel loads, AI-result apply, gallery
// add/select/cycle/remove, and the Resume / Start-fresh actions — plus the two
// selection refs (selectSeqRef/activeIdRef) they share. Everything routes
// through the WASM `stamp` handle; gallery/UI state is read straight from the
// stores. The lifecycle EFFECTS (boot sequence, manifest persist, auto-select,
// finish-image-load) and the gallery multi-select cluster (handleDeleteSelected/
// handleDuplicateSelected + selectedIds/clearSelection) intentionally stay in
// AppShell — see PARKING_LOT.md. `loadPhotoFromEntry` + `activeIdRef` are
// returned because the AppShell-resident handleDeleteSelected still uses them.
import { useUndoHistoryStore } from "@/stores/useUndoHistoryStore";
import { beginPendingImports, reportSwitchFailure, PhotoSaveError } from "./sessionFeedback";
import { isBlankCanvas } from "@/lib/blankCanvas";
import { FRAME_FILE, FRAME_PAGE, wholeFrame } from "@/lib/docFrame";
import { dropSuperseded, isSuperseded } from "@/lib/engine/superseded";
import { useCallback, useEffect, useRef } from "react";
import type { useCloneStamp } from "@/hooks/useCloneStamp";
import { usePreferences, canvasBgToRgba } from "@/lib/preferences";
import { useEditPersistence } from "@/hooks/useEditPersistence";
import type { UserMode } from "@/components/StatusBar";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { collectDeletedPhotoOriginals } from "@/lib/originalRefs";
import { collectExtraRoots } from "@/lib/extraRoots";
import { useUIStore } from "@/stores/useUIStore";
import { toast } from "@/components/ui/sonner";
import { t } from "@/lib/i18n";
import { capMessage, decideGalleryCap, type TierRef } from "./tierPending";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import { putOriginal, getOriginal } from "@/lib/dexie/originalsAdapter";
import { makeWorkingCopy, makeThumbnailFromPixels, ImageTooLargeError } from "@/lib/workingCopy";
import { getWorkingCopy, putWorkingCopy } from "@/lib/workingCopyCache";
import { logDiagnostic } from "@/lib/diagnosticsLog";
import { saveLiveEdit } from "@/lib/editPersistence";
import { clearGalleryManifest, withSavedPhotos } from "@/lib/galleryManifest";
import type { AddPhotoOutcome, AddPhotosResult } from "@/lib/addPhotosResult";
import { isSvgFile } from "@/lib/rasterizeSvg";
import { HeicDecodeError, toDecodableFile } from "@/lib/importBoundary";
import { prepareSvgSource } from "@/lib/svgPassthrough";
import { useSvgSourceStore } from "@/stores/useSvgSourceStore";
import { flushPendingOplogSave, logCarriesEdits, retireOplog, saveOplogOnLeave, setActiveOplogPhoto, setOplogSaveQueue } from "@/lib/oplogPersistence";
import { commitPendingEdits } from "@/lib/pendingEdits";
import { commitAnnotationEdits } from "@/lib/annotationEdits";
import { useAnnotationStore } from "@/stores/useAnnotationStore";
import { getEngineDocument, setEngineDocument } from "@/lib/engineDocument";
import type { LoadOpts } from "@/hooks/useEngineCore";
import { draftState, onDraftClosed, whenDraftDecided, whenStrokeQuiet } from "@/lib/strokeGate";
import type { OplogStats } from "@/lib/oplogStats";
import { engineWanted, loadEngineIfWanted } from "@/lib/engineGate";
import { useEngineWanted } from "./useEngineGate";
import { writeEditArchive } from "./archiveSave";
import { isUnsaved, movedSince, type DocMark } from "./autosaveMark";
import { openedBackup } from "./openedBackup";
import { rememberFileDate } from "@/lib/photoNameFacts";
import { fingerprintAtImport } from "@/features/gallery/photoFingerprints";
import { addFilesWithProjects, pickProjectFile } from "@/lib/ihorse/addFiles";
import { saveIhorseWithToast } from "@/lib/ihorse/save";
import { listenForLaunchedFiles } from "@/lib/ihorse/launch";
import { keepProjectFiles } from "@/lib/ihorse/keepProjectFiles";
import {
  observeLeavingProjectDocument,
  observeProjectDocument,
  projectFileChanged,
  projectMarkOf,
} from "@/lib/ihorse/projectFile";
import { downloadPsdWithToast } from "@/lib/psd/download";
import { setLayeredCaptureQueue } from "@/lib/layered/bridge";
import { setLayeredOpenSave } from "@/lib/layered/importAsNewPhoto";
import { PSD_ACCEPT } from "@/lib/psd/format";
import { setProjectActions } from "@/features/commandPalette/paletteActions";
import { isProjectFile } from "@/lib/projectFiles";
import { errorText } from "@/lib/fileText";

/**
 * How long the idle debounce waits before archiving — v8.35, and the number is
 * chosen by WHAT ELSE could save this document.
 *
 * Op-RECORDED edits (paint, eraser, pens, transforms) survive any refresh via
 * log replay; for them the archive is belt-and-braces and 2.5 s of idle is
 * fine. UNRECORDED edits — clone stamp, emoji, Magic Eraser, every edit on a
 * document whose log is inactive or broken — have NO other savior: the
 * unload-time flush cannot help behind the worker, because its
 * `capture_state()` is an await across the port during page teardown and the
 * continuation never runs. Measured on production: stamp → refresh within the
 * debounce window → undo 4 → 3, the stroke gone, logged in or out (Chris's
 * report, reproduced).
 *
 * So when the log is not recording, the archive IS the persistence and it gets
 * written almost immediately after the stroke. `null` stats (no flush yet) and
 * unsupported builds take the fast path too — the failure cost is one extra
 * IDB write, against silent data loss.
 *
 * Exported for the unit test; the real fix — recording these edits in the op
 * log — is filed as ADR-024-F4.
 */
/** The count rule, kept for the unit test and as the fallback across a load
 *  (see autosaveMark.ts, which decides by the edit revision where it can). */
export { isDirty } from "./autosaveMark";

/** The engine's edit revision, or undefined from an older wasm without it. */
async function readEditRevision(tool: { edit_revision?: () => number | Promise<number> }): Promise<number | undefined> {
  return typeof tool.edit_revision === "function" ? await tool.edit_revision() : undefined;
}

/**
 * How long the pen must have been still before the capture may start. The
 * fast lane above fires 300 ms after a stroke — which, on a default import
 * (the artboard border is an unrecorded edit, so the log never covers the
 * document), is EVERY stroke: pen up, 300 ms, then 1–2 s of the worker
 * PNG-encoding every snapshot while the next stroke's ink waits. The timer
 * keeps its lane; the quiet window is the same for both, long enough that
 * a save lands between bursts, not between strokes.
 */
const AUTOSAVE_QUIET_MS = 2500;
/** The quick save's pause after a stroke, and how long a run of strokes can put
 *  it off (ADR-129). It holds the engine too, so it stays out of a quick run. */
const LIVE_QUIET_MS = 300;
const LIVE_MAX_WAIT_MS = 5000;

/** How long an import waits for an undecided canvas (Escape's restore still
 *  in flight) before it stops rather than lose the outgoing photo's edits. */
const DRAFT_DECIDE_WAIT_MS = 3000;

export function autosaveDelayMs(stats: OplogStats | null, undoCount: number): number {
  // ⚠️ "The log is ACTIVE" is NOT the safety condition, and the first cut of
  // this function keyed on it and still lost the stroke. A fresh document's
  // log stays active — recording paint happily — while a clone stroke passes
  // it by entirely: measured undo 1, ops 0, `oplog_active: true`, stroke gone
  // on refresh. The condition that matters is COVERAGE: does the log hold at
  // least as many ops as the engine holds undo entries? `ops < undoCount`
  // means an unrecorded edit exists somewhere in this document's history, and
  // from that moment the archive is the only thing that can restore it.
  //
  // A stale-low `ops`, or no stats at all (today's only caller passes null),
  // fails toward the fast lane, which costs one extra IDB write. The slow lane
  // requires proof.
  const logCoversDocument =
    !!stats && stats.supported && stats.active && !stats.broken && stats.ops >= undoCount;
  return logCoversDocument ? 2500 : 300;
}

type Preferences = ReturnType<typeof usePreferences>[0];
type EditPersistence = ReturnType<typeof useEditPersistence>;

export function useImageSession({
  stamp,
  prefs,
  effectiveUserMode,
  tierRef,
  savePhotoEdit,
  loadPhotoEdit,
  deletePhotoEdit,
}: {
  stamp: ReturnType<typeof useCloneStamp>;
  prefs: Preferences;
  effectiveUserMode: UserMode;
  tierRef: TierRef;
  savePhotoEdit: EditPersistence["savePhotoEdit"];
  loadPhotoEdit: EditPersistence["loadPhotoEdit"];
  deletePhotoEdit: EditPersistence["deletePhotoEdit"];
}) {
  const photos = useGalleryStore((s) => s.photos);
  const setPhotos = useGalleryStore((s) => s.setPhotos);
  const activePhotoId = useGalleryStore((s) => s.activePhotoId);
  const documentPhotoId = useGalleryStore((s) => s.documentPhotoId);
  const setActivePhotoId = useGalleryStore((s) => s.setActivePhotoId);
  const resumeManifest = useGalleryStore((s) => s.resumeManifest);
  const setResumeManifest = useGalleryStore((s) => s.setResumeManifest);
  const setImageSavings = useGalleryStore((s) => s.setImageSavings);
  const setModifiedPhotos = useGalleryStore((s) => s.setModifiedPhotos);
  const hasBeenModified = useGalleryStore((s) => s.hasBeenModified);
  // #53. Layer visibility / opacity / rename / active-selection change the
  // document without recording an undo entry, so neither `undoCount` nor the
  // `hasBeenModified` boolean moves when they happen. See the store for why
  // this has to be a counter.
  const layerRevision = useGalleryStore((s) => s.layerRevision);
  const setHasBeenModified = useGalleryStore((s) => s.setHasBeenModified);
  const maxPhotos = useGalleryStore((s) => s.maxPhotos);
  const setCompareActive = useUIStore((s) => s.setCompareActive);
  const setIsImageLoading = useUIStore((s) => s.setIsImageLoading);
  const setShowUpload = useUIStore((s) => s.setShowUpload);

  // Set when a phone selected/added a photo without loading it into the engine;
  // the widening effect below loads the active photo then.
  const engineDeferredRef = useRef(false);

  // ── Pixel-based loading (downscaled working copy) ──────────────────────────
  const loadImageFromPixels = useCallback(
    (
      pixels: Uint8ClampedArray,
      width: number,
      height: number,
      artboard?: { pad: number; r: number; g: number; b: number; a: number },
      opts?: LoadOpts,
    ): Promise<boolean> => {
      // Phone: the photo is in the gallery, not in an engine. Widening loads it.
      if (!engineWanted()) {
        engineDeferredRef.current = true;
        return Promise.resolve(false);
      }
      setIsImageLoading(true);
      return stamp.loadImageFromPixels(pixels, width, height, artboard, opts).finally(() => {
        const gallery = useGalleryStore.getState();
        if ((!opts?.isCurrent || opts.isCurrent()) && gallery.activePhotoId === gallery.documentPhotoId) {
          setIsImageLoading(false);
        }
      });
    },
    [stamp, setIsImageLoading],
  );

  /** Apply a finished AI image result (decoded RGBA) back to the canvas as the
   *  new working image, and mark the photo modified so it persists. */
  const handleAIResult = useCallback(
    (r: { pixels: Uint8ClampedArray; width: number; height: number; photoKey?: string }) => {
      // A job runs for seconds to minutes and the panel stays mounted across
      // switches. Its result belongs to the photo it was started on; applied
      // to whatever is open now, it replaced that photo and marked it
      // modified, so the next autosave wrote it into the wrong archive.
      if (r.photoKey && r.photoKey !== activeIdRef.current) {
        toast.info(t("toast.ai.otherPhoto"));
        return;
      }
      // AI result replaces the doc — re-normalize to the artboard (border +
      // backing) when "Canvas on import" is on, exactly like every other load.
      const replaced = activeIdRef.current;
      void loadImageFromPixels(
        r.pixels,
        r.width,
        r.height,
        prefs.canvasArtboard
          ? { pad: prefs.canvasPadding, ...canvasBgToRgba(prefs.canvasBgColor) }
          : undefined,
        { frame: "keep" },
      ).then((landed) => {
        // Schedule the save here: the autosave's effect may not. A fresh
        // document reads the same undo count and revision as the last one, and
        // the flag below is already up for a second result in a row, or went
        // up (and was saved) before a slow one landed.
        if (landed) armDebounceRef.current();
        // Its project file no longer holds it. A new load otherwise reads as
        // the same document coming back (projectFile.ts).
        if (landed && replaced) projectFileChanged(replaced);
      }).catch(dropSuperseded);
      setHasBeenModified(true);
    },
    [loadImageFromPixels, prefs.canvasArtboard, prefs.canvasPadding, prefs.canvasBgColor],
  );

  /** Load a photo entry from IndexedDB → downscale → hand to the tool. */
  // Monotonic token for photo selection. Each handleSelectPhoto call claims the
  // next value; any async load whose token is no longer current aborts before
  // blitting, so rapid gallery clicks / PgUp-PgDn can't leave the canvas showing
  // one photo while the gallery highlights another (latest selection wins).
  const selectSeqRef = useRef(0);
  // The current photo id tracked synchronously — React state `activePhotoId`
  // lags behind the async image load, so gallery cycling reads this instead and
  // repeated PgUp/PgDn advance correctly rather than recomputing "next" from a
  // stale id. Kept in sync at every place activePhotoId is set.
  const activeIdRef = useRef<string | null>(null);

  // ── Autosave ───────────────────────────────────────────────────────────────
  // The edit archive used to be written in exactly two places: on a photo SWITCH
  // and on a new IMPORT. There was no beforeunload, no visibilitychange, no
  // timer. So "edit a photo, reload the tab" silently restored the ORIGINAL —
  // strokes, layers, everything. Verified logged-out with every flag off: the
  // canvas came back byte-identical to the untouched original. That is live
  // data loss in the shipped app, and it is what a dogfooder hit first.
  //
  // (The op log fixes this for single-content-layer documents, but it correctly
  // retires itself the moment a second content layer appears and hands off to
  // "the working copy" — a fallback nobody was saving.)
  //
  // Two triggers, and both are needed:
  //   • IDLE DEBOUNCE — save 2.5s after the last edit. Not per stroke-move: the
  //     archive re-encodes the whole working copy as PNG, so writing it on every
  //     mutation would thrash a big image. Idle is when it's free.
  //   • visibilitychange → hidden (+ pagehide) — fires on tab close, reload and
  //     navigation. Unlike `beforeunload` this still runs when the page is
  //     bfcached, and it doesn't cost a "leave site?" prompt. Best-effort: an
  //     async IDB write can be cut short on unload, which is exactly why the
  //     debounce above exists as well. Belt and braces, on purpose — this is
  //     user data with no backup.
  const dirtyRef = useRef(false);
  // The two non-count inputs of isDirty, readable from inside the stable
  // flushEditArchive when a caller hands it a live undo count.
  const hasBeenModifiedRef = useRef(hasBeenModified);
  hasBeenModifiedRef.current = hasBeenModified;
  const layerRevisionRef = useRef(layerRevision);
  layerRevisionRef.current = layerRevision;
  const savingRef = useRef<Promise<boolean> | null>(null);
  /** photoId → the document as its last landed write captured it (undo
   *  count, edit revision, and which load of which engine). Absent ≡ never
   *  written this session. Keyed per photo because gallery cycling switches
   *  documents under one hook instance. */
  const savedUndoRef = useRef(new Map<string, DocMark>());
  /** Arms the idle debounce (defined with its timer, below the flush). */
  const armDebounceRef = useRef<() => void>(() => {});
  /** The newest engine mirror, for the callbacks below that outlive a render. */
  const engineStateRef = useRef(stamp.state);
  engineStateRef.current = stamp.state;
  /** The document as it is now, for `id`: the mirror's count and revision, or
   *  the engine's own (`live`) when a caller just read them. The revision is
   *  tied to the load it came from, and dropped while the engine holds another
   *  photo's document. */
  const markNow = useCallback(
    (id: string, live?: { undoCount: number; editRevision?: number | null }): DocMark => {
      const gallery = useGalleryStore.getState();
      const tool = stamp.toolRef.current;
      const state = engineStateRef.current;
      return {
        undoCount: live ? live.undoCount : state.undoCount,
        editRevision: (live ? live.editRevision : state.editRevision) ?? null,
        load: tool && gallery.documentPhotoId === id ? { tool, documentRevision: gallery.documentRevision } : null,
      };
    },
    [stamp.toolRef],
  );
  /** The photo whose autosave is waiting on a typed number draft: deferred
   *  while the draft was open, or written while one began, so not marked
   *  saved. Saved once the draft is decided. See `draftState` in lib/strokeGate. */
  const resaveAfterDraftRef = useRef<string | null>(null);
  dirtyRef.current = activePhotoId
    ? isUnsaved(markNow(activePhotoId), savedUndoRef.current.get(activePhotoId), hasBeenModified, layerRevision)
    : false;

  const flushEditArchive = useCallback(
    async (
      photoId?: string,
      opts?: {
        detachCloudUpload?: boolean;
        /** The engine's own undo count, read by the caller just now. The
         *  `stamp.state.undoCount` mirror lags it by one async sync, and a
         *  photo saved once reads CLEAN on that stale value (it equals the
         *  saved point), so the switch lost an edit released an instant
         *  before it. Passed only by the switch; the debounce and unload
         *  paths fire long after the mirror has caught up. */
        liveUndoCount?: number;
        /** The engine's own edit revision, read with `liveUndoCount`. Absent
         *  from an older wasm; the undo count then decides, as before. */
        liveEditRevision?: number;
        /** An autosave (the debounce, the history build, the re-save): while
         *  a typed number draft is open, write nothing and save once it is
         *  decided. The switch and page teardown commit pending edits first
         *  and always write. */
        deferForDraft?: boolean;
      },
    ) => {
      // A caller with a specific photo in mind MUST pass it. `activeIdRef` has
      // already been advanced to the INCOMING photo by the time a switch reaches
      // its saveOutgoing block — it is set synchronously so gallery cycling
      // reads the right thing — so defaulting to it there would ask for the
      // outgoing photo's document to be written under the incoming photo's id.
      // The ownership guard refuses exactly that, which would turn a routing
      // change into a silently dropped save.
      const id = photoId ?? activeIdRef.current;
      const live = opts?.liveUndoCount;
      if (!id || !stamp.toolRef.current) return false;
      // Wait for any write already in flight, but don't inherit its verdict.
      // This used to `return false` when the earlier write failed, so one
      // refused autosave (say, the debounce firing mid-switch) made the photo
      // switch give up without trying, and the user got "The outgoing edits
      // couldn't be saved" for edits nothing had attempted to save (10-14-2026).
      // The dirty check below decides afresh: a failed write leaves it dirty.
      while (savingRef.current) {
        await savingRef.current;
      }
      // Decided NOW, not from the last render's `dirtyRef`: a write that
      // landed since moved the saved mark, and nothing re-rendered after it.
      // That stale read is how the teardown save found "nothing to write"
      // with the last edit unsaved (PARKING_LOT 12-18-2026).
      const before = markNow(id, live === undefined ? undefined : { undoCount: live, editRevision: opts?.liveEditRevision });
      const dirty = isUnsaved(before, savedUndoRef.current.get(id), hasBeenModifiedRef.current, layerRevisionRef.current);
      if (!dirty) return true;
      // A typed number draft is on the canvas (previewed, not yet decided by
      // Enter, blur or Escape). Capturing now would put pixels the user may
      // still Escape into the archive, and Escape records no step, so nothing
      // would replace them (CodeRabbit on #594). The gate's 15s failsafe and
      // the 20s save bound both let an autosave this far, so it stops here.
      if (opts?.deferForDraft && draftState().open) {
        resaveAfterDraftRef.current = id;
        return true;
      }
      // Read BEFORE the await: `savePhotoEdit` captures the engine's state at
      // its own moment, and an edit landing mid-write must leave the document
      // dirty rather than be marked saved by a write that predates it.
      const written = before;
      const flagsAtWrite = { layerRevision: layerRevisionRef.current, hasBeenModified: hasBeenModifiedRef.current };
      const openedAt = useGalleryStore.getState().openedAtLayerRevision;
      const edited =
        before.undoCount > 0 ||
        flagsAtWrite.layerRevision > (openedAt ?? 0) ||
        (flagsAtWrite.hasBeenModified && openedAt === null);
      // A draft that began while this write was in flight. The local capture
      // refuses an open draft (lib/editPersistence, checked at the capture
      // call), and the cloud leg skips its second capture while one is open,
      // so a refused or partial save may have happened. Either way the photo
      // is not marked saved, and it is saved again once that draft is
      // decided (12-09-2026).
      const draftBefore = draftState();
      /** Did a draft overlap this write? Then schedule the save after it:
       *  on its close if it is still open, now if it already closed (its
       *  close event has passed). */
      const resaveIfDraftOverlapped = () => {
        const after = draftState();
        if (!draftBefore.open && !after.open && after.epoch === draftBefore.epoch) return false;
        if (after.open) resaveAfterDraftRef.current = id;
        else void whenStrokeQuiet(AUTOSAVE_QUIET_MS).then(() => flushRef.current(id, { deferForDraft: true }));
        return true;
      };
      const write = writeEditArchive(id,
        () => stamp.serialize(() => savePhotoEdit(id, stamp.toolRef, opts)),
        () => {
          if (resaveIfDraftOverlapped()) return;
          savedUndoRef.current.set(id, written);
          // THE MISSING RE-RUN. An edit that landed while this write was out
          // had its render, and its debounce, while the photo still read as
          // the previous save; nothing re-ran the debounce after this landed.
          // Arm it again if the document moved since the capture.
          if (id !== activeIdRef.current) return;
          const now = { ...markNow(id), layerRevision: layerRevisionRef.current, hasBeenModified: hasBeenModifiedRef.current };
          if (movedSince(now, { ...written, ...flagsAtWrite })) armDebounceRef.current();
        },
        edited,
      );
      savingRef.current = write;
      try {
        const ok = await write;
        if (!ok) resaveIfDraftOverlapped(); // refused at the capture, or failed
        return ok;
      }
      finally { if (savingRef.current === write) savingRef.current = null; }
    },
    [stamp, savePhotoEdit, markNow],
  );

  // Always the newest flushEditArchive, without being a dependency of anything.
  //
  // THE BUG THIS FIXES. `flushEditArchive` is a useCallback over [stamp,
  // savePhotoEdit], and `stamp` is a fresh object on every engine state sync —
  // which is most renders. So its identity churned constantly, and the two
  // effects below listed it as a dependency. The debounce effect therefore tore
  // down and re-armed its 2.5s timer on render churn rather than on edits:
  // photo jzfnrd saved at 0s, 7s, 15.4s and 25s at an IDENTICAL undo count,
  // because each burst of churn restarted the clock and each lull let it fire.
  // Not an idle loop — 15s of sitting still produced no saves at all — but
  // nothing about that timing had anything to do with the user editing.
  //
  // A ref instead of a dependency. The effects read the current function
  // through it and depend only on signals that actually mean "the document
  // changed", so the debounce measures idleness rather than render quiet.
  const flushRef = useRef(flushEditArchive);
  flushRef.current = flushEditArchive;

  // The idle debounce's one timer. Armed by the effect below on an edit, and
  // by a write that lands after the document moved under it.
  const debounceTimerRef = useRef<number | null>(null);
  const clearDebounce = useCallback(() => {
    if (debounceTimerRef.current !== null) window.clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = null;
  }, []);
  armDebounceRef.current = () => {
    clearDebounce();
    // No coverage reading exists at runtime (only the removed Diagnostics sampler
    // ever produced one), so this is the fast lane: what every session got.
    const delay = autosaveDelayMs(null, engineStateRef.current.undoCount);
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      void whenStrokeQuiet(AUTOSAVE_QUIET_MS).then(() => flushRef.current(undefined, { deferForDraft: true }));
    }, delay);
  };
  useEffect(() => clearDebounce, [clearDebounce]);

  // The quick save (ADR-129), for a document the edit log can't carry: without
  // it a stroke was on disk only after the 2.5 s pause above, and a reload
  // before that lost it. One waits at a time; it captures when it runs, so it
  // carries every edit made while it waited. It marks nothing saved: the full
  // save still follows, with the undo steps, and replaces it.
  const liveSaveQueuedRef = useRef<string | null>(null); // the photo one waits for
  const queueLiveSave = (id: string) => {
    if (liveSaveQueuedRef.current === id) return;
    liveSaveQueuedRef.current = id;
    const started = () => {
      if (liveSaveQueuedRef.current === id) liveSaveQueuedRef.current = null;
    };
    void whenStrokeQuiet(LIVE_QUIET_MS, LIVE_MAX_WAIT_MS)
      .then(() => stamp.serialize(async () => {
        started();
        const tool = stamp.toolRef.current;
        // `dirtyRef`: a full save that landed while this waited has the edit.
        if (!tool || activeIdRef.current !== id || !dirtyRef.current) return;
        const log = await logCarriesEdits(tool);
        if (log === "yes") return;
        // A reload prefers the log, so one that lacks an edit goes once this is written.
        if ((await saveLiveEdit(id, stamp.toolRef)) && log === "missing") await retireOplog(id);
      }))
      .catch((err) => {
        started();
        logDiagnostic("CONSOLE", `Quick save failed for ${id}; the full save follows: ${err instanceof Error ? err.message : String(err)}`);
      });
  };

  // Idle debounce. Keyed on the engine's undo count + the modified flag, so it
  // re-arms on every recordable edit and fires once the user pauses.
  //
  // ⚠️ `whenStrokeIdle()` BEFORE the flush (v8.33). The undo count bumps at
  // STROKE END, so this timer fires 2.5 s later — which is exactly where the
  // user's NEXT stroke tends to begin. Signed-in, the flush calls
  // `capture_state()` (29.5 MB measured), and behind the worker port that
  // occupies the FIFO queue: a `paint_move` issued behind it measured a
  // **406.9 ms** round trip against a 0.3 ms baseline — the "brush is slow
  // when logged in" report, hours after a14. Waiting for the pointer to be up
  // costs autosave nothing (the data is no fresher mid-stroke) and returns the
  // brush to the 60 fps the worker measurably delivers logged-out. The wait is
  // bounded inside the gate — a stuck stroke can only delay a save, never
  // starve it.
  //
  // ⚠️ `whenStrokeQuiet(delay)`, not `whenStrokeIdle()` (10-07). Idle only
  // meant "pointer is up right now" — the capture then started 2.5 s after a
  // stroke, which is where the NEXT stroke begins, and held the worker for
  // 1.1–1.6 s (measured: `capture_state` PNG-encodes every undo snapshot)
  // while that stroke's `paint_move` calls queued behind it, logged out too.
  // Quiet means no stroke has ended for `delay` ms, so a run of strokes
  // defers the save until the run is over; the wait stays bounded inside the
  // gate.
  useEffect(() => {
    if (!activePhotoId || !dirtyRef.current) return;
    armDebounceRef.current();
    queueLiveSave(activePhotoId);
    return clearDebounce;
    // `layerRevision` is in here for its CHANGE, not its value — it is what
    // re-runs this effect for a layer-panel edit. `hasBeenModified` is a
    // boolean and cannot re-trigger once true, which is exactly why hiding a
    // second layer never scheduled a save (#53).
    // `editRevision` is what re-runs it when the count lands back on a saved
    // value (Undo, Undo, Warm): the revision moved, so it reads unsaved.
  }, [activePhotoId, stamp.state.undoCount, stamp.state.editRevision, hasBeenModified, layerRevision]);

  // The idle undo-history build finished (feat/243-cost, ADR-112 §2). The save
  // the resume triggered may have run before it, writing no undo — what v9.84
  // wrote after a resume — and marked the photo saved. Forget that mark, so the
  // photo reads as unsaved and the debounce writes the steps now that they exist.
  const historyBuilt = useUndoHistoryStore((s) => s.finished);
  // Each finished build is handled once, so a later photo switch doesn't re-run it.
  const handledBuildRef = useRef(0);
  useEffect(() => {
    if (historyBuilt === handledBuildRef.current || !activePhotoId) return;
    if (useUndoHistoryStore.getState().photoId !== activePhotoId) return;
    handledBuildRef.current = historyBuilt;
    savedUndoRef.current.delete(activePhotoId);
    dirtyRef.current = true;
    const t = window.setTimeout(
      () => void whenStrokeQuiet(AUTOSAVE_QUIET_MS).then(() => flushRef.current(undefined, { deferForDraft: true })),
      0,
    );
    return () => window.clearTimeout(t);
  }, [historyBuilt, activePhotoId]);

  // An autosave that waited on an open typed draft: once the draft is
  // committed or cancelled, write the decided pixels. A commit also re-arms
  // the debounce above through the undo count, and the second flush then
  // finds nothing to write; a cancel moves nothing else, so this is the only
  // save it gets. Another photo by then keeps its own dirty mark and is
  // written by the switch or its next debounce.
  useEffect(() => onDraftClosed(() => {
    const id = resaveAfterDraftRef.current;
    if (!id) return;
    resaveAfterDraftRef.current = null;
    if (id !== activeIdRef.current) return;
    void whenStrokeQuiet(AUTOSAVE_QUIET_MS).then(() => flushRef.current(id, { deferForDraft: true }));
  }), []);

  // Leaving the page: last chance to write. Same treatment, for a smaller
  // reason: this used to remove and re-add both listeners on every render that
  // changed `stamp`, which is pointless work on a path that must not be flaky.
  // Registered once now, for the life of the hook.
  //
  // With a typed number draft open, leaving decides it the way leaving the
  // box does (blur commits) and the way a photo switch does: pending panel
  // edits are committed first, then the write reads the engine's own undo
  // count (the mirror has not caught up with that commit). The archive then
  // holds a committed value, never a draft (12-09-2026).
  useEffect(() => {
    const flushLeaving = () => {
      // The log first: it is small, and a resume prefers it to the archive.
      const saveLog = () => {
        const tool = stamp.toolRef.current;
        if (tool) void saveOplogOnLeave(tool);
      };
      if (!draftState().open) {
        saveLog();
        void flushRef.current();
        return;
      }
      void (async () => {
        await commitPendingEdits();
        saveLog();
        const tool = stamp.toolRef.current;
        const liveUndoCount = tool ? await tool.undo_count() : undefined;
        const liveEditRevision = tool ? await readEditRevision(tool) : undefined;
        await flushRef.current(undefined, { liveUndoCount, liveEditRevision });
      })();
    };
    const onLeave = () => {
      if (document.visibilityState === "hidden") flushLeaving();
    };
    const onPageHide = () => flushLeaving();
    document.addEventListener("visibilitychange", onLeave);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onLeave);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [stamp.toolRef]);

  // Op-log persistence follows the active photo through EVERY path that sets
  // it (select, add, remove, boot auto-select) — the write path keys its
  // saves off this. Inert unless USE_OPLOG_PERSISTENCE / ih_oplog_persist is
  // on AND the wasm build has the op-log surface.
  useEffect(() => {
    setActiveOplogPhoto(getEngineDocument() ?? activePhotoId);
  }, [activePhotoId, documentPhotoId]);

  // A layered export (PSD, a plugin format) reads the engine over many calls:
  // in the same queue, no photo load can land between them (lib/layered/bridge).
  // A layered open restores AND saves its new photo in one turn of it
  // (`restoreOpenedPhoto`), with the plain save: the flush would queue behind
  // the turn that called it.
  const savePhotoEditRef = useRef(savePhotoEdit);
  savePhotoEditRef.current = savePhotoEdit;
  useEffect(() => {
    setOplogSaveQueue(stamp.serialize);
    setLayeredCaptureQueue(stamp.serialize);
    setLayeredOpenSave((id) => savePhotoEditRef.current(id, stamp.toolRef, { detachCloudUpload: true }));
    return () => setLayeredOpenSave(null);
  }, [stamp.serialize, stamp.toolRef]);

  const loadPhotoFromEntry = useCallback(
    async (entry: PhotoEntry, isCurrent?: () => boolean) => {
      // Phone: nothing to decode for — see loadImageFromPixels above.
      if (!engineWanted()) {
        engineDeferredRef.current = true;
        return;
      }
      // Fast path: a previously-decoded working copy. Keyed by the original's
      // content hash (immutable → always valid), so revisiting a photo skips the
      // IndexedDB read AND both createImageBitmap decodes — the slow part of a
      // photo switch. See lib/workingCopyCache.ts.
      let working = getWorkingCopy(entry.originalKey);
      if (!working) {
        const original = await getOriginal(entry.originalKey);
        if (!original) throw new Error("The original photo is unavailable on this device.");
        if (isCurrent && !isCurrent()) return;
        const file = new File([original.bytes], original.name, { type: original.mimeType });
        working = await makeWorkingCopy(file);
        putWorkingCopy(entry.originalKey, working);
      }
      if (isCurrent && !isCurrent()) return;
      // Every load is normalized: when "Canvas on import" is on, a gallery
      // switch lands the photo on the same padded artboard as a fresh import
      // (border + backing), not just at native size.
      const loaded = await loadImageFromPixels(
        working.pixels,
        working.width,
        working.height,
        prefs.canvasArtboard
          ? { pad: prefs.canvasPadding, ...canvasBgToRgba(prefs.canvasBgColor) }
          : undefined,
        {
          isCurrent,
          photoId: entry.id,
          // A New Canvas is stored with no upload size (lib/blankCanvas).
          frame: wholeFrame(entry.originalByteSize === 0 ? FRAME_PAGE : FRAME_FILE, working.width, working.height),
        },
      );
      if (!loaded && (!isCurrent || isCurrent())) throw new Error("The photo could not be loaded.");
      // Ownership is recorded INSIDE the load, in the document queue, the
      // moment the engine holds this photo (LoadOpts.photoId). It used to be
      // set here — first before the load finished, then after the await —
      // and both left a window where the marker named one photo while the
      // engine held another, and a save in that window wrote the wrong photo.
    },
    [loadImageFromPixels, prefs.canvasArtboard, prefs.canvasPadding, prefs.canvasBgColor],
  );

  // ── Add photos ─────────────────────────────────────────────────────────────
  // Images only. `handleAddPhotos` below is the funnel everyone calls; it
  // sends .ihorse projects their own way and the images here.
  const addImages = useCallback(
    async (files: File[], opts?: { skipArtboard?: boolean }): Promise<AddPhotosResult> => {
      // One outcome per file, in order (lib/addPhotosResult). Every file starts
      // "over-limit" and is overwritten once it is attempted, so the files the
      // cap trims off report exactly that.
      const outcomes: AddPhotoOutcome[] = files.map(() => ({ status: "over-limit" }));
      // ── Tier cap ─────────────────────────────────────────────────────────
      // Enforce the per-tier gallery limit (from Rust `photo_limit`). Accept
      // as many as fit, then notify if the batch was trimmed or already full.
      // A pending tier is never the one that refuses (useUserMode.ts).
      // The count is read from the store at admission, not from this render:
      // a drop's images go in first and its projects and PSDs follow through
      // this same callback, before React re-renders. A count from the render
      // let each of them take the slot the images had just used.
      const inGallery = () => useGalleryStore.getState().photos.length;
      const cap = await decideGalleryCap(tierRef, { mode: effectiveUserMode, max: maxPhotos }, inGallery() + files.length);
      const remaining = Math.max(0, cap.max - inGallery());
      if (remaining <= 0) {
        toast.error(capMessage(cap.mode, cap.max));
        return { outcomes };
      }
      const accepted = files.length > remaining ? files.slice(0, remaining) : files;
      if (files.length > remaining) {
        toast.error(capMessage(cap.mode, cap.max));
      }

      // The outgoing photo is the one the ENGINE holds now, as a photo switch
      // reads it, and its flags are read from the store now. Not this
      // render's values: one drop of several PSDs opens them through this
      // same callback, one after another, so a later add would still see the
      // photo (or the empty gallery) from when the drop began, skip the save,
      // and replace the previous PSD's restored layers unsaved (CodeRabbit on
      // #639; e2e psd "two PSDs dropped together").
      // `layerRevision` included for the same reason as the autosave effect:
      // a layer-panel-only edit moves neither of the other two (#53).
      const outgoingId = getEngineDocument() ?? activePhotoId;
      const now = useGalleryStore.getState();
      if (
        outgoingId &&
        (stamp.state.undoCount > 0 || now.hasBeenModified || now.layerRevision > 0)
      ) {
        setModifiedPhotos((prev) => {
          if (prev.has(outgoingId)) return prev;
          const next = new Set(prev);
          next.add(outgoingId);
          return next;
        });
      }
      if (outgoingId && stamp.toolRef.current) {
        // The import loads the first new file into the engine, after which
        // the outgoing photo can no longer be captured. So a typed number
        // draft is decided first, as a photo switch decides it, and an
        // outgoing save refused for an undecided canvas (a draft reopened
        // during the commit, or Escape's restore still in flight) stops the
        // import: the edits stay on the canvas (CodeRabbit on #594). Any
        // other refusal keeps the old behavior and the import goes ahead.
        // Whether a refusal was the draft's is read from the draft epoch, not
        // only from `draftState().open` afterwards: the preview can settle
        // between the refusal and this check, which would read as "some
        // other refusal" and let the import replace unsaved edits.
        const saveOutgoing = async () => {
          const before = draftState();
          const ok = await savePhotoEdit(outgoingId, stamp.toolRef);
          const after = draftState();
          return { ok, draft: before.open || after.open || after.epoch !== before.epoch };
        };
        await commitPendingEdits();
        const first = await saveOutgoing();
        let stop = false;
        // A draft that opened while a save was WRITTEN is still undecided on
        // the canvas: the import would replace it unsaved. So any draft
        // activity during the save, refused or not, is decided and saved
        // again before the import goes on.
        if (first.draft) {
          await whenDraftDecided(DRAFT_DECIDE_WAIT_MS);
          await commitPendingEdits();
          // Once a draft has been in the way, only a clean, written save lets
          // the import replace the engine's document: a retry refused for any
          // reason, or overlapped by yet another draft, stops it.
          const retry = await saveOutgoing();
          stop = !retry.ok || retry.draft;
        }
        if (stop) {
          const message = t("toast.import.editsNotSaved");
          toast.error(message);
          accepted.forEach((_, i) => { outcomes[i] = { status: "failed", message }; });
          return { outcomes };
        }
      }

      // A skeleton tile per accepted file until it lands (Plan A §5).
      const settle = beginPendingImports(accepted);

      let firstLoaded = false;
      for (const [index, raw] of accepted.entries()) {
        try {
          // SVG → PNG, and (Beta) HEIC → WebP with its EXIF, at the boundary
          // (lib/importBoundary): the stored original is pixels. An SVG's
          // markup is kept on the side for SVG export — lib/svgPassthrough.
          const svgText = isSvgFile(raw) ? await raw.text() : null;
          const f = await toDecodableFile(raw);
          const t0 = performance.now();
          const working = await makeWorkingCopy(f);
          logDiagnostic(
            "UI_THREAD",
            `decode ${f.name} → ${working.width}×${working.height}`,
            performance.now() - t0,
          );
          // Build the gallery thumbnail from the already-decoded working pixels
          // (downscaled in Rust via resize_pixels) instead of decoding the
          // source file a second time.
          const [originalKey, thumbBlob] = await Promise.all([
            putOriginal(f, working.origWidth, working.origHeight),
            // Copy: the codec worker transfers (detaches) the buffer it's given,
            // but `working.pixels` is cached below via putWorkingCopy and must
            // stay intact.
            makeThumbnailFromPixels(
              working.pixels.slice(),
              working.width,
              working.height,
              // Lazy: the worker makes the thumbnail; the engine is only the
              // fallback, and a phone has not loaded it.
              {
                load: async () => {
                  const mod = await import("stamp_tool");
                  await mod.default();
                  return mod.resize_pixels;
                },
              },
            ),
          ]);
          // Seed the decode cache so re-selecting this photo later is instant
          // (no IndexedDB read + re-decode). Keyed by content hash.
          putWorkingCopy(originalKey, working);
          // The file's own date, for a rename `{date}` on a photo with no EXIF
          // date: remembered for this session AND stored on the photo below
          // (`fileDate`, ADR-112), so it survives a reload.
          rememberFileDate(originalKey, raw.lastModified);
          // ADR-112: Find duplicates' fingerprint of this FIRST thumbnail, kept
          // as the photo's original so a later edit can't lose the match.
          // Hashed BEFORE the row exists, so the row is never patched while
          // the import or a photo switch is in flight. Only where the engine
          // is already wanted (a desktop): on a phone the import skips it,
          // and the first Find duplicates after the window widens stores the
          // current fingerprint as the original. Nothing can edit a photo on
          // a phone before that, so it is the same fingerprint.
          const firstPrint = engineWanted() ? await fingerprintAtImport(thumbBlob) : null;
          const entry: PhotoEntry = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
            name: f.name.replace(/\.[^.]+$/, ""),
            mimeType: f.type || "application/octet-stream",
            byteSize: f.size,
            originalByteSize: isBlankCanvas(f) ? 0 : f.size,
            origWidth: working.origWidth,
            origHeight: working.origHeight,
            workingWidth: working.width,
            workingHeight: working.height,
            thumbBlob,
            originalKey,
            uploadKey: originalKey,
            ...(Number.isFinite(raw.lastModified) && raw.lastModified > 0 ? { fileDate: raw.lastModified } : {}),
            ...(firstPrint
              ? { fingerprintOriginal: firstPrint, fingerprintCurrent: firstPrint, fingerprintThumb: thumbBlob }
              : {}),
          };

          if (svgText !== null) {
            const svg = prepareSvgSource(
              svgText,
              working.width,
              working.height,
              working.origWidth,
              working.origHeight,
            );
            if (svg) useSvgSourceStore.getState().setSource(entry.id, svg);
          }
          setPhotos((prev) => [...prev, entry]);
          settle(index);
          outcomes[index] = { status: "added", photoId: entry.id };

          if (!firstLoaded) {
            firstLoaded = true;
            // Honor the "Canvas on import" setting and land the photo on a
            // two-layer padded artboard. The backing color comes from the
            // "Backing canvas" pref (transparent ⇒ a:0 ⇒ checkerboard); the
            // border is applied in Rust by the idempotent `set_artboard_border`.
            // Gallery-switch / AI-result paths run the SAME normalization, so
            // every load with artboard on ends up at photo + 2×pad.
            // An import is a selection too: bump the sequence so a switch still
            // in flight stops before it touches the engine or the active id.
            ++selectSeqRef.current;
            const importedId = entry.id;
            void loadImageFromPixels(
              working.pixels,
              working.width,
              working.height,
              prefs.canvasArtboard && !opts?.skipArtboard
                ? { pad: prefs.canvasPadding, ...canvasBgToRgba(prefs.canvasBgColor) }
                : undefined,
              // Fresh import — ownership is set inside the load (LoadOpts.photoId).
              { photoId: importedId, frame: wholeFrame(isBlankCanvas(f) ? FRAME_PAGE : FRAME_FILE, working.width, working.height) },
            ).catch(dropSuperseded);
            setHasBeenModified(false);
            activeIdRef.current = entry.id;
            setActivePhotoId(entry.id);
            setCompareActive(false);
          }
        } catch (err) {
          settle(index);
          console.error("Failed to add photo:", raw.name, err);
          // #55 — DO NOT BLAME THE FILE FOR THE ORIGIN'S PROBLEM.
          //
          // Storing an original hashes it with `crypto.subtle`, which exists
          // ONLY in a secure context. Served over plain HTTP from anything but
          // localhost — a LAN IP for phone testing, a WSL IP because Windows
          // Chrome cannot reach the VM's localhost — `crypto.subtle` is
          // `undefined`, `sha256Hex` throws, and every single import failed
          // with "Couldn't open <name>". The file is fine; the page is not,
          // and the old message sent you to look at the wrong one. It cost an
          // hour before anyone checked `window.isSecureContext`.
          //
          // Checked here rather than at boot on purpose: it is only ever a
          // problem for a code path that hashes, and saying it at the moment
          // it bites is what connects cause to effect.
          const insecureOrigin =
            !window.isSecureContext && typeof crypto?.subtle === "undefined";
          const message =
            err instanceof ImageTooLargeError || err instanceof HeicDecodeError
              ? `${raw.name}: ${errorText(err)}`
              : insecureOrigin
                ? t("toast.import.insecurePage", { origin: `${location.protocol}//${location.host}` })
                : t("toast.import.openFailed", { name: raw.name });
          toast.error(message);
          outcomes[index] = { status: "failed", message };
        }
      }
      return { outcomes };
    },
    [activePhotoId, hasBeenModified, layerRevision, stamp, loadImageFromPixels, savePhotoEdit, maxPhotos, effectiveUserMode, tierRef, prefs.canvasArtboard, prefs.canvasPadding, prefs.canvasBgColor],
  );

  // The add funnel (drop, Browse Files, New, paste). A .ihorse in the list
  // opens as a project, with its layers and live objects (ADR-117, Night 2),
  // a .psd with its layers (docs/22) and a .ora with its layers, masks and
  // overlays (docs/07); without any of them this is exactly
  // `addImages`.
  const handleAddPhotos = useCallback(
    (files: File[], opts?: { skipArtboard?: boolean }): Promise<AddPhotosResult> =>
      files.some(isProjectFile)
        ? addFilesWithProjects(files, opts, {
            stampToolRef: stamp.toolRef,
            flushToCanvas: stamp.flushToCanvas,
            syncState: stamp.syncState,
            addImages,
          })
        : addImages(files, opts),
    [addImages, stamp.toolRef, stamp.flushToCanvas, stamp.syncState],
  );

  // The palette's Save / Open Project (.ihorse) and Open PSD… / Export as PSD.
  // The file is named after the
  // photo the ENGINE holds, read when Save runs (a rename since still counts).
  useEffect(() => {
    const engineName = () => {
      const g = useGalleryStore.getState();
      return g.photos.find((p) => p.id === (g.documentPhotoId ?? g.activePhotoId))?.name ?? null;
    };
    setProjectActions({
      save: () => void saveIhorseWithToast({ stampToolRef: stamp.toolRef, imageName: engineName() }),
      saveAs: () => void saveIhorseWithToast({ stampToolRef: stamp.toolRef, imageName: engineName(), mode: "saveAs" }),
      open: () => pickProjectFile((f) => void handleAddPhotos([f])),
      openFile: (file) => handleAddPhotos([file]),
      show: (photo) => void handleSelectPhotoRef.current?.(photo),
      savePsd: () =>
        void downloadPsdWithToast({
          stampToolRef: stamp.toolRef,
          imageName: engineName(),
        }),
      openPsd: () => pickProjectFile((f) => void handleAddPhotos([f]), PSD_ACCEPT),
    });
    return () => setProjectActions(null);
  }, [stamp.toolRef, handleAddPhotos]);

  // A project double-clicked on the desktop, in the installed app, and the
  // photo → file pairs kept across a reload (ADR-117 §6). Registered once:
  // each setConsumer replaces the last, and a launch is handed to whichever
  // consumer is set, so the latest funnel is read through a ref.
  const addPhotosRef = useRef(handleAddPhotos);
  addPhotosRef.current = handleAddPhotos;
  useEffect(() => {
    listenForLaunchedFiles((file) => addPhotosRef.current([file]));
    return keepProjectFiles();
  }, []);

  // Has the photo moved on from the .ihorse file it was saved to (Night 6)?
  // Asked on every change the mirror sees, of the engine itself: the mirror
  // can be a frame behind. Only while no switch is in flight; projectFile.ts
  // checks again once the read lands.
  const documentRevision = useGalleryStore((s) => s.documentRevision);
  useEffect(() => {
    const tool = stamp.toolRef.current;
    if (!tool || !documentPhotoId || documentPhotoId !== activePhotoId) return;
    const id = documentPhotoId;
    void projectMarkOf(tool).then((mark) => mark && observeProjectDocument(id, mark));
  }, [stamp.toolRef, stamp.state.editRevision, layerRevision, documentRevision, documentPhotoId, activePhotoId]);

  // ── Put a photo INTO the engine ────────────────────────────────────────────
  // The tail of a selection, shared with the phone→editor catch-up below: op-log
  // restore, else the saved edit archive, else the original. Extracted verbatim.
  const loadIntoEngine = useCallback(
    async (entry: PhotoEntry, isCurrent: () => boolean) => {
      // ── Op-log resume (ADR-006) ─────────────────────────────────────────
      // Preferred path when USE_OPLOG_PERSISTENCE / ih_oplog_persist is on:
      // rebuild the exact document + replayable undo history from the
      // persisted log (restoreFromOplog owns the engine lifecycle, so this
      // works on page boot before any tool exists). A false return — flag
      // off, nothing persisted, or invalid data — falls through to the
      // existing archive/original paths unchanged; the working copy remains
      // the safety net for one release.
      setActiveOplogPhoto(entry.id);
      const restored = await stamp.restoreFromOplog(entry.id, { isCurrent, photoId: entry.id });
      // Ownership tracks the ENGINE, not the UI, so it is recorded BEFORE the
      // supersession check: a switch that gets superseded still replaced the
      // document. Recording it after the `isCurrent` bail would leave the
      // marker naming the PREVIOUS photo while the engine holds this one, and
      // the next entirely legitimate save would be refused. False refusals lose
      // real work — the one outcome this guard must never produce.
      // (Ownership is set inside the load when it restores — LoadOpts.photoId.)
      if (!isCurrent()) return;
      if (restored) {
        setIsImageLoading(false);
        return;
      }

      const saved = await loadPhotoEdit(entry.id);
      if (!isCurrent()) return;
      if (saved) {
        if (saved.stepsElsewhere) await openedBackup(entry.id, saved);
        if (!isCurrent()) return;
        const loaded = await stamp.loadFromSaved(saved, { isCurrent, photoId: entry.id });
        if (!loaded && isCurrent()) throw new Error("The saved photo could not be restored.");
        if (!isCurrent()) return;

      } else {
        await loadPhotoFromEntry(entry, isCurrent);
      }
      if (isCurrent()) setIsImageLoading(false);
    },
    [stamp, loadPhotoEdit, loadPhotoFromEntry],
  );

  // Widening a phone-width window past BP_MOBILE: the engine was never loaded, so
  // the photo the phone was looking at is not in it. Load both now, through the
  // same path a gallery click takes.
  const editing = useEngineWanted();
  useEffect(() => {
    if (!editing || !engineDeferredRef.current) return;
    engineDeferredRef.current = false;
    const entry = useGalleryStore.getState().photos.find((p) => p.id === activeIdRef.current);
    if (!entry) return;
    const seq = ++selectSeqRef.current;
    const isCurrent = () => seq === selectSeqRef.current;
    setIsImageLoading(true);
    void loadEngineIfWanted()
      .then(() => loadIntoEngine(entry, isCurrent))
      .catch((err) => {
        if (!isCurrent() || isSuperseded(err)) return;
        setIsImageLoading(false);
        reportSwitchFailure(entry.name, err, () => void handleSelectPhotoRef.current?.(entry));
      });
  }, [editing, loadIntoEngine]);

  // ── Select photo ───────────────────────────────────────────────────────────
  const handleSelectPhoto = useCallback(
    async (entry: PhotoEntry) => {
      // The imperative request identity handles rapid navigation; failed
      // requests remain retryable even when the thumbnail is already selected.
      if (entry.id === (activeIdRef.current ?? activePhotoId) &&
          useGalleryStore.getState().documentPhotoId === entry.id &&
          !useUIStore.getState().isImageLoading) return;

      // Claim the latest selection. Any await below that resolves after a newer
      // click bails before touching the canvas, so highlight and pixels stay in sync.
      const seq = ++selectSeqRef.current;
      const isCurrent = () => seq === selectSeqRef.current;
      const outgoing = getEngineDocument() ?? activePhotoId;
      activeIdRef.current = entry.id; // advance synchronously so cycling sees it
      setIsImageLoading(true);
      setActivePhotoId(entry.id);
      useUIStore.setState({ photoSwitchError: null });
      toast.dismiss("photo-switch-error");

      // Phone: record the selection, skip the engine. No save either — nothing
      // can have been edited. Widening loads this photo (effect below).
      if (!engineWanted()) {
        engineDeferredRef.current = true;
        setHasBeenModified(false);
        setActivePhotoId(entry.id);
        setCompareActive(false);
        setIsImageLoading(false);
        return;
      }

      try {

      // A failed switch can be abandoned by selecting the intact loaded photo.
      //
      // REQUESTED IS NOT LOADED. The marker says what the engine holds NOW,
      // but a load for the photo we are bouncing back from may already be
      // past its last stale check (committed to replacing the document) and
      // simply not have claimed yet. Trusting the marker here ended A → B → A
      // on A with B's picture: this returned "A is loaded", then B's load
      // landed (1 in 12 on master; every run with B's load held, e2e
      // photo-switch-bounce). So wait the queue out first, then ask again: if
      // the engine still holds this photo, nothing to do; if that load won,
      // load this photo back. No outgoing save: the engine holds a photo that
      // was just loaded and never shown as the selected one.
      if (outgoing === entry.id && useGalleryStore.getState().documentPhotoId === entry.id) {
        await stamp.serialize(async () => undefined);
        if (!isCurrent()) return;
        if (getEngineDocument() === entry.id) {
          setIsImageLoading(false);
          return;
        }
        setHasBeenModified(false);
        setCompareActive(false);
        await loadIntoEngine(entry, isCurrent);
        if (isCurrent()) setIsImageLoading(false);
        return;
      }

      // Persist the OUTGOING photo only if it was actually modified. This used
      // to save on EVERY switch — and when signed in, savePhotoEdit uploads the
      // full edit archive to Convex, so just browsing the gallery re-uploaded
      // each photo and made switching slow ("only when logged in").
      // `layerRevision` included for the same reason as the autosave effect:
      // a layer-panel-only edit moves neither of the other two (#53).
      //
      // Ask the ENGINE for the undo count as well as `stamp.state.undoCount`.
      // That mirror only catches up on the next async syncState, so an edit
      // committed an instant before the switch still read 0 here: the save
      // was skipped and the edit was gone when you came back (e2e
      // photo-switch-state, "switch 0ms after release"). The worker answers
      // in order, so this read already includes that edit.
      // A panel previewing an unapplied edit (Adjustments) bakes it NOW, on
      // the outgoing photo, so the undo read and the save below include it.
      //
      // OUTGOING GONE. These reads run outside the document queue. An import's
      // load that was already queued (a file just added, opened as the new
      // photo) can replace the engine's document while one is in flight; the
      // worker then rejects it as superseded. That rejection used to reach the
      // catch below, which drops a superseded error as "a newer switch won"
      // without asking whether one did: this switch was still the current one,
      // so nothing loaded the photo picked, and it showed "Loading" for good
      // (e2e layered-open-switch, 3 runs in 8). The document it would have
      // saved is no longer in the engine, so there is nothing of it to save:
      // the import that replaced it owns that (a layered open saves its photo
      // in its own queue turn, lib/layered/importAsNewPhoto.ts). Load the pick.
      // BUT a replacement can belong to the outgoing photo itself: an accepted
      // AI result reloads the engine for the photo it was run on, and that is
      // an edit to save (CodeRabbit on #651). So wait the replacing load out
      // and ask the marker: an import names its new photo, a same-photo load
      // leaves it on the outgoing one, which is then read and saved as usual.
      // The edit revision with it, so a count back on the saved one (Undo,
      // Undo, Warm) still reads unsaved (PARKING_LOT 12-18-2026).
      // A shape or text still open is not in the engine yet, and stayed drawn
      // over the next photo: commit it to this one first, as a tool switch
      // does. The commit selects what it placed, and ids are per photo, so let
      // go of that too: AppShell's own reset ran when the switch began.
      const readOutgoing = async () => {
        await commitPendingEdits();
        await commitAnnotationEdits();
        useAnnotationStore.getState().setSelectedObject(null);
        const tool = stamp.toolRef.current;
        if (!tool) return { undo: 0, revision: undefined };
        const undo = await tool.undo_count();
        const revision = await readEditRevision(tool);
        // The status bar's last look at this photo, with those commits in:
        // the selection has moved, so its own observer no longer looks
        // (Night 6, CodeRabbit on #804). Never fails the switch.
        if (outgoing) {
          const mark = await projectMarkOf(tool).catch(() => null);
          if (mark) observeLeavingProjectDocument(outgoing, mark);
        }
        return { undo, revision };
      };
      let liveUndo = 0;
      let liveRevision: number | undefined;
      let outgoingGone = false;
      try {
        ({ undo: liveUndo, revision: liveRevision } = await readOutgoing());
      } catch (err) {
        if (!isSuperseded(err) || !isCurrent()) throw err;
        await stamp.serialize(async () => undefined);
        if (!isCurrent()) return;
        if (getEngineDocument() === outgoing) ({ undo: liveUndo, revision: liveRevision } = await readOutgoing());
        else outgoingGone = true;
      }
      if (
        outgoing &&
        !outgoingGone &&
        (liveUndo > 0 || stamp.state.undoCount > 0 || hasBeenModified || layerRevision > 0)
      ) {
        setModifiedPhotos((prev) => {
          if (prev.has(outgoing)) return prev;
          const next = new Set(prev);
          next.add(outgoing);
          return next;
        });
        if (stamp.toolRef.current) {
          // The outgoing photo's pending op-log save would be
          // dropped by the photo switch — land it while the engine still
          // holds the outgoing document. No-op when persistence is off.
          const tool = stamp.toolRef.current;
          await stamp.serialize(() => flushPendingOplogSave(tool));
          // Through flushEditArchive rather than calling savePhotoEdit
          // directly, so the switch finally inherits `savingRef`. Bypassing
          // that overlap guard is how one brush stroke became ten concurrent
          // uploads of identical bytes and 238s of network: every click
          // started its own save, and none of them knew about the others.
          //
          // detachCloudUpload — the local archive is written and awaited, the
          // UPLOAD is not. A 13-second cloud round trip inside the switch is
          // what made switches die in saveOutgoing in the first place, and a
          // switch that dies there is precisely what leaves the engine holding
          // the outgoing document while the UI has moved on. The archive bytes
          // are captured synchronously before the upload detaches, so the
          // upload cannot read a document that has since been replaced.
          if (!(await flushEditArchive(outgoing, { detachCloudUpload: true, liveUndoCount: liveUndo, liveEditRevision: liveRevision }))) {
            const name = useGalleryStore.getState().photos.find((p) => p.id === outgoing)?.name ?? t("files.switch.currentPhoto");
            throw new PhotoSaveError(t("files.switch.notSaved", { name }));
          }
        }
      }
      if (!isCurrent()) return; // a newer selection superseded this one

      setHasBeenModified(false);
      setCompareActive(false);
      // Loading is already flagged above, ahead of the save's awaits — it has to
      // be, or the flag lands after the slow part it exists to cover. It still
      // matters here for the reason this comment always gave: switching briefly
      // leaves the *outgoing* photo's undo count > 0 while activePhotoId already
      // points at the incoming one, and the modified-dot effect gates on this so
      // it doesn't falsely dot the newly-selected photo mid-transition.

      await loadIntoEngine(entry, isCurrent);
      if (isCurrent()) {
        setIsImageLoading(false);
      }
      } catch (err) {
        // Superseded (a newer switch replaced the document) is "dropped".
        if (isSuperseded(err) || !isCurrent()) return;
        setIsImageLoading(false);
        reportSwitchFailure(entry.name, err, () => void handleSelectPhotoRef.current?.(entry));
      }
    },
    [activePhotoId, hasBeenModified, layerRevision, stamp, loadIntoEngine, flushEditArchive],
  );

  const handleSelectPhotoRef = useRef<typeof handleSelectPhoto | null>(null); // "Try again" → latest
  handleSelectPhotoRef.current = handleSelectPhoto;

  // Item 4: PgUp/PgDn gallery cycling
  const handleNextPhoto = useCallback(() => {
    if (photos.length === 0) return;
    const curId = activeIdRef.current ?? activePhotoId;
    const idx = photos.findIndex((p) => p.id === curId);
    const next = photos[(idx + 1) % photos.length];
    if (next) void handleSelectPhoto(next);
  }, [photos, activePhotoId, handleSelectPhoto]);

  const handlePrevPhoto = useCallback(() => {
    if (photos.length === 0) return;
    const curId = activeIdRef.current ?? activePhotoId;
    const idx = photos.findIndex((p) => p.id === curId);
    const prev = photos[(idx - 1 + photos.length) % photos.length];
    if (prev) void handleSelectPhoto(prev);
  }, [photos, activePhotoId, handleSelectPhoto]);

  const handleRemovePhoto = useCallback(
    (id: string) => {
      deletePhotoEdit(id).catch(() => {});

      // Collect the originals this photo pointed at — audit finding #2. The
      // entry has to be read BEFORE setPhotos drops it, and the collection has
      // to run AFTER, so the deleted photo no longer roots its own keys.
      //
      // Routed through the same reachability guard a repoint uses rather than
      // deleting the two keys directly: duplicates share an originalKey, so a
      // direct delete would take a surviving photo's bytes with it. Inventing a
      // second delete path is exactly how the shared-blob data loss happened in
      // the compress paths (see lib/originalRefs.ts).
      //
      // Fire-and-forget with a swallowed rejection, deliberately: a failed
      // collect leaves garbage the audit can measure, whereas awaiting it would
      // make a storage hiccup look like a failed delete and leave the gallery
      // showing a photo the user already removed.
      const doomed = useGalleryStore.getState().photos.find((p) => p.id === id);
      setImageSavings((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setModifiedPhotos((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      setPhotos((prev) => {
        const idx = prev.findIndex((p) => p.id === id);
        const next = prev.filter((p) => p.id !== id);
        if (id === activePhotoId && next.length > 0) {
          const na = next[Math.min(idx, next.length - 1)]!;
          void loadPhotoFromEntry(na).catch(dropSuperseded);
          activeIdRef.current = na.id;
          setActivePhotoId(na.id);
          setHasBeenModified(false);
          setCompareActive(false);
        } else if (next.length === 0) {
          activeIdRef.current = null;
          setActivePhotoId(null);
          setEngineDocument(null); // nothing left to hold
          setHasBeenModified(false);
          setCompareActive(false);
          // The user removed the LAST photo — clear the resume manifest
          // here, explicitly (AppShell's persist effect never clears on
          // its own; see the 2026-07-11 incident note there).
          void clearGalleryManifest();
        }
        return next;
      });

      if (doomed) {
        void collectDeletedPhotoOriginals({
          entry: doomed,
          // Read fresh: setPhotos above has already removed the entry, so this
          // is the post-removal gallery. collectDeletedPhotoOriginals filters
          // the entry out again anyway, so a stale array cannot cause a wrong
          // delete — only a missed one.
          photos: useGalleryStore.getState().photos,
          // BatchSettings' pre-logo / pre-text baselines live in refs and are in
          // no manifest. Without these, deleting any photo could collect another
          // photo's baseline and break re-apply.
          extraRoots: collectExtraRoots(),
        }).catch(() => {});
      }
    },
    [activePhotoId, loadPhotoFromEntry, deletePhotoEdit],
  );

  const handleResumeSession = useCallback(() => {
    const m = resumeManifest;
    setResumeManifest(null);
    if (m) setPhotos((prev) => withSavedPhotos(m.photos, prev)); // 0 → N reveals the chrome + auto-selects photo 0
  }, [resumeManifest]);

  const handleStartFresh = useCallback(() => {
    setResumeManifest(null);
    void clearGalleryManifest();
    setShowUpload(true);
  }, []);

  return {
    loadPhotoFromEntry,
    handleAIResult,
    handleAddPhotos,
    handleSelectPhoto,
    handleNextPhoto,
    handlePrevPhoto,
    handleRemovePhoto,
    handleResumeSession,
    handleStartFresh,
    activeIdRef,
  };
}
