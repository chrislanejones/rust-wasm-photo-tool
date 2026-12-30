import { v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { getUser, requireUser } from "./users";
import { assertNotOverQuota, assertStorageQuota } from "./storageQuota";
import { deleteStoredFiles, isStoredFileReferenced } from "./storedFiles";
import type { DeletedFiles } from "./testAccount";
import { fileSize, referenceDelta, settleStoredBytes } from "./storageUsage";

/** Delete a file an edit no longer points at, unless some row still does. Call
 *  AFTER the edit's row is deleted or patched, so that row does not count. */
async function dropUnreferencedFile(ctx: MutationCtx, id: Id<"_storage">): Promise<DeletedFiles> {
  return (await isStoredFileReferenced(ctx, id)) ? { files: 0, bytes: 0 } : await deleteStoredFiles(ctx, [id]);
}

/** Delete one edit: its row, then its archive file unless another row uses it
 *  (as `deleteShareRecord` does), in the caller's transaction.
 *  THE delete path for `photo_edits` — `remove`, `clearAll` and the
 *  test-account wipe (testAccountWipe.ts) all call this, so a file goes with
 *  the last row that uses it, never before. */
export async function deletePhotoEditRecord(ctx: MutationCtx, edit: Doc<"photo_edits">): Promise<DeletedFiles> {
  const size = await fileSize(ctx, edit.storageId);
  await ctx.db.delete(edit._id);
  const freed = await dropUnreferencedFile(ctx, edit.storageId);
  await settleStoredBytes(ctx, edit.userId, await referenceDelta(ctx, edit.userId, { removed: edit.storageId, size }));
  return freed;
}

/** Returns a short-lived upload URL for storing a canvas archive.
 *  Auth-gated: only signed-in users can mint upload URLs (prevents anonymous
 *  clients from pushing orphaned blobs into storage). Refuses an account
 *  already over its storage quota; the exact check is in `save`, where the
 *  file's size is known (convex/storageQuota.ts explains why). */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    await assertNotOverQuota(ctx, user);
    return await ctx.storage.generateUploadUrl();
  },
});

/**
 * Delete an archive that was uploaded but never pointed at.
 *
 * THE HOLE THIS CLOSES. `savePhotoEdit` uploads the archive FIRST and commits
 * the pointer SECOND (`save`, above). Any failure between the two strands a
 * `_storage` file that nothing will ever reference, and `crons.ts` is empty, so
 * nothing sweeps it. That is what produced 3,535 MB of orphans — 97% of all
 * stored bytes — which exceeded the Convex free plan on 2026-08-05, disabled
 * every deployment on the account, and took an unrelated production site down
 * with it. Rate-limiting the uploads slowed the rate; only this closes the hole.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * WHY THIS REFUSES INSTEAD OF JUST DELETING
 * ─────────────────────────────────────────────────────────────────────────
 *
 * The caller reaches this from a `catch`, and the commonest way into that catch
 * is v7.57's 8-second `withTimeout` around `save`. A client-side timeout does
 * NOT mean the mutation failed — it very often means it is still in flight and
 * lands a moment later. Deleting unconditionally would then leave a `photo_edits`
 * row pointing at a file that no longer exists: an archive that reads as present
 * and decodes to nothing. That is strictly worse than the orphan it was trying
 * to prevent, because an orphan only costs bytes.
 *
 * So this deletes only what it can prove is unreferenced, checked inside the
 * same transaction as the delete. If `save` did land, the row references the
 * file, and this refuses and says so.
 *
 * The scan is also the AUTHORISATION check, and that is not incidental. A bare
 * storage id carries no owner — there is no ownership record for a file that no
 * row points at — so "delete this id for me" cannot be verified against the
 * caller. Checking every referencing table closes it from the other side: the
 * only ids this can delete are ones nobody references, which are garbage by
 * definition. A caller passing someone else's live storage id gets a refusal.
 *
 * One index lookup per storage-id field, not a scan. This used to read the
 * first 2,000 rows of each table, on the grounds that the tables were small —
 * and a file referenced by row 2,001 then read as unreferenced and was deleted
 * under a live record. A lookup's answer does not depend on the table's size.
 * `.first()`, not `.unique()`: one file can be referenced by several rows (an
 * AI job's input and output, two jobs on the same frame), and any one is enough
 * to refuse.
 */
