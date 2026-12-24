import { defineCopy } from "../words";

// The pages' names and lines are the ones in seo.ts.
export const sitemap = defineCopy("sitemap", {
  "eyebrow": { one: "Site map · {count} page", other: "Site map · {count} pages" },
  "heading": "Every page, on one sheet.",
  "lede": "The whole site, grouped the way the menu groups it. Each row is a page: its name, its address, and what it is for.",
  "tree.label": "Site tree",

  "stage.start": "Start",
  "stage.learn": "Learn",
  "stage.formats": "Formats",
  "stage.tools": "Tools",
  "stage.blog": "Blog",
  "stage.fine": "Fine print",
  "stage.editor": "The editor",
  // Under the number.
  "stage.pages": { one: "page", other: "pages" },
  "group.start": "Start here",
  "group.learn": "Learn",
  "group.formats": "File formats",
  "group.tools": "Tools",
  "group.blog": "Blog posts",
  "group.fine": "Contact and fine print",

  "sheet.fig": "Fig.",
  "sheet.fig.value": "1 of 1",
  "sheet.title": "Title",
  "sheet.title.value": "Site tree",
  "sheet.pages": "Pages",
  "sheet.dashed": "Dashed",
  "sheet.dashed.value": "A separate site",
  "closing": "Not on the map: the editor itself.",
});
