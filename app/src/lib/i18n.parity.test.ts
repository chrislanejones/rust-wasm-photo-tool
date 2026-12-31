// The dictionaries, checked (docs/25-Localization-Plan.md, decisions 2 and 4).
import { describe, expect, it } from "vitest";
import { translationProblems } from "../../../shared/i18n/check";
import { editorEnGB } from "../../../shared/i18n/editor/en-GB";
import { editorEnUS, editorParts } from "../../../shared/i18n/editor/en-US";
import { editorES, reviewed as reviewedES } from "../../../shared/i18n/editor/es";
import { editorFR, reviewed as reviewedFR } from "../../../shared/i18n/editor/fr";
import { voiceWords } from "../../../shared/i18n/editor/en-US/voiceWords";
import { voiceWords as voiceWordsES } from "../../../shared/i18n/editor/es/voiceWords";
import { voiceWords as voiceWordsFR } from "../../../shared/i18n/editor/fr/voiceWords";
import { BETA_LOCALES, FINISHED_LOCALES } from "../../../shared/i18n/locales";
import type { Dictionary } from "../../../shared/i18n/t";

const source: Dictionary = editorEnUS;

/** Rightly the same as the English, by key: the same word in that language, a
 *  brand or a format name. One list each, so "Color" in Spanish can't excuse
 *  an untranslated French line. */
const MAY_MATCH_ENGLISH: Readonly<Record<"es" | "fr", readonly string[]>> = {
  es: [
    "settings.general.idle.minutes",
    "settings.tab.general",
    "settings.tab.beta",
    "settings.rulers.color",
    "account.connections.activity.app",
    "account.connections.activity.error",
    "account.image.exif.software",
    "account.image.modifiedNo",
    "topbar.zoom",
    "new.canvas.type.web",
    "new.canvas.type.video",
    "new.size.leaderboard",
    "new.size.billboard",
    "new.size.favicon",
    "new.size.vertical",
    "new.size.legal",
    "recipe.form.name.placeholder",
    "exportLimit.unit",
    "exportCompare.zoom",
    "tools.color",
    "tools.picker.counted",
    "tools.stamp.emoji",
    "tools.stamp.emoji.name",
    "tools.corner.tile",
    "tools.guides.h",
    "tools.guides.v",
    "tools.object.numbered",
    "size.b",
    "size.gb",
    "size.kb",
    "size.mb",
    "coverage.megapixels",
    "coverage.pixels",
    "textTool.mode.ocr",
    "textTool.fontWeight.normal",
    "presets.noir",
    "batch.logo.title",
    "batch.text.fontWeight.normal",
    "batch.text.color",
    "batch.crop.out",
    "batch.resize.look.format",
    "batch.strip.applyGroup",
    "batch.rename.findReplace.on",
    "batch.rename.findReplace.onRegex",
    "batch.rename.regex",
    "batch.aiRename.local",
    "batch.aiRename.seen.color",
    "canvas.step.emoji",
    "canvas.menu.row.color",
    "canvas.menu.row.emoji",
    "canvas.menu.zoom",
    "canvas.compare.original",
    "canvas.compare.sideA",
    "gallery.single.zoom",
    "commands.tool.create.ocr",
    "commands.tool.create.emoji",
    "commands.tool.batch.logo",
    "commands.shortcuts.key.esc",
    "commands.ui.beta",
    "commands.ui.beta.name",
    "commands.ui.swatch.color",
    "files.psd.mode.cmyk",
    "files.psd.mode.lab",
    "files.status.original",
    "files.pair.size.kb",
    "files.pair.size.mb",
    "files.pair.failed",
  ],
  fr: [
    "settings.tab.export",
    "settings.tab.plugins",
    "settings.tab.beta",
    "settings.rulers.units.px",
    "account.plugins.title",
    "account.connections.activity.ok",
    "account.image.exif.orientation",
    "account.superUser.gets.images",
    "topbar.zoom",
    "new.canvas.type.web",
    "new.size.igStory",
    "new.size.billboard",
    "new.size.favicon",
    "new.size.vertical",
    "download.format",
    "download.summary.one",
    "recipe.form.name.placeholder",
    "exportCompare.zoom",
    "tools.picker.rect",
    "tools.picker.palette",
    "tools.picker.ok",
    "tools.dimensions.heightShort",
    "tools.stamp.emoji",
    "tools.stamp.emoji.name",
    "tools.shapes.rect",
    "tools.shapes.triangle",
    "tools.shapes.arrowStyle.double",
    "tools.shapes.direction",
    "tools.diagram.document",
    "tools.diagram.multiDocument",
    "tools.diagram.cube",
    "tools.diagram.note",
    "tools.diagram.doubleBlockArrow",
    "tools.diagram.chevron",
    "tools.select.rect",
    "tools.select.ellipse",
    "tools.perspective.perspective",
    "tools.guides.h",
    "tools.guides.v",
    "tools.object.numbered",
    "canvas.step.emoji",
    "canvas.step.perspective",
    "canvas.step.saturation",
    "canvas.menu.shape.rectangle",
    "canvas.menu.row.emoji",
    "canvas.menu.zoom",
    "canvas.compare.sideA",
    "canvas.batch.photos",
    "canvas.batch.exceptions",
    "canvas.batch.exception",
    "gallery.nav.photo",
    "gallery.count.photos",
    "gallery.count.max",
    "gallery.selectBy.portrait",
    "gallery.thumb.exception",
    "gallery.grid.count",
    "gallery.single.filmstrip",
    "gallery.single.zoom",
    "savings.images",
    "textTool.mode.ocr",
    "textTool.fontWeight.normal",
    "textTool.bg.style",
    "adjustments.saturation",
    "adjustments.auto",
    "presets.mono",
    "presets.noir",
    "batch.exceptions",
    "batch.logo.title",
    "batch.text.fontWeight.normal",
    "batch.crop.out",
    "batch.crop.out.exceptions",
    "batch.resize.format",
    "batch.resize.look.format",
    "batch.redact.style",
    "batch.redact.position",
    "batch.rename.findReplace.on",
    "batch.rename.findReplace.onRegex",
    "batch.rename.regex",
    "batch.aiRename.seen.palette",
    "batch.aiRename.seen.orientation",
    "commands.tool.select.rectangle",
    "commands.tool.select.ellipse",
    "commands.tool.create.ocr",
    "commands.tool.create.emoji",
    "commands.tool.edit.perspective",
    "commands.tool.batch.logo",
    "commands.palette.actions",
    "commands.command.plugins",
    "commands.shortcuts.nav",
    "batch.aiRename.local",
    "commands.ui.mode",
    "commands.ui.beta",
    "commands.ui.beta.name",
    "commands.ui.toasts",
    "files.psd.mode.lab",
    "files.psd.style.satin",
    "files.recipe.web",
    "files.recipe.term.format",
    "files.status.hint.photos",
    "files.status.hint.zoom",
    "files.pair.batch",
    "files.look.saturation",
  ],
};

