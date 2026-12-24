import type { Complete } from "../words";
import type { blog } from "../en-US/blog";

export default {
  "eyebrow": {"one": "Blog · {count} artículo", "other": "Blog · {count} artículos"},
  "heading": "El registro de cambios dice qué. Esto dice por qué.",
  "lede": "Notas sobre cómo se construye esto. Cada artículo toma una decisión, dice lo que costó y muestra las mediciones que hay detrás. La versión línea por línea está en el <a>Trail Log</a>; esta es la parte que necesitaba más de una línea. Los artículos están en inglés.",
  "latest": "Lo último",
  "read": "Leer el artículo →",
  "earlier": "Artículos anteriores",
  "closing.line": "Todo lo que se describe aquí funciona en tu propia pestaña.",
  "closing.sub": "No hay que crear una cuenta y no se sube nada: abre una imagen y el motor ya está en tu computadora.",
  "closing.architecture": "Ver cómo encaja todo",
} satisfies Complete<typeof blog>;
