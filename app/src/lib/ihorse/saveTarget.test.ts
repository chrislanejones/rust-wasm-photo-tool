// The file half of save in place (Night 4, ADR-117 §6), with fake handles: when
// the browser can write files, how the page asks to, and that a failed write
// leaves the old file alone.
import { describe, expect, it, vi } from "vitest";
import { IHORSE_EXTENSION, IHORSE_MIMETYPE } from "./format";
import { loadStoredProjectHandles, resetHandleStoreForTests, storeProjectHandle } from "./handleStore";
import {
  canOpenWithHandle,
  canSaveInPlace,
  ensureWritable,
  forgetAllProjectHandles,
  forgetProjectHandle,
  isMissingFile,
  isUserCancel,
  loadRememberedProjectHandles,
  pickOpenTarget,
  pickSaveTarget,
  projectHandleFor,
  projectHandlesSettled,
  projectStampFor,
  rememberProjectHandle,
  writeToHandle,
  type ProjectFileHandle,
} from "./saveTarget";

function fakeWindow(over: Record<string, unknown> = {}): Window {
  const w: Record<string, unknown> = { isSecureContext: true, showSaveFilePicker: vi.fn(), ...over };
  if (!("self" in over)) w.self = w;
  if (!("top" in over)) w.top = w;
  return w as unknown as Window;
}

function fakeHandle(over: Partial<ProjectFileHandle> = {}) {
  const writable = { write: vi.fn(async () => {}), close: vi.fn(async () => {}), abort: vi.fn(async () => {}) };
  const handle: ProjectFileHandle = {
    kind: "file",
    name: "trip.ihorse",
    getFile: async () => new File(["x"], "trip.ihorse"),
    createWritable: vi.fn(async () => writable),
    ...over,
  };
  return { handle, writable };
}

describe("canSaveInPlace", () => {
  it("is true on a secure, top-level page with the save picker", () => {
    expect(canSaveInPlace(fakeWindow())).toBe(true);
  });
  it("is false without the picker (Firefox, Safari, phones)", () => {
    expect(canSaveInPlace(fakeWindow({ showSaveFilePicker: undefined }))).toBe(false);
  });
  it("is false on a page that isn't secure", () => {
    expect(canSaveInPlace(fakeWindow({ isSecureContext: false }))).toBe(false);
  });
  it("is false in a frame, where the picker throws", () => {
    expect(canSaveInPlace(fakeWindow({ top: {} }))).toBe(false);
    const crossOrigin = fakeWindow();
    Object.defineProperty(crossOrigin, "top", { get: () => { throw new DOMException("blocked", "SecurityError"); } });
    expect(canSaveInPlace(crossOrigin)).toBe(false);
  });
});

describe("pickSaveTarget", () => {
  it("asks for a .ihorse with the suggested name, starting where the last one went", async () => {
    const { handle } = fakeHandle();
    const picker = vi.fn(async () => handle);
    const known = fakeHandle({ name: "old.ihorse" }).handle;
    await expect(pickSaveTarget("trip.ihorse", known, fakeWindow({ showSaveFilePicker: picker }))).resolves.toBe(handle);
    expect(picker).toHaveBeenCalledWith({
      suggestedName: "trip.ihorse",
      id: "ihorse-project",
      startIn: known,
      types: [{ description: "Image Horse project", accept: { [IHORSE_MIMETYPE]: [IHORSE_EXTENSION] } }],
    });
  });
  it("says null when the person closes the picker", async () => {
    const picker = vi.fn(async () => { throw new DOMException("closed", "AbortError"); });
    await expect(pickSaveTarget("a.ihorse", undefined, fakeWindow({ showSaveFilePicker: picker }))).resolves.toBeNull();
  });
  it("lets any other failure through", async () => {
    const picker = vi.fn(async () => { throw new DOMException("no", "SecurityError"); });
    await expect(pickSaveTarget("a.ihorse", undefined, fakeWindow({ showSaveFilePicker: picker }))).rejects.toThrow("no");
  });
});

describe("ensureWritable", () => {
  it("asks nothing when the page may already write", async () => {
    const requestPermission = vi.fn(async () => "granted" as const);
    const { handle } = fakeHandle({ queryPermission: async () => "granted", requestPermission });
    await expect(ensureWritable(handle)).resolves.toBe(true);
    expect(requestPermission).not.toHaveBeenCalled();
  });
  it("asks once for a file that came from opening it", async () => {
    const requestPermission = vi.fn(async () => "granted" as const);
    const { handle } = fakeHandle({ queryPermission: async () => "prompt", requestPermission });
    await expect(ensureWritable(handle)).resolves.toBe(true);
    expect(requestPermission).toHaveBeenCalledWith({ mode: "readwrite" });
  });
  it("is false when the person says no", async () => {
    const { handle } = fakeHandle({ queryPermission: async () => "prompt", requestPermission: async () => "denied" });
    await expect(ensureWritable(handle)).resolves.toBe(false);
  });
  it("is true for a handle with no permission calls (the picker's own)", async () => {
    await expect(ensureWritable(fakeHandle().handle)).resolves.toBe(true);
  });
});

