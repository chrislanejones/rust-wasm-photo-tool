// Files the operating system hands the installed app (Night 4, ADR-117 §6). The
// manifest's `file_handlers` names .ihorse, so double-clicking a project, or
// Open with → Image Horse, starts the app (or focuses it: `launch_handler`) and
// puts the file in `window.launchQueue`. It opens through the gallery's one add
// funnel like any other way in, with its handle attached (fileHandles.ts), so
// that the first Ctrl+S writes back into that same file.
//
// Chrome and Edge on a computer, installed app only. Everywhere else there is
// no launchQueue and this does nothing.
import { attachFileHandle } from "./fileHandles";
import { isIhorseFile } from "./format";
import type { ProjectFileHandle } from "./saveTarget";

interface LaunchParams {
  readonly files?: readonly ProjectFileHandle[];
}

type LaunchWindow = Window & {
  launchQueue?: { setConsumer(consumer: (params: LaunchParams) => void): void };
};

/** Opens one file through the add funnel. */
export type OpenLaunchedFile = (file: File) => Promise<unknown>;

/**
 * Start taking launched files. Call it ONCE per page: each call replaces the
 * consumer, and a launch is delivered to whichever consumer is set when it
 * arrives (files that came before the first call wait in the queue). Returns
 * false where the browser has no launch queue.
 */
export function listenForLaunchedFiles(open: OpenLaunchedFile, win: Window = window): boolean {
  const queue = (win as LaunchWindow).launchQueue;
  if (!queue) return false;
  queue.setConsumer((params) => {
    void openInOrder(params.files ?? [], open);
  });
  return true;
}

async function openInOrder(handles: readonly ProjectFileHandle[], open: OpenLaunchedFile): Promise<void> {
  for (const handle of handles) {
    if (handle.kind !== "file") continue;
    let file: File;
    try {
      file = await handle.getFile();
    } catch (err) {
      // Moved or deleted between the double-click and now. Nothing to open.
      console.error("A launched file could not be read:", err);
      continue;
    }
    // open.ts keeps the handle once the project is a photo. Not for a .psd
    // or .ora: a project saved over one would no longer be that file.
    if (isIhorseFile(file)) attachFileHandle(file, handle);
    await open(file);
  }
}
