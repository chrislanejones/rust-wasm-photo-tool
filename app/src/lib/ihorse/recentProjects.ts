// Recent projects (Night 8, ADR-117 §9): the .ihorse files this app has saved
// into or opened with their handle, newest first, so one can be opened again
// with a click after a reload or after its photo was deleted.
//
// Each entry keeps the file's handle (a reference, not its bytes, as
// handleStore.ts keeps a photo's). After a reload the browser asks once before
// the page may use it; the click that opens the entry is the gesture it needs.
// Chrome and Edge only: a download leaves no handle, so elsewhere the list
// stays empty and nothing shows it.
//
// Its own database, apart from the photo → file pairs: those are forgotten
// with their photo, and this list is what outlives it. Every storage call
// fails quietly: a list that can't be kept is only a list for this page.
import { create } from "zustand";
import { toast } from "@/components/ui/sonner";
import { t } from "@/lib/i18n";
import { usePaletteActionsStore, type ProjectActions } from "@/features/commandPalette/paletteActions";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { attachFileHandle } from "./fileHandles";
import { isMissingFile, isUserCancel, projectHandleFor, projectHandlesSettled, type ProjectFileHandle } from "./saveTarget";

export const MAX_RECENT_PROJECTS = 10;

export interface RecentProject {
  /** Stable for one file: the palette's command id and the stored key. */
  readonly id: string;
  readonly name: string;
  /** When it was last saved into or opened. */
  readonly usedAt: number;
  readonly handle: ProjectFileHandle;
}

interface RecentState {
  list: readonly RecentProject[];
}

export const useRecentProjectsStore = create<RecentState>(() => ({ list: [] }));

const DB_NAME = "image-horse-recent-projects";
const STORE = "projects";

let dbPromise: Promise<IDBDatabase> | null = null;

/** The guards handleStore.ts uses: a failed open is not cached, and a
 *  connection the browser closed is dropped so the next call reopens. */
function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  const p = new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: "id" });
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onclose = () => {
        if (dbPromise === p) dbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
  });
  p.catch(() => {
    if (dbPromise === p) dbPromise = null;
  });
  dbPromise = p;
  return p;
}

