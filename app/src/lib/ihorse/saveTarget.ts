// Where a project's next save goes (Night 4, ADR-117 §6). In a browser with the
// File System Access API (Chrome and Edge on a computer) a save writes into a
// real file, and the next Ctrl+S writes into the same one. Anywhere else this
// module says "no", and a save is a download, as it was before.
//
// Nothing here builds a project or shows a toast: save.ts does both. This is
// the file half only, so a test can hand it a fake handle.
import { t } from "@/lib/i18n";
import { IHORSE_EXTENSION, IHORSE_MIMETYPE } from "./format";
import { deleteStoredProjectHandle, loadStoredProjects, storeProjectHandle } from "./handleStore";
import { forgetAllProjectFiles, forgetProjectFile, projectFileRemembered } from "./projectFile";

/** The part of a writable stream used here. */
interface ProjectWritable {
  write(data: Blob): Promise<void>;
  close(): Promise<void>;
  abort?(reason?: unknown): Promise<void>;
}

/** The part of `FileSystemFileHandle` used here. The DOM types this project
 *  builds against don't have the pickers yet, and a test passes a fake. */
export interface ProjectFileHandle {
  readonly kind: "file";
  readonly name: string;
  getFile(): Promise<File>;
  createWritable(): Promise<ProjectWritable>;
  queryPermission?(descriptor: { mode: "readwrite" }): Promise<PermissionState>;
  requestPermission?(descriptor: { mode: "readwrite" }): Promise<PermissionState>;
  isSameEntry?(other: ProjectFileHandle): Promise<boolean>;
}

/** The file as this app last wrote or opened it (Night 7). A save compares it
 *  with the file on disk: anything else that wrote to the file since (another
 *  tab, a sync service bringing another device's copy, another app) changes
 *  one or both. */
export interface FileStamp {
  readonly lastModified: number;
  readonly size: number;
}

export const stampOf = (file: File): FileStamp => ({ lastModified: file.lastModified, size: file.size });

type PickerTypes = { description: string; accept: Record<string, string[]> }[];

interface SavePickerOptions {
  suggestedName?: string;
  id?: string;
  startIn?: ProjectFileHandle;
  types?: PickerTypes;
}

interface OpenPickerOptions {
  id?: string;
  multiple?: false;
  types?: PickerTypes;
}

type PickerWindow = Window & {
  showSaveFilePicker?: (options?: SavePickerOptions) => Promise<ProjectFileHandle>;
  showOpenFilePicker?: (options?: OpenPickerOptions) => Promise<ProjectFileHandle[]>;
};

/** The one folder both pickers reopen in, and the one file type they offer. */
const PICKER_ID = "ihorse-project";
const pickerTypes = (): PickerTypes => [
  { description: t("files.project.pickerType"), accept: { [IHORSE_MIMETYPE]: [IHORSE_EXTENSION] } },
];

/** True where a save can write into a file the person picks. The pickers
 *  throw in a cross-origin frame and need a secure page. */
export function canSaveInPlace(win: Window = window): boolean {
  const w = win as PickerWindow;
  let topLevel: boolean;
  try {
    topLevel = w.self === w.top;
  } catch {
    topLevel = false;
  }
  return typeof w.showSaveFilePicker === "function" && w.isSecureContext && topLevel;
}

/** True where Open Project can use the browser's open picker, which gives the
 *  file itself, so the first save goes back into it (Night 5). */
export function canOpenWithHandle(win: Window = window): boolean {
  return canSaveInPlace(win) && typeof (win as PickerWindow).showOpenFilePicker === "function";
}

// ── Which file each photo saves to ─────────────────────────────────────────
// In memory for the lookup, which must not wait (the picker needs the key
// press's gesture), and in IndexedDB so it survives a reload (handleStore.ts,
// Night 5). After a reload the first Ctrl+S brings the browser's permission
// prompt, and every later one writes without asking.
const handles = new Map<string, ProjectFileHandle>();
/** Each photo's file as last written or opened here; none when not known (a
 *  pair stored before Night 7, or a file that couldn't be read back). */
const stamps = new Map<string, FileStamp>();
/** When each photo was last given a file, counted across the page: a later
 *  claim has a bigger number. A pair read from storage has none, so it is
 *  older than any claim made since the page opened. */
const claims = new Map<string, number>();
let lastClaim = 0;
/** "Is this the same file?" checks still running. A save waits for them. */
const checking = new Set<Promise<void>>();
let loaded: Promise<void> | null = null;

/** Read the stored pairs into memory, once per page. A pair set since the
 *  page opened wins over a stored one. Never rejects. */
export function loadRememberedProjectHandles(): Promise<void> {
  loaded ??= loadStoredProjects().then((stored) => {
    for (const [photoId, { handle, edited, stamp }] of stored) {
      if (handles.has(photoId)) continue;
      handles.set(photoId, handle);
      if (stamp) stamps.set(photoId, stamp);
      projectFileRemembered(photoId, handle.name, edited);
    }
  });
  return loaded;
}

/** The pairs as a save may trust them: the stored ones read, and every
 *  "one file, one photo" check finished, so no save writes into a file that
 *  another photo has just claimed. Never rejects. */
export async function projectHandlesSettled(): Promise<void> {
  await loadRememberedProjectHandles();
  while (checking.size) await Promise.allSettled([...checking]);
}

/** `photoId` now saves to `handle`, which holds the file as `stamp` read it
 *  (null: not known, and the next save writes without asking). */
