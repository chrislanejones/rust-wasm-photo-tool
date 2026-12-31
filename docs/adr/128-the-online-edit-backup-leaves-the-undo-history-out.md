# ADR-128: The online edit backup leaves the undo history out

- **Status:** **Accepted** 2026-12-31 (ADR checklist, d31-backupundo, recommended). Built; one commit, revertible.
- **Date:** 2026-12-31
- **Deciders:** Chris
- **Relates to:** ADR-108 (redaction), ADR-112 (the archive's undo steps), [#781](https://github.com/chrislanejones/rust-wasm-photo-tool/pull/781) (the policy says what the backup holds)

## The question, in plain words

When someone is signed in with online features on, Image Horse keeps a backup of
each photo they edit on our server. That backup has the photo as it is now **and
every undo step**, so the older versions of the picture are on our server too.

Should the backup keep the undo steps, or only the photo as it is now?

## Why it matters

A person who blurs an address or erases a face thinks it is gone. The step before
the blur still has it, and that step is in the backup. Since #781 Settings and the
privacy policy say so plainly. This is about whether it should be true at all.

## The choices

| | What changes | What it costs |
| --- | --- | --- |
| **(a) Leave the undo steps out** (recommended) | The server holds only the photo as it is now, with its layers, text and shapes. Backups get smaller, and count for less of the person's storage | Open the photo on **another** computer, or after clearing this browser, and there is nothing to undo from before |
| **(b) Keep it as it is** | Nothing. The policy already says it | Older versions stay on the server |

Undo on the same computer is the same either way: it is saved in the browser, not
read from the backup.

## Decision

**(a).** Few people need to undo yesterday's step on a different
computer, and "the server has only what you see" is easier to trust than a
sentence in a policy.

## As built

- `useEditPersistence.ts` uploads an archive with no undo steps, redo steps or
  Time Machine branches. No format changes: an archive without them was always
  valid. The copy saved in the browser keeps everything.
- **The release before opens it.** v10.15's production build opened a backup
  without steps as the same picture, pixel for pixel, that it opens from one with
  them, and an edit and an undo after that work. Checked by hand on 12-31. The
  much older v9.84 reader is held to it in `editArchive.rollback.test.ts`.
- Four brush strokes on a small photo: 96,843 bytes with the steps, 25,148 without.
- An opened backup is saved in this browser straight away (`openedBackup.ts`).
  With nothing to undo, the autosave sees nothing to save, and the edit would have
  been gone again once signed out.
- History says "Undo steps stay on the computer they were made on" until there is
  a step to undo. It says so for that session; after a reload the photo opens from
  this browser like any other.
- Backups already on the server keep their old steps until the photo is backed up
  again or deleted. The policy says so. Clearing them deletes user data, so it is a
  separate question.
- What a layer, a shape or a mask covers is still in the backup, because the photo
  stays editable. The policy says that too.

## Pre-mortem

Somebody edits on a laptop, opens the photo on a desktop to undo a mistake, and
can't. They think the edit was damaged. What limits it: the History panel says
the steps stayed on the other computer, rather than showing an empty list.
