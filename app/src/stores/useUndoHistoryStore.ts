// feat/243-cost (2b), ADR-112 §2: after an op-log resume the undo steps live
// only in the log, and the engine builds them for the saved archive a step at
// a time while the editor is idle (`lib/undoHistoryBuild`). This is what the
// rest of the app can read about that build.
//
// `pending` 0 = "undo history ready": the next save carries every step. A save
// before then writes what v9.84 wrote after a resume (no undo), so nothing is
// lost and nothing gets worse; `finished` bumps when a build ends, which is
// what the autosave watches to write the steps once they exist.
import { create } from "zustand";

interface UndoHistoryState {
  /** Steps the idle build still has to make. */
  pending: number;
  /** The photo the current (or last) build is for. */
  photoId: string | null;
  /** Bumped each time a build finishes with every step made. */
  finished: number;
  setPending: (photoId: string, pending: number) => void;
  markFinished: (photoId: string) => void;
  /** Photos opened this session from an online backup, which has no undo steps
   *  (ADR-128): History says where they are. */
  stepsElsewhere: ReadonlySet<string>;
  markStepsElsewhere: (photoId: string) => void;
}

export const useUndoHistoryStore = create<UndoHistoryState>((set, get) => ({
  pending: 0,
  photoId: null,
  finished: 0,
  setPending: (photoId, pending) => {
    const s = get();
    if (s.pending !== pending || s.photoId !== photoId) set({ pending, photoId });
  },
  markFinished: (photoId) => set({ pending: 0, photoId, finished: get().finished + 1 }),
  stepsElsewhere: new Set(),
  markStepsElsewhere: (photoId) => set({ stepsElsewhere: new Set(get().stepsElsewhere).add(photoId) }),
}));
