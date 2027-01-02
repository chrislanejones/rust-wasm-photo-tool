// Recent projects (Night 8, ADR-117 §9): what goes on the list, what a reload
// keeps, and what a click does with an entry.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
import { toast } from "sonner";
import { usePaletteActionsStore, type ProjectActions } from "@/features/commandPalette/paletteActions";
import { useGalleryStore } from "@/stores/useGalleryStore";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import { takeFileHandle } from "./fileHandles";
import { resetHandleStoreForTests } from "./handleStore";
import {
  MAX_RECENT_PROJECTS,
  clearRecentProjects,
  loadRecentProjects,
  noteRecentProject,
  openRecentProject,
  removeRecentProject,
  resetRecentProjectsForTests,
  useRecentProjectsStore,
} from "./recentProjects";
import { forgetAllProjectHandles, rememberProjectHandle, type ProjectFileHandle } from "./saveTarget";

const list = () => useRecentProjectsStore.getState().list;
const names = () => list().map((e) => e.name);

/** A handle IndexedDB can store: plain data, as a real one clones. It has
 *  none of the methods, which is enough for what the list keeps. */
const stored = (name: string) => ({ kind: "file", name }) as unknown as ProjectFileHandle;

/** A handle that works: same-entry by identity of `file`, a permission that
 *  starts as `permission`, and `disk` as what getFile reads. */
function liveHandle(name: string, opts: { permission?: PermissionState; gone?: boolean; entry?: object } = {}) {
  let permission = opts.permission ?? "granted";
  const entry = opts.entry ?? {};
  const disk = new File(["PK"], name, { lastModified: 42 });
  const handle = {
    kind: "file" as const,
    name,
    entry,
    getFile: vi.fn(async () => {
      if (opts.gone) throw new DOMException("gone", "NotFoundError");
      return disk;
    }),
    createWritable: vi.fn(),
    queryPermission: vi.fn(async () => permission),
    requestPermission: vi.fn(async () => {
      permission = opts.permission === "denied" ? "denied" : "granted";
      return permission;
    }),
    isSameEntry: async (other: ProjectFileHandle) => (other as unknown as { entry?: object }).entry === entry,
  };
  return { handle: handle as ProjectFileHandle & typeof handle, disk };
}

function project(): ProjectActions & { openFile: ReturnType<typeof vi.fn>; show: ReturnType<typeof vi.fn> } {
  const p = {
    save: vi.fn(),
    saveAs: vi.fn(),
    open: vi.fn(),
    savePsd: vi.fn(),
    openPsd: vi.fn(),
    openFile: vi.fn(async () => undefined as unknown),
    show: vi.fn(),
  };
  usePaletteActionsStore.setState({ project: p });
  return p;
}

async function freshPage(): Promise<void> {
  resetRecentProjectsForTests();
  forgetAllProjectHandles();
  resetHandleStoreForTests();
}

beforeEach(async () => {
  await freshPage();
  await clearRecentProjects();
  await freshPage();
  useGalleryStore.setState({ photos: [] });
  vi.mocked(toast.error).mockClear();
  vi.mocked(toast.info).mockClear();
});

afterEach(() => usePaletteActionsStore.setState({ project: null }));

describe("what goes on the list", () => {
  it("newest first; the same file moves up and keeps its id", async () => {
    const a = liveHandle("A.ihorse");
    const b = liveHandle("B.ihorse");
    await noteRecentProject(a.handle);
    await noteRecentProject(b.handle);
    expect(names()).toEqual(["B.ihorse", "A.ihorse"]);
    const idA = list()[1].id;
    // Another handle to the same file, as the save picker gives for it.
    const again = liveHandle("A.ihorse", { entry: a.handle.entry });
    await noteRecentProject(again.handle);
    expect(names()).toEqual(["A.ihorse", "B.ihorse"]);
    expect(list()[0].id).toBe(idA);
    expect(list()[0].handle).toBe(again.handle);
  });

  it(`keeps the ${MAX_RECENT_PROJECTS} newest`, async () => {
    for (let i = 0; i <= MAX_RECENT_PROJECTS; i += 1) await noteRecentProject(liveHandle(`P${i}.ihorse`).handle);
    expect(list()).toHaveLength(MAX_RECENT_PROJECTS);
    expect(names()[0]).toBe(`P${MAX_RECENT_PROJECTS}.ihorse`);
    expect(names()).not.toContain("P0.ihorse");
  });

  it("two files with one name are two entries", async () => {
    await noteRecentProject(liveHandle("Card.ihorse").handle);
    await noteRecentProject(liveHandle("Card.ihorse").handle);
    expect(names()).toEqual(["Card.ihorse", "Card.ihorse"]);
  });
});

