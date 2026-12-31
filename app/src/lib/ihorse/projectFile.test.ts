// Which .ihorse file each photo is in, and whether it has changed since
// (Night 6, ADR-117 §7). The rule to hold: never a false "saved".
import { afterEach, beforeEach, describe, expect, it } from "vitest";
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
  forgetProjectFile,
  observeProjectDocument,
  projectFileRemembered,
  projectFileSaved,
  projectMarkOf,
  resetProjectFilesForTests,
  useProjectFileStore,
  type ProjectMark,
} from "./projectFile";
import type { ProjectFileHandle } from "./saveTarget";

const engine = {};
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
  });

  it("an open whose photo isn't loaded yet takes its baseline from the next look", () => {
    projectFileSaved("A", "Card.ihorse", true, undefined);
    expect(file("A").edited).toBe(false);
    observeProjectDocument("A", mark({ editRevision: 7 }));
    expect(file("A").edited).toBe(false);
    observeProjectDocument("A", mark({ editRevision: 8 }));
    expect(file("A").edited).toBe(true);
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

  it("a download is noted in memory only", async () => {
    projectFileSaved("A", "Card.ihorse", false, mark());
    observeProjectDocument("A", mark({ editRevision: 11 }));
    await settle();
    expect(file("A")).toEqual({ name: "Card.ihorse", inPlace: false, edited: true });
    expect((await loadStoredProjects()).has("A")).toBe(false);
  });
});
