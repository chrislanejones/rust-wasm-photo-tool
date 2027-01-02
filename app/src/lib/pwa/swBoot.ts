import { useGalleryStore } from "@/stores/useGalleryStore";
import { isServiceWorkerOn } from "./swSwitch";

// Service-worker bootstrap (ADR-130).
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
async function removeServiceWorker(): Promise<void> {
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

export function photoOpen(): boolean {
  const { activePhotoId, pendingImports } = useGalleryStore.getState();
  return activePhotoId !== null || pendingImports.length > 0;
}

/** A kill build's worker asks before it reloads a page (vite.config.ts). It can
 *  ask while the page is still starting, and silence means no, so this listens
 *  from the page's first script and does not wait for swClient. */
function answerKillBuild(): void {
  navigator.serviceWorker.addEventListener("message", (e: MessageEvent<{ type?: string }>) => {
    if (e.data?.type === "IH_MAY_RELOAD") e.ports[0]?.postMessage({ may: !photoOpen() });
  });
}

/** From before the app is drawn, so a press on a splash button counts. */
function watchForTouch(): () => boolean {
  let touched = false;
  const note = () => { touched = true; };
  for (const type of ["pointerdown", "keydown", "drop"]) {
    window.addEventListener(type, note, { capture: true, once: true });
  }
  return () => touched;
}

export function setupServiceWorker(): void {
  if (!("serviceWorker" in navigator)) return;
  if (!import.meta.env.PROD) return; // never in dev: HMR and a precache don't mix
  const on = isServiceWorkerOn();
  if (on) answerKillBuild();
  const touched = on ? watchForTouch() : () => false;

  window.addEventListener("load", () => {
    const work = on
      ? import("./swClient").then((m) => m.startServiceWorker(touched))
      : removeServiceWorker();
    // Never a broken app: without a worker this is an ordinary online session.
    work.catch((err: unknown) => console.error("[pwa] service worker", err));
  });
}
