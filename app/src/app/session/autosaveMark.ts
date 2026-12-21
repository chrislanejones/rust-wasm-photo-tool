/**
 * Does the in-memory document differ from what is on disk? The autosave's
 * rule, by edit revision where it can and by undo count where it cannot.
 *
 * ── WHY THE UNDO COUNT IS NOT ENOUGH (PARKING_LOT 12-18-2026) ──
 * The count can come back to a value already saved on a different document.
 * Vivid is saved at 1; Noir (2), Undo (1), Undo (0), Warm (1). Compared by
 * count, the render at Warm reads clean, the debounce clears its timer, and
 * the page's teardown save finds nothing to write: a reload or a photo switch
 * came back on Vivid. History forks on or off.
 *
 * The engine's edit revision (`edit_revision()`, on every `capture_ui_state`)
 * moves on every history change and never goes back, so "back on the saved
 * count" never reads as saved. It is compared only within one load of one
 * engine (`DocMark.load`): a photo load may start a new engine, whose
 * revisions say nothing about the last one's. Across a load, and from an older
 * cached wasm with no revision, the undo-count rule below still decides,
 * exactly as before.
 *
 * Changes WHEN a save runs, never WHAT is saved.
 */

/**
 * ⚠️ THE OLD RULE WAS `undoCount > 0`, AND UNDOING BACK TO ZERO SILENTLY LOST
 * THE UNDO. Measured on production 2026-09-16: apply a preset (undo 0 → 1,
 * dirty, archive written), press Ctrl+Z (undo 1 → 0, **dirty false**), and the
 * autosave effect returned early. The archive kept the EDITED document, so a
 * reload put the undone change back — the user watched undo work, reloaded,
 * and got the edit they had just removed.
 *
 * The mistake is that `undoCount > 0` asks "has this document been edited",
 * when the question is "does it differ from the copy on disk". Those agree
 * until you undo back past every step you have saved, which is exactly when
 * the disk is most wrong: it holds an edit the user has explicitly discarded.
 *
 * So dirty is a COMPARISON against the undo count at the last successful
 * write. `savedUndoCount` is `undefined` for a photo that has never been
 * saved, where `undoCount === 0` correctly means "nothing to write".
 */
export function isDirty(
  undoCount: number,
  savedUndoCount: number | undefined,
  hasBeenModified: boolean,
  layerRevision: number,
): boolean {
  if (hasBeenModified || layerRevision > 0) return true;
  // Never written: only a non-empty history is worth a save.
  if (savedUndoCount === undefined) return undoCount > 0;
  // Written before: ANY divergence from the saved point is dirty, including
  // moving BACKWARDS past it.
  return undoCount !== savedUndoCount;
}

/** Which load of which engine a revision belongs to. Two marks with the same
 *  `load` can compare revisions; any other pair cannot. */
export interface LoadKey {
  /** The engine object the revision was read from. */
  readonly tool: object;
  /** `useGalleryStore.documentRevision` of that load. */
  readonly documentRevision: number;
}

/** The document at one moment, as the autosave sees it. */
export interface DocMark {
  undoCount: number;
  /** null: no revision (before the first capture, or an older wasm). */
  editRevision: number | null;
  /** null: the engine does not hold this photo's document right now (a load
   *  is in flight), so its revision cannot be trusted for this photo. */
  load: LoadKey | null;
}

const sameLoad = (a: DocMark, b: DocMark): boolean =>
  a.editRevision !== null &&
  b.editRevision !== null &&
  a.load !== null &&
  b.load !== null &&
  a.load.tool === b.load.tool &&
  a.load.documentRevision === b.load.documentRevision;

/**
 * Unsaved? `saved` is what the last landed write captured (undefined: never
 * written this session). The modified flag and a layer-panel edit still force
 * a write, as before.
 */
export function isUnsaved(
  now: DocMark,
  saved: DocMark | undefined,
  hasBeenModified: boolean,
  layerRevision: number,
): boolean {
  if (saved && sameLoad(now, saved)) {
    if (hasBeenModified || layerRevision > 0) return true;
    return now.editRevision !== saved.editRevision;
  }
  return isDirty(now.undoCount, saved?.undoCount, hasBeenModified, layerRevision);
}

/**
 * Did the document move while a write was out? Asked when the write lands,
 * to decide whether to schedule the debounce again: nothing else re-runs it,
 * because the edit's own render came and went while the write was in flight.
 *
 * Deliberately NOT `isUnsaved`: the modified flag reads unsaved forever once
 * set, so a save that re-armed on it would save again on every landing, a
 * loop. This asks only whether something changed since the capture.
 */
export function movedSince(
  now: DocMark & { layerRevision: number; hasBeenModified: boolean },
  then: DocMark & { layerRevision: number; hasBeenModified: boolean },
): boolean {
  if (now.layerRevision !== then.layerRevision) return true;
  if (now.hasBeenModified && !then.hasBeenModified) return true;
  if (sameLoad(now, then)) return now.editRevision !== then.editRevision;
  return now.undoCount !== then.undoCount;
}
