// The Time Machine branches are optional on both resume roads (ADR-113 §3).
//
// A record saved with the Beta on carries branches. Opening it must never
// depend on them: with the Beta off nothing of them is decoded, and on the
// op-log road a branch that won't build leaves the log's resume as it was
// (CodeRabbit on #670).
import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/engineFonts", () => ({ ensureEngineFontsForRestore: async () => {} }));

import { restoreBranchesOverLog, restoreSavedBranches } from "./restoreLayerStack";
import type { PersistedLayer, SavedEdit } from "@/lib/editPersistence";

/** Records every engine call, in order. `answers` overrides what a call
 *  returns; everything else answers 1 (or [] for a getter). */
function fakeTool(answers: Record<string, unknown> = {}) {
  const calls: string[] = [];
  const tool = new Proxy(
    {},
    {
      get: (_t, prop: string) => {
        if (prop === "then") return undefined; // not a thenable
        return () => {
          calls.push(prop);
          if (prop in answers) return answers[prop];
          return prop.startsWith("get_") ? [] : 1;
        };
      },
    },
  );
  return { tool: tool as never, calls };
}

const layer = { name: "Layer 1", visible: true, opacity: 1, png: new Uint8Array([1]) } as unknown as PersistedLayer;

/** A v7 record with one branch of one step, its pixels in `branchPng`. */
function savedWithBranch(branchPng: Uint8Array): SavedEdit {
  return {
    archiveVersion: 7,
    canvasPng: new Uint8Array([0]),
    layers: [layer],
    undoStack: [],
    redoStack: [],
    branches: [
      {
        label: "Brightness",
        fork: { kind: 0, index: 0 },
        steps: [{ label: "Brightness", png: branchPng, layers: [{ ...layer, png: branchPng }] }],
      },
    ],
  } as unknown as SavedEdit;
}

const BAD = new Uint8Array([0xba, 0xd0]);
const decodePng = vi.fn(async (png: Uint8Array) => {
  if (png === BAD) throw new Error("not a PNG");
  return { rgba: new Uint8ClampedArray(4), w: 1, h: 1 };
});

describe("saved branches never stop a photo opening", () => {
  it("with the Beta off, a branch is not decoded or built at all", async () => {
    decodePng.mockClear();
    const { tool, calls } = fakeTool({ history_forks: false });
    await expect(restoreSavedBranches(tool, savedWithBranch(BAD), decodePng)).resolves.toBe(0);
    expect(decodePng).not.toHaveBeenCalled();
    expect(calls).not.toContain("push_restored_layer");
    expect(calls).not.toContain("set_export_quality");
  });

  it("on the op-log road, a branch that won't build opens on the log alone", async () => {
    const { tool, calls } = fakeTool({ history_forks: true, begin_log_history_restore: true });
    await expect(restoreBranchesOverLog(tool, savedWithBranch(BAD), decodePng)).resolves.toBe(0);
    // The live document comes back first, then what came in is dropped.
    const end = calls.indexOf("end_log_history_restore");
    expect(end).toBeGreaterThanOrEqual(0);
    expect(calls.indexOf("clear_history")).toBeGreaterThan(end);
    expect(calls).not.toContain("finish_history_branch_restore");
  });

  it("on the op-log road, good branches still come back", async () => {
    const { tool, calls } = fakeTool({
      history_forks: true,
      begin_log_history_restore: true,
      finish_history_branch_restore: 1,
    });
    await expect(restoreBranchesOverLog(tool, savedWithBranch(new Uint8Array([1])), decodePng)).resolves.toBe(1);
    expect(calls).toContain("stash_live_as_snapshot");
    expect(calls).not.toContain("clear_history");
  });
});
