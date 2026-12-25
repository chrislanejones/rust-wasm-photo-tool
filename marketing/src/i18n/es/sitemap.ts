import type { Complete } from "../words";
import type { sitemap } from "../en-US/sitemap";

export default {
  "eyebrow": { one: "Mapa del sitio · {count} página", other: "Mapa del sitio · {count} páginas" },
  "heading": "Todas las páginas, en una hoja.",
  "lede": "El sitio completo, agrupado como lo agrupa el menú. Cada fila es una página: su nombre, su dirección y para qué sirve.",
  "tree.label": "Árbol del sitio",

  "stage.start": "Empezar",
  "stage.learn": "Conocer",
  "stage.formats": "Formatos",
  "stage.tools": "Herramientas",
  "stage.blog": "Blog",
  "stage.fine": "Letra chica",
  "stage.editor": "El editor",
  "stage.pages": { one: "página", other: "páginas" },
  "group.start": "Empieza aquí",
  "group.learn": "Conocer",
  "group.formats": "Formatos de archivo",
  "group.tools": "Herramientas",
  "group.blog": "Artículos del blog",
  "group.fine": "Contacto y letra chica",

  "sheet.fig": "Fig.",
  "sheet.fig.value": "1 de 1",
  "sheet.title": "Título",
  "sheet.title.value": "Árbol del sitio",
  "sheet.pages": "Páginas",
  "sheet.dashed": "Línea discontinua",
  "sheet.dashed.value": "Un sitio aparte",
  "closing": "Fuera del mapa: el propio editor.",
} satisfies Complete<typeof sitemap>;
