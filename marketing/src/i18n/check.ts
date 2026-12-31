// The build's check of every dictionary (scripts/prerender.mjs runs it). Never
// in a browser bundle: it loads all of them.
import { translationProblems } from "../../../shared/i18n/check";
import type { Dictionary } from "../../../shared/i18n/t";
import { posts } from "../data/posts";
import { seo } from "../seo";
import { about } from "./en-US/about";
import { architecture } from "./en-US/architecture";
import { blog } from "./en-US/blog";
import { coming } from "./en-US/coming";
import { contact } from "./en-US/contact";
import { designSystem } from "./en-US/designSystem";
import { faq } from "./en-US/faq";
import { features } from "./en-US/features";
import { formats } from "./en-US/formats";
import { home } from "./en-US/home";
import { ihorse } from "./en-US/ihorse";
import { legal } from "./en-US/legal";
import { palette } from "./en-US/palette";
import { photopea } from "./en-US/photopea";
import { post } from "./en-US/post";
import { pricing } from "./en-US/pricing";
import { site } from "./en-US/site";
import { sitemap } from "./en-US/sitemap";
import { toolPages } from "./en-US/toolPages";
import { tools } from "./en-US/tools";
import { trail } from "./en-US/trail";
import type { TranslatedLocale } from "./overlays";
import { MAY_MATCH_ENGLISH } from "./same";
import { loadWords, loadedWords, type Copy } from "./words";

/** Not here: `featureCards`, `featureNotes` and `comingItems`, whose sources are data that
 *  changes with a release and which may lag it. */
export const COPIES = [about, architecture, blog, coming, contact, designSystem, faq, features, formats, home, ihorse, legal, palette, photopea, post, posts, pricing, seo, site, sitemap, toolPages, tools, trail] as unknown as Copy[];

export async function checkWords(): Promise<string[]> {
  const problems: string[] = [];
  for (const at of ["en-GB", "es", "fr"] satisfies TranslatedLocale[]) {
    await loadWords(at, COPIES.map((c) => c.name));
    for (const { name, messages } of COPIES) {
      const found = translationProblems(messages, loadedWords(at, name) as Dictionary, {
        complete: at !== "en-GB",
        mayMatchSource: at === "en-GB" ? [] : MAY_MATCH_ENGLISH[at][name],
      });
      problems.push(...found.map((p) => `${at}/${name}: ${p}`));
    }
  }
  return problems;
}