describe("writeToHandle", () => {
  it("writes the blob and closes, which swaps the new file in", async () => {
    const { handle, writable } = fakeHandle();
    const blob = new Blob(["project"]);
    await writeToHandle(handle, blob);
    expect(writable.write).toHaveBeenCalledWith(blob);
    expect(writable.close).toHaveBeenCalledTimes(1);
    expect(writable.abort).not.toHaveBeenCalled();
  });
  it("aborts on a failed write, so the old file stays as it was", async () => {
    const { handle, writable } = fakeHandle();
    writable.write.mockRejectedValueOnce(new DOMException("disk full", "QuotaExceededError"));
    await expect(writeToHandle(handle, new Blob(["x"]))).rejects.toThrow("disk full");
    expect(writable.abort).toHaveBeenCalledTimes(1);
    expect(writable.close).not.toHaveBeenCalled();
  });
});

describe("which failures mean what", () => {
  it("AbortError is the person cancelling; NotFoundError is a file that's gone", () => {
    expect(isUserCancel(new DOMException("", "AbortError"))).toBe(true);
    expect(isUserCancel(new Error("AbortError"))).toBe(false);
    expect(isMissingFile(new DOMException("", "NotFoundError"))).toBe(true);
    expect(isMissingFile(new DOMException("", "AbortError"))).toBe(false);
  });
});

describe("canOpenWithHandle and pickOpenTarget (Night 5)", () => {
  it("needs both pickers: the open one gives the file, the save one writes it back", () => {
    expect(canOpenWithHandle(fakeWindow({ showOpenFilePicker: vi.fn() }))).toBe(true);
    expect(canOpenWithHandle(fakeWindow())).toBe(false);
    expect(canOpenWithHandle(fakeWindow({ showOpenFilePicker: vi.fn(), showSaveFilePicker: undefined }))).toBe(false);
  });
  it("asks for one .ihorse, in the same folder as the save picker", async () => {
    const { handle } = fakeHandle();
    const picker = vi.fn(async () => [handle]);
    await expect(pickOpenTarget(fakeWindow({ showOpenFilePicker: picker }))).resolves.toBe(handle);
    expect(picker).toHaveBeenCalledWith({
      id: "ihorse-project",
      multiple: false,
      types: [{ description: "Image Horse project", accept: { [IHORSE_MIMETYPE]: [IHORSE_EXTENSION] } }],
    });
  });
  it("says null when the person closes it, and lets any other failure through", async () => {
    const cancel = vi.fn(async () => { throw new DOMException("closed", "AbortError"); });
    await expect(pickOpenTarget(fakeWindow({ showOpenFilePicker: cancel }))).resolves.toBeNull();
    const fail = vi.fn(async () => { throw new DOMException("no", "SecurityError"); });
    await expect(pickOpenTarget(fakeWindow({ showOpenFilePicker: fail }))).rejects.toThrow("no");
  });
});

describe("which file each photo saves to, across a reload (Night 5)", () => {
  /** Structured-clones like a real handle, so the fake IndexedDB keeps it. */
  const stored = (name: string) => ({ kind: "file", name }) as unknown as ProjectFileHandle;
  const settle = () => new Promise((r) => setTimeout(r, 20));

  async function freshPage() {
    forgetAllProjectHandles();
    resetHandleStoreForTests();
  }

  it("loads the stored pairs once, and a pair set since the page opened wins", async () => {
    await freshPage();
    for (const id of (await loadStoredProjectHandles()).keys()) forgetProjectHandle(id);
    await settle();
    await storeProjectHandle("p1", stored("Kept.ihorse"));
    await storeProjectHandle("p2", stored("Stale.ihorse"));
    await freshPage();
    const fresh = fakeHandle({ name: "Fresh.ihorse" }).handle;
    rememberProjectHandle("p2", fresh); // saved before the store was read
    await loadRememberedProjectHandles();
    expect(projectHandleFor("p1")?.name).toBe("Kept.ihorse");
    expect(projectHandleFor("p2")).toBe(fresh);
  });

  it("keeps what the file was like across a reload; a pair from before Night 7 has nothing (ADR-117 §8)", async () => {
    await freshPage();
    for (const id of (await loadStoredProjectHandles()).keys()) forgetProjectHandle(id);
    await settle();
    rememberProjectHandle("p1", stored("Card.ihorse"), { lastModified: 1234, size: 99 });
    await storeProjectHandle("p2", stored("Old.ihorse")); // as Night 5 and 6 stored it
    await settle();
    await freshPage();
    await loadRememberedProjectHandles();
    expect(projectStampFor("p1")).toEqual({ lastModified: 1234, size: 99 });
    expect(projectStampFor("p2")).toBeUndefined();
    forgetProjectHandle("p1");
    expect(projectStampFor("p1")).toBeUndefined();
  });

  it("writes a remembered file to the store, and deletes a forgotten one", async () => {
    await freshPage();
    rememberProjectHandle("p3", stored("Trip.ihorse"));
    await settle();
    expect((await loadStoredProjectHandles()).get("p3")?.name).toBe("Trip.ihorse");
    forgetProjectHandle("p3");
    await settle();
    expect((await loadStoredProjectHandles()).has("p3")).toBe(false);
    expect(projectHandleFor("p3")).toBeUndefined();
  });

  it("one file, one photo: saving photo B into photo A's file takes it off A", async () => {
    await freshPage();
    const a = fakeHandle({ name: "Same.ihorse" }).handle;
    const b = fakeHandle({ name: "Same.ihorse", isSameEntry: async (o) => o === a }).handle;
    const other = fakeHandle({ name: "Other.ihorse" }).handle;
    rememberProjectHandle("A", a);
    rememberProjectHandle("C", other);
    rememberProjectHandle("B", b);
    await settle();
    expect(projectHandleFor("A")).toBeUndefined();
    expect(projectHandleFor("B")).toBe(b);
    expect(projectHandleFor("C")).toBe(other);
  });
});

