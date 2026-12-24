import { describe, expect, it } from "vitest";
import { batchScopeText, rowCounts } from "./batchScope";

describe("batchScopeText", () => {
  it("says nothing without Exceptions: the action's own label covers it", () => {
    expect(batchScopeText("shown", { main: 5, exceptions: 0 }, "main")).toBeNull();
    expect(batchScopeText("both", { main: 5, exceptions: 0 }, "main")).toBeNull();
  });

  it("shown: names the group that runs and the one left alone", () => {
    expect(batchScopeText("shown", { main: 3, exceptions: 2 }, "main")).toBe(
      "Main only: 3 of 5 photos. The 2 in Exceptions are left as they are.",
    );
    expect(batchScopeText("shown", { main: 4, exceptions: 1 }, "exceptions")).toBe(
      "Exceptions only: 1 of 5 photos. The 4 in Main are left as they are.",
    );
    expect(batchScopeText("shown", { main: 1, exceptions: 3 }, "exceptions")).toBe(
      "Exceptions only: 3 of 4 photos. The 1 in Main is left as it is.",
    );
  });

  it("shown: an empty group says where the photos are", () => {
    expect(batchScopeText("shown", { main: 0, exceptions: 2 }, "main")).toBe(
      "Main has no photos. Switch to Exceptions to run on its 2 photos.",
    );
    expect(batchScopeText("shown", { main: 0, exceptions: 1 }, "exceptions")).toBe("Exceptions only: all 1 photo.");
  });

  it("both: one pass, each group with its own settings", () => {
    expect(batchScopeText("both", { main: 3, exceptions: 2 }, "main")).toBe(
      "One pass: Main 3 and Exceptions 2, each with its own settings.",
    );
    // The shown group does not change a both-group run's sentence.
    expect(batchScopeText("both", { main: 3, exceptions: 2 }, "exceptions")).toBe(
      batchScopeText("both", { main: 3, exceptions: 2 }, "main"),
    );
    expect(batchScopeText("both", { main: 0, exceptions: 4 }, "main")).toBe(
      "One pass: all 4 photos are Exceptions and use the Exceptions settings.",
    );
  });
});

describe("rowCounts", () => {
  const messages = {
    resized: "batch.resize.count.resized",
    kept: "batch.resize.count.kept",
    skipped: "batch.resize.count.skipped",
    failed: "batch.resize.count.failed",
  } as const;
  type Row = { status: keyof typeof messages };

  it("counts each status that occurred, in the order of the messages", () => {
    const rows: Row[] = [{ status: "kept" }, { status: "resized" }, { status: "failed" }, { status: "resized" }];
    expect(rowCounts(rows, messages)).toBe("2 resized · 1 kept (would have grown) · 1 failed");
  });

  it("is empty before a run", () => {
    expect(rowCounts([] as Row[], messages)).toBe("");
  });

  it("ignores a status it has no message for", () => {
    expect(rowCounts([{ status: "resized" }, { status: "pending" as "kept" }], messages)).toBe("1 resized");
  });
});
