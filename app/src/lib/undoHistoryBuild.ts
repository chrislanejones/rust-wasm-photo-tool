// feat/243-cost (2b), ADR-112 §2: build the undo steps an op-log resume left
// only in the log, OFF the save path.
//
// WHY. The first save after a resume used to rebuild every step inside
// `capture_state`: replay, composite and PNG-encode each one. At 2078² with 20
// steps that was 4.8 s on the engine worker and 1.3 GB of wasm memory, never
// given back (night log 11-28-2026). Now the save never builds; this loop does,
// one step per engine call, after the editor has been quiet for a moment. An
// edit waits behind one short call (about 0.3 s at 2078²), never behind the
// whole history, and any edit restarts the quiet wait.
//
// A save made before the build finishes writes what v9.84 wrote after a resume
// (no undo). When the build finishes, `useUndoHistoryStore.finished` bumps and
// the autosave writes the steps (`useImageSession`).
import { useUndoHistoryStore } from "@/stores/useUndoHistoryStore";
import { isSuperseded } from "@/lib/engine/superseded";
import { logDiagnostic } from "@/lib/diagnosticsLog";

/** How long the editor must have made no edit before a step is built. */
export const QUIET_MS = 1500;
/** Steps per engine call: one keeps each call short (~0.3 s at 2078²). */
export const STEPS_PER_CALL = 1;

export interface UndoHistoryBuildEngine {
  log_steps_pending?(): number | Promise<number>;
  build_log_steps?(maxSteps: number): number | Promise<number>;
  oplog_edit_revision?(): number | Promise<number>;
}

export type UndoHistoryBuildResult = "ready" | "dropped" | "unsupported" | "failed";

let current = 0;

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Start building `photoId`'s undo steps on `tool`. A newer start drops this
 * one. Resolves when the build ends; never rejects.
 */
export async function startUndoHistoryBuild(
  tool: UndoHistoryBuildEngine,
  photoId: string,
  opts: { quietMs?: number; sleep?: (ms: number) => Promise<void> } = {},
): Promise<UndoHistoryBuildResult> {
  const token = ++current;
  const quietMs = opts.quietMs ?? QUIET_MS;
  const sleep = opts.sleep ?? defaultSleep;
  const store = useUndoHistoryStore.getState();
  if (typeof tool.log_steps_pending !== "function" || typeof tool.build_log_steps !== "function") {
    store.setPending(photoId, 0);
    return "unsupported";
  }
  const revision = async () =>
    typeof tool.oplog_edit_revision === "function" ? await tool.oplog_edit_revision() : 0;
  try {
    let pending = await tool.log_steps_pending();
    if (token !== current) return "dropped";
    store.setPending(photoId, pending);
    if (pending === 0) return "ready";
    let seen = await revision();
    let quiet = false;
    while (pending > 0) {
      // Wait for a quiet stretch once, then keep building while nothing
      // changes; an edit in between starts the wait again.
      if (!quiet) await sleep(quietMs);
      if (token !== current) return "dropped";
      const now = await revision();
      if (now !== seen) {
        seen = now;
        quiet = false;
        continue;
      }
      quiet = true;
      const left = await tool.build_log_steps(STEPS_PER_CALL);
      if (token !== current) return "dropped";
      // The engine only ever reports fewer; more means the log moved on (an
      // edit appended, the budget changed), and the next calls catch up.
      pending = left;
      store.setPending(photoId, pending);
      if (pending > 0) await sleep(0);
    }
    useUndoHistoryStore.getState().markFinished(photoId);
    return "ready";
  } catch (e) {
    if (token !== current || isSuperseded(e)) return "dropped";
    logDiagnostic("WASM_ENGINE", `Undo history build for ${photoId} stopped: ${String(e)}`);
    return "failed";
  }
}

/** Drop any build in progress (tests, and a photo switch that isn't a resume). */
export function cancelUndoHistoryBuild(): void {
  current++;
}
