// The dictionaries, checked (docs/25-Localization-Plan.md, decisions 2 and 4).
import { describe, expect, it } from "vitest";
import { translationProblems } from "../../../shared/i18n/check";
import { editorEnGB } from "../../../shared/i18n/editor/en-GB";
import { editorEnUS } from "../../../shared/i18n/editor/en-US";
import { account } from "../../../shared/i18n/editor/en-US/account";
import { chrome } from "../../../shared/i18n/editor/en-US/chrome";
import { settings } from "../../../shared/i18n/editor/en-US/settings";
import { toasts } from "../../../shared/i18n/editor/en-US/toasts";
import { editorES } from "../../../shared/i18n/editor/es";
import { editorFR } from "../../../shared/i18n/editor/fr";
import { FINISHED_LOCALES } from "../../../shared/i18n/locales";
import type { Dictionary } from "../../../shared/i18n/t";

const source: Dictionary = editorEnUS;

/** Rightly the same in every language (brand names, "PSD"). By key. */
const MAY_MATCH_ENGLISH: readonly string[] = [];

/** Words British English spells or says differently. */
const AMERICAN =
  /\b(colou?rless|\w*color(s|ed|ing|ful|ize\w*)?|gray(s|ed|ing|scale)?|(re)?center(s|ed|ing)?|\w+(iz(e[sd]?|er|ers|ing|ation)|yz(e[sd]?|ing))|licenses?|favorites?|cancell?ed|cancel(ed|ing)|label(ed|ing)|catalogs?|behaviors?|meters?|trash)\b/i;
/** Matched by the pattern above and spelt the same in Britain. */
const SAME_IN_BRITISH = /\b(re)?siz(e[sd]?|er|ers|ing)\b|\bcancelled\b/gi;

const british = (message: Dictionary[string]) =>
  AMERICAN.test((typeof message === "string" ? message : JSON.stringify(message)).replace(SAME_IN_BRITISH, ""));

describe("the editor's dictionaries", () => {
  it("has no key in two files (the later one would win in silence)", () => {
    const keys = [settings, account, chrome, toasts].flatMap((part) => Object.keys(part));
    expect(keys.filter((key, i) => keys.indexOf(key) !== i)).toEqual([]);
  });

  it.each([
    ["es", editorES],
    ["fr", editorFR],
  ] as const)("%s keeps every variable, and has every key once it is finished", (locale, dictionary) => {
    expect(
      translationProblems(source, dictionary, {
        complete: FINISHED_LOCALES.includes(locale),
        mayMatchSource: MAY_MATCH_ENGLISH,
      }),
    ).toEqual([]);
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
