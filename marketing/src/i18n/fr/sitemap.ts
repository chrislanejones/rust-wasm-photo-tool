import type { Complete } from "../words";
import type { sitemap } from "../en-US/sitemap";

export default {
  "eyebrow": { one: "Plan du site · {count} page", other: "Plan du site · {count} pages" },
  "heading": "Toutes les pages, sur une feuille.",
  "lede": "Le site entier, rangé comme dans le menu. Chaque ligne est une page : son nom, son adresse et à quoi elle sert.",
  "tree.label": "Arborescence du site",

  "stage.start": "Débuter",
  "stage.learn": "Découvrir",
  "stage.formats": "Formats",
  "stage.tools": "Outils",
  "stage.blog": "Blog",
  "stage.fine": "Mentions",
  "stage.editor": "L’éditeur",
  "stage.pages": { one: "page", other: "pages" },
  "group.start": "Commencez ici",
  "group.learn": "Découvrir",
  "group.formats": "Formats de fichier",
  "group.tools": "Outils",
  "group.blog": "Articles du blog",
  "group.fine": "Contact et légal",

  "sheet.fig": "Fig.",
  "sheet.fig.value": "1 sur 1",
  "sheet.title": "Titre",
  "sheet.title.value": "Arborescence",
  "sheet.pages": "Pages",
  "sheet.dashed": "En tirets",
  "sheet.dashed.value": "Un site à part",
  "closing": "Absent du plan : l’éditeur lui-même.",
} satisfies Complete<typeof sitemap>;
