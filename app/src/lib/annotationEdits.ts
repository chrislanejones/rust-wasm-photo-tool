// An annotation being edited in place — an open text box, a shape under its
// handles — is LEFT OUT of the composite while it is open (the engine skips
// `editing_text_id` / `editing_shape_id`, src/layer.rs). A click anywhere
// outside commits it, except on surfaces marked `data-text-panel` /
// `data-draw-panel`, which edit it live — and the compact canvas menu is one
// of those. So the menu's Copy to Clipboard and Export commit first, through
// here, or the image they produce would be missing the annotation.
//
// A photo switch commits through here too (session/useImageSession), or the
// open annotation would stay on screen over the next photo.
//
// Separate from `pendingEdits` on purpose: that one also runs on a look paste
// and a batch run, and this changes neither.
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

const underWay = new Set<Promise<void>>();

/** Note a commit nobody awaits (a pointerdown outside, Enter). The edit reads
 *  closed from its first line on, so a second commit returns at once while the
 *  first is still writing; `commitAnnotationEdits` waits for it instead. */
export function noteCommit(commit: Promise<void>): void {
  underWay.add(commit);
  const done = () => void underWay.delete(commit);
  commit.then(done, done);
}

/** Commit every open annotation edit, in order, and wait for any commit already
 *  under way. Never throws: a failed commit must not strand the copy or export
 *  behind it. */
export async function commitAnnotationEdits(): Promise<void> {
  await Promise.allSettled([...underWay]);
  for (const fn of [...committers]) {
    try {
      await fn();
    } catch (e) {
      console.warn("[annotation-edits] commit failed", e);
    }
  }
}
