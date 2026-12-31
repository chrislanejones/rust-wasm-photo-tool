// Spanish and French commands (ADR-126). The words are in the dictionaries
// (shared/i18n/editor/*/voiceWords.ts, which says how a line is written); this
// file reads them.
//
// ONE MATCHER STILL MAKES EVERY COMMAND. A phrase has to fit one dictionary
// line whole. That line's English, with the same color or number in it, is
// then said to the English matcher ("pinta el círculo de rojo" → "make circle
// red"), so the limits, the undo steps and the deletes that ask first are the
// ones English has. Nothing fits: no match, never a guess.
//
// THE LABEL GOES THE OTHER WAY: the English label is found among the English
// lines and shown as the first way to say that line, so a "pick one" chip
// reads back as the same command.
import type { VoiceWordKey, VoiceWords } from "@/lib/i18n";
import type { CanvasCommand, CanvasTarget, Direction, DrawName } from "@/lib/canvasCommands";
import type { PlacementCell } from "@/components/PlacementGrid";
import { normalizeTranscript, plainWords } from "./normalizeTranscript";
import type { SpokenLanguage, VoiceMatch, VoicePaletteEntry } from "./matchVoiceCommand";
import { sizeChoices, type VoiceExportMatch } from "./voiceSize";
import { AND, colorWord, joinWith, MAX_STEPS, matchSteps, matchVoiceWrite, plural, shapeOf, shapeWord, writeMatch, type VoiceCanvasMatch } from "./voiceCanvas";

type Bare<P extends string> = VoiceWordKey extends infer K ? (K extends `${P}${infer Rest}` ? Rest : never) : never;
type Word = Bare<"voice.word.">;

const split = (line: string) => line.split(";").map((s) => s.trim());

/** Every phrase a line stands for: "(a|b) c" is "a c" and "b c". */
export function expandLine(line: string): string[] {
  const group = /\(([^()]*)\)/.exec(line);
  if (!group) return [line.replace(/\s+/g, " ").trim()];
  const [before, after] = [line.slice(0, group.index), line.slice(group.index + group[0].length)];
  return group[1]!.split("|").flatMap((side) => expandLine(before + side + after));
}

/** The first way to say it, for a label. */
const shown = (line: string) => expandLine(split(line)[0]!)[0]!;
const upperFirst = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);
const lowerFirst = (s: string) => s.charAt(0).toLocaleLowerCase() + s.slice(1);
const longestFirst = (list: Iterable<string>) => [...new Set(list)].sort((a, b) => b.length - a.length);

/** A phrase as a pattern reads it: each word with a space after it, so a
 *  pattern's optional words leave no gaps. */
const spaced = (s: string) => (s ? `${s} ` : "");
const oneOf = (phrases: Iterable<string>) => `(?:${longestFirst(phrases).map(spaced).join("|")})`;

/** "después" as a pattern that also hears "despues", for words read raw. */
const anyAccent = (s: string) =>
  s.normalize("NFD").replace(/([a-z])[\u0300-\u036f]*/gi, (_, c: string) => {
    const all = ACCENTED[c.toLowerCase()];
    return all ? `(?:${c}[\\u0300-\\u036f]?|[${all}])` : c;
  });
const ACCENTED: Record<string, string> = { a: "áàâ", c: "ç", e: "éèêë", i: "íîï", o: "óô", u: "úùûü" };

/** What a `{slot}` hears, its English, and how that English is shown here. */
interface Slot {
  source: string;
  read: (said: string) => string | null;
  show: (english: string) => string | null;
}
interface Line {
  english: string;
  local: string;
  /** `first`: the words it can start with, or null for any. The browser compiles
   *  a pattern the first time it runs, so most are never compiled at all. */
  patterns: { re: RegExp; slots: string[]; first: Set<string> | null }[];
  /** Finds this line from an English label. */
  labelled: { re: RegExp; slots: string[] };
}

const SLOT = /\{(\w+)\}/g;

