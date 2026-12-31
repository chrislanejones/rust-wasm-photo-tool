// How the reviewer's pack is ordered and written, with no browser in it.
// scripts/i18n/pack.mjs takes the pictures and calls this.
import { withoutTags } from "../../shared/i18n/without-tags.ts";
import { flat, idOf } from "./lines.mjs";

/** The words as they look on screen. */
const plain = (text) => withoutTags(flat(text).replace(/\u00ad/g, "")).replace(/\s+/g, " ").trim();

const SURFACE = { editor: "Editor", site: "Website" };
/** Dictionaries whose name doesn't say where their lines are. */
const FILES = {
  "editor/chrome": "top bar and shell", "editor/commands": "tool names and the command palette", "editor/files": "files, sync and storage",
  "editor/text": "text, shapes and pins", "editor/voiceWords": "what Voice listens for, spoken and not shown", "site/seo": "search results",
  "site/site": "every page's header and footer", "site/legal": "legal pages", "site/post": "blog posts' frame", "site/posts": "blog titles and summaries",
  "site/featureCards": "Features page cards", "site/featureNotes": "Features page notes", "site/comingItems": "What's Coming items", "site/coming": "What's Coming",
};
const fileOf = (line) => `${line.surface}/${line.file}`;
const about = (line) => FILES[fileOf(line)] ?? line.file.replace(/([A-Z])/g, " $1").toLowerCase();

/** What a person sees first comes first. */
const FIRST = [
  ["The top bar", (l) => /^editor\/chrome\/topbar\./.test(idOf(l))],
  ["Tool names", (l) => /^editor\/commands\/commands\.(tool|subtool|group)\./.test(idOf(l))],
  ["Buttons", (l) => l.surface === "editor" && l.file !== "voiceWords" && plain(l.en).length <= 24 && !/[.:{]/.test(plain(l.en))],
  ["The website's home page", (l) => fileOf(l) === "site/home"],
  ["The website's header and footer", (l) => fileOf(l) === "site/site"],
];

/** The first picture a line is in. A short line must be a label of its own;
 *  a line with {variables} is found by its longest fixed stretch. */
export function whereOf(lines, lang, places) {
  const seen = places.map((p) => ({ ...p, labels: new Set(p.words), all: p.words.join("\n") }));
  // What is on every screen is shown on the one people start from: the first
  // tool, the home page. Overlays last: the screen behind them is in there too.
  const FIRST_SEEN = [/^(enhance\/compress|\/)$/, /^enhance/, /^select/, /^create/, /^edit/, /^topbar/, /^settings|^\//, /^batch/];
  const order = (p) => { const i = FIRST_SEEN.findIndex((re) => re.test(p.place)); return i < 0 ? FIRST_SEEN.length : i; };
  seen.sort((a, b) => order(a) - order(b) || (a.shot < b.shot ? -1 : 1));
  const where = new Map();
  for (const line of lines) {
    const forms = (typeof line[lang] === "string" ? [line[lang]] : Object.values(line[lang])).map(plain);
    const found = line.file === "voiceWords" ? undefined : seen.find((p) =>
      p.surface === line.surface && forms.some((text) => {
        if (p.labels.has(text)) return true;
        const fixed = text.split(/\{\w+\}/).map((s) => s.trim()).sort((a, b) => b.length - a.length)[0];
        return fixed.length >= 14 && p.all.includes(fixed);
      }));
    where.set(idOf(line), { text: `${SURFACE[line.surface]}: ${found ? found.place : about(line)}`, shot: found?.shot });
  }
  return where;
}

/** The lines as `{title, lines}` sections, in files of at most `cap` characters. */
export function partsOf(lines, where, cap = 350_000) {
  const left = new Set(lines);
  const take = (test) => [...left].filter(test).map((l) => (left.delete(l), l));
  const first = FIRST.map(([title, test]) => ({ title, lines: take(test) }));
  const rest = [...new Set([...left].map(fileOf))].map((file) => {
    const mine = take((l) => fileOf(l) === file);
    return { title: `${SURFACE[mine[0].surface]}: ${about(mine[0])}`, lines: mine };
  });
  const size = (s) => s.lines.reduce((n, l) => n + 80 + idOf(l).length + flat(l.en).length * 2.3 + (where.get(idOf(l)).shot?.length ?? 0), 0);
  const parts = [first.filter((s) => s.lines.length)];
  let used = Infinity;
  for (const section of rest) {
    if (used + size(section) > cap) { parts.push([]); used = 0; }
    parts.at(-1).push(section);
    used += size(section);
  }
  return parts;
}

/** Markdown would eat a `|`, a tag or a star. */
const cell = (text) => flat(text).replace(/([\\|*`<[\]])/g, "\\$1").replace(/\n/g, " ").replace(/\u00ad/g, "&shy;");
const heading = (section) => `${section.title} (${section.lines.length})`;

function table(section, { lang, language, where }) {
  const rows = section.lines.map((l) => {
    const w = where.get(idOf(l));
    return `| \`${idOf(l)}\` | ${cell(l.en)} | ${cell(l[lang])} | ${w.shot ? `[${cell(w.text)}](${w.shot})` : cell(w.text)} |`;
  });
  return `## ${heading(section)}\n\n| Line | English | ${language} | Where |\n| --- | --- | --- | --- |\n${rows.join("\n")}\n`;
}

/** The files' text, the one to start with first. */
export function review({ lang, language, parts, where, settle, committed }) {
  const file = (i) => (i ? `review-${lang}-${i + 1}.md` : `review-${lang}.md`);
  const total = parts.flat().reduce((n, s) => n + s.lines.length, 0);
  const intro = `# Image Horse in ${language}: for a native reader

Every ${language} line in the editor and on the website: ${total.toLocaleString("en-US")} of them, drafted and not yet
read by a native speaker. **To send a correction**, edit the ${language} column on GitHub (the pencil on
this page) and open a pull request, or use **Send a correction** in the editor (Settings › General ›
Language) or at the foot of any ${language} page of [the website](https://imagehorse.app/${lang}): it opens a
form with the page already filled in. One line is as welcome as a hundred. Leave
\`{words in braces}\` and \`<tags>\` as they are; \`one | other\` is a line's singular and plural. The voice we
aim for is in [GLOSSARY.md](../../shared/i18n/GLOSSARY.md).
${committed ? "" : "\nThe pictures are too big to keep here: \`pnpm i18n:pack\` makes them.\n"}
The lines people see most are on this page. ${parts.length > 1 ? "The rest:" : ""}

${parts.slice(1).map((p, i) => `- [Part ${i + 2}](${file(i + 1)}): ${p.map(heading).join(", ")}`).join("\n")}

## Words to settle

These lines say one thing two ways. Which word is right?

| English | Most lines say | These say | Lines |
| --- | --- | --- | --- |
${settle.map((s) => `| ${s.term} | ${cell(s.word)} | ${cell(s.says)} | ${s.lines.length}: ${s.lines.slice(0, 3).map((l) => `\`${l}\``).join(", ")}${s.lines.length > 3 ? ", …" : ""} |`).join("\n")}
`;
  return parts.map((sections, i) =>
    `${i ? `# ${language}, part ${i + 1} of ${parts.length}\n\n[Start here](${file(0)}): how to send a correction.\n` : intro}\n${sections.map((s) => table(s, { lang, language, where })).join("\n")}`,
  );
}
