// Which file each photo saves to, kept across a reload (Night 5, ADR-117 §6).
//
// A FileSystemFileHandle can be stored in IndexedDB as it is: it is a
// reference to the file, not its bytes, and no file data is copied. After a
// reload the browser asks again before the page may write to it (the first
// Ctrl+S of a session shows its prompt), unless the person chose "Allow on
// every visit".
//
// Its own database, like the other stores (idbStorage.ts says why), so a
// failure here can never touch photos, edits or settings. Every call fails
// quietly: losing this list only means the next save asks where.
import type { FileStamp, ProjectFileHandle } from "./saveTarget";

const DB_NAME = "image-horse-project-files";
const STORE = "handles";
const VERSION = 1;

interface Row {
  handle: ProjectFileHandle;
  savedAt: number;
  /** Changed since it was saved into this file (Night 6). Absent in a row
   *  stored before that, which reads as "not known". */
  edited?: boolean;
  /** The file as this app last wrote or opened it (Night 7): a save that
   *  finds it different asks before it writes. Absent in a row stored before
   *  that, or when the file couldn't be read back. */
  stamp?: FileStamp;
}

/** A stored pair, and what the status bar last knew about it. */
export interface StoredProject {
  handle: ProjectFileHandle;
  edited: boolean | undefined;
  stamp: FileStamp | undefined;
}

const isStamp = (v: unknown): v is FileStamp =>
  !!v && typeof (v as FileStamp).lastModified === "number" && typeof (v as FileStamp).size === "number";

let dbPromise: Promise<IDBDatabase> | null = null;

/** The same guards as idbStorage.ts: a failed open is not cached, and a
 *  connection the browser closed is dropped so the next call reopens. */
function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  const p = new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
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

function run(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest | void): Promise<unknown> {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = work(tx.objectStore(STORE));
        tx.oncomplete = () => resolve(req ? req.result : undefined);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
  );
}

const available = () => typeof indexedDB !== "undefined";

/** One photo's writes run one after another, in the order they were asked
 *  for, so a failed write's cleanup can't land after, and undo, a newer
 *  write that worked. Each step settles; none rejects. */
const turns = new Map<string, Promise<void>>();
function inTurn(photoId: string, step: () => Promise<void>): Promise<void> {
  const next = (turns.get(photoId) ?? Promise.resolve()).then(step);
  turns.set(photoId, next);
  void next.finally(() => {
    if (turns.get(photoId) === next) turns.delete(photoId);
  });
  return next;
}

/** Keep `handle` as the file `photoId` saves to. A handle that can't be stored
 *  (a test's stand-in, or storage refused) still works until the page
 *  reloads; then the next save asks where. */
export function storeProjectHandle(photoId: string, handle: ProjectFileHandle, stamp?: FileStamp | null): Promise<void> {
  if (!available()) return Promise.resolve();
  return inTurn(photoId, () => putOrClear(photoId, handle, stamp ?? undefined));
}

async function putOrClear(photoId: string, handle: ProjectFileHandle, stamp: FileStamp | undefined): Promise<void> {
  try {
    const row: Row = { handle, savedAt: Date.now(), edited: false };
    if (stamp) row.stamp = { lastModified: stamp.lastModified, size: stamp.size };
    await run("readwrite", (s) => s.put(row, photoId));
  } catch (err) {
    // The photo may already have a stored file, from before a Save As. Left
    // there, the first Ctrl+S after a reload would write into the file the
    // person moved away from. Remove it, in a transaction of its own: one
    // with the failed write would roll back with it.
    try {
      await run("readwrite", (s) => s.delete(photoId));
    } catch (again) {
      console.warn("Couldn't update which file this photo saves to:", err, again);
    }
  }
}

export function deleteStoredProjectHandle(photoId: string): Promise<void> {
  if (!available()) return Promise.resolve();
  return inTurn(photoId, async () => {
    try {
      await run("readwrite", (s) => s.delete(photoId));
    } catch {
      // Nothing to undo: a leftover row names a photo that no longer exists.
    }
  });
}

/** Note on the stored row whether the photo has changed since it was saved
 *  into its file, so a reload's status bar can say so. In turn with the
 *  photo's other writes; a photo with no stored row has nothing to note. */
export function setStoredProjectEdited(photoId: string, edited: boolean): Promise<void> {
  if (!available()) return Promise.resolve();
  return inTurn(photoId, async () => {
    try {
      await run("readwrite", (s) => {
        const req = s.get(photoId);
        req.onsuccess = () => {
          const row = req.result as Row | undefined;
          if (row && row.edited !== edited) s.put({ ...row, edited } satisfies Row, photoId);
        };
      });
    } catch {
      // A stored "saved" must not outlive a failed "edited": a reload would
      // read work that isn't in the file as saved. Remove the row instead, in
      // a transaction of its own (one with the failed write rolls back with
      // it): after a reload the photo has no file, and its next save asks.
      // A failed "saved" can stay as it is: it reads edited.
      if (!edited) return;
      try {
        await run("readwrite", (s) => s.delete(photoId));
      } catch (err) {
        console.warn("Couldn't note that this photo has changed since its save:", err);
      }
    }
  });
}

/** Every stored photo → file pair. Empty when the store can't be read. */
export async function loadStoredProjectHandles(): Promise<Map<string, ProjectFileHandle>> {
  const out = new Map<string, ProjectFileHandle>();
  for (const [id, { handle }] of await loadStoredProjects()) out.set(id, handle);
  return out;
}

/** Every stored pair, with its note. Empty when the store can't be read. */
export async function loadStoredProjects(): Promise<Map<string, StoredProject>> {
  const out = new Map<string, StoredProject>();
  if (!available()) return out;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).openCursor();
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) return;
        const row = cursor.value as Partial<Row> | undefined;
        if (typeof cursor.key === "string" && row?.handle?.kind === "file") {
          out.set(cursor.key, {
            handle: row.handle,
            edited: typeof row.edited === "boolean" ? row.edited : undefined,
            stamp: isStamp(row.stamp) ? row.stamp : undefined,
          });
        }
        cursor.continue();
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      // A connection the browser closes mid-read aborts with no error event.
      tx.onabort = () => reject(tx.error);
    });
  } catch {
    out.clear();
  }
  return out;
}

/** Tests only: drop the cached connection so a fresh fake database is used. */
export function resetHandleStoreForTests(): void {
  dbPromise = null;
  turns.clear();
}
