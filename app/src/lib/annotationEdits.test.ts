import { describe, expect, it, vi } from "vitest";
import { commitAnnotationEdits, registerAnnotationCommit } from "./annotationEdits";

describe("annotationEdits — commit open text/shape edits before Copy / Export", () => {
  it("runs every registered commit in order, awaiting each, and survives a failing one", async () => {
    const order: string[] = [];
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const offA = registerAnnotationCommit(async () => {
      await Promise.resolve();
      order.push("text");
    });
    const offB = registerAnnotationCommit(async () => {
      throw new Error("boom");
    });
    const offC = registerAnnotationCommit(async () => {
      order.push("shape");
    });
    await commitAnnotationEdits();
    expect(order).toEqual(["text", "shape"]);
    expect(warn).toHaveBeenCalledTimes(1);
    offA();
    offB();
    offC();
    order.length = 0;
    await commitAnnotationEdits();
    expect(order).toEqual([]);
    warn.mockRestore();
  });
});