function compile(source: VoiceWords, words: VoiceWords) {
  const word = (key: Word) => words[`voice.word.${key}`];
  const pairs = (key: Word) =>
    split(word(key)).flatMap((line) => {
      const [from, to] = line.split(">");
      return to === undefined ? [] : [[plainWords(from!), plainWords(to)] as const];
    });

  // ── How it is said → the plain form the lines are read in ─────────────────
  /** "borrar" is "borra", "dessinez" is "dessine", "al" is "a el". */
  let from: string[] = [];
  const swap = new Map<string, string>();
  for (const line of split(word("forms"))) {
    const [form, to] = line.split(">");
    from.push(plainWords(form!));
    if (to === undefined) continue;
    for (const f of from) swap.set(f, plainWords(to));
    from = [];
  }
  const short = pairs("short");
  for (const [a, b] of short) swap.set(a, b);
  const swapped = (plain: string) => plain.replace(/[a-z0-9]+/g, (w) => swap.get(w) ?? w);

  const known = new Set(
    // The examples are spelled as people write them ("hazlo").
    Object.entries(words).filter(([k]) => !k.startsWith("voice.help.")).map(([, line]) => line).join(";").split(/[;|(){}>]/).flatMap((s) => plainWords(s).split(" ")));
  /** "hazlo" is "haz lo", "dibújame" is "dibuja me", "acércate" is "acerca te".
   *  Spanish writes them as one word; only after a word that is in the
   *  dictionary, and "lote" is not "lo te". */
  const clitic = (w: string) => {
    if (known.has(w)) return w;
    const m = /^([a-z]+?)(me|nos|(?<=[a-z]{3})te)?(lo|la|los|las|le|les)?$/.exec(w);
    return m && (m[2] || m[3]) && known.has(m[1]!) ? [m[1], m[2], m[3]].filter(Boolean).join(" ") : w;
  };
  const FILLER = new RegExp(`(?:^| )(?:${longestFirst(split(word("filler")).map(plainWords)).join("|")})(?= |$)`, "g");
  const OPENER = new RegExp(`^(?:${longestFirst(split(word("opener")).map(plainWords)).join("|")})(?: |$)`);
  /** "16:9", "1920x1080" and "5 %" in words: the marks go with the rest. */
  const [by, percent] = [split(word("by"))[0]!, split(word("percent"))[0]!];
  const marks = (raw: string) => raw.replace(/(\d)\s*(?:[:×/]|x)\s*(?=\d)/gi, `$1 ${by} `).replace(/(\d)\s*%/g, `$1 ${percent} `);
  const unfilled = (raw: string) => {
    // "-45" is not "45": a word no line knows, so it matches nothing.
    const s = plainWords(marks(raw).replace(/[-−–]\s*(?=\d)/g, " minus "));
    return s.split(" ").map(clitic).join(" ").replace(FILLER, "").trim();
  };
  const plain = (raw: string): string => {
    let s = unfilled(raw);
    for (let was = ""; was !== s; ) [was, s] = [s, s.replace(OPENER, "")];
    return swapped(s);
  };
  /** A dictionary phrase, in the same form. */
  const own = (phrase: string) => swapped(plainWords(phrase));
  const said = (key: Word) => split(word(key)).flatMap(expandLine).map(own);

  const the = said("the");
  const ART = `(?:${oneOf(the)})?`;
  const LEADING_THE = new RegExp(`^${ART}`);
  const bare = (s: string) => spaced(s).replace(LEADING_THE, "").trim();

  // ── Slots ─────────────────────────────────────────────────────────────────
  const keysOf = (prefix: string) =>
    (Object.keys(source) as VoiceWordKey[]).filter((k) => k.startsWith(`voice.word.${prefix}.`)).map((k) => k.slice(`voice.word.${prefix}.`.length));
  /** A slot whose English is each key's English word. */
  const listed = (prefix: string, withThe = false): Slot & { heard: Map<string, string> } => {
    const heard = new Map<string, string>();
    const display = new Map<string, string>();
    for (const id of keysOf(prefix)) {
      const english = split(source[`voice.word.${prefix}.${id}` as VoiceWordKey])[0]!;
      const line = words[`voice.word.${prefix}.${id}` as VoiceWordKey];
      display.set(english, shown(line));
      for (const p of split(line).flatMap(expandLine)) heard.set(withThe ? bare(own(p)) : own(p), english);
    }
    return {
      heard,
      source: `${withThe ? ART : ""}${oneOf(heard.keys())}`,
      read: (s) => heard.get(withThe ? bare(s) : s) ?? null,
      show: (english) => display.get(english) ?? null,
    };
  };

  // Numbers: digits, or words added up ("cuarenta y cinco", "quatre vingt dix").
  const AND_NUMBER = "+";
  const numbers = new Map(split(word("numbers")).map((l) => [own(l.replace(/ \S+$/, "")), l.slice(l.lastIndexOf(" ") + 1)] as const));
  const numberWords = longestFirst(numbers.keys());
  const PERCENT = new RegExp(` (?:${longestFirst(said("percent")).join("|")})$`);
  const readNumber = (raw: string): string | null => {
    const s = raw.replace(PERCENT, "");
    if (/^\d+$/.test(s)) return String(Number(s));
    let [rest, total, room, joined] = [s, 0, 1000, false];
    let first = true;
    while (rest) {
      const w = numberWords.find((n) => rest === n || rest.startsWith(`${n} `));
      if (w === undefined) return null;
      rest = rest.slice(w.length).trim();
      const v = numbers.get(w)!;
      if (v === AND_NUMBER) {
        if (first || joined || !rest) return null;
        joined = true;
        continue;
      }
      const n = Number(v);
      // "deux cents": the hundreds multiply what came before.
      if (n === 100 && !joined && total >= 2 && total <= 9) [total, room] = [total * 100, 100];
      else if (n >= 1000 || (n === 0 && !(first && !rest))) return first && !rest ? String(n) : null;
      else if (n >= room) return null;
      else {
        total += n;
        // French counts sixty-ten and eighty-ten.
        room = n % 100 === 0 ? 100 : (n === 60 || n === 80) && numbers.has("soixante") ? 20 : n >= 20 && n % 10 === 0 ? 10 : 0;
      }
      [first, joined] = [false, false];
    }
    return first ? null : String(total);
  };

  /** A size in pixels, past the 1000 above: "1920", "1.920", "mil novecientos
   *  veinte". */
  const thousand = [...numbers].find(([, v]) => v === "1000")![0];
  const readSize = (s: string): string | null => {
    const written = s.replace(/^(\d{1,2}) (\d{3})$/, "$1$2");
    if (/^\d{1,5}$/.test(written)) return String(Number(written));
    const at = s.split(" ").indexOf(thousand);
    if (at < 0) return readNumber(s);
    const [front, back] = [s.split(" ").slice(0, at).join(" "), s.split(" ").slice(at + 1).join(" ")];
    const [n, rest] = [front ? Number(readNumber(front) ?? 0) : 1, back ? readNumber(back) : "0"];
    return n >= 1 && n < 100 && rest !== null && Number(rest) < 1000 ? String(n * 1000 + Number(rest)) : null;
  };

  // What an edit means: "it", "the circle", "all the circles", "everything".
  const things = new Map<string, { english: string; one: string; all: string; it: string }>();
  const one = new Map<string, string>();
  const many = new Map<string, string>();
  const nouns = [["text", "text"], ["shape", "shape"], ...keysOf("shape").map((id) => [`shape.${id}`, shapeWord(id as DrawName)])] as [Word, string][];
  for (const [key, english] of nouns) {
    const [a, it, all, ...more] = split(word(key)) as [string, string, string, ...string[]];
    things.set(english, { english, one: a, it, all });
    for (const p of [a, it, ...more].flatMap(expandLine)) one.set(bare(own(p)), english);
    many.set(bare(own(all).slice(own(all).indexOf(" ") + 1)), english);
  }
  const its = new Set(said("it"));
  const selection = new Set(said("selection"));
  const everything = said("everything");
  const all = said("all");
  const ALL_OF = new RegExp(`^${oneOf(all)}`);
  const NOUN = oneOf([...one.keys(), ...many.keys()]);
  const target: Slot = {
    source: `(?:${oneOf([...its, ...selection, ...everything])}|${ART}${NOUN}|${oneOf(all)}${ART}${NOUN})`,
    read: (s) => {
      // Before "it", which turns the photo.
      if (selection.has(s)) return "selection";
      if (its.has(s)) return "it";
      if (everything.includes(s)) return "everything";
      const named = one.get(bare(s));
      if (named) return named;
      const rest = spaced(s).replace(ALL_OF, "").trim();
      if (rest === s) return null;
      // "todo el círculo" is the whole circle, not every circle.
      const each = many.get(bare(rest)) ?? (one.get(bare(rest)) === "text" ? "text" : one.get(rest));
      return each ? `all ${each === "text" ? each : plural(each)}` : null;
    },
    show: (english) => {
      if (english === "it" || english === "selection") return shown(word("it"));
      if (english === "everything") return shown(word("everything"));
      const word_ = english.replace(/^all /, "");
      for (const t of things.values()) {
        if (english.startsWith("all ")) {
          if (word_ === t.english || word_ === plural(t.english)) return t.all;
        } else if (word_ === t.english) return t.it;
      }
      // Said in English by its other name ("box"): the same shape's.
      const shape = shapeOf(word_);
      return shape ? things.get(shapeWord(shape))!.it : null;
    },
  };

  const colors = listed("color");
  const cells = listed("cell");
  const onPhoto = said("onPhoto");
  const directions = listed("direction");
  const headings = listed("heading");
  const sizes = listed("size");
  const digits = (english: string) => (/^\d+$/.test(english) ? english : null);
  // One word at a time: "dix sept" as a word of its own beside "dix" and
  // "sept" gave a long run of them endless ways to be read.
  const NUMBER = `(?:\\d+ |${oneOf(numberWords.flatMap((w) => w.split(" ")))})+`;
  const pixels: Slot = { source: NUMBER, read: readSize, show: digits };
  const slots: Record<string, Slot> = {
    target,
    color: {
      source: `(?:${colors.source}|[0-9a-f]{6} )`,
      read: (s) => colors.read(s) ?? (/^[0-9a-f]{6}$/.test(s) ? s : null),
      show: (e) => colors.show(e === "grey" ? "gray" : e) ?? (/^[0-9a-f]{6}$/.test(e) ? `#${e}` : null),
    },
    cell: { ...cells, source: `${cells.source}(?:${oneOf(onPhoto)})?`, read: (s) => cells.read(onPhoto.reduce((r, p) => (r.endsWith(` ${p}`) ? r.slice(0, -p.length - 1) : r), s)) },
    direction: directions,
    what: listed("adjust", true),
    preset: listed("preset"),
    // Only number words, so "la estrella 45" can't be "la" and "estrella 45".
    n: { source: `${NUMBER}(?:${oneOf(said("percent"))})?`, read: readNumber, show: digits },
    w: pixels,
    h: pixels,
    side: listed("side"),
    format: listed("format"),
  };

  // ── Lines ─────────────────────────────────────────────────────────────────
  /** A line as a pattern over `spaced` words. */
  const pattern = (phrase: string) => {
    const names: string[] = [];
    // Spaces go: every word brings its own.
    const re = phrase
      .replace(SLOT, (_, name: string) => `<${names.push(name) - 1}>`)
      .replace(/<\d+>|[^<>()|]+/g, (part) => (part.startsWith("<") ? part : own(part).split(" ").map(spaced).join("")))
      .replace(/\(/g, "(?:")
      .replace(/<(\d+)>/g, (_, i: string) => `(${slots[names[Number(i)]!]!.source})`);
    const starts = expandLine(phrase).map((way) => (way.startsWith("{") ? "" : own(way.split("{")[0]!).split(" ")[0]!));
    return { re: new RegExp(`^${re}$`), slots: names, first: starts.includes("") ? null : new Set(starts) };
  };
  const labelPattern = (english: string) => {
    const names: string[] = [];
    const marked = normalizeTranscript(english.replace(SLOT, (_, name: string) => ` slot${names.push(name) - 1}slot `));
    return { re: new RegExp(`^${marked.replace(/slot\d+slot/g, "(.+?)")}$`), slots: names };
  };
  const lines: Line[] = (Object.keys(source) as VoiceWordKey[])
    .filter((k) => k.startsWith("voice.say."))
    .map((k) => ({ english: source[k], local: words[k], patterns: split(words[k]).map(pattern), labelled: labelPattern(source[k]) }));

  /** "Redimensiona a 1920", in the English `sizeChoices` reads, or null. */
  const noSide = (s: string): string | null => {
    for (const key of ["sizeNoSide", "sizeNoSideIt"] as const) {
      for (const p of split(word(key)).map(pattern)) {
        const m = p.re.exec(spaced(s));
        const phrase = m && fill(source[`voice.word.${key}`], m, p.slots, (slot, said) => slot.read(said));
        if (phrase) return phrase;
      }
    }
    return null;
  };

  /** Fill a line's slots, or null when one of them isn't what it says. */
  const fill = (line: string, m: RegExpExecArray, names: string[], read: (slot: Slot, said: string) => string | null): string | null => {
    const values: Record<string, string> = {};
    for (const [i, name] of names.entries()) {
      const v = read(slots[name]!, m[i + 1]!.trim());
      if (v === null) return null;
      values[name] = v;
    }
    return line.replace(SLOT, (_, name: string) => values[name]!);
  };

  /** "de el" is written "del". */
  const contracted = (s: string) =>
    split(word("short")).reduce((r, l) => {
      const [to, full] = l.split(">") as [string, string];
      return r.split(` ${full} `).join(` ${to} `);
    }, s);
  const written = (s: string) => upperFirst(contracted(s.replace(/\s+/g, " ").trim()));

  // ── Drawing: a verb, "a", then a shape and its words in any order ─────────
  const shapes = new Map([...one].filter(([, english]) => english !== "text"));
  const hollow = said("hollow");
  // The place may come first: "arriba a la izquierda dibuja una estrella".
  const DRAW = new RegExp(`^(${slots.cell!.source})?(?:${oneOf(said("draw"))}(?:${oneOf([...said("a"), ...the])})?|${oneOf(said("put"))}${oneOf(said("a"))})`);
  // "Quiero un círculo". The words are openers too, so `plain` has dropped them:
  // this reads the phrase as it was said. "Quiero el círculo" asks for nothing.
  const WANT = new RegExp(`^${oneOf(split(word("want")).map((w) => swapped(unfilled(w))))}${oneOf(said("a"))}`);
  const pieces: [string, RegExp, (s: string) => string | null][] = [
    ["shape", new RegExp(`^${oneOf(shapes.keys())}`), (s) => shapes.get(s) ?? null],
    ["cell", new RegExp(`^${slots.cell!.source}`), slots.cell!.read],
    ["heading", new RegExp(`^${headings.source}`), headings.read],
    ["size", new RegExp(`^${sizes.source}`), sizes.read],
    ["hollow", new RegExp(`^${oneOf(hollow)}`), () => "outline"],
    ["color", new RegExp(`^(?:${oneOf(said("inColor"))})?${colors.source}`), (s) => {
      for (let w = s; w; w = w.includes(" ") ? w.slice(w.indexOf(" ") + 1) : "") if (colors.heard.has(w)) return colors.heard.get(w)!;
      return null;
    }],
  ];
  /** Read a phrase's pieces into `found`; false when a word is none of them. */
  const describes = (rest: string, found: Record<string, string>): boolean => {
    while (rest) {
      // The longest piece that fits here, so "arriba a la izquierda" is a corner.
      let best: [string, string, number] | null = null;
      for (const [name, re, read] of pieces) {
        const m = re.exec(rest);
        const value = m && !(name in found) ? read(m[0].trim()) : null;
        if (m && value !== null && (!best || m[0].length > best[2])) best = [name, value, m[0].length];
      }
      if (!best) return false;
      found[best[0]] = best[1];
      rest = rest.slice(best[2]);
    }
    return true;
  };
  /** The English "draw a …" of a phrase that draws, or null. */
  const drawn = (raw: string): string | null => {
    const s = spaced(plain(raw));
    const start = DRAW.exec(s);
    const wanted = start ? "" : spaced(swapped(unfilled(raw)));
    const want = WANT.exec(wanted);
    if (!start && !want) return null;
    const found: Record<string, string> = {};
    const first = start?.[1] && slots.cell!.read(start[1].trim());
    if (first) found.cell = first;
    if (!describes(start ? s.slice(start[0].length) : wanted.slice(want![0].length), found) || !found.shape) return null;
    return ["draw", found.size, found.color, found.shape, found.hollow, found.heading, found.cell && `in ${found.cell}`].filter(Boolean).join(" ");
  };
  const drawLabel = (c: Extract<CanvasCommand, { do: "draw" }>) => {
    const at = (cell: PlacementCell) => shown(word(`cell.${cell}`));
    const to = (d: Direction) => shown(word(`heading.${d}`));
    return written(
      [
        shown(word("draw")),
        c.shape ? things.get(shapeWord(c.shape))!.one : split(word("shape"))[0],
        c.size !== "medium" && shown(word(`size.${c.size}`)),
        c.color && `${shown(word("inColor"))} ${slots.color!.show(colorWord(c.color)) ?? c.color}`,
        c.outline && shown(word("hollow")),
        c.direction && to(c.direction),
        c.cell && at(c.cell),
      ].filter(Boolean).join(" "),
    );
  };

  // ── Writing: the words after the verb, exactly as heard ───────────────────
  const writeLeads = new Set(said("write"));
  const writeTheLeads = new Set(said("writeThe"));
  const verb = shown(word("write"));
  const writes = (raw: string, leads = writeLeads): VoiceCanvasMatch | null => {
    const tokens = raw.trim().split(/\s+/);
    for (let k = Math.min(tokens.length - 1, 8); k > 0; k--) {
      const lead = plain(tokens.slice(0, k).join(" "));
      // Every word has to belong to the command: "escribe gracias mamá",
      // "escribe por favor Hola".
      if (!leads.has(lead) || tokens.slice(0, k - 1).some((_, j) => plain(tokens.slice(0, j + 1).join(" ")) === lead)) continue;
      return writeMatch(tokens.slice(k).join(" ").replace(/^[:,«\s]+|[»\s]+$/g, ""), upperFirst(verb));
    }
    return null;
  };

  /** "Agrega el texto hola". It could also mean the text that is there, so
   *  "agrega el texto rojo" is neither. "Gracias" is all filler, and is
   *  written. */
  const writesThe = (raw: string) => {
    const m = writes(raw, writeTheLeads);
    if (m?.command.do !== "write") return null;
    const said = plain(m.command.text);
    return said && describes(spaced(said), {}) ? null : m;
  };

  const NOT = new RegExp(`(?:^| )(?:${longestFirst(said("not")).join("|")})(?: |$)`);
  const yes = new Set(split(word("yes")).map(plain));
  const exportIt = new Set(said("exportIt"));

  const ands = split(word("and"));
  const and = joinWith(ands.map(anyAccent));
  /** A chain without its words to write: "dibuja un círculo y escribe no". */
  const commandsIn = (raw: string): string => {
    const writing = (s: string) => writes(s) !== null || writesThe(s) !== null || matchVoiceWrite(s) !== null;
    if (writing(raw)) return "";
    const at = [...raw.matchAll(and), ...raw.matchAll(AND)].filter((m) => writing(raw.slice(m.index + m[0].length))).map((m) => m.index);
    return at.length ? raw.slice(0, Math.min(...at)) : raw;
  };
  const carry = { draw: word("carry.draw"), recolor: word("carry.edit"), scale: word("carry.edit"), move: word("carry.move") };

  // ── A tool or a page by its name ──────────────────────────────────────────
  const LEAD = new RegExp(`^${oneOf(said("lead"))}`);
  const LEAD_NOUN = new RegExp(`^${ART}${oneOf(said("leadNoun"))}`);
  const TRAILER = new RegExp(` ${oneOf(said("trailer"))}$`);
  /** What to look up, most literal first, as the English matcher does. */
  const variants = (s: string) => {
    const out = [s];
    const add = (v: string) => v.trim() && !out.includes(v.trim()) && out.push(v.trim());
    for (const v of [s, spaced(s).replace(TRAILER, "").trim()]) {
      add(v);
      const led = spaced(v).replace(LEAD, "").trim();
      add(led);
      add(bare(led));
      add(bare(spaced(led).replace(LEAD_NOUN, "").trim()));
    }
    return out;
  };

  return {
    plain, own, bare, lines, fill, drawn, drawLabel, writes, writesThe, written, variants, target, things, ands, and, carry,
    commandsIn, noSide,
    refuses: (raw: string) => NOT.test(plain(raw)),
    isYes: (raw: string) => yes.has(plain(raw)),
    isExportIt: (raw: string) => exportIt.has(plain(raw)),
    vague: new Set(split(word("vague")).map(plainWords)),
    draw: shown(word("draw")),
    write: verb,
    writeLabel: (text: string) => `${upperFirst(verb)} “${text}”`,
  };
}

type Compiled = ReturnType<typeof compile>;
const compiled = new WeakMap<VoiceWords, Compiled>();
function compiledFor(source: VoiceWords, words: VoiceWords): Compiled {
  let c = compiled.get(words);
  if (!c) compiled.set(words, (c = compile(source, words)));
  return c;
}

/** The part of a palette label after the last "›": "Crear › Pincel". */
const lastPart = (label: string) => (label.split("›").pop() ?? label).replace(/…/g, "").trim();

/** Everything voice needs to work in one more language. `palette`: the
 *  commands with their names in it. */
export function spokenLanguage(source: VoiceWords, words: VoiceWords, palette: readonly VoicePaletteEntry[]): SpokenLanguage {
  const c = compiledFor(source, words);
  type English = (phrase: string) => VoiceMatch | null;

  const byName = (s: string): VoiceMatch | null => {
    const hits = palette.filter((p) => [p.label.replace(/…/g, ""), lastPart(p.label)].some((n) => c.bare(c.own(n)) === c.bare(s)));
    const hit = hits.length === 1 ? hits[0]! : null;
    return hit && { kind: "palette", id: hit.id, label: hit.label, disabled: !!hit.disabled };
  };
  const byLine = (s: string, english: English): VoiceMatch | null => {
    const first = s.split(" ", 1)[0]!;
    for (const line of c.lines) {
      for (const p of line.patterns) {
        const m = p.first?.has(first) === false ? null : p.re.exec(spaced(s));
        const phrase = m && c.fill(line.english, m, p.slots, (slot, said) => slot.read(said));
        const match = phrase && english(phrase);
        if (match) return match;
      }
    }
    return null;
  };
  /** One command, the whole phrase. */
  const single = (raw: string, english: English): VoiceMatch | null => {
    const text = c.writes(raw);
    if (text) return text;
    const s = c.plain(raw);
    if (!s) return null;
    const drawn = c.drawn(raw);
    const shape = drawn && english(drawn);
    if (shape) return shape;
    // "Seleccionar elipse" is that tool, before it is "select the oval".
    const tool = palette.find((p) => p.label.includes("›") && c.bare(c.own(p.label)) === c.bare(s));
    if (tool) return byName(s);
    const tries = c.variants(s);
    for (const read of [(v: string) => byLine(v, english), byName]) {
      for (const v of tries) {
        const m = read(v);
        if (m) return m;
      }
    }
    return c.writesThe(raw);
  };

  /** The end of "… y expórtala", "… et exporte en WebP". */
  const exportIn = (raw: string, english: English): VoiceExportMatch | null => {
    const m = single(raw, english);
    if (m?.kind === "export") return m;
    return c.isExportIt(raw) || (m?.kind === "action" && m.action === "export") ? { kind: "export", label: "Export" } : null;
  };

  /** An English label, as the first way to say the same thing here. */
  const labelOf = (english: string): string => {
    const s = /-\d/.test(english) ? "" : normalizeTranscript(english);
    for (const line of c.lines) {
      const m = line.labelled.re.exec(s);
      const text = m && c.fill(shown(line.local), m, line.labelled.slots, (slot, said) => slot.show(said));
      if (text) return c.written(text);
    }
    return english;
  };
  /** What a message calls the thing ("There's no …"), without its article. */
  const named = (t: CanvasTarget): CanvasTarget => {
    if (t.of !== "named" && (t.of !== "all" || !t.names)) return t;
    const shape = shapeOf(t.word);
    const thing = shape && c.things.get(shapeWord(shape));
    return thing ? { ...t, word: thing.one.replace(/^\S+ /, "") } : t;
  };
  /** "Select the box" keeps its English name. Its shape's own name here is the
   *  Select tool's, so a choice between two guesses would open the tool. */
  const isToolName = ({ command: x }: VoiceCanvasMatch) =>
    x.do === "select" && x.target.of === "named" && ["rectangle", "ellipse"].includes(shapeOf(x.target.word) ?? "");
  const relabelStep = (m: VoiceCanvasMatch): VoiceCanvasMatch => {
    const { command } = m;
    const label = isToolName(m) ? (m.stepLabel ?? m.label) : command.do === "draw" ? c.drawLabel(command) : command.do === "write" ? c.writeLabel(command.text) : labelOf(m.stepLabel ?? m.label);
    return { ...m, label, stepLabel: label, command: "target" in command ? { ...command, target: named(command.target) } : command };
  };
  const relabelAll = (m: VoiceCanvasMatch): VoiceCanvasMatch => {
    const first = relabelStep(m);
    const then = m.then && relabelAll(m.then);
    return then ? { ...first, then, label: joined(first.label, then.label) } : first;
  };
  const joined = (a: string, b: string) => `${a}, ${c.ands[0]} ${lowerFirst(b)}`;

  return {
    match(raw, english) {
      const whole = single(raw, english);
      if (whole) return whole;
      const edits = (said: string) =>
        matchSteps(said, MAX_STEPS, {
          one: (part) => {
            const m = single(part, english);
            return m?.kind === "canvas" ? m : null;
          },
          and: c.and,
          carry: c.carry,
        });
      const all = edits(raw);
      if (all) return all;
      // Export may come last (matchVoiceCommand.ts).
      for (const at of raw.matchAll(c.and)) {
        const last = exportIn(raw.slice(at.index + at[0].length), english);
        const first = last && edits(raw.slice(0, at.index));
        if (last && first) return { ...last, first, stepLabel: last.label };
      }
      return null;
    },
    relabel(m) {
      if (m.kind === "canvas") return relabelAll(m);
      if (m.kind === "palette") return { ...m, label: palette.find((p) => p.id === m.id)?.label ?? m.label };
      if (m.kind === "export" && m.first) {
        const [first, stepLabel] = [relabelAll(m.first), labelOf(m.stepLabel ?? m.label)];
        return { ...m, first, stepLabel, label: joined(first.label, stepLabel) };
      }
      return { ...m, label: labelOf(m.label) };
    },
    commandsIn: c.commandsIn,
    refuses: c.refuses,
    isYes: c.isYes,
    sizeChoices: (raw) => sizeChoices(c.noSide(c.plain(raw)) ?? raw).map(labelOf),
    suggest(alternatives, english, limit) {
      const words_ = (s: string) => c.plain(s).split(" ").filter((w) => w.length >= 3 && !c.vague.has(w));
      const heard = new Set(alternatives.flatMap(words_));
      const same = (a: string, b: string) => a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a)));
      const score = (names: string[]) => {
        const all = [...new Set(names.flatMap(words_))];
        return [...heard].filter((h) => all.some((w) => same(h, w))).length;
      };
      const offered = [
        // Only what needs nothing filled in, and is a command on its own.
        ...c.lines
          .filter((l) => !l.local.includes("{") && english(l.english)?.kind === "action")
          .map((l) => ({ label: c.written(shown(l.local)), score: score(split(l.local).flatMap(expandLine)) })),
        ...palette.filter((p) => !p.disabled).map((p) => ({ label: p.label, score: score([p.label]) })),
      ];
      const best = offered.filter((o) => o.score > 0).sort((a, b) => b.score - a.score);
      return [...new Set(best.map((o) => o.label))].slice(0, limit);
    },
    ways(english) {
      const s = normalizeTranscript(english);
      const line = c.lines.find((l) => l.labelled.re.test(s));
      return line ? [...new Set(split(line.local).map((p) => lowerFirst(expandLine(p)[0]!)))] : [];
    },
    examples: (id) => split(words[`voice.help.${id}` as VoiceWordKey] ?? ""),
    vocabulary(max) {
      const out = new Set<string>();
      const add = (s: string) => out.add(s.toLocaleLowerCase());
      for (const p of palette) add(lastPart(p.label));
      for (const t of c.things.values()) add(t.english === "text" ? t.one : `${c.draw} ${t.one}`);
      add(c.write);
      for (const l of c.lines) if (!l.local.includes("{")) add(shown(l.local));
      for (const l of c.lines) {
        const text = shown(l.local).replace("{target}", () => c.target.show(l.english.startsWith("Select") ? "everything" : "it")!);
        if (!text.includes("{")) add(text);
      }
      for (const l of c.lines) if (!l.local.includes("{")) for (const p of split(l.local)) if (!p.includes("(")) add(p);
      return [...out].slice(0, max);
    },
  };
}
