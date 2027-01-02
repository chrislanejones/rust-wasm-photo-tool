// An open's own save can wait (restoreOpenedPhoto's turn ends with it). The
// file holds the project as restored, so an edit made while that save waits
// must read edited when the open lands (Night 6, CodeRabbit on #804).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ImageHorseTool } from "stamp_tool";
import { useGalleryStore } from "@/stores/useGalleryStore";

let hold: Promise<void> = Promise.resolve();
let saveFails = false;
vi.mock("@/lib/layered/importAsNewPhoto", () => ({
  // The real turn: restore, then the open's save, which is held here.
  restoreOpenedPhoto: async (_id: string, toolRef: { current: ImageHorseTool }, restore: (t: ImageHorseTool) => Promise<unknown>) => {
    const tool = toolRef.current;
    const value = await restore(tool);
    await hold;
    if (saveFails) throw new Error("archive write failed");
    return { tool, value, saved: true };
  },
  settleOpenedSave: () => {},
  stillOnOpenedPhoto: () => true,
}));
vi.mock("@/lib/restoreLayerStack", () => ({ restoreLayerStack: async () => {} }));
vi.mock("./read", () => ({
  readIhorse: async () => ({
    manifest: { name: "Card", width: 1, height: 1, activeLayer: 0, layers: [] },
    mergedPng: async () => new Uint8Array([1]),
  }),
}));
vi.mock("./fileHandles", () => ({
  takeFileHandle: async () => ({ kind: "file", name: "Card.ihorse" }),
}));
const remembered: unknown[][] = [];
vi.mock("./saveTarget", () => ({
  rememberProjectHandle: (...a: unknown[]) => remembered.push(a),
  stampOf: (f: File) => ({ lastModified: f.lastModified, size: f.size }),
}));
vi.mock("./handleStore", () => ({ setStoredProjectEdited: async () => {} }));
const noted: unknown[] = [];
vi.mock("./recentProjects", () => ({ noteRecentProject: async (h: unknown) => void noted.push(h) }));

const { openIhorseAsNewPhoto } = await import("./open");
const { observeProjectDocument, projectMarkOf, projectSavesInFlightForTests, resetProjectFilesForTests, useProjectFileStore } = await import(
  "./projectFile"
);

let revision = 10;
// `set_frame` (ADR-127) is no edit: in the engine it moves no revision.
const tool = { oplog_edit_revision: async () => revision, set_frame: () => {} } as unknown as ImageHorseTool;
const toolRef = { current: tool };
const addPhotos = async () => ({ outcomes: [{ status: "added", photoId: "P" }] }) as never;
const file = new File([new Uint8Array([1])], "Card.ihorse");

/** Opens, and returns a release for the open's save. */
function openHeld() {
  let release!: () => void;
  hold = new Promise((r) => (release = r));
  const done = openIhorseAsNewPhoto(file, toolRef, addPhotos);
  return { done, release };
}
const restored = () => new Promise((r) => setTimeout(r, 20));

describe("an open's baseline (ADR-117 §7)", () => {
  beforeEach(() => {
    revision = 10;
    saveFails = false;
    useGalleryStore.setState({
      photos: [{ id: "P" }] as never,
      activePhotoId: "P",
      documentPhotoId: "P",
      documentRevision: 1,
      layerRevision: 0,
    });
  });
  afterEach(() => resetProjectFilesForTests());

  it("an edit while the open's save waits reads edited", async () => {
    const { done, release } = openHeld();
    await restored();
    revision = 11; // an edit, seen by the session's observer
    observeProjectDocument("P", (await projectMarkOf(tool))!);
    release();
    await done;
    expect(useProjectFileStore.getState().files.P).toMatchObject({ name: "Card.ihorse", edited: true });
  });

  it("with no edit, it reads saved", async () => {
    const { done, release } = openHeld();
    await restored();
    observeProjectDocument("P", (await projectMarkOf(tool))!);
    release();
    await done;
    expect(useProjectFileStore.getState().files.P).toMatchObject({ name: "Card.ihorse", edited: false });
    expect(projectSavesInFlightForTests()).toBe(0);
    // The file as it was read, for a later save to compare with (ADR-117 §8).
    expect(remembered.at(-1)?.[2]).toEqual({ lastModified: file.lastModified, size: file.size });
    // And on Recent projects (ADR-117 §9).
    expect(noted.at(-1)).toBe(remembered.at(-1)?.[1]);
  });

  it("a failed save leaves no watch behind", async () => {
    saveFails = true;
    const { done, release } = openHeld();
    await restored();
    release();
    await expect(done).rejects.toThrow("archive write failed");
    expect(projectSavesInFlightForTests()).toBe(0);
    expect(useProjectFileStore.getState().files.P).toBeUndefined();
  });
});
