// Every translated line of the editor and the website, read from the
// dictionaries themselves. The glossary check, the stale check and the
// reviewer's pack all start here.
//
// Not here: the words Voice listens for (`voiceWords.ts`), which list several
// ways to say each thing on purpose (the stale check adds them), and the blog
// posts' bodies, which are components (docs/25-Localization-Plan.md).
import "./resolve-ts.mjs";

const load = (path) => import(new URL(`../../${path}`, import.meta.url).href);

/** @typedef {{surface: "editor"|"site", file: string, key: string, en: string|object, es?: string|object, fr?: string|object, gb?: string|object}} Line */

/** The message as one string; a plural's forms one after the other. */
export const flat = (m) => (m === undefined ? "" : typeof m === "string" ? m : Object.values(m).join(" | "));

/** The name a line goes by everywhere: in the hashes, the allow-list, the pack. */
export const idOf = (line) => `${line.surface}/${line.file}/${line.key}`;

async function editorLines() {
  const [{ editorParts }, { editorES }, { editorFR }, { editorEnGB }] = await Promise.all([
    load("shared/i18n/editor/en-US/index.ts"),
    load("shared/i18n/editor/es/index.ts"),
    load("shared/i18n/editor/fr/index.ts"),
    load("shared/i18n/editor/en-GB.ts"),
  ]);
  return Object.entries(editorParts).flatMap(([file, part]) =>
    Object.entries(part).map(([key, en]) => ({ surface: "editor", file, key, en, es: editorES[key], fr: editorFR[key], gb: editorEnGB[key] })),
  );
}

/** What Voice hears: only the stale check wants these. */
export async function voiceLines() {
  const [en, es, fr] = await Promise.all(["en-US", "es", "fr"].map((l) => load(`shared/i18n/editor/${l}/voiceWords.ts`)));
  return Object.entries(en.voiceWords).map(([key, text]) => ({ surface: "editor", file: "voiceWords", key, en: text, es: es.voiceWords[key], fr: fr.voiceWords[key] }));
}

/** The English of the three lists that releases edit: it is data, not a dictionary. */
async function laggingEnglish() {
  const [cards, { FEATURES }, { featureSlug }, coming, { RELEASES }] = await Promise.all([
    load("marketing/src/data/featureCards.ts"),
    load("marketing/src/data/features.ts"),
    load("marketing/src/data/featureIcons.ts"),
    load("marketing/src/data/comingSoon.ts"),
    load("marketing/src/data/releases.ts"),
  ]);
  const featureCards = {};
  const featureNotes = {};
  const comingItems = {};
  for (const group of FEATURES) featureCards[`group.${featureSlug(group.name)}`] = group.name;
  for (const section of cards.CARD_SECTIONS)
    for (const card of section.items) {
      const slug = featureSlug(card.name);
      featureCards[`${slug}.title`] = card.title;
      featureCards[`${slug}.plain`] = card.plain;
      featureNotes[`${slug}.detail`] = card.detail;
    }
  for (const release of RELEASES)
    release.entries
      .filter((e) => e.tag === "feature")
      .forEach((e, i) => (featureNotes[`${release.version}.${i + 1}`] = e.text));
  for (const group of coming.GROUPS) {
    for (const field of ["short", "name", "blurb"]) comingItems[`group.${group.key}.${field}`] = group[field];
    for (const entry of group.items) {
      comingItems[`${entry.id}.name`] = entry.name;
      if (entry.body !== undefined) comingItems[`${entry.id}.body`] = coming.bodyOf(entry).text;
      if (!entry.detail) continue;
      for (const field of ["where", "needs", "blurb", "catch"]) comingItems[`${entry.id}.${field}`] = entry.detail[field];
      entry.detail.nodes.forEach((n, k) => {
        comingItems[`${entry.id}.node${k + 1}.title`] = n.title;
        comingItems[`${entry.id}.node${k + 1}.text`] = n.text;
      });
    }
  }
  return { featureCards, featureNotes, comingItems };
}

async function siteLines() {
  const [{ COPIES }, { OVERLAYS }, lagging] = await Promise.all([
    load("marketing/src/i18n/check.ts"),
    load("marketing/src/i18n/overlays.ts"),
    laggingEnglish(),
  ]);
  const sources = [...COPIES.map((c) => [c.name, c.messages]), ...Object.entries(lagging)];
  const files = await Promise.all(
    sources.map(async ([file, messages]) => {
      const [es, fr, gb] = await Promise.all(["es", "fr", "en-GB"].map((at) => OVERLAYS[at][file]().then((m) => m.default)));
      return Object.entries(messages).map(([key, en]) => ({ surface: "site", file, key, en, es: es[key], fr: fr[key], gb: gb[key] }));
    }),
  );
  // A list that may lag its source has English with no translation yet: not a line to check.
  return files.flat().filter((l) => l.es !== undefined || l.fr !== undefined || l.gb !== undefined);
}

/** @returns {Promise<Line[]>} */
export async function allLines() {
  return (await Promise.all([editorLines(), siteLines()])).flat();
}
