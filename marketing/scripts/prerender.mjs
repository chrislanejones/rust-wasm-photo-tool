#!/usr/bin/env node
// Turns the client build into one real HTML document per page and per post.
//
//   dist/index.html            ← "/"          (overwritten, was the empty shell)
//   dist/architecture/index.html
//   dist/blog/index.html
//   dist/blog/<slug>/index.html      one per post in data/posts.ts
//   dist/features/index.html
//   dist/pricing/index.html
//   dist/trail-log/index.html
//   dist/es/…, dist/fr/…, dist/en-gb/…   the translated pages and posts (src/i18n)
//   dist/og/es/<page>.png, …   and the picture each shows when it is shared
//   dist/404.html              ← the catch-all route, for a real 404 status
//   dist/es/404.html, …        and the one for each language's addresses
//   dist/sitemap.xml
//   dist/robots.txt
//
// Runs as the third step of `pnpm build`, after the client build (which produces
// the template and the hashed asset names) and the SSR build (which produces the
// renderer). See package.json.
//
// ── why this exists ────────────────────────────────────────────────────────
// A Vite SPA ships one index.html whose body is `<div id="root"></div>`. Every
// word of every page arrives later, from JavaScript. Googlebot will run that JS
// and eventually see the text, but "eventually" is a second queue with its own
// budget, and it is the only crawler that makes the attempt at all: Bingbot,
// DuckDuckGo, the LinkedIn and Slack unfurlers, and every LLM crawler read the
// HTML they are handed and stop. For a five-page marketing site the entire
// argument for the product was invisible to all of them.
//
// The fix is to run the same React tree under Node at build time and write the
// result to disk. No server, no framework migration, no runtime cost — the
// output is still a static directory, and the client still hydrates into it.
//
// ── the 404 ───────────────────────────────────────────────────────────────
// `404.html` is Vercel's convention: it is served, with an actual 404 status,
// for any path that matches no file and no rewrite. That is why vercel.json no
// longer carries a catch-all rewrite to /index.html — that rewrite answered
// every junk URL with the home page at status 200, which is a soft 404. The
// consequence to know about: a route that exists in App.tsx but not in ROUTES
// gets no file here and so 404s in production. That is deliberate. Both lists
// are projections of ROUTES (seo.ts), so the two cannot disagree unless someone
// adds a <Route> without adding the route — and a hard 404 makes that mistake
// visible on the first click instead of silently serving the wrong page.
//
// Vercel takes 404.html from the root only, so a bad /es/, /fr/ or /en-gb/
// address is sent to that language's own file by a rewrite in vercel.json that
// keeps the 404 status.

import { readFileSync, readdirSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve, join } from "node:path";
import { shareCard } from "./og-cards.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const marketing = resolve(here, "..");
const repoRoot = resolve(marketing, "..");
const dist = join(marketing, "dist");

const {
  render,
  ROUTES,
  POSTS,
  postPath,
  headTagsFor,
  localPost,
  localRoute,
  postHeadTagsFor,
  robotsTxt,
  sitemapXml,
  NOT_FOUND_HEAD,
  notFoundTitle,
  pageSourceFor,
  wordSourcesFor,
  checkWords,
  LOCALES,
  HTML_LANG,
  isTranslated,
  pathIn,
  readPath,
  setLocale,
  preloadRoute,
} = await import(join(marketing, "dist-ssr", "entry-server.js"));

