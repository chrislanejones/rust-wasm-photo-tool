// A deferred op-log save belongs to the photo it was scheduled for.
//
// The debounce timer fires, then the save waits for the pen to go quiet (up to
// 20 s). During that wait nothing used to track it: `debounceTimer` was already
// null, so a photo switch could neither land it nor cancel it. The wait then
// ended with the live engine (one reused worker proxy) holding the next photo,
// and that photo's ops were written under the first photo's id.
//
// Harness: node + fake-indexeddb, real Dexie transactions, a fake engine.
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { db } from "@/lib/dexie/db";
import { __resetEngineDocument, setEngineDocument } from "@/lib/engineDocument";
import { makeLoadQueue } from "@/hooks/engineLoadQueue";
import {
  __resetOplogPersistenceForTests,
  flushPendingOplogSave,
  onOplogFlush,
  restoreOplog,
  saveOplogNow,
  saveOplogOnLeave,
  setActiveOplogPhoto,
  setOplogCodecs,
  setOplogSaveQueue,
  type OplogPersistWasm,
} from "@/lib/oplogPersistence";
import { resetStrokeGate, strokeDown, strokeUp } from "@/lib/strokeGate";

const DEBOUNCE_MS = 2000;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** One engine, like the reused worker proxy: `hold` swaps the document in it. */
class FakeTool implements OplogPersistWasm {
  ops: number[] = [];
  generation = 0;
  cursor = 0;
  width = 4;
  height = 3;

  hold(...ops: number[]): void {
    this.ops = ops;
    this.cursor = ops.length;
    this.generation++;
  }
  undo_count(): number {
    return this.cursor;
  }
  oplog_active(): boolean {
    return true;
  }
  oplog_is_broken(): boolean {
    return false;
  }
  oplog_op_count(): number {
    return this.ops.length;
  }
  oplog_cursor(): number {
    return this.cursor;
  }
  oplog_generation(): number {
    return this.generation;
  }
  oplog_encoded_ops(from: number, to: number): Uint8Array {
    const out: number[] = [];
    for (const op of this.ops.slice(from, to)) out.push(1, 0, 0, 0, op);
    return new Uint8Array(out);
  }
  oplog_mem_keyframe_ops(): Uint32Array {
    return new Uint32Array([0]);
  }
  oplog_keyframe_pixels_rgba(): Uint8Array {
    return new Uint8Array(this.width * this.height * 4).fill(7);
  }
  oplog_keyframe_annotations(): Uint8Array {
    return new Uint8Array([1, 0]);
  }
  oplog_keyframe_width(): number {
    return this.width;
  }
  oplog_keyframe_height(): number {
    return this.height;
  }
  oplog_restore(): boolean {
    return true;
  }
}

/** The ops on disk for a photo, read from its chunks: what a resume replays. */
async function persistedOps(photoId: string): Promise<number[]> {
  const chunks = await db.opLogs.where("photoId").equals(photoId).sortBy("chunkSeq");
  const ops: number[] = [];
  for (const { bytes } of chunks) {
    for (let i = 4; i < bytes.length; i += 5) ops.push(bytes[i]!);
  }
  return ops;
}

/** A save's waiting room: the debounce has fired, and a stroke holds the gate.
 *  The pen is down first, so a photo's first quick save waits here too. */
async function saveWaitingForQuiet(tool: FakeTool): Promise<void> {
  strokeDown();
  await onOplogFlush(tool);
  await wait(DEBOUNCE_MS + 100);
}

/** Lift the pen and give any save still alive time to land. */
async function releaseGate(): Promise<void> {
  strokeUp();
  await wait(DEBOUNCE_MS + 200);
}

