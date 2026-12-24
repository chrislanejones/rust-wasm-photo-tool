// Installing the editor as an app (ADR-123, questions 1 (a) and 2 (a)).
//
// The browser offers a page's install dialog once, as a `beforeinstallprompt`
// event. It is held here, so the browser's own banner can't land on a first
// visit, and used by two things: the Install row in Settings › General, there
// whenever the browser allows it, and one note (features/install/InstallHost).
//
// THE NOTE COMES ONCE, on a second visit or later, once an edit has been
// saved, and never again: showing it is what spends it, whatever the answer.
// Per device, in localStorage, and not synced: one computer having the app
// says nothing about the next.
//
// A module store like updatePrompt.ts beside it, because the event arrives
// before React mounts. No service worker is involved (swBoot.ts stays dark).

/** Chrome's event. Not in lib.dom: no other engine has it. */
export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
}

const VISITS = "ih_install_visits";
const EDITED = "ih_install_edit_saved";
const OFFERED = "ih_install_offered";
/** This tab was counted already: a reload is not a second visit. */
const COUNTED = "ih_install_visit_counted";

let held: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

// Blocked storage reads as "not yet", so the note never comes.
const read = (key: string): string | null => {
  try { return localStorage.getItem(key); } catch { return null; }
};
/** Whether it was kept. */
const write = (key: string, value: string): boolean => {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
};

/** A tab another page opened starts with a COPY of that page's session storage,
 *  the "counted" mark included. Its first load is still a visit; a reload, or a
 *  later page in the same tab, isn't. */
function openedByAPage(): boolean {
  const nav = performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined;
  return !!window.opener && nav?.type === "navigate" && history.length === 1;
}

function countVisit(): void {
  try {
    if (sessionStorage.getItem(COUNTED) && !openedByAPage()) return;
    sessionStorage.setItem(COUNTED, "1");
  } catch { return; }
  write(VISITS, String(Math.min(2, Number(read(VISITS) ?? 0) + 1)));
}

/** Once, from main.tsx, before the browser can send its event. */
export function holdInstallPrompt(): void {
  countVisit();
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    held = e as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    held = null;
    noteOffered();
    emit();
  });
}

export function subscribeInstall(cb: () => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

/** The browser will install this page if asked. False once it is installed. */
export const canInstall = (): boolean => held !== null;

/** An edit is on disk: the person has work here worth coming back to. */
export function noteEditSaved(): void {
  if (read(EDITED)) return;
  write(EDITED, "1");
  emit();
}

/** The one note is about to be shown (or is not needed any more). False when
 *  that can't be kept: the note must then stay away, or it would come back. */
export const noteOffered = (): boolean => write(OFFERED, "1");

export const mayOfferInstall = (): boolean =>
  canInstall() && Number(read(VISITS) ?? 0) >= 2 && read(EDITED) !== null && read(OFFERED) === null;

/** Open the browser's own install dialog. Its event works once; the browser
 *  sends another if the page can still be installed. */
export function install(): void {
  const event = held;
  held = null;
  emit();
  void event?.prompt().catch(() => { /* the browser changed its mind */ });
}
