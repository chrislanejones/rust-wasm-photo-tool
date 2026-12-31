import "fake-indexeddb/auto";
import { expect, it } from "vitest";
import { keepBackupLocally, loadPhotoEdit } from "./editPersistence";

it("an opened backup is stored as an ordinary edit, without the note about its steps (ADR-128)", async () => {
  const edit = { canvasW: 2, canvasH: 1, canvasPng: new Uint8Array([1, 2]), undoStack: [], redoStack: [] };
  await keepBackupLocally("p", { ...edit, stepsElsewhere: true });
  expect(await loadPhotoEdit("p")).toEqual(edit);
});
