// Voice in Spanish and French (ADR-126), against the real dictionaries and the
// real palette. Every phrase in them is said to the matcher here.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { buildPaletteCommands } from "@/features/commandPalette";
import { PALETTE } from "@/lib/colors";
import { COLOR_PRESETS } from "@/lib/colorPresets";
import { activeLocale, inEnglish, showLanguage, spokenWords, type VoiceWordKey } from "@/lib/i18n";
import { voiceWords as source } from "../../../../shared/i18n/editor/en-US/voiceWords";
import { voiceWords as es } from "../../../../shared/i18n/editor/es/voiceWords";
import { voiceWords as fr } from "../../../../shared/i18n/editor/fr/voiceWords";
import { matchVoiceCommand, resolveVoicePhrase, VOICE_ACTION_LABEL, type SpokenLanguage, type VoiceMatch } from "./matchVoiceCommand";
import { CANVAS_PATTERNS, canvasSteps } from "./voiceCanvas";
import { ACTION_RUNS } from "./voiceActionRuns.fixture";
import { COLOR_EXAMPLE } from "./voiceColors";
import { NUMBER_PATTERNS } from "./voiceNumbers";
import { LAYER_PATTERNS, PHOTO_PATTERNS } from "./voicePhoto";
import { SIZE_PATTERNS } from "./voiceSize";
import { expandLine, spokenLanguage } from "./voiceSpoken";

const build = () =>
  buildPaletteCommands({
    photoCount: 3,
    onlineFeatures: true,
    prefs: { rulers: false, grid: false, theme: "system", set: () => {} },
    actions: { undo: () => {}, redo: () => {} },
    promptRoute: () => {},
  });

/** What a match does, without what it is called. */
const does = (m: VoiceMatch | null): unknown => {
  if (!m) return null;
  if (m.kind !== "canvas") {
    const { label: _, ...rest } = m;
    return m.kind === "export" ? { format: m.format, quality: m.quality, first: does(m.first ?? null) } : rest;
  }
  return canvasSteps(m).map(({ command }) => ("target" in command && "word" in command.target ? { ...command, target: { ...command.target, word: "" } } : command));
};

