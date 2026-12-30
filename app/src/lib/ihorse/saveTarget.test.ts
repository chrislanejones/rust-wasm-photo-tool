// The file half of save in place (Night 4, ADR-117 §6), with fake handles: when
// the browser can write files, how the page asks to, and that a failed write
// leaves the old file alone.
import { describe, expect, it, vi } from "vitest";
import { IHORSE_EXTENSION, IHORSE_MIMETYPE } from "./format";
import {
  canSaveInPlace,
  ensureWritable,
  isMissingFile,
  isUserCancel,
  pickSaveTarget,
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
