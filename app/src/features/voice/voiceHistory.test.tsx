// @vitest-environment jsdom
//
// Recent history (12-07-2026, 1c item 3): the help sheet lists the last 10
// things heard and what came of each (what ran, "no match", why not), so a
// miss can be pasted into a bug with Copy. Kept in memory for this session
// only: never written to localStorage, sessionStorage or IndexedDB, never
// sent, and gone after a reload.
import { act, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setPaletteActions } from "@/features/commandPalette";
import { VoiceController } from "./VoiceHost";
import { toggleVoice, useVoiceStore } from "./voiceStore";
import type { RecognitionLike, RecognitionResultEvent } from "./speech";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

const created: FakeRecognition[] = [];
const last = () => created[created.length - 1]!;
class FakeRecognition implements RecognitionLike {
  lang = "";
  continuous = true;
  interimResults = false;
  maxAlternatives = 1;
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
    this.onend?.(new Event("end"));
  }
  say(text: string) {
    const r = Object.assign([{ transcript: text }], { isFinal: true });
    act(() => this.onresult?.({ resultIndex: 0, results: [r] }));
    act(() => this.onend?.(new Event("end")));
  }
}

const zoomIn = vi.fn();
const idbOpen = vi.fn();
const say = (text: string) => {
  act(() => toggleVoice());
  last().say(text);
};

function mount() {
  return render(
    <TooltipProvider>
      <VoiceController compact={false} recognition={FakeRecognition} />
    </TooltipProvider>,
  );
}

beforeEach(() => {
  created.length = 0;
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("image-horse-voice-tip-seen", "1");
  vi.stubGlobal("indexedDB", { open: idbOpen });
  setPaletteActions({ undo: vi.fn(), redo: vi.fn(), zoomIn, zoomOut: vi.fn() });
  useVoiceStore.setState({ enabled: true, status: "idle", bubble: { kind: "hidden" }, helpOpen: false, history: [] });
});
afterEach(() => {
  setPaletteActions(null);
  vi.unstubAllGlobals();
});

describe("recent history, in the help sheet", () => {
  it("lists what was heard and what came of it, newest first", () => {
    mount();
    say("zoom in");
    say("make it pop");
    say("what can I say");
    const list = screen.getByRole("list", { name: "Recently heard" });
    const rows = within(list).getAllByRole("listitem").map((li) => li.textContent);
    expect(rows[0]).toMatch(/what can I say.*What you can say/);
    expect(rows[1]).toMatch(/make it pop.*no match/);
    expect(rows[2]).toMatch(/zoom in.*Zoom in/);
  });

  it("keeps the last 10 only", () => {
    mount();
    for (let i = 0; i < 12; i++) say(`nonsense ${i}`);
    expect(useVoiceStore.getState().history).toHaveLength(10);
    expect(useVoiceStore.getState().history[0]!.heard).toBe("nonsense 11");
  });

  it("is never stored: nothing in localStorage, sessionStorage or IndexedDB", () => {
    mount();
    say("make it pop");
    const stored = [...Object.values(localStorage), ...Object.values(sessionStorage)].join("\n");
    expect(stored).not.toContain("make it pop");
    expect(idbOpen).not.toHaveBeenCalled();
  });

  it("is gone after a reload (a fresh module)", async () => {
    mount();
    say("make it pop");
    vi.resetModules();
    const fresh = await import("./voiceStore");
    expect(fresh.useVoiceStore.getState().history).toEqual([]);
  });

  it("Copy puts the rows on the clipboard, for a bug report", async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    mount();
    say("make it pop");
    say("what can I say");
    await act(async () => screen.getByRole("button", { name: /Copy/ }).click());
    expect(writeText).toHaveBeenCalledOnce();
    expect(writeText.mock.calls[0]![0]).toContain("make it pop → no match");
  });
});
