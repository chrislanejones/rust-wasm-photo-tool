// ADR-128: a photo opened from its online backup is kept in this browser.
// With no undo steps the autosave sees nothing to save, so without this the
// edit would be gone once signed out or offline.
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SavedEdit } from "@/lib/editPersistence";

const store = vi.hoisted(() => ({ rows: new Map<string, unknown>(), fail: false }));
vi.mock("@/lib/editPersistence", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/editPersistence")>();
  return {
    ...real,
    keepBackupLocally: async (id: string, e: SavedEdit) => {
      if (store.fail) throw new Error("quota");
      store.rows.set(id, e);
    },
  };
});
const { openedBackup } = await import("./openedBackup");
const { useUndoHistoryStore } = await import("@/stores/useUndoHistoryStore");

const backup: SavedEdit = { canvasW: 1, canvasH: 1, canvasPng: new Uint8Array([1]), undoStack: [], redoStack: [], stepsElsewhere: true };

beforeEach(() => { store.rows.clear(); store.fail = false; useUndoHistoryStore.setState({ stepsElsewhere: new Set() }); });

describe("openedBackup", () => {
  it("keeps the backup in this browser and marks that photo only", async () => {
    await openedBackup("a", backup);
    expect(store.rows.get("a")).toEqual(backup);
    expect([...useUndoHistoryStore.getState().stepsElsewhere]).toEqual(["a"]);
  });
  it("a full disk does not stop the photo from opening", async () => {
    store.fail = true;
    await expect(openedBackup("a", backup)).resolves.toBeUndefined();
    expect(useUndoHistoryStore.getState().stepsElsewhere.has("a")).toBe(true);
  });
});
