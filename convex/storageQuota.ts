import { ConvexError } from "convex/values";
import type { MutationCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { entitlementOf, formatBytes, STORAGE_QUOTA_BYTES, storageQuotaVerdict } from "./entitlement";
import { counterBytes, referencesBy } from "./storageUsage";
import { roleOf } from "./users";

// ── Enforcing the advertised cloud storage quota ─────────────────────────────
//
// WHERE THE CHECK CAN BE EXACT. An upload URL is handed out BEFORE the browser
// has sent a byte, so at `generateUploadUrl` the size of the coming file is
// unknown and any check there is a guess. The size IS known once the file has
// landed: `_storage` records it, and the mutation that writes the pointer
// (`photoEdits.save`, `shares.create`) can read it inside the same transaction
// that commits the pointer. That is where the quota is enforced, exactly.
//
// The upload-URL mutations also make a cheap, coarse check — refuse an account
// that is ALREADY over its cap — so a full account does not upload 30 MB just
// to be told no. It is `>` not `>=`: an account exactly at its cap may still
// replace an edit with one the same size or smaller.
//
// A REFUSED UPLOAD LEAVES ITS FILE BEHIND. The refusal throws, and a throw
// rolls back the whole mutation, a storage delete included — so the refused
// file cannot be deleted here. The edit path's `discardFailedUpload` collects
// it (its storage id is known by then), and `storageSweep` catches anything
// else. Throwing is still right: the caller must see the refusal.
//
// WHAT COUNTS. Files the account can delete from inside the app: its photo
// edit archives, its share-link snapshots, and the photos waiting in its
// Transfer inbox (ADR-102). NOT its AI job frames — nothing
// in the app deletes those, so counting them would fill an account with bytes
// its owner has no way to free. Orphans count for nobody: a file no row points
// at has no owner on record.
//
// WHERE THE NUMBER COMES FROM (ADR-101). The account's stored-bytes counter
// (storageUsage.ts), one read whatever the account's size. An account the
// counter has not reached yet is summed from its rows, at most SUM_ROW_CAP per
// table. Past that the sum is not the account's size, so the account counts as
// FULL: refused, never waved through on a number known to be too small.
// Deleting any file counts such an account exactly (settleStoredBytes), as the
// backfill does.

/** Rows read per table when summing. The paid gallery holds 100 photos. */
const SUM_ROW_CAP = 2_000;

/** The sum over an account's rows, at most SUM_ROW_CAP per table. `complete`
 *  is false when a table holds more rows than that. */
async function sumStoredBytes(ctx: MutationCtx, userId: Id<"users">): Promise<{ bytes: number; complete: boolean }> {
  const edits = await ctx.db
    .query("photo_edits")
    .withIndex("by_userId_photoKey", (q) => q.eq("userId", userId))
    .take(SUM_ROW_CAP + 1);
  const shares = await ctx.db
    .query("shares")
    .withIndex("by_userId", (q) => q.eq("userId", userId))
    .take(SUM_ROW_CAP + 1);
  const transfers = await ctx.db
    .query("transfers")
    .withIndex("by_userId_createdAt", (q) => q.eq("userId", userId))
    .take(SUM_ROW_CAP + 1);
  const tables = [edits, shares, transfers];
  const ids = new Set(tables.flatMap((rows) => rows.slice(0, SUM_ROW_CAP).map((r) => r.storageId)));

  let bytes = 0;
  for (const id of ids) bytes += (await ctx.db.system.get("_storage", id))?.size ?? 0;
  return { bytes, complete: tables.every((rows) => rows.length <= SUM_ROW_CAP) };
}

/** Bytes this account holds, as far as the row window can tell. Exact up to
 *  SUM_ROW_CAP rows a table, short past it: the quota reads `quotaUsage`. */
export async function storedBytes(ctx: MutationCtx, userId: Id<"users">): Promise<number> {
  return (await sumStoredBytes(ctx, userId)).bytes;
}

/**
 * What the quota holds against an account whose cap is `cap`. `full` is set
 * when the account is too big to sum and has no counter: `usedBytes` is then
 * at least the cap, so nothing that adds bytes fits. Logs which source
 * answered, and no more than that.
 */
export async function quotaUsage(
  ctx: MutationCtx,
  userId: Id<"users">,
  cap: number,
): Promise<{ usedBytes: number; full: boolean }> {
  const counter = await counterBytes(ctx, userId);
  if (counter !== null) {
    console.log("storageQuota: answered by the counter");
    return { usedBytes: counter, full: counter > cap };
  }
  const { bytes, complete } = await sumStoredBytes(ctx, userId);
  if (complete) {
    console.log("storageQuota: no counter yet, answered by the row sum");
    return { usedBytes: bytes, full: bytes > cap };
  }
  console.warn(`storageQuota: no counter and more than ${SUM_ROW_CAP} rows in a table, treated as full`);
  return { usedBytes: Math.max(bytes, cap), full: true };
}

async function entitlementFor(ctx: MutationCtx, user: Doc<"users">) {
  return entitlementOf(user.tier, await roleOf(ctx, user), true);
}

/**
 * The exact check, at the moment a pointer is committed. Throws a readable
 * `ConvexError` when writing `incoming` would take the account over its cap.
 * `replacing` is the file the written row points at now, if any. Its bytes are
 * credited only when no other row of the account uses it: otherwise it stays.
 *
 * An `incoming` file the account already holds, in this row (a re-save) or
 * another, is counted already: it adds no bytes, so it passes even for an
 * account currently over its cap — refusing it would turn a harmless retry
 * into an error. The file must still exist; that check comes first on every
 * path.
 */
export async function assertStorageQuota(
  ctx: MutationCtx,
  user: Doc<"users">,
  incoming: Id<"_storage">,
  replacing?: Id<"_storage">,
): Promise<void> {
  const incomingMeta = await ctx.db.system.get(incoming);
  if (!incomingMeta) throw new ConvexError("That upload was not found in storage. Please try again.");
  if ((await referencesBy(ctx, user._id, incoming)) > 0) return;
  const freed = replacing && (await referencesBy(ctx, user._id, replacing)) === 1;
  const replacingMeta = freed ? await ctx.db.system.get(replacing) : null;

  const entitlement = await entitlementFor(ctx, user);
  const { usedBytes } = await quotaUsage(ctx, user._id, STORAGE_QUOTA_BYTES[entitlement]);
  const refusal = storageQuotaVerdict({
    usedBytes,
    replacingBytes: replacingMeta?.size ?? 0,
    incomingBytes: incomingMeta.size,
    entitlement,
  });
  if (refusal) throw new ConvexError(refusal);
}

/** The coarse check, before an upload URL is handed out. Refuses only an
 *  account already OVER its cap (or too big to sum), because the incoming size
 *  is unknown here. */
export async function assertNotOverQuota(ctx: MutationCtx, user: Doc<"users">): Promise<void> {
  const entitlement = await entitlementFor(ctx, user);
  const cap = STORAGE_QUOTA_BYTES[entitlement];
  const { usedBytes: used, full } = await quotaUsage(ctx, user._id, cap);
  if (full) {
    throw new ConvexError(
      `Your cloud storage is full: ${formatBytes(used)} used of ${formatBytes(cap)}. ` +
        `Delete a cloud edit or a share link to make room. Your work is still saved in this browser.`,
    );
  }
}
