// @vitest-environment jsdom
//
// The voice tool with the interface in Spanish or French (ADR-126): from the
// recognizer to the canvas runner, and what the bubble and help sheet say.
// Which phrase is which command is voiceSpoken.test.ts.
import { correctionHash } from "../../../../shared/i18n/correction";
import { act, render, screen, within } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { setPaletteActions, usePaletteActionsStore } from "@/features/commandPalette";
import type { CanvasCommand } from "@/lib/canvasCommands";
import { activeLocale, showLanguage } from "@/lib/i18n";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useToolStore } from "@/stores/useToolStore";
import { useUIStore } from "@/stores/useUIStore";
import { VoiceController } from "./VoiceHost";
import { voiceErrorMessage } from "./VoiceBubble";
import { resetVoiceSessionMemory, type RecognitionLike, type RecognitionResultEvent } from "./speech";
import { toggleVoice, useVoiceStore } from "./voiceStore";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

const created: FakeRecognition[] = [];
class FakeRecognition implements RecognitionLike {
  lang = "";
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  results: ({ transcript: string }[] & { isFinal: boolean })[] = [];
  onstart: ((e: Event) => void) | null = null;
  onresult: ((e: RecognitionResultEvent) => void) | null = null;
  onerror: ((e: { error: string }) => void) | null = null;
  onend: ((e: Event) => void) | null = null;
  constructor() {
    created.push(this);
  }
  start() {
    this.onstart?.(new Event("start"));
  }
  stop() {
    this.onend?.(new Event("end"));
  }
  abort() {
    this.onend?.(new Event("end"));
  }
  settle(...guesses: string[]) {
    const i = this.results.length;
    this.results[i] = Object.assign(guesses.map((transcript) => ({ transcript })), { isFinal: true });
    act(() => this.onresult?.({ resultIndex: i, results: this.results }));
  }
}

const canvas = vi.fn<(c: CanvasCommand) => Promise<string | null>>();
const bubble = () => screen.queryByTestId("voice-bubble")?.textContent ?? "";
/** The end of the phrase: 1.2 s of silence, then the runner's answer. */
const silence = () => act(() => vi.advanceTimersByTimeAsync(1300));
async function say(...parts: string[]) {
  act(() => toggleVoice());
  for (const p of parts) created[created.length - 1]!.settle(p);
  await silence();
}

/** An answer to a question: the listener for it ends by itself. */
const answer = async (...guesses: string[]) => {
  created[created.length - 1]!.settle(...guesses);
  await act(async () => created[created.length - 1]!.stop());
  await silence();
};

beforeEach(() => {
  vi.useFakeTimers();
  created.length = 0;
  resetVoiceSessionMemory();
  canvas.mockReset().mockResolvedValue(null);
  setPaletteActions({ undo: vi.fn(), redo: vi.fn() });
  usePaletteActionsStore.setState({ canvas });
  useVoiceStore.setState({ status: "idle", bubble: { kind: "hidden" }, helpOpen: false });
  useToolStore.setState({ activeTool: "brush", maskEditing: false });
  useGalleryStore.setState({ photos: [{ id: "p1" }] as never, activePhotoId: "p1", documentPhotoId: "p1" });
  useUIStore.setState({ isImageLoading: false });
});
afterEach(() => {
  setPaletteActions(null);
  usePaletteActionsStore.setState({ canvas: null });
  useGalleryStore.setState({ photos: [], activePhotoId: null, documentPhotoId: null });
  vi.useRealTimers();
});
const mount = () =>
  render(
    <TooltipProvider>
      <VoiceController compact={false} recognition={FakeRecognition} />
    </TooltipProvider>,
  );

