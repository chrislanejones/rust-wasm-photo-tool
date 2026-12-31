// The photo → file pairs kept across a reload (Night 5, ADR-117 §6), on the
// fake IndexedDB vitest.setup.ts installs.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  deleteStoredProjectHandle,
  loadStoredProjectHandles,
  resetHandleStoreForTests,
  storeProjectHandle,
} from "./handleStore";
import type { ProjectFileHandle } from "./saveTarget";

/** A real handle structured-clones; this stand-in does too (no functions). */
const cloneable = (name: string) => ({ kind: "file", name }) as unknown as ProjectFileHandle;

beforeEach(async () => {
  resetHandleStoreForTests();
  for (const id of (await loadStoredProjectHandles()).keys()) await deleteStoredProjectHandle(id);
});
afterEach(() => resetHandleStoreForTests());

describe("handleStore", () => {
  it("keeps a photo's file across a reload, and forgets it on delete", async () => {
    await storeProjectHandle("p1", cloneable("Card.ihorse"));
    await storeProjectHandle("p2", cloneable("Map.ihorse"));
    resetHandleStoreForTests(); // a new page: a new connection
    const loaded = await loadStoredProjectHandles();
    expect([...loaded].map(([id, h]) => [id, h.name])).toEqual([
      ["p1", "Card.ihorse"],
      ["p2", "Map.ihorse"],
    ]);
    await deleteStoredProjectHandle("p1");
    expect([...(await loadStoredProjectHandles()).keys()]).toEqual(["p2"]);
  });

  it("replaces a photo's file when it saves somewhere else", async () => {
    await storeProjectHandle("p1", cloneable("Old.ihorse"));
    await storeProjectHandle("p1", cloneable("New.ihorse"));
    expect((await loadStoredProjectHandles()).get("p1")?.name).toBe("New.ihorse");
  });

  it("skips, quietly, a handle that can't be stored", async () => {
    const withFunctions = { kind: "file", name: "x.ihorse", getFile: async () => new File([], "x") };
    await expect(storeProjectHandle("p1", withFunctions as unknown as ProjectFileHandle)).resolves.toBeUndefined();
    expect((await loadStoredProjectHandles()).has("p1")).toBe(false);
  });

  it("a failed replacement removes the old file, so a reload doesn't save into the one left behind", async () => {
    await storeProjectHandle("p1", cloneable("Old.ihorse"));
    const cantStore = { kind: "file", name: "New.ihorse", getFile: async () => new File([], "x") };
    await storeProjectHandle("p1", cantStore as unknown as ProjectFileHandle);
    expect((await loadStoredProjectHandles()).has("p1")).toBe(false);
  });

  it("a failed write's cleanup can't undo a newer write that worked", async () => {
    const cantStore = { kind: "file", name: "Failed.ihorse", getFile: async () => new File([], "x") };
    // Two saves of one photo, the second asked for before the first is done.
    const first = storeProjectHandle("p1", cantStore as unknown as ProjectFileHandle);
    const second = storeProjectHandle("p1", cloneable("Newer.ihorse"));
    await Promise.all([first, second]);
    expect((await loadStoredProjectHandles()).get("p1")?.name).toBe("Newer.ihorse");
  });
});