describe.each([
  ["es", es],
  ["fr", fr],
] as const)("%s", (locale, words) => {
  let spoken: SpokenLanguage;
  let english: ReturnType<typeof build>;
  let local: ReturnType<typeof build>;
  beforeAll(async () => {
    await showLanguage(locale);
    await vi.waitFor(() => expect(activeLocale()).toBe(locale));
    expect(spokenWords()?.words).toBe(words);
    local = build();
    english = inEnglish(build);
    spoken = spokenLanguage(source, words, local);
  });
  afterAll(() => showLanguage("en-US"));

  const hear = (text: string | string[]) => matchVoiceCommand(text, english, spoken);
  const inEn = (text: string) => matchVoiceCommand(text, english);

  const SAME: Record<"es" | "fr", [string, string][]> = {
    es: [
      ["Dibuja un círculo.", "draw a circle"],
      ["dibuja un circulo", "draw a circle"],
      ["DIBUJA UN CÍRCULO", "draw a circle"],
      ["¿puedes dibujar un círculo, por favor?", "draw a circle"],
      ["dibújame una estrella", "draw a star"],
      ["dibuja una estrella grande roja arriba a la izquierda", "draw a big red star in the top left"],
      ["pon un círculo en el centro", "put a circle in the center"],
      ["pon el círculo en el centro", "put the circle in the center"],
      ["dibuja una flecha hacia la izquierda", "draw an arrow pointing left"],
      ["hazlo rojo", "make it red"],
      ["ponla de color azul", "make it blue"],
      ["bórralo", "delete it"],
      ["borra el rectángulo", "delete the rectangle"],
      ["borrar todo", "delete everything"],
      ["borra todos los círculos", "delete all the circles"],
      ["muévelo a la izquierda", "move it left"],
      ["muévelo 50 píxeles hacia arriba", "move it up 50 pixels"],
      ["ponlo a la izquierda", "put it in the left"],
      ["aumenta el brillo en veinte", "increase brightness by 20"],
      ["aumenta el brillo en 20 por ciento", "increase brightness by 20"],
      ["haz la foto más clara", "make the photo brighter"],
      ["pon la foto en blanco y negro", "make the photo black and white"],
      ["tamaño del pincel treinta y cinco", "brush size 35"],
      ["color del pincel verde", "brush color green"],
      ["acercar", "zoom in"],
      ["zoom al 150 %", "zoom to 150"],
      ["deshacer", "undo"],
      ["otra vez", "again"],
      ["usa el pincel", "use the brush"],
      ["abre la configuración", "open settings"],
      ["oculta esta capa", "hide this layer"],
      ["opacidad de la capa 50 por ciento", "layer opacity 50 percent"],
      ["dibuja un círculo y hazlo rojo", "draw a circle and make it red"],
      ["dibuja un círculo y un cuadrado", "draw a circle and a square"],
      ["hazlo rojo y más grande", "make it red and bigger"],
      ["dibuja una estrella, luego escribe hola y adiós", "draw a star, then write hola y adiós"],
      ["quiero un círculo y un cuadrado", "draw a circle and a square"],
      ["dibuja un círculo y arriba a la izquierda dibuja una estrella", "draw a circle and draw a star in the top left"],
      ["dibuja un círculo y agrega el texto hola y adiós", "draw a circle and write hola y adiós"],
      ["recorta a 16:9", "crop to 16 by 9"],
      ["recorta a dieciséis por nueve", "crop to 16 by 9"],
      ["recórtala", "crop it"],
      ["recorta en cuadrado desde arriba", "crop to a square from the top"],
      ["corta el 5 % de cada lado", "trim every side by 5 percent"],
      ["redimensiona a mil novecientos veinte de ancho", "resize to 1920 wide"],
      ["redimensiona a dos mil cuarenta y ocho píxeles de alto", "resize to 2048 tall"],
      ["redimensiona a 1.920 de ancho", "resize to 1920 wide"],
      ["redimensiónalo a 800x600", "resize it to 800 by 600"],
      ["redimensiona al cien por cien", "resize to 100 percent"],
      // Its label says 10000, which has to be heard too.
      ["agranda la foto en un 9900 por ciento", "enlarge the photo by 9900 percent"],
      ["redimensiona al 10000 por ciento", "resize to 10000 percent"],
      // "It" turned is the photo; the selection, named, is not.
      ["gíralo 90 grados", "rotate it 90 degrees"],
      ["gira la selección 90 grados", "rotate the selection 90 degrees"],
      ["gira lo seleccionado 45 grados", "rotate the selection 45 degrees"],
      ["borra la selección", "delete the selection"],
      ["acércate", "zoom in"],
      ["aléjate", "zoom out"],
      ["deshazte de la estrella", "delete the star"],
      ["reduce la foto un 20%", "shrink the photo by 20 percent"],
      ["guarda la foto en jpg", "export as jpeg"],
      ["exporta como JPEG al 80 % de calidad", "export as jpeg at 80 percent quality"],
    ],
    fr: [
      ["agrandis la photo de 9900 pour cent", "enlarge the photo by 9900 percent"],
      ["redimensionne à 10000 pour cent", "resize to 10000 percent"],
      ["tourne-la de 90 degrés", "rotate it 90 degrees"],
      ["tourne la sélection de 90 degrés", "rotate the selection 90 degrees"],
      ["tourne la sélection de 45 degrés", "rotate the selection 45 degrees"],
      ["supprime la sélection", "delete the selection"],
      ["Dessine un cercle.", "draw a circle"],
      ["dessinez un cercle s'il vous plaît", "draw a circle"],
      ["dessine-moi une étoile", "draw a star"],
      ["dessine une etoile", "draw a star"],
      ["dessine une grande étoile rouge en haut à gauche", "draw a big red star in the top left"],
      ["mets un cercle au centre", "put a circle in the center"],
      ["mets le cercle au centre", "put the circle in the center"],
      ["dessine une flèche vers la gauche", "draw an arrow pointing left"],
      ["mets-le en rouge", "make it red"],
      ["rends-la bleue", "make it blue"],
      ["supprime-le", "delete it"],
      ["supprime le rectangle", "delete the rectangle"],
      ["tout supprimer", "delete everything"],
      ["supprime tous les cercles", "delete all the circles"],
      ["déplace-le vers la gauche", "move it left"],
      ["déplace-le de 50 pixels vers le haut", "move it up 50 pixels"],
      ["mets-le à gauche", "put it in the left"],
      ["augmente la luminosité de vingt", "increase brightness by 20"],
      ["rends la photo plus claire", "make the photo brighter"],
      ["mets l’image en noir et blanc", "make the photo black and white"],
      ["taille du pinceau trente-cinq", "brush size 35"],
      ["couleur du pinceau verte", "brush color green"],
      ["zoom avant", "zoom in"],
      ["zoom à 150 %", "zoom to 150"],
      ["annuler", "undo"],
      ["encore", "again"],
      ["utilise le pinceau", "use the brush"],
      ["ouvre les paramètres", "open settings"],
      ["masque ce calque", "hide this layer"],
      ["opacité du calque 50 pour cent", "layer opacity 50 percent"],
      ["dessine un cercle et mets-le en rouge", "draw a circle and make it red"],
      ["dessine un cercle et un carré", "draw a circle and a square"],
      ["rends-le rouge et plus grand", "make it red and bigger"],
      ["je voudrais un cercle et un carré", "draw a circle and a square"],
      ["dessine un cercle et en haut à gauche dessine une étoile", "draw a circle and draw a star in the top left"],
      ["dessine un cercle et ajoute le texte salut et merci", "draw a circle and write salut et merci"],
      ["dessine une étoile, puis écris salut et merci", "draw a star, then write salut et merci"],
      ["recadre en 16:9", "crop to 16 by 9"],
      ["recadre en seize sur neuf", "crop to 16 by 9"],
      ["recadre-la", "crop it"],
      ["recadre en carré en haut", "crop to a square from the top"],
      ["rogne 5 % de chaque côté", "trim every side by 5 percent"],
      ["redimensionne à mille neuf cent vingt de large", "resize to 1920 wide"],
      ["redimensionne à deux mille quarante-huit pixels de haut", "resize to 2048 tall"],
      ["redimensionne à 1 920 de large", "resize to 1920 wide"],
      ["redimensionne-le en 800x600", "resize it to 800 by 600"],
      ["réduis la photo de 20 %", "shrink the photo by 20 percent"],
      ["enregistre la photo en jpg", "export as jpeg"],
      ["exporte en JPEG à 80 % de qualité", "export as jpeg at 80 percent quality"],
    ],
  };
  it.each(SAME[locale])("%j is %j", (text, want) => {
    expect(inEn(want)).not.toBeNull();
    expect(does(hear(text))).toEqual(does(inEn(want)));
  });

  it.each(
    locale === "es"
      ? [["escribe Feliz Año, mamá", "Feliz Año, mamá"], ["escribe un texto que diga ¡No pasar!", "¡No pasar!"], ["pon un texto que diga hola", "hola"], ["escribe gracias mamá", "gracias mamá"], ["agrega el texto Gracias", "Gracias"]]
      : [["écris Bonne année, maman", "Bonne année, maman"], ["ajoute un texte qui dit Ne pas entrer", "Ne pas entrer"], ["écris « salut »", "salut"], ["écris merci beaucoup", "merci beaucoup"], ["ajoute le texte Merci", "Merci"]],
  )("%j writes the words as heard", (text, want) => {
    expect(does(hear(text!))).toEqual([{ do: "write", text: want }]);
    expect(resolveVoicePhrase([text!], english, spoken).kind).toBe("match");
  });

  it.each(
    locale === "es"
      ? [
          ["recorta en cuadrado y exporta como webp", "crop to a square and export as webp"],
          ["recorta en cuadrado, redimensiona a 1080 de ancho y guárdala como jpeg al 80 por ciento de calidad", "crop to a square, resize to 1080 wide and save it as a jpeg at 80 percent quality"],
          ["aumenta el brillo en 20 y expórtala", "increase brightness by 20 and export it"],
          ["aumenta el brillo en 20 y luego descarga la foto", "increase brightness by 20 and then download it"],
        ]
      : [
          ["recadre en carré et exporte en webp", "crop to a square and export as webp"],
          ["recadre en carré, redimensionne à 1080 de large et enregistre-la en jpeg à 80 pour cent de qualité", "crop to a square, resize to 1080 wide and save it as a jpeg at 80 percent quality"],
          ["augmente la luminosité de 20 et exporte-la", "increase brightness by 20 and export it"],
          ["augmente la luminosité de 20 et puis télécharge la photo", "increase brightness by 20 and then download it"],
        ],
  )("edits, then export: %j is %j, and its label reads back", (text, want) => {
    const m = hear(text!)!;
    expect(m).toMatchObject({ kind: "export" });
    expect(does(m)).toEqual(does(inEn(want!)));
    expect(does(hear(m.label)), m.label).toEqual(does(m));
    // Said in English, it is still answered in the language.
    expect(hear(want!)!.label).toBe(m.label);
  });

  it("English still works, and its answer is in the interface's language", () => {
    const m = hear("draw a red circle in the top left");
    expect(does(m)).toEqual(does(inEn("draw a red circle in the top left")));
    expect(m!.label).toBe(locale === "es" ? "Dibuja un círculo en rojo arriba a la izquierda" : "Dessine un cercle en rouge en haut à gauche");
    for (const text of ["undo", "zoom in", "make it bigger", "brush", "brush size 20", "vivid look", "delete everything"]) {
      expect(does(hear(text)), text).toEqual(does(inEn(text)));
      expect(does(hear(text)), text).not.toBeNull();
    }
  });

  it.each(
    locale === "es"
      ? ["no borres eso", "no lo borres", "nunca borrar todo", "no escribas hola", "no quiero un círculo", "no agregues el texto hola", "don't undo"]
      : ["n'efface pas ça", "ne le supprime pas", "jamais tout supprimer", "n'écris pas salut", "je ne veux pas un cercle", "n'ajoute pas le texte salut", "don't undo"],
  )("%j is refused", (text) => {
    expect(resolveVoicePhrase([text], english, spoken).kind).toBe("negated");
  });

  it.each(
    locale === "es"
      ? ["dibuja un círculo brillante", "dibuja un caballo", "dibuja un círculo y un caballo", "deshacer y acercar", "muévelo plátano píxeles a la izquierda", "gira -90", "aumenta el brillo en 50,5", "borra todo el círculo", "borra", "dibuja", "escribe", "sube el brillo a 20", "recorta en un círculo", "recorta a 50 por 50", "recorta un 100 por ciento de arriba", "redimensiona a plátano de ancho", "exporta como plátano", "deshacer y exportar", "expórtala", "recorta en cuadrado y exporta como webp y deshacer", "exporta como webp y recorta en cuadrado"]
      : ["dessine un cercle brillant", "dessine un cheval", "dessine un cercle et un cheval", "annuler et zoom avant", "déplace-le de banane pixels à gauche", "pivote -90", "augmente la luminosité de 50,5", "supprime", "dessine", "écris", "augmente la luminosité à 20", "recadre en cercle", "recadre en 50 sur 50", "rogne 100 pour cent en haut", "redimensionne à banane de large", "exporte en banane", "annuler et exporter", "exporte-la", "recadre en carré et exporte en webp et annuler", "exporte en webp et recadre en carré"],
  )("%j is no match, never a guess", (text) => {
    expect(hear(text)).toBeNull();
  });

  it("two guesses that name different commands are offered, and each offer reads back", () => {
    const two = locale === "es" ? ["dibuja un círculo", "dibuja un cuadrado"] : ["dessine un cercle", "dessine un carré"];
    const r = resolveVoicePhrase(two, english, spoken);
    expect(r.kind).toBe("choose");
    expect((r as { options: string[] }).options.map((o) => does(hear(o)))).toEqual(two.map((x) => does(hear(x))));
  });

  it("a size with no side is offered both ways, in the language, and runs nothing", () => {
    for (const say of locale === "es" ? ["redimensiona la foto a 1920", "redimensiónalo a 1920", "resize to 1920"] : ["redimensionne la photo à 1920", "redimensionne-le à 1920", "resize to 1920"]) {
      const it_ = /nalo|-le/.test(say) ? "it " : "";
      const r = resolveVoicePhrase([say], english, spoken);
      expect(r.kind, say).toBe("choose");
      const { options, note } = r as { options: string[]; note?: string };
      expect(note).toBe(locale === "es" ? "¿De ancho o de alto? Elige uno" : "En largeur ou en hauteur ? Choisissez");
      expect(options.map((o) => does(hear(o))), say).toEqual(["wide", "tall"].map((side) => does(inEn(`resize ${it_}to 1920 ${side}`))));
      expect(options.join()).not.toContain("Resize");
    }
  });

  it("yes in the language is a yes; no and anything else is not", () => {
    for (const y of locale === "es" ? ["sí", "Sí.", "si", "sí por favor", "confirmar"] : ["oui", "Oui.", "vas-y", "oui s'il vous plaît"]) expect(spoken.isYes(y), y).toBe(true);
    for (const n of locale === "es" ? ["no", "no gracias", "deshacer", "", "todo"] : ["non", "non merci", "annuler", "", "tout"]) expect(spoken.isYes(n), n).toBe(false);
  });

  it("numbers in words", () => {
    const size = (n: string) => {
      const m = hear(`${locale === "es" ? "zoom" : "zoom à"} ${n}`);
      return m?.kind === "number" ? m.value : null;
    };
    const cases: [string, number | null][] =
      locale === "es"
        ? [["cero", 0], ["uno", 1], ["dieciséis", 16], ["veintitrés", 23], ["cuarenta y cinco", 45], ["cien", 100], ["ciento cinco", 105], ["ciento cincuenta", 150], ["quinientos veintidós", 522], ["mil", 1000], ["dos tres", null], ["veinte treinta", null], ["cuarenta y", null], ["cien mil", null]]
        : [["zéro", 0], ["un", 1], ["seize", 16], ["dix-sept", 17], ["vingt et un", 21], ["quarante-cinq", 45], ["soixante-dix", 70], ["soixante et onze", 71], ["quatre-vingts", 80], ["quatre-vingt-dix-sept", 97], ["cent", 100], ["cent cinq", 105], ["deux cents", 200], ["cinq cent vingt-deux", 522], ["mille", 1000], ["deux trois", null], ["vingt trente", null], ["cent mille", null]];
    expect(cases.map(([n]) => [n, size(n)])).toEqual(cases);
  });

  describe("every line of the dictionary", () => {
    const first = (key: VoiceWordKey) => expandLine(words[key].split(";")[0]!)[0]!;
    /** A value for each slot: here, and in English. */
    const SLOTS: Record<string, [string, string]> = {
      target: [expandLine(words["voice.word.shape.star"].split(";")[1]!)[0]!, "the star"],
      color: [first("voice.word.color.green"), "green"],
      n: ["45", "45"],
      w: ["1200", "1200"],
      h: ["800", "800"],
      side: [first("voice.word.side.top"), "top"],
      format: [first("voice.word.format.webp"), "webp"],
      cell: [first("voice.word.cell.top-left"), "top left"],
      direction: [first("voice.word.direction.up"), "up"],
      what: [first("voice.word.adjust.contrast"), "contrast"],
      preset: [first("voice.word.preset.Vivid"), "vivid"],
    };
    const put = (line: string, side: 0 | 1) => line.replace(/\{(\w+)\}/g, (_, name: string) => SLOTS[name]![side]);
    const keys = (Object.keys(source) as VoiceWordKey[]).filter((k) => k.startsWith("voice.say."));

    it.each(keys)("%s", (key) => {
      const want = does(inEn(put(source[key], 1)));
      expect(want, `"${source[key]}" is a command in English`).not.toBeNull();
      const wrong = words[key]
        .split(";")
        .flatMap(expandLine)
        .map((line) => put(line, 0))
        .filter((phrase) => JSON.stringify(does(hear(phrase))) !== JSON.stringify(want));
      expect(wrong).toEqual([]);
    });

    it.each(keys)("%s: its label reads back as the English one does", (key) => {
      const m = hear(put(source[key], 1))!;
      const en = inEn(put(source[key], 1))!.label;
      expect(m.label).not.toBe(en);
      expect(does(hear(m.label)), m.label).toEqual(does(inEn(en)));
    });
  });

  it("every example in the help sheet is a command, and the one its English example is", () => {
    const rows = [...CANVAS_PATTERNS, ...PHOTO_PATTERNS, ...SIZE_PATTERNS, ...LAYER_PATTERNS, ...NUMBER_PATTERNS, COLOR_EXAMPLE].map((r) => ({ id: r.id, say: [r.say].flat() }));
    for (const { id, say } of rows) {
      expect(source[`voice.help.${id}` as VoiceWordKey].split(";"), id).toEqual(say);
      const here = spoken.examples(id);
      expect(here, id).toHaveLength(say.length);
      if (id !== "write") expect(here.map((x) => [x, does(hear(x))])).toEqual(here.map((x, i) => [x, does(inEn(say[i]!))]));
    }
    for (const label of Object.values(VOICE_ACTION_LABEL)) {
      const ways = spoken.ways(label);
      expect(ways.length, label).toBeGreaterThan(0);
      for (const w of ways) expect(does(hear(w)), w).toEqual(does(inEn(label)));
    }
  });

  it("the label of a selected box or oval reads back as the same selection", () => {
    for (const said of ["select the box", "select the oval"]) {
      const m = hear(said);
      expect(does(m), said).toMatchObject([{ do: "select" }]);
      expect(does(hear(m!.label)), m!.label).toEqual(does(m));
    }
  });

  it("only the words that ask to write are taken from what is written", () => {
    const [polite, thanks] = locale === "es" ? ["escribe por favor Hola", "por favor escribe Hola"] : ["écris s'il vous plaît Salut", "s'il vous plaît écris Salut"];
    expect(does(hear(polite))).toMatchObject([{ do: "write", text: locale === "es" ? "por favor Hola" : "s'il vous plaît Salut" }]);
    expect(does(hear(thanks))).toMatchObject([{ do: "write", text: locale === "es" ? "Hola" : "Salut" }]);
  });

  it("a joined label reads back too", () => {
    const m = hear(locale === "es" ? "dibuja un círculo y hazlo rojo y escribe hola" : "dessine un cercle et mets-le en rouge et écris salut")!;
    expect(does(m)).toHaveLength(3);
    expect(does(hear(m.label)), m.label).toEqual(does(m));
  });

  it("names every color, shape and preset the English matcher has", () => {
    for (const color of Object.keys(PALETTE)) expect(words, color).toHaveProperty([`voice.word.color.${color}`]);
    for (const { id } of COLOR_PRESETS) expect(words, id).toHaveProperty([`voice.word.preset.${id}`]);
    for (const [key, line] of Object.entries(words).filter(([k]) => k.startsWith("voice.word.shape."))) {
      for (const noun of line.split(";").slice(3)) {
        expect(does(hear(`${locale === "es" ? "dibuja" : "dessine"} ${noun}`)), `${key} ${noun}`).not.toBeNull();
      }
    }
  });

  it("every tool and page is reached by its translated name", () => {
    const missed = local
      .map((c) => [c.label, c.id, hear(c.label)] as const)
      .filter(([, id, m]) => id !== (m?.kind === "palette" ? m.id : m?.kind === "action" ? ACTION_RUNS[m.action] : null))
      .map(([label, id, m]) => `${label} (${id}) → ${m ? JSON.stringify(does(m)) : "nothing"}`);
    expect(missed).toEqual([]);
  });

  it("the recognizer's list has room for every tool's name", () => {
    const list = spoken.vocabulary(200);
    expect(list.length).toBeLessThanOrEqual(200);
    for (const c of local) {
      const name = c.label.split("›").pop()!.replace(/…/g, "").trim().toLocaleLowerCase();
      expect(list, c.id).toContain(name);
    }
    for (const w of locale === "es" ? ["dibuja un círculo", "escribe", "deshaz", "borra todo"] : ["dessine un cercle", "écris", "annule", "supprime tout"]) expect(list).toContain(w);
    // What it is told to expect, it knows.
    const verbs = locale === "es" ? ["escribe"] : ["écris"];
    expect(list.filter((w) => !verbs.includes(w) && hear(w) === null)).toEqual([]);
  });

  it("a miss offers commands that share a word, in the language", () => {
    const r = resolveVoicePhrase([locale === "es" ? "pincel de fuego" : "pinceau de feu"], english, spoken);
    expect(r.kind).toBe("none");
    const { suggestions } = r as { suggestions: string[] };
    expect(suggestions.length).toBeGreaterThan(0);
    for (const s of suggestions) expect(hear(s), s).not.toBeNull();
  });

  it("does what the no-outline message says to say", () => {
    const say = locale === "es" ? "agrega un contorno" : "ajoute un contour";
    expect(does(hear(say))).toEqual(does(matchVoiceCommand("add an outline", english)));
    expect(hear(say)).not.toBeNull();
  });

  it("a no inside the words to write is not a refusal, in a chain either", () => {
    const [draw, write, no, dont] = locale === "es" ? ["dibuja un círculo", "escribe", "no", "no dibujes un círculo"] : ["dessine un cercle", "écris", "non", "ne dessine pas de cercle"];
    const and = locale === "es" ? "y" : "et";
    for (const say of [`${draw} ${and} ${write} ${no}`, `draw a circle and write ${no}`]) {
      const m = hear(say);
      expect(m?.kind === "canvas" && canvasSteps(m).map((s) => s.command.do), say).toEqual(["draw", "write"]);
    }
    // A refusal before the words to write still stops it all.
    for (const say of [`${dont} ${and} ${write} hola`, "don't draw a circle and write hello"]) {
      expect(hear(say), say).toBeNull();
      expect(resolveVoicePhrase([say], english, spoken).kind, say).toBe("negated");
    }
  });

  it("joins without the accents, as single commands do", () => {
    const [a, b] = locale === "es" ? ["dibuja un círculo y después hazlo rojo", "dibuja un circulo y despues hazlo rojo"] : ["dessine un cercle et après mets-le en rouge", "dessine un cercle et apres mets-le en rouge"];
    expect(hear(a)).not.toBeNull();
    expect(does(hear(b))).toEqual(does(hear(a)));
    expect(does(hear(a.normalize("NFD")))).toEqual(does(hear(a)));
  });

  it("a long run of number words that ends wrong is refused at once", () => {
    const say = locale === "es" ? `zoom a ${"treinta y uno ".repeat(40)}banana` : `zoom à ${"dix sept ".repeat(40)}banane`;
    const start = performance.now();
    expect(hear(say)).toBeNull();
    // Doubling with every word, it took half a second at 22 and never ended at 40.
    expect(performance.now() - start).toBeLessThan(1000);
  });
});