beforeEach(async () => {
  (globalThis as { window?: unknown }).window = {
    localStorage: { getItem: (k: string) => (k === "ih_oplog_persist" ? "1" : null) },
  };
  __resetOplogPersistenceForTests();
  __resetEngineDocument();
  resetStrokeGate();
  setOplogCodecs({
    rgbaToBlob: async (rgba) => new Blob([new Uint8Array(rgba)]),
    blobToRgba: async (blob) => new Uint8Array(await blob.arrayBuffer()),
  });
  await Promise.all([db.opLogs.clear(), db.keyframes.clear(), db.oplogManifests.clear()]);
});

afterEach(() => resetStrokeGate());

describe("a save waiting for the pen to go quiet", () => {
  it("lands on a photo switch, and never writes the next photo's ops under this id", async () => {
    const tool = new FakeTool();
    setActiveOplogPhoto("A");
    setEngineDocument("A");
    tool.hold(1, 2, 3);
    await saveWaitingForQuiet(tool);

    await flushPendingOplogSave(tool);
    expect(await persistedOps("A")).toEqual([1, 2, 3]);

    // The switch finishes: the same engine now holds B.
    tool.hold(9);
    setEngineDocument("B");
    setActiveOplogPhoto("B");
    await releaseGate();

    expect(await persistedOps("A")).toEqual([1, 2, 3]);
  }, 15_000);

  it("is canceled when the active photo changes without a flush", async () => {
    const tool = new FakeTool();
    setActiveOplogPhoto("A");
    tool.hold(1, 2);
    await saveWaitingForQuiet(tool);

    tool.hold(9);
    setActiveOplogPhoto("B");
    await releaseGate();

    expect(await persistedOps("A")).toEqual([]);
  }, 15_000);

  it("is refused once the engine holds another photo, even if nothing canceled it", async () => {
    const tool = new FakeTool();
    setActiveOplogPhoto("A");
    setEngineDocument("A");
    tool.hold(1, 2);
    await saveWaitingForQuiet(tool);

    // The load landed and the React effect that moves the active photo has not.
    tool.hold(9);
    setEngineDocument("B");
    await releaseGate();

    expect(await persistedOps("A")).toEqual([]);
  }, 15_000);

  it("still saves when nothing switched", async () => {
    const tool = new FakeTool();
    setActiveOplogPhoto("A");
    setEngineDocument("A");
    tool.hold(1, 2);
    await saveWaitingForQuiet(tool);
    await releaseGate();

    expect(await persistedOps("A")).toEqual([1, 2]);
  }, 15_000);

  it("does not let the next photo's broken log retire this photo's saved log", async () => {
    const tool = new FakeTool();
    setActiveOplogPhoto("A");
    setEngineDocument("A");
    tool.hold(1, 2);
    await saveOplogNow(tool, "A");
    tool.ops.push(3);
    tool.cursor = 3;
    await saveWaitingForQuiet(tool);

    tool.hold(9);
    tool.oplog_is_broken = () => true;
    setEngineDocument("B");
    await releaseGate();

    expect((await db.oplogManifests.get("A"))?.stale).toBe(false);
  }, 15_000);

  it("keeps its wait when edits keep arriving, so they can't push the save back forever", async () => {
    const tool = new FakeTool();
    setActiveOplogPhoto("A");
    tool.hold(1);
    await saveWaitingForQuiet(tool);
    strokeUp();

    // Each flush lands inside the debounce window of the one before it.
    for (let op = 2; op <= 5; op++) {
      tool.ops.push(op);
      tool.cursor = tool.ops.length;
      await onOplogFlush(tool);
      await wait(800);
    }

    expect((await persistedOps("A")).length).toBeGreaterThan(0);
  }, 15_000);

  it("is the one save, so edits during the wait do not start a second", async () => {
    const tool = new FakeTool();
    setActiveOplogPhoto("A");
    tool.hold(1, 2);
    await saveWaitingForQuiet(tool);

    let saves = 0;
    const encode = tool.oplog_mem_keyframe_ops.bind(tool);
    tool.oplog_mem_keyframe_ops = () => {
      saves++;
      return encode();
    };
    tool.ops.push(3);
    tool.cursor = 3;
    await onOplogFlush(tool);
    await wait(DEBOUNCE_MS + 100);
    await releaseGate();

    expect(saves).toBe(1);
    expect(await persistedOps("A")).toEqual([1, 2, 3]);
  }, 15_000);
});

