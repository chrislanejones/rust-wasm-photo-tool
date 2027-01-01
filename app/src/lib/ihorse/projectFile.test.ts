// Which .ihorse file each photo is in, and whether it has changed since
// (Night 6, ADR-117 §7). The rule to hold: never a false "saved".
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ImageHorseTool } from "stamp_tool";
import { useGalleryStore } from "@/stores/useGalleryStore";
import {
  deleteStoredProjectHandle,
  loadStoredProjectHandles,
  loadStoredProjects,
  resetHandleStoreForTests,
  storeProjectHandle,
} from "./handleStore";
import {
  beginProjectFileSave,
  forgetProjectFile,
  observeLeavingProjectDocument,
  observeProjectDocument,
  projectFileChanged,
  projectFileRemembered,
  projectFileSaved as landed,
  projectMarkOf,
  resetProjectFilesForTests,
  useProjectFileStore,
  type ProjectMark,
} from "./projectFile";
import type { ProjectFileHandle } from "./saveTarget";

const engine = {};
/** A save that ran with nothing happening meanwhile. */
const projectFileSaved = (id: string, name: string, inPlace: boolean, m: ProjectMark | null) =>
  landed(beginProjectFileSave(id, m), name, inPlace);
const file = (id: string) => useProjectFileStore.getState().files[id];
const settle = () => new Promise((r) => setTimeout(r, 20));

/** The photo `id` is loaded and on screen, at load `documentRevision`. */
function onPhoto(id: string, documentRevision = 1) {
  useGalleryStore.setState({ activePhotoId: id, documentPhotoId: id, documentRevision });
}
const mark = (over: Partial<ProjectMark> = {}): ProjectMark => ({
  tool: engine,
  documentRevision: useGalleryStore.getState().documentRevision,
  editRevision: 10,
  layerRevision: 0,
  ...over,
});

beforeEach(async () => {
  resetProjectFilesForTests();
  resetHandleStoreForTests();
  for (const id of (await loadStoredProjectHandles()).keys()) await deleteStoredProjectHandle(id);
  onPhoto("A");
});
afterEach(() => resetProjectFilesForTests());

