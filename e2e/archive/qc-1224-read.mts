// Reads what qc-1224.spec.ts saw: node --experimental-strip-types e2e/archive/qc-1224-read.mts <QC_OUT>
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const out = process.argv[2]!;
const flat = (d: Record<string, unknown>) => Object.entries(d).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : Object.entries(v as object).map(([f, s]) => [`${k}.${f}`, s]))) as [string, string][];
const load = (l: string): Record<string, string> => Object.fromEntries(flat(JSON.parse(readFileSync(join(out, `${l}-1440`, "words.json"), "utf8"))));
const en = load("en-US");
const own: Record<string, Record<string, string>> = { es: load("es"), fr: load("fr") };
type Saw = { lang: string; width: number; errors: string[]; saw: Record<string, { texts: string[]; wide: string[] }> };
const runs = readdirSync(out).filter((d) => /-\d+$/.test(d)).map((d) => JSON.parse(readFileSync(join(out, d, "saw.json"), "utf8")) as Saw);
const find = (lang: string, width: number) => runs.find((r) => r.lang === lang && r.width === width)!;
const same = new Map<string, string[]>();
for (const lang of ["es", "fr"]) for (const width of [360, 600, 1024, 1440]) {
  const run = find(lang, width), base = find("en-US", width);
  if (!run || !base) { console.log("MISSING", lang, width); continue; }
  const fit = new Map<string, string[]>();
  for (const [place, { texts, wide }] of Object.entries(run.saw)) {
    const enWide = base.saw[place]?.wide ?? [], enTexts = new Set(base.saw[place]?.texts ?? []);
    const kinds = (k: string) => enWide.filter((w) => w.startsWith(k + "|")).length;
    for (const w of wide) { const k = w.split("|")[0]!; const line = `${w}${enWide.includes(w) ? " (en too, same)" : kinds(k) ? ` (en has ${kinds(k)} there)` : ""}`; fit.set(line, [...(fit.get(line) ?? []), place]); }
    for (const t of texts) {
      if (/\{[a-zA-Z]+\}/.test(t) || /^[a-z]+[a-zA-Z]*(\.[a-zA-Z0-9]+){2,}$/.test(t)) console.log("RAW", lang, width, place, t);
      if (enTexts.has(t) && /[A-Za-z]{3}/.test(t)) {
        const keys = Object.keys(en).filter((k) => en[k] === t);
        const translated = keys.some((k) => own[lang]![k] === t);
        const key = `${lang} ${keys.length ? (translated ? "= same on purpose" : "!! translated elsewhere, shown in English") : "?? not in a dictionary"} | ${t.slice(0, 110)}`;
        if (!translated) same.set(key, [...new Set([...(same.get(key) ?? []), `${width}:${place}`])]);
      }
    }
  }
  console.log(`\n== ${lang} ${width}: ${Object.keys(run.saw).length} places`);
  for (const [line, on] of fit) console.log(`  ${line}  [${on.slice(0, 3).join(" ")}${on.length > 3 ? ` +${on.length - 3}` : ""}]`);
}
console.log("\n== still English");
for (const [k, on] of [...same].sort()) console.log(`${k}  [${on.slice(0, 2).join(" ")}${on.length > 2 ? ` +${on.length - 2}` : ""}]`);