export function rememberProjectHandle(photoId: string, handle: ProjectFileHandle, stamp: FileStamp | null = null): void {
  handles.set(photoId, handle);
  if (stamp) stamps.set(photoId, stamp);
  else stamps.delete(photoId);
  const claim = ++lastClaim;
  claims.set(photoId, claim);
  void storeProjectHandle(photoId, handle, stamp);
  // One file, one photo: when this photo now saves to a file another photo
  // saved to, the other one forgets it, so two photos never take turns
  // overwriting each other's project. Its next save asks where. The check
  // waits for the stored pairs, so a pair read late is checked too.
  if (!handle.isSameEntry) return;
  const check = loadRememberedProjectHandles().then(() => releaseOthers(photoId, handle, claim));
  checking.add(check);
  void check.finally(() => checking.delete(check));
}

async function releaseOthers(photoId: string, handle: ProjectFileHandle, claim: number): Promise<void> {
  const others = [...handles].filter(([id]) => id !== photoId);
  await Promise.all(
    others.map(async ([id, other]) => {
      const otherClaim = claims.get(id);
      const same = await handle.isSameEntry!(other).catch(() => false);
      // Only an older claim gives way: when two photos claim one file before
      // either check has run, the later one keeps it. And act only if nothing
      // changed meanwhile: this photo still holds this claim, and the other
      // still holds the file it held when compared.
      const older = otherClaim === undefined || otherClaim < claim;
      const unchanged =
        claims.get(photoId) === claim && handles.get(id) === other && claims.get(id) === otherClaim;
      if (same && older && unchanged) forgetProjectHandle(id);
    }),
  );
}

export function projectHandleFor(photoId: string | null | undefined): ProjectFileHandle | undefined {
  return photoId ? handles.get(photoId) : undefined;
}

export function projectStampFor(photoId: string | null | undefined): FileStamp | undefined {
  return photoId ? stamps.get(photoId) : undefined;
}

/** Whether the file still is as `stamp` says: "changed" when anything else
 *  wrote to it since. Throws NotFoundError when it is gone. */
export async function fileChangedSince(handle: ProjectFileHandle, stamp: FileStamp): Promise<"same" | "changed"> {
  const now = stampOf(await handle.getFile());
  return now.lastModified === stamp.lastModified && now.size === stamp.size ? "same" : "changed";
}

/** The file as it is after a write, for the next save to compare with. Null
 *  when it can't be read back: that save then writes without asking. */
export async function readStamp(handle: ProjectFileHandle): Promise<FileStamp | null> {
  try {
    return stampOf(await handle.getFile());
  } catch {
    return null;
  }
}

export function forgetProjectHandle(photoId: string): void {
  handles.delete(photoId);
  stamps.delete(photoId);
  claims.delete(photoId);
  forgetProjectFile(photoId);
  void deleteStoredProjectHandle(photoId);
}

/** Tests only: memory, not the store. */
export function forgetAllProjectHandles(): void {
  handles.clear();
  stamps.clear();
  claims.clear();
  checking.clear();
  forgetAllProjectFiles();
  loaded = null;
}

/** The person closed the picker or the permission prompt. Not an error. */
export function isUserCancel(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError";
}

/** The file the handle points at is gone (moved, renamed or deleted). */
export function isMissingFile(err: unknown): boolean {
  return err instanceof DOMException && err.name === "NotFoundError";
}

/** Ask where to save. Null when the person cancels. Call it straight from the
 *  key press or click: the picker needs a user gesture, and building the
 *  project first can take long enough for the gesture to run out. */
export async function pickSaveTarget(
  suggestedName: string,
  startIn?: ProjectFileHandle,
  win: Window = window,
): Promise<ProjectFileHandle | null> {
  const w = win as PickerWindow;
  if (!w.showSaveFilePicker) return null;
  try {
    return await w.showSaveFilePicker({
      suggestedName,
      // The picker reopens in the folder a project was last saved to.
      id: PICKER_ID,
      startIn,
      types: pickerTypes(),
    });
  } catch (err) {
    if (isUserCancel(err)) return null;
    throw err;
  }
}

/** Ask for a project to open, with the browser's open picker. Null when the
 *  person cancels. The handle comes back too, so the photo it becomes saves
 *  into it (Night 5). Call it from the click or key press, as the save
 *  picker. */
export async function pickOpenTarget(win: Window = window): Promise<ProjectFileHandle | null> {
  const w = win as PickerWindow;
  if (!w.showOpenFilePicker) return null;
  try {
    const [handle] = await w.showOpenFilePicker({ id: PICKER_ID, multiple: false, types: pickerTypes() });
    return handle ?? null;
  } catch (err) {
    if (isUserCancel(err)) return null;
    throw err;
  }
}

/** Make sure the page may write to `handle`, asking if it must. A handle the
 *  save picker gave is already writable; one that came from opening a file
 *  (the desktop, ADR-117 §6) is read-only until the person allows editing. */
export async function ensureWritable(handle: ProjectFileHandle): Promise<boolean> {
  if (!handle.queryPermission || !handle.requestPermission) return true;
  if ((await handle.queryPermission({ mode: "readwrite" })) === "granted") return true;
  return (await handle.requestPermission({ mode: "readwrite" })) === "granted";
}

/** Write `blob` over the file. The browser writes to a temporary file and
 *  swaps it in on close, so a failure part-way leaves the old file as it was. */
export async function writeToHandle(handle: ProjectFileHandle, blob: Blob): Promise<void> {
  const writable = await handle.createWritable();
  try {
    await writable.write(blob);
    await writable.close();
  } catch (err) {
    await writable.abort?.(err).catch(() => undefined);
    throw err;
  }
}