/** Words British English spells or says differently. */
const AMERICAN =
  /\b(colou?rless|\w*color(s|ed|ing|ful|ize\w*)?|gray(s|ed|ing|scale)?|(re)?center(s|ed|ing)?|\w+(iz(e[sd]?|er|ers|ing|ation)|yz(e[sd]?|ing))|licenses?|favorites?|cancell?ed|cancel(ed|ing)|label(ed|ing)|catalogs?|behaviors?|meters?|toward|trash)\b/i;
/** Matched by the pattern above and spelt the same in Britain, or a {variable}. */
const SAME_IN_BRITISH = /\b(re)?siz(e[sd]?|er|ers|ing)\b|\bcancelled\b|\{\w+\}/gi;

const british = (message: Dictionary[string]) =>
  AMERICAN.test((typeof message === "string" ? message : JSON.stringify(message)).replace(SAME_IN_BRITISH, ""));

describe("the editor's dictionaries", () => {
  it("a language wears the Beta badge exactly until a native speaker has read it", () => {
    expect({ es: BETA_LOCALES.includes("es"), fr: BETA_LOCALES.includes("fr") }).toEqual({ es: !reviewedES, fr: !reviewedFR });
  });

  it("has no key in two files (the later one would win in silence)", () => {
    const keys = Object.values(editorParts).flatMap((part) => Object.keys(part));
    expect(keys.filter((key, i) => keys.indexOf(key) !== i)).toEqual([]);
  });

  it.each([
    ["es", editorES],
    ["fr", editorFR],
  ] as const)("%s keeps every variable, and has every key once it is finished", (locale, dictionary) => {
    expect(
      translationProblems(source, dictionary, {
        complete: FINISHED_LOCALES.includes(locale),
        mayMatchSource: MAY_MATCH_ENGLISH[locale],
      }),
    ).toEqual([]);
  });

  // English hears both spellings, so en-GB has no words of its own.
  it.each([
    ["es", voiceWordsES],
    ["fr", voiceWordsFR],
  ] as const)("%s has every word Voice hears, and each way to say it keeps the variables", (_locale, words) => {
    expect(translationProblems(voiceWords, words, { complete: true })).toEqual([]);
    const slots = (line: string) => [...new Set(line.match(/\{\w+\}/g) ?? [])].sort().join(" ");
    const lost = (Object.keys(voiceWords) as (keyof typeof voiceWords)[])
      .filter((key) => key.startsWith("voice.say."))
      .filter((key) => words[key].split(";").some((way) => slots(way) !== slots(voiceWords[key])));
    expect(lost).toEqual([]);
  });

  it("en-GB is an overlay: every entry changes something", () => {
    expect(translationProblems(source, editorEnGB, { complete: false })).toEqual([]);
  });

  it("en-GB covers every American spelling, and only those", () => {
    const needed = Object.keys(source).filter((key) => british(source[key]!));
    expect(Object.keys(editorEnGB).sort()).toEqual(needed.sort());
  });

  it("en-GB has no American spelling left in it", () => {
    expect(Object.entries(editorEnGB as Dictionary).filter(([, message]) => british(message))).toEqual([]);
  });
});

describe("the check itself can fail", () => {
  const en: Dictionary = { a: "Hello {name}", b: "Press <b>Apply</b>", c: { one: "{count} photo", other: "{count} photos" } };
  const good: Dictionary = { a: "Hola {name}", b: "Pulsa <b>Aplicar</b>", c: { one: "{count} foto", other: "{count} fotos" } };
  const problems = (d: Dictionary, complete = true) => translationProblems(en, d, { complete });

  it("passes a good translation", () => expect(problems(good)).toEqual([]));
  it("catches a missing key", () => {
    const { a: _a, ...rest } = good;
    expect(problems(rest)).toEqual(["a: missing"]);
    expect(problems(rest, false)).toEqual([]);
  });
  it("catches a lost variable", () => expect(problems({ ...good, a: "Hola" })).toHaveLength(1));
  it("catches a lost tag", () => expect(problems({ ...good, b: "Pulsa Aplicar" })).toHaveLength(1));
  it("catches English left as it was", () => expect(problems({ ...good, a: "Hello {name}" })).toEqual(["a: same as the source"]));
  it("catches a key nobody asked for", () => expect(problems({ ...good, z: "?" })).toEqual(["z: not in the source"]));
  it("catches a plural turned into plain text", () => expect(problems({ ...good, c: "{count} fotos" })).toHaveLength(1));
});
