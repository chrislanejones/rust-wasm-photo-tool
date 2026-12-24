// What is wrong with a translation, as a list of sentences. Used by the parity
// tests only; a function so the tests can prove it fails on a bad dictionary.

import type { Dictionary, Message } from "./t";

const text = (m: Message) => (typeof m === "string" ? m : m.other);

/** `{var}` names and `<tag>` names: a translation must keep both. */
function placeholders(m: Message): string {
  const found = text(m).match(/\{\w+\}|<\w+>/g) ?? [];
  return [...new Set(found)].sort().join(" ");
}

export function translationProblems(
  source: Dictionary,
  translation: Dictionary,
  options: { complete: boolean; mayMatchSource?: readonly string[] },
): string[] {
  const problems: string[] = [];
  const allowed = new Set(options.mayMatchSource ?? []);
  for (const [key, message] of Object.entries(translation)) {
    const original = source[key];
    if (original === undefined) {
      problems.push(`${key}: not in the source`);
      continue;
    }
    if (typeof original !== typeof message) problems.push(`${key}: plural in one, plain text in the other`);
    if (placeholders(original) !== placeholders(message)) {
      problems.push(`${key}: has "${placeholders(message)}", the source has "${placeholders(original)}"`);
    }
    if (JSON.stringify(original) === JSON.stringify(message) && !allowed.has(key)) {
      problems.push(`${key}: same as the source`);
    }
  }
  if (options.complete) {
    for (const key of Object.keys(source)) if (!(key in translation)) problems.push(`${key}: missing`);
  }
  return problems;
}