const SAID = {
  es: {
    lang: "es", cropExport: "recorta en cuadrado y exporta como jpeg", notOpened: "X. Exportar no se abrió", listening: "Escuchando… di un comando", two: "dibuja un círculo y hazlo rojo", shown: "Dibuja un círculo", second: /rojo/i,
    brighter: "aumenta el brillo en veinte", all: "borrar todo", ask: "¿Borra todo? · Di sí o presiona Intro", no: "no", cancelled: "Cancelado", yes: "sí",
    again: "otra vez", never: "no se repite", miss: "dibuja un caballo", missed: "No coincide con ningún comando",
    help: "qué puedo decir", title: "Qué puedes decir", example: "aumenta el brillo en 20", action: "acerca",
    contact: "https://imagehorse.app/es/contact", noSpeech: "No se oyó nada",
  },
  fr: {
    lang: "fr", cropExport: "recadre en carré et exporte en jpeg", notOpened: "X. L'exportation ne s'est pas ouverte", listening: "J'écoute… dites une commande", two: "dessine un cercle et mets-le en rouge", shown: "Dessine un cercle", second: /rouge/i,
    brighter: "augmente la luminosité de vingt", all: "tout supprimer", ask: "Supprime tout\u00a0? · Dites oui ou appuyez sur Entrée", no: "non", cancelled: "Annulé", yes: "oui",
    again: "encore", never: "n'est pas répété", miss: "dessine un cheval", missed: "Aucune commande ne correspond",
    help: "que puis-je dire", title: "Ce que vous pouvez dire", example: "augmente la luminosité de 20", action: "zoom avant",
    contact: "https://imagehorse.app/fr/contact", noSpeech: "Rien entendu",
  },
} as const;