export const discardFailedUpload = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    await requireUser(ctx);
    const id = args.storageId;

    const referenced = await isStoredFileReferenced(ctx, id);
    if (referenced) return { deleted: false, reason: "referenced" };

    await ctx.storage.delete(id);
    return { deleted: true, reason: "unreferenced" };
  },
});

/** Upsert the canvas state for a photo (replaces any previous storage blob).
 *  Enforces the account's storage quota before anything is written: the
 *  previous archive is counted as freed when no other row of the account uses it.
 *
 *  A save naming the file the record ALREADY holds — a retry, or a save that
 *  timed out on the client and was sent again — must not delete "the previous
 *  archive", because that is the archive it was just asked to keep. It used to,
 *  and left the record pointing at nothing. Such a save writes no new file, so
 *  it only updates the dimensions if they changed, and writes nothing if not. */
export const save = mutation({
  args: {
    photoKey: v.string(),
    storageId: v.id("_storage"),
    canvasW: v.number(),
    canvasH: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const existing = await ctx.db
      .query("photo_edits")
      .withIndex("by_userId_photoKey", (q) =>
        q.eq("userId", user._id).eq("photoKey", args.photoKey),
      )
      .unique();
    // Also confirms the incoming file exists — on the same-file path too, so a
    // retry against a file that has since vanished fails instead of reporting
    // a save that restores nothing.
    await assertStorageQuota(ctx, user, args.storageId, existing?.storageId);
    if (existing && existing.storageId === args.storageId) {
      if (existing.canvasW !== args.canvasW || existing.canvasH !== args.canvasH) {
        await ctx.db.patch(existing._id, {
          canvasW: args.canvasW,
          canvasH: args.canvasH,
          updatedAt: Date.now(),
        });
      }
    } else if (existing) {
      const replacedSize = await fileSize(ctx, existing.storageId);
      await ctx.db.patch(existing._id, {
        storageId: args.storageId,
        canvasW: args.canvasW,
        canvasH: args.canvasH,
        updatedAt: Date.now(),
      });
      await dropUnreferencedFile(ctx, existing.storageId);
      // One settle for the step: the new file in, the replaced one out.
      await settleStoredBytes(
        ctx,
        user._id,
        (await referenceDelta(ctx, user._id, { added: args.storageId })) +
          (await referenceDelta(ctx, user._id, { removed: existing.storageId, size: replacedSize })),
      );
    } else {
      await ctx.db.insert("photo_edits", {
        userId: user._id,
        photoKey: args.photoKey,
        storageId: args.storageId,
        canvasW: args.canvasW,
        canvasH: args.canvasH,
        updatedAt: Date.now(),
      });
      await settleStoredBytes(ctx, user._id, await referenceDelta(ctx, user._id, { added: args.storageId }));
    }
  },
});

/** Return the edit record + a signed download URL, or null. */
export const getEdit = query({
  args: { photoKey: v.string() },
  handler: async (ctx, args) => {
    const user = await getUser(ctx);
    if (!user) return null;
    const edit = await ctx.db
      .query("photo_edits")
      .withIndex("by_userId_photoKey", (q) =>
        q.eq("userId", user._id).eq("photoKey", args.photoKey),
      )
      .unique();
    if (!edit) return null;
    const downloadUrl = await ctx.storage.getUrl(edit.storageId);
    return { canvasW: edit.canvasW, canvasH: edit.canvasH, downloadUrl };
  },
});

/** Delete the edit + storage blob for a photo. */
export const remove = mutation({
  args: { photoKey: v.string() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const edit = await ctx.db
      .query("photo_edits")
      .withIndex("by_userId_photoKey", (q) =>
        q.eq("userId", user._id).eq("photoKey", args.photoKey),
      )
      .unique();
    if (edit) await deletePhotoEditRecord(ctx, edit);
  },
});

/** Delete all canvas edits + blobs for the current user. */
export const clearAll = mutation({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const edits = await ctx.db
      .query("photo_edits")
      .withIndex("by_userId_photoKey", (q) => q.eq("userId", user._id))
      .collect();
    for (const edit of edits) await deletePhotoEditRecord(ctx, edit);
  },
});
