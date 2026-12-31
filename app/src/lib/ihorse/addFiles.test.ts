// .ihorse in the add funnel (Night 2): projects open as projects, images still
// go through the image step as ONE batch, and the outcomes stay one per file in
// the order the files came (lib/addPhotosResult's promise to the Transfer inbox).
import { beforeEach, describe, expect, it, vi } from "vitest";

const opened: string[] = [];
const openMock = vi.fn();
vi.mock("./open", () => ({ openIhorseAsNewPhoto: (...a: unknown[]) => openMock(...a) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { toast } from "sonner";
import { addFilesWithProjects, pickProjectFile } from "./addFiles";
import { takeFileHandle } from "./fileHandles";
import { IhorseError, isIhorseFile } from "./format";

const file = (name: string) => new File(["x"], name);

function deps() {
  return {
    stampToolRef: { current: null },
    flushToCanvas: vi.fn(),
    syncState: vi.fn(),
    addImages: vi.fn(async (files: File[]) => ({
      outcomes: files.map((f) => ({ status: "added" as const, photoId: `img:${f.name}` })),
    })),
  };
}

beforeEach(() => {
  opened.length = 0;
  openMock.mockReset();
  openMock.mockImplementation(async (f: File) => {
    opened.push(f.name);
    return { photoId: `proj:${f.name}`, name: f.name, layers: 3, texts: 2, shapes: 1, masks: 1 };
  });
  vi.mocked(toast.success).mockClear();
  vi.mocked(toast.error).mockClear();
});

describe("isIhorseFile", () => {
  it("goes by the extension, any case", () => {
    expect(isIhorseFile(file("a.ihorse"))).toBe(true);
    expect(isIhorseFile(file("A.IHORSE"))).toBe(true);
    expect(isIhorseFile(file("a.ihorse.png"))).toBe(false);
    expect(isIhorseFile(file("ihorse"))).toBe(false);
  });
});

describe("addFilesWithProjects", () => {
  it("keeps one outcome per file, in order, with the images as one batch", async () => {
    const d = deps();
    const r = await addFilesWithProjects(
      [file("1.png"), file("2.ihorse"), file("3.jpg"), file("4.ihorse")],
      undefined,
      d,
    );
    expect(d.addImages).toHaveBeenCalledTimes(1);
    expect(d.addImages.mock.calls[0][0].map((f: File) => f.name)).toEqual(["1.png", "3.jpg"]);
    expect(opened).toEqual(["2.ihorse", "4.ihorse"]);
    expect(r.outcomes).toEqual([
      { status: "added", photoId: "img:1.png" },
      { status: "added", photoId: "proj:2.ihorse" },
      { status: "added", photoId: "img:3.jpg" },
      { status: "added", photoId: "proj:4.ihorse" },
    ]);
    expect(d.flushToCanvas).toHaveBeenCalledTimes(2);
    expect(toast.success).toHaveBeenCalledWith("Opened 2.ihorse", {
      description: "3 layers · 3 editable objects · 1 mask",
    });
  });

  it("opens a project with the image step, never with the routing funnel (no loop)", async () => {
    const d = deps();
    await addFilesWithProjects([file("p.ihorse")], undefined, d);
    expect(openMock.mock.calls[0][2]).toBe(d.addImages);
    expect(d.addImages).not.toHaveBeenCalled();
  });

  it("reports a project that would not open, and says why", async () => {
    openMock.mockRejectedValueOnce(new IhorseError("The gallery is full, so the project was not opened."));
    const r = await addFilesWithProjects([file("p.ihorse")], undefined, deps());
    expect(r.outcomes).toEqual([
      { status: "failed", message: "The gallery is full, so the project was not opened." },
    ]);
    expect(toast.error).toHaveBeenCalledWith(
      "Couldn't open that project. The gallery is full, so the project was not opened.",
    );
  });
});

describe("pickProjectFile with the open picker (Night 5)", () => {
  /** A secure, top-level window with both pickers, as in Chrome and Edge. */
  function withPickers(open: () => Promise<unknown>) {
    const w: Record<string, unknown> = { isSecureContext: true, showSaveFilePicker: vi.fn(), showOpenFilePicker: vi.fn(open) };
    w.self = w;
    w.top = w;
    vi.stubGlobal("window", w);
    return w;
  }
  const onePicked = (name: string) => ({
    kind: "file" as const,
    name,
    getFile: async () => new File(["x"], name),
    createWritable: async () => ({ write: async () => {}, close: async () => {} }),
  });

  it("hands over the picked project with its file attached, so the photo saves back into it", async () => {
    const picked = onePicked("Card.ihorse");
    withPickers(async () => [picked]);
    const got: File[] = [];
    pickProjectFile((f) => got.push(f));
    await vi.waitFor(() => expect(got).toHaveLength(1));
    expect(got[0].name).toBe("Card.ihorse");
    expect(await takeFileHandle(got[0])).toBe(picked);
    vi.unstubAllGlobals();
  });

  it("does nothing when the person closes the picker", async () => {
    const w = withPickers(async () => { throw new DOMException("closed", "AbortError"); });
    const onFile = vi.fn();
    pickProjectFile(onFile);
    await vi.waitFor(() => expect(w.showOpenFilePicker).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 0));
    expect(onFile).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("says so when the file can't be read", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    withPickers(async () => [{ ...onePicked("Gone.ihorse"), getFile: async () => { throw new DOMException("", "NotFoundError"); } }]);
    const onFile = vi.fn();
    pickProjectFile(onFile);
    await vi.waitFor(() => expect(toast.error).toHaveBeenCalledWith("Couldn't open that project. The file couldn't be read."));
    expect(onFile).not.toHaveBeenCalled();
    error.mockRestore();
    vi.unstubAllGlobals();
  });
});
