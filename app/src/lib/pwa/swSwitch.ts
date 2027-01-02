// The service worker's own switch: `ih_service_worker`, Settings › Beta, OFF
// (ADR-129). Kept apart from the code that registers the worker, because the
// flag registry and the skew guard need the answer and nothing else.

/** The registry row's own predicate — see `featureFlags.ts`. */
export function isServiceWorkerOn(): boolean {
  if (__IH_SW_MODE__ === "kill") return false; // nobody has one in a kill build
  try {
    return typeof window !== "undefined" && window.localStorage.getItem("ih_service_worker") === "1";
  } catch {
    return false;
  }
}
