// Persisted gallery manifest so an anonymous session survives a tab close
// (Ctrl+W) or reload. The original bytes and per-photo edits already live in
// IndexedDB (originalsStore / editPersistence); without this, though, the
// gallery LIST is React-only, so on return those bytes are orphaned and the app
// starts empty. This stores the lightweight list — the PhotoEntry array
// (thumbnails + content keys + metadata) plus the active id — so we can rebuild
// the gallery and offer a Resume prompt. PhotoEntry.thumbBlob is a Blob, which
// IndexedDB structured-clones natively.
import type { PhotoEntry } from "@/features/gallery/GalleryBar";

const DB_NAME = "image-horse-gallery";
const STORE = "manifest";
const KEY = "current";
const VERSION = 1;

export interface GalleryManifest {
  photos: PhotoEntry[];
  activeId: string | null;
  savedAt: number;
}

/** The gallery after a saved list is reopened. Photos imported while the app was
 *  still starting are already in `current` and may be newer than the saved list,
 *  so they stay: replacing the list dropped them (12-23). */
export function withSavedPhotos(saved: PhotoEntry[], current: PhotoEntry[]): PhotoEntry[] {
  const here = new Set(current.map((p) => p.id));
  return [...saved.filter((p) => !here.has(p.id)), ...current];
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
// A rejected open MUST NOT stay cached: `dbPromise` is returned to every later
// caller, so one transient failure (private-mode quota refusal, a storage
// eviction mid-open) wedged this store for the rest of the session with no way
// back. Clearing it on rejection makes the next call retry.
//
// `db.onclose` matters for the same reason from the other direction: browsers
// close idle IndexedDB connections on their own, and a cached CLOSED connection
// throws InvalidStateError on every transaction afterwards. Dropping the cache
// lets the next call reopen. Both guards compare identity before clearing, so a
// late event from an old connection cannot discard a newer one.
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

// An earlier session's gallery is kept until this page has reopened it or the
// user has let it go. An import can be saved before start-up has read the saved
// list, and writing only what is open then lost every earlier photo (12-24).
let earlierSettled = false;
/** Photos this page has saved: not the earlier session's, so removing one sticks. */
const savedHere = new Set<string>();

/** The user starts without the earlier gallery: the next save replaces it. */
export function declineSavedGallery(): void {
  earlierSettled = true;
}

export async function saveGalleryManifest(
  photos: PhotoEntry[],
  activeId: string | null,
): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    const put = (all: PhotoEntry[]) => {
      const manifest: GalleryManifest = { photos: all, activeId, savedAt: Date.now() };
      const req = store.put(manifest, KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    };
    if (earlierSettled) return put(photos);
    // Read and write in one transaction, so no other save lands in between.
    const req = store.get(KEY);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const earlier = ((req.result as GalleryManifest | undefined)?.photos ?? []).filter((p) => !savedHere.has(p.id));
      const open = new Set(photos.map((p) => p.id));
      // None saved, or already among the open photos: nothing left to keep.
      if (!earlier.some((p) => !open.has(p.id)) || earlier.some((p) => open.has(p.id))) earlierSettled = true;
      for (const p of photos) savedHere.add(p.id);
      put(earlierSettled ? photos : withSavedPhotos(earlier, photos));
    };
  });
}

export async function loadGalleryManifest(): Promise<GalleryManifest | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(KEY);
    req.onsuccess = () => resolve((req.result as GalleryManifest) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function clearGalleryManifest(): Promise<void> {
  declineSavedGallery();
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const req = tx.objectStore(STORE).delete(KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}