describe("a save and the document queue", () => {
  it("runs through the queue, so it cannot read a load in progress", async () => {
    const tool = new FakeTool();
    const queue = makeLoadQueue();
    setOplogSaveQueue(queue);
    setActiveOplogPhoto("A");
    setEngineDocument("A");
    tool.hold(1, 2);

    // A load that spans both saves, and claims the document as it ends.
    let begin = () => {};
    const flushed = new Promise<void>((resolve) => { begin = resolve; });
    const load = queue(async () => {
      await flushed;
      tool.hold(9);
      await wait(DEBOUNCE_MS + 300);
      setEngineDocument("B");
    });
    await onOplogFlush(tool);
    begin();
    await wait(DEBOUNCE_MS + 100);
    expect(await persistedOps("A")).toEqual([]);
    await load;
    await wait(100);

    expect(await persistedOps("A")).toEqual([]);
  }, 15_000);

  it("is canceled if the switch lands while it waits its turn", async () => {
    const tool = new FakeTool();
    const queue = makeLoadQueue();
    setOplogSaveQueue(queue);
    setActiveOplogPhoto("A");
    tool.hold(1, 2);

    // Past the debounce and the quiet window, so it is queued behind this load.
    const load = queue(() => wait(DEBOUNCE_MS + 2300));
    await onOplogFlush(tool);
    await wait(DEBOUNCE_MS + 2100);
    setActiveOplogPhoto("B");
    await load;
    await wait(100);

    expect(await persistedOps("A")).toEqual([]);
  }, 15_000);

  it("refuses to commit if the engine changes hands during the encode", async () => {
    const tool = new FakeTool();
    setActiveOplogPhoto("A");
    setEngineDocument("A");
    tool.hold(1, 2);
    const encode = tool.oplog_mem_keyframe_ops.bind(tool);
    tool.oplog_mem_keyframe_ops = () => {
      setEngineDocument("B");
      return encode();
    };

    await saveOplogNow(tool, "A");

    expect(await db.oplogManifests.get("A")).toBeUndefined();
  });

  it("flushing inside the queue does not wait on itself", async () => {
    const tool = new FakeTool();
    const queue = makeLoadQueue();
    setOplogSaveQueue(queue);
    setActiveOplogPhoto("A");
    tool.hold(1, 2);
    await onOplogFlush(tool);

    await queue(() => flushPendingOplogSave(tool));

    expect(await persistedOps("A")).toEqual([1, 2]);
  });

  it("a flush with nothing pending still waits out a save already running", async () => {
    const tool = new FakeTool();
    setActiveOplogPhoto("A");
    tool.hold(1, 2, 3);
    const running = saveOplogNow(tool, "A");

    await flushPendingOplogSave(tool);

    expect(await persistedOps("A")).toEqual([1, 2, 3]);
    await running;
  });
});

// A photo switch right after an edit gets to the flush before `onOplogFlush`
// has finished asking the engine what changed, so no save is pending yet. The
// flush has to look for itself: restore prefers the log on disk to the working
// copy, so an older one left standing brings the photo back without that edit.
describe("a switch right after an edit, before any save is pending", () => {
  async function editedOnce(): Promise<FakeTool> {
    const tool = new FakeTool();
    setActiveOplogPhoto("A");
    setEngineDocument("A");
    tool.hold(1);
    await saveOplogNow(tool, "A");
    expect(await persistedOps("A")).toEqual([1]);
    return tool;
  }

  it("saves the new edit", async () => {
    const tool = await editedOnce();
    tool.ops.push(2);
    tool.cursor = 2;
    await flushPendingOplogSave(tool);
    expect(await persistedOps("A")).toEqual([1, 2]);
  });

  it("retires the log on disk when the edit isn't one it records", async () => {
    const tool = await editedOnce();
    tool.undo_count = () => 2; // one more step than the log has
    await flushPendingOplogSave(tool);
    expect((await db.oplogManifests.get("A"))?.stale).toBe(true);
  });

  it("writes nothing when nothing changed", async () => {
    const tool = await editedOnce();
    const before = await db.oplogManifests.get("A");
    await flushPendingOplogSave(tool);
    expect(await db.oplogManifests.get("A")).toEqual(before);
  });
});

