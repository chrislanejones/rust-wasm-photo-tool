// The stale check itself, with no files in it, so the tests can hand it a
// changed line. scripts/i18n/stamp.mjs and stale.mjs run it on the real ones.
//
// A stamp is a short hash of the English a translation was checked against:
// one for the whole line, or one per language where they differ.
import { createHash } from "node:crypto";
import { flat, idOf } from "./lines.mjs";

export const LOCALES = ["es", "fr", "gb"];
export const hashOf = (en) => createHash("sha256").update(flat(en)).digest("hex").slice(0, 8);
const has = (line) => LOCALES.filter((l) => line[l] !== undefined);
const perLocale = (stamp, locales) => (typeof stamp === "string" ? Object.fromEntries(locales.map((l) => [l, stamp])) : { ...stamp });

/** `stale`: the English changed since that language was stamped. `fresh`: a
 *  translation nobody has stamped. `gone`: a stamp whose line left. */
export function compare(lines, stamps) {
  const stale = [];
  const fresh = [];
  const ids = new Set();
  for (const line of lines) {
    const id = idOf(line);
    ids.add(id);
    const now = hashOf(line.en);
    const was = perLocale(stamps[id] ?? {}, LOCALES);
    const old = has(line).filter((l) => was[l] && was[l] !== now);
    if (old.length) stale.push({ id, locales: old, line });
    if (has(line).some((l) => !was[l])) fresh.push(id);
  }
  return { stale, fresh, gone: Object.keys(stamps).filter((id) => !ids.has(id)) };
}

/** The new stamps. `wants(id, locale)` picks lines to stamp again; a line with
 *  no stamp is always stamped, and a stamp with no line is dropped. */
export function restamp(lines, stamps, wants = () => false) {
  const next = {};
  for (const line of lines) {
    const id = idOf(line);
    const locales = has(line);
    if (!locales.length) continue;
    const now = hashOf(line.en);
    const was = perLocale(stamps[id] ?? {}, LOCALES);
    const mine = Object.fromEntries(locales.map((l) => [l, was[l] && !wants(id, l) ? was[l] : now]));
    const all = new Set(Object.values(mine));
    next[id] = all.size === 1 ? [...all][0] : mine;
  }
  return next;
}

/** On disk the stamps are grouped by dictionary, so a diff shows whose line moved. */
export const pack = (stamps) => {
  const files = {};
  for (const [id, stamp] of Object.entries(stamps)) {
    const cut = id.indexOf("/", id.indexOf("/") + 1);
    (files[id.slice(0, cut)] ??= {})[id.slice(cut + 1)] = stamp;
  }
  return files;
};
export const unpack = (files) => Object.fromEntries(Object.entries(files).flatMap(([file, keys]) => Object.entries(keys).map(([key, stamp]) => [`${file}/${key}`, stamp])));
