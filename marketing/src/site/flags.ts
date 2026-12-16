/** Product facts the copy depends on, in one place, so a page never claims
 *  more than the editor does.
 *
 *  PSD_IN_EDITOR: native PSD import and export in the editor. On 16 Dec 2026
 *  it is a plan (docs/22-Native-PSD-Plan.md), not built: PSD works only through
 *  the unpublished plugin. Pages that would say "the editor opens a .psd" read
 *  this and say what is true instead. Flip it in the same PR that ships it.
 *
 *  PRO_OPEN: whether Pro can be bought. Not yet. */
export const PSD_IN_EDITOR = false;
export const PRO_OPEN = false;