describe("an edit is on disk before the debounce, so a reload keeps it", () => {
  const edit = (tool: FakeTool, op: number) => {
    tool.ops = [...tool.ops, op];
    tool.cursor = tool.ops.length;
  };
  const saved = async () => {
    const tool = new FakeTool();
    tool.hold(1);
    setEngineDocument("A");
    setActiveOplogPhoto("A");
    await saveOplogNow(tool, "A");
    return tool;
  };

  it("adds new ops to a log already on disk, and encodes no keyframe for it", async () => {
    const tool = await saved();
    tool.oplog_mem_keyframe_ops = () => new Uint32Array([0, 2]);
    edit(tool, 2);
    await onOplogFlush(tool);
    await wait(100);
    expect(await persistedOps("A")).toEqual([1, 2]);
    expect(await db.keyframes.count()).toBe(1);
    // The full save still follows, with the keyframe and without the op twice.
    await wait(DEBOUNCE_MS + 200);
    expect(await persistedOps("A")).toEqual([1, 2]);
    expect(await db.keyframes.count()).toBe(2);
  });

  it("edits that land while an append waits its turn are all written, once", async () => {
    const tool = await saved();
    for (const op of [2, 3, 4]) {
      edit(tool, op);
      void onOplogFlush(tool);
    }
    await wait(200);
    expect(await persistedOps("A")).toEqual([1, 2, 3, 4]);
  });

  it("an undo is kept too, and so is a new edit after it", async () => {
    const tool = await saved();
    edit(tool, 2);
    await onOplogFlush(tool);
    await wait(100);
    tool.cursor = 1;
    await onOplogFlush(tool);
    await wait(100);
    expect((await db.oplogManifests.get("A"))?.cursor).toBe(1);
    tool.hold(1, 9);
    await onOplogFlush(tool);
    await wait(100);
    expect(await persistedOps("A")).toEqual([1, 9]);
  });

  it("a first edit is saved with its base as raw pixels; the full save makes the PNG", async () => {
    const tool = new FakeTool();
    tool.hold(1);
    setEngineDocument("A");
    setActiveOplogPhoto("A");
    await onOplogFlush(tool);
    await wait(100);
    expect(await persistedOps("A")).toEqual([1]);
    const base = async () => (await db.keyframes.toArray())[0]!.blob;
    expect((await base()).type).toBe("application/x-rgba");

    // Reloaded right there: the exact pixels go back, by the raw entry point.
    const next = new FakeTool();
    let got: Uint8Array | null = null;
    next.oplog_restore = ((rgba: Uint8Array) => { got = rgba; return true; }) as FakeTool["oplog_restore"];
    expect(await restoreOplog(next, "A")).toBe("restored");
    expect(got).toEqual(new Uint8Array(4 * 3 * 4).fill(7));
    next.hold(1);
    next.generation = 0;

    // And the log it came from still gets its PNG.
    await onOplogFlush(next);
    await wait(DEBOUNCE_MS + 300);
    expect((await base()).type).not.toBe("application/x-rgba");
    expect(await persistedOps("A")).toEqual([1]);
  });

  it("leaving runs the full save at once", async () => {
    const tool = await saved();
    edit(tool, 2);
    void onOplogFlush(tool);
    await saveOplogOnLeave(tool);
    expect(await persistedOps("A")).toEqual([1, 2]);
  });
});
