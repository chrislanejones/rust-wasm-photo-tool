// @vitest-environment jsdom
//
// The developer playground (Night 2, Part A): each lab renders the real
// component against its fixture, one representative action reaches the log,
// Reset lands on the same state every time, and nothing the playground does
// touches the developer's real storage.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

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
let fx: typeof import("./fixtures");
beforeAll(async () => {
  pg = { ...(await import("./Playground")), ...(await import("./model")) }; // fixtures → isolate first
  iso = await import("./isolate");
  fx = await import("./fixtures");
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

// ── Voice Lab (docs/19 Phase II §4): the real controller, a fake recognizer ──
// No microphone and no WASM. Each test reads the action log, which records
// every recognizer call, so "never constructed" is something it can prove.
describe("Voice Lab", () => {
  const voice = (fixture: string) =>
    render(<pg.Playground initial={{ ...pg.INITIAL, lab: "Voice", fixture }} />);
  const press = () => fireEvent.click(screen.getByRole("button", { name: "Microphone" }));
  const hear = async (text: string, button: "Final" | "Interim" = "Final") => {
    fireEvent.change(screen.getByLabelText("It heard"), { target: { value: text } });
    fireEvent.click(screen.getByRole("button", { name: button, exact: true }));
    await act(async () => {});
  };
  const capability = () => screen.getByTestId("voice-lab-capability").textContent;
  const bubbleKind = () => screen.getByTestId("voice-lab-bubble").textContent;

  it("every fixture mounts, in light and dark and in the compact layout", () => {
    for (const fixture of Object.keys(fx.VOICE_FIXTURES)) {
      for (const theme of ["light", "dark"] as const) {
        const view = render(<pg.Playground initial={{ ...pg.INITIAL, lab: "Voice", fixture, theme }} />);
        fireEvent.click(screen.getByLabelText("Compact layout"));
        expect(screen.getByTestId("voice-lab")).toBeTruthy();
        view.unmount();
      }
    }
  });

  it("never chosen: the mic constructs nothing", () => {
    voice("never chosen");
    press();
    expect(capability()).toMatch(/blocked · not-chosen/);
    expect(log().join("\n")).not.toMatch(/constructed/);
  });

  it("unsupported browser: no recognizer, the mic says so", () => {
    voice("unsupported browser");
    expect(screen.getByRole("button", { name: "Microphone" }).getAttribute("aria-disabled")).toBe("true");
    press();
    expect(log().join("\n")).not.toMatch(/constructed/);
  });

  it.each(["remote blocked (online off)", "local pack missing", "local unsupported"])(
    "%s: blocked, nothing constructed, and no fallback to the other recognizer",
    async (fixture) => {
      voice(fixture);
      await act(async () => {});
      press();
      expect(capability()).toMatch(/^blocked/);
      expect(log().join("\n")).not.toMatch(/constructed|MAY SEND AUDIO OUT/);
      expect(bubbleKind()).toMatch(/blocked/);
    },
  );

  it("on-device ready, online off: every start stays on the device, and a typed command moves the real setting", async () => {
    voice("on-device ready, online off");
    await act(async () => {});
    press();
    expect(log()).toContain("recognizer #1 start (on this device)");
    await hear("brush size 40 pixels");
    expect(log()).toContain("toolSettings brushSize: 20 → 40");
    expect(log().join("\n")).not.toMatch(/MAY SEND AUDIO OUT/);
  });

  it("permission denied: the mic shows as blocked", async () => {
    voice("permission denied");
    press();
    await act(async () => {});
    expect(log()).toContain("recognizer #1 error not-allowed");
    expect(screen.getByRole("button", { name: "Microphone" }).getAttribute("aria-pressed")).toBe("false");
  });

  it("partial then final, and a duplicate event runs the command once", async () => {
    voice("browser recognition, online on");
    press();
    await hear("zoom", "Interim");
    expect(log().filter((l) => l === "action zoomIn")).toHaveLength(0);
    await hear("zoom in");
    fireEvent.click(screen.getByRole("button", { name: "Duplicate event" }));
    expect(log().filter((l) => l === "action zoomIn")).toHaveLength(1);
  });

  it("an ambiguous word runs nothing", async () => {
    voice("browser recognition, online on");
    press();
    await hear("theme");
    fireEvent.click(screen.getByRole("button", { name: "End" }));
    expect(bubbleKind()).toMatch(/nomatch/);
    expect(log().join("\n")).not.toMatch(/^action /m);
  });

  it("cancellation: Escape aborts, and a late final runs nothing", async () => {
    voice("browser recognition, online on");
    press();
    await hear("zoom in", "Interim");
    fireEvent.click(screen.getByRole("button", { name: "Escape" }));
    expect(log()).toContain("recognizer #1 abort");
    await hear("zoom in");
    expect(log().join("\n")).not.toMatch(/action zoomIn/);
  });

  it("policy transition: online off mid-sentence aborts the session", async () => {
    voice("browser recognition, online on");
    press();
    await hear("zoom", "Interim");
    fireEvent.click(screen.getByLabelText("Online features"));
    expect(log()).toContain("recognizer #1 abort");
    expect(capability()).toMatch(/blocked · remote-needs-online/);
    await hear("zoom in");
    expect(log().join("\n")).not.toMatch(/action zoomIn/);
  });

  it("confirmation: asks first, Enter runs it once, Escape cancels", async () => {
    voice("confirmation");
    press();
    await hear("reset zoom");
    expect(bubbleKind()).toMatch(/confirm/);
    expect(log().join("\n")).not.toMatch(/action zoomReset/);
    fireEvent.click(screen.getByRole("button", { name: "Enter" }));
    expect(log().filter((l) => l === "action zoomReset")).toHaveLength(1);

    press();
    await hear("reset zoom");
    fireEvent.click(screen.getByRole("button", { name: "Escape" }));
    expect(bubbleKind()).toMatch(/cancelled/);
    expect(log().filter((l) => l === "action zoomReset")).toHaveLength(1);
  });

  it("'disable AI' turns online features off without touching IndexedDB", async () => {
    voice("browser recognition, online on");
    press();
    await hear("disable AI");
    expect(log()).toContain("online features → off");
  });
});