// ── each page's own chunk ─────────────────────────────────────────────────
// Every page is a separate chunk (src/routes.ts), so the entry script in the
// template is no longer the whole site. Each document names its page's chunk,
// and the chunks that chunk imports, as <link rel="modulepreload">, so they
// download in parallel with the entry instead of after it. A page that
// imports CSS of its own (the worker post's figures) also gets that stylesheet
// linked in <head>. Otherwise it would render unstyled until its script ran.
//
// The names come from the client build's manifest (vite.config.ts sets
// `build.manifest`), which is deleted once read: it is build metadata, not
// something the site should serve.
const manifestPath = join(dist, ".vite", "manifest.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
rmSync(join(dist, ".vite"), { recursive: true, force: true });

function pageAssetTags(url) {
  // The page, and its words when it is not in English.
  const sources = [pageSourceFor(url), ...wordSourcesFor(url)];
  for (const source of sources) {
    if (!manifest[source]) throw new Error(`prerender: no chunk for ${source} in the build manifest.`);
  }
  const js = new Set();
  const css = new Set();
  const walk = (key) => {
    const chunk = manifest[key];
    // The entry is already a <script> in the template. Its CSS is already linked.
    if (!chunk || chunk.isEntry || js.has(chunk.file)) return;
    js.add(chunk.file);
    for (const c of chunk.css ?? []) css.add(c);
    for (const i of chunk.imports ?? []) walk(i);
  };
  sources.forEach(walk);
  return [
    ...[...css].map((f) => `<link rel="stylesheet" crossorigin href="/${f}">`),
    ...[...js].map((f) => `<link rel="modulepreload" crossorigin href="/${f}">`),
  ].join("\n    ");
}

// ── the template ──────────────────────────────────────────────────────────
// index.html as the client build left it: correct <script>/<link> tags with the
// content-hashed filenames, which is exactly why the template is taken from the
// build output rather than from source. Hand-writing those names would break on
// every asset change.
const template = readFileSync(join(dist, "index.html"), "utf8");

const SEO_START = "<!-- seo:start -->";
const SEO_END = "<!-- seo:end -->";
const ROOT_DIV = '<div id="root"></div>';
const HTML_TAG = '<html lang="en">';

// Fail loudly on a template that can't be filled, rather than quietly shipping
// five copies of the same unedited shell. Both of these have gone missing before
// in other projects for dull reasons — a formatter reflowing the div onto two
// lines is enough — and the failure is otherwise invisible until a crawler sees
// it weeks later.
for (const marker of [SEO_START, SEO_END, ROOT_DIV, HTML_TAG]) {
  if (!template.includes(marker)) {
    throw new Error(
      `prerender: index.html is missing ${JSON.stringify(marker)}. ` +
        `The prerender step splices the per-route <head> and body in at these ` +
        `exact strings; check marketing/index.html.`,
    );
  }
}

const headStart = template.indexOf(SEO_START);
const headEnd = template.indexOf(SEO_END) + SEO_END.length;

/** Splice one page's <head> and rendered body into the shell.
 *
 *  Takes the head as a string rather than a route, because a post builds its
 *  own (`postHeadTagsFor` — different og:type, `article:*` properties, a
 *  BlogPosting graph) and the splice is identical for both. */
async function documentFor(to, head) {
  const body = await render(to);
  return (template.slice(0, headStart) + head + template.slice(headEnd))
    .replace(HTML_TAG, `<html lang="${HTML_LANG[readPath(to).locale]}">`)
    .replace("</head>", `  ${pageAssetTags(to)}\n  </head>`)
    .replace(ROOT_DIV, `<div id="root">${body}</div>`);
}

/** Where a path's file goes. "/" is the shell's own path so it overwrites
 *  dist/index.html; everything else becomes a directory index, which is what
 *  lets /features and /blog/engine-in-a-worker be served as static files with
 *  no rewrite. */
const fileFor = (to) => (to === "/" ? join(dist, "index.html") : join(dist, to, "index.html"));

/** Every page's HTML by its address, for the check of the translated posts. */
const written = new Map();

/** Write one document and log its size and date. */
async function emit(to, head, lastmodDate) {
  const out = fileFor(to);
  const html = await documentFor(to, head);
  written.set(to, html);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  const size = (Buffer.byteLength(html) / 1024).toFixed(1);
  console.log(`  ${to.padEnd(28)} → ${size} kB  ${lastmodDate ?? "(no lastmod)"}`);
}

// ── lastmod, from git ─────────────────────────────────────────────────────
// `lastmod` is one of the few sitemap hints Google still reads, and it only
// reads it while it stays plausible — a file where every URL changed at the
// moment of the last deploy is a file it learns to ignore. So each route's date
// comes from the last commit that touched the files behind it.
//
// %cs is the committer date as bare YYYY-MM-DD, already the W3C date form the
// sitemap spec wants, with no timezone to get wrong.
//
// ⚠️ A TRUNCATED HISTORY PRODUCES A CONVINCING WRONG ANSWER. The intuition that
// a shallow clone makes `git log -- <path>` come back empty is wrong. The oldest
// commit a shallow clone has — the "shallow boundary", listed in .git/shallow —
// has no parents as far as git can see, so every file present in it reads as
// having been ADDED there. `git log -1 -- <any path>` then answers with that
// commit for anything older than the cutoff. At depth 1 that is the entire tree:
// all five routes come back with the same date, the date of the deploy. Which is
// precisely the signal this field exists to avoid, and it would have shipped —
// Vercel clones shallow, and CI's actions/checkout@v4 defaults to fetch-depth 1.
//
// Blanket-rejecting shallow repositories is the obvious fix and it is too blunt:
// a clone deep enough to contain a file's real last commit gives the right
// answer for that file, and this repo's own CI checkout is exactly that case —
// measured here, releases.ts resolved to a genuine commit while the page
// components resolved to the boundary.
//
// So the test is per file, and it is the precise one: resolve the commit as well
// as the date, and treat a hit on a boundary commit as "not known" rather than
// as a date. Real dates survive; manufactured ones do not.
const shallowBoundary = new Set(
  (() => {
    try {
      return readFileSync(join(repoRoot, ".git", "shallow"), "utf8").split("\n").filter(Boolean);
    } catch {
      return []; // A full clone has no .git/shallow, which is the good case.
    }
  })(),
);

// …which is exactly what Vercel's shallow checkout hits for most files: the live
// sitemap had `lastmod` on 2 of 24 URLs. The fallback is src/data/source-dates.json,
// written from a full clone by scripts/gen-sitemap-dates.mjs during the release
// routine and committed. Git still wins whenever it gives a real answer, so a
// deep enough clone can only make a date newer, never older.
const committedDates = (() => {
  try {
    return JSON.parse(readFileSync(join(marketing, "src", "data", "source-dates.json"), "utf8")).dates ?? {};
  } catch {
    return {};
  }
})();

function lastCommitDate(paths) {
  const dates = paths
    .map((p) => {
      try {
        const line = execFileSync("git", ["log", "-1", "--format=%H %cs", "--", p], {
          cwd: repoRoot,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
        }).trim();
        const [sha, date] = line.split(" ");
        // The boundary commit did not "change" this file, it is just where the
        // history stops. The committed date is better than that one.
        return sha && !shallowBoundary.has(sha) ? date : (committedDates[p] ?? "");
      } catch {
        return committedDates[p] ?? "";
      }
    })
    .filter(Boolean);
  // The newest of them: a page is as fresh as the most recently changed thing
  // it is built from.
  return dates.sort().at(-1);
}

// ── the translations ──────────────────────────────────────────────────────
// A missing key is already a type error. This finds what a type can't: a lost
// {variable} or <link>, and a line nobody translated.
const problems = await checkWords();
if (problems.length) {
  throw new Error(`prerender: ${problems.length} problems in src/i18n:\n  ${problems.join("\n  ")}`);
}

// ── write ─────────────────────────────────────────────────────────────────
const lastmod = {};
const drawCard = (ogImage, title, kicker) => {
  const card = join(dist, ogImage);
  mkdirSync(dirname(card), { recursive: true });
  writeFileSync(card, shareCard({ title, kicker }));
};
const BLOG = ROUTES.find((r) => r.to === "/blog");

for (const route of ROUTES) {
  lastmod[route.to] = lastCommitDate(route.sources);
  for (const locale of isTranslated(route.to) ? LOCALES : ["en-US"]) {
    const to = pathIn(locale, route.to);
    await preloadRoute(to);
    setLocale(locale);
    await emit(to, headTagsFor(route), lastmod[route.to]);
    if (locale !== "en-US") {
      const { title, label, ogImage } = localRoute(route);
      drawCard(ogImage, title, label);
    }
  }
}
setLocale("en-US");

// The posts. Same shell, same renderer, same lastmod rule — a post's `sources`
// list its body file and the decision records it cites, so a post whose
// evidence was corrected reads as freshly touched and one nobody edited does
// not. These paths are NOT in ROUTES (see the note in seo.ts), which is why
// they are written here from POSTS rather than falling out of the loop above.
for (const post of POSTS) {
  const path = postPath(post);
  lastmod[path] = lastCommitDate(post.sources);
  for (const locale of isTranslated(path) ? LOCALES : ["en-US"]) {
    const to = pathIn(locale, path);
    await preloadRoute(to);
    setLocale(locale);
    await emit(to, postHeadTagsFor(post), lastmod[path]);
    if (locale !== "en-US") {
      const { headline, ogImage } = localPost(post);
      drawCard(ogImage, headline, localRoute(BLOG).label);
    }
  }
}
setLocale("en-US");

// A post's body is a component per language, not a dictionary, so checkWords
// can't see a paragraph that lost its link or a section that was added to the
// English and forgotten in the Spanish. This compares what the words hang on.
const articleOf = (html) => html.slice(html.indexOf("<article"), html.lastIndexOf("</article>"));
// The player's "read by a computer voice" line is the recording's, not the
// post's, and the US English recording has none (components/PostAudio.tsx).
const MACHINE_LINE = /<div class="au-note au-machine">.*?<\/div>/s;
const shapeOf = (html) => {
  const body = articleOf(html).replace(MACHINE_LINE, "");
  const all = (re) => [...body.matchAll(re)].map((m) => m[1] ?? m[0]);
  return {
    sections: all(/<h2 id="([^"]+)"/g),
    "outside links": all(/href="(https?:[^"]+)"/g).filter((h) => !h.includes("edit.imagehorse.app")).sort(),
    "site links": all(/href="(\/[^"]*)"/g).map((h) => readPath(h).path).sort(),
    recordings: all(/src="(\/audio\/[^"]+)"/g),
    counts: ["p", "li", "figure", "table", "tr", "pre", "aside", "blockquote", "svg"].map((t) => `${t} ${all(new RegExp(`<${t}[ >]`, "g")).length}`),
  };
};
const lost = [];
for (const post of POSTS) {
  const path = postPath(post);
  if (!isTranslated(path)) continue;
  const english = shapeOf(written.get(path));
  for (const locale of LOCALES) {
    const to = pathIn(locale, path);
    const shape = shapeOf(written.get(to));
    // The contents list takes its titles from posts.ts, the heading from the body.
    for (const [, id, heading] of articleOf(written.get(to)).matchAll(/<h2 id="([^"]+)"[^>]*>(.*?)<\/h2>/g)) {
      if (!written.get(to).includes(`<span>${heading}</span></a>`)) lost.push(`${to}: #${id} is "${heading}" in the post and something else in its contents list`);
    }
    for (const [what, want] of Object.entries(english)) {
      const got = shape[what];
      if (String(got) === String(want)) continue;
      const [missing, extra] = [want.filter((x) => !got.includes(x)), got.filter((x) => !want.includes(x))];
      lost.push(`${to}: ${what} differ from the English (missing: ${missing.join(", ") || "none"}; extra: ${extra.join(", ") || "none"})`);
    }
  }
}

