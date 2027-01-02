import { evaluateBuildSkew } from "./skewVerdict";
import { isServiceWorkerOn } from "./swSwitch";
import { showUpdatePrompt } from "./updatePrompt";

// Build-skew guard wiring (Night B brief, Task B). Two artifacts carry the
// same per-build hash:
//   1. this bundle — `__IH_BUILD_HASH__`, injected via `define` (and thereby
//      riding inside every hashed asset of the build, WASM included, since
//      the bundle references them by hashed filename), and
//   2. version.json — emitted next to index.html, EXCLUDED from the service
//      worker's precache (globIgnores in vite.config.ts) so a no-store fetch
//      of it always reaches the real server.
// If a stale service-worker cache serves an old bundle while the server has
// moved on (or old WASM + new JS — same detection, the hash pair diverges),
// the fetched hash disagrees with the embedded one: log ONE console.error
// and raise the update dialog immediately.
//
// Called from swClient (boot) and from the engine-init paths in useEngineCore
// (the brief's "the WASM loader checks" — the moment stale WASM would start
// doing real work). With the service worker switched off (the default, ADR-130)
// it returns at once and version.json is never requested: without a worker
// there is nothing that could serve a stale build.
//
// With a worker, an older bundle than the server's is ORDINARY: it is what the
// first open after every release looks like, and the new worker is on its way.
// So the guard first lets the browser look for that worker, and leaves the
// update to swClient's own flow when there is one. What is left is the real
// failure, an old build with nothing waiting to replace it.

let skewReported = false;

/** The worker that served this page, noted as the page starts: asked later, the
 *  browser names the new build's worker if that has just taken over. */
const servedBy = navigator.serviceWorker?.controller;

export async function checkBuildSkew(context: string): Promise<void> {
  if (!isServiceWorkerOn()) return;
  if (skewReported) return; // one error + one prompt per session, not per init

  // A page that no worker served (the first visit) goes by the one active now.
  const before = servedBy ?? (await navigator.serviceWorker?.getRegistration())?.active;

  let manifestHash: string | null;
  try {
    const res = await fetch("/version.json", { cache: "no-store" });
    if (!res.ok) return; // deploy target without a manifest — unknown, no prompt
    const body = (await res.json()) as { buildHash?: unknown };
    manifestHash = typeof body.buildHash === "string" ? body.buildHash : null;
  } catch {
    return; // offline / unreachable — unknown, never a false positive
  }

  if (evaluateBuildSkew(__IH_BUILD_HASH__, manifestHash) === "skew") {
    const registration = await ownRegistration();
    if (skewReported) return; // another check got here while this one waited
    if (registration && (registration.waiting || registration.installing)) return;
    // The new build took over while this waited; swClient reloads the page.
    if (registration && before && registration.active !== before) return;
    skewReported = true;
    console.error(
      `[pwa] build skew detected at ${context}: running bundle is ` +
        `${__IH_BUILD_HASH__}, server has ${manifestHash}. A stale ` +
        `service-worker cache is serving an old build — reload to update.`,
    );
    // A plain reload would be answered by the same old worker.
    showUpdatePrompt(() => {
      void Promise.resolve(registration?.unregister())
        .catch(() => false)
        .then(() => window.location.reload());
    });
  }
}

/** This site's worker, after asking the browser for a newer one. */
async function ownRegistration(): Promise<ServiceWorkerRegistration | undefined> {
  const registration = await navigator.serviceWorker?.getRegistration();
  await registration?.update().catch(() => undefined);
  return registration;
}
