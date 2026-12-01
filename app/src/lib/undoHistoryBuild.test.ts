import { beforeEach, describe, expect, it } from "vitest";
import { cancelUndoHistoryBuild, startUndoHistoryBuild, type UndoHistoryBuildEngine } from "./undoHistoryBuild";
import { useUndoHistoryStore } from "@/stores/useUndoHistoryStore";

/** An engine with `n` steps to build, and a log of what was called. */
function engine(n: number) {
  const calls: string[] = [];
  let pending = n;
  let revision = 0;
  const tool: UndoHistoryBuildEngine & { edit(): void } = {
    log_steps_pending: () => pending,
    build_log_steps: (max: number) => {
      calls.push(`build ${max}`);
      pending = Math.max(0, pending - max);
      return pending;
    },
    oplog_edit_revision: () => revision,
    edit: () => {
      revision++;
      calls.push("edit");
    },
  };
  return { tool, calls };
}

const quiet: number[] = [];
const sleep = (ms: number) => {
  if (ms > 0) quiet.push(ms);
  return Promise.resolve();
};

beforeEach(() => {
  cancelUndoHistoryBuild();
  quiet.length = 0;
  useUndoHistoryStore.setState({ pending: 0, photoId: null, finished: 0 });
});

describe("startUndoHistoryBuild", () => {
  it("builds one step per call after one quiet wait, then says ready", async () => {
    const { tool, calls } = engine(3);
    expect(await startUndoHistoryBuild(tool, "p1", { sleep, quietMs: 1500 })).toBe("ready");
    expect(calls).toEqual(["build 1", "build 1", "build 1"]);
    expect(quiet).toEqual([1500]);
    expect(useUndoHistoryStore.getState()).toMatchObject({ pending: 0, photoId: "p1", finished: 1 });
  });

  it("an edit between two steps starts the quiet wait again", async () => {
    const { tool, calls } = engine(3);
    let n = 0;
    const editing = (ms: number) => {
      // The first step lands, then the person edits once.
      if (ms === 0 && n++ === 0) tool.edit();
      return sleep(ms);
    };
    expect(await startUndoHistoryBuild(tool, "p1", { sleep: editing, quietMs: 1500 })).toBe("ready");
    expect(calls).toEqual(["build 1", "edit", "build 1", "build 1"]);
    expect(quiet).toEqual([1500, 1500]);
  });

  it("nothing pending: ready at once, no build, no finished bump", async () => {
    const { tool, calls } = engine(0);
    expect(await startUndoHistoryBuild(tool, "p1", { sleep })).toBe("ready");
    expect(calls).toEqual([]);
    expect(useUndoHistoryStore.getState().finished).toBe(0);
  });

  it("a newer build drops the older one", async () => {
    const a = engine(5);
    const b = engine(1);
    let started = false;
    const slow = async (ms: number) => {
      if (!started) {
        started = true;
        void startUndoHistoryBuild(b.tool, "p2", { sleep });
      }
      return sleep(ms);
    };
    expect(await startUndoHistoryBuild(a.tool, "p1", { sleep: slow })).toBe("dropped");
    expect(a.calls).toEqual([]);
    expect(useUndoHistoryStore.getState().photoId).toBe("p2");
  });

  it("an engine without the idle build (a non-tiles wasm) is ready with nothing to do", async () => {
    expect(await startUndoHistoryBuild({}, "p1", { sleep })).toBe("unsupported");
    expect(useUndoHistoryStore.getState().pending).toBe(0);
  });

  it("a superseded engine call ends the build quietly", async () => {
    const tool: UndoHistoryBuildEngine = {
      log_steps_pending: () => 2,
      build_log_steps: () => {
        throw new Error("engine document replaced");
      },
    };
    expect(await startUndoHistoryBuild(tool, "p1", { sleep })).toBe("dropped");
  });
});
