// Save in place (Night 4, ADR-117 §6): the first save asks where, later saves
// write into the same file, Save As asks again, and anywhere the browser can't
// write files a save is the version-1 download. The engine and the archive are
// mocked: this is about where the bytes go, not what they are.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const calls: string[] = [];
const writeIhorse = vi.fn();
const downloadIhorseWithToast = vi.fn(async () => true);
vi.mock("./write", () => ({ writeIhorse: (...a: unknown[]) => writeIhorse(...a) }));
vi.mock("./download", () => ({ downloadIhorseWithToast: (...a: unknown[]) => downloadIhorseWithToast(...(a as [])) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { toast } from "sonner";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { saveIhorseWithToast } from "./save";
import { forgetAllProjectHandles, projectHandleFor, rememberProjectHandle, type ProjectFileHandle } from "./saveTarget";

type Layer = { visible: boolean; opacity: number; mask?: unknown };
let layers: Layer[] = [];

function fakeHandle(name: string, over: Partial<ProjectFileHandle> = {}) {
  const written: Blob[] = [];
  const handle: ProjectFileHandle = {
    kind: "file",
    name,
    getFile: async () => new File(["x"], name),
    createWritable: async () => ({
      write: async (b: Blob) => {
        calls.push(`write ${name}`);
        written.push(b);
      },
      close: async () => {},
      abort: async () => {},
    }),
    ...over,
  };
  return { handle, written };
}

let picker: ReturnType<typeof vi.fn>;
const opts = { stampToolRef: { current: {} as never }, imageName: "Trip.jpg" };

beforeEach(() => {
  calls.length = 0;
  layers = [{ visible: true, opacity: 1 }];
  writeIhorse.mockReset();
  writeIhorse.mockImplementation(async () => {
    calls.push("build");
    return { blob: new Blob(["project"]), manifest: { layers } };
  });
  downloadIhorseWithToast.mockClear();
  vi.mocked(toast.success).mockClear();
  vi.mocked(toast.error).mockClear();
  picker = vi.fn();
  const w: Record<string, unknown> = { isSecureContext: true, showSaveFilePicker: picker };
  w.self = w;
  w.top = w;
  vi.stubGlobal("window", w);
  useGalleryStore.setState({ photos: [{ id: "p1", name: "Trip.jpg" }] as never, activePhotoId: "p1", documentPhotoId: "p1" });
});

afterEach(() => {
  forgetAllProjectHandles();
  vi.unstubAllGlobals();
});

describe("saveIhorseWithToast", () => {
  it("with nothing in the gallery, says so and writes nothing", async () => {
    useGalleryStore.setState({ photos: [], activePhotoId: null, documentPhotoId: null });
    await expect(saveIhorseWithToast(opts)).resolves.toBe(false);
    expect(toast.error).toHaveBeenCalledWith("Open or create an image first.");
    expect(picker).not.toHaveBeenCalled();
    expect(writeIhorse).not.toHaveBeenCalled();
  });

  it("downloads, as in version 1, where the browser can't write files", async () => {
    vi.stubGlobal("window", { isSecureContext: true });
    await saveIhorseWithToast(opts);
    expect(downloadIhorseWithToast).toHaveBeenCalledWith(opts);
    expect(writeIhorse).not.toHaveBeenCalled();
  });

  it("asks where the first time, THEN builds, then writes; the next save goes to the same file", async () => {
    const { handle, written } = fakeHandle("Trip.ihorse");
    picker.mockImplementation(async (o: { suggestedName: string }) => {
      calls.push(`ask ${o.suggestedName}`);
      return handle;
    });
    await expect(saveIhorseWithToast(opts)).resolves.toBe(true);
    // The picker needs the key press as its gesture; building can outlast it.
    expect(calls).toEqual(["ask Trip.ihorse", "build", "write Trip.ihorse"]);
    expect(projectHandleFor("p1")).toBe(handle);
    expect(toast.success).toHaveBeenLastCalledWith("Saved Trip.ihorse", { description: undefined, duration: undefined });

    await saveIhorseWithToast(opts);
    expect(picker).toHaveBeenCalledTimes(1);
    expect(written).toHaveLength(2);
    // The project's own name stays the photo's.
    expect(writeIhorse).toHaveBeenLastCalledWith(opts.stampToolRef.current, { name: "Trip" });
  });

  it("Save As always asks, suggesting the file it last saved to", async () => {
    const first = fakeHandle("Trip.ihorse");
    const copy = fakeHandle("Trip copy.ihorse");
    rememberProjectHandle("p1", first.handle);
    picker.mockResolvedValue(copy.handle);
    await saveIhorseWithToast({ ...opts, mode: "saveAs" });
    expect(picker).toHaveBeenCalledWith(expect.objectContaining({ suggestedName: "Trip.ihorse", startIn: first.handle }));
    expect(copy.written).toHaveLength(1);
    expect(first.written).toHaveLength(0);
    // From now on Ctrl+S writes the copy.
    expect(projectHandleFor("p1")).toBe(copy.handle);
  });

  it("the privacy note shows on a new file, not on the same note again, and again when it changes", async () => {
    const { handle } = fakeHandle("Trip.ihorse");
    picker.mockResolvedValue(handle);
    layers = [{ visible: true, opacity: 1 }, { visible: false, opacity: 1 }];
    const note = () => vi.mocked(toast.success).mock.lastCall?.[1]?.description;
    await saveIhorseWithToast(opts);
    expect(note()).toBe("This project also holds 1 hidden layer. Anyone you send it to can see them in Image Horse.");
    await saveIhorseWithToast(opts);
    expect(note()).toBeUndefined();
    layers = [...layers, { visible: true, opacity: 1, mask: {} }];
    await saveIhorseWithToast(opts);
    expect(note()).toContain("1 hidden layer, 1 mask");
  });

  it("closing the picker is not an error: nothing is built, nothing said", async () => {
    picker.mockRejectedValue(new DOMException("closed", "AbortError"));
    await expect(saveIhorseWithToast(opts)).resolves.toBe(false);
    expect(writeIhorse).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
    expect(projectHandleFor("p1")).toBeUndefined();
  });

  it("a file the page may not change says so, offers Save As, and writes nothing", async () => {
    const { handle, written } = fakeHandle("Opened.ihorse", {
      queryPermission: async () => "prompt",
      requestPermission: async () => "denied",
    });
    rememberProjectHandle("p1", handle);
    await expect(saveIhorseWithToast(opts)).resolves.toBe(false);
    expect(written).toHaveLength(0);
    expect(writeIhorse).not.toHaveBeenCalled();
    const [message, extra] = vi.mocked(toast.error).mock.lastCall!;
    expect(message).toBe("Image Horse wasn't allowed to change Opened.ihorse. Save the project somewhere else.");
    expect((extra as { action: { label: string } }).action.label).toBe("Save As…");
  });

  it("a file that has gone is forgotten, so the next save asks where", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const gone = fakeHandle("Moved.ihorse", {
      createWritable: async () => { throw new DOMException("gone", "NotFoundError"); },
    });
    rememberProjectHandle("p1", gone.handle);
    await expect(saveIhorseWithToast(opts)).resolves.toBe(false);
    expect(vi.mocked(toast.error).mock.lastCall![0]).toBe("Couldn't find Moved.ihorse any more. It may have been moved or deleted.");
    expect(projectHandleFor("p1")).toBeUndefined();
    picker.mockResolvedValue(fakeHandle("Trip.ihorse").handle);
    await saveIhorseWithToast(opts);
    expect(picker).toHaveBeenCalledTimes(1);
    error.mockRestore();
  });

  it("a second Ctrl+S while one save runs joins it instead of racing it", async () => {
    const { handle, written } = fakeHandle("Trip.ihorse");
    rememberProjectHandle("p1", handle);
    const [a, b] = [saveIhorseWithToast(opts), saveIhorseWithToast(opts)];
    expect(a).toBe(b);
    await a;
    expect(writeIhorse).toHaveBeenCalledTimes(1);
    expect(written).toHaveLength(1);
  });

  it("a failed build says so and keeps no handle", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    picker.mockResolvedValue(fakeHandle("Trip.ihorse").handle);
    writeIhorse.mockRejectedValueOnce(new Error("engine"));
    await expect(saveIhorseWithToast(opts)).resolves.toBe(false);
    expect(toast.error).toHaveBeenCalledWith("Couldn't save the project.");
    expect(projectHandleFor("p1")).toBeUndefined();
    error.mockRestore();
  });
});
