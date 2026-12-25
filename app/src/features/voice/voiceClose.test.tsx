// @vitest-environment jsdom
//
// Esc and ✕ are part of the voice tool, in every state (Chris, 12-07-2026:
// "esc and x need to be part of the tool too"). Whatever is showing —
// listening, a hold, a destructive confirm, the text field, a miss, an error,
// what ran, the help sheet — Escape and the ✕ ("Close voice") end it with
// NO command run, the recognizer aborted, the mic indicator off and focus
// back on the Voice button. Escape is taken only while the tool is open, so
// with it closed Escape still reaches the canvas and menus underneath.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OWNS_ENTER_ATTR, OWNS_ESCAPE_ATTR } from "@/lib/ownsKeys";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setPaletteActions } from "@/features/commandPalette";
import { HOLD_MS, VoiceController } from "./VoiceHost";
import { MicButton } from "./MicButton";
import { pressVoice, releaseVoice, toggleVoice, useVoiceStore } from "./voiceStore";
import type { RecognitionLike, RecognitionResultEvent } from "./speech";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

const revertPhoto = vi.fn();
vi.mock("@/features/commandPalette", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/features/commandPalette")>();
  return {
    ...real,
    buildPaletteCommands: (ctx: Parameters<typeof real.buildPaletteCommands>[0]) => [
      ...real.buildPaletteCommands(ctx),
      {
        id: "test.revert-photo",
        label: "Revert Photo",
        group: "actions" as const,
        keywords: [],
        destructive: true,
        run: () => revertPhoto(),
      },
    ],
  };
});