async function inStore(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest | void): Promise<unknown> {
  if (typeof indexedDB === "undefined") return undefined;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = work(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req ? req.result : undefined);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

const isEntry = (v: unknown): v is RecentProject => {
  const e = v as Partial<RecentProject> | null;
  return !!e && typeof e.id === "string" && typeof e.name === "string" && typeof e.usedAt === "number" && e.handle?.kind === "file";
};

/** Changes run one after another, each on the list the last one left, so two
 *  saves close together can't both add the same file. Each step settles. */
let chain: Promise<void> = Promise.resolve();
function inTurn(step: () => Promise<void>): Promise<void> {
  chain = chain.then(step).catch((err) => console.warn("Recent projects:", err));
  return chain;
}

let loaded: Promise<void> | null = null;

/** Read the stored list, once per page. Never rejects. */
export function loadRecentProjects(): Promise<void> {
  loaded ??= inTurn(async () => {
    let rows: unknown[];
    try {
      rows = ((await inStore("readonly", (s) => s.getAll())) as unknown[] | undefined) ?? [];
    } catch {
      return;
    }
    const stored = rows.filter(isEntry).map(({ id, name, usedAt, handle }) => ({ id, name, usedAt, handle }));
    // One noted since the page opened is newer than any stored one, and a
    // stored row for the same file is the older copy of it.
    const now = useRecentProjectsStore.getState().list;
    const older: RecentProject[] = [];
    const kept: RecentProject[] = [];
    for (const s of stored) {
      let dup = false;
      for (const n of now) if (n.id === s.id || (await sameFile(n.handle, s.handle))) dup = true;
      (dup && !now.some((n) => n.id === s.id) ? older : kept).push(s);
    }
    const merged = [...now, ...kept.filter((s) => !now.some((n) => n.id === s.id))];
    merged.sort((a, b) => b.usedAt - a.usedAt);
    useRecentProjectsStore.setState({ list: merged.slice(0, MAX_RECENT_PROJECTS) });
    if (older.length) {
      await inStore("readwrite", (st) => {
        for (const o of older) st.delete(o.id);
      }).catch(() => undefined);
    }
  });
  return loaded;
}

async function sameFile(a: ProjectFileHandle, b: ProjectFileHandle): Promise<boolean> {
  if (a === b) return true;
  if (!a.isSameEntry) return false;
  try {
    return await a.isSameEntry(b);
  } catch {
    return false;
  }
}

const newId = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/** `handle` was just saved into or opened: put it first. The same file keeps
 *  its id, so the palette's entry for it stays the same command. */
export function noteRecentProject(handle: ProjectFileHandle): Promise<void> {
  // No waiting for the stored list here: that read is a turn of its own, and
  // it merges what was noted before it.
  return inTurn(async () => {
    const list = useRecentProjectsStore.getState().list;
    let same: RecentProject | undefined;
    for (const e of list) {
      if (await sameFile(e.handle, handle)) {
        same = e;
        break;
      }
    }
    // Later than the newest entry even within one millisecond, so a reload
    // sorts them as they were noted.
    const usedAt = Math.max(Date.now(), (list[0]?.usedAt ?? 0) + 1);
    const entry: RecentProject = { id: same?.id ?? newId(), name: handle.name, usedAt, handle };
    const next = [entry, ...useRecentProjectsStore.getState().list.filter((e) => e.id !== entry.id)];
    const dropped = next.slice(MAX_RECENT_PROJECTS);
    useRecentProjectsStore.setState({ list: next.slice(0, MAX_RECENT_PROJECTS) });
    try {
      await inStore("readwrite", (s) => {
        s.put({ id: entry.id, name: entry.name, usedAt: entry.usedAt, handle: entry.handle });
        for (const d of dropped) s.delete(d.id);
      });
    } catch {
      // A handle that can't be stored (a test's stand-in, or storage refused)
      // is on the list until the page reloads.
    }
  });
}

/** Take one entry off the list. The file itself is not touched. */
export function removeRecentProject(id: string): Promise<void> {
  useRecentProjectsStore.setState((s) => ({ list: s.list.filter((e) => e.id !== id) }));
  return inTurn(async () => {
    try {
      await inStore("readwrite", (s) => s.delete(id));
    } catch {
      // Left in the store, it comes back after a reload; nothing else breaks.
    }
  });
}

/** Empty the list. No file is touched, and photos keep their files. */
export function clearRecentProjects(): Promise<void> {
  useRecentProjectsStore.setState({ list: [] });
  return inTurn(async () => {
    try {
      await inStore("readwrite", (s) => s.clear());
    } catch {
      // As removeRecentProject.
    }
  });
}

/** The photo that already saves to this file, if one does. */
async function photoWithFile(handle: ProjectFileHandle): Promise<PhotoEntry | undefined> {
  await projectHandlesSettled();
  for (const photo of useGalleryStore.getState().photos) {
    const own = projectHandleFor(photo.id);
    if (own && (await sameFile(own, handle))) return photo;
  }
  return undefined;
}

/** May the page read and write this file? Asks when it must, so call it from
 *  the click: one prompt, and the photo it becomes saves without another. */
async function allowed(handle: ProjectFileHandle): Promise<boolean> {
  if (!handle.queryPermission || !handle.requestPermission) return true;
  if ((await handle.queryPermission({ mode: "readwrite" })) === "granted") return true;
  return (await handle.requestPermission({ mode: "readwrite" })) === "granted";
}

/** Open a recent project from a click. A file one of the photos already saves
 *  to shows that photo instead: a second copy would take the file off it
 *  ("one file, one photo"), edits and all. A file that is gone leaves the
 *  list. Otherwise the file goes through the add funnel with its handle, as
 *  Ctrl+O's does, and saves back into itself. True once it is opened or
 *  shown, so a dialog around the list can close. */
export async function openRecentProject(id: string): Promise<boolean> {
  const entry = useRecentProjectsStore.getState().list.find((e) => e.id === id);
  const project = usePaletteActionsStore.getState().project;
  if (!entry || !project) return false;
  // A second click while the first is still opening does nothing: the photo
  // holds the file only once its open finishes (open.ts), so until then the
  // "already open" check below can't see it and would open a second copy.
  if (opening.has(id)) return false;
  opening.add(id);
  let handedOff = false;
  try {
    const shown = await openOrShow(entry, project);
    handedOff = shown === "opening";
    return shown !== false;
  } finally {
    if (!handedOff) opening.delete(id);
  }
}

/** Entries whose open has started and not finished. */
const opening = new Set<string>();

async function openOrShow(entry: RecentProject, project: ProjectActions): Promise<"opening" | "shown" | false> {
  const { id, handle, name } = entry;
  try {
    const open = await photoWithFile(handle);
    if (open) {
      project.show(open);
      toast.info(t("files.recent.alreadyOpen", { name }));
      return "shown";
    }
    if (!(await allowed(handle))) {
      toast.error(t("files.recent.notAllowed", { name }));
      return false;
    }
    const file = await handle.getFile();
    attachFileHandle(file, handle);
    // Returned at once, so a dialog around the list can close; the entry stays
    // "opening" until the add funnel has finished, either way.
    void project.openFile(file).then(
      () => opening.delete(id),
      () => opening.delete(id),
    );
    return "opening";
  } catch (err) {
    if (isMissingFile(err)) {
      void removeRecentProject(id);
      toast.error(t("files.recent.gone", { name }));
      return false;
    }
    if (!isUserCancel(err)) {
      console.error("Open recent project failed:", err);
      toast.error(t("toast.project.openFailed", { message: err instanceof Error ? err.message : String(err) }));
    }
    return false;
  }
}

/** Tests only: an empty list and a fresh database connection. */
export function resetRecentProjectsForTests(): void {
  useRecentProjectsStore.setState({ list: [] });
  dbPromise = null;
  loaded = null;
  chain = Promise.resolve();
  opening.clear();
}
