# ADR-128: The online edit backup leaves the undo history out

- **Status:** **Proposed** 2026-12-31 (card d31-backupundo, not answered yet). Nothing is built.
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

Open. (a) is recommended: few people need to undo yesterday's step on a different
computer, and "the server has only what you see" is easier to trust than a
sentence in a policy.

## If (a) is picked

- `useEditPersistence.ts` uploads an archive without its undo and redo steps. The
  copy saved in the browser keeps them.
- Opening a backup that has no steps must work in the release before it too
  (ADR-118). That gets checked before anything ships.
- Backups already on the server keep their old steps until the photo is saved
  again. Clearing those is a separate job, and deletes user data, so it is asked
  about separately.
- Settings, the privacy policy and `shared/networkPaths.ts` say the new thing, in
  every language, in the same pull request.

## Pre-mortem

Somebody edits on a laptop, opens the photo on a desktop to undo a mistake, and
can't. They think the edit was damaged. What limits it: the History panel says
the steps stayed on the other computer, rather than showing an empty list.