const created: FakeRecognition[] = [];
const last = () => created[created.length - 1]!;
class FakeRecognition implements RecognitionLike {
  lang = "";
  continuous = true;
  interimResults = false;
  maxAlternatives = 1;
  aborted = false;
  onstart = null;
  onaudiostart: ((e: Event) => void) | null = null;
  onresult: ((e: RecognitionResultEvent) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: ((e: Event) => void) | null = null;
  constructor() {
    created.push(this);
  }
  start() {}
  stop() {
    this.onend?.(new Event("end"));
  }
  abort() {
    this.aborted = true;
    this.onend?.(new Event("end"));
  }
  interim(text: string) {
    const r = Object.assign([{ transcript: text }], { isFinal: false });
    act(() => this.onresult?.({ resultIndex: 0, results: [r] }));
  }
  say(text: string) {
    const r = Object.assign([{ transcript: text }], { isFinal: true });
    act(() => this.onresult?.({ resultIndex: 0, results: [r] }));
    act(() => this.onend?.(new Event("end")));
  }
  fail(error: string) {
    act(() => {
      this.onerror?.({ error });
      this.onend?.(new Event("end"));
    });
  }
}

const zoomIn = vi.fn();
const bubble = () => screen.queryByTestId("voice-bubble");
const voiceButton = () => screen.getByRole("button", { name: "Voice (Beta)" });
const closeButton = () => screen.getByRole("button", { name: "Close voice" });
const escape = () => act(() => void fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" }));
const clickClose = () => act(() => closeButton().click());

function mount() {
  render(
    <TooltipProvider>
      <MicButton standalone />
      <VoiceController compact={false} recognition={FakeRecognition} />
    </TooltipProvider>,
  );
}

/** Nothing ran, the tool is closed, the mic is off, focus is on Voice. */
function expectClosed() {
  expect(zoomIn).not.toHaveBeenCalled();
  expect(revertPhoto).not.toHaveBeenCalled();
  expect(bubble()).toBeNull();
  expect(useVoiceStore.getState().status).toBe("idle");
  expect(voiceButton().getAttribute("aria-pressed")).not.toBe("true");
  expect(document.activeElement).toBe(voiceButton());
}

beforeEach(() => {
  created.length = 0;
  revertPhoto.mockReset();
  zoomIn.mockReset();
  setPaletteActions({ undo: vi.fn(), redo: vi.fn(), zoomIn, zoomOut: vi.fn() });
  useVoiceStore.setState({ enabled: true, status: "idle", bubble: { kind: "hidden" }, helpOpen: false });
  localStorage.setItem("image-horse-voice-tip-seen", "1");
});
afterEach(() => {
  setPaletteActions(null);
  vi.useRealTimers();
});

const closers = [
  ["Escape", escape],
  ["the ✕", clickClose],
] as const;

describe.each(closers)("%s closes the voice tool", (_name, close) => {
  it("while listening: the recognizer is aborted, and a late result runs nothing", () => {
    mount();
    act(() => toggleVoice());
    const rec = last();
    rec.interim("zoom");
    close();
    expect(rec.aborted).toBe(true);
    rec.say("zoom in");
    expectClosed();
  });

  it("during hold to talk: the hold is cancelled, and the release runs nothing", () => {
    vi.useFakeTimers();
    mount();
    act(() => pressVoice());
    act(() => void vi.advanceTimersByTime(HOLD_MS + 10));
    const rec = last();
    rec.interim("zoom in");
    close();
    expect(rec.aborted).toBe(true);
    act(() => releaseVoice());
    expectClosed();
  });

  it("waiting on a destructive confirm: it is a no, and Enter afterwards runs nothing", () => {
    mount();
    act(() => toggleVoice());
    last().say("revert photo");
    expect(bubble()?.textContent).toContain("Revert Photo?");
    close();
    act(() => void fireEvent.keyDown(window, { key: "Enter" }));
    expectClosed();
  });

  it("with the text field open (the pencil)", () => {
    mount();
    act(() => toggleVoice());
    last().interim("zoom");
    act(() => screen.getByRole("button", { name: "Edit the words" }).click());
    expect(screen.getByTestId("voice-field")).toBeTruthy();
    close();
    expectClosed();
  });

  it("on a miss ('Try: …')", () => {
    mount();
    act(() => toggleVoice());
    last().say("make it pop");
    expect(bubble()?.textContent).toContain("Didn't match a command");
    close();
    expectClosed();
  });

  it("on an error", () => {
    mount();
    act(() => toggleVoice());
    last().fail("audio-capture");
    expect(bubble()?.textContent).toContain("No microphone found");
    close();
    expectClosed();
  });

  it("on what ran: it is dismissed (and stays run)", () => {
    mount();
    act(() => toggleVoice());
    last().say("zoom in");
    expect(zoomIn).toHaveBeenCalledOnce();
    zoomIn.mockReset();
    close();
    expectClosed();
  });
});

describe("the help sheet is on top", () => {
  it("Escape closes the sheet first, focus back on Voice; a second Escape closes the bubble", async () => {
    mount();
    act(() => toggleVoice());
    last().say("what can I say");
    expect(useVoiceStore.getState().helpOpen).toBe(true);
    escape();
    expect(useVoiceStore.getState().helpOpen).toBe(false);
    // Radix restores focus on the tick after the sheet unmounts.
    await act(async () => void (await new Promise((r) => setTimeout(r, 0))));
    expect(document.activeElement).toBe(voiceButton());
    escape();
    expectClosed();
  });
});

describe("the ✕ and its Esc keycap", () => {
  it("is a real button named 'Close voice', reachable by Tab, titled 'Close (Esc)', with an Esc keycap beside it", () => {
    mount();
    act(() => toggleVoice());
    const x = closeButton();
    expect(x.tagName).toBe("BUTTON");
    expect(x.getAttribute("tabindex")).not.toBe("-1");
    expect(x.getAttribute("title")).toBe("Close (Esc)");
    const cap = screen.getByTestId("voice-esc-cap");
    expect(cap.textContent).toBe("Esc");
    expect(cap.closest("[aria-hidden='true']")).not.toBeNull();
  });

  it.each(["listening", "done", "nomatch", "error", "confirm"] as const)("shows in the %s state", (state) => {
    mount();
    act(() => toggleVoice());
    if (state === "done") last().say("zoom in");
    if (state === "nomatch") last().say("make it pop");
    if (state === "error") last().fail("audio-capture");
    if (state === "confirm") last().say("revert photo");
    expect(useVoiceStore.getState().bubble.kind).toBe(state);
    expect(closeButton()).toBeTruthy();
    expect(screen.getByTestId("voice-esc-cap")).toBeTruthy();
  });
});

describe("Escape with the voice tool closed", () => {
  it("is not taken: it still reaches whatever is underneath", () => {
    mount();
    const seen = vi.fn();
    const under = (e: KeyboardEvent) => seen(e.defaultPrevented);
    window.addEventListener("keydown", under);
    act(() => void fireEvent.keyDown(document.body, { key: "Escape" }));
    window.removeEventListener("keydown", under);
    expect(seen).toHaveBeenCalledWith(false);
  });
});

describe("Escape with something underneath that listens on the window too (a shape being drawn)", () => {
  it.each(["before the bubble opened", "while it is open"])("bound %s: the first Escape is the bubble's alone, the second gets through", (when) => {
    mount();
    const under = vi.fn();
    if (when === "while it is open") act(() => toggleVoice());
    window.addEventListener("keydown", under, true);
    if (when !== "while it is open") act(() => toggleVoice());
    escape();
    expect(under).not.toHaveBeenCalled();
    expectClosed();
    escape();
    window.removeEventListener("keydown", under, true);
    expect(under).toHaveBeenCalledOnce();
  });
});

describe("Escape inside something that owns it (the Review chooser)", () => {
  it("is left to that element: the bubble stays up, focus stays put, and the next Escape outside closes Voice", () => {
    mount();
    act(() => toggleVoice());
    last().say("make it pop");
    expect(bubble()).not.toBeNull();
    const chooser = document.createElement("div");
    chooser.setAttribute(OWNS_ESCAPE_ATTR, "");
    const choice = chooser.appendChild(document.createElement("button"));
    document.body.appendChild(chooser);
    const heard = vi.fn();
    choice.addEventListener("keydown", (e) => heard(e.defaultPrevented));
    choice.focus();
    escape();
    expect(heard).toHaveBeenCalledWith(false);
    expect(bubble()).not.toBeNull();
    expect(document.activeElement).toBe(choice);
    chooser.remove();
    escape();
    expectClosed();
  });
});

describe("Enter on a Review control while a destructive confirm waits", () => {
  it("is that control's press: the command does not run, and the confirm still waits", () => {
    mount();
    act(() => toggleVoice());
    last().say("revert photo");
    expect(bubble()?.textContent).toContain("Revert Photo?");
    const panel = document.createElement("aside");
    panel.setAttribute(OWNS_ENTER_ATTR, "");
    const add = panel.appendChild(document.createElement("button"));
    document.body.appendChild(panel);
    const heard = vi.fn();
    add.addEventListener("keydown", (e) => heard(e.defaultPrevented));
    act(() => void fireEvent.keyDown(add, { key: "Enter" }));
    expect(heard).toHaveBeenCalledWith(false);
    expect(bubble()?.textContent).toContain("Revert Photo?");
    panel.remove();
    // Anywhere else it is still the yes.
    const taken = !fireEvent.keyDown(document.body, { key: "Enter" });
    expect(taken).toBe(true);
    expect(bubble()?.textContent ?? "").not.toContain("Revert Photo?");
  });
});
