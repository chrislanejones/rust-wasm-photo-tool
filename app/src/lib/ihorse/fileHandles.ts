// Which file on disk a `File` came from (Night 5, ADR-117 §6).
//
// The ways a project comes in hand the add funnel a `File`, which is a copy:
// it says nothing about where it lives. Where the browser also gives a handle
// to the file itself (the open picker, a drop in Chrome and Edge, a launch
// from the desktop), the way in attaches it here, and `openIhorseAsNewPhoto`
// takes it once the project has become a photo. Then the photo's first Ctrl+S
// writes back into the file it was opened from.
//
// A WeakMap: a `File` that never opens is collected with its handle.
import type { ProjectFileHandle } from "./saveTarget";

const attached = new WeakMap<File, Promise<ProjectFileHandle | null>>();

/** Link `file` to the file it was read from. A drop's handle arrives as a
 *  promise, which must be asked for during the drop event itself. */
export function attachFileHandle(
  file: File,
  handle: ProjectFileHandle | Promise<ProjectFileHandle | null | undefined>,
): void {
  attached.set(
    file,
    Promise.resolve(handle).then(
      (h) => (h && h.kind === "file" ? h : null),
      () => null,
    ),
  );
}

/** The file `file` came from, if a way in attached one. Once only. */
export async function takeFileHandle(file: File): Promise<ProjectFileHandle | null> {
  const handle = attached.get(file);
  if (!handle) return null;
  attached.delete(file);
  return handle;
}

interface HandleItem {
  readonly kind: string;
  getAsFile(): File | null;
  getAsFileSystemHandle?(): Promise<{ kind: string } | null>;
}

/**
 * The files in a drop, each linked to its file on disk where the browser can
 * say (Chrome and Edge). Call it synchronously in the drop handler: the item
 * list is emptied once the event ends. Only `.ihorse` files get a handle;
 * `wanted` says which files those are.
 */
export function filesFromDrop(data: DataTransfer | null, wanted: (f: File) => boolean): File[] {
  if (!data) return [];
  const items = Array.from((data.items ?? []) as ArrayLike<HandleItem>).filter((it) => it.kind === "file");
  if (items.length === 0) return Array.from(data.files ?? []);
  const files: File[] = [];
  for (const item of items) {
    const file = item.getAsFile();
    if (!file) continue;
    if (wanted(file) && typeof item.getAsFileSystemHandle === "function") {
      attachFileHandle(file, item.getAsFileSystemHandle() as Promise<ProjectFileHandle | null>);
    }
    files.push(file);
  }
  return files;
}
