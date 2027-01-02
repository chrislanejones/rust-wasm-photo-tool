// Text, AI, Presets, Effects, Levels and Resize panels, and every Batch panel.
import type { Overlay } from "../../t";
import type { text as source } from "../en-US/text";

export const text = {
  // File sizes and the file-savings line. KB and MB are 1,000-based; `size` and
  // `number` arrive formatted.
  // The short form, on badges and in the status bar.
  "size.b": "{size} B",
  "size.gb": "{size} GB",
  "size.bytes": { one: "{size} byte", other: "{size} bytes" },
  "size.kb": "{size} KB",
  "size.mb": "{size} MB",
  "savings.images": { one: "{number} imagen", other: "{number} imágenes" },
  "savings.same": "mismo tamaño",
  "savings.larger": "aumento del {percent}%",
  "savings.smaller": "reducción del {percent}%",
  "savings.smallerUnder": "reducción de menos del {percent}%",
  "savings.smallerOver": "reducción de más del {percent}%",
  "savings.overLimit": { one: "{number} pasa su límite", other: "{number} pasan su límite" },
  // `list` is the next three, joined by commas.
  "savings.leftOut": "Sin contar: {list}",
  "savings.failed": { one: "{number} con error", other: "{number} con error" },
  "savings.notProcessed": { one: "{number} sin procesar", other: "{number} sin procesar" },
  "savings.unknownSize": { one: "{number} sin tamaño guardado", other: "{number} sin tamaño guardado" },

  // How much the selection covers. MP is megapixels.
  "coverage.readout": "Selección: {percent}% · {area}",
  "coverage.megapixels": "{megapixels} MP",
  "coverage.pixels": { one: "{pixels} px", other: "{pixels} px" },

  // Select: how the gesture works, for the modes with no setting.
  "selectHint.lasso":
    "Haz clic para poner puntos; la línea sigue el borde entre ellos. Doble clic cierra, Esc cancela.",
  "selectHint.ellipse":
    "Presiona, arrastra y suelta: la elipse llena el recuadro que arrastras. Un solo clic no selecciona nada.",
  "selectHint.rectangle":
    "Presiona, arrastra y suelta para dibujar el rectángulo. Un solo clic no selecciona nada.",

  // Create › Select objects.
  "selectObjects.title": "Seleccionar objetos",
  "selectObjects.count": { one: "{count} seleccionado", other: "{count} seleccionados" },
  "selectObjects.info":
    "Haz clic en una forma, flecha, marcador o texto para elegirlo. Mayús + clic agrega o quita uno, y un recuadro arrastrado en un área vacía del lienzo elige todo lo que quede completo dentro. Ctrl+A los elige todos. Después arrastra para moverlos juntos, o usa la barra del lienzo para alinear, distribuir o eliminar.",

  // Why a panel's action is off, in the canvas right-click menu.
  "panelAction.working": "Procesando…",
  "panelAction.noImage": "Sin imagen",

  // The Text tool: its modes, then the panel from the top.
  "textTool.mode.text": "Texto",
  "textTool.mode.text.info": "Fuente, grosor y color del texto.",
  "textTool.mode.background": "Fondo",
  "textTool.mode.background.info":
    "Un relleno detrás del texto (recuadro simple o globo de diálogo, con margen interior y esquinas), además de un trazo alrededor de las letras y una sombra.",
  "textTool.mode.ocr": "OCR",
  "textTool.mode.ocr.info": "Lee el texto de la foto con Replicate: extráelo y cópialo.",
  "textTool.mode.stamps": "Sellos",
  "textTool.mode.stamps.info":
    "Elige un sello o escribe cualquier palabra y haz clic en la foto para colocarlo. Un sello es un texto: haz clic para reescribirlo, arrástralo para moverlo o gíralo con su control.",
  "textTool.color": "Color del texto",
  "textTool.fontSize": "Tamaño de fuente",
  "textTool.fontFamily": "Fuente",
  "textTool.fontFamily.info":
    "El motor dibuja el texto, no el navegador. Estas fuentes vienen con la app y se entregan al motor como archivos, así que lo que escribes es lo que queda: la vista previa, el recuadro y los píxeles exportados usan la misma fuente. No se descarga nada de Google.",
  "textTool.fontWeight": "Grosor de fuente",
  "textTool.fontWeight.normal": "Normal",
  "textTool.fontWeight.bold": "Negrita",
  "textTool.bg": "Fondo",
  "textTool.bg.info":
    "Un relleno detrás del texto: un recuadro simple o un globo de diálogo, con su propio color, margen interior, esquinas y opacidad.",
  "textTool.bg.style": "Estilo",
  "textTool.bg.none": "Ninguno",
  // BG is short for background: a plain box behind the text.
  "textTool.bg.rect": "Recuadro",
  "textTool.bg.bubble": "Globo",
  "textTool.bg.color": "Color de fondo",
  "textTool.bg.padding": "Margen interior",
  "textTool.bg.tail": "Dirección de la punta",
  "textTool.bg.opacity": "Opacidad",
  "textTool.bg.opacity.name": "Opacidad del fondo",
  "textTool.border": "Borde",
  "textTool.border.color": "Color del borde",
  "textTool.border.opacity": "Opacidad del borde",
  "textTool.stroke": "Trazo",
  "textTool.stroke.off": "No",
  "textTool.stroke.info":
    "Un contorno alrededor de las letras. Se dibuja por fuera, así que un trazo grueso nunca las adelgaza.",
  "textTool.stroke.width": "Grosor del trazo",
  "textTool.stroke.color": "Color del trazo",
  "textTool.stroke.opacity": "Opacidad del trazo",
  "textTool.shadow": "Sombra",
  "textTool.shadow.info":
    "Una sombra suave del recuadro, del texto o de ambos, con su propio color, opacidad, desplazamiento y desenfoque.",
  "textTool.shadow.from": "Sombra de",
  "textTool.shadow.off": "No",
  "textTool.shadow.box": "Recuadro",
  "textTool.shadow.text": "Texto",
  "textTool.shadow.both": "Ambos",
  "textTool.shadow.color": "Color de la sombra",
  "textTool.shadow.opacity": "Opacidad de la sombra",
  "textTool.shadow.offsetX": "Desplazamiento X",
  "textTool.shadow.offsetY": "Desplazamiento Y",
  "textTool.shadow.blur": "Desenfoque",
  "textTool.ocr.offline": "OCR envía la imagen a un servidor para leer el texto.",
  "textTool.ocr.uploading": "Subiendo…",
  "textTool.ocr.reading": "Leyendo texto…",
  "textTool.ocr.extract": "Extraer texto",
  "textTool.ocr.extract.title": "Leer el texto de la imagen (Pro)",
  "textTool.ocr.result": "Texto extraído",
  "textTool.ocr.copy": "Copiar",
  "textTool.ocr.copied": "Copiado",
  "textTool.ocr.copied.said": "Se copió al portapapeles",
  "textTool.ocr.none": "No se encontró texto.",
  "textTool.inBox": "Texto en el recuadro",
  "textTool.inBox.info":
    "Dónde va el texto dentro de su recuadro. Izquierda, centro o derecha alinea las líneas; arriba, en medio o abajo se nota en un recuadro más alto que el texto.",
  "textTool.inBox.topLeft": "Arriba a la izquierda",
  "textTool.inBox.topCenter": "Arriba al centro",
  "textTool.inBox.topRight": "Arriba a la derecha",
  "textTool.inBox.middleLeft": "En medio a la izquierda",
  "textTool.inBox.center": "Centro",
  "textTool.inBox.middleRight": "En medio a la derecha",
  "textTool.inBox.bottomLeft": "Abajo a la izquierda",
  "textTool.inBox.bottomCenter": "Abajo al centro",
  "textTool.inBox.bottomRight": "Abajo a la derecha",
  "textTool.placement": "Posición",
  "textTool.placement.info":
    "También sirven las teclas 1-9 del teclado numérico, en la misma disposición que la cuadrícula.",
  "textTool.placement.selectFirst": "Selecciona un texto para colocarlo en el lienzo.",

  // The Eraser, the Magic Eraser and Enhance › AI (one panel).
  "aiTool.eraser": "Borrador",
  "aiTool.eraser.info":
    "Arrastra en el lienzo para dejar transparente la capa activa y mostrar lo que hay debajo. Con menos opacidad se borra poco a poco. Estabilizador de trazo suaviza los trazos temblorosos. Funciona en tu dispositivo, gratis y sin iniciar sesión.",
  "aiTool.eraser.size": "Tamaño del borrador",
  "aiTool.opacity": "Opacidad",
  "aiTool.hardness": "Dureza",
  "aiTool.brushSize": "Tamaño del pincel",
  "aiTool.magic": "Borrador mágico",
  "aiTool.magic.info":
    "Pinta sobre todo el objeto que quieres quitar y suelta: se selecciona y se rellena con el resto de la foto en un solo trazo, en tu dispositivo y sin iniciar sesión. Cúbrelo completo: si dejas una parte, el relleno puede reconstruir el objeto con lo que quedó. Un trazo a lo largo de casi todo el borde de la foto se toma como fondo y queda blanco.",
  "aiTool.magic.soon.info":
    "Quita objetos en tu dispositivo (PatchMatch), gratis y sin iniciar sesión. Próximamente.",
  "aiTool.magic.soon": "Próximamente",
  "aiTool.title": "IA",
  "aiTool.info":
    "Funciona en Replicate, así que necesitas iniciar sesión y un plan de pago. Quitar fondo recorta el sujeto; con Quitar objeto pintas en el lienzo lo que sobra y el modelo rellena el espacio.",
  "aiTool.removeBackground": "Quitar fondo",
  "aiTool.removeBackground.title": "Quitar el fondo (Pro)",
  "aiTool.removeBackground.done": "Se quitó el fondo y se aplicó al lienzo.",
  "aiTool.removeObject": "Quitar objeto",
  "aiTool.removeObject.title": "Quitar un objeto (Pro)",
  "aiTool.removeObject.done": "Se quitó el objeto y se aplicó al lienzo.",
  "aiTool.uploading": "Subiendo…",
  "aiTool.removing": "Quitando…",
  "aiTool.retry": "Intentar de nuevo",
  "aiTool.mask": "Máscara de Quitar objeto",
  "aiTool.mask.help":
    "<lead>Quitar objeto · </lead>Pinta sobre el objeto en el lienzo y elige Quitar objeto. Presiona <key>Esc</key> para cancelar.",
  "aiTool.mask.locked": "Bloqueado mientras se quita el objeto.",
  "aiTool.mask.undo": "Deshacer trazo",
  "aiTool.mask.undo.title": "Deshacer el último trazo del pincel",
  "aiTool.mask.clear": "Borrar máscara",
  "aiTool.mask.clear.title": "Borrar toda la máscara",
  "aiTool.mask.hide": "Ocultar máscara",
  "aiTool.mask.cancel": "Cancelar",

  // Enhance › Adjustments.
  "adjustments.title": "Ajustes",
  "adjustments.info":
    "La foto cambia mientras arrastras, y cada vez que sueltas es un paso para deshacer. Arrastra un valor hacia los lados o haz clic para escribirlo; Intro o salir del campo lo aplica, Esc lo devuelve. El ↺ de cada deslizador restablece solo ese; Restablecer los devuelve todos. Automático define Brillo, Contraste, Sombras y Luces según el histograma de la foto, en un solo paso.",
  "adjustments.brightness": "Brillo",
  "adjustments.brightness.info": "Más claro o más oscuro, igual en todos los tonos.",
  "adjustments.contrast": "Contraste",
  "adjustments.contrast.info": "100 es la foto como está. Más alto separa los oscuros de los claros.",
  "adjustments.saturation": "Saturación",
  "adjustments.saturation.info": "100 es la foto como está. 0 es blanco y negro.",
  "adjustments.shadows": "Sombras",
  "adjustments.shadows.info": "Aclara u oscurece solo los tonos oscuros.",
  "adjustments.highlights": "Luces",
  "adjustments.highlights.info": "Recupera o aclara solo los tonos claros.",
  "adjustments.blur": "Desenfoque",
  "adjustments.blur.info": "Suaviza toda la foto.",
  "adjustments.sharpen": "Enfoque",
  "adjustments.sharpen.info": "Hace más nítidos los bordes en toda la foto.",
  "adjustments.reset": "Restablecer",
  "adjustments.auto": "Automático",
  "adjustments.menu.reset": "Restablecer ajustes",
  "adjustments.menu.nothing": "No hay nada que restablecer",

  // Enhance › Levels.
  "levels.title": "Niveles",
  "levels.info":
    "Arrastra Punto negro y Punto blanco hacia adentro para fijar los tonos más oscuros y más claros, y Medios tonos para aclarar u oscurecer lo que queda en medio. La foto cambia mientras arrastras. Aplicar lo convierte en un paso para deshacer; si sales del panel sin aplicar, la foto vuelve a como estaba.",
  "levels.black": "Punto negro",
  "levels.black.info": "Todo lo que sea así de oscuro o más queda negro.",
  "levels.midtones": "Medios tonos",
  "levels.midtones.info": "Por encima de 1.00 aclara los tonos entre el negro y el blanco; por debajo de 1.00 los oscurece.",
  "levels.white": "Punto blanco",
  "levels.white.info": "Todo lo que sea así de claro o más queda blanco.",
  "levels.reset": "Restablecer",
  "levels.apply": "Aplicar",
  "levels.menu.apply": "Aplicar niveles",
  "levels.menu.reset": "Restablecer niveles",
  "levels.menu.unchanged": "Los niveles no han cambiado",

  // Enhance › Presets: ready-made looks, each a short name on a tile.
  "presets.title": "Preajustes",
  "presets.info":
    "Pasa el cursor sobre un preajuste para verlo en tu foto; haz clic para conservarlo. Cada uno es un solo paso para deshacer, y se acumulan si aplicas más de uno.",
  "presets.enhance": "Realce",
  "presets.enhance.info": "Sube un poco el contraste y abre las sombras",
  "presets.vivid": "Intenso",
  "presets.vivid.info": "Sube mucho el contraste y el color",
  "presets.fade": "Desvaído",
  "presets.fade.info": "Baja el contraste para un aspecto suave y mate",
  "presets.dark": "Oscuro",
  "presets.dark.info": "Oscurece las sombras y mantiene las luces",
  "presets.warm": "Cálido",
  "presets.warm.info": "Más brillo y saturación, con luces más suaves",
  "presets.cool": "Frío",
  "presets.cool.info": "Baja el color para una imagen más limpia y fría",
  "presets.mono": "Gris",
  "presets.mono.info": "Blanco y negro, con los tonos como estaban",
  "presets.noir": "Noir",
  "presets.noir.info": "Blanco y negro con mucho contraste y negros profundos",
  "presets.airy": "Luminoso",
  "presets.airy.info": "Abre la imagen, clara y ligera",
  "presets.moody": "Dramático",
  "presets.moody.info": "Oscuro y saturado, con las sombras cerradas",
  "presets.recover": "Recuperar",
  "presets.recover.info": "Recupera detalle en un cielo quemado",
  "presets.lift": "Aclarar",
  "presets.lift.info": "Abre las sombras profundas de una foto oscura o a contraluz",
  "presets.apply": "Aplicar {preset}: {info}",
  "presets.status.applied": "Se aplicó {preset}. {shortcut} lo deshace.",
  "presets.status.previewing": "Vista previa de {preset}. Haz clic para conservarlo.",
  "presets.status.ready": "Pasa el cursor sobre un preajuste para probarlo en tu foto.",
  "presets.status.noPhoto": "Carga una foto para usar preajustes.",

  // Enhance › Resize & Compress.
  "resize.title": "Tamaño y compresión",
  "resize.info":
    "Ancho y alto son el nuevo tamaño en píxeles; el candado conserva la proporción de la foto y Escala cambia los dos lados por porcentaje. La calidad es relativa a la que la foto tiene guardada ahora: más baja pesa menos. No se guarda nada, ni aparece nada en Historial, hasta que presionas Aplicar. Cambiar tamaño y Comprimir imagen son distintos: cada uno se aplica al instante, como Comprimir imagen en la galería. En Remuestreo está el método; en una ventana alta, los valores rápidos aparecen sobre Escala y Calidad.",
  "resize.scale": "Escala",
  "resize.quality": "Calidad",
  "resize.quality.info":
    "Más baja pesa menos. Es relativa a la calidad que la foto tiene guardada ahora. Escribe cualquier valor de 10 a 100 en el campo.",
  // The two ways to see the quick values, in a tall window.
  "resize.view": "Valores rápidos",
  "resize.view.sliders": "Deslizadores",
  "resize.view.grid": "Cuadrícula",
  "resize.grid": "Escala y calidad",
  // One cell, as a screen reader says it.
  "resize.grid.cell": "Escala del {scale} por ciento, calidad {quality}, {width} por {height} píxeles",
  // One short line under the grid.
  "resize.grid.readout": "{dimensions} · Calidad {quality}%",
  "resize.grid.weight.title": "Lo que guardaría Aplicar, en el formato de esta foto ({format})",
  "resize.resampling": "Remuestreo",
  "resize.resampling.info":
    "El método define cómo se recalculan los píxeles al cambiar el tamaño: Lanczos3 es el más nítido, Catmull-Rom es un poco más suave y rápido, Más cercano conserva los bordes duros para pixel art. Por sí solo no cambia nada: es lo que usará el próximo cambio de tamaño.",
  "resize.method": "Método",
  "resize.method.nearest": "Más cercano",
  "resize.method.lanczos3.info": "El más nítido. El mejor para reducir y el predeterminado.",
  "resize.method.catmullRom.info": "Un poco más suave que Lanczos3 y algo más rápido.",
  "resize.method.nearest.info": "Bordes de píxel duros. Para pixel art y colores planos.",
  "resize.format": "Vista previa del formato",
  "resize.format.info":
    "Es una vista previa, no una conversión: la línea de abajo muestra cuánto pesaría la foto exportada en este formato. Aplicar conserva el formato propio de la foto. WebP y AVIF son los más ligeros para fotos, JPEG funciona en todas partes, PNG no pierde calidad y es el más pesado. La ventana Exportar se abre con el formato que elijas aquí.",
  "resize.format.exportAs": "Exportar como {format}: unos {size}",
  "resize.format.noAvif": "Este navegador no puede crear AVIF: se guardaría como PNG.",
  // The two meters. Weight is the file's size against Google's limit.
  "resize.weight": "Peso de la imagen",
  // `limit` is a size, or `limitRule` while the photo's own limit is not known.
  "resize.weight.info":
    "Lo que guardaría Aplicar: esta foto en su propio formato, con el tamaño y la calidad de arriba, medido al codificarla (\"≈\" mientras se mide; un PNG con Calidad menor que 100 espera la medición, porque el ahorro de usar menos colores depende de la imagen). La revisión de imágenes de Google permite {limit} para {dimensions}; si se pasa, PageSpeed la incluye en \"Improve image delivery\". La barra compara ese peso con el límite.",
  "resize.weight.limitRule": "un byte por cada seis píxeles más 4 KB",
  "resize.weight.pass": "{size} / {limit} · Bien",
  "resize.weight.over": "{size} / {limit} · Se pasa",
  "resize.weight.pass.said": "Peso de la imagen: {percent}% del límite de Google, bien",
  "resize.weight.over.said": "Peso de la imagen: {percent}% del límite de Google, se pasa",
  "resize.weight.title": "Peso de la imagen frente al límite de Google",
  // Read with its value: "Than upload: 40% smaller".
  "resize.upload": "Frente al original",
  "resize.upload.info":
    "Cuánto más ligero (o pesado) es el archivo de la vista previa que la foto que subiste. La barra es el ahorro: llena significaría que no queda nada. Verde desde un 50% de ahorro, ámbar si es menos, rojo si el archivo no se reduce. Un lienzo nuevo nunca se subió, así que no tiene con qué compararse.",
  "resize.upload.smaller": "{percent}% menos",
  "resize.upload.bigger": "{percent}% más",
  "resize.upload.smaller.said": "{percent}% menos que el archivo subido",
  "resize.upload.bigger.said": "{percent}% más que el archivo subido",
  "resize.upload.smaller.title": "Ahorro frente al archivo subido",
  "resize.upload.bigger.title": "Aumento frente al archivo subido",
  "resize.quick": "Acciones rápidas, se aplican al instante",
  "resize.quick.resize": "Cambiar tamaño",
  "resize.quick.resize.title": "Cambiar tamaño: hasta {px} px por lado, se aplica al instante",
  "resize.quick.resize.fits": "Ya mide {px} px o menos",
  "resize.quick.compress": "Comprimir imagen",
  "resize.quick.compress.title":
    "Comprimir imagen: tamaño y calidad dentro del límite de Google, se aplica al instante",
  "resize.apply": "Aplicar",
  "resize.apply.resize": "Aplicar tamaño",
  "resize.apply.compression": "Aplicar compresión",
  "resize.apply.both": "Aplicar tamaño y compresión",
  "resize.apply.nothing": "Primero cambia el tamaño o la calidad.",
  "resize.apply.resize.info": "Solo cambia el tamaño. Se guarda con el formato y la calidad de esta foto.",
  "resize.apply.compression.info": "Vuelve a guardar con la calidad elegida, en el formato de esta foto.",
  "resize.apply.both.info":
    "Cambia el tamaño y vuelve a guardar con la calidad elegida, en el formato de esta foto.",

  // Batch: what every tool there shares. Main is every photo except the ones
  // ticked in the gallery, which are the Exceptions.
  "batch.groups": "Qué fotos",
  "batch.main": "Principal",
  "batch.exceptions": "Excepciones",
  "batch.groups.empty": "Marca fotos en la galería para convertirlas en excepciones.",
  "batch.processing": "Procesando {done}/{total}…",
  "batch.applied": { one: "✓ Se aplicó a {count} imagen", other: "✓ Se aplicó a {count} imágenes" },
  "batch.error": "Algo salió mal.",
  "batch.opacity": "Opacidad",
  "batch.margin": "Margen",
  "batch.margin.centered": "Al centro: sin margen.",
  "batch.placement": "Posición",
  // A width slider whose left end changes nothing: Keep the photo's own width.
  "batch.width.keep": "Original",
  "batch.width.keep.label": "{label} · Original",
  // Why one photo was skipped or failed, in the results.
  "batch.note.svg": "SVG: se conserva como vector",
  "batch.note.unreadable": "no se pudo leer el archivo guardado",
  "batch.note.failed": "error",
  "batch.preview": "Vista previa",
  "batch.preview.names": "Nombres propuestos",
  // Said by a screen reader between the old name and the new one.
  "batch.preview.becomes": "pasa a ser",
  "batch.preview.empty": "No hay imágenes.",
  "batch.preview.all": "Mostrar las {total} ({more} más)",
  "batch.preview.fewer": "Mostrar menos",

  // Batch › Logo.
  "batch.logo.title": "Logo",
  "batch.logo.info":
    "Elige la imagen de un logo, su posición y su tamaño, y aplícalo a todas las fotos del grupo que se muestra. Si lo aplicas de nuevo, reemplaza el logo en vez de agregar otro. En la foto abierta es un paso para deshacer; en las demás se reemplaza el archivo guardado.",
  "batch.logo.pick": "Elegir la imagen de un logo",
  "batch.logo.drop": "Suelta un logo o haz clic para elegirlo",
  "batch.logo.alt": "vista previa del logo",
  "batch.logo.replace": "Reemplazar",
  "batch.logo.remove": "Quitar logo",
  "batch.logo.size": "Tamaño del logo",
  "batch.logo.size.info":
    "Un porcentaje del ancho de cada foto, para que el logo se vea igual de grande en todas. El deslizador pasa por 5, 15, 25 y 40%; escribe cualquier valor en el campo.",
  "batch.logo.placement.info": "En qué esquina (o en el centro) de cada foto se pone el logo.",
  "batch.logo.pickFirst": "Primero elige un logo.",
  "batch.logo.applyAll": "Aplicar logo a todas las imágenes",
  "batch.logo.apply": { one: "Aplicar logo a {count} imagen", other: "Aplicar logo a {count} imágenes" },
  "batch.logo.notImage": "Elige un archivo de imagen (PNG, JPG, WebP, SVG).",
  "batch.logo.unreadable": "No se pudo leer ese archivo",

  // Batch › Text.
  "batch.text.title": "Texto",
  "batch.text.info":
    "Lo dibuja el motor, no el navegador. La fuente y el grosor de abajo son los que quedan en todas las fotos del grupo que se muestra. Si lo aplicas de nuevo, reemplaza el texto en vez de agregar otra línea. En la foto abierta es un paso para deshacer; en las demás se reemplaza el archivo guardado.",
  "batch.text.field": "Texto superpuesto",
  "batch.text.placeholder": "Escribe el texto…",
  "batch.text.fontSize": "Tamaño de fuente",
  "batch.text.fontFamily": "Fuente",
  "batch.text.fontFamily.name": "Fuente",
  "batch.text.fontFamily.default": "Predeterminada",
  "batch.text.fontFamily.bold": "{font} · Negrita",
  "batch.text.fontWeight": "Grosor de fuente",
  "batch.text.fontWeight.normal": "Normal",
  "batch.text.fontWeight.bold": "Negrita",
  "batch.text.color": "Color",
  "batch.text.bg": "Fondo",
  "batch.text.bg.info":
    "Un recuadro sólido detrás del texto. El margen interior lo agranda hacia afuera sin mover el texto.",
  "batch.text.bg.on": "Sí · {percent}%",
  "batch.text.bg.box": "Recuadro",
  "batch.text.bg.none": "Ninguno",
  "batch.text.bg.background": "Fondo",
  "batch.text.bg.color": "Color de fondo",
  "batch.text.bg.padding": "Margen interior",
  "batch.text.placement.info": "En qué esquina (o en el centro) de cada foto se pone el texto.",
  "batch.text.typeFirst": "Primero escribe el texto.",
  "batch.text.applyAll": "Aplicar texto a todas las imágenes",
  "batch.text.apply": { one: "Aplicar texto a {count} imagen", other: "Aplicar texto a {count} imágenes" },

  // Batch › Crop. `ratio` is a shape such as 4:5; `size` is 1080×1350.
  "batch.crop.title": "Recortar",
  "batch.crop.info":
    "Todas las fotos se recortan con la misma proporción, para que las de un carrusel queden parejas. ¿Necesitas que algunas sean distintas? Márcalas en la galería (o con “Excepción” en el lienzo) y dale a Excepciones su propio recorte. Arrastra en la vista previa para encuadrar; al soltar, el resto del grupo te sigue. Mantén presionada Mayús para soltar la proporción. Intro las recorta todas, Principal y Excepciones, de una sola vez.",
  "batch.crop.ratio": "Proporción",
  "batch.crop.ratio.custom": "Personalizada {ratio}, hecha al arrastrar con Mayús. Elige una proporción para volver.",
  "batch.crop.output": "Ancho final",
  "batch.crop.output.info":
    "1080 es el estándar para carruseles (1080×1080, 1080×1350). Original deja cada recorte con su propia resolución: misma proporción, aunque los tamaños pueden variar.",
  "batch.crop.width": "Ancho",
  "batch.crop.note.everyKeeps": {
    one: "Cada foto conserva su propia resolución en {ratio}.",
    other: "Cada foto conserva su propia resolución en {ratio}.",
  },
  "batch.crop.note.everySize": "Todas las fotos quedan en {size}.",
  "batch.crop.note.groupKeeps": {
    one: "Esta foto conserva su propia resolución en {ratio}.",
    other: "Estas {count} conservan su propia resolución en {ratio}.",
  },
  "batch.crop.note.groupSize": {
    one: "Esta foto queda en {size}.",
    other: "Estas {count} quedan en {size}.",
  },
  // Which part of the photo to keep.
  "batch.crop.anchor": "Conservar",
  "batch.crop.anchor.info":
    "Qué parte de cada foto se conserva: Centro recorta parejo, Arriba conserva la parte superior de una foto alta. Al elegir una se restablecen los encuadres que hayas arrastrado.",
  "batch.crop.framed": {
    one: "{count} de {total} con encuadre manual",
    other: "{count} de {total} con encuadre manual",
  },
  "batch.crop.framed.rest": {
    one: "{count} de {total} con encuadre manual · las demás siguen el último encuadre",
    other: "{count} de {total} con encuadre manual · las demás siguen el último encuadre",
  },
  "batch.crop.framed.reset": "Restablecer este encuadre",
  // Beside the button: what each group comes out as. `groups` is one or two of
  // the four below, joined by a comma.
  "batch.crop.out": "{groups}.",
  "batch.crop.out.main": "Principal {ratio} {size}",
  "batch.crop.out.mainKeep": "Principal {ratio} a su propio tamaño",
  "batch.crop.out.exceptions": "Excepciones {ratio} {size}",
  "batch.crop.out.exceptionsKeep": "Excepciones {ratio} a su propio tamaño",
  "batch.crop.applyAll": "Recortar todas las imágenes a {ratio}",
  // "Crop 3 to 1:1 · 2 to 4:5": `groups` is one `applyGroup` per group.
  "batch.crop.applyGroups": "Recortar {groups}",
  "batch.crop.applyGroup": "{photos} a {ratio}",
  "batch.crop.done": { one: "✓ Se recortó {count} imagen", other: "✓ Se recortaron {count} imágenes" },

  // Batch › Resize & Compress.
  "batch.resize.title": "Tamaño y compresión",
  "batch.resize.info":
    "Todas las fotos a la vez, desde su original guardado en tamaño completo. Una foto que ya es más angosta que el tamaño lo conserva y solo se vuelve a codificar. “Menos de” prueba niveles de calidad en cada foto y se queda con el mejor que quepa; si no lo logra, te avisa. Nunca se guarda un resultado más pesado que el archivo actual. Aquí, Formato es lo que se guarda, no una vista previa. Marca fotos en la galería para darles sus propios ajustes como Excepciones; Principal y Excepciones se procesan de una sola vez.",
  "batch.resize.fit": "Medida",
  "batch.resize.fit.width": "Ancho",
  "batch.resize.fit.long": "Lado largo",
  "batch.resize.size": "Tamaño",
  "batch.resize.size.name": "Tamaño final",
  "batch.resize.format": "Formato",
  "batch.resize.format.keep": "Igual",
  "batch.resize.quality": "Calidad",
  "batch.resize.under": "Menos de (KB, opcional)",
  "batch.resize.under.none": "Libre",
  // `look` is what the photos become: "1600 WEBP", "2048 long edge", "same size JPEG".
  "batch.resize.applyAll": "Cambiar todas las imágenes: {look}",
  "batch.resize.applyGroups": "Cambiar {groups}",
  "batch.resize.applyGroup": "{photos}: {look}",
  "batch.resize.look.same": "mismo tamaño",
  "batch.resize.look.long": "{px} lado largo",
  "batch.resize.look.format": "{size} {format}",
  "batch.resize.running": "Cambiando tamaño: {photo} de {total}…",
  "batch.resize.stop": "Detener después de esta foto",
  "batch.resize.results": "Resultados del cambio de tamaño",
  "batch.resize.stopped": "Se detuvo en {done} de {total}",
  "batch.resize.count.resized": { one: "{count} cambiada", other: "{count} cambiadas" },
  "batch.resize.count.kept": { one: "{count} igual (pesaría más)", other: "{count} iguales (pesarían más)" },
  "batch.resize.count.skipped": { one: "{count} omitida", other: "{count} omitidas" },
  "batch.resize.count.failed": { one: "{count} con error", other: "{count} con error" },
  "batch.resize.row.resized": "cambiada",
  "batch.resize.row.kept": "igual, {size}",
  "batch.resize.row.skipped": "omitida",
  "batch.resize.row.failed": "error",
  "batch.resize.note.kept": "pesaría más; se conservó el original",
  "batch.resize.note.keptOver": "pesaría más; se conservó el original, de más de {limit} KB",
  "batch.resize.note.missed": "no se pudo llegar a {limit} KB",
  "batch.resize.note.workingSize": "abierta a tamaño de trabajo ({size}); cambia de foto e intenta de nuevo",
  "batch.resize.savings": "<label>Ahorro en archivos: </label>{savings}",
  "batch.resize.savings.none": "<label>Ahorro en archivos: </label>nada que contar",

  // Batch › Redact: boxes that hide part of every photo.
  "batch.redact.title": "Censurar",
  "batch.redact.info":
    "Arrastra recuadros en la foto sobre lo que no debe verse, como un correo en una barra de navegación o un número de cuenta, y todas las fotos los tendrán en el mismo lugar. Hasta {max}. Marca fotos en la galería para darles sus propios recuadros como Excepciones; un grupo sin recuadros no se toca. Principal y Excepciones se procesan de una sola vez. Desenfocar y pixelar ocultan detalles, pero no son una garantía: para algo privado, usa Sólido y revisa el archivo exportado.",
  "batch.redact.style": "Estilo",
  "batch.redact.style.pixelate": "Pixelar",
  "batch.redact.style.blur": "Desenfocar",
  "batch.redact.style.solid": "Sólido",
  "batch.redact.blockSize": "Tamaño de bloque",
  "batch.redact.blurStrength": "Intensidad del desenfoque",
  "batch.redact.position": "Posición",
  "batch.redact.position.pinned": "Fija · {corner}",
  "batch.redact.where": "Dónde va en las otras fotos",
  "batch.redact.where.relative": "Mismo lugar",
  "batch.redact.where.relative.title":
    "La misma parte de cada foto, a su escala (una captura al doble tiene un recuadro al doble)",
  "batch.redact.where.anchored": "Fijo a una esquina",
  "batch.redact.where.anchored.title":
    "El mismo tamaño en píxeles y a la misma distancia de la esquina que elijas",
  "batch.redact.corner": "Esquina",
  "batch.redact.corner.topLeft": "Arriba a la izquierda",
  "batch.redact.corner.top": "Arriba",
  "batch.redact.corner.topRight": "Arriba a la derecha",
  "batch.redact.corner.left": "Izquierda",
  "batch.redact.corner.center": "Centro",
  "batch.redact.corner.right": "Derecha",
  "batch.redact.corner.bottomLeft": "Abajo a la izquierda",
  "batch.redact.corner.bottom": "Abajo",
  "batch.redact.corner.bottomRight": "Abajo a la derecha",
  "batch.redact.boxes.none": "Aún no hay recuadros: arrastra en la foto.",
  "batch.redact.boxes": { one: "{count} de {max} recuadros", other: "{count} de {max} recuadros" },
  "batch.redact.boxes.full": {
    one: "{count} de {max} recuadros, el máximo",
    other: "{count} de {max} recuadros, el máximo",
  },
  "batch.redact.boxes.clear": "Quitar recuadros",
  "batch.redact.warning":
    "Censurar no se puede deshacer en las fotos que no están abiertas (aquí: {photos}). Se reemplazan sus archivos guardados. En la foto abierta es un paso para deshacer.",
  "batch.redact.skipped.main": "Principal no tiene recuadros y se omite.",
  "batch.redact.skipped.exceptions": "Excepciones no tiene recuadros y se omite.",
  "batch.redact.running": "Censurando {photo} de {total}…",
  "batch.redact.drawFirst": "Primero dibuja un recuadro en la foto",
  "batch.redact.applyAll.pixelate": {
    one: "Pixelar {count} recuadro en todas las imágenes",
    other: "Pixelar {count} recuadros en todas las imágenes",
  },
  "batch.redact.applyAll.blur": {
    one: "Desenfocar {count} recuadro en todas las imágenes",
    other: "Desenfocar {count} recuadros en todas las imágenes",
  },
  "batch.redact.applyAll.solid": {
    one: "Tapar {count} recuadro en todas las imágenes",
    other: "Tapar {count} recuadros en todas las imágenes",
  },
  // One per group on the same button: `photos` is how many photos get the boxes.
  "batch.redact.apply.pixelate": {
    one: "Pixelar {count} recuadro en {photos}",
    other: "Pixelar {count} recuadros en {photos}",
  },
  "batch.redact.apply.blur": {
    one: "Desenfocar {count} recuadro en {photos}",
    other: "Desenfocar {count} recuadros en {photos}",
  },
  "batch.redact.apply.solid": {
    one: "Tapar {count} recuadro en {photos}",
    other: "Tapar {count} recuadros en {photos}",
  },
  "batch.redact.results": "Resultados de la censura",
  "batch.redact.count.redacted": { one: "{count} censurada", other: "{count} censuradas" },
  "batch.redact.count.skipped": { one: "{count} omitida", other: "{count} omitidas" },
  "batch.redact.count.failed": { one: "{count} con error", other: "{count} con error" },
  "batch.redact.row.redacted": "censurada",
  "batch.redact.row.skipped": "omitida",
  "batch.redact.row.failed": "error",
  "batch.redact.note.noBoxes": "este grupo no tiene recuadros",
  "batch.redact.note.ownEdits": "tiene sus propios cambios; ábrela y censura ahí",
  "batch.redact.note.offPhoto": "ningún recuadro cae en esta foto",
  "batch.redact.note.layers": {
    one: "tiene {count} capa; acóplala y luego censura",
    other: "tiene {count} capas; acóplalas y luego censura",
  },
  "batch.redact.note.noLayer": "no tiene capa de foto",

  // Batch › Strip info: remove what the camera wrote into the file.
  "batch.strip.title": "Quitar datos",
  "batch.strip.info":
    "Quita los datos de cámara del archivo guardado de cada foto, así que todo lo que descargues, guardes en el teléfono o envíes a un dispositivo vinculado saldrá sin ellos. La imagen no cambia. Una foto girada conserva la única etiqueta que la muestra derecha. Las copias que ya descargaste o enviaste no cambian. Marca fotos en la galería para darles su propia opción como Excepciones; Principal y Excepciones se procesan de una sola vez.",
  "batch.strip.choice": "Datos de cámara",
  "batch.strip.choice.location": "Quitar ubicación",
  "batch.strip.choice.all": "Quitar todo",
  "batch.strip.choice.keep": "Dejar igual",
  "batch.strip.warning": "Reemplaza los archivos guardados y no se puede deshacer. Pregunta antes de quitar algo.",
  "batch.strip.keeps.main": "Principal está en Dejar igual.",
  "batch.strip.keeps.exceptions": "Excepciones está en Dejar igual.",
  "batch.strip.keeps.both": "Principal y Excepciones están en Dejar igual.",
  "batch.strip.nothing": "No hay nada que quitar: todas las fotos están en Dejar igual.",
  "batch.strip.running": "Quitando datos: {photo} de {total}…",
  "batch.strip.applyAll.location": "Quitar ubicación de todas las imágenes",
  "batch.strip.applyAll.all": "Quitar todo de todas las imágenes",
  // Never pressable: with this choice there is nothing to do.
  "batch.strip.applyAll.keep": "Dejar igual todas las imágenes",
  "batch.strip.applyGroup": "{choice}: {photos}",
  "batch.strip.confirm.title": "¿Quitar los datos de cámara?",
  "batch.strip.confirm.yes": "Quitar",
  "batch.strip.confirm.location": {
    one: "Se quitará la ubicación de {count} foto. No se puede deshacer.",
    other: "Se quitará la ubicación de {count} fotos. No se puede deshacer.",
  },
  "batch.strip.confirm.all": {
    one: "Se quitarán todos los datos de cámara de {count} foto. No se puede deshacer.",
    other: "Se quitarán todos los datos de cámara de {count} fotos. No se puede deshacer.",
  },
  // `location` and `all` are the two phrases below.
  "batch.strip.confirm.both": "Se quitarán {location} y {all}. No se puede deshacer.",
  "batch.strip.confirm.both.location": {
    one: "la ubicación de {count} foto",
    other: "la ubicación de {count} fotos",
  },
  "batch.strip.confirm.both.all": {
    one: "todos los datos de cámara de {count} foto",
    other: "todos los datos de cámara de {count} fotos",
  },
  "batch.strip.confirm.body":
    "Se reemplazan los archivos guardados; las imágenes no cambian, y una foto girada conserva su etiqueta de orientación.",
  "batch.strip.results": "Resultados de Quitar datos",
  "batch.strip.count.stripped": { one: "{count} sin datos", other: "{count} sin datos" },
  "batch.strip.count.clean": {
    one: "{count} no tenía nada que quitar",
    other: "{count} no tenían nada que quitar",
  },
  "batch.strip.count.skipped": { one: "{count} omitida", other: "{count} omitidas" },
  "batch.strip.count.failed": { one: "{count} con error", other: "{count} con error" },
  "batch.strip.row.stripped": "se quitaron",
  "batch.strip.row.clean": "nada que quitar",
  "batch.strip.row.skipped": "omitida",
  "batch.strip.row.failed": "error",
  "batch.strip.note.keep": "se dejó igual",
  "batch.strip.note.svg": "SVG: sin datos de cámara",
  "batch.strip.note.unsupported": "{format}: aún no se pueden leer sus datos de cámara",

  // Batch › Rename and AI Rename. A token such as {date} is typed as it is, in
  // every language; it arrives in a variable. `<tokens></tokens>` is where the
  // list of tokens goes, each with its `nameToken.*` words in brackets.
  "batch.rename.title": "Cambiar nombre",
  "batch.rename.info":
    "Cambia el nombre de las fotos del grupo que se muestra. Códigos: <tokens></tokens>. Buscar y Reemplazar solo cambian <code>{token}</code>. La extensión se conserva.",
  "batch.rename.pattern": "Patrón del nombre",
  "batch.rename.start": "Empezar en",
  "batch.rename.pad": "Dígitos",
  "batch.rename.findReplace": "Buscar y reemplazar",
  "batch.rename.findReplace.off": "No",
  "batch.rename.findReplace.on": "{find} → {replace}",
  "batch.rename.findReplace.onRegex": "{find} → {replace} · Regex",
  "batch.rename.findReplace.nothing": "nada",
  "batch.rename.find": "Buscar",
  "batch.rename.replace": "Reemplazar",
  "batch.rename.regex": ".* Regex",
  "batch.rename.regex.title": "Tratar Buscar como una expresión regular",
  "batch.rename.reading": "Leyendo fechas y nombres…",
  "batch.rename.apply": {
    one: "Cambiar nombre de {count} imagen",
    other: "Cambiar nombre de {count} imágenes",
  },
  "batch.rename.done": {
    one: "✓ Se cambió el nombre de {count} imagen",
    other: "✓ Se cambió el nombre de {count} imágenes",
  },

  "batch.aiRename.title": "Nombrar con IA",
  "batch.aiRename.info":
    "El motor en Rust analiza cada foto del grupo que se muestra y le pone nombre según lo que ve: color dominante, tono, si es una foto, un gráfico o una captura de pantalla, y una idea general del tema (retrato, naturaleza, cielo). Funciona sin conexión en este dispositivo, sin cuenta y sin subir nada. Describe la imagen, no reconoce los objetos que contiene: espera algo como <code>{expect}</code>, no <code>{not}</code>. Ningún nombre cambia hasta que presiones Cambiar nombre. Códigos: <tokens></tokens>.",
  "batch.aiRename.scan": { one: "Analizar {count} imagen", other: "Analizar {count} imágenes" },
  "batch.aiRename.rescan": {
    one: "Volver a analizar {count} imagen",
    other: "Volver a analizar {count} imágenes",
  },
  "batch.aiRename.scanning": "Analizando {done}/{total}…",
  // A small mark on the button: it runs on this device.
  "batch.aiRename.local": "Local",
  "batch.aiRename.scanFailed": "No se pudieron leer las imágenes.",
  "batch.aiRename.added": {
    one: "Se agregó {count} imagen después del análisis: vuelve a analizar para darle nombre también",
    other: "Se agregaron {count} imágenes después del análisis: vuelve a analizar para darles nombre también",
  },
  "batch.aiRename.seenAs": "{from} → {to} (lo que vio: {description})",
  // `value` is the English word that goes into the file name.
  "batch.aiRename.seen.kind": "tipo {value}",
  "batch.aiRename.seen.subject": "tema {value}",
  "batch.aiRename.seen.color": "color {value}",
  "batch.aiRename.seen.tone": "tono {value}",
  "batch.aiRename.seen.palette": "paleta {value}",
  "batch.aiRename.seen.contrast": "contraste {value}",
  "batch.aiRename.seen.orientation": "orientación {value}",
  "batch.aiRename.seen.detail": "detalle {value}",

  // What each name token stands for, in brackets after it. YYYY, MM, DD, HH and
  // mm are typed as they are.
  "nameToken.name": "el nombre actual",
  "nameToken.original": "el nombre con el que se subió",
  "nameToken.n": "número de secuencia",
  "nameToken.date": "fecha de captura (EXIF); si no hay, la del archivo o la de hoy, como YYYY-MM-DD",
  // `example` is a token to type.
  "nameToken.dateFormat": "esa fecha a tu manera con YYYY MM DD HH mm, p. ej. {example}",
  "nameToken.width": "ancho en píxeles",
  "nameToken.height": "alto en píxeles",
  "nameToken.ext": "tipo de archivo, p. ej. jpg",
  // The example is a name the app makes: always English.
  "nameToken.desc": "lo que vio el motor, p. ej. dark-blue-portrait",
  "nameToken.color": "color dominante",
  "nameToken.contrast": "flat (plano) / punchy (intenso)",

  // Which photos a Batch run takes, beside its button. Main and Exceptions are
  // the two groups' names. {all} is the size of the whole gallery.
  "batch.scope.mainEmpty": {
    one: "Principal no tiene fotos. Cambia a Excepciones para usar su {count} foto.",
    other: "Principal no tiene fotos. Cambia a Excepciones para usar sus {count} fotos.",
  },
  "batch.scope.exceptionsEmpty": {
    one: "Excepciones no tiene fotos. Cambia a Principal para usar su {count} foto.",
    other: "Excepciones no tiene fotos. Cambia a Principal para usar sus {count} fotos.",
  },
  "batch.scope.mainAll": {
    one: "Solo Principal: {count} foto, la única.",
    other: "Solo Principal: las {count} fotos.",
  },
  "batch.scope.exceptionsAll": {
    one: "Solo Excepciones: {count} foto, la única.",
    other: "Solo Excepciones: las {count} fotos.",
  },
  // {count} is how many are left out.
  "batch.scope.mainSome": {
    one: "Solo Principal: {shown} de {all} fotos. La de Excepciones ({count}) se queda igual.",
    other: "Solo Principal: {shown} de {all} fotos. Las {count} de Excepciones se quedan igual.",
  },
  "batch.scope.exceptionsSome": {
    one: "Solo Excepciones: {shown} de {all} fotos. La de Principal ({count}) se queda igual.",
    other: "Solo Excepciones: {shown} de {all} fotos. Las {count} de Principal se quedan igual.",
  },
  "batch.scope.bothExceptions": {
    one: "De una sola vez: {count} foto, que está en Excepciones y usa sus ajustes.",
    other: "De una sola vez: las {count} fotos están en Excepciones y usan sus ajustes.",
  },
  "batch.scope.both":
    "De una sola vez: Principal ({main}) y Excepciones ({exceptions}), cada grupo con sus propios ajustes.",
} as const satisfies Overlay<typeof source>;
