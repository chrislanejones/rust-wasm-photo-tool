// A photo opened from its online backup, which has no undo steps (ADR-128).
import { keepBackupLocally, type SavedEdit } from "@/lib/editPersistence";
import { logDiagnostic } from "@/lib/diagnosticsLog";
import { useUndoHistoryStore } from "@/stores/useUndoHistoryStore";

/** Keep it in this browser, and have History say where the steps are. Runs
 *  before the engine loads it, so no later save can be overwritten by this. */
export async function openedBackup(photoId: string, backup: SavedEdit): Promise<void> {
  useUndoHistoryStore.getState().markStepsElsewhere(photoId);
  try {
    await keepBackupLocally(photoId, backup);
  } catch (err) {
    // The photo still opens; the next open reads the backup again.
    logDiagnostic("CONSOLE", `The online backup of ${photoId} could not be kept in this browser: ${err instanceof Error ? err.message : String(err)}`);
  }
}