describe("one file, one photo, when things finish out of order (review of #786)", () => {
  const stored = (name: string) => ({ kind: "file", name }) as unknown as ProjectFileHandle;
  const settle = () => new Promise((r) => setTimeout(r, 20));

  it("a stored pair read late is checked too: the newer claim keeps the file", async () => {
    forgetAllProjectHandles();
    resetHandleStoreForTests();
    for (const id of (await loadStoredProjectHandles()).keys()) forgetProjectHandle(id);
    await settle();
    await storeProjectHandle("A", stored("Same.ihorse"));
    forgetAllProjectHandles(); // a new page: the stored pairs are not read yet
    resetHandleStoreForTests();
    const b = fakeHandle({ name: "Same.ihorse", isSameEntry: async (o) => o.name === "Same.ihorse" }).handle;
    rememberProjectHandle("B", b); // before anything read the stored pairs
    await projectHandlesSettled(); // what a save waits for
    expect(projectHandleFor("A"), "A's next save asks where").toBeUndefined();
    expect(projectHandleFor("B")).toBe(b);
  });

  it("two claims made before the stored pairs are read: the later one keeps the file", async () => {
    forgetAllProjectHandles(); // the stored pairs are not read yet
    resetHandleStoreForTests();
    const same = async (o: { name: string }) => o.name === "F.ihorse";
    const a = fakeHandle({ name: "F.ihorse", isSameEntry: same }).handle;
    const b = fakeHandle({ name: "F.ihorse", isSameEntry: same }).handle;
    rememberProjectHandle("A", a);
    rememberProjectHandle("B", b);
    await projectHandlesSettled();
    expect(projectHandleFor("B"), "B claimed it last").toBe(b);
    expect(projectHandleFor("A"), "A's next save asks where").toBeUndefined();
  });

  it("a save waits for a running check, so it can't write into a file just claimed", async () => {
    forgetAllProjectHandles();
    let answer!: (same: boolean) => void;
    const a = fakeHandle({ name: "Same.ihorse" }).handle;
    const b = fakeHandle({ name: "Same.ihorse", isSameEntry: () => new Promise<boolean>((r) => (answer = r)) }).handle;
    rememberProjectHandle("A", a);
    rememberProjectHandle("B", b);
    let settled = false;
    const waiting = projectHandlesSettled().then(() => (settled = true));
    await settle();
    expect(settled, "still checking").toBe(false);
    answer(true);
    await waiting;
    expect(projectHandleFor("A")).toBeUndefined();
  });

  it("an old comparison that finishes late doesn't drop a photo that has saved again since", async () => {
    forgetAllProjectHandles();
    let bAnswer!: (same: boolean) => void;
    const a = fakeHandle({ name: "F.ihorse", isSameEntry: async () => true }).handle;
    const b = fakeHandle({ name: "F.ihorse", isSameEntry: () => new Promise<boolean>((r) => (bAnswer = r)) }).handle;
    rememberProjectHandle("A", a);
    await projectHandlesSettled();
    rememberProjectHandle("B", b); // B claims F; its check is slow
    await settle();
    rememberProjectHandle("A", a); // A saves into F again: the newer claim
    await settle();
    expect(projectHandleFor("B"), "A's newer claim took F off B").toBeUndefined();
    bAnswer(true); // B's old comparison finishes last
    await projectHandlesSettled();
    expect(projectHandleFor("A"), "A keeps F").toBe(a);
  });
});

