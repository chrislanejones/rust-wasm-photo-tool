// The Tools panel: tool groups, tiles and each tool's settings.
import type { Overlay } from "../../t";
import type { tools as source } from "../en-US/tools";

export const tools = {
  // Rows that more than one tool shows.
  "tools.noImage": "Sin imagen",
  "tools.color": "Color",
  "tools.size": "Tamaño",
  "tools.brushSize": "Tamaño del pincel",
  "tools.opacity": "Opacidad",
  "tools.hardness": "Dureza",
  "tools.strokeWidth": "Grosor del trazo",
  "tools.strokeColor": "Color del trazo",
  "tools.fillColor": "Color de relleno",
  "tools.blockSize": "Tamaño de bloque",

  // The Color row: swatches, a + that opens the picker, and small print under
  // them. {label} is the row's name ("Fill Color", "Guide Color").
  "tools.swatches.transparent": "Transparente",
  "tools.swatches.edit": "Editar muestras",
  "tools.swatches.editLabel": "Editar muestras: {label}",
  "tools.swatches.custom": "Elegir otro color",
  "tools.swatches.opacity": "Opacidad {percent}%",
  "tools.swatches.opacityOriginal": "Opacidad {percent}% (original)",
  "tools.swatches.opacityName":
    "{label}: Opacidad {percent}%. Mantén presionada Alt (⌥ Option en Mac) sobre las muestras para cambiar la opacidad, o haz clic aquí.",

  // Tint: lighter than the color. Shade: darker.
  "tools.swatches.tint": "Más claro: {color}",
  "tools.swatches.tintOriginal": "Más claro: {color} (original)",
  "tools.swatches.shade": "Más oscuro: {color}",
  "tools.swatches.tints": "Claros y oscuros",
  "tools.swatches.tintsName": "{label}: Claros y oscuros",

  // The color picker dialog.
  "tools.picker.title": "Elegir un color",
  "tools.picker.titleFor": "Elegir: {label}",
  "tools.picker.introPalette":
    "Elige un color; + lo agrega como muestra y × quita una. Aceptar guarda las muestras.",
  "tools.picker.introWheel":
    "Arrastra en la rueda o escribe un valor. Guárdalo en tu paleta para usarlo en todos los selectores de color.",
  "tools.picker.introSquare":
    "Arrastra en el cuadro o escribe un valor. Guárdalo en tu paleta para usarlo en todos los selectores de color.",
  "tools.picker.shape": "Forma del selector",
  "tools.picker.wheel": "Rueda",
  "tools.picker.rect": "Rectángulo",
  "tools.picker.wheelName":
    "Rueda de color: tono {hue}°, saturación {saturation}%. Teclas de flecha: izquierda y derecha, tono; arriba y abajo, saturación.",
  "tools.picker.squareName":
    "Cuadro de color: saturación {saturation}%, brillo {brightness}%. Teclas de flecha: izquierda y derecha, saturación; arriba y abajo, brillo.",
  "tools.picker.brightness": "Brillo",
  "tools.picker.hue": "Tono",

  // The preview's two halves: the color it had, and the one it will get.
  "tools.picker.before": "Actual: {color}",
  "tools.picker.beforeName": "Color actual {color}",
  "tools.picker.after": "Nuevo: {color}",
  "tools.picker.afterName": "Color nuevo {color}",

  // {name} below is one of these three palette names.
  "tools.picker.palette": "Paleta",
  "tools.picker.saved": "Colores guardados",
  "tools.picker.swatches": "Muestras: {label}",
  "tools.picker.counted": "{name} ({used}/{max})",
  "tools.picker.swatchesInfo":
    "Los colores de la fila “{label}”. × quita uno, + agrega el color de arriba y Restablecer recupera los colores del sitio. Aceptar guarda la paleta; Cancelar la deja como estaba. Se guarda en este navegador.",
  "tools.picker.savedInfo":
    "Los colores que guardes aquí aparecen en todos los selectores de color de la app: trazo, relleno, guías y texto. Se quedan en este navegador hasta que inicies sesión; después van con tu cuenta.",
  "tools.picker.unsaved": "Aceptar guarda estos cambios.",
  "tools.picker.savedNote": "Los colores guardados aparecen en todos los selectores.",
  "tools.picker.savedEmpty": "Presiona + para guardar el color actual.",
  "tools.picker.add": "Agregar a “{name}”",
  "tools.picker.already": "Ya está en “{name}”",
  "tools.picker.full": "“{name}” admite {max} colores",
  "tools.picker.reset": "Restablecer",
  "tools.picker.resetName": "Restablecer “{name}” a los colores del sitio",
  "tools.picker.use": "Usar {color}",
  "tools.picker.remove": "Quitar {color} de “{name}”",
  "tools.picker.ok": "Aceptar",

  // Width, height and Scale (Resize, Canvas Size). W and H are the short forms.
  "tools.dimensions.scale": "Escala",
  "tools.dimensions.width": "ancho",
  "tools.dimensions.widthShort": "An",
  "tools.dimensions.height": "alto",
  "tools.dimensions.heightShort": "Al",
  "tools.dimensions.lock": "Bloquear proporción",
  "tools.dimensions.unlock": "Desbloquear proporción",

  // The 3×3 placement grid.
  "tools.placement.name": "Posición",
  "tools.placement.topLeft": "Arriba a la izquierda",
  "tools.placement.topCenter": "Arriba al centro",
  "tools.placement.topRight": "Arriba a la derecha",
  "tools.placement.middleLeft": "En medio a la izquierda",
  "tools.placement.center": "Centro",
  "tools.placement.middleRight": "En medio a la derecha",
  "tools.placement.bottomLeft": "Abajo a la izquierda",
  "tools.placement.bottomCenter": "Abajo al centro",
  "tools.placement.bottomRight": "Abajo a la derecha",

  // Brush, Blur Brush and Pen.
  "tools.paint.brush": "Pincel",
  "tools.paint.brush.info":
    "Pinta a mano alzada en la capa activa con el color elegido. <kbd>Ctrl+]</kbd>/<kbd>Ctrl+[</kbd> agranda o reduce el pincel. Estabilizador de trazo suaviza los trazos temblorosos.",
  "tools.paint.blur": "Pincel de desenfoque",
  "tools.paint.blur.info":
    "Suaviza (Desenfocar), pixela (Pixelar) o censura por completo (Sólido) lo que recorras en la capa activa. <kbd>Ctrl+]</kbd>/<kbd>Ctrl+[</kbd> agranda o reduce el pincel.",
  "tools.paint.pen": "Pluma",
  "tools.paint.pen.info":
    "Haz clic para colocar puntos y arrastra para sacar controles Bézier. El anillo del primer punto muestra la unión: punteado mientras el trazado está abierto, azul continuo cuando un clic ahí uniría los extremos o cuando ya están unidos. <kbd>Enter</kbd> cierra el trazado y lo deja seleccionado, para que cambies su estilo con Trazo y Fondo. <kbd>Esc</kbd> lo termina abierto y quita la selección; <kbd>Backspace</kbd> deshace un punto.",
  "tools.paint.smart": "Pincel inteligente",
  "tools.paint.smart.on": "Pincel inteligente: Sí",
  "tools.paint.smart.title": "Evita que el pincel se salga de los bordes de los objetos",
  "tools.paint.smart.body":
    "El trazo se detiene en los bordes marcados en vez de pasarse. Usa la misma detección que la varita Con bordes.",
  "tools.paint.smart.strength": "Fuerza del borde",
  "tools.paint.blurMode": "Modo de desenfoque",
  "tools.paint.blurMode.blur": "Desenfocar",
  "tools.paint.blurMode.pixelate": "Pixelar",
  "tools.paint.blurMode.solid": "Sólido",
  "tools.paint.blurIntensity": "Intensidad del desenfoque",
  "tools.paint.background": "Fondo",
  "tools.paint.background.none": "Ninguno",
  "tools.paint.background.solid": "Sólido",
  "tools.paint.backgroundColor": "Color de fondo",

  // Stroke Stabilizer: how hard a shaky line is steadied. The short name is for
  // the right-click menu, the levels for narrow tiles.
  "tools.stabilizer": "Estabilizador de trazo",
  "tools.stabilizer.short": "Estabilizador",
  "tools.stabilizer.off": "No",
  "tools.stabilizer.low": "Bajo",
  "tools.stabilizer.med": "Medio",
  "tools.stabilizer.high": "Alto",

  // Clone Stamp and Emoji.
  "tools.stamp.clone": "Tampón de clonar",
  "tools.stamp.clone.info":
    "Alt+clic para fijar el origen; después pinta en otra parte del lienzo para copiarlo ahí.",
  "tools.stamp.emoji": "Emoji",
  "tools.stamp.emoji.info": "Elige un emoji y haz clic en el lienzo para colocarlo con el tamaño elegido.",
  "tools.stamp.emoji.name": "Emoji {emoji}",
  "tools.stamp.emoji.picked": "Seleccionado · haz clic en el lienzo para colocarlo",
  "tools.stamp.emoji.none": "Elige un emoji y haz clic en el lienzo",
  "tools.stamp.emoji.size": "Tamaño del emoji",

  // Stamps: a word in a border. These are the tiles' names; the word itself is
  // stamped in English capitals (APPROVED).
  "tools.stamps.approved": "Aprobado",
  "tools.stamps.rejected": "Rechazado",
  "tools.stamps.draft": "Borrador",
  "tools.stamps.confidential": "Confidencial",
  "tools.stamps.review": "En revisión",
  "tools.stamps.pick": "Sello",
  "tools.stamps.word": "Palabra",
  "tools.stamps.placeholder": "PAGADO",
  "tools.stamps.size": "Tamaño del sello",

  // Corner Radius. A corner's name also follows the label: "Corner Radius · Top Left".
  "tools.corner.label": "Radio de esquina",
  "tools.corner.labelOne": "Radio de esquina · {corner}",
  "tools.corner.labelPill": "{label} · Píldora",
  "tools.corner.topLeft": "Arriba izq.",
  "tools.corner.topRight": "Arriba der.",
  "tools.corner.bottomRight": "Abajo der.",
  "tools.corner.bottomLeft": "Abajo izq.",
  "tools.corner.top": "Arriba",
  "tools.corner.right": "Derecha",
  "tools.corner.bottom": "Abajo",
  "tools.corner.left": "Izquierda",

  // A box's corners, from square to fully round.
  "tools.corner.square": "Rectas",
  "tools.corner.rounded": "Suaves",
  "tools.corner.round": "Redondas",
  "tools.corner.pill": "Píldora",

  // One corner at a time, while Alt is held.
  "tools.corner.group": "Esquina",
  "tools.corner.all": "Todas",
  "tools.corner.allCorners": "Todas las esquinas",
  "tools.corner.mixed": "Varios",
  "tools.corner.tileMixed": "{corner}, varios valores",
  "tools.corner.tile": "{corner}, {radius} px",
  "tools.corner.hintAll": "Mantén presionada Alt (⌥) para redondear una esquina a la vez",
  "tools.corner.hintOne": "Mantén presionada Alt (⌥) y elige Todas para volver a redondear todas las esquinas",

  // The small print, and what a screen reader hears for it. Its name must hold the
  // words shown.
  "tools.corner.one": "Una esquina",
  "tools.corner.oneName":
    "Radio de esquina: una esquina a la vez. Mantén presionada Alt (⌥) para redondear una esquina a la vez, o haz clic aquí.",
  "tools.corner.pickedName":
    "Radio de esquina: {corner}, una esquina a la vez. Mantén presionada Alt (⌥) y elige Todas para volver a redondear todas las esquinas, o haz clic aquí.",

  // Shapes, Pins, Arrows & Diagram Shapes.
  "tools.shapes.title": "Formas",
  "tools.shapes.info":
    "Elige una forma y su color de relleno, y arrastra en el lienzo para dibujarla. La forma tiene relleno y no tiene contorno hasta que le des uno en Trazo. La puedes editar hasta que la confirmes: arrastra los controles para cambiar su tamaño, el gancho de abajo para girarla (Shift la ajusta a 15°), los puntos dentro de las esquinas para redondearlas (Shift redondea solo una) y, en un círculo, el control ovalado de la izquierda para estirarlo en un óvalo.",
  "tools.shapes.pins": "Marcadores",
  "tools.shapes.pins.info":
    "Haz clic en el lienzo para colocar marcadores en secuencia, con números o letras, en el orden en que los pones.",
  "tools.shapes.arrows": "Flechas y diagramas",
  "tools.shapes.arrows.info":
    "Una flecha de una o dos puntas, o una de 30 formas para diagramas: símbolos de flujo, formas básicas y flechas de bloque. Arrastra en el lienzo para dibujarla. Con Shift, los extremos de una flecha se ajustan a 0/90/180/270°; una forma cambia de tamaño, gira y se rellena como cualquier otra.",
  "tools.shapes.shape": "Forma",
  "tools.shapes.rect": "Rectángulo",
  "tools.shapes.circle": "Círculo",
  "tools.shapes.line": "Línea",
  "tools.shapes.diamond": "Rombo",
  "tools.shapes.star": "Estrella",
  "tools.shapes.triangle": "Triángulo",
  "tools.shapes.points": "Puntas",
  "tools.shapes.sloppiness": "Irregularidad",
  "tools.shapes.pinLabel": "Estilo del marcador",
  "tools.shapes.pinLabel.numbers": "Números",
  "tools.shapes.pinLabel.letters": "Letras",
  "tools.shapes.pinLabel.roman": "Romanos",
  "tools.shapes.arrowStyle": "Flechas",
  "tools.shapes.arrowStyle.single": "Simple",
  "tools.shapes.arrowStyle.double": "Doble",
  "tools.shapes.stroke": "Trazo",
  "tools.shapes.stroke.none": "Ninguno",
  "tools.shapes.fill": "Relleno",
  "tools.shapes.fill.none": "Ninguno",
  "tools.shapes.fill.solid": "Sólido",
  "tools.shapes.fill.gradient": "Degradado",
  "tools.shapes.fill.pixelate": "Pixelar",
  "tools.shapes.fill.pixelate.body":
    "Pixela lo que haya debajo de la forma: una censura que puedes volver a seleccionar, mover, cambiar de tamaño y deshacer desde el panel Revisar.",

  // A gradient's first color, its last, and which way it runs.
  "tools.shapes.from": "Desde",
  "tools.shapes.to": "Hasta",
  "tools.shapes.direction": "Dirección",
  "tools.shapes.place.info":
    "También sirven las teclas 1-9 del teclado numérico, en la misma disposición que la cuadrícula.",
  "tools.shapes.place.none": "Selecciona una forma para colocarla en el lienzo.",

  // The 30 diagram shapes, in three groups. Narrow tiles: "Double", "Four-way" and
  // "Step" are block arrows, "Junction" and "Tape" are flowchart symbols.
  "tools.diagram.flowchart": "Diagrama de flujo",
  "tools.diagram.basic": "Básicas",
  "tools.diagram.blockArrows": "Flechas de bloque",
  "tools.diagram.terminator": "Terminador",
  "tools.diagram.data": "Datos",
  "tools.diagram.document": "Documento",
  "tools.diagram.multiDocument": "Documentos",
  "tools.diagram.predefinedProcess": "Subproceso",
  "tools.diagram.manualInput": "Entrada manual",
  "tools.diagram.manualOperation": "Op. manual",
  "tools.diagram.preparation": "Preparación",
  "tools.diagram.database": "Base de datos",
  "tools.diagram.internalStorage": "Almacén",
  "tools.diagram.offPageConnector": "Otra página",
  "tools.diagram.delay": "Retraso",
  "tools.diagram.display": "Pantalla",
  "tools.diagram.storedData": "Datos guardados",
  "tools.diagram.merge": "Combinar",
  "tools.diagram.card": "Tarjeta",
  "tools.diagram.punchedTape": "Cinta",
  "tools.diagram.summingJunction": "Unión",
  "tools.diagram.pentagon": "Pentágono",
  "tools.diagram.octagon": "Octágono",
  "tools.diagram.cloud": "Nube",
  "tools.diagram.callout": "Llamada",
  "tools.diagram.cross": "Cruz",
  "tools.diagram.cube": "Cubo",
  "tools.diagram.note": "Nota",
  "tools.diagram.blockArrow": "Flecha de bloque",
  "tools.diagram.doubleBlockArrow": "Doble",
  "tools.diagram.quadArrow": "Cuatro puntas",
  "tools.diagram.chevron": "Cheurón",
  "tools.diagram.stepArrow": "Paso",

  // Pins: numbered steps and callouts. The leader joins a callout to its label.
  "tools.pins.steps": "Pasos",
  "tools.pins.steps.info":
    "Los pasos se renumeran solos: si eliminas un marcador, los demás se recorren; si en Siguiente pones un número ya usado, se inserta un paso ahí. Solo los marcadores de la capa activa forman una secuencia; los de otra capa conservan su número. Una llamada es un marcador unido a una etiqueta por un conector: escribe la etiqueta y presiona Enter. En Conector eliges una línea simple o una flecha para la próxima llamada. Arrastra el marcador o la etiqueta y el conector los sigue; elimina el marcador y se van los tres. La etiqueta usa la fuente, el tamaño y el color de la herramienta Texto.",

  // What a click drops.
  "tools.pins.drop": "Colocar",
  "tools.pins.drop.pin": "Marcador",
  "tools.pins.drop.callout": "Llamada",
  "tools.pins.leader": "Conector",
  "tools.pins.leader.line": "Línea",
  "tools.pins.leader.arrow": "Flecha",

  // The next pin's number.
  "tools.pins.next": "Siguiente",
  "tools.pins.renumber": "Renumerar",
  "tools.pins.renumber.title": "Volver a numerar los marcadores 1, 2, 3… en su orden, sin dejar huecos",

  // Select.
  "tools.select.wand": "Varita mágica",
  "tools.select.wand.info": "Selecciona la zona continua de color parecido alrededor de donde haces clic.",
  "tools.select.edge": "Con bordes",
  "tools.select.edge.info":
    "Es la varita, pero se detiene en el contorno de los objetos en vez de pasarse por los degradados suaves.",
  "tools.select.lasso": "Lazo magnético",
  "tools.select.lasso.info":
    "Haz clic para poner puntos alrededor de un objeto; la línea se ajusta al borde entre ellos. Haz doble clic para cerrar o presiona Esc para cancelar.",
  "tools.select.colorRange": "Gama de color",
  "tools.select.colorRange.info":
    "Toma todos los píxeles de ese color en cualquier parte de la imagen, no solo la zona donde hiciste clic.",
  "tools.select.rect": "Rectángulo",
  "tools.select.rect.info": "Arrastra un rectángulo. Un clic no hace nada: presiona, arrastra y suelta.",
  "tools.select.ellipse": "Elipse",
  "tools.select.ellipse.info":
    "Arrastra un recuadro y la elipse se dibuja dentro. Un clic no hace nada: presiona, arrastra y suelta.",

  // The end of every mode's explanation: the gesture, then the shortcuts.
  "tools.select.howDrag": "Presiona, arrastra y suelta en el lienzo.",
  "tools.select.howClick": "Haz clic en el lienzo para seleccionar.",
  "tools.select.keys":
    "<kbd>Alt+A</kbd> selecciona todo, <kbd>Alt+D</kbd> quita la selección, <kbd>Ctrl+J</kbd> copia la selección a una capa nueva y <kbd>Ctrl+Shift+J</kbd> la corta. En Combinar (Nueva, Agregar, Restar o Intersecar), en el panel Revisar (<kbd>Alt+R</kbd>) y en el menú del clic derecho, eliges si esto reemplaza la selección o se suma a ella; <kbd>Shift</kbd> agrega y <kbd>Alt</kbd> resta por una sola vez, sin importar lo que esté elegido.",
  "tools.select.nothing": "Nada seleccionado",
  "tools.select.settings": "Ajustes: {mode}",
  "tools.select.tolerance": "Tolerancia",
  "tools.select.threshold": "Umbral de borde",
  "tools.select.threshold.info":
    "Qué tan marcado debe ser un contorno para detener la selección. Más bajo: se detiene en bordes más tenues y selecciona menos; más alto: solo se detiene en contornos marcados.",

  // The six actions: a tile's word, then its tooltip. `menu` is the same action in
  // the right-click menu.
  "tools.select.actions": "Acciones de selección",
  "tools.select.all": "Todo",
  "tools.select.all.title": "Seleccionar todo (Alt+A)",
  "tools.select.all.menu": "Seleccionar todo",
  "tools.select.deselect": "Nada",
  "tools.select.deselect.title": "Nada: quitar la selección (Alt+D)",
  "tools.select.deselect.menu": "Quitar selección",
  "tools.select.copy": "Copiar",
  "tools.select.copy.title": "Copiar la selección a una capa nueva (Ctrl+J)",
  "tools.select.copy.menu": "Copiar a capa nueva",
  "tools.select.cut": "Cortar",
  "tools.select.cut.title": "Cortar la selección a una capa nueva: la quita de esta (Ctrl+Shift+J)",
  "tools.select.cut.menu": "Cortar a capa nueva",
  "tools.select.delete": "Eliminar",
  "tools.select.delete.title": "Eliminar la selección: borra los píxeles seleccionados",
  "tools.select.delete.menu": "Eliminar selección",
  "tools.select.remove": "Quitar",
  "tools.select.remove.title":
    "Quitar: borra la selección y la rellena con el resto de la foto. Un fondo completo queda blanco; usa Eliminar para dejarlo transparente.",
  "tools.select.remove.menu": "Quitar objeto",

  // Refine the selection's edge.
  "tools.refine.title": "Refinar",
  "tools.refine.info":
    "Limpiar quita motas de menos de 4 px, rellena huecos de menos de 6 px, suaviza el borde y lo mete 1 px, todo en un paso. Las cinco operaciones hacen lo mismo una por una: elige una, mueve su valor para ver el resultado en el contorno animado y en los datos, y presiona Aplicar. Calado solo suaviza una máscara hecha con la selección (Capas → Agregar máscara), así que aquí no cambia nada. Aplicar es un paso para deshacer y, como cualquier cambio de selección, guarda una copia completa de la imagen; en una foto muy grande gasta uno de tus pocos pasos. El indicador Deshacer de la barra de estado te avisa.",
  "tools.refine.busy": "Refinando…",
  "tools.refine.pending": "Vista previa sin aplicar",
  "tools.refine.needs": "Necesita una selección",
  "tools.refine.cleanUp": "Limpiar",
  "tools.refine.cleanUp.title": "Quitar motas, rellenar huecos y suavizar el borde en un solo paso para deshacer",
  "tools.refine.operation": "Operación para refinar",
  "tools.refine.islands": "Motas",
  "tools.refine.islands.title": "Motas: quita las más pequeñas que esto",
  "tools.refine.holes": "Huecos",
  "tools.refine.holes.title": "Huecos: rellena los más pequeños que esto",
  "tools.refine.smooth": "Suavizar",
  "tools.refine.smooth.title": "Suavizar: redondea los bordes dentados",
  "tools.refine.feather": "Calado",
  "tools.refine.feather.title": "Calado: suaviza el borde de una máscara hecha con la selección",
  "tools.refine.expand": "Expandir",
  "tools.refine.expand.title": "Expandir: agranda o reduce el borde",
  "tools.refine.feather.body":
    "Calado suaviza una máscara hecha con esta selección (Capas → Agregar máscara). La selección no cambia.",
  "tools.refine.noop": "Sube Motas, Huecos, Suavizar o Expandir a más de 0 para refinar.",
  "tools.refine.apply": "Aplicar refinado",
  "tools.refine.empty":
    "Selecciona algo para refinarlo. Eliminar, Cortar y Quitar, arriba, actúan de inmediato, sin Aplicar.",
  "tools.refine.working": "Refinando la selección…",

  // Perspective, Distort and Skew.
  "tools.perspective.perspective": "Perspectiva",
  "tools.perspective.perspective.info":
    "Arrastra una esquina y la de al lado hace lo mismo en espejo, así el borde se estrecha hacia su centro. Sirve para que algo plano parezca estar sobre una superficie que se aleja.",
  "tools.perspective.distort": "Distorsión",
  "tools.perspective.distort.info":
    "Arrastra cualquier esquina a donde quieras. Las otras tres no se mueven: es el modo más libre y el único que logra formas que los otros dos no pueden.",
  "tools.perspective.skew": "Sesgo",
  "tools.perspective.skew.info":
    "Desliza un borde entero sobre su propio eje. Los bordes opuestos siguen paralelos, así que inclina en vez de dar profundidad.",

  // Follows one of the three explanations above.
  "tools.perspective.info":
    "<em>Capa</em> mueve todo lo de la capa activa como una sola pieza: los píxeles se recalculan, y el texto y las formas conservan sus palabras y estilos. <em>Objeto</em> mueve un cuadrado, un círculo o un texto: haz clic en él en el lienzo. Arrastra los controles de las esquinas para darle forma, o el de un borde para mover un lado entero. <kbd>Esc</kbd> cancela y quita el recuadro del lienzo. Aplicar agrega un paso <em>Perspectiva</em> en Revisar → Historial, donde puedes volver a seleccionarlo para seguir ajustando el recuadro.",
  "tools.perspective.perspective.gesture": "Arrastra una esquina: la de al lado la sigue en espejo.",
  "tools.perspective.distort.gesture": "Arrastra cualquier esquina a donde quieras.",
  "tools.perspective.skew.gesture": "Arrastra un borde: los opuestos siguen paralelos.",

  // What the box moves.
  "tools.perspective.target": "Qué deformar",
  "tools.perspective.target.info":
    "Capa deforma todo lo de la capa activa: elige la capa en Editar → Capas o en Revisar → Capas. Objeto deforma un texto o una forma: haz clic en él en el lienzo. En ambos casos, el texto y las formas siguen siendo editables.",
  "tools.perspective.layer": "Capa",
  "tools.perspective.layer.title": "Deformar todo lo de la capa activa; el texto y las formas siguen siendo editables",
  "tools.perspective.layer.menu": "Transformar capa",
  "tools.perspective.layer.already": "Ya es toda la capa",
  "tools.perspective.object": "Objeto",
  "tools.perspective.object.title": "Deformar un texto o una forma: haz clic en él en el lienzo",
  "tools.perspective.object.menu": "Transformar objeto",
  "tools.perspective.object.already": "Ya es un objeto; haz clic en otro para cambiar",
  "tools.perspective.notReady": "Aún no está listo",

  // The status line.
  "tools.perspective.status.none": "No hay recuadro en el lienzo: coloca uno para empezar",
  "tools.perspective.status.crossed": "Las esquinas se cruzan: sepáralas o usa Restablecer",
  "tools.perspective.status.layer": "Deformando la capa <b>{name}</b>: el texto y las formas siguen siendo editables",
  "tools.perspective.status.layerVector": "Deformando la capa <b>{name}</b>: sigue siendo editable",
  "tools.perspective.status.layerTitle": "Deformando la capa {name}",
  "tools.perspective.status.object": "Deformando <b>{name}</b>: sigue siendo editable",
  "tools.perspective.status.objectTitle": "Deformando {name}",

  // The buttons, their tooltips, and why one is off.
  "tools.perspective.place": "Colocar recuadro",
  "tools.perspective.place.title": "Volver a poner el recuadro de perspectiva en el lienzo",
  "tools.perspective.apply": "Aplicar",
  "tools.perspective.apply.title": "Aplicar la transformación de perspectiva",
  "tools.perspective.apply.nothing": "No hay nada que aplicar",
  "tools.perspective.apply.crossed": "Las esquinas se cruzan",
  "tools.perspective.apply.untangle": "Las esquinas se cruzan: primero sepáralas",
  "tools.perspective.reset": "Restablecer",
  "tools.perspective.reset.title": "Restablecer el recuadro a un rectángulo",
  "tools.perspective.reset.already": "Ya es un rectángulo",
  "tools.perspective.cancel": "Cancelar",
  "tools.perspective.cancel.title": "Cancelar: quitar el recuadro del lienzo (Esc)",

  // Layers.
  "tools.layers.title": "Capas",
  "tools.layers.info":
    "Elige una capa; todos los controles de abajo actúan sobre ella. <b>Mover</b> arrastra su contenido en el lienzo. <b>Cambiar tamaño</b> abre un recuadro para escalarlo o moverlo; presiona Enter o haz clic fuera para confirmarlo (Esc cancela). Ninguno de los dos es definitivo hasta que lo confirmas. <kbd>Ctrl+M</kbd> activa o desactiva Mover.",
  "tools.layers.layer": "Capa",
  "tools.layers.layer.title": "Capa sobre la que actúan estos controles",

  // After a layer's name in that list, joined by " · ".
  "tools.layers.hidden": "(oculta)",
  "tools.layers.masked": "con máscara",
  "tools.layers.tinted": "con color",
  "tools.layers.shapes": { one: "{count} forma", other: "{count} formas" },
  "tools.layers.texts": "texto: {count}",
  "tools.layers.move": "Mover",
  "tools.layers.move.on": "Mover: Sí",
  "tools.layers.resize": "Cambiar tamaño",
  "tools.layers.resize.menu": "Cambiar tamaño de la capa",
  "tools.layers.resize.off": "No disponible",

  // Add mask: what the new mask starts from.
  "tools.mask.add": "Agregar máscara",
  "tools.mask.add.title": "Agregar una máscara: elige cómo empieza",
  "tools.mask.add.info":
    "Empieza con la máscara blanca (se ve todo), negra (no se ve nada) o a partir de la selección: Mostrar deja ver solo lo seleccionado y Ocultar lo esconde. Calado, en Refinar, suaviza el borde de la selección. En todos los casos se abre el pincel de máscara para que sigas pintando.",
  "tools.mask.showAll": "Mostrar toda la capa",
  "tools.mask.showAll.title": "Una máscara blanca: pinta con negro para ocultar",
  "tools.mask.hideAll": "Ocultar toda la capa",
  "tools.mask.hideAll.title": "Una máscara negra: pinta con blanco para mostrar",
  "tools.mask.revealSelection": "Mostrar selección",
  "tools.mask.revealSelection.title": "Mostrar solo lo seleccionado",
  "tools.mask.hideSelection": "Ocultar selección",
  "tools.mask.hideSelection.title": "Ocultar lo seleccionado",
  "tools.mask.needsSelection": "Las opciones de selección necesitan una selección (herramienta Seleccionar).",
  "tools.mask.subject": "Seleccionar sujeto…",
  "tools.mask.subject.title": "Abre Quitar fondo: funciona en un servidor y necesita iniciar sesión y Pro",

  // The layer's mask, once it has one.
  "tools.mask.title": "Máscara de capa",
  "tools.mask.on": "Pintando",
  "tools.mask.off": "Sin pintar",
  "tools.mask.info":
    "Oculta o muestra partes de la capa seleccionada sin borrar nada. Activa <b>Pintar máscara</b> y pinta sobre la imagen: el negro oculta, el blanco muestra y <b>X</b> cambia entre los dos, como en Photoshop; <kbd>Ctrl+[</kbd> / <kbd>]</kbd> cambian el tamaño del pincel. Invertir intercambia lo visible y lo oculto. Aplicar fija la máscara en los píxeles de forma permanente; Quitar la descarta y la capa se ve completa de nuevo.",
  "tools.mask.paint": "Pintar máscara",
  "tools.mask.paint.on": "Pintando máscara",
  "tools.mask.paint.stop": "Dejar de pintar la máscara",
  "tools.mask.paint.title": "El pincel pinta la máscara de esta capa en vez de sus píxeles",
  "tools.mask.brushPaints": "El pincel sirve para",
  "tools.mask.hide": "Ocultar",
  "tools.mask.reveal": "Mostrar",
  "tools.mask.keys": "<kbd>X</kbd> alterna · <kbd>Ctrl+[</kbd> / <kbd>]</kbd> tamaño",
  "tools.mask.brush": "Pincel de máscara",
  "tools.mask.feather": "Calado",
  "tools.mask.feather.info":
    "Qué tan suave es el borde del trazo: 0% es un borde duro, 100% se desvanece hasta el centro.",
  "tools.mask.invert": "Invertir",
  "tools.mask.invert.title": "Invertir máscara",

  // Bakes the mask into the pixels.
  "tools.mask.apply": "Aplicar",
  "tools.mask.apply.menu": "Aplicar máscara",
  "tools.mask.apply.title": "Aplicar máscara (se fija en los píxeles, permanente)",

  // Throws the mask away; the pixels stay.
  "tools.mask.remove": "Quitar",
  "tools.mask.remove.title": "Quitar máscara",

  // Color Overlay: a tint over one layer.
  "tools.overlay.title": "Superposición de color",
  "tools.overlay.off": "No",
  "tools.overlay.info":
    "Tiñe la capa seleccionada con un color sólido, solo donde la capa tiene contenido: lo transparente sigue transparente. Elige un color para activarla y arrastra <b>Intensidad</b> para acercarla a los colores reales. <b>Aplicar</b> la fija en los píxeles de forma permanente; <b>Quitar</b> la descarta. Deshacer revierte toda la superposición en un paso.",
  "tools.overlay.color": "Color de superposición",
  "tools.overlay.empty":
    "Esta capa aún no tiene píxeles, así que no hay nada que teñir. Primero pinta o pega algo en ella.",
  "tools.overlay.strength": "Intensidad",
  "tools.overlay.strength.name": "Intensidad de la superposición de color",
  "tools.overlay.apply": "Aplicar",
  "tools.overlay.apply.title": "Aplicar superposición de color (se fija en los píxeles, permanente)",
  "tools.overlay.remove": "Quitar",
  "tools.overlay.remove.title": "Quitar superposición de color",

  // Guides. H and V are horizontal and vertical.
  "tools.guides.title": "Guías",
  "tools.guides.locked": "Bloqueadas",
  "tools.guides.info":
    "Agrega guías horizontales o verticales a distancias iguales y arrástralas en el lienzo para moverlas. Bloquear impide moverlas; <kbd>Delete</kbd>/<kbd>Backspace</kbd> quita la guía seleccionada.",
  "tools.guides.h": "H",
  "tools.guides.h.title": "Agregar guía horizontal",
  "tools.guides.v": "V",
  "tools.guides.v.title": "Agregar guía vertical",
  "tools.guides.clear": "Quitar",
  "tools.guides.clear.title": "Quitar todas las guías",
  "tools.guides.clear.menu": "Quitar guías",
  "tools.guides.none": "No hay guías",
  "tools.guides.lock": "Bloquear",
  "tools.guides.lock.title": "Bloquear: impide mover las guías",
  "tools.guides.lock.menu": "Bloquear guías",
  "tools.guides.unlock.menu": "Desbloquear guías",
  "tools.guides.color": "Color de guías",
  "tools.guides.list": "Guías · {count}",
  "tools.guides.rowH": "H · {position} px",
  "tools.guides.rowV": "V · {position} px",
  "tools.guides.reselect": "Reseleccionar guía",
  "tools.guides.delete": "Eliminar guía",

  // Canvas Size.
  "tools.canvas.title": "Tamaño del lienzo",
  "tools.canvas.info":
    "Cambia el tamaño del lienzo de fondo, no el de la foto: el contenido conserva su resolución y queda centrado; el área nueva usa el color de fondo. Ningún píxel se recalcula. Quitar elimina la capa de fondo de la mesa de trabajo.",
  "tools.canvas.remove": "Quitar",
  "tools.canvas.remove.name": "Quitar lienzo",
  "tools.canvas.remove.none": "No hay lienzo que quitar",
  "tools.canvas.resize": "Cambiar tamaño",
  "tools.canvas.resize.name": "Cambiar tamaño del lienzo",
  "tools.canvas.resize.nameTo": "Cambiar tamaño del lienzo a {width}×{height}",

  // A pasted image waiting to be placed.
  "tools.paste.title": "Imagen pegada",
  "tools.paste.titleSize": "Imagen pegada · {width} × {height}",
  "tools.paste.info":
    "Arrastra el recuadro para moverlo, sus controles para cambiar el tamaño y la perilla para girarlo. Colocar fija la imagen en la capa (Enter); Eliminar la quita (Esc).",
  "tools.paste.compress": "Tamaño y compresión",
  "tools.paste.compress.title": "Tamaño y compresión: conserva solo los píxeles que necesitas",

  // Fit shows the whole image; Fill covers the canvas.
  "tools.paste.fit": "Ajustar",
  "tools.paste.fit.title": "Ajustar: muestra toda la imagen dentro del lienzo",
  "tools.paste.fill": "Rellenar",
  "tools.paste.fill.title": "Rellenar: cubre el lienzo de borde a borde",
  "tools.paste.newImage": "Imagen nueva",
  "tools.paste.newImage.title": "Imagen nueva: agrégala a la galería como una foto aparte",
  "tools.paste.delete": "Eliminar",
  "tools.paste.delete.title": "Eliminar: quita la imagen pegada (Esc)",
  "tools.paste.place": "Colocar",
  "tools.paste.place.title": "Colocar: fija la imagen en la capa (Enter)",

  // Crop, Transform and Color Picker.
  "tools.crop.title": "Recortar",
  "tools.crop.info":
    "Elige una proporción (o Libre), arrastra el recuadro de recorte en el lienzo y presiona Aplicar recorte. Si eliges una proporción, el recuadro empieza centrado y la mantiene al arrastrarlo; con Libre no hay restricciones. Elegir una proporción no cambia ningún píxel.",
  "tools.crop.ratio": "Proporción",

  // No fixed ratio.
  "tools.crop.free": "Libre",
  "tools.crop.locked": "{ratio} · bloqueada",
  "tools.crop.apply": "Aplicar recorte",
  "tools.crop.dragFirst": "Primero arrastra un recuadro de recorte",
  "tools.crop.noImage": "Abre una imagen para recortarla.",
  "tools.crop.needsBox": "Arrastra un recuadro de recorte en el lienzo o elige una proporción.",
  "tools.transform.title": "Transformar",
  "tools.transform.info":
    "Voltea o gira la capa activa en su lugar. Girar −90° son tres giros de 90°, así que al deshacer se retrocede un cuarto de vuelta a la vez.",

  // Narrow tiles: H is horizontal, V vertical.
  "tools.transform.flipH": "Voltear H",
  "tools.transform.flipH.title": "Voltear horizontalmente",
  "tools.transform.flipV": "Voltear V",
  "tools.transform.flipV.title": "Voltear verticalmente",
  "tools.transform.cw": "Girar 90°",
  "tools.transform.cw.title": "Girar 90° a la derecha",
  "tools.transform.ccw": "Girar −90°",
  "tools.transform.ccw.title": "Girar 90° a la izquierda (tres giros a la derecha, tres pasos para deshacer)",
  "tools.eyedropper.title": "Cuentagotas",
  "tools.eyedropper.info":
    "Activa el cuentagotas y pasa el cursor sobre la imagen: una lupa lo sigue. Haz clic para tomar el color, que pasa a ser el del pincel y el texto. Esc termina. Colores recientes vuelve a usar uno anterior; ✕ lo olvida.",
  "tools.eyedropper.start": "Activar cuentagotas",
  "tools.eyedropper.stop": "Dejar de tomar colores",
  "tools.eyedropper.picking": "Haz clic en la imagen",
  "tools.eyedropper.copy": "Copiar {hex}",
  "tools.eyedropper.hint": "Pasa el cursor para ampliar · haz clic para tomar el color",

  // What the picked color is now used for.
  "tools.eyedropper.usedFor": "color de pincel y texto",
  "tools.eyedropper.recent": "Colores recientes",
  "tools.eyedropper.clear": "Borrar",
  "tools.eyedropper.reapply": "Volver a usar este color",
  "tools.eyedropper.forget": "Olvidar este color",

  // What an object on the canvas is called, in lists: "Square #2".
  "tools.object.numbered": "{name} #{number}",
  "tools.object.square": "Cuadrado",
  "tools.object.circle": "Círculo",
  "tools.object.line": "Línea",
  "tools.object.handDrawn": "Trazo a mano",
  "tools.object.arrow": "Flecha",
  "tools.object.pin": "Marcador",
  "tools.object.pen": "Pluma",
  "tools.object.penPath": "Trazado de pluma",
  "tools.object.shape": "Forma",

  // Why Perspective's Apply is off
  "tools.perspective.blocked.hidden": "La capa está oculta",
  "tools.perspective.blocked.empty": "No hay nada en esta capa",
  "tools.perspective.blocked.noObject": "Elige un objeto de esta capa",
} as const satisfies Overlay<typeof source>;
