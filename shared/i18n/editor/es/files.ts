// Files and sizes, opening and saving errors, Pair, Transfer, shared pages.
import type { Overlay } from "../../t";
import type { files as source } from "../en-US/files";

export const files = {
  // ── Opening and saving layered files ──────────────────────────────────────
  // Why a file did not open or save. Shown in a toast, often after "Couldn't
  // open it:". Read by lib/fileMessage.ts, some of them inside a Web Worker.

  // Any layered file
  "files.open.tooNarrow":
    "Los archivos con capas se abren en el editor, que no carga en una pantalla tan angosta. Ábrelo en una computadora o en una ventana más ancha.",
  "files.open.noLayers": "El archivo no tiene capas que abrir.",
  "files.open.galleryFull": "La galería está llena, así que el archivo no se abrió.",
  "files.open.photoNotLoaded":
    "La foto nueva no cargó, así que no se le agregaron las capas del archivo. Abre el archivo de nuevo.",
  "files.open.notKept":
    "Se eligió otra foto antes de guardar las capas del archivo, así que no se conservaron. Abre el archivo de nuevo.",
  "files.open.busy": "Se estaba cargando otra foto al mismo tiempo.",
  "files.save.noImage": "Primero abre o crea una imagen.",
  "files.save.stillOpening": "Aún se está abriendo una foto. Exporta de nuevo cuando termine.",
  "files.save.changed": "La foto cambió mientras se exportaba, así que no se guardó nada. Expórtala de nuevo.",
  "files.save.layerSize": "La capa {layer} mide {width}×{height}, pero el lienzo mide {canvasWidth}×{canvasHeight}.",

  // Photoshop (.psd)
  "files.psd.notPsd": "No es un archivo de Photoshop. Un .psd empieza con “8BPS” y este no.",
  "files.psd.needsCanvas": "Este PSD necesita una función que Image Horse no lee (pidió un canvas).",
  // "Image › Mode › …" is a Photoshop menu: use its names in your language.
  "files.psd.oneBit":
    "Este PSD es un mapa de bits de 1 bit. Image Horse lee PSD de 8 bits: en Photoshop, usa Imagen › Modo › Escala de grises y guarda una copia.",
  "files.psd.bits":
    "Este PSD es de {bits} bits. Image Horse lee PSD de 8 y 16 bits: en Photoshop, usa Imagen › Modo › 16 bits/canal y guarda una copia.",
  "files.psd.pixels": "Los píxeles de este PSD no son de 8 ni de 16 bits, los únicos que lee Image Horse.",
  "files.psd.noSize": "Este PSD no tiene tamaño.",
  "files.psd.tooWide": "Este PSD mide {width}×{height}. Image Horse abre hasta {max} px por lado.",
  "files.psd.tooManyLayers": "Este PSD tiene {layers} capas. Image Horse abre hasta {max}.",
  "files.psd.tooLarge":
    "Este PSD es demasiado grande para abrirlo: {width}×{height}, {layers} capas; necesita unos {need} MB y el límite es de {limit} MB.",
  "files.psd.overLimit": "Este PSD es demasiado grande para abrirlo: necesita más de {limit} MB.",
  // {mode} is one of files.psd.mode.*.
  "files.psd.colorMode":
    "El modo de color de este PSD es {mode}. Image Horse lee PSD en RGB y en escala de grises: en Photoshop, usa Imagen › Modo › Color RGB y guarda una copia.",
  "files.psd.unreadable": "No se pudo leer este PSD: {reason}",
  "files.psd.empty": "Este PSD no tiene capas ni una imagen que Image Horse pueda leer.",
  "files.psd.notWritten": "No se pudo crear el PSD. Expórtalo de nuevo.",
  "files.psd.layerSize": "La capa “{name}” no mide {width}×{height}.",
  "files.psd.maskSize": "La capa “{name}” tiene una máscara que no mide {width}×{height}.",

  // Photoshop's color modes, inside "This PSD is …"
  "files.psd.mode.bitmap": "mapa de bits",
  "files.psd.mode.grayscale": "escala de grises",
  "files.psd.mode.indexed": "color indexado",
  "files.psd.mode.cmyk": "CMYK",
  "files.psd.mode.multichannel": "multicanal",
  "files.psd.mode.duotone": "duotono",
  "files.psd.mode.lab": "Lab",
  "files.psd.mode.other": "el número {number}",
  "files.psd.mode.notRgb": "distinto de RGB",

  // What a .psd lost when it opened, said under "Opened …"
  "files.psd.note.sixteenBit":
    "Este PSD es de 16 bits. Se abrió en 8 bits, así que los degradados muy suaves pueden mostrar escalones.",
  "files.psd.note.colorMode":
    "El modo de color de este PSD es {mode}. Se convirtió a RGB, así que los colores pueden variar.",
  "files.psd.note.groups": {
    one: "{count} grupo de capas entró como capas sueltas; las carpetas ya no están.",
    other: "{count} grupos de capas entraron como capas sueltas; las carpetas ya no están.",
  },
  // {modes} is a list of Photoshop's own names, in English: "multiply, screen".
  "files.psd.note.blendModes":
    "Algunas capas usan modos de fusión que Image Horse no tiene ({modes}). Entraron como Normal, así que pueden verse distintas.",
  "files.psd.note.groupMasks": {
    one: "Se descartó {count} máscara de grupo. Las capas del grupo entraron sin máscara.",
    other: "Se descartaron {count} máscaras de grupo. Las capas de esos grupos entraron sin máscara.",
  },
  "files.psd.note.vectorMasks": {
    one: "Se descartó {count} máscara vectorial. Image Horse solo conserva máscaras de píxeles.",
    other: "Se descartaron {count} máscaras vectoriales. Image Horse solo conserva máscaras de píxeles.",
  },
  "files.psd.note.disabledMasks": {
    one: "Se descartó {count} máscara de capa desactivada.",
    other: "Se descartaron {count} máscaras de capa desactivadas.",
  },
  // Density and Feather are Photoshop's names for two mask settings.
  "files.psd.note.softMasks": {
    one: "{count} máscara de capa usa Densidad o Calado, que Image Horse no aplica. La máscara entró con toda su intensidad y bordes duros, así que esa capa puede verse distinta.",
    other:
      "{count} máscaras de capa usan Densidad o Calado, que Image Horse no aplica. Las máscaras entraron con toda su intensidad y bordes duros, así que esas capas pueden verse distintas.",
  },
  // {styles} is a list of files.psd.style.*.
  "files.psd.note.styles":
    "Image Horse no tiene algunos estilos de capa ({styles}). Se descartaron, así que esas capas pueden verse distintas.",
  "files.psd.note.groupOpacity": {
    one: "{count} grupo tenía una opacidad menor que 100%. Se aplicó a cada una de sus capas, así que las capas encimadas pueden verse más claras.",
    other:
      "{count} grupos tenían una opacidad menor que 100%. Se aplicó a cada una de sus capas, así que las capas encimadas pueden verse más claras.",
  },
  "files.psd.note.clipped": {
    one: "{count} capa con máscara de recorte entró sin recortar.",
    other: "{count} capas con máscara de recorte entraron sin recortar.",
  },
  "files.psd.note.adjustments": {
    one: "Se descartó {count} capa de ajuste: contiene ajustes, no píxeles.",
    other: "Se descartaron {count} capas de ajuste: contienen ajustes, no píxeles.",
  },
  "files.psd.note.text": {
    one: "{count} capa de texto entró como píxeles, así que el texto no se puede editar.",
    other: "{count} capas de texto entraron como píxeles, así que el texto no se puede editar.",
  },
  "files.psd.note.smartObjects": {
    one: "{count} objeto inteligente entró como píxeles.",
    other: "{count} objetos inteligentes entraron como píxeles.",
  },

  // The layer styles in Photoshop's Layer Style dialog
  "files.psd.style.dropShadow": "Sombra paralela",
  "files.psd.style.innerShadow": "Sombra interior",
  "files.psd.style.outerGlow": "Resplandor exterior",
  "files.psd.style.innerGlow": "Resplandor interior",
  "files.psd.style.bevel": "Bisel y relieve",
  "files.psd.style.satin": "Satinado",
  "files.psd.style.stroke": "Trazo",
  "files.psd.style.gradientOverlay": "Superposición de degradado",
  "files.psd.style.patternOverlay": "Superposición de motivo",
  "files.psd.style.colorOverlay": "Superposición de color",
  // {mode} is Photoshop's own name, in English: "multiply".
  "files.psd.style.colorOverlayMode": "Superposición de color en modo {mode}",
  "files.psd.style.colorOverlayGroup": "Superposición de color en un grupo",

  // OpenRaster (.ora). "It" is the file.
  "files.ora.notZip": "No es un archivo .ora (no es un archivo zip).",
  "files.ora.wrongType": "No es un archivo .ora (su tipo es “{type}”).",
  "files.ora.noType": "No es un archivo .ora (no tiene la entrada mimetype).",
  "files.ora.noStack": "El archivo no tiene stack.xml.",
  "files.ora.stackUnreadable": "No se puede leer su stack.xml.",
  "files.ora.stackBroken": "El archivo .ora no es válido: stack.xml no es un XML bien formado.",
  "files.ora.stackNoImage": "El archivo .ora no es válido: stack.xml no tiene {tag} como raíz.",
  "files.ora.stackNoStack": "El archivo .ora no es válido: stack.xml no tiene {tag}.",
  "files.ora.noSize": "Su stack.xml no indica el tamaño del lienzo.",
  "files.ora.tooWide": "Mide {width}×{height}. Image Horse abre hasta {max} px por lado.",
  "files.ora.tooManyLayers": "Tiene {layers} capas. Image Horse abre hasta {max}.",
  "files.ora.tooLarge": "Es demasiado grande para abrirlo aquí: sus capas no caben en la memoria.",
  "files.ora.note.missing": {
    one: "No se pudo leer {count} capa y se dejó fuera.",
    other: "No se pudieron leer {count} capas y se dejaron fuera.",
  },
  "files.ora.note.unstyled": {
    one: "{count} capa entró tal como se ve: su máscara o su superposición de color ya no se puede editar.",
    other: "{count} capas entraron tal como se ven: su máscara o su superposición de color ya no se puede editar.",
  },
  "files.ora.note.blendModes": {
    one: "{count} capa perdió su modo de fusión y se fusiona como Normal.",
    other: "{count} capas perdieron su modo de fusión y se fusionan como Normal.",
  },
  "files.ora.note.groups": {
    one: "{count} grupo de capas se dejó fuera: Image Horse solo abre las capas del primer nivel.",
    other: "{count} grupos de capas se dejaron fuera: Image Horse solo abre las capas del primer nivel.",
  },

  // Image Horse project (.ihorse)
  "files.project.pickerType": "Proyecto de Image Horse",
  // Ctrl+S found its .ihorse file changed on disk since this app last wrote or opened it (ADR-117 §8). {name} is the file's name.
  "files.project.changed.title": "Este archivo ha cambiado",
  "files.project.changed.body": "{name} ha cambiado desde la última vez que Image Horse lo guardó o lo abrió: en otra pestaña, en otro dispositivo o en otra aplicación. Si lo reemplazas, se pierden esos cambios.",
  "files.project.changed.saveAs": "Guardar como…",
  "files.project.changed.replace": "Reemplazarlo",
  // Recent projects: .ihorse files saved into or opened, newest first (ADR-117 §9).
  "files.recent.title": "Proyectos recientes",
  "files.recent.open": "Abrir {name}",
  "files.recent.remove": "Quitar {name} de la lista",
  "files.recent.clear": "Vaciar la lista",
  "files.recent.alreadyOpen": "{name} ya está abierto. Aquí lo tienes.",
  "files.recent.notAllowed": "Image Horse no tiene permiso para abrir {name}.",
  "files.recent.gone": "No se encuentra {name}, así que se ha quitado de la lista. Puede que se haya movido o eliminado.",
  "files.project.pickFailed": "No se pudo leer el archivo.",
  "files.project.notProject": "Este archivo no es un proyecto de Image Horse.",
  "files.project.notProjectOrDamaged": "Este archivo no es un proyecto de Image Horse, o está dañado.",
  // "Manifest" is the list of contents inside the file.
  "files.project.noManifest": "A este proyecto le falta su manifiesto.",
  "files.project.damagedManifest": "El manifiesto de este proyecto está dañado.",
  "files.project.wrongManifest": "Esto no es un proyecto de Image Horse.",
  "files.project.newer":
    "Este proyecto se hizo con una versión más nueva de Image Horse. Recarga la página para actualizar y ábrelo de nuevo.",
  "files.project.canvasSize": "Image Horse no puede abrir un lienzo del tamaño de este proyecto.",
  "files.project.noLayers": "Este proyecto no tiene capas.",
  "files.project.tooManyLayers": "Este proyecto tiene más de {max} capas.",
  "files.project.layerUnreadable": "No se puede leer la capa {layer} de este proyecto.",
  "files.project.layerNoPixels": "La capa {layer} de este proyecto no tiene píxeles.",
  "files.project.missingPixels": "A este proyecto le faltan los píxeles de la capa {layer}.",
  "files.project.missingMask": "A este proyecto le falta la máscara de la capa {layer}.",
  "files.project.missingPreview": "A este proyecto le falta su imagen de vista previa.",
  "files.project.layerDamaged": "Una capa de este proyecto está dañada.",
  "files.project.layerSize":
    "Una capa de este proyecto mide {width}×{height}, pero su lienzo mide {canvasWidth}×{canvasHeight}.",
  "files.project.galleryFull": "La galería está llena, así que el proyecto no se abrió.",
  "files.project.photoNotLoaded":
    "La foto nueva no cargó, así que el proyecto no se abrió en ella. Intenta de nuevo.",
  "files.project.notKept":
    "Se eligió otra foto antes de guardar el proyecto, así que no se conservó. Abre el archivo de nuevo.",
  "files.project.changed": "La foto cambió mientras se guardaba. Intenta de nuevo.",

  // Any long job: opening, exporting, zipping
  "files.task.failed": "Algo salió mal.",
  "files.task.timedOut": "La operación tardó demasiado.",

  // ── Export recipes and formats (Download) ─────────────────────────────────
  "files.recipe.article": "Imagen de artículo",
  "files.recipe.product": "Foto de producto",
  "files.recipe.social": "Tarjeta para redes",
  "files.recipe.web": "Web de 1600",
  "files.recipe.email": "Correo ligero",
  // The name a copy of a built-in recipe starts with.
  "files.recipe.copyName": "{name} (copia)",
  // What a recipe writes: "1600 px long edge WEBP"
  "files.recipe.writes.width": "{size} px de ancho, {format}",
  "files.recipe.writes.long": "{size} px de lado largo, {format}",
  "files.recipe.writes.keep": "mismo tamaño, {format}",
  // The rows of "what this recipe changes": the setting, then its value
  "files.recipe.term.format": "Formato",
  "files.recipe.term.crop": "Recorte",
  "files.recipe.term.quality": "Calidad",
  "files.recipe.size.width": "{size} px de ancho",
  "files.recipe.size.long": "{size} px de lado largo",
  "files.recipe.crop.one": "{width}×{height} desde el centro",
  // "2 of 3": two of the three photos are cropped.
  "files.recipe.crop.all": "{cropped} de {total}, desde el centro",

  // Under each format's tile
  "files.format.jpeg": "Ligero · sin transparencia",
  "files.format.png": "Sin pérdida · transparencia",
  "files.format.webp": "Ligero · transparencia",
  "files.format.avif": "El más ligero · moderno",
  "files.format.avif.unsupported": "No disponible aquí · se guarda como PNG",
  "files.format.ihorse": "Image Horse · sigue editable",

  // ── Full-screen messages ──────────────────────────────────────────────────
  "files.boot.loading": "Cargando tu espacio de trabajo…",
  "files.loadingImage": "Cargando imagen",
  "files.idle.title": "En pausa para ahorrar energía",
  "files.idle.continue": "Continuar con Image Horse",
  "files.idle.body":
    "Tras un rato de inactividad, se reduce la actividad en segundo plano. Tus ediciones están a salvo.",
  "files.otherTab.title": "¿Usar Image Horse aquí?",
  "files.otherTab.useHere": "Usar aquí",
  "files.otherTab.body":
    "Image Horse está abierto en otra pestaña. Solo se puede editar en una a la vez, para que dos pestañas no sobrescriban el trabajo de la otra. Tus ediciones están a salvo.",
  "files.update.title": "¿Actualizar a la versión más reciente?",
  "files.update.no": "Ahora no",
  "files.update.yes": "Sí",
  "files.update.body":
    "Hay una versión nueva de Image Horse. Al actualizar se recarga esta pestaña. Tus fotos y ediciones están guardadas en este navegador y se quedan donde están.",

  // A photo's small picture. {name} is its file name, or "Photo preview".
  "files.tile.alt": "Vista previa de la foto",
  "files.tile.failed": "No se pudo mostrar: {name}. Sigue editando para abrir la foto.",

  // {what} is a whole sentence: "OCR sends the image to a server to read the text."
  "files.onlineOff.body": "Las funciones en línea están desactivadas, así que nada sale de esta pestaña. {what}",
  "files.onlineOff.open": "Actívalas en Configuración › Seguridad",

  // ── The status bar ────────────────────────────────────────────────────────
  "files.status.switchedTo": "Se cambió a {name}",
  "files.status.site": "Visitar imagehorse.app",
  "files.status.site.aria": "Image Horse: visitar imagehorse.app (se abre en una pestaña nueva)",
  // After a key: "Ctrl+Z undo", "H or Space pan"
  "files.status.hint.undo": "deshacer",
  "files.status.hint.redo": "rehacer",
  "files.status.hint.pan.keys": "H o Espacio",
  "files.status.hint.pan": "mover la vista",
  "files.status.hint.photos": "fotos",
  "files.status.hint.zoom": "acercar o alejar",
  // Press Alt+, then choose "copy link".
  "files.status.hint.share.keys": "Alt+, → copiar enlace",
  "files.status.hint.share": "compartir esta vista",
  "files.status.hint.shortcuts": "atajos",
  "files.status.hint.commands": "comandos",
  "files.status.saveFailed": "No se pudieron guardar los cambios",
  "files.status.backupFailed": "Sin copia de seguridad: guardado en este dispositivo",
  "files.status.backupFailed.title":
    "Tus ediciones están guardadas en este dispositivo. La copia en la nube no se subió; se intentará de nuevo la próxima vez que se guarde.",
  "files.status.syncFailed": "No se pudo sincronizar. Tus cambios siguen guardados en este dispositivo.",
  "files.status.syncRetry": "Intentar de nuevo",
  "files.status.maskEditing": "Editando máscara · el negro oculta, el blanco muestra",
  // The .ihorse file the photo is saved in, at the right of the status bar. {name} is the file's name;
  // {key} is the save shortcut as this computer writes it (Ctrl+S, or ⌘S on a Mac).
  "files.status.project.saved": "Guardado",
  "files.status.project.edited": "{name} · con cambios",
  "files.status.project.title": "Esta foto está guardada en {name}. {key} vuelve a guardar en él.",
  "files.status.project.title.download": "Esta foto está en la copia que descargaste, {name}. {key} descarga una copia nueva.",
  "files.status.project.edited.title": "Hay cambios desde que se guardó en {name}. {key} los guarda.",
  "files.status.project.edited.title.download": "Hay cambios desde que descargaste {name}. {key} descarga una copia nueva.",
  "files.status.loading": "Cargando",
  "files.status.loading.title": "Cargando…",
  // How much room the undo history has left.
  "files.status.undo": "Deshacer {percent}%",
  "files.status.size": "Tamaño del archivo guardado",
  "files.status.size.previewed":
    "Tamaño con los ajustes de Tamaño y compresión, igual que en Peso de la imagen",
  "files.status.size.stale":
    "El archivo guardado es anterior a esta edición. Tamaño y compresión y Exportar muestran el tamaño de esta imagen",
  "files.status.original": "Original: {width}×{height}",
  "files.status.original.title": "Medidas de la foto tal como se subió",
  "files.status.photo": "Foto: {size}",
  "files.status.photo.title": "Tamaño de la foto en sí, no del lienzo donde está",

  // ── A shared image's page ─────────────────────────────────────────────────
  "files.share.heading": "Imagen compartida",
  "files.share.loading": "Cargando imagen compartida",
  "files.share.gone.title": "Este enlace ya no está disponible.",
  "files.share.gone.body": "Puede que se haya eliminado o que el enlace sea incorrecto.",
  "files.share.expired": "Este enlace venció.",
  "files.share.viewLimit": "Este enlace llegó a su límite de vistas.",
  "files.share.turnedOff": "Quien compartió este enlace lo desactivó.",
  "files.share.unavailable": "Se compartió el {date}. Pide a quien te lo envió que lo active de nuevo.",
  "files.share.unavailable.titled":
    "“{title}” se compartió el {date}. Pide a quien te lo envió que lo active de nuevo.",
  "files.share.openEditor": "Abrir el editor",
  "files.share.views": { one: "{count} vista", other: "{count} vistas" },
  "files.share.download": "Descargar",
  "files.share.copyLink": "Copiar enlace",
  "files.share.imageFailed": "No se pudo cargar esta imagen.",
  "files.share.retry": "Intentar de nuevo",

  // ── Send to computer and the Inbox (Settings › Beta › "transfer") ─────────
  "files.device.androidPhone": "Teléfono Android",
  "files.device.androidTablet": "Tableta Android",
  // The other device, when it doesn't say what it is.
  "files.device.phone": "Teléfono",
  "files.device.computer": "Computadora",
  "files.phone.online.allow": "Permitir funciones en línea en este teléfono",
  "files.phone.online.label": "Funciones en línea: permiten que este teléfono envíe datos a un servidor",
  "files.transfer.send.title": "Enviar a la computadora",
  "files.transfer.send.body":
    "Elige fotos aquí y esperarán 7 días en la bandeja de entrada del editor, en tu computadora.",
  "files.transfer.send.onlineOff": "Transferir está desactivado mientras todo se quede en tu navegador.",
  "files.transfer.send.choose": "Elegir fotos",
  "files.transfer.send.list": "Fotos en envío",
  "files.transfer.connecting": "Conectando con tu cuenta…",
  "files.transfer.signedOut": "Inicia sesión para enviar fotos a tu computadora.",
  "files.transfer.onlineOff":
    "Transferir está desactivado mientras todo se quede en tu navegador (Configuración › Seguridad).",
  "files.transfer.status.waiting": "En espera",
  "files.transfer.status.sending": "Enviando…",
  "files.transfer.status.sent": "Enviada",
  "files.transfer.status.failed": "No se envió",
  "files.transfer.status.canceled": "Cancelada",
  "files.transfer.tooBig": "Demasiado grande: {size} MB. El límite es de {limit} MB por foto.",
  "files.transfer.canceled": "Se canceló.",
  "files.transfer.timedOut": "La subida tardó demasiado. Intenta de nuevo.",
  "files.transfer.uploadFailed": "No se pudo subir ({status}). Intenta de nuevo.",
  "files.transfer.unknown": "Algo salió mal. Intenta de nuevo.",
  "files.transfer.result.noneOfOne": "La foto no se envió.",
  "files.transfer.result.none": "No se envió ninguna foto.",
  "files.transfer.result.all": {
    one: "Se envió {count} foto. Esperará 7 días.",
    other: "Se enviaron {count} fotos. Esperarán 7 días.",
  },
  "files.transfer.result.some": {
    one: "Se envió {count} de {total}. Esperará 7 días.",
    other: "Se enviaron {count} de {total}. Esperarán 7 días.",
  },
  "files.transfer.inbox.title": "Bandeja de entrada",
  "files.transfer.inbox.button": {
    one: "Bandeja de entrada: {count} foto de tu teléfono",
    other: "Bandeja de entrada: {count} fotos de tu teléfono",
  },
  "files.transfer.inbox.body":
    "Fotos enviadas desde tu teléfono. Cada una espera 7 días y cuenta para tu almacenamiento hasta que la agregues o la elimines.",
  "files.transfer.inbox.empty": "No hay nada en espera.",
  "files.transfer.inbox.list": "Fotos en espera en la bandeja de entrada",
  "files.transfer.inbox.from": "{size} · de {device}",
  "files.transfer.inbox.expiresIn": { one: "Vence en {count} día", other: "Vence en {count} días" },
  "files.transfer.inbox.expiresToday": "Vence hoy",
  "files.transfer.inbox.expired": "Venció; se quitará pronto",
  "files.transfer.inbox.add": "Agregar a la galería",
  "files.transfer.inbox.adding": "Agregando…",
  "files.transfer.inbox.add.label": "Agregar a la galería: {name}",
  "files.transfer.inbox.delete": "Eliminar",
  "files.transfer.inbox.delete.label": "Eliminar {name} de la bandeja de entrada",
  "files.transfer.inbox.addAll": "Agregar todas",
  "files.transfer.inbox.added": {
    one: "Se agregó {count} a la galería.",
    other: "Se agregaron {count} a la galería.",
  },
  "files.transfer.inbox.full": {
    one: "La galería está llena: {count} foto sigue en la bandeja de entrada.",
    other: "La galería está llena: {count} fotos siguen en la bandeja de entrada.",
  },
  "files.transfer.inbox.gone": "Esta foto ya no está en el servidor.",
  "files.transfer.inbox.downloadFailed": "No se pudo descargar. Intenta de nuevo.",
  "files.transfer.inbox.notConfirmed":
    "Se agregó a la galería, pero no se pudo confirmar que se guardó, así que también se queda aquí. Elimínala cuando la veas en la galería.",
  "files.transfer.inbox.notCleared":
    "Se agregó a la galería, pero no se pudo quitar de la bandeja de entrada. Elimínala aquí.",
  "files.transfer.inbox.deleteFailed": "No se pudo eliminar. Intenta de nuevo.",

  // ── Pair a phone (Settings › Beta › "pair"): connecting ───────────────────
  "files.pair.title": "Vincular un teléfono",
  "files.pair.button.connected": "Vinculado con un teléfono",
  "files.pair.button.paired": "Vinculado",
  "files.pair.body":
    "Conecta tu teléfono directamente a este navegador. No necesitas una cuenta y las fotos no pasan por un servidor.",
  "files.pair.qr": "Código QR para vincular un teléfono",
  "files.pair.expiresIn": "Vence en {time}",
  "files.pair.copyLink": "Copiar enlace",
  "files.pair.newCode": "Código nuevo",
  "files.pair.disconnect": "Desconectar",
  "files.pair.useInbox": "Mejor usar la bandeja de entrada de Transferir",
  "files.pair.onlineOff":
    "Vincular está desactivado mientras todo se quede en tu navegador. Al vincular, un servidor presenta tus dos dispositivos y después las fotos salen de esta pestaña.",
  // Follows files.pair.onlineOff, on the computer.
  "files.pair.onlineOff.computer": "Para vincular, activa las funciones en línea en Configuración › Seguridad.",
  "files.pair.noServer": "Esta versión de Image Horse no permite vincular dispositivos.",
  "files.pair.connected": "Conectado",
  "files.pair.unreachable.title": "No se pudieron conectar los dos dispositivos",
  "files.pair.unreachable.body":
    "No se encontraron en 15 segundos. Algunas redes (oficinas, escuelas, algunas compañías de telefonía) bloquean las conexiones directas, e Image Horse no pasa fotos por un servidor. Suele funcionar si conectas los dos a la misma red Wi-Fi.",
  "files.pair.tampered.title": "No se pudo verificar esta conexión",
  "files.pair.busy.title": "Hay demasiadas personas vinculando dispositivos en este momento",
  "files.pair.busy.body": "Intenta de nuevo en un minuto.",
  "files.pair.cannotStart.title": "No se pudo empezar a vincular",
  "files.pair.cannotStart.body": "Es posible que este navegador no admita conexiones directas.",
  // On the computer
  "files.pair.computer.starting": "Creando un código…",
  "files.pair.computer.waiting.title": "Escanéalo con la cámara de tu teléfono",
  "files.pair.computer.waiting.body": "El código funciona una sola vez.",
  "files.pair.computer.connecting": "Se encontró el teléfono. Conectando…",
  "files.pair.computer.connected.body": "Tu teléfono y esta computadora están vinculados. Deja los dos abiertos.",
  "files.pair.computer.expired.title": "Este código venció",
  "files.pair.computer.expired.body": "Los códigos duran 5 minutos. Crea uno nuevo para intentar de nuevo.",
  "files.pair.computer.tampered.body":
    "La conexión no coincidió con el código QR, así que se cortó antes de conectar nada. Crea un código nuevo y escanéalo.",
  "files.pair.computer.disconnected": "El teléfono se desconectó",
  // On the phone
  "files.pair.phone.title": "Vincular con tu computadora",
  "files.pair.phone.fromCode": "Esta página se abrió con un código para vincular.",
  "files.pair.phone.close": "Cerrar Vincular",
  "files.pair.phone.connecting": "Vinculando con la computadora…",
  "files.pair.phone.connected.body": "Vinculado con tu computadora. Deja esta página abierta.",
  "files.pair.phone.expired.title": "Este código venció o ya se usó",
  "files.pair.phone.expired.body": "Crea uno nuevo en la computadora y escanéalo.",
  "files.pair.phone.tampered.body":
    "La conexión no coincidió con el código QR, así que se cortó antes de conectar nada. Crea un código nuevo en la computadora y escanéalo.",
  "files.pair.phone.disconnected": "La computadora se desconectó",
  "files.pair.phone.ended": "Cierra esto para seguir usando la galería.",
  "files.pair.phone.useInbox": "Mejor enviar por la bandeja de entrada de Transferir",
  "files.pair.phone.send": "Enviar fotos a la computadora",

  // ── Pair a phone: sending photos ──────────────────────────────────────────
  "files.pair.send": "Enviar al teléfono",
  "files.pair.send.title": "Enviar al teléfono. Se envían los originales, sin las ediciones.",
  "files.pair.send.some": "Enviar {number} al teléfono",
  "files.pair.send.some.title": "Enviar {number} al teléfono. Se envían los originales, sin las ediciones.",
  "files.pair.dialog.in": "Fotos de tu dispositivo vinculado.",
  "files.pair.dialog.out": "Fotos para tu dispositivo vinculado.",
  "files.pair.decline": "Rechazar",
  "files.pair.accept": "Aceptar",
  // {number} photos of the ones offered.
  "files.pair.accept.some": "Aceptar {number}",
  "files.pair.done": "Listo",
  "files.pair.size.kb": "{size} KB",
  "files.pair.size.mb": "{size} MB",
  "files.pair.batch": { one: "{count} foto ({size})", other: "{count} fotos ({size})" },
  "files.pair.progress.photo": "Foto {index} de {total}: {name}",
  // {done} and {total} are sizes: "5 MB of 16 MB".
  "files.pair.progress.size": "{done} de {total}",
  "files.pair.canceled": "Se canceló",
  "files.pair.disconnected": "Desconectado",
  "files.pair.failed": "{name}: {error}",
  "files.pair.failed.more": {
    one: "No se agregó {count} más.",
    other: "No se agregaron {count} más.",
  },
  // Receiving. {from} is a device: "iPhone", "Android phone", or one of the next two.
  "files.pair.peer.phone": "Tu teléfono",
  "files.pair.peer.computer": "Tu computadora",
  // {photos} is files.pair.batch: "4 photos (18 MB)".
  "files.pair.offer.title": "{from} quiere enviar {photos}",
  "files.pair.offer.noRoom": {
    one: "En tu galería solo hay lugar para {room} más, así que {count} no cabe.",
    other: "En tu galería solo hay lugar para {room} más, así que {count} no caben.",
  },
  // {reason} is one of files.pair.reason.* below, which start lowercase.
  "files.pair.offer.skipped": "No se puede recibir {name}: {reason}.",
  "files.pair.offer.skipped.more": {
    one: "No se puede recibir {count} más.",
    other: "No se pueden recibir {count} más.",
  },
  "files.pair.receiving": "Recibiendo de: {from}",
  "files.pair.discarded": "Se descartó la foto que estaba en camino.",
  "files.pair.addedBefore": {
    one: "Antes de eso se agregó {count} foto.",
    other: "Antes de eso se agregaron {count} fotos.",
  },
  "files.pair.in.added": {
    one: "Se agregó {count} foto a tu galería",
    other: "Se agregaron {count} fotos a tu galería",
  },
  "files.pair.in.nothing": "No se agregó nada",
  "files.pair.in.noRoom": {
    one: "{count} no cupo: la galería está llena.",
    other: "{count} no cupieron: la galería está llena.",
  },
  "files.pair.in.declined": "Rechazaste el envío. No se agregó nada.",
  "files.pair.in.canceled": "{from} canceló el envío",
  "files.pair.in.refused.phone": "No se aceptaron las fotos de tu teléfono",
  "files.pair.in.refused.computer": "No se aceptaron las fotos de tu computadora",
  "files.pair.refused.malformed": "No se pudo entender la lista de fotos que envió.",
  "files.pair.refused.overBatch": {
    one: "Ofreció {count} foto y el máximo por envío es {max}.",
    other: "Ofreció {count} fotos y el máximo por envío es {max}.",
  },
  "files.pair.refused.noPhotos": "Esta galería no puede recibir ninguna de ellas.",
  "files.pair.refused.full": "Tu galería está llena.",
  // Sending
  "files.pair.editsNote":
    "Se envían las fotos originales. Las ediciones no se incluyen, a menos que primero exportes la foto.",
  "files.pair.out.skipped": "No se puede enviar {name}: {reason}.",
  "files.pair.out.skipped.more": {
    one: "No se puede enviar {count} más.",
    other: "No se pueden enviar {count} más.",
  },
  "files.pair.out.preparing": { one: "Preparando {count} foto…", other: "Preparando {count} fotos…" },
  "files.pair.out.waiting.phone": "Esperando a que tu teléfono acepte…",
  "files.pair.out.waiting.computer": "Esperando a que tu computadora acepte…",
  "files.pair.out.sending.phone": "Enviando a tu teléfono",
  "files.pair.out.sending.computer": "Enviando a tu computadora",
  "files.pair.out.sent": { one: "Se envió {count} foto", other: "Se enviaron {count} fotos" },
  "files.pair.out.sentSome": {
    one: "Se envió {count} de {total}",
    other: "Se enviaron {count} de {total}",
  },
  "files.pair.out.noRoom.phone": {
    one: "{count} no cupo: la galería de tu teléfono está llena.",
    other: "{count} no cupieron: la galería de tu teléfono está llena.",
  },
  "files.pair.out.noRoom.computer": {
    one: "{count} no cupo: la galería de tu computadora está llena.",
    other: "{count} no cupieron: la galería de tu computadora está llena.",
  },
  "files.pair.out.full.phone": "La galería de tu teléfono está llena. No se envió nada.",
  "files.pair.out.full.computer": "La galería de tu computadora está llena. No se envió nada.",
  "files.pair.out.busy.phone": "Tu teléfono está ocupado con otras fotos. Intenta de nuevo en un momento.",
  "files.pair.out.busy.computer": "Tu computadora está ocupada con otras fotos. Intenta de nuevo en un momento.",
  "files.pair.out.refused.phone": "Tu teléfono no las aceptó. No se envió nada.",
  "files.pair.out.refused.computer": "Tu computadora no las aceptó. No se envió nada.",
  "files.pair.out.declined.phone": "Se rechazó el envío en tu teléfono. No se envió nada.",
  "files.pair.out.declined.computer": "Se rechazó el envío en tu computadora. No se envió nada.",
  "files.pair.out.canceled.phone": "Se canceló en tu teléfono",
  "files.pair.out.canceled.computer": "Se canceló en tu computadora",
  "files.pair.out.lost": "La foto que estaba en camino no llegó.",
  // Follows files.pair.out.lost: these photos did arrive.
  "files.pair.out.arrived": { one: "{count} foto sí llegó.", other: "{count} fotos sí llegaron." },
  // Why a photo can't go or come. These finish "{name} can't go: {reason}."
  "files.pair.reason.tooBig": "pesa {size} MB y el límite es de {limit} MB por foto",
  "files.pair.reason.notPhoto": "no es una foto que Image Horse pueda abrir",
  "files.pair.reason.empty": "el archivo está vacío",
  "files.pair.reason.overBatch": "pasa del máximo de {max} fotos por envío",
  "files.pair.reason.noOriginal": "su original no está en este dispositivo",
  // Why a photo that was sent isn't in the gallery. Each is a whole sentence.
  "files.pair.reason.changed": "Cambió en el camino (la verificación no coincidió), así que se descartó.",
  "files.pair.reason.wrongSize": "Su tamaño no era el que indicaba, así que se descartó.",
  "files.pair.reason.neverArrived": "Nunca llegó.",
  "files.pair.reason.full": "La galería está llena.",
  "files.pair.reason.notAdded": "No se pudo agregar a la galería.",
  "files.pair.reason.cannotAdd": "Esta página no puede agregar fotos en este momento.",

  // ── Settings › Beta: each feature's name, and what is unfinished about it ─
  "files.beta.connections.label": "Vista previa de Conexiones MCP",
  "files.beta.connections.blurb":
    "Conoce cómo se configurarán las apps de IA, los límites de acceso a la cuenta y mensajes de ejemplo. La función está lista, pero desactivada en nuestro servidor hasta que la revisemos a mano, así que ninguna app puede conectarse todavía. Para pedirla, abre un issue en github.com/chrislanejones/rust-wasm-photo-tool.",
  "files.beta.trash.label": "Papelera para enlaces compartidos",
  "files.beta.trash.blurb":
    "Al eliminar un enlace compartido, pasa a una Papelera al final de Configuración › Compartidos en vez de borrarse. Deja de funcionar de inmediato y puedes restaurarlo durante 7 días (30 con Pro). La Papelera cuenta para tu almacenamiento hasta que se vacía.",
  "files.beta.transfer.label": "Enviar fotos desde tu teléfono",
  "files.beta.transfer.blurb":
    "En tu teléfono, Configuración muestra un botón Enviar a la computadora. Las fotos que envías esperan 7 días en una bandeja de entrada, en la galería del editor, y cuentan para tu almacenamiento hasta que las agregues o las elimines. Activa esto en los dos dispositivos.",
  "files.beta.pair.label": "Vincular un teléfono",
  "files.beta.pair.blurb":
    "La galería muestra un botón Vincular un teléfono. Al abrirlo aparece un código QR: escanéalo con la cámara de tu teléfono y los dos se conectan directamente, sin iniciar sesión. Después, Enviar al teléfono, en la galería, o Enviar fotos a la computadora, en el teléfono, pasan fotos directamente de uno a otro. Necesita las funciones en línea activadas en los dos dispositivos.",
  "files.beta.smartBrush.label": "Pincel inteligente",
  "files.beta.smartBrush.blurb":
    "Pinta trazos que se detienen en un borde en vez de pasarse. El motor ya está probado; lo que nadie ha evaluado es cómo se siente: si el trazo se detiene donde esperas.",
  "files.beta.photoInfo.label": "Datos de la foto, a cargo del motor",
  "files.beta.photoInfo.blurb":
    "Lee, quita y conserva los datos de cámara de tus fotos (EXIF y ubicación) con el motor en Rust de la app en vez de JavaScript. En cada foto se compara con el método anterior; si no coinciden, se usa el resultado anterior y la diferencia se anota en Diagnóstico.",
  "files.beta.pageSpeed.label": "Límite de PageSpeed",
  "files.beta.pageSpeed.blurb":
    "La compresión automática busca el tamaño que Google PageSpeed de verdad permite para cada foto (bytes según sus píxeles) en vez de 200 KB fijos.",
  "files.beta.branches.label": "Conservar los pasos que deshaces",
  "files.beta.branches.blurb":
    "Si deshaces unos pasos y luego haces otra edición, los pasos que deshiciste se conservan como una rama en Historial en vez de perderse. Haz clic en una para volver a ella. Las ramas se guardan con la foto y siguen ahí al recargar; en fotos grandes muchas veces no hay espacio para conservar una.",
  "files.beta.heic.label": "Abrir fotos de iPhone (HEIC)",
  "files.beta.heic.blurb":
    "Abre las fotos .heic que toma un iPhone. Se abren como cualquier otra foto, con sus datos de cámara, y se guardan como WebP. La primera tarda un poco: solo en ese momento se descarga un decodificador de 2 MB.",
  "files.beta.offline.label": "Abrir sin conexión",
  "files.beta.offline.blurb":
    "Guarda una copia de la aplicación en este dispositivo para que se abra sin conexión. Si acabas de abrirla, sin ninguna foto y sin haber pulsado nada, pasa sola a la versión más reciente; si no, pregunta. Con otra pestaña abierta no hace ninguna de las dos cosas. Tus fotos nunca están en esa copia. Si la desactivas y recargas, la copia se borra.",
  "files.beta.gpuBlur.label": "Desenfoque en la tarjeta gráfica",
  "files.beta.gpuBlur.blurb":
    "Desenfoca la imagen completa con WebGPU en vez de la CPU cuando tu equipo tiene una tarjeta gráfica de verdad. En las mediciones fue más rápido con una imagen a la vez; un adaptador por software no se acepta, y si algo falla se usa la CPU.",

  // ── Settings › Security: what reaches a server (shared/networkPaths.ts) ───
  // {tool} is a tool that uses the server, under its group: "Retouch › Remove object".
  "files.network.aiGeneration":
    "<b>Crear imagen con IA</b>: tu descripción y las imágenes que adjuntes van a un servidor de IA.",
  "files.network.aiTools":
    "<b>{group} › {tool}</b>: la imagen va a un servidor de IA.",
  "files.network.backup":
    "<b>Copia de seguridad de ediciones</b>: en nuestro servidor se guarda la última copia subida de cada foto que editas, con sus capas, textos y formas. Los pasos para deshacer no se incluyen: se quedan en este navegador.",
  "files.network.settings":
    "<b>Tu configuración</b>: tus preferencias se guardan en tu cuenta para que tus dispositivos coincidan. Tiene su propio interruptor: Configuración › Sincronización.",
  "files.network.colors":
    "<b>Tus colores guardados</b>: las muestras que guardas se quedan en tu cuenta. Solo si iniciaste sesión.",
  "files.network.share":
    "<b>Enlaces compartidos</b>: en nuestro servidor se guarda una copia acoplada que puede ver cualquiera que tenga el enlace.",
  "files.network.transfer":
    "<b>Enviar desde el teléfono</b>: cada foto se queda en nuestro servidor hasta 7 días, hasta que tu computadora la reciba o tú la elimines.",
  "files.network.pair":
    "<b>Vincular un teléfono</b>: nuestro servidor guarda las direcciones de red de los dos dispositivos hasta 35 minutos desde el inicio (el servidor STUN de Cloudflare también las ve); las fotos van de un dispositivo a otro.",
  "files.network.voice":
    "<b>Comandos de voz</b>: el audio de lo que dices después de presionar el micrófono va al fabricante de tu navegador para convertirse en texto; nunca tus fotos, y nada llega a nuestro servidor. Tiene su propio interruptor: Configuración › Seguridad › Comandos de voz.",
  "files.network.account":
    "<b>Iniciar sesión</b>: tu correo, al proveedor de inicio de sesión.",
  "files.network.analytics":
    "<b>Estadísticas de uso anónimas</b>: páginas vistas y cuántas veces se usa cada función, con cookies; nunca tus fotos ni los nombres de tus archivos.",

  // ── Copy look → Paste to selected ─────────────────────────────────────────
  "files.look.adjustments": "Ajustes",
  "files.look.preset": "Preajuste",
  "files.look.levels": "Niveles",
  // One slider and how far it moved: "Brightness +40".
  "files.look.brightness": "Brillo {change}",
  "files.look.contrast": "Contraste {change}",
  "files.look.saturation": "Saturación {change}",
  "files.look.shadows": "Sombras {change}",
  "files.look.highlights": "Luces {change}",
  "files.look.sharpen": "Enfoque {change}",
  "files.look.blur": "Desenfoque {change}",
  // Times the Adjustments panel was used; {changes} is the last one's sliders.
  "files.look.sessions": {
    one: "{count} sesión, la última: {changes}",
    other: "{count} sesiones, la última: {changes}",
  },
  "files.look.points": "negro {black}, blanco {white}, gamma {gamma}",
  "files.look.then": "{first}; luego {next}",
  "files.look.presets": { one: "{count} preajuste", other: "{count} preajustes, en orden" },

  // ── Paste SVG ─────────────────────────────────────────────────────────────
  "files.svg.notSvg": "Eso no es código SVG. Debe empezar con <svg.",
  "files.svg.empty": "Este <svg> está vacío. No tiene nada que dibujar.",

  // ── AI jobs ───────────────────────────────────────────────────────────────
  "files.ai.timedOut": "El servicio de IA no respondió a tiempo. Tu foto no cambió.",
  "files.ai.failed": "La tarea de IA falló",
  "files.ai.onlineOff":
    "Las funciones en línea están desactivadas, así que no se envía nada. Para usar esto, actívalas en Configuración › Seguridad.",
  "files.ai.generationFailed": "No se pudo generar la imagen",
  "files.ai.generate.onlineOff":
    "Las funciones en línea están desactivadas, así que no se envía nada. Actívalas en Configuración › Seguridad.",
  "files.ai.referenceFailed": "No se pudo subir la imagen de referencia ({status})",

  // ── Making a share link: shown as the reason it failed ────────────────────
  "files.share.onlineOff": "Las funciones en línea están desactivadas, así que nada sale de esta pestaña.",
  "files.share.uploadFailed": "No se pudo subir la copia ({status})",

  // ── Settings › Sync: what went wrong, in one line ─────────────────────────
  "files.sync.outOfStep":
    "Esta versión de Image Horse no coincide con la del servidor. Recarga la página para actualizarla.",
  "files.sync.tooLarge": "Uno de tus documentos sincronizados es más grande de lo que acepta el servidor.",
  "files.sync.signedOut":
    "El servidor no reconoció tu sesión. Inicia sesión de nuevo para seguir sincronizando.",
  // {name} is the document's internal name.
  "files.sync.keptChanging": "“{name}” seguía cambiando en otro dispositivo mientras este enviaba sus cambios.",

  // ── Plans ─────────────────────────────────────────────────────────────────
  "files.tier.anonymous": "sin cuenta",
  "files.tier.free": "gratis",
  "files.tier.price": "US$10/mes",
  // Layers a photo may have.
  "files.tier.layers": "{limit} por imagen",

  // ── Switching to another photo ────────────────────────────────────────────
  "files.switch.notSaved":
    "No se pudieron guardar las ediciones de la foto anterior ({name}). Siguen en el lienzo: selecciona esa foto para seguir editando o intenta de nuevo.",
  // {name} in the line above, when the photo's own name isn't known.
  "files.switch.currentPhoto": "foto actual",

  // A picture that can't be opened. {width}, {height} and the MP are whole numbers.
  "files.open.tooLarge":
    "La imagen es demasiado grande para abrirla ({width}x{height}, {megapixels} MP). El límite es de {limit} MP.",
  "files.heic.noImage": "No se encontró ninguna imagen en este archivo HEIC",
  "files.heic.noSize": "La imagen HEIC no indica un tamaño que se pueda usar",
  "files.heic.noWorker": "Los archivos HEIC se decodifican en un Web Worker y este navegador no pudo iniciar uno.",

  // The undo readout's tooltip in the status bar. {max} is Settings' history depth.
  "files.undoDepth.full": "Puedes deshacer los {max} pasos completos.",
  "files.undoDepth.all": "Puedes deshacer {max} pasos.",
  "files.undoDepth.some": {
    one: "Puedes deshacer cerca de {count} paso de {max}. Cada paso guarda una copia completa de esta imagen y el espacio para copias es fijo: mientras más grande la imagen, menos caben.",
    other: "Puedes deshacer cerca de {count} pasos de {max}. Cada paso guarda una copia completa de esta imagen y el espacio para copias es fijo: mientras más grande la imagen, menos caben.",
  },
} as const satisfies Overlay<typeof source>;
