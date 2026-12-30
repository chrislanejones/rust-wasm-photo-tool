// The storage quota against the stored-bytes counter (ADR-101): the counter
// answers when the account has one, the old 2,000-row sum only when it does
// not, and an account that sum cannot finish is refused, never waved through.
import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { STORAGE_QUOTA_BYTES } from "./entitlement";
import schema from "./schema";

const modules = import.meta.glob("./**/*.*s");
const CAP = STORAGE_QUOTA_BYTES.free;

async function setup() {
  const t = convexTest(schema, modules);
  const alice = t.withIdentity({ subject: "user_alice" });
  const file = (bytes: number) =>
    t.run((ctx) => ctx.storage.store(new Blob([new Uint8Array(bytes)], { type: "image/png" })));
  const userId = await t.run((ctx) =>
    ctx.db.insert("users", { clerkId: "user_alice", tier: "free", dailyUsage: 0, usageResetAt: 0, createdAt: 0, updatedAt: 0 }),
  );
  const counterRow = () =>
    t.run((ctx) => ctx.db.query("storage_usage").withIndex("by_userId", (q) => q.eq("userId", userId)).unique());
  const counter = async () => (await counterRow())?.bytes ?? null;
  const setCounter = async (bytes: number) => {
    const row = await counterRow();
    await t.run(async (ctx) => {
      if (row) await ctx.db.patch(row._id, { bytes });
      else await ctx.db.insert("storage_usage", { userId, bytes, updatedAt: 0 });
    });
  };
  /** `n` one-byte cloud edits from before the counter existed. */
  const oldEdits = (n: number) =>
    t.run(async (ctx) => {
      for (let i = 0; i < n; i++) {
        const storageId = await ctx.storage.store(new Blob([new Uint8Array(1)]));
        await ctx.db.insert("photo_edits", { userId, photoKey: `old${i}`, storageId, canvasW: 1, canvasH: 1, updatedAt: 0 });
      }
    });
  const save = (photoKey: string, storageId: Id<"_storage">) =>
    alice.mutation(api.photoEdits.save, { photoKey, storageId, canvasW: 10, canvasH: 10 });
  const share = (storageId: Id<"_storage">) => alice.mutation(api.shares.create, { storageId, canvasW: 10, canvasH: 10 });
  const send = (storageId: Id<"_storage">) => alice.mutation(api.transfers.create, { storageId, name: "a.png" });
  return { t, alice, file, counter, setCounter, oldEdits, save, share, send };
}

const FULL = /cloud storage is full/i;

describe("the counter answers", () => {
  test("over the cap: every way of adding a file is refused", async () => {
    const { alice, file, setCounter, save, share, send } = await setup();
    await setCounter(CAP + 1);
    await expect(save("p", await file(1))).rejects.toThrow(FULL);
    await expect(share(await file(1))).rejects.toThrow(FULL);
    expect(await send(await file(1))).toMatchObject({ ok: false, reason: "storage-full", bytesLeft: 0 });
    await expect(alice.mutation(api.photoEdits.generateUploadUrl, {})).rejects.toThrow(FULL);
    await expect(alice.mutation(api.shares.generateUploadUrl, {})).rejects.toThrow(FULL);
    await expect(alice.mutation(api.transfers.generateUploadUrl, {})).rejects.toThrow(FULL);
  });

  test("to the byte: up to the cap is allowed, one more is refused", async () => {
    const { file, counter, setCounter, save } = await setup();
    await setCounter(CAP - 10);
    await expect(save("p", await file(11))).rejects.toThrow(FULL);
    await save("p", await file(10));
    expect(await counter()).toBe(CAP);
  });

  test("replacing a file a share still uses frees nothing", async () => {
    const { file, counter, setCounter, save, share } = await setup();
    const a = await file(100);
    await save("p", a);
    await share(a);
    await setCounter(CAP);
    await expect(save("p", await file(1))).rejects.toThrow(FULL);
    expect(await counter()).toBe(CAP);
  });

  test("a file the account already holds adds nothing: allowed at the cap and over it", async () => {
    const { file, counter, setCounter, save, share } = await setup();
    const a = await file(100), b = await file(30);
    await save("p", a);
    await share(a);
    await share(b);
    for (const used of [CAP, CAP + 1]) {
      await setCounter(used);
      await save("p", b); // a stays for its share, b was held already
      await share(b);
      await save("p", a);
      expect(await counter()).toBe(used);
    }
    await expect(share(await file(1)), "a new file is still refused").rejects.toThrow(FULL);
  });

  test("another account holding the file doesn't make it free", async () => {
    const { t, file, setCounter, share } = await setup();
    const a = await file(100);
    await t.withIdentity({ subject: "user_bob" }).mutation(api.shares.create, { storageId: a, canvasW: 10, canvasH: 10 });
    await setCounter(CAP);
    await expect(share(a)).rejects.toThrow(FULL);
  });

  test("2,001 files: under the cap is allowed, over it is refused", async () => {
    const { file, setCounter, oldEdits, save } = await setup();
    await oldEdits(2_001);
    await setCounter(2_001);
    await save("new", await file(5));
    await setCounter(CAP);
    await expect(save("newer", await file(5))).rejects.toThrow(FULL);
  }, 60_000);

  test("stays right after an upload and a delete, and the room comes back", async () => {
    const { alice, file, counter, save } = await setup();
    await save("a", await file(100));
    await save("b", await file(40));
    expect(await counter()).toBe(140);
    await alice.mutation(api.photoEdits.remove, { photoKey: "a" });
    expect(await counter()).toBe(40);
  });
});

describe("no counter yet", () => {
  test("2,001 files: refused, by every way of adding one", async () => {
    const { alice, file, counter, oldEdits, save, share, send } = await setup();
    await oldEdits(2_001);
    await expect(save("new", await file(5))).rejects.toThrow(FULL);
    await expect(share(await file(5))).rejects.toThrow(FULL);
    expect(await send(await file(5))).toMatchObject({ ok: false, reason: "storage-full", bytesLeft: 0 });
    await expect(alice.mutation(api.photoEdits.generateUploadUrl, {})).rejects.toThrow(FULL);
    expect(await counter()).toBeNull();
  }, 60_000);

  test("2,001 files: deleting one counts the account exactly, and uploads work again", async () => {
    const { alice, file, counter, oldEdits, save } = await setup();
    await oldEdits(2_001);
    await expect(save("new", await file(5))).rejects.toThrow(FULL);
    await alice.mutation(api.photoEdits.remove, { photoKey: "old0" });
    expect(await counter()).toBe(2_000);
    await save("new", await file(5));
    expect(await counter()).toBe(2_005);
  }, 60_000);

  test("exactly 2,000 files is still a full count: allowed", async () => {
    const { file, counter, oldEdits, save } = await setup();
    await oldEdits(2_000);
    await save("new", await file(5));
    expect(await counter()).toBe(2_005);
  }, 60_000);

  test("under 2,000 files: the old sum, to the byte", async () => {
    const { file, oldEdits, save } = await setup();
    await oldEdits(3);
    await expect(save("big", await file(CAP - 2))).rejects.toThrow(FULL);
    await save("fits", await file(CAP - 3));
  }, 60_000);
});
