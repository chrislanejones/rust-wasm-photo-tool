// @vitest-environment jsdom
//
// The badge field: keys and clicks, focus, the cap. Dragging needs real boxes:
// e2e/review-default.spec.ts.
import { describe, it, expect, afterEach } from "vitest";
import { useState } from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Clock } from "lucide-react";
import { BadgeField } from "./badge-field";

const OPTIONS = ["one", "two", "three", "four"].map((key) => ({ key, label: key.toUpperCase(), icon: Clock }));

function Harness({ start }: { start: string[] }) {
  const [value, setValue] = useState(start);
  return (
    <>
      <h3 id="h">Order</h3>
      <BadgeField aria-labelledby="h" options={OPTIONS} value={value} onChange={setValue} max={3} emptyHint="Nothing yet" />
    </>
  );
}
const field = () => screen.getByRole("list", { name: "Order" });
const chosen = () => [...field().querySelectorAll("[data-chosen]")].map((el) => el.getAttribute("data-chosen"));
const handle = (name: string) => within(field()).getByRole("button", { name });
const tray = (name: string) => screen.getByRole("button", { name });

afterEach(cleanup);

describe("BadgeField", () => {
  it("a click adds at the end, and every option stays on top", () => {
    render(<Harness start={[]} />);
    expect(screen.getByText("Nothing yet")).toBeTruthy();
    fireEvent.click(tray("Add TWO"));
    fireEvent.click(tray("Add ONE"));
    expect(chosen()).toEqual(["two", "one"]);
    expect(within(screen.getByRole("group", { name: "Available" })).getAllByRole("button")).toHaveLength(4);
    // A used one is inert.
    fireEvent.click(tray("TWO, already added"));
    expect(chosen()).toEqual(["two", "one"]);
  });

  it("at the most, the rest are off and say why", () => {
    render(<Harness start={["one", "two", "three"]} />);
    const four = tray("Add FOUR");
    expect(four.getAttribute("aria-disabled")).toBe("true");
    expect(document.getElementById(four.getAttribute("aria-describedby")!)?.textContent).toMatch(/3 is the most/);
    fireEvent.click(four);
    expect(chosen()).toEqual(["one", "two", "three"]);
  });

  it("arrows, Home and End reorder, keep focus, and stop at the ends", () => {
    render(<Harness start={["one", "two", "three"]} />);
    handle("ONE").focus();
    fireEvent.keyDown(handle("ONE"), { key: "ArrowLeft" });
    expect(chosen()).toEqual(["one", "two", "three"]);
    fireEvent.keyDown(handle("ONE"), { key: "ArrowRight" });
    expect(chosen()).toEqual(["two", "one", "three"]);
    expect(document.activeElement).toBe(handle("ONE"));
    expect(screen.getByRole("status").textContent).toBe("ONE, 2 of 3");
    fireEvent.keyDown(handle("ONE"), { key: "End" });
    expect(chosen()).toEqual(["two", "three", "one"]);
    fireEvent.keyDown(handle("ONE"), { key: "Home" });
    expect(chosen()).toEqual(["one", "two", "three"]);
  });

  it("the ✕ and Delete remove, and focus goes to a neighbor, then back up", () => {
    render(<Harness start={["one", "two"]} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove ONE" }));
    expect(chosen()).toEqual(["two"]);
    expect(document.activeElement).toBe(handle("TWO"));
    fireEvent.keyDown(handle("TWO"), { key: "Delete" });
    expect(chosen()).toEqual([]);
    expect(document.activeElement).toBe(tray("Add TWO"));
  });
});
