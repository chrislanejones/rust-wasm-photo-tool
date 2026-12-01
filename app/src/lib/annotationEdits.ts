// An annotation being edited in place — an open text box, a shape under its
// handles — is LEFT OUT of the composite while it is open (the engine skips
// `editing_text_id` / `editing_shape_id`, src/layer.rs). A click anywhere
// outside commits it, except on surfaces marked `data-text-panel` /
// `data-draw-panel`, which edit it live — and the compact canvas menu is one
// of those. So the menu's Copy to Clipboard and Export commit first, through
// here, or the image they produce would be missing the annotation.
//
// Separate from `pendingEdits` on purpose: that one runs on a photo switch,
// a look paste and a batch run, and this changes none of them.
type Committer = () => Promise<void>;

const committers = new Set<Committer>();

/** Register an editor's own commit (a no-op when nothing is open). Returns
 *  the unregister function — pass it straight back from a useEffect. */
export function registerAnnotationCommit(fn: Committer): () => void {
  committers.add(fn);
  return () => {
    committers.delete(fn);
  };
}

/** Commit every open annotation edit, in order. Never throws: a failed
 *  commit must not strand the copy or export behind it. */
export async function commitAnnotationEdits(): Promise<void> {
  for (const fn of [...committers]) {
    try {
      await fn();
    } catch (e) {
      console.warn("[annotation-edits] commit failed", e);
    }
  }
}
