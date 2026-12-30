// Toasts from everywhere else in the editor.
import type { Overlay } from "../../t";
import type { toasts as source } from "../en-US/toasts";

export const toasts = {
  // Used by more than one toast
  "toast.tryAgain": "Intentar de nuevo",
  "toast.unknownError": "Error desconocido",
  "toast.checkingPlan": "Verificando tu plan. Intenta de nuevo en un momento.",

  // Adding and opening photos
  "toast.import.openFailed": "No se pudo abrir {name}.",
  "toast.import.switchFailed": "No se pudo abrir {name}. Selecciónala de nuevo para reintentar o elige otra foto.",
  "toast.import.editsNotSaved":
    "Los cambios de la foto actual aún no se guardan, así que no se agregó nada. Termina de escribir el número y agrega las fotos de nuevo.",
  "toast.import.insecurePage":
    "No se pueden guardar imágenes en una página no segura. {origin} no es un contexto seguro, así que el navegador bloquea la API de cifrado que se usa para guardar los originales. Usa https o localhost.",
  "toast.galleryFull.demo": "La galería de la demo admite {max} fotos. Inicia sesión para cargar hasta 24.",
  "toast.galleryFull.free": "Las cuentas gratuitas admiten {max} fotos. Pro (100) llegará pronto.",
  "toast.galleryFull.paid": "La galería tiene un límite de {max} fotos.",

  // Opening .ihorse, .psd and .ora files. {message} is the reason, a sentence.
  "toast.project.opened": "Se abrió {name}",
  "toast.project.openFailed": "No se pudo abrir ese proyecto. {message}",
  "toast.project.layers": { one: "{count} capa", other: "{count} capas" },
  "toast.project.objects": { one: "{count} objeto editable", other: "{count} objetos editables" },
  "toast.project.masks": { one: "{count} máscara", other: "{count} máscaras" },
  "toast.layered.opened": { one: "Se abrió {name}: {count} capa", other: "Se abrió {name}: {count} capas" },
  "toast.ora.openFailed": "No se pudo abrir ese archivo .ora. {message}",
  "toast.psd.openFailed": "No se pudo abrir ese PSD. {message}",
  "toast.psd.openMerged": "Abrir como se ve en Photoshop",
  "toast.psd.mergedOpened": "Se abrió {name} como se ve en Photoshop, en una sola capa.",
  "toast.psd.mergedFailed": "No se pudo abrir la imagen de Photoshop.",
  "toast.psd.mergedFailedWhy": "No se pudo abrir la imagen de Photoshop. {message}",
  "toast.psd.mergedBusy": "No se pudo abrir la imagen de Photoshop. Se estaba cargando otra foto al mismo tiempo.",

  // Saving and exporting layered files. {ext} is ".psd", ".ora"…
  "toast.layered.exported": "Se exportó el archivo {ext}",
  "toast.layered.exportFailed": "No se pudo exportar el archivo {ext}.",
  "toast.layered.drewAnnotations": "El texto y las formas son píxeles en el archivo. Aquí siguen siendo editables.",
  "toast.project.saved": "Se guardó {name}",
  "toast.project.saveFailed": "No se pudo guardar el proyecto.",
  "toast.project.notAllowed": "Image Horse no tiene permiso para cambiar {name}. Guarda el proyecto en otro sitio.",
  "toast.project.fileGone": "No se encuentra {name}. Puede que se haya movido o eliminado.",
  "toast.project.saveAs": "Guardar como…",
  // {list} is made of the three below it.
  "toast.project.privacy": "Este proyecto también incluye {list}. Cualquiera a quien se lo envíes puede ver esto en Image Horse.",
  "toast.project.privacy.hidden": { one: "{count} capa oculta", other: "{count} capas ocultas" },
  "toast.project.privacy.faint": { one: "{count} capa con 0% de opacidad", other: "{count} capas con 0% de opacidad" },
  "toast.project.privacy.masks": {
    one: "{count} máscara (lo que oculta una máscara sigue en el archivo)",
    other: "{count} máscaras (lo que oculta una máscara sigue en el archivo)",
  },

  // Saving, copying and downloading the open photo
  "toast.canvas.saveFailed": "No se pudieron guardar los cambios del lienzo",
  "toast.canvas.savedAsWebp": "Se guardó como WebP, porque un JPEG no puede conservar un fondo transparente.",
  "toast.canvas.keptOriginal": "No se aplicó: el archivo nuevo pesaría {next}, más que los {now} de ahora.",
  "toast.copy.noImage": "No hay ninguna imagen para copiar",
  "toast.copy.done": "Se copió al portapapeles",
  "toast.copy.failed": "No se pudo copiar al portapapeles: {reason}",
  "toast.copy.selectionDone": "Selección copiada al portapapeles",
  "toast.copy.selectionFailed": "No se pudo copiar la selección: {reason}",
  "toast.download.failed": "No se pudo descargar la imagen.",
  "toast.export.photoChanged": "Cambió la foto abierta, así que se cerró Exportar. Elige Exportar de nuevo para exportarla.",
  "toast.export.nothingSelected": "No hay nada seleccionado, así que no se exportó nada.",
  "toast.export.selectionChanged": "Cambió la selección, así que no se exportó nada. Elige Exportar de nuevo.",
  "toast.svg.beyondCrop":
    "Esta imagen no se puede guardar como SVG: tiene más cambios que un recorte (se giró o cambió de proporción).",
  "toast.svg.leftOut": {
    one: "Se omitió {count} SVG: tiene más cambios que un recorte.",
    other: "Se omitieron {count} SVG: tienen más cambios que un recorte.",
  },
  "toast.svg.noneSaved": "No se pudo guardar ningún SVG: todos tienen más cambios que un recorte.",

  // The ZIP export
  "toast.zip.progress": "Agregando al ZIP: {n} de {total}…",
  "toast.zip.packaging": "Creando el ZIP…",
  "toast.zip.packagingPercent": "Creando el ZIP: {percent}%",
  "toast.zip.saved": { one: "Se guardó {count} foto en el ZIP", other: "Se guardaron {count} fotos en el ZIP" },
  "toast.zip.savedSome": {
    one: "En el ZIP: {done} de {total}. No se pudo leer {count}",
    other: "En el ZIP: {done} de {total}. No se pudieron leer {count}",
  },
  "toast.zip.recipe": "Receta: {recipe} · Datos de cámara: {cameraInfo}",
  "toast.zip.gpsRemoved": "Se quitó el GPS; los datos de cámara se conservan",
  "toast.zip.exifRemoved": "Se quitaron EXIF y GPS",
  "toast.zip.failed": "No se pudo crear el ZIP. {reason}",
  "toast.zip.noneRead": "No se pudo leer ninguna de las fotos.",
  "toast.zip.timedOut": "La creación del ZIP tardó demasiado.",

  // Selections
  "toast.selection.previewFailed": "No se pudo mostrar la selección refinada. Se muestra el contorno anterior.",
  "toast.selection.restoreFailed":
    "No se pudo recuperar la vista previa de la selección. Selecciona un área de nuevo para continuar.",
  "toast.selection.refineFailed": "No se pudo refinar la selección. Intenta de nuevo.",
  "toast.selection.cut": "La selección se cortó a una capa nueva",
  "toast.selection.copied": "La selección se copió a una capa nueva",

  // Transform: the eyedropper
  "toast.color.copied": "Se copió {hex}",
  "toast.color.copyFailed": "No se pudo copiar el color.",

  // Batch. In a "Some" message {count} is how many could not be done.
  "toast.batch.logo": { one: "Logo aplicado a {count} imagen", other: "Logo aplicado a {count} imágenes" },
  "toast.batch.logoSome": {
    one: "Logo aplicado a {done} de {total}. No se pudo procesar {count}",
    other: "Logo aplicado a {done} de {total}. No se pudieron procesar {count}",
  },
  "toast.batch.logoFailed": "No se pudo aplicar el logo.",
  "toast.batch.text": { one: "Texto aplicado a {count} imagen", other: "Texto aplicado a {count} imágenes" },
  "toast.batch.textSome": {
    one: "Texto aplicado a {done} de {total}. No se pudo procesar {count}",
    other: "Texto aplicado a {done} de {total}. No se pudieron procesar {count}",
  },
  "toast.batch.textFailed": "No se pudo aplicar el texto.",
  "toast.batch.resize": {
    one: "Se cambió el tamaño de {count} imagen",
    other: "Se cambió el tamaño de {count} imágenes",
  },
  "toast.batch.resizeSome": {
    one: "Se cambió el tamaño de {done} de {total}. No se pudo procesar {count}",
    other: "Se cambió el tamaño de {done} de {total}. No se pudieron procesar {count}",
  },
  // Here {count} is how many were kept.
  "toast.batch.resizeKept": {
    one: "Se cambió el tamaño de {done} de {total}. Sin procesar por error: {failed}. Quedó igual {count}, porque pesaría más",
    other:
      "Se cambió el tamaño de {done} de {total}. Sin procesar por error: {failed}. Quedaron igual {count}, porque pesarían más",
  },
  "toast.batch.resizeStopped": {
    one: "Se detuvo en {done} de {total}. Se cambió el tamaño de {count}.",
    other: "Se detuvo en {done} de {total}. Se cambió el tamaño de {count}.",
  },
  "toast.batch.resizeFailed": "No se pudo cambiar el tamaño de las fotos.",
  "toast.batch.crop": { one: "Se recortó {count} imagen", other: "Se recortaron {count} imágenes" },
  "toast.batch.cropTo": {
    one: "Se recortó {count} imagen a {ratio}",
    other: "Se recortaron {count} imágenes a {ratio}",
  },
  "toast.batch.cropGroups": {
    one: "Se recortó {count} imagen. Principal: {main}. Excepciones: {exceptions}",
    other: "Se recortaron {count} imágenes. Principal: {main}. Excepciones: {exceptions}",
  },
  "toast.batch.cropSome": {
    one: "Recortadas: {done} de {total}. No se pudo procesar {count}",
    other: "Recortadas: {done} de {total}. No se pudieron procesar {count}",
  },
  "toast.batch.cropGroupsSome": {
    one: "Recortadas: {done} de {total}. No se pudo procesar {count}. Principal: {main}. Excepciones: {exceptions}",
    other:
      "Recortadas: {done} de {total}. No se pudieron procesar {count}. Principal: {main}. Excepciones: {exceptions}",
  },
  "toast.batch.cropFailed": "No se pudieron recortar las fotos.",
  "toast.batch.redact": { one: "Se censuró {count} imagen", other: "Se censuraron {count} imágenes" },
  "toast.batch.redactSome": {
    one: "Censuradas: {done} de {total}. No se pudo procesar {count}",
    other: "Censuradas: {done} de {total}. No se pudieron procesar {count}",
  },
  "toast.batch.redactFailed": "No se pudieron censurar las fotos.",
  "toast.batch.stripped": {
    one: "Se quitaron los datos de cámara de {count} foto",
    other: "Se quitaron los datos de cámara de {count} fotos",
  },
  "toast.batch.strippedSome": {
    one: "Se quitaron los datos de cámara de {done}. No se pudo leer {count}",
    other: "Se quitaron los datos de cámara de {done}. No se pudieron leer {count}",
  },
  "toast.batch.renamed": {
    one: "Se cambió el nombre de {count} imagen",
    other: "Se cambió el nombre de {count} imágenes",
  },
  "toast.batch.scanFailed": "No se pudieron analizar las imágenes.",

  // Copy look and Paste look
  "toast.look.noPhoto": "Abre una foto para copiar su estilo.",
  "toast.look.nothingToCopy": "Esta foto no tiene ajustes, preajuste ni niveles para copiar.",
  "toast.look.copied": "Se copió el estilo de {name}: {kinds}.",
  "toast.look.paste": { one: "Estilo pegado en {count} imagen", other: "Estilo pegado en {count} imágenes" },
  "toast.look.pasteSome": {
    one: "Estilo pegado en {done} de {total}. No se pudo procesar {count}",
    other: "Estilo pegado en {done} de {total}. No se pudieron procesar {count}",
  },
  "toast.look.pasteFailed": "No se pudo pegar el estilo.",

  // Find duplicates
  "toast.duplicates.ticked": {
    one: "Se marcó {count} foto parecida. Para quitarla, usa Eliminar ({count}).",
    other: "Se marcaron {count} fotos parecidas. Para quitarlas, usa Eliminar ({count}).",
  },

  // AI, OCR and Generate Image
  "toast.ai.otherPhoto": "Ese resultado de IA era para otra foto, así que no se aplicó. Abre esa foto e intenta de nuevo.",
  "toast.ai.needsPaid": "Para usar Quitar fondo y Quitar objeto, inicia sesión con un plan de pago.",
  "toast.ai.onlineOff":
    "Las funciones en línea están desactivadas. Actívalas en Configuración para enviar la imagen al servidor de IA.",
  "toast.ocr.needsPaid": "Para usar OCR, inicia sesión con un plan de pago.",
  "toast.ocr.onlineOff":
    "Las funciones en línea están desactivadas. Actívalas en Configuración para enviar la imagen al servidor de OCR.",
  "toast.ocr.editorLoading": "El editor aún se está cargando. Intenta de nuevo en un momento.",
  "toast.generate.needsPaid": "Generar imagen necesita un plan de pago.",
  "toast.generate.needsSignIn": "Para usar Generar imagen, inicia sesión con un plan de pago.",
  "toast.generate.tooManyReferences": "Máximo {max} imágenes de referencia.",
  "toast.generate.notAnImage": "{name} no es una imagen.",
  "toast.generate.tooLarge": "{name} pesa más de {mb} MB.",

  // Phone: pairing, the Inbox and the phone editor
  "toast.pair.linkCopied": "Enlace copiado. Ábrelo en tu teléfono.",
  "toast.pair.linkCopyFailed": "No se pudo copiar el enlace. Mejor escanea el código.",
  "toast.pair.nothingSent": "No se envió nada. {name}: {reason}.",
  "toast.inbox.waiting": {
    one: "Hay {count} foto de tu teléfono en espera.",
    other: "Hay {count} fotos de tu teléfono en espera.",
  },
  "toast.inbox.open": "Abrir bandeja",
  "toast.mobile.fileMissing": "No se encontró el archivo de esta imagen",
  "toast.mobile.saveFailed": "No se pudo guardar esta imagen",

  // Links
  "toast.link.copied": "Enlace copiado",
  "toast.link.copyBlocked": "Copia este enlace: se bloqueó el acceso al portapapeles",
  "toast.link.shareCopied": "Enlace copiado al portapapeles",

  // The one offer to install the editor as an app
  "toast.install.offer": "¿Instalar Image Horse como aplicación?",
  "toast.install.yes": "Instalar",
  "toast.install.notNow": "Ahora no",

  // Voice
  "toast.voice.notReady": "El reconocimiento de voz en el dispositivo no está listo",
  "toast.voice.notReady.body":
    "Configúralo de nuevo, o elige “Lo que elija el navegador” en Configuración › Seguridad para usar el servicio de voz de tu navegador.",
  "toast.voice.notReady.setUp": "Configurar",
  "toast.voice.onlineNote": "Los comandos de voz usan el servicio de voz de tu navegador",
  "toast.voice.onlineNote.body":
    "Para convertir la voz en texto, Chrome envía a Google el audio de lo que dices y Edge lo envía a Microsoft. Safari puede hacerlo en tu dispositivo o enviarlo a Apple. Solo se envía el comando que dices; tus fotos nunca salen de la pestaña.",
  "toast.voice.unsupported": "Este navegador no admite comandos de voz",
  "toast.voice.unsupported.orType": "Prueba con Chrome, Edge o Safari, o escribe el comando en el campo.",
  "toast.voice.unsupported.body": "Prueba con Chrome, Edge o Safari.",
  "toast.voice.micBlocked": "Micrófono bloqueado",
  "toast.voice.micBlocked.body":
    "Permite el micrófono desde el ícono de candado en la barra de direcciones y presiona el micrófono otra vez.",
  "toast.voice.historyCopied": "Se copió. Pégalo en un reporte de error",
  "toast.voice.historyCopyFailed": "No se pudo copiar. Selecciona la lista",
  "toast.voice.diagnosticsCopied": "Se copió. Las palabras se cuentan, no se incluyen",
  "toast.voice.diagnosticsCopyFailed": "No se pudo copiar",
} as const satisfies Overlay<typeof source>;
