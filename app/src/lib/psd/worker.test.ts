// The PSD worker facade when the worker dies AFTER its probe answered: the
// call in flight must not wait for good (Comlink never rejects a call whose
// worker stopped answering). A read falls back to the main thread with the
// same file; a write, whose planes went to the worker, fails with what to do.
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LayeredDocument } from "@/lib/layered/document";

const remote = {
  ping: vi.fn(async () => "pong"),
  read: vi.fn((_file: unknown): Promise<unknown> => new Promise(() => {})),
  write: vi.fn((_doc: unknown): Promise<unknown> => new Promise(() => {})),
};
vi.mock("comlink", () => ({
  wrap: () => ({
    ping: () => remote.ping(),
    read: (f: unknown) => remote.read(f),
    write: (d: unknown) => remote.write(d),
  }),
  transfer: <T>(x: T) => x,
}));

const mainThread = {
  read: vi.fn(async () => ({ from: "main thread" })),
  write: vi.fn(() => new Uint8Array([1, 2, 3])),
};
vi.mock("./codec", () => ({
  readPsdDocument: () => mainThread.read(),
  writePsdDocument: () => mainThread.write(),
}));

class FakeWorker {
  static last: FakeWorker | null = null;
  onerror: (() => void) | null = null;
  onmessageerror: (() => void) | null = null;
  terminated = false;
  constructor() {
    FakeWorker.last = this;
  }
  terminate() {
    this.terminated = true;
  }
}

const file = { arrayBuffer: async () => new ArrayBuffer(4) } as unknown as File;
const doc: LayeredDocument = {
  width: 1,
  height: 1,
  layers: [{ name: "A", visible: true, opacity: 1, rgba: new Uint8Array(4) }],
  composite: null,
  notes: [],
};

/** Let the probe and the call reach the (fake) worker. */
const settle = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("Worker", FakeWorker);
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  FakeWorker.last = null;
  mainThread.read.mockClear();
  mainThread.write.mockClear();
});

describe("PSD worker that dies mid-call", () => {
  it("a read in flight falls back to the main thread with the same file, and the worker is stopped", async () => {
    const { readPsdFile } = await import("./worker");
    const reading = readPsdFile(file);
    await settle();
    expect(remote.read).toHaveBeenCalled();
    FakeWorker.last!.onerror!();
    await expect(reading).resolves.toEqual({ from: "main thread" });
    expect(FakeWorker.last!.terminated).toBe(true);
  });

  it("a write in flight fails with what to do, and the next write runs on the main thread", async () => {
    const { writePsdFile } = await import("./worker");
    const writing = writePsdFile(doc);
    await settle();
    expect(remote.write).toHaveBeenCalled();
    FakeWorker.last!.onmessageerror!();
    await expect(writing).rejects.toThrow("The PSD couldn't be written. Export it again.");
    await expect(writePsdFile(doc)).resolves.toEqual(new Uint8Array([1, 2, 3]));
    expect(mainThread.write).toHaveBeenCalledTimes(1);
  });
});
