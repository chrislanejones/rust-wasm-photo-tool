import { ask, type Faq } from "./openraster";

/* The questions on /ihorse. Read twice, like the OpenRaster lists: the page
 * renders them, and seo.ts puts the same pairs in the page's JSON-LD, so the
 * markup can never name a question the visitor cannot see. */
export const IHORSE_FAQ: readonly Faq[] = [
  ask("ihorse.1"),
  ask("ihorse.2", ["/openraster"]),
  ask("ihorse.3"),
  ask("ihorse.4"),
  ask("ihorse.5"),
  ask("ihorse.6"),
  ask("ihorse.7", ["editor"]),
];
