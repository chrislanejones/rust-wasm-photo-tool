import type { Complete } from "../words";
import type { features } from "../en-US/features";

export default {
  "eyebrow": "Funciones · {count}, de la lista del propio repositorio",
  "heading": "Todo lo que hace el editor, en palabras sencillas.",
  "lede":
    "Marca una captura, edita una foto, deja los archivos listos para enviar. Las herramientas de edición funcionan en tu propia computadora y son gratis. Busca una función o salta a un grupo. Cada fila empieza con una línea sencilla; ábrela para ver la línea de ingeniería, en inglés.",
  "note.title": "¿No sabes cómo se llama?",
  "note.body": "Busca por la tarea: desenfocar, recortar, comprimir.",

  "index": "Índice de funciones",
  "find": "Buscar una función",
  "find.placeholder": "recortar, texto, SVG…",
  "jump": "Saltar a un grupo",
  "found": {
    one: "{count} función coincide con “{query}”",
    other: "{count} funciones coinciden con “{query}”",
  },
  "everything": "Mostrar todo",
  "none": "Nada de la lista coincide con eso. Prueba con una palabra más corta.",

  "quick": "Lo más buscado",
  "quick.crop": "recortar",
  "quick.blur": "desenfoque",
  "quick.text": "texto",
  "quick.compress": "comprimir",
  "quick.svg": "SVG",
  "quick.undo": "deshacer",
  "quick.batch": "lote",
  "quick.share": "compartir",
  "quick.beta": "Beta",

  "group.count": "{hits} de {count}",
  "group.up": "Índice ↑",
  "group.all": "Mostrar las {count} de este grupo",
  "group.fewer": "Mostrar menos",
  "group.annotate.name": "Marcar capturas de pantalla",
  "group.annotate.short": "Marcar",
  "group.annotate.blurb":
    "Flechas, marcadores numerados, etiquetas, formas y texto sobre una captura o una foto. Cada marca es un objeto aparte hasta que la acoplas, así que puedes moverla, cambiarle el color o deshacerla después.",
  "group.enhance.name": "Editar fotos",
  "group.enhance.short": "Editar fotos",
  "group.enhance.blurb":
    "Haz que la foto se vea mejor y pese menos. Los controles, los preajustes y los niveles se ven en vivo sobre tu propia imagen.",
  "group.export.name": "Preparar archivos para compartir",
  "group.export.short": "Preparar archivos",
  "group.export.blurb":
    "Trae tus fotos, sácalas con el tamaño y el formato que necesitas y comparte un enlace cuando quieras.",
  "group.select.name": "Seleccionar y enmascarar",
  "group.select.short": "Seleccionar",
  "group.select.blurb":
    "Elige justo los píxeles que quieres, por color, por borde o a mano, y todo lo que hagas después se queda dentro de la línea punteada.",
  "group.edit.name": "Edición y composición",
  "group.edit.short": "Edición",
  "group.edit.blurb": "Recorta, gira, alinea y compara el antes con el después.",
  "group.layers.name": "Capas e historial",
  "group.layers.short": "Capas e historial",
  "group.layers.blurb":
    "Nada se pierde. Cada paso está en el historial, cada foto conserva su propia sesión y las capas siguen ahí al recargar.",
  "group.privacy.name": "Privacidad, sincronización y configuración",
  "group.privacy.short": "Privacidad",
  "group.privacy.blurb":
    "La edición local mantiene tus fotos en este navegador. Tu configuración puede seguirte entre pestañas y, si inicias sesión, entre dispositivos. Las copias en la nube, los enlaces compartidos y las herramientas de IA envían una foto solo cuando tú los activas.",
  "group.hood.name": "Bajo el capó",
  "group.hood.short": "Bajo el capó",
  "group.hood.blurb": "La mecánica interna que mantiene todo lo demás rápido y coherente.",

  "new": "Recién salido",
  "new.lede": "Las {count} notas de funciones más recientes, directas del <a>Trail Log</a> y en inglés, para que esta página no se quede atrás.",
  "months": "ene feb mar abr may jun jul ago sept oct nov dic",
  "close": "Son {count}, y las de edición son todas gratis.",
  "close.log": "Ver lo que salió este mes",
} satisfies Complete<typeof features>;
