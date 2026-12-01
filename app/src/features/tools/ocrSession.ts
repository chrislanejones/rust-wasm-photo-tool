// OCR's Extract Text, as seen from OUTSIDE the Tools panel.
//
// The OCR job lives in TextSettings: its own `useAIJob` instance, the
// v9.85 gates (plan, online features, engine loading — each a toast that
// says why), and the result it shows and copies. The canvas context menu
// offers the same Extract Text, and it must be THAT action — not a second
// job whose text would land nowhere, and not a second copy of the gates to
// drift. So the panel PUBLISHES its handler here while it is mounted in OCR
// mode, and clears it on unmount; the menu only calls it. Same pattern as
// the Pen's `penSession.ts`.
//
// Opening the menu reads this store and nothing else: no upload, no request.
import { create } from "zustand";

export interface OcrSessionState {
  /** The panel's own Extract Text, or null while the OCR panel isn't mounted. */
  extract: (() => void) | null;
  /** A job is uploading or running. */
  busy: boolean;
  /** The account can run OCR (signed in, Paid) — the panel's own `aiEnabled`.
   *  Only meaningful while `extract` is published. */
  aiEnabled: boolean;
  publish: (s: { extract: (() => void) | null; busy: boolean; aiEnabled: boolean }) => void;
}

export const useOcrSession = create<OcrSessionState>()((set) => ({
  extract: null,
  busy: false,
  aiEnabled: false,
  publish: ({ extract, busy, aiEnabled }) =>
    set(extract ? { extract, busy, aiEnabled } : { extract: null, busy: false, aiEnabled: false }),
}));