// A scene's captions are looked up by their English line, so rewording that
// line would quietly turn the caption back into English.
const postsDir = join(marketing, "src", "posts");
const scenes = readdirSync(postsDir)
  .filter((f) => f.endsWith(".scenes.ts"))
  .map((f) => readFileSync(join(postsDir, f), "utf8"))
  .join("\n");
// A line one language has and the other doesn't is a caption somebody dropped.
const captioned = {};
for (const locale of ["es", "fr"]) {
  for (const file of readdirSync(join(postsDir, locale))) {
    const captions = readFileSync(join(postsDir, locale, file), "utf8").match(/const SCENE = \{\n([\s\S]*?)\n\};/)?.[1] ?? "";
    const lines = [...captions.matchAll(/^ {2}(?:("(?:[^"\\]|\\.)*")|(\w+)):/gm)].map(([, quoted, bare]) => bare ?? JSON.parse(quoted));
    ((captioned[file] ??= {})[locale] = lines);
    for (const line of lines) if (!scenes.includes(line)) lost.push(`src/posts/${locale}/${file}: no scene says "${line}" any more`);
  }
}
for (const [file, { es = [], fr = [] }] of Object.entries(captioned)) {
  for (const line of fr) if (!es.includes(line)) lost.push(`src/posts/es/${file}: the caption "${line}" is still in English`);
  for (const line of es) if (!fr.includes(line)) lost.push(`src/posts/fr/${file}: the caption "${line}" is still in English`);
}
// The British pages respell the American posts from a list of words. This finds
// the ones the list, or the headline's own overlay, does not have yet.
const AMERICAN =
  /\b(\w*color(s|ed|ing|ful)?|gray(s|ed|ing|scale)?|(re)?center(s|ed|ing)?|\w+(iz(e[sd]?|er|ers|ing|ation)|yz(e[sd]?|ing))|licenses?|favou?rites?|(flavor|behavior|neighbor|honor|labor)s?|cancel(ed|ing)|label(ed|ing)|catalogs?|math|airplane)\b/gi;
const SAME_IN_BRITISH = /^((re)?siz(e[sd]?|er|ers|ing)|favourites?)$/i;
for (const post of POSTS) {
  const to = pathIn("en-GB", postPath(post));
  const html = written.get(to);
  if (!html) continue;
  const prose = html
    .slice(html.indexOf('<header class="ih-opening'), html.lastIndexOf("</article>"))
    .replace(/<(pre|code)\b[^>]*>[\s\S]*?<\/\1>/g, " ");
  const said = [prose.replace(/<[^>]+>/g, " "), ...[...prose.matchAll(/ (?:alt|aria-label)="([^"]*)"/g)].map((m) => m[1])].join("\n");
  for (const [word] of said.matchAll(AMERICAN)) {
    if (!SAME_IN_BRITISH.test(word)) lost.push(`${to}: "${word}" is American (src/posts/British.tsx, or i18n/en-GB/posts.ts for a headline)`);
  }
}
if (lost.length) throw new Error(`prerender: a translated post fell out of step:\n  ${lost.join("\n  ")}`);

// The 404 renders through the same router, on a path guaranteed not to match a
// real route, so it picks up the catch-all. It gets `noindex`: the page is meant
// to be served for many different bad URLs, and it is the one page on the site
// that should never appear in results. `headTagsFor` is skipped entirely — a
// canonical here would be a lie, since this document stands in for whatever URL
// was asked for rather than for one address of its own.
for (const locale of LOCALES) {
  const to = pathIn(locale, "/__not_found__");
  await preloadRoute(to);
  setLocale(locale);
  const head = [`<title>${notFoundTitle()}</title>`, `<meta name="robots" content="${NOT_FOUND_HEAD.robots}" />`].join("\n    ");
  const file = pathIn(locale, "/404.html").slice(1);
  writeFileSync(join(dist, file), await documentFor(to, head));
  console.log(`  404            → dist/${file} (noindex)`);
}
setLocale("en-US");

writeFileSync(join(dist, "sitemap.xml"), sitemapXml(lastmod));
writeFileSync(join(dist, "robots.txt"), robotsTxt());
console.log(
  `  sitemap.xml                  → ${ROUTES.length} pages (${ROUTES.filter((r) => isTranslated(r.to)).length} in ` +
    `${LOCALES.length} languages), ${POSTS.length} ${POSTS.length === 1 ? "post" : "posts"} ` +
    `(${POSTS.filter((p) => isTranslated(postPath(p))).length} translated)`,
);
console.log("  robots.txt                   → written");
