// Which file on disk a `File` came from (Night 5, ADR-117 §6).
import { describe, expect, it, vi } from "vitest";
import { attachFileHandle, filesFromDrop, takeFileHandle } from "./fileHandles";
import { isIhorseFile } from "./format";
import type { ProjectFileHandle } from "./saveTarget";

const handle = (name: string): ProjectFileHandle => ({
  kind: "file",
  name,
  getFile: async () => new File(["x"], name),
  createWritable: async () => ({ write: async () => {}, close: async () => {} }),
});

describe("attachFileHandle / takeFileHandle", () => {
  it("gives the handle back once, then forgets it", async () => {
    const f = new File(["x"], "a.ihorse");
    const h = handle("a.ihorse");
    attachFileHandle(f, h);
    expect(await takeFileHandle(f)).toBe(h);
    expect(await takeFileHandle(f)).toBeNull();
  });

  it("waits for a drop's handle, and turns a folder, a null or a failure into nothing", async () => {
    const f = new File(["x"], "a.ihorse");
    attachFileHandle(f, Promise.resolve(handle("a.ihorse")));
    expect((await takeFileHandle(f))?.name).toBe("a.ihorse");
    const g = new File(["x"], "b.ihorse");
    attachFileHandle(g, Promise.resolve({ kind: "directory" } as unknown as ProjectFileHandle));
    expect(await takeFileHandle(g)).toBeNull();
    const n = new File(["x"], "c.ihorse");
    attachFileHandle(n, Promise.resolve(null));
    expect(await takeFileHandle(n)).toBeNull();
    const r = new File(["x"], "d.ihorse");
    attachFileHandle(r, Promise.reject(new DOMException("", "NotAllowedError")));
    expect(await takeFileHandle(r)).toBeNull();
  });

  it("knows nothing about a file nobody attached a handle to", async () => {
    expect(await takeFileHandle(new File(["x"], "a.ihorse"))).toBeNull();
  });
});

/** A drop's DataTransfer as the browser gives it: items while the event runs. */
function drop(names: string[], withHandles = true) {
  const asked: string[] = [];
  const items = names.map((name) => {
    const file = new File(["x"], name);
    return {
      kind: "file",
      getAsFile: () => file,
      ...(withHandles && {
        getAsFileSystemHandle: vi.fn(async () => {
          asked.push(name);
          return handle(name);
        }),
      }),
    };
  });
  const data = { items, files: items.map((it) => it.getAsFile()) } as unknown as DataTransfer;
  return { data, asked };
}

describe("filesFromDrop", () => {
  it("keeps the files in order, and asks for a handle only for a project", async () => {
    const { data, asked } = drop(["a.png", "b.ihorse", "c.psd"]);
    const files = filesFromDrop(data, isIhorseFile);
    expect(files.map((f) => f.name)).toEqual(["a.png", "b.ihorse", "c.psd"]);
    // Asked during the call, not later: the item list is gone after the event.
    expect(asked).toEqual(["b.ihorse"]);
    expect((await takeFileHandle(files[1]))?.name).toBe("b.ihorse");
    expect(await takeFileHandle(files[0])).toBeNull();
    expect(await takeFileHandle(files[2])).toBeNull();
  });

  it("works where items have no handles (Firefox, Safari), and falls back to the file list", async () => {
    const plain = drop(["a.ihorse"], false);
    const files = filesFromDrop(plain.data, isIhorseFile);
    expect(files.map((f) => f.name)).toEqual(["a.ihorse"]);
    expect(await takeFileHandle(files[0])).toBeNull();
    const onlyFiles = { items: [], files: [new File(["x"], "z.png")] } as unknown as DataTransfer;
    expect(filesFromDrop(onlyFiles, isIhorseFile).map((f) => f.name)).toEqual(["z.png"]);
    expect(filesFromDrop(null, isIhorseFile)).toEqual([]);
  });

  it("leaves out an item that is text, not a file", () => {
    const data = {
      items: [{ kind: "string", getAsFile: () => null }, { kind: "file", getAsFile: () => new File(["x"], "a.png") }],
      files: [],
    } as unknown as DataTransfer;
    expect(filesFromDrop(data, isIhorseFile).map((f) => f.name)).toEqual(["a.png"]);
  });
});
