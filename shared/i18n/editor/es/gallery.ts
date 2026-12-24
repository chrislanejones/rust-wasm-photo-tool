// The gallery, New/Upload, the phone screens and Copy look.
import type { Overlay } from "../../t";
import type { gallery as source } from "../en-US/gallery";

export const gallery = {
  // Any photo, wherever it is drawn: the gallery, the full-screen gallery, the phone.
  "gallery.photo.loading": "Cargando {name}",
  "gallery.photo.notShown": "No se pudo mostrar {name}",
  "gallery.photo.notLoaded": "No se pudo cargar esta foto.",
  "gallery.photo.previous": "Foto anterior",
  "gallery.photo.next": "Foto siguiente",
  "gallery.photo.position": "{place} de {total}",
  "gallery.photo.opening": "Abriendo {name}",

  // The bar itself.
  "gallery.bar.loading": { one: "Cargando {count} foto…", other: "Cargando {count} fotos…" },
  "gallery.bar.close": "Cerrar galería",
  "gallery.bar.scrollUp": "Desplazar hacia arriba",
  "gallery.bar.scrollDown": "Desplazar hacia abajo",
  "gallery.bar.scrollLeft": "Desplazar a la izquierda",
  "gallery.bar.scrollRight": "Desplazar a la derecha",

  // The count: "12 photos · 24 max". <n> is a number in a small box.
  "gallery.count.selected": "Seleccionadas: <n>{selected}</n> de <n>{total}</n>",
  "gallery.count.photos": { one: "<n>{count}</n> foto", other: "<n>{count}</n> fotos" },
  "gallery.count.max": "<n>{max}</n> máx.",
  "gallery.count.limit": "Límite de la galería",
  "gallery.count.limit.title": "Fotos en la galería por sesión",
  "gallery.count.limit.loggedOut": "Sin sesión",
  "gallery.count.limit.loggedIn": "Con sesión",
  "gallery.count.limit.paid": "De pago · {price}",

  // Previous / Next photo: "5 of 9", and "3 selected" beside it.
  "gallery.nav.photo": "Foto",
  "gallery.nav.position": "<n>{place}</n> de <n>{total}</n>",
  "gallery.nav.ticked": { one: "marcada", other: "marcadas" },
  "gallery.nav.first": "Esta es la primera foto",
  "gallery.nav.last": "Esta es la última foto",
  "gallery.nav.comparing": "Termina de comparar para cambiar de foto",
  "gallery.nav.finishEdit": "Primero coloca o cancela lo que estás editando",
  "gallery.nav.group": "Navegación entre fotos",

  // The bar's buttons. "({count})" is how many photos are ticked; the `.name`
  // is what a screen reader hears, and starts with the words on the button.
  "gallery.action.unselect": "Desmarcar",
  "gallery.action.unselect.tooltip": "Quitar la selección",
  "gallery.action.export": "Exportar",
  "gallery.action.export.long": "Exportar o compartir imagen",
  "gallery.action.export.tooltip": "Exportar o compartir la imagen",
  "gallery.action.exportSelected": "Exportar ({count})",
  "gallery.action.exportSelected.name": {
    one: "Exportar ({count}) imagen seleccionada",
    other: "Exportar ({count}) imágenes seleccionadas",
  },
  "gallery.action.exportSelected.tooltip": {
    one: "Exportar o compartir la imagen seleccionada",
    other: "Exportar o compartir las {count} imágenes seleccionadas",
  },
  "gallery.action.deleteSelected": "Eliminar ({count})",
  "gallery.action.deleteSelected.name": {
    one: "Eliminar ({count}) imagen seleccionada",
    other: "Eliminar ({count}) imágenes seleccionadas",
  },
  "gallery.action.deleteSelected.tooltip": {
    one: "Eliminar la imagen seleccionada",
    other: "Eliminar las {count} imágenes seleccionadas",
  },

  // Compress.
  "gallery.compress": "Comprimir",
  "gallery.compress.info":
    "Con un clic busca un archivo listo para la web (~200\u00a0KB): vuelve a codificar la foto y, si algún lado pasa de <b>2500\u00a0px</b>, también reduce la imagen.",
  "gallery.compress.info.limit":
    "Se detiene en 1280\u00a0px por el lado largo, así que nunca arruina una foto por llegar a ese tamaño. La etiqueta verde de la miniatura muestra cuánto ahorraste.",
  "gallery.compress.selected": "Comprimir selección",
  "gallery.compress.selected.tooltip": "Comprimir las fotos seleccionadas",
  "gallery.compress.image": "Comprimir imagen",
  "gallery.compress.image.tooltip": "Comprimir la foto del lienzo",
  "gallery.compress.all": "Comprimir todo",
  "gallery.compress.all.tooltip": "Comprimir todas las fotos de la galería",

  // Comparing two photos. <n> is a number in a small box.
  "gallery.compare": "Comparar",
  "gallery.compare.name": "Comparar dos fotos",
  "gallery.compare.stop": "Dejar de comparar",
  "gallery.compare.pick": "Elige {total} fotos para comparar",
  "gallery.compare.picked": "<n>{picked}</n> de <n>{total}</n>",
  "gallery.compare.comparing": "Comparando <n>{total}</n> fotos",
  "gallery.compare.opening": "Abriendo la segunda foto…",
  "gallery.compare.info.pick":
    "Marca dos fotos para compararlas. La foto abierta es B; si ninguna está abierta, se abre la segunda que marques.",
  "gallery.compare.info.modes":
    "La barra Comparar, debajo de la foto, muestra qué cambió: Superponer, Lado a lado, Alternar o Deslizador. Desmarca una para elegir otra.",
  "gallery.compare.info.stop":
    "La X de aquí, el botón Comparar de la barra superior o un clic fuera de la galería terminan la comparación.",
  "gallery.compare.info.stop.compact":
    "El botón Dejar de comparar de esta pestaña o un clic fuera de la galería terminan la comparación.",

  // Select ▾: tick photos by a rule. Edited and Unedited are photos; Invert is a command.
  "gallery.selectBy": "Seleccionar",
  "gallery.selectBy.name": "Seleccionar por",
  "gallery.selectBy.tooltip": "Marcar fotos según una regla; con Shift se suman a las marcadas",
  "gallery.selectBy.portrait": "Verticales",
  "gallery.selectBy.landscape": "Horizontales",
  "gallery.selectBy.square": "Cuadradas",
  "gallery.selectBy.larger": "Mayores que…",
  "gallery.selectBy.larger.size": "Tamaño del archivo",
  "gallery.selectBy.larger.apply": "Marcar",
  "gallery.selectBy.edited": "Editadas",
  "gallery.selectBy.unedited": "Sin editar",
  "gallery.selectBy.invert": "Invertir",
  "gallery.selectBy.duplicates": "Buscar duplicadas…",
  "gallery.selectBy.duplicates.tooltip": "Agrupar las fotos que se ven iguales y marcar las copias de más",

  // Find duplicates. "Tick" is ticking a photo's checkbox.
  "gallery.duplicates.title": "Buscar duplicadas",
  "gallery.duplicates.working": { one: "Comparando {count} foto…", other: "Comparando {count} fotos…" },
  "gallery.duplicates.failed": "No se pudieron comparar las fotos.",
  "gallery.duplicates.none": "No hay fotos parecidas (revisadas: {checked}).",
  "gallery.duplicates.found": {
    one: "{count} grupo de fotos parecidas entre {checked} fotos. Las que marques se suman a la selección de la galería; aquí no se elimina nada.",
    other:
      "{count} grupos de fotos parecidas entre {checked} fotos. Las que marques se suman a la selección de la galería; aquí no se elimina nada.",
  },
  "gallery.duplicates.group": { one: "Grupo {number}: {count} foto", other: "Grupo {number}: {count} fotos" },
  // Shown only when {edited} is 2 or more.
  "gallery.duplicates.group.edited":
    "{edited} de estas están editadas, así que no se marcó ninguna. Marca tú las que quieras eliminar.",
  "gallery.duplicates.keep": "Conservar",
  "gallery.duplicates.sizeUnknown": "Tamaño desconocido",
  "gallery.duplicates.edited": "Editada",
  "gallery.duplicates.notEdited": "Sin editar",
  "gallery.duplicates.tick": "Marcar",
  "gallery.duplicates.tick.name": "Marcar {name}",
  "gallery.duplicates.apply": "Marcar {count} en la galería",

  // One thumbnail: its buttons, badge and right-click menu.
  "gallery.thumb.open": "Seleccionar la foto {name}",
  "gallery.thumb.remove": "Quitar",
  "gallery.thumb.remove.name": "Quitar imagen",
  "gallery.thumb.select": "Seleccionar",
  "gallery.thumb.select.name": "Seleccionar imagen",
  "gallery.thumb.deselect": "Desmarcar",
  "gallery.thumb.larger": "{percent}% más grande que el archivo subido",
  "gallery.thumb.smaller": "{percent}% más pequeño que el archivo subido",
  "gallery.thumb.compareWith": "Comparar con esta",
  // While comparing, the checkbox picks the two photos.
  "gallery.thumb.pick": "Elegir para comparar",
  "gallery.thumb.pick.full": "Ya elegiste dos fotos: primero desmarca una",
  "gallery.thumb.unpick": "Desmarcar",
  // In Batch, a ticked photo is an Exception and the others are Main.
  "gallery.thumb.exception": "Excepción",
  "gallery.thumb.exception.tooltip": "Excepción: dale a esta foto un trato distinto",
  "gallery.thumb.exception.back": "Volver a Principal",

  // The mark in a thumbnail's corner: its cloud state.
  "gallery.mark.failed": "No se pudo subir: intentar de nuevo",
  "gallery.mark.conflict": "Cambió en dos lugares: elige una versión",
  "gallery.mark.changedElsewhere": "Cambió en otro dispositivo",
  "gallery.mark.working": "Subiendo",
  "gallery.mark.backedUp": "Con copia de seguridad",
  "gallery.mark.resolve": "Resolver el conflicto",
  "gallery.mark.resolve.keepThis": "Conservar esta",
  "gallery.mark.resolve.useOther": "Usar la otra versión",
  "gallery.mark.resolve.keepBoth": "Conservar ambas",

  // The button that opens the full-screen gallery.
  "gallery.fullscreen": "Galería en pantalla completa",
  "gallery.fullscreen.short": "Pantalla completa",
  "gallery.fullscreen.signIn": "Galería en pantalla completa: inicia sesión para usarla",
  "gallery.fullscreen.tooltip": "Abrir la galería en pantalla completa",
  "gallery.fullscreen.signIn.tooltip": "Inicia sesión para abrir la galería en pantalla completa",

  // The full-screen gallery: both views.
  "gallery.viewer.close": "Cerrar la galería en pantalla completa",
  "gallery.viewer.photo": "{name}, {place} de {total}",
  "gallery.viewer.photo.selected": "{name}, {place} de {total}, seleccionada",

  // The full-screen gallery: the grid.
  "gallery.grid.title": "Galería",
  "gallery.grid.count": { one: "{count} foto", other: "{count} fotos" },
  "gallery.grid.show": "Mostrar",
  "gallery.grid.show.all": "Todas",
  "gallery.grid.show.selected": "Seleccionadas ({count})",
  "gallery.grid.size": "Tamaño de las miniaturas",
  "gallery.grid.size.small": "Miniaturas pequeñas",
  "gallery.grid.size.medium": "Miniaturas medianas",
  "gallery.grid.size.large": "Miniaturas grandes",
  "gallery.grid.clear": "Quitar selección",
  "gallery.grid.clear.tooltip": "Quitar selección: desmarca todas las fotos",
  "gallery.grid.export.tooltip": {
    one: "Exportar o compartir la foto seleccionada",
    other: "Exportar o compartir las {count} fotos seleccionadas",
  },
  "gallery.grid.all": "Todas las fotos",
  "gallery.grid.selected": "Fotos seleccionadas",
  // A badge on the photo that is on the canvas now: "Open" is a state, not a command.
  "gallery.grid.open": "Abierta",
  "gallery.grid.select": "Seleccionar {name}",
  "gallery.grid.tick.tooltip": "Marcar para seleccionar (Shift: agregar un rango)",
  "gallery.grid.untick.tooltip": "Desmarcar (Shift: agregar un rango)",

  // The full-screen gallery: one photo.
  "gallery.single.back.all": "Todas las fotos",
  "gallery.single.back.all.tooltip": "Volver a todas las fotos (Esc)",
  "gallery.single.back.selected": "Fotos seleccionadas",
  "gallery.single.back.selected.tooltip": "Volver a las fotos seleccionadas (Esc)",
  "gallery.single.stored": "Imagen guardada",
  "gallery.single.stored.tooltip":
    "El archivo guardado. Los cambios del lienzo no se ven aquí: usa Abrir en el editor para verlos.",
  "gallery.single.select": "Seleccionar",
  "gallery.single.select.tooltip": "Marcar esta foto",
  "gallery.single.selected": "Seleccionada",
  "gallery.single.selected.tooltip": "Desmarcar esta foto",
  "gallery.single.openInEditor": "Abrir en el editor",
  "gallery.single.openInEditor.tooltip": "Abrir esta foto en el lienzo",
  "gallery.single.previous.tooltip": "Anterior (←)",
  "gallery.single.next.tooltip": "Siguiente (→)",
  "gallery.single.pan": "{name} al {percent}%: arrastra, o usa Shift y una tecla de flecha, para moverte",
  "gallery.single.filmstrip": "Fotos",
  "gallery.single.filmstrip.hide": "Ocultar tira de fotos",
  "gallery.single.filmstrip.hide.tooltip": "Ocultar la tira de fotos: más espacio para la foto",
  "gallery.single.filmstrip.show": "Mostrar tira de fotos",
  "gallery.single.filmstrip.show.tooltip": "Mostrar la tira de fotos",
  "gallery.single.zoom": "Zoom",
  "gallery.single.zoom.out": "Alejar",
  "gallery.single.zoom.in": "Acercar",
  // "Fit" is a zoom level: the whole photo fits in the window.
  "gallery.single.zoom.fit": "Ajustar",
  "gallery.single.zoom.fit.tooltip": "Ajustar: la foto completa (doble clic en la foto)",
  "gallery.single.zoom.actual.tooltip":
    "100%: un píxel de la imagen por cada píxel de la pantalla (doble clic en la foto)",
  "gallery.single.zoom.between.tooltip":
    "Zoom al {percent}%. Haz clic para verla al 100%, un píxel de la imagen por cada píxel de la pantalla",
  "gallery.single.zoom.said": "Zoom al {percent}%",

  // Copy look and Paste look. A "look" is a photo's Adjustments, Preset and Levels.
  "gallery.look.copy": "Copiar estilo",
  "gallery.look.copy.tooltip": "Copiar los ajustes, el preajuste y los niveles de la foto abierta (Ctrl+Alt+C)",
  "gallery.look.paste": "Pegar estilo en la selección…",
  "gallery.look.paste.tooltip": "Pegar el estilo copiado en las fotos marcadas (Ctrl+Alt+V)",
  "gallery.look.paste.tooltip.empty": "Primero copia un estilo",
  "gallery.look.title": "Pegar estilo",
  "gallery.look.from": {
    one: "De {name} a {count} foto marcada.",
    other: "De {name} a {count} fotos marcadas.",
  },
  "gallery.look.autoTone": "Con el tono automático se pegan los valores que eligió, no la opción automática.",
  "gallery.look.empty":
    "Primero copia un estilo: Ctrl+Alt+C en la foto abierta, o Seleccionar ▾ › Copiar estilo.",
  "gallery.look.kinds": "Pegar",
  "gallery.look.noneTicked": "Primero marca en la galería las fotos donde quieres pegarlo.",
  "gallery.look.noUndo":
    "Pegar no se puede deshacer en las fotos que no están abiertas (aquí: {count}). Se reemplazan sus archivos guardados.",
  "gallery.look.apply": "Pegar en {count}",
  "gallery.look.applying": "Pegando {place} de {total}…",
  // One line per photo when it is done, then why in parentheses (`note.*`).
  "gallery.look.row.pasted": "{name}: pegado",
  "gallery.look.row.skipped": "{name}: se omitió",
  "gallery.look.row.failed": "{name}: error",
  "gallery.look.note.svg": "SVG: se conserva como vector",
  "gallery.look.note.ownEdits": "tiene sus propios cambios; ábrela y pega ahí",
  "gallery.look.note.unreadable": "no se pudo leer el archivo guardado",
  "gallery.look.note.failed": "no se pudo pegar",

  // An image dropped or pasted into the app: where it should go.
  "upload.overlay.title": "Suelta la imagen para importarla",
  "upload.overlay.body": "Agrégala como capa nueva, sobre tu imagen, o a la galería",
  "upload.import.title": "Agregar esta imagen",
  "upload.import.body":
    "Ponla encima como una <b>capa nueva</b> que puedes mover y editar por separado, o déjala aparte como una imagen nueva en tu galería.",
  "upload.import.body.noPhoto":
    "Agrégala a tu <b>galería</b> para empezar a editar. (Para ponerla como capa, primero abre una imagen.)",
  "upload.import.preview": "Imagen por importar",
  "upload.import.preview.none": "Vista previa no disponible",
  "upload.import.layer": "Agregar como capa",
  "upload.import.layer.tooltip":
    "La pone encima de la capa actual como una capa nueva, sin alterar nada: las dos imágenes se editan por separado",
  "upload.import.layer.tooltip.noPhoto": "Primero abre una imagen",
  "upload.import.layer.tooltip.logIn": "Inicia sesión para usar capas",
  "upload.import.gallery": "Agregar a la galería",
  "upload.import.gallery.tooltip":
    "La agrega como una imagen nueva y aparte en la galería, sin relación con la que estás editando",

  // The start screen: its name while the app loads, then when it is ready.
  "upload.start.loading": "Cargando Image Horse",
  "upload.start.ready": "Empezar",

  // The start screen for someone coming back.
  "upload.resume.title": "Hola de nuevo",
  "upload.resume.continue": "Seguir editando",
  "upload.resume.fresh": "Empezar de cero",

  // Paste SVG.
  "upload.svg.code": "Código SVG",
  "upload.svg.code.info":
    "El texto de un archivo SVG, o el código de un ícono copiado de una página web. Se convierte en píxeles igual que un archivo .svg que sueltes aquí.",
  "upload.svg.status.empty": "Pega el código de un SVG: todo, desde <svg hasta </svg>.",
  "upload.svg.status.drawnAt": "Se dibujó a {width} × {height}. Conserva esa proporción en cualquier tamaño.",
  "upload.svg.status.noSize": "Este código no indica un tamaño, así que empieza cuadrado.",
  "upload.svg.reason.noCode": "Primero pega el código SVG.",
  "upload.svg.reason.size": "El ancho y el alto van de 1 a {max}.",

  // Create AI Image.
  "upload.ai.info":
    "Describe la imagen que quieres, elige el modelo adecuado y genérala. La descripción y las imágenes de referencia que adjuntes se envían a Replicate; las fotos que ya están abiertas en esta pestaña, no.",
  "upload.ai.model": "Modelo",
  "upload.ai.model.info":
    "Qué modelo de Replicate dibuja la imagen. Schnell es la opción predeterminada, rápida y barata; 1.1 Pro se ve mejor y cuesta más; Ideogram es el que escribe texto legible; Kontext y SD 3.5 son los dos que de verdad toman en cuenta una imagen de referencia.",
  "upload.ai.model.tooltip": "Qué modelo de Replicate dibuja la imagen",
  "upload.ai.model.fluxSchnell": "El más rápido y barato: unos segundos por imagen. Bueno para probar descripciones.",
  "upload.ai.model.fluxDev": "Más lento que Schnell, pero bastante mejor en los detalles y en seguir la descripción.",
  "upload.ai.model.fluxPro": "El de mejor resultado de esta lista y el más caro por imagen.",
  "upload.ai.model.fluxKontext": "Edita a partir de una imagen de referencia: elígelo cuando adjuntes algo.",
  "upload.ai.model.sd35": "Modelo abierto y versátil; puede partir de una imagen de referencia.",
  "upload.ai.model.ideogram": "El que escribe texto legible: letreros, carteles, empaques.",
  "upload.ai.prompt": "Descripción",
  "upload.ai.prompt.info":
    "Di qué aparece en la imagen y luego cómo debe verse: primero el sujeto, después la luz, el lente, la técnica y el ambiente. Más vale ser específico que extenderse.",
  "upload.ai.prompt.placeholder":
    "Una callecita de Tokio mojada por la lluvia al anochecer, letreros de neón reflejados en los charcos, foto en 35 mm",
  "upload.ai.references": "Imágenes de referencia",
  "upload.ai.references.optional": "Imágenes de referencia <b>(opcional)</b>",
  "upload.ai.references.info":
    "Hasta {max} imágenes en las que se basa el modelo. Se reducen a {edge} px en esta pestaña antes de enviar nada. Solo pueden usarlas los modelos que leen imágenes de referencia: en esta lista, Flux Kontext Pro, Stable Diffusion 3.5 e Ideogram v3.",
  "upload.ai.references.remove": "Quitar {name}",
  "upload.ai.references.add": "Agregar una imagen de referencia",
  "upload.ai.references.add.unsupported":
    "{model} no lee imágenes de referencia. Para adjuntar una, elige Flux Kontext Pro, Stable Diffusion 3.5 o Ideogram v3.",
  "upload.ai.references.unused": {
    one: "{model} no lee imágenes de referencia, así que esa se queda en esta pestaña. Cambia de modelo para usarla.",
    other:
      "{model} no lee imágenes de referencia, así que esas {count} se quedan en esta pestaña. Cambia de modelo para usarlas.",
  },
  "upload.ai.ratio": "Proporción",
  "upload.ai.ratio.info":
    "La forma de la imagen generada. Es provisional: cada modelo publica su propia lista de tamaños, que reemplazará a esta cuando la generación esté conectada.",
  // The consent line above Generate: exactly what is sent. A promise, so translate it closely.
  "upload.ai.consent": "Tu descripción se envía para generar esta imagen. Tus fotos se quedan en esta pestaña.",
  "upload.ai.consent.references": {
    one: "Se envían tu descripción y la {count} imagen que adjuntas, con el tamaño cambiado a {edge} px. Nada más sale de esta pestaña.",
    other:
      "Se envían tu descripción y las {count} imágenes que adjuntas, con el tamaño cambiado a {edge} px. Nada más sale de esta pestaña.",
  },
  "upload.ai.sending": "Enviando tu descripción…",
  "upload.ai.running": "Generando: suele tardar unos segundos.",
  "upload.ai.generate": "Generar imagen",
  "upload.ai.generate.busy": "Generando…",

  // The phone: upload and look, no editing.
  "mobile.header.subtitle": "Móvil: subir y ver",
  "mobile.header.settings.tooltip": "Tema y movimiento",
  "mobile.empty.body":
    "Agrega imágenes de tu fototeca o de la cámara. Llegan a tu galería, listas para editarlas la próxima vez que uses una pantalla más grande.",
  "mobile.add": "Agregar imágenes",
  "mobile.count": "{count} de {max} fotos",
  "mobile.photo.view": "Ver la foto {name}",
  "mobile.photo.download": "Descargar imagen",
  "mobile.photo.delete": "Eliminar imagen",

  // Shown when the window gets narrow, or phone-sized.
  "notice.compact.title": "Versión compacta",
  "notice.compact.body":
    "Con este ancho, Image Horse pasa a su versión compacta: el editor completo, acomodado para una ventana que ocupa media pantalla (Win+←/→) o para pantalla dividida. Ensancha la ventana cuando quieras para volver al espacio de trabajo completo.",
  "notice.compact.confirm": "Continuar",
  "notice.mobile.title": "Versión móvil",
  "notice.mobile.body":
    "La versión móvil sube y descarga imágenes. Para usar el editor de fotos completo, abre Image Horse en una computadora o en una ventana más ancha.",
  "notice.mobile.confirm": "Entendido",

  // Ctrl+\: a little party for what shipped this month. {month} is its name.
  "celebration.title": "Las novedades de {month}",
  "celebration.shipped": "novedades en {month}\u00a0🐎",
  // One line made of three counts: "across 27 releases · 50 features, 39 fixes".
  "celebration.across": "en {releases} · {features}, {fixes}",
  "celebration.across.releases": { one: "{count} versión", other: "{count} versiones" },
  "celebration.across.features": { one: "{count} función", other: "{count} funciones" },
  "celebration.across.fixes": { one: "{count} corrección", other: "{count} correcciones" },
  // Under a big number.
  "celebration.stat.releases": "versiones",
  "celebration.stat.allTime": "en total",
  "celebration.stat.thisMonth": "este mes",
  "celebration.feature.star": "Un triángulo, y una estrella de 3 a 12 puntas",
  "celebration.feature.turn": "Un control para girar cualquier forma",
  "celebration.feature.plugins": "Complementos que agregas desde un archivo",
  "celebration.feature.batchCrop": "Recorte por lote: todas las fotos con la misma proporción",
  "celebration.feature.svg": "Un SVG se vuelve a exportar como SVG",
  "celebration.feature.avif": "Exportar en AVIF crea un AVIF de verdad",
  "celebration.feature.switching": "Cambiar rápido de foto ya no pierde ediciones",
  "celebration.feature.combine": "Combinar pasó a Revisar y ahora acepta objetos",
  "celebration.feature.refine": "Seleccionar, luego Refinar, luego una máscara",
  "celebration.feature.typeface": "La fuente que eliges se conserva al recargar",
  "celebration.close": "A seguir creando",
} as const satisfies Overlay<typeof source>;