describe("projectFile", () => {
  it("a save reads saved, and any change after it reads edited", () => {
    projectFileSaved("A", "Card.ihorse", true, mark());
    expect(file("A")).toEqual({ name: "Card.ihorse", inPlace: true, edited: false });
    observeProjectDocument("A", mark());
    expect(file("A").edited, "nothing moved").toBe(false);
    observeProjectDocument("A", mark({ editRevision: 11 }));
    expect(file("A").edited, "an edit").toBe(true);
  });

  it("a layer change with no undo step counts (visibility, opacity, a rename)", () => {
    projectFileSaved("A", "Card.ihorse", true, mark());
    observeProjectDocument("A", mark({ layerRevision: 1 }));
    expect(file("A").edited).toBe(true);
  });

  it("stays edited when Undo comes back to the saved state", () => {
    projectFileSaved("A", "Card.ihorse", true, mark({ editRevision: 10 }));
    observeProjectDocument("A", mark({ editRevision: 11 }));
    observeProjectDocument("A", mark({ editRevision: 10 }));
    expect(file("A").edited).toBe(true);
  });

  it("a new load of a saved photo stays saved, and counts from there", () => {
    projectFileSaved("A", "Card.ihorse", true, mark({ editRevision: 10 }));
    onPhoto("A", 2); // switched away and back: a new load, its own revisions
    observeProjectDocument("A", mark({ editRevision: 3 }));
    expect(file("A").edited, "revisions of another load say nothing").toBe(false);
    observeProjectDocument("A", mark({ editRevision: 4 }));
    expect(file("A").edited).toBe(true);
  });

  it("a new engine is a new load too", () => {
    projectFileSaved("A", "Card.ihorse", true, mark());
    observeProjectDocument("A", mark({ tool: {}, editRevision: 99 }));
    expect(file("A").edited).toBe(false);
  });

  it("looks at nothing while a switch is in flight, or with a read from before the load", () => {
    projectFileSaved("A", "Card.ihorse", true, mark());
    useGalleryStore.setState({ activePhotoId: "B" }); // asked for B; the engine may hold it already
    observeProjectDocument("A", mark({ editRevision: 50 }));
    expect(file("A").edited, "mid-switch").toBe(false);
    onPhoto("A", 1);
    observeProjectDocument("A", mark({ documentRevision: 0, editRevision: 50 }));
    expect(file("A").edited, "a stale read").toBe(false);
  });

  it("an older wasm that can't say reads edited at once", async () => {
    projectFileSaved("A", "Card.ihorse", false, null);
    expect(file("A").edited).toBe(true);
    expect(await projectMarkOf({} as ImageHorseTool)).toBeNull();
    // Nor does an open whose engine read failed.
    landed(beginProjectFileSave("B", null), "Other.ihorse", true);
    expect(file("B").edited).toBe(true);
  });

  it("an edit seen while the save ran reads edited when it lands (review of #804)", () => {
    const save = beginProjectFileSave("A", mark({ editRevision: 10 }));
    observeProjectDocument("A", mark({ editRevision: 11 })); // during the build
    landed(save, "Card.ihorse", true);
    expect(file("A").edited).toBe(true);
  });

  it("an edit while a save into a file that already read edited still counts", () => {
    projectFileSaved("A", "Card.ihorse", true, mark({ editRevision: 10 }));
    observeProjectDocument("A", mark({ editRevision: 11 }));
    const save = beginProjectFileSave("A", mark({ editRevision: 11 }));
    observeProjectDocument("A", mark({ editRevision: 12 }));
    landed(save, "Card.ihorse", true);
    expect(file("A").edited).toBe(true);
  });

  it("a look during the save at another load of the photo doesn't count", () => {
    const save = beginProjectFileSave("A", mark({ editRevision: 10 }));
    onPhoto("A", 2); // switched away and back: a new load counts from its own start
    observeProjectDocument("A", mark({ documentRevision: 2, editRevision: 3 }));
    landed(save, "Card.ihorse", true);
    expect(file("A").edited).toBe(false);
  });

  it("an edit on a later load, while the save still runs, counts (review of #804)", () => {
    const save = beginProjectFileSave("A", mark({ editRevision: 10 }));
    onPhoto("A", 2); // switched away and back before the write finished
    observeProjectDocument("A", mark({ documentRevision: 2, editRevision: 3 })); // its start
    observeProjectDocument("A", mark({ documentRevision: 2, editRevision: 4 })); // an edit on it
    landed(save, "Card.ihorse", true);
    expect(file("A").edited).toBe(true);
  });

  it("an older look that lands after the save's mark doesn't count (review of #804)", () => {
    const save = beginProjectFileSave("A", mark({ editRevision: 10, layerRevision: 4 }));
    observeProjectDocument("A", mark({ editRevision: 9, layerRevision: 3 }));
    landed(save, "Card.ihorse", true);
    expect(file("A").edited).toBe(false);
  });

  it("a look during the save at the state it saved doesn't count", () => {
    const save = beginProjectFileSave("A", mark({ editRevision: 10 }));
    observeProjectDocument("A", mark({ editRevision: 10 }));
    landed(save, "Card.ihorse", true);
    expect(file("A").edited).toBe(false);
  });

  it("content replaced outside its history (an AI result) reads edited, during a save too", () => {
    projectFileSaved("A", "Card.ihorse", true, mark());
    projectFileChanged("A");
    expect(file("A").edited).toBe(true);
    const save = beginProjectFileSave("B", mark());
    projectFileChanged("B");
    landed(save, "Other.ihorse", true);
    expect(file("B").edited).toBe(true);
  });

  it("the last look at a photo a switch is leaving counts, though the selection has moved", () => {
    projectFileSaved("A", "Card.ihorse", true, mark());
    useGalleryStore.setState({ activePhotoId: "B" }); // the switch has begun; the engine still holds A
    observeLeavingProjectDocument("A", mark({ editRevision: 11 })); // an adjustment baked on the way out
    expect(file("A").edited).toBe(true);
  });

  it("but not once the engine holds another photo, or from before a load", () => {
    projectFileSaved("A", "Card.ihorse", true, mark());
    useGalleryStore.setState({ activePhotoId: "B", documentPhotoId: "B" });
    observeLeavingProjectDocument("A", mark({ editRevision: 11 }));
    onPhoto("A", 1);
    observeLeavingProjectDocument("A", mark({ documentRevision: 0, editRevision: 11 }));
    expect(file("A").edited).toBe(false);
  });

  it("reads the engine itself, with the gallery's counters", async () => {
    useGalleryStore.setState({ layerRevision: 4 });
    const tool = { oplog_edit_revision: async () => 12 } as unknown as ImageHorseTool;
    expect(await projectMarkOf(tool)).toEqual({ tool, documentRevision: 1, editRevision: 12, layerRevision: 4 });
  });

  it("a stored file reads as it was stored; one stored before Night 6 reads edited", () => {
    projectFileRemembered("A", "Card.ihorse", false);
    projectFileRemembered("B", "Old.ihorse", undefined);
    expect(file("A").edited).toBe(false);
    expect(file("B").edited, "not known").toBe(true);
  });

  it("a file this page gave the photo wins over the stored one", () => {
    projectFileSaved("A", "New.ihorse", true, mark());
    projectFileRemembered("A", "Old.ihorse", true);
    expect(file("A")).toEqual({ name: "New.ihorse", inPlace: true, edited: false });
  });

  it("forgets a photo's file", () => {
    projectFileSaved("A", "Card.ihorse", true, mark());
    forgetProjectFile("A");
    expect(file("A")).toBeUndefined();
  });

  it("keeps edited on the stored row, so a reload reads it, and a save clears it", async () => {
    await storeProjectHandle("A", { kind: "file", name: "Card.ihorse" } as unknown as ProjectFileHandle);
    projectFileSaved("A", "Card.ihorse", true, mark());
    observeProjectDocument("A", mark({ editRevision: 11 }));
    await settle();
    expect((await loadStoredProjects()).get("A")?.edited).toBe(true);
    projectFileSaved("A", "Card.ihorse", true, mark({ editRevision: 11 }));
    await settle();
    expect((await loadStoredProjects()).get("A")?.edited).toBe(false);
  });

  it("a failed write of edited removes the stored row, so a reload can't read saved", async () => {
    await storeProjectHandle("A", { kind: "file", name: "Card.ihorse" } as unknown as ProjectFileHandle);
    projectFileSaved("A", "Card.ihorse", true, mark());
    await settle();
    const put = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementationOnce(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    observeProjectDocument("A", mark({ editRevision: 11 }));
    await settle();
    put.mockRestore();
    expect((await loadStoredProjects()).has("A")).toBe(false);
  });

  it("a download is noted in memory only", async () => {
    projectFileSaved("A", "Card.ihorse", false, mark());
    observeProjectDocument("A", mark({ editRevision: 11 }));
    await settle();
    expect(file("A")).toEqual({ name: "Card.ihorse", inPlace: false, edited: true });
    expect((await loadStoredProjects()).has("A")).toBe(false);
  });
});