describe.each(["es", "fr"] as const)("%s", (locale) => {
  const w = SAID[locale];
  beforeAll(async () => {
    await showLanguage(locale);
    expect(activeLocale()).toBe(locale);
  });
  afterAll(() => showLanguage("en-US"));

  it("listens in the language, and two joined edits run as two", async () => {
    mount();
    act(() => toggleVoice());
    expect(created[0]!.lang.startsWith(w.lang)).toBe(true);
    expect(bubble()).toContain(w.listening);
    created[0]!.settle(w.two);
    await silence();
    expect(canvas.mock.calls.map(([c]) => c.do)).toEqual(["draw", "recolor"]);
    expect(bubble()).toContain(w.shown);
    expect(bubble()).toMatch(w.second);
  });

  it("an edit that can't be done leaves Export shut, and says so in the language", async () => {
    const openExport = vi.fn(async () => {});
    setPaletteActions({ undo: vi.fn(), redo: vi.fn(), openExport });
    mount();
    canvas.mockResolvedValueOnce("X");
    await say(w.cropExport);
    expect(canvas).toHaveBeenCalledOnce();
    expect(openExport).not.toHaveBeenCalled();
    expect(bubble()).toContain(w.notOpened);
  });

  it("a number said in words is one edit of that much", async () => {
    mount();
    await say("increase brightness by 20");
    await say(w.brighter);
    expect(canvas).toHaveBeenCalledTimes(2);
    expect(canvas.mock.calls[1]).toEqual(canvas.mock.calls[0]);
  });

  it("deleting everything asks: no does nothing, yes deletes, and again never repeats it", async () => {
    mount();
    await say(w.all);
    expect(canvas).not.toHaveBeenCalled();
    expect(bubble()).toContain(w.ask);
    await answer(w.no);
    expect(canvas).not.toHaveBeenCalled();
    expect(bubble()).toContain(w.cancelled);
    await say(w.all);
    await answer(w.yes);
    expect(canvas.mock.calls.map(([c]) => c.do)).toEqual(["delete"]);
    await say(w.again);
    expect(canvas).toHaveBeenCalledTimes(1);
    expect(bubble()).toContain(w.never);
  });

  it("a no among the guesses cancels, whichever guess it is", async () => {
    mount();
    for (const guesses of [[w.no, w.yes], [w.yes, w.no], ["no", "yes"], ["yeah", "nah"], ["don't", "do it"]]) {
      await say(w.all);
      await answer(...guesses);
      expect(canvas, guesses.join()).not.toHaveBeenCalled();
      expect(bubble()).toContain(w.cancelled);
    }
    await say(w.all);
    await answer("así", w.yes);
    expect(canvas).toHaveBeenCalledOnce();
  });

  it("English still works, and an English yes too", async () => {
    mount();
    await say("draw a circle");
    expect(canvas).toHaveBeenLastCalledWith({ do: "draw", shape: "circle", size: "medium" });
    await say("delete everything");
    await answer("yes");
    expect(canvas.mock.calls.map(([c]) => c.do)).toEqual(["draw", "delete"]);
  });

  it("crop, resize and export are heard in English, and answer in the language", async () => {
    const openExport = vi.fn(async () => useUIStore.getState().setExportDialogOpen(true));
    setPaletteActions({ undo: vi.fn(), redo: vi.fn(), openExport });
    mount();
    await say("crop to a square and resize to 1080 wide");
    expect(canvas.mock.calls.map(([c]) => c.do)).toEqual(["crop", "resize"]);
    await say("resize to 1920");
    expect(bubble()).toContain(locale === "es" ? "¿De ancho o de alto?" : "En largeur ou en hauteur");
    expect(canvas).toHaveBeenCalledTimes(2);
    await say("export as png at 80 percent quality");
    expect(bubble()).toContain(locale === "es" ? "PNG conserva cada píxel" : "Le PNG garde chaque pixel");
    // "Already at that quality" is what was asked for, said in any language.
    canvas.mockResolvedValueOnce(locale === "es" ? "La calidad ya es 80" : "La qualité est déjà à 80");
    await say("export as jpeg at 80 percent quality");
    expect(openExport).toHaveBeenCalledOnce();
    useUIStore.setState({ exportDialogOpen: false });
  });

  it("edits, then export: the edits run first, a delete still asks, and the reason is in the language", async () => {
    const openExport = vi.fn(async () => useUIStore.getState().setExportDialogOpen(true));
    setPaletteActions({ undo: vi.fn(), redo: vi.fn(), openExport });
    mount();
    await say("delete everything and export it");
    expect(canvas).not.toHaveBeenCalled();
    expect(openExport).not.toHaveBeenCalled();
    await answer("no");
    canvas.mockResolvedValueOnce("X");
    await say("crop to a square and export as jpeg");
    expect(bubble()).toContain(locale === "es" ? "X. Exportar no se abrió" : "X. L'exportation ne s'est pas ouverte");
    expect(openExport).not.toHaveBeenCalled();
    await say("crop to a square and export as jpeg");
    expect(openExport).toHaveBeenCalledOnce();
    useUIStore.setState({ exportDialogOpen: false });
  });

  it("a miss, and the recognizer's errors, are in the language", async () => {
    mount();
    await say(w.miss);
    expect(canvas).not.toHaveBeenCalled();
    expect(bubble()).toContain(w.missed);
    expect(voiceErrorMessage("no-speech", false)).toContain(w.noSpeech);
  });

  it("the help sheet lists the language's commands, marked Beta with the way to correct them", async () => {
    mount();
    await say(w.help);
    const sheet = screen.getByRole("dialog", { name: new RegExp(`^${w.title}`) });
    expect(sheet.textContent).toContain(w.example);
    expect(sheet.textContent).toContain(w.action);
    expect(sheet.textContent).not.toContain("draw an arrow pointing right");
    const note = within(sheet).getByTestId("voice-language-beta");
    expect(note.textContent).toMatch(/^Beta/);
    expect(within(note).getByRole("link").getAttribute("href")).toBe(`${w.contact}${correctionHash({ page: "Voice" })}`);
  });
});

it("in English the help sheet has no note about a translation", async () => {
  mount();
  await say("what can I say");
  expect(screen.getByRole("dialog", { name: /^What you can say/ }).textContent).toContain("draw a circle");
  expect(screen.queryByTestId("voice-language-beta")).toBeNull();
});
