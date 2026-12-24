// Messages: a flat dictionary, `{name}` variables, and plurals. No library.
//
// Keys and variables are types taken from the en-US dictionary, so a misspelt
// key, a missing variable or an extra one does not compile.

import type { Locale } from "./locales";

/** A message that changes with a count. `other` is the fallback; Spanish and
 *  French also have `many` (1 000 000). Selected by the `count` variable. */
export interface PluralMessage {
  readonly one: string;
  readonly many?: string;
  readonly other: string;
}
export type Message = string | PluralMessage;
export type Dictionary = Readonly<Record<string, Message>>;

type NamesIn<S> = S extends `${string}{${infer Name}}${infer Rest}` ? Name | NamesIn<Rest> : never;
type VarNames<M> = M extends string
  ? NamesIn<M>
  : M extends { other: infer O }
    ? NamesIn<O> | "count"
    : never;

/** Nothing for a message with no variables; otherwise exactly its variables. */
export type MessageArgs<M> = [VarNames<M>] extends [never]
  ? []
  : [vars: Readonly<Record<VarNames<M>, string | number>>];

export type Translate<D extends Dictionary> = <K extends keyof D & string>(
  key: K,
  ...args: MessageArgs<D[K]>
) => string;

/** The same keys, each with the same shape (text or plural), any missing. */
export type Overlay<D extends Dictionary> = {
  readonly [K in keyof D]?: D[K] extends string ? string : PluralMessage;
};

const own = (o: object, key: string) => Object.prototype.hasOwnProperty.call(o, key);

/** A `t` for one locale. A key the overlay lacks falls back to the source. */
export function createTranslate<D extends Dictionary>(
  locale: Locale,
  source: D,
  overlay: Overlay<D> = {},
): Translate<D> {
  // A plural that fell back to the source is still English, and takes
  // English's categories: French says "0 photo", English "0 photos".
  const overlayRules = new Intl.PluralRules(locale);
  const sourceRules = new Intl.PluralRules("en-US");
  return (key, ...args) => {
    const vars = (args[0] ?? {}) as Readonly<Record<string, string | number>>;
    const translated = overlay[key] as Message | undefined;
    const message: Message = translated ?? source[key]!;
    const text =
      typeof message === "string" ? message : pick(message, Number(vars.count), translated ? overlayRules : sourceRules);
    return text.replace(/\{(\w+)\}/g, (whole, name: string) => (own(vars, name) ? String(vars[name]) : whole));
  };
}

function pick(message: PluralMessage, count: number, rules: Intl.PluralRules): string {
  const category = rules.select(count);
  if (category === "one") return message.one;
  if (category === "many") return message.many ?? message.other;
  return message.other;
}

/** `"Press <b>Apply</b> now"` in parts, for a sentence with markup inside it.
 *  Whole sentences are translated, never fragments: word order differs. */
export interface MessagePart {
  readonly tag: string | null;
  readonly text: string;
}
export function splitTags(text: string): MessagePart[] {
  const parts: MessagePart[] = [];
  let at = 0;
  for (const m of text.matchAll(/<(\w+)>(.*?)<\/\1>/gs)) {
    if (m.index > at) parts.push({ tag: null, text: text.slice(at, m.index) });
    parts.push({ tag: m[1]!, text: m[2]! });
    at = m.index + m[0].length;
  }
  if (at < text.length) parts.push({ tag: null, text: text.slice(at) });
  return parts;
}