describe("across a reload", () => {
  it("keeps the list, newest first, and what was removed stays removed", async () => {
    // All within one millisecond: the order still comes back as noted.
    const now = vi.spyOn(Date, "now").mockReturnValue(1_000);
    await noteRecentProject(stored("Old.ihorse"));
    await noteRecentProject(stored("Mid.ihorse"));
    await noteRecentProject(stored("New.ihorse"));
    await removeRecentProject(list().find((e) => e.name === "Mid.ihorse")!.id);
    now.mockRestore();
    await freshPage();
    await loadRecentProjects();
    expect(names()).toEqual(["New.ihorse", "Old.ihorse"]);
  });

  it(`an entry pushed past ${MAX_RECENT_PROJECTS} doesn't come back after a reload`, async () => {
    for (let i = 0; i <= MAX_RECENT_PROJECTS; i += 1) await noteRecentProject(stored(`P${i}.ihorse`));
    await freshPage();
    await loadRecentProjects();
    expect(list()).toHaveLength(MAX_RECENT_PROJECTS);
    expect(names()).not.toContain("P0.ihorse");
    // And it is gone from the store, not only cut from the list it shows:
    // with two entries removed there is room, and it still doesn't come back.
    await removeRecentProject(list()[0].id);
    await removeRecentProject(list()[0].id);
    await freshPage();
    await loadRecentProjects();
    expect(names()).not.toContain("P0.ihorse");
  });

  it("one noted before the stored list is read stays first", async () => {
    await noteRecentProject(stored("Stored.ihorse"));
    await freshPage();
    void noteRecentProject(stored("Just now.ihorse"));
    await loadRecentProjects();
    await noteRecentProject(stored("Later.ihorse"));
    expect(names()).toEqual(["Later.ihorse", "Just now.ihorse", "Stored.ihorse"]);
  });

  it("Clear list empties it for good", async () => {
    await noteRecentProject(stored("A.ihorse"));
    await clearRecentProjects();
    expect(list()).toEqual([]);
    await freshPage();
    await loadRecentProjects();
    expect(list()).toEqual([]);
  });
});

describe("opening an entry", () => {
  it("asks once for the file, then opens it through the add funnel with its handle", async () => {
    const p = project();
    const { handle, disk } = liveHandle("Card.ihorse", { permission: "prompt" });
    await noteRecentProject(handle);
    expect(await openRecentProject(list()[0].id)).toBe(true);
    expect(handle.requestPermission).toHaveBeenCalledWith({ mode: "readwrite" });
    expect(p.openFile).toHaveBeenCalledWith(disk);
    // The photo it becomes saves back into this file (open.ts takes it).
    expect(await takeFileHandle(disk)).toBe(handle);
  });

  it("a refused prompt opens nothing and says so", async () => {
    const p = project();
    const { handle } = liveHandle("Card.ihorse", { permission: "denied" });
    await noteRecentProject(handle);
    expect(await openRecentProject(list()[0].id)).toBe(false);
    expect(handle.getFile).not.toHaveBeenCalled();
    expect(p.openFile).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith("Image Horse wasn't allowed to open Card.ihorse.");
  });

  it("a file that is gone leaves the list", async () => {
    const p = project();
    await noteRecentProject(liveHandle("Kept.ihorse").handle);
    await noteRecentProject(liveHandle("Gone.ihorse", { gone: true }).handle);
    expect(await openRecentProject(list()[0].id)).toBe(false);
    expect(p.openFile).not.toHaveBeenCalled();
    expect(names()).toEqual(["Kept.ihorse"]);
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("Couldn't find Gone.ihorse any more"));
  });

  it("a file a photo already saves to shows that photo, and opens no second copy", async () => {
    const p = project();
    const { handle } = liveHandle("Card.ihorse", { permission: "prompt" });
    const photo = { id: "p1", name: "Card" } as PhotoEntry;
    useGalleryStore.setState({ photos: [{ id: "p0", name: "Other" } as PhotoEntry, photo] });
    rememberProjectHandle("p1", liveHandle("Card.ihorse", { entry: handle.entry }).handle);
    await noteRecentProject(handle);
    expect(await openRecentProject(list()[0].id)).toBe(true);
    expect(p.show).toHaveBeenCalledWith(photo);
    expect(p.openFile).not.toHaveBeenCalled();
    expect(handle.requestPermission).not.toHaveBeenCalled();
    expect(toast.info).toHaveBeenCalledWith("Card.ihorse is already open. Here it is.");
  });

  it("a second click while the first is still opening opens nothing more, and the entry opens again once it finishes, either way", async () => {
    const p = project();
    let finish: (ok: boolean) => void = () => {};
    p.openFile.mockImplementation(
      () => new Promise((resolve, reject) => (finish = (ok) => (ok ? resolve(undefined) : reject(new Error("no"))))),
    );
    const { handle } = liveHandle("Card.ihorse");
    await noteRecentProject(handle);
    const id = list()[0].id;
    // True at once, so the New dialog can close while the project loads.
    expect(await openRecentProject(id)).toBe(true);
    expect(await openRecentProject(id)).toBe(false);
    expect(p.openFile).toHaveBeenCalledTimes(1);

    finish(false); // a failed open frees the entry too
    await vi.waitFor(async () => expect(await openRecentProject(id)).toBe(true));
    expect(p.openFile).toHaveBeenCalledTimes(2);
    finish(true);
    await vi.waitFor(async () => expect(await openRecentProject(id)).toBe(true));
    expect(p.openFile).toHaveBeenCalledTimes(3);
  });

  it("a click that fails before the add (a refused prompt) frees the entry at once", async () => {
    project();
    const { handle } = liveHandle("Card.ihorse", { permission: "denied" });
    await noteRecentProject(handle);
    const id = list()[0].id;
    expect(await openRecentProject(id)).toBe(false);
    expect(await openRecentProject(id)).toBe(false);
    expect(handle.requestPermission).toHaveBeenCalledTimes(2);
  });

  it("does nothing before the editor has registered its actions", async () => {
    const { handle } = liveHandle("Card.ihorse");
    await noteRecentProject(handle);
    expect(await openRecentProject(list()[0].id)).toBe(false);
    expect(handle.getFile).not.toHaveBeenCalled();
  });
});
