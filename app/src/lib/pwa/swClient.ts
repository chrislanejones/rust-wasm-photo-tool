import { engineWanted, whenEngineWanted } from "@/lib/engineGate";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { usePairStore } from "@/features/pair/pairStore";
import { PACK_CACHE } from "./swBoot";
import { checkBuildSkew } from "./skew";
import { showUpdatePrompt } from "./updatePrompt";

// The page's half of the service worker, loaded only with the switch on
// (ADR-129). Two jobs: keep the editor pack filled on a device that edits, and
// decide when a new build takes over.
//
//   photo open, one tab        ask, as always; Yes reloads
//   just opened, no photo,
//   nothing touched, one tab   switch over without asking
//   another tab open           neither; looked at again every hour
//
// The worker itself counts the tabs and refuses while there is a second one
// (public/sw-switch.js), so no path here can swap a build under another tab.

/** The prompt and the boot checks wait for React to mount, and for a file the
 *  app was opened with to start loading. */
const BOOT_SETTLE_MS = 2500;

/** Long sessions never navigate, and a browser looks for a new worker only
 *  when a page loads. */
const UPDATE_POLL_MS = 60 * 60 * 1000;

interface BuildManifest {
  buildHash: string;
  /** The engine and its fonts: what a device that edits needs offline. */
  pack: string[];
  /** Cached the first time they are used (the AVIF encoders). */
  lazy: string[];
}

async function readManifest(): Promise<BuildManifest | null> {
  try {
    const res = await fetch("/version.json", { cache: "no-store" });
    if (!res.ok) return null;
    const m = (await res.json()) as Partial<BuildManifest>;
    return m.buildHash && Array.isArray(m.pack) && Array.isArray(m.lazy) ? (m as BuildManifest) : null;
  } catch {
    return null; // offline
  }
}

/** Put every missing file of `pack` in the cache. Throws when one won't come. */
async function fillPack(pack: string[]): Promise<void> {
  const cache = await caches.open(PACK_CACHE);
  for (const url of pack) {
    if (await cache.match(url)) continue;
    const res = await fetch(url);
    // The host answers an unknown path with index.html and a 200.
    if (!res.ok || res.headers.get("content-type")?.includes("text/html")) {
      throw new Error(`[pwa] ${url} is not in this build`);
    }
    await cache.put(url, res);
  }
}

/** This build's pack, once the engine is wanted: never on a phone. Files of
 *  builds before it go. */
async function keepPack(): Promise<void> {
  await whenEngineWanted();
  const manifest = await readManifest();
  // Another hash is a newer build's list; prepare() below fills that one.
  if (!manifest || manifest.buildHash !== __IH_BUILD_HASH__) return;
  await fillPack(manifest.pack);
  const keep = new Set([...manifest.pack, ...manifest.lazy]);
  const cache = await caches.open(PACK_CACHE);
  for (const req of await cache.keys()) {
    if (!keep.has(new URL(req.url).pathname)) await cache.delete(req);
  }
}

/** Is the waiting build complete on this device? Otherwise switching and then
 *  losing the connection would leave an editor with no engine. */
async function prepare(): Promise<boolean> {
  if (!engineWanted()) return true;
  const manifest = await readManifest();
  if (!manifest) return false;
  try {
    await fillPack(manifest.pack);
    return true;
  } catch {
    return false;
  }
}

function photoOpen(): boolean {
  const { activePhotoId, pendingImports } = useGalleryStore.getState();
  return activePhotoId !== null || pendingImports.length > 0;
}

/** Nothing a reload would take away: no photo, no dialog, no shared picture on
 *  screen, and no pairing link (its secret is only in memory). */
function nothingToLose(): boolean {
  return (
    !photoOpen() &&
    document.querySelector('[aria-modal="true"]') === null &&
    !new URLSearchParams(window.location.search).has("v") &&
    usePairStore.getState().invite === null
  );
}

/** Ask the waiting worker. `switch`: take over if this is the only tab. */
function ask(worker: ServiceWorker, type: "IH_TABS" | "IH_SWITCH"): Promise<boolean> {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = (e: MessageEvent<{ alone: boolean }>) => resolve(e.data.alone);
    worker.postMessage({ type }, [port2]);
  });
}

/** Hand this tab to the new build, unless another tab is open. The browser may
 *  take a while over it (an old worker that is busy finishes first), so the
 *  switch nobody asked for looks again before it reloads: `stillClear`. */
async function switchTo(worker: ServiceWorker, stillClear = () => true): Promise<boolean> {
  // `activated` and not controllerchange: a page loaded past the worker
  // (Shift-reload) has no controller to change.
  const reload = () => {
    if (worker.state !== "activated") return;
    if (stillClear()) window.location.reload();
    else showUpdatePrompt(() => window.location.reload());
  };
  worker.addEventListener("statechange", reload);
  const alone = await ask(worker, "IH_SWITCH");
  if (!alone) worker.removeEventListener("statechange", reload);
  return alone;
}

/** Started before the app is up, so a press on a splash button counts. */
function watchForTouch(): () => boolean {
  let touched = false;
  const note = () => { touched = true; };
  for (const type of ["pointerdown", "keydown", "drop"]) {
    window.addEventListener(type, note, { capture: true, once: true });
  }
  return () => touched;
}

export async function startServiceWorker(): Promise<void> {
  const touched = watchForTouch();
  const settled = new Promise<void>((r) => window.setTimeout(r, BOOT_SETTLE_MS));

  // Before registering, and whether or not that works: a worker already
  // installed and serving an old build is the case this looks for.
  void settled.then(() => checkBuildSkew("boot"));

  // A kill build's worker asks before it reloads a page (vite.config.ts).
  navigator.serviceWorker.addEventListener("message", (e: MessageEvent<{ type?: string }>) => {
    if (e.data?.type === "IH_MAY_RELOAD") e.ports[0]?.postMessage({ may: !photoOpen() });
  });

  const registration = await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });

  let busy = false;
  const offer = async (): Promise<void> => {
    const worker = registration.waiting;
    if (!worker || busy) return;
    busy = true;
    try {
      if (!(await prepare())) return;
      await settled;
      const clear = () => !touched() && nothingToLose();
      if (clear() && (await switchTo(worker, clear))) return;
      if (!(await ask(worker, "IH_TABS"))) return;
      showUpdatePrompt(() => void switchTo(worker));
    } finally {
      busy = false;
    }
  };

  const follow = (worker: ServiceWorker | null) => {
    worker?.addEventListener("statechange", () => {
      // With no active worker this is the first install: nothing to replace.
      if (worker.state === "installed" && registration.active) void offer();
    });
  };
  registration.addEventListener("updatefound", () => follow(registration.installing));
  follow(registration.installing);
  void offer(); // one may be waiting since last time

  void keepPack().catch((err: unknown) => console.warn(err));
  window.setInterval(() => {
    registration.update().then(offer, () => { /* offline: next time */ });
  }, UPDATE_POLL_MS);
}
