// @vitest-environment jsdom
//
// The developer playground (Night 2, Part A): each lab renders the real
// component against its fixture, one representative action reaches the log,
// Reset lands on the same state every time, and nothing the playground does
// touches the developer's real storage.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

vi.hoisted(() => {
  vi.stubEnv("VITE_CONVEX_URL", "");
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "");
});
afterAll(() => vi.unstubAllEnvs());

// The real storage, captured BEFORE the playground's isolate.ts replaces it.
// A sentinel in it must survive everything below, and no key may be added.
const realLocal = window.localStorage;
realLocal.setItem("ih-sentinel", "untouched");
const realKeysBefore = Object.keys(realLocal).sort();

let pg: typeof import("./Playground") & typeof import("./model");
let iso: typeof import("./isolate");
beforeAll(async () => {
  pg = { ...(await import("./Playground")), ...(await import("./model")) }; // fixtures → isolate first
  iso = await import("./isolate");
});

const log = () => within(screen.getByTestId("action-log")).queryAllByRole("listitem").map((li) => li.textContent);

it("swaps every storage the stores could reach for an in-memory one", () => {
  expect(window.localStorage).toBe(iso.playgroundStorage);
  expect(window.localStorage).not.toBe(realLocal);
  expect(() => window.indexedDB.open("image-horse")).toThrow(/never opens IndexedDB/);
});

it("Brush Lab: picking a stabilizer level logs the field it would write", () => {
  render(<pg.Playground />);
  expect(screen.getByTestId("mock-engine-badge").textContent).toMatch(/Mock engine/);
  const group = screen.getByRole("radiogroup", { name: "Stroke Stabilizer" });
  fireEvent.click(within(group).getByRole("radio", { name: "High" }));
  expect(log()).toContain('onChange paintStabilizer: "off" → "high"');
});

it("Panel Lab: the narrow width applies, and a disabled Perspective panel renders", () => {
  render(<pg.Playground initial={{ ...pg.INITIAL, lab: "Panel", panel: "Perspective", disabled: true, width: 220 }} />);
  expect(screen.getByTestId("panel-frame").style.width).toBe("220px");
  expect(screen.getByRole("region", { name: "Panel Lab" }).textContent).toMatch(/Perspective|corner/i);
});

it("Panel Lab: a scaffolded panel (src/dev/example-panel) shows up with nothing registered", async () => {
  expect(pg.PANELS).toContain("Example Panel");
  render(<pg.Playground initial={{ ...pg.INITIAL, lab: "Panel", panel: "Example Panel" }} />);
  expect(await screen.findByRole("radiogroup", { name: "Example Panel" })).toBeTruthy();
});

it("Menu Lab: the real resolver picks the surface, and a command reaches the log", () => {
  render(<pg.Playground initial={{ ...pg.INITIAL, lab: "Menu", fixture: "mid-stroke" }} />);
  expect(screen.getByTestId("menu-resolution").textContent).toMatch(/defer/);

  fireEvent.change(screen.getByLabelText("Fixture"), { target: { value: "image, empty canvas" } });
  expect(screen.getByTestId("menu-resolution").textContent).toMatch(/compact · tile brush/);
  fireEvent.click(screen.getByRole("button", { name: "Open at centre" }));
  fireEvent.click(screen.getByRole("button", { name: /^Undo/ }));
  expect(log()).toContain("command undo");
});

it("Reset is deterministic: same view, empty log, clean storage, every time", () => {
  render(<pg.Playground />);
  // React's useId values are per mount; a remount renumbers them and nothing
  // else. Every other byte of the lab must come back identical.
  const snapshot = () => document.querySelector("main")!.innerHTML.replace(/_r_[0-9a-z]+_/g, "_r_");
  const clean = snapshot();
  for (let round = 0; round < 2; round++) {
    fireEvent.click(screen.getByRole("radio", { name: "Low" }));
    window.localStorage.setItem("scribble", String(round));
    expect(snapshot()).not.toBe(clean);
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(snapshot()).toBe(clean);
    expect(window.localStorage.getItem("scribble")).toBeNull();
  }
});

it("never touched the developer's real storage", () => {
  expect(realLocal.getItem("ih-sentinel")).toBe("untouched");
  expect(Object.keys(realLocal).sort()).toEqual(realKeysBefore);
});
