import type { Complete } from "../words";
import type { palette } from "../en-US/palette";

export default {
  "label": "Buscar en este sitio",
  "count": "Buscar · {count} destinos",
  "placeholder": "Busca páginas, herramientas, artículos…",
  "results": "Resultados",
  "none": "Nada coincide con “{query}”.",
  "key.move": "mover",
  "key.open": "abrir",
  "key.close": "cerrar",

  "english": "{label} (en inglés)",

  "group.pages": "Páginas",
  "group.tools": "Herramientas",
  "group.site": "En este sitio",
  "group.open": "Abrir",
  "group.blog": "Blog",

  "runs.label": "Qué funciona dónde",
  "runs.hint": "Cada operación y la máquina en la que funciona",
  "tools.label": "En el editor",
  "tools.hint": "La lista completa de herramientas",
  "schema.label": "El esquema de Convex",
  "schema.hint": "Cada tabla, campo e índice",
  "mermaid.label": "Descargar el código .mermaid",
  "mermaid.hint": "El diagrama de flujo del sistema",
  "pdf.label": "Descargar el PDF de la arquitectura",
  "pdf.hint": "El diagrama de flujo del sistema, dibujado",
  "editor.label": "Abrir el editor",
  "editor.hint": "Sin cuenta y sin subir nada",
  "github.label": "Código en GitHub",
  "codeberg.label": "Código en Codeberg",
} satisfies Complete<typeof palette>;
