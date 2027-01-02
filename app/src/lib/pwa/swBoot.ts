import { isServiceWorkerOn } from "./swSwitch";

// Service-worker bootstrap (ADR-129).
//
// SWITCH OFF, the default: nothing is registered, fetched or cached. The one
// thing this does is look for a worker of ours left from when the switch was
// on, and remove it. In a browser that never had one that is a question to the
// browser, not a request.
//
// SWITCH ON: lib/pwa/swClient.ts registers /sw.js and decides when a new build
// takes over. It is a dynamic import, so nobody else downloads it.
//
// KILL BUILD (VITE_ENABLE_SW=kill): the switch reads off for everyone, so every
// page that loads from it removes the worker. A page the worker is still
// serving runs the OLD build and never gets here; the self-removing /sw.js in
// that build is what reaches it (vite.config.ts, docs/runbooks/service-worker.md).

/** The engine, its fonts and the lazy encoders: everything the worker serves
 *  that is not in its precache. Named in vite.config.ts too. */
export const PACK_CACHE = "ih-editor-pack";

const OURS = /\/sw\.js$/;

/** Remove our worker and its caches, if this browser has them. */
export async function removeServiceWorker(): Promise<void> {
  const all = await navigator.serviceWorker.getRegistrations();
  const ours = all.filter((r) =>
    OURS.test((r.active ?? r.waiting ?? r.installing)?.scriptURL ?? ""),
  );
  await Promise.all(ours.map((r) => r.unregister()));
  if (typeof caches === "undefined") return;
  const names = await caches.keys();
  await Promise.all(
    names
      .filter((n) => n === PACK_CACHE || n.startsWith("workbox-precache"))
      .map((n) => caches.delete(n)),
  );
}

export function setupServiceWorker(): void {
  if (!("serviceWorker" in navigator)) return;
  if (!import.meta.env.PROD) return; // never in dev: HMR and a precache don't mix

  window.addEventListener("load", () => {
    const work = isServiceWorkerOn()
      ? import("./swClient").then((m) => m.startServiceWorker())
      : removeServiceWorker();
    // Never a broken app: without a worker this is an ordinary online session.
    work.catch((err: unknown) => console.error("[pwa] service worker", err));
  });
}
