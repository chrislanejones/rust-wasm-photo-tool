import { engineWanted, whenEngineWanted } from "@/lib/engineGate";
import { usePairStore } from "@/features/pair/pairStore";
import { PACK_CACHE, photoOpen } from "./swBoot";
import { checkBuildSkew } from "./skew";
import { showUpdatePrompt } from "./updatePrompt";

// The page's half of the service worker, loaded only with the switch on
// (ADR-130). Two jobs: keep the editor pack filled on a device that edits, and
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

/** One at a time, in every tab: a clean-up must not run into the filling of a
 *  waiting build's files. */
function withPack<T>(work: () => Promise<T>): Promise<T> {
  return navigator.locks ? (navigator.locks.request(PACK_CACHE, work) as Promise<T>) : work();
}

/** This build's pack, once the engine is wanted: never on a phone. Files of
 *  builds before it go, unless a build is waiting: those may be its files, and
 *  its own first page cleans up. */
async function keepPack(registration: ServiceWorkerRegistration): Promise<void> {
  const manifest = await readManifest();
  // Another hash is a newer build's list; prepare() below fills that one.
  if (!manifest || manifest.buildHash !== __IH_BUILD_HASH__) return;
  await fillPack(manifest.pack);
  if (registration.waiting || registration.installing) return;
  const keep = new Set([...manifest.pack, ...manifest.lazy]);
  const cache = await caches.open(PACK_CACHE);
  for (const req of await cache.keys()) {
    if (!keep.has(new URL(req.url).pathname)) await cache.delete(req);
  }
}

/** Is the waiting build complete on this device? Otherwise switching and then
 *  losing the connection would leave an editor with no engine. The list must be
 *  that build's own: the server may have moved on to a later one. */
async function prepare(worker: ServiceWorker): Promise<boolean> {
  if (!engineWanted()) return true;
  const manifest = await readManifest();
  if (!manifest) return false;
  const waiting = await ask<{ buildHash: string }>(worker, "IH_BUILD");
  if (waiting?.buildHash !== manifest.buildHash) return false;
  try {
    await withPack(() => fillPack(manifest.pack));
    return true;
  } catch {
    return false;
  }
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

/** A worker that a later build has replaced never answers. */
const ANSWER_MS = 10_000;

/** Ask the waiting worker. `IH_SWITCH`: take over if this is the only tab.
 *  Null when it doesn't answer. */
function ask<T>(worker: ServiceWorker, type: "IH_BUILD" | "IH_TABS" | "IH_SWITCH"): Promise<T | null> {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = (e: MessageEvent<T>) => resolve(e.data);
    window.setTimeout(() => resolve(null), ANSWER_MS);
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
  const answer = await ask<{ alone: boolean }>(worker, "IH_SWITCH");
  // No answer yet is not a no: it may still take over, and then this reloads.
  if (answer?.alone !== false) return true;
  worker.removeEventListener("statechange", reload);
  return false;
}

/** `touched`: has the person pressed anything since the page began to load? */
export async function startServiceWorker(touched: () => boolean): Promise<void> {
  const settled = new Promise<void>((r) => window.setTimeout(r, BOOT_SETTLE_MS));

  // Before registering, and whether or not that works: a worker already
  // installed and serving an old build is the case this looks for.
  void settled.then(() => checkBuildSkew("boot"));

  const registration = await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });

  let busy = false;
  const offer = async (): Promise<void> => {
    const worker = registration.waiting;
    if (!worker || busy) return;
    busy = true;
    try {
      const complete = engineWanted();
      if (!(await prepare(worker))) return;
      await settled;
      if (registration.waiting !== worker) return;
      const clear = () => !touched() && nothingToLose();
      if (clear() && (await switchTo(worker, clear))) return;
      if (!(await ask<{ alone: boolean }>(worker, "IH_TABS"))?.alone) return;
      // A later build may have replaced this one while the question was up.
      showUpdatePrompt(() => void accept(worker, complete));
    } finally {
      busy = false;
      // A later build replaced it meanwhile, and its own offer found this one busy.
      if (registration.waiting && registration.waiting !== worker) void offer();
    }
  };

  /** `complete`: that build's engine was in place when the question came up. It
   *  isn't on a narrow window, which may have been widened since. */
  const accept = async (asked: ServiceWorker, complete: boolean): Promise<void> => {
    const worker = registration.waiting;
    if (worker && ((worker === asked && complete) || (await prepare(worker)))) await switchTo(worker);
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

  void whenEngineWanted().then(() => withPack(() => keepPack(registration))).catch((err: unknown) => console.warn(err));
  window.setInterval(() => {
    registration.update().then(offer, () => { /* offline: next time */ });
  }, UPDATE_POLL_MS);
}
