// What a Spanish speaker can say to Voice, beside the English it still hears
// (ADR-126). How to write a line: ../en-US/voiceWords.ts. Machine-made.
import type { voiceWords as source } from "../en-US/voiceWords";

export const voiceWords = {
  // Little words
  "voice.word.the": "el;la;los;las;lo;un;una;este;esta;estos;estas;ese;esa;mi;mis",
  "voice.word.a": "un;una;otro;otra;un nuevo;una nueva",
  "voice.word.and": "y luego;y después;y;e;luego;después",
  "voice.word.filler": "por favor;oye;eh;este eh;gracias;ahora mismo;me;nos;ya",
  "voice.word.opener": "puedes;podrías;quiero;quisiera;me gustaría;vamos a;necesito;puede;podría;me gustaría que",
  "voice.word.want": "quiero;quisiera;necesito;me gustaría",
  "voice.word.lead": "abre;muestra;ve a;ir a;enseña;cambia a;usa;selecciona;elige;lleva a;da;ver",
  "voice.word.trailer": "herramienta;panel;por mí",
  "voice.word.leadNoun": "herramienta de;herramienta;panel de;panel;página de;página",
  "voice.word.not": "no;nunca;jamás;tampoco",
  "voice.word.yes": "sí;claro;claro que sí;confirmar;adelante;haz lo;sí haz lo;dale;de acuerdo;sí borra lo;sí borra todo",
  "voice.word.vague": "haz;pon;cambia;una;uno;los;las;del;para;con;por;que;esta;este;más;hacia;muy",
  "voice.word.forms":
    "cuadradito>cuadrado pequeño;circulito>círculo pequeño;estrellita>estrella pequeña;flechita>flecha pequeña;dibujar;dibuje;dibujas>dibuja;trazar>traza;borrar;borre>borra;eliminar;elimine>elimina;quitar;quite>quita;suprimir>suprime;pintar;pinte>pinta;colorear>colorea;rellenar>rellena;mover;mueva>mueve;desplazar>desplaza;empujar>empuja;poner;ponga>pon;colocar;coloque>coloca;centrar>centra;agrandar>agranda;ampliar>amplía;achicar>achica;encoger>encoge;reducir>reduce;duplicar>duplica;copiar>copia;inclinar>inclina;girar;gire>gira;rotar>rota;voltear>voltea;contornear>contornea;seleccionar>selecciona;elegir>elige;deseleccionar>deselecciona;aumentar;aumente>aumenta;incrementar>incrementa;subir;suba>sube;bajar;baje>baja;disminuir>disminuye;aclarar>aclara;oscurecer>oscurece;recuperar>recupera;enfocar>enfoca;desenfocar>desenfoca;arreglar>arregla;aplicar>aplica;agregar;agregue>agrega;añadir>añade;crear>crea;insertar>inserta;ocultar>oculta;mostrar;muestre>muestra;combinar>combina;fusionar>fusiona;abrir;abra>abre;usar>usa;cambiar>cambia;hacer;haga>haz;dejar>deja;activar>activa;desactivar>desactiva;acercar>acerca;alejar>aleja;deshacer;deshaga>deshaz;rehacer;rehaga>rehaz;repetir>repite;exportar;exporte>exporta;descargar>descarga;guardar;guarde>guarda;importar;importe>importa;recortar;recorte>recorta;enviar>envía;llevar>lleva;traer>trae;vaciar>vacía;engrosar>engrosa;afinar>afina;escribir;escriba>escribe;cortar;corte>corta;redimensionar;redimensione>redimensiona;escalar;escale>escala;convertir;convierta>convierte;terminar>termina;ajustar;ajuste>ajusta",
  "voice.word.short": "al>a el;del>de el",
  "voice.word.numbers":
    "y +;cero 0;uno 1;un 1;una 1;dos 2;tres 3;cuatro 4;cinco 5;seis 6;siete 7;ocho 8;nueve 9;diez 10;once 11;doce 12;trece 13;catorce 14;quince 15;dieciséis 16;diecisiete 17;dieciocho 18;diecinueve 19;veinte 20;veintiuno 21;veintiún 21;veintidós 22;veintitrés 23;veinticuatro 24;veinticinco 25;veintiséis 26;veintisiete 27;veintiocho 28;veintinueve 29;treinta 30;cuarenta 40;cincuenta 50;sesenta 60;setenta 70;ochenta 80;noventa 90;cien 100;ciento 100;doscientos 200;trescientos 300;cuatrocientos 400;quinientos 500;seiscientos 600;setecientos 700;ochocientos 800;novecientos 900;mil 1000",
  "voice.word.onPhoto": "de la foto;de la imagen;del lienzo;de la pantalla",
  "voice.word.percent": "por ciento;puntos",
  "voice.word.by": "por",
  // What a canvas edit can mean. The first three are: one, the one, all of them.
  "voice.word.it": "la selección;lo seleccionado;lo;la;los;las;le;les;esto;eso;esta;este;ese;esa",
  "voice.word.selection": "la selección;lo seleccionado",
  "voice.word.everything": "todo;todos;todas;todo lo que hay",
  "voice.word.all": "todos;todas;todo;ambos;ambas;cada",
  "voice.word.text": "un texto;el texto;todos los textos;letrero;letra;letras",
  "voice.word.shape": "una forma;la forma;todas las formas;figura;figuras",
  "voice.word.shape.rect": "un cuadrado;el cuadrado;todos los cuadrados",
  "voice.word.shape.rectangle": "un rectángulo;el rectángulo;todos los rectángulos;recuadro;caja",
  "voice.word.shape.circle": "un círculo;el círculo;todos los círculos",
  "voice.word.shape.oval": "un óvalo;el óvalo;todos los óvalos;elipse",
  "voice.word.shape.line": "una línea;la línea;todas las líneas;línea recta;raya",
  "voice.word.shape.doubleArrow": "una flecha doble;la flecha doble;todas las flechas dobles;flecha de dos puntas;doble flecha",
  "voice.word.shape.blockArrow": "una flecha de bloque;la flecha de bloque;todas las flechas de bloque;flecha gruesa",
  "voice.word.shape.arrow": "una flecha;la flecha;todas las flechas",
  "voice.word.shape.triangle": "un triángulo;el triángulo;todos los triángulos",
  "voice.word.shape.diamond": "un rombo;el rombo;todos los rombos;diamante",
  "voice.word.shape.star": "una estrella;la estrella;todas las estrellas",
  "voice.word.shape.pentagon": "un pentágono;el pentágono;todos los pentágonos",
  "voice.word.shape.preparation": "un hexágono;el hexágono;todos los hexágonos",
  "voice.word.shape.octagon": "un octágono;el octágono;todos los octágonos;octógono",
  "voice.word.shape.cloud": "una nube;la nube;todas las nubes",
  "voice.word.shape.callout":
    "un globo de texto;el globo de texto;todos los globos de texto;llamada;globo;burbuja de texto;bocadillo",
  "voice.word.shape.cross": "una cruz;la cruz;todas las cruces;signo más",
  "voice.word.shape.cube": "un cubo;el cubo;todos los cubos",
  "voice.word.shape.note": "una nota adhesiva;la nota adhesiva;todas las notas adhesivas;nota",
  "voice.word.shape.database": "un cilindro;el cilindro;todos los cilindros",
  "voice.word.shape.chevron": "un cheurón;el cheurón;todos los cheurones;galón",
  // How it looks
  "voice.word.color.white": "blanco;blanca;blancos;blancas",
  "voice.word.color.black": "negro;negra;negros;negras",
  "voice.word.color.red": "rojo;roja;rojos;rojas",
  "voice.word.color.orange": "naranja;naranjas;anaranjado;anaranjada",
  "voice.word.color.yellow": "amarillo;amarilla;amarillos;amarillas",
  "voice.word.color.green": "verde;verdes",
  "voice.word.color.teal": "verde azulado;turquesa",
  "voice.word.color.cyan": "cian;celeste",
  "voice.word.color.blue": "azul;azules",
  "voice.word.color.violet": "violeta;violetas",
  "voice.word.color.purple": "morado;morada;morados;moradas;púrpura",
  "voice.word.color.pink": "rosa;rosas;rosado;rosada",
  "voice.word.color.brown": "marrón;marrones;café",
  "voice.word.color.gray": "gris;grises",
  "voice.word.size.small": "en pequeño;pequeño;pequeña;chico;chica;diminuto;pequeñito;pequeñita;chiquito;chiquita",
  "voice.word.size.medium": "en mediano;mediano;mediana",
  "voice.word.size.large": "en grande;grande;gran;enorme;gigante",
  "voice.word.hollow": "sin relleno;hueco;hueca;vacío;vacía;solo el contorno;solo contorno",
  "voice.word.inColor": "en;de color;en color;de",
  // Where, and which way
  "voice.word.cell.top-left":
    "arriba a la izquierda;arriba izquierda;(|en) la esquina superior izquierda;en la parte superior izquierda;a la izquierda arriba",
  "voice.word.cell.top-right":
    "arriba a la derecha;arriba derecha;(|en) la esquina superior derecha;en la parte superior derecha;a la derecha arriba",
  "voice.word.cell.bottom-left":
    "abajo a la izquierda;abajo izquierda;(|en) la esquina inferior izquierda;en la parte inferior izquierda;a la izquierda abajo",
  "voice.word.cell.bottom-right":
    "abajo a la derecha;abajo derecha;(|en) la esquina inferior derecha;en la parte inferior derecha;a la derecha abajo",
  "voice.word.cell.top-center": "arriba;arriba en el centro;arriba al centro;en la parte superior;en la parte de arriba",
  "voice.word.cell.bottom-center": "abajo;abajo en el centro;abajo al centro;en la parte inferior;en la parte de abajo",
  "voice.word.cell.middle-left": "a la izquierda;en la izquierda;en el lado izquierdo;al lado izquierdo",
  "voice.word.cell.middle-right": "a la derecha;en la derecha;en el lado derecho;al lado derecho",
  "voice.word.cell.center": "en el centro;al centro;en medio;en el medio",
  "voice.word.direction.left": "a la izquierda;hacia la izquierda;para la izquierda;izquierda",
  "voice.word.direction.right": "a la derecha;hacia la derecha;para la derecha;derecha",
  "voice.word.direction.up": "hacia arriba;arriba;para arriba",
  "voice.word.direction.down": "hacia abajo;abajo;para abajo",
  "voice.word.heading.left": "hacia la izquierda;(apuntando|que apunta|que apunte) (a|hacia) la izquierda",
  "voice.word.heading.right": "hacia la derecha;(apuntando|que apunta|que apunte) (a|hacia) la derecha",
  "voice.word.heading.up": "hacia arriba;(apuntando|que apunta|que apunte) (arriba|hacia arriba)",
  "voice.word.heading.down": "hacia abajo;(apuntando|que apunta|que apunte) (abajo|hacia abajo)",
  // Which side a crop cuts from, and the files Export writes
  "voice.word.side.left": "de la izquierda;a la izquierda;por la izquierda;(del|en el) (lado|borde) izquierdo",
  "voice.word.side.right": "de la derecha;a la derecha;por la derecha;(del|en el) (lado|borde) derecho",
  "voice.word.side.top": "de arriba;arriba;por arriba;de la parte (de arriba|superior);del borde superior",
  "voice.word.side.bottom": "de abajo;abajo;por abajo;de la parte (de abajo|inferior);del borde inferior",
  "voice.word.side.every": "de cada lado;por cada lado;(de|por) todos los lados;de los bordes;de cada borde",
  "voice.word.format.jpeg": "JPEG;JPG;jota pe ge",
  "voice.word.format.png": "PNG;pe ene ge",
  "voice.word.format.webp": "WebP;web p",
  "voice.word.format.avif": "AVIF",
  // The sliders and the presets
  "voice.word.adjust.brightness": "el brillo;la luminosidad;la exposición",
  "voice.word.adjust.contrast": "el contraste",
  "voice.word.adjust.saturation": "la saturación;el color;los colores",
  "voice.word.adjust.shadows": "las sombras",
  "voice.word.adjust.highlights": "las luces;las altas luces",
  "voice.word.adjust.sharpen": "la nitidez;el enfoque",
  "voice.word.adjust.blur": "el desenfoque",
  "voice.word.preset.Enhance": "Realce",
  "voice.word.preset.Vivid": "Intenso;vívido",
  "voice.word.preset.Fade": "Desvaído;desteñido",
  "voice.word.preset.Dark": "Oscuro",
  "voice.word.preset.Warm": "Cálido;cálida",
  "voice.word.preset.Cool": "Frío;fría",
  "voice.word.preset.Mono": "Gris;mono",
  "voice.word.preset.Noir": "Noir;negro;cine negro",
  "voice.word.preset.Airy": "Luminoso;luminosa",
  "voice.word.preset.Moody": "Dramático;dramática",
  "voice.word.preset.Recover": "Recuperar",
  "voice.word.preset.Lift": "Aclarar",
  // Verbs that draw, and verbs that draw only with "a": "put THE circle" moves one
  "voice.word.draw": "dibuja;traza;esboza",
  "voice.word.put": "pon;agrega;añade;crea;inserta;coloca;haz",
  "voice.word.write":
    "escribe;escribe (|el|un) (texto|título|letrero) (|que diga|que dice);escribe (la palabra|las palabras);teclea;(pon|agrega|añade|crea|inserta|dibuja|haz) (|un|el) (texto|título|letrero) (que diga|que dice|diciendo|con)",
  "voice.word.writeThe": "(agrega|añade|inserta) el texto",
  // A size with no side: wide and tall are offered, and nothing runs
  "voice.word.exportIt": "(exporta|guarda|descarga) (lo|la)",
  "voice.word.sizeNoSide":
    "(redimensiona|escala|reduce|amplía) (|la foto |la imagen )a {w} (|píxeles);cambia el tamaño (|de la foto |de la imagen )a {w} (|píxeles)",
  "voice.word.sizeNoSideIt": "(redimensiona|escala|reduce|amplía) (lo|la|esto|eso) a {w} (|píxeles)",
  // What an "and" lets you leave out
  "voice.word.carry.draw": "dibuja",
  "voice.word.carry.edit": "haz lo",
  "voice.word.carry.move": "mueve lo",
  // The fixed actions. The English is VOICE_ACTION_LABEL's.
  "voice.say.undo": "deshaz;deshaz (esto|eso|lo|lo último|el último cambio);atrás;vuelve atrás;volver atrás;regresa;deshaz lo que hice;deshaz (el cambio|la última acción)",
  "voice.say.redo": "rehaz;rehaz (lo|esto|eso);rehaz (el último cambio|el cambio|la última acción)",
  "voice.say.zoomIn":
    "acerca;acerca (la vista|el zoom|la foto|la imagen);acerca te;más zoom;aumenta el zoom;más cerca;amplía la vista;haz zoom;acerca (|te |lo |la )un poco",
  "voice.say.zoomOut": "aleja;aleja (la vista|el zoom|la foto|la imagen);aleja te;menos zoom;reduce el zoom;más lejos;aleja (|te |lo |la )un poco",
  "voice.say.tools": "Herramientas;las herramientas;panel de herramientas",
  "voice.say.gallery": "Galería;la galería;las fotos;fotos;las imágenes;imágenes",
  "voice.say.review": "Revisar;revisión;historial;el historial;panel de revisión",
  "voice.say.new":
    "Nuevo;nueva foto;foto nueva;importa;importa (|una |las )(foto|fotos|imagen|imágenes);subir (|una |las )(foto|fotos|imagen);sube (|una )foto;agrega (|una )(foto|fotos);abre una foto",
  "voice.say.export":
    "exporta;exporta (|la |mi )(foto|imagen);descarga;descarga (|la |mi )(foto|imagen);guarda;guarda (|la |mi )(foto|imagen);(descarga|guarda) (lo|la)",
  "voice.say.settings": "Configuración;la configuración;preferencias;las preferencias;opciones;ajustes de la (app|aplicación)",
  "voice.say.themeDark": "Modo oscuro;el modo oscuro;tema oscuro;(pon|activa|cambia a) (el |)(modo|tema) oscuro",
  "voice.say.themeLight": "Modo claro;el modo claro;tema claro;(pon|activa|cambia a) (el |)(modo|tema) claro",
  "voice.say.gridShow": "Muestra la cuadrícula;muestra cuadrícula;activa (la |)cuadrícula;pon la cuadrícula",
  "voice.say.gridHide": "Oculta la cuadrícula;oculta cuadrícula;(desactiva|quita) (la |)cuadrícula;esconde (la |)cuadrícula",
  "voice.say.rulersShow": "Muestra las reglas;muestra reglas;activa (las |)reglas;pon las reglas",
  "voice.say.rulersHide": "Oculta las reglas;oculta reglas;(desactiva|quita) (las |)reglas;esconde (las |)reglas",
  "voice.say.flipH":
    "Voltea en horizontal;voltea horizontal;voltea (la foto |la imagen |lo |la |)(en horizontal|horizontalmente)",
  "voice.say.flipV": "Voltea en vertical;voltea vertical;voltea (la foto |la imagen |lo |la |)(en vertical|verticalmente)",
  "voice.say.brushBigger": "Pincel más grande;haz (el |)pincel más grande;agranda el pincel;aumenta (el tamaño de |)el pincel",
  "voice.say.brushSmaller":
    "Pincel más pequeño;haz (el |)pincel más pequeño;(achica|reduce) el pincel;reduce el tamaño del pincel",
  "voice.say.eraserBigger":
    "Borrador más grande;haz (el |)borrador más grande;agranda el borrador;aumenta (el tamaño de |)el borrador",
  "voice.say.eraserSmaller":
    "Borrador más pequeño;haz (el |)borrador más pequeño;(achica|reduce) el borrador;reduce el tamaño del borrador",
  "voice.say.again": "Otra vez;de nuevo;una vez más;repite;repite (lo|eso|esto);haz lo otra vez;haz lo de nuevo",
  "voice.say.help": "Qué puedes decir;qué puedo decir;ayuda;ayuda de voz;comandos de voz;lista de comandos;qué sabes hacer;qué te puedo decir",
  // Tools several groups share: said alone, the one-photo tool
  "voice.say.crop": "recorta;herramienta de recorte",
  "voice.say.eraser": "borrador;goma;goma de borrar",
  "voice.say.text": "texto;herramienta de texto",
  "voice.say.compress": "tamaño y compresión;cambia el tamaño;comprime;comprimir",
  // Numbers. {n} is digits or words
  "voice.say.zoom": "Zoom {n};zoom (a|a el|de) {n};(pon|cambia|ajusta) el zoom (a|a el|en) {n}",
  "voice.say.rotateLeft": "Gira a la izquierda;(gira|rota) (la foto |la imagen |lo |la |)(a|hacia) la izquierda",
  "voice.say.rotateRight": "Gira a la derecha;(gira|rota) (la foto |la imagen |lo |la |)(a|hacia) la derecha",
  "voice.say.rotate": "Gira {n} grados;(gira|rota) (la foto |la imagen |lo |la |){n} (|grados);(gira|rota) {n}",
  "voice.say.brushSize":
    "Tamaño del pincel {n};tamaño (de el |de )pincel (a |en |){n} (|píxeles);(pon|cambia|ajusta) el tamaño del pincel (a|en) {n} (|píxeles);pincel (de |a |){n} (|píxeles)",
  "voice.say.eraserSize":
    "Tamaño del borrador {n};tamaño (de el |de )borrador (a |en |){n} (|píxeles);(pon|cambia|ajusta) el tamaño del borrador (a|en) {n} (|píxeles)",
  "voice.say.size": "tamaño {n};tamaño (a|en|de) {n} (|píxeles)",
  "voice.say.brushOpacity": "Opacidad del pincel {n};(|pon |cambia |sube |baja )(la |)opacidad (de el |de )pincel (a |en |){n}",
  "voice.say.eraserOpacity":
    "Opacidad del borrador {n};(|pon |cambia |sube |baja )(la |)opacidad (de el |de )borrador (a |en |){n}",
  "voice.say.layerOpacity":
    "Opacidad de la capa {n};(|pon |cambia |sube |baja )(la |)opacidad de (|la |esta )capa (a |en |a el |){n}",
  "voice.say.opacity": "Opacidad {n};(|pon |cambia |sube |baja )(la |)opacidad (a |en |a el |de |){n}",
  "voice.say.brushHardness": "Dureza del pincel {n};(|pon |cambia )(la |)dureza (de el |de )pincel (a |en |){n}",
  "voice.say.eraserHardness": "Dureza del borrador {n};(|pon |cambia )(la |)dureza (de el |de )borrador (a |en |){n}",
  "voice.say.hardness": "Dureza {n};(|pon |cambia )(la |)dureza (a |en |){n}",
  "voice.say.brushColor":
    "Color del pincel {color};color (de el |de )pincel (a |en |){color};(pon|cambia) (el |)color del pincel (a|en) {color};pincel {color};(pon|haz) el pincel (|de |en ){color}",
  // Layers. Before the canvas edits: "delete the layer" is not a shape
  "voice.say.layerAdd":
    "Agrega una capa;(agrega|añade|crea|inserta|pon) (una |otra |)(nueva |)capa (|nueva|vacía);nueva capa;capa nueva",
  "voice.say.layerDuplicate": "Duplica la capa;(duplica|copia) (la |esta |)capa",
  "voice.say.layerDelete": "Elimina la capa;(borra|elimina|quita|suprime) (la |esta |)capa",
  "voice.say.layerMerge":
    "Combina la capa hacia abajo;(combina|fusiona) (|la capa |esta capa )(hacia abajo|con la de abajo|con la capa de abajo)",
  "voice.say.layerHide": "Oculta la capa;(oculta|esconde|desactiva) (la |esta |)capa",
  "voice.say.layerShow": "Muestra la capa;(muestra|activa) (la |esta |)capa",
  "voice.say.layerShowAll": "Muestra todas las capas;muestra todas las capas",
  "voice.say.layerUp": "Sube la capa;(mueve|sube|lleva) (la |esta |)capa (|hacia arriba|arriba)",
  "voice.say.layerDown": "Baja la capa;baja (la |esta |)capa;(mueve|lleva) (la |esta |)capa (hacia abajo|abajo)",
  "voice.say.layerPickAbove":
    "Selecciona la capa de arriba;(selecciona|elige|ve a|cambia a) (la |)capa (de arriba|superior|de encima)",
  "voice.say.layerPickBelow":
    "Selecciona la capa de abajo;(selecciona|elige|ve a|cambia a) (la |)capa (de abajo|inferior|de debajo)",
  "voice.say.layerPickTop": "Selecciona la primera capa;(selecciona|elige|ve a|cambia a) (la |)(primera capa|capa de más arriba)",
  "voice.say.layerPickBottom": "Selecciona la última capa;(selecciona|elige|ve a|cambia a) (la |)(última capa|capa de más abajo)",
  // Crop, resize and export. Percent before two sides: "50 por cien" is not 50 by 100
  "voice.say.cropSquare":
    "Recorta en cuadrado;(recorta|corta) (|la foto |la imagen |lo |la |esto )(en|a|en forma de) (|un )cuadrado;haz (la foto|la imagen) (cuadrada|cuadrado);recorte cuadrado",
  "voice.say.cropSquareFrom":
    "Recorta en cuadrado {cell};(recorta|corta) (|la foto |la imagen |lo |la |esto )(en|a) (|un )cuadrado (|desde |conservando |dejando ){cell}",
  "voice.say.cropWide":
    "Recorta en panorámico;(recorta|corta) (|la foto |la imagen |lo |la |esto )(en|a) (|formato )(panorámico|panorámica|pantalla ancha);haz (la foto|la imagen) panorámica",
  "voice.say.cropWideFrom":
    "Recorta en panorámico {cell};(recorta|corta) (|la foto |la imagen |lo |la |esto )(en|a) (|formato )panorámico (|desde |conservando |dejando ){cell}",
  "voice.say.cropPixels":
    "Recorta a {w} por {h} píxeles;(recorta|corta) (|la foto |la imagen |lo |la |esto )(a|en) {w} por {h} píxeles",
  "voice.say.cropPixelsFrom":
    "Recorta a {w} por {h} píxeles {cell};(recorta|corta) (|la foto |la imagen |lo |la |esto )(a|en) {w} por {h} píxeles (|desde |conservando |dejando ){cell}",
  "voice.say.cropTo":
    "Recorta a {w} por {h};(recorta|corta) (|la foto |la imagen |lo |la |esto )(a|en|en formato|en proporción) {w} por {h}",
  "voice.say.cropToFrom":
    "Recorta a {w} por {h} {cell};(recorta|corta) (|la foto |la imagen |lo |la |esto )(a|en|en formato) {w} por {h} (|desde |conservando |dejando ){cell}",
  "voice.say.cropOff": "Recorta {w} píxeles {side};(recorta|corta|quita) {w} píxeles {side};(recorta|corta) {side} {w} píxeles",
  "voice.say.cropOffPercent":
    "Recorta un {n} por ciento {side};(recorta|corta|quita) (un |el |){n} (por ciento|por cien) {side};(recorta|corta) {side} (un |){n} (por ciento|por cien)",
  "voice.say.cropBox":
    "Aplica el recorte;(aplica|termina|confirma) el recorte;recorta (la foto|la imagen|lo|la|esto|aquí);recorta a la selección",
  "voice.say.resizePercent":
    "Redimensiona al {n} por ciento;(redimensiona|escala|reduce|amplía) (|la foto |la imagen )(a un|al|a) {n} (por ciento|por cien)(| de su tamaño| del tamaño original);cambia el tamaño (|de la foto |de la imagen )(a un|al|a) {n} (por ciento|por cien)",
  "voice.say.resizeWide":
    "Redimensiona a {w} de ancho;(redimensiona|escala|reduce|amplía) (|la foto |la imagen )a {w} (|píxeles )de ancho;cambia el tamaño (|de la foto |de la imagen )a {w} (|píxeles )de ancho;(redimensiona|escala|reduce|amplía) (|la foto |la imagen )a un ancho de {w} (|píxeles)",
  "voice.say.resizeTall":
    "Redimensiona a {h} de alto;(redimensiona|escala|reduce|amplía) (|la foto |la imagen )a {h} (|píxeles )de (alto|altura);cambia el tamaño (|de la foto |de la imagen )a {h} (|píxeles )de (alto|altura);(redimensiona|escala|reduce|amplía) (|la foto |la imagen )a (un alto|una altura) de {h} (|píxeles)",
  "voice.say.resizeBoth":
    "Redimensiona a {w} por {h};(redimensiona|escala|reduce|amplía) (|la foto |la imagen )a {w} por {h} (|píxeles);cambia el tamaño (|de la foto |de la imagen )a {w} por {h} (|píxeles)",
  "voice.say.resizeItPercent":
    "Redimensiona esto al {n} por ciento;(redimensiona|escala|reduce|amplía) (lo|la|esto|eso) (a un|al|a) {n} (por ciento|por cien)",
  "voice.say.resizeItWide":
    "Redimensiona esto a {w} de ancho;(redimensiona|escala|reduce|amplía) (lo|la|esto|eso) a {w} (|píxeles )de ancho",
  "voice.say.resizeItTall":
    "Redimensiona esto a {h} de alto;(redimensiona|escala|reduce|amplía) (lo|la|esto|eso) a {h} (|píxeles )de (alto|altura)",
  "voice.say.resizeItBoth":
    "Redimensiona esto a {w} por {h};(redimensiona|escala|reduce|amplía) (lo|la|esto|eso) a {w} por {h} (|píxeles)",
  "voice.say.resizeHalf":
    "(reduce|achica|redimensiona) (la foto|la imagen) a la mitad;haz (la foto|la imagen) la mitad de grande",
  "voice.say.resizeDouble":
    "(agranda|amplía|redimensiona) (la foto|la imagen) al doble;haz (la foto|la imagen) el doble de grande",
  "voice.say.shrinkBy": "(reduce|achica) (la foto|la imagen) (en un|en|un) {n} (por ciento|por cien)",
  "voice.say.enlargeBy": "(agranda|amplía|aumenta) (la foto|la imagen) (en un|en|un) {n} (por ciento|por cien)",
  "voice.say.quality": "Calidad {n};(pon |cambia |ajusta |)(la |)calidad (de exportación |de la foto |)(al |a |en |de |){n}",
  "voice.say.exportAs":
    "Exporta como {format};(exporta|guarda|descarga|convierte) (|la foto |la imagen |lo |la )(como|en|a) (|formato ){format}",
  "voice.say.exportAsAt":
    "Exporta como {format} con calidad {n};(exporta|guarda|descarga|convierte) (|la foto |la imagen |lo |la )(como|en|a) (|formato ){format} (con|a|en) (una |la |)calidad (de |al |){n};(exporta|guarda|descarga|convierte) (|la foto |la imagen |lo |la )(como|en|a) {format} (con un|al|a) {n} por ciento(| de calidad)",
  "voice.say.exportAt":
    "Exporta con calidad {n};(exporta|guarda|descarga) (|la foto |la imagen )(con|a) (una |la |)calidad (de |al |){n};(exporta|guarda|descarga) (|la foto |la imagen )(con un|al) {n} por ciento(| de calidad)",
  // The whole photo
  "voice.say.gray":
    "Pon la foto en blanco y negro;(|en )blanco y negro;(pon|haz|deja|pasa|convierte|cambia) (la foto|la imagen|lo|la|le) (en|a) blanco y negro;(|en |a )escala de grises;(la foto|la imagen) en blanco y negro",
  "voice.say.auto":
    "Ajuste automático;ajusta automáticamente;(arregla|mejora|corrige) (la foto|la imagen);mejora automática;automático",
  "voice.say.preset":
    "Estilo {preset};(estilo|preajuste|filtro|efecto|aspecto) {preset};(aplica|pon|usa) (el |un |)(estilo|preajuste|filtro|efecto|aspecto) {preset}",
  "voice.say.adjustUp": "Aumenta {what} en {n};(aumenta|sube|incrementa) {what} (en |un |){n};(aumenta|sube) {n} {what}",
  "voice.say.adjustDown": "Reduce {what} en {n};(reduce|baja|disminuye) {what} (en |un |){n};(reduce|baja) {n} {what}",
  "voice.say.muchMore": "mucho más {what};aumenta mucho {what};sube mucho {what}",
  "voice.say.littleMore": "un poco más de {what};un poco más {what};(aumenta|sube) un poco {what};(aumenta|sube) {what} un poco",
  "voice.say.more": "más {what};(aumenta|sube|incrementa) {what};(da le|dale) más {what}",
  "voice.say.muchLess": "mucho menos {what};reduce mucho {what};baja mucho {what}",
  "voice.say.littleLess":
    "un poco menos de {what};un poco menos {what};(reduce|baja) un poco {what};(reduce|baja) {what} un poco",
  "voice.say.less": "menos {what};(reduce|baja|disminuye) {what}",
  "voice.say.brighter":
    "más claro;(|haz (la foto|la imagen|lo|la) )más (claro|clara|luminoso|luminosa|brillante);aclara (la foto|la imagen|lo|la)",
  "voice.say.muchBrighter": "mucho más claro;(|haz (la foto|la imagen|lo|la) )mucho más (claro|clara|luminosa|brillante)",
  "voice.say.littleBrighter":
    "un poco más claro;(|haz (la foto|la imagen|lo|la) )un poco más (claro|clara|luminosa|brillante);aclara un poco (la foto|la imagen)",
  "voice.say.darker": "más oscuro;(|haz (la foto|la imagen|lo|la) )más (oscuro|oscura);oscurece (la foto|la imagen|lo|la)",
  "voice.say.muchDarker": "mucho más oscuro;(|haz (la foto|la imagen|lo|la) )mucho más (oscuro|oscura)",
  "voice.say.littleDarker":
    "un poco más oscuro;(|haz (la foto|la imagen|lo|la) )un poco más (oscuro|oscura);oscurece un poco (la foto|la imagen)",
  "voice.say.sharper": "más nítido;(|haz (la foto|la imagen|lo|la) )más (nítido|nítida);enfoca (la foto|la imagen)",
  "voice.say.blurrier": "más borroso;(|haz (la foto|la imagen|lo|la) )más (borroso|borrosa);desenfoca (la foto|la imagen)",
  "voice.say.liftShadows": "aclara las sombras",
  "voice.say.deepenShadows": "oscurece las sombras",
  "voice.say.liftHighlights": "aclara las (|altas )luces",
  "voice.say.recoverHighlights": "recupera las (|altas )luces;oscurece las (|altas )luces",
  // Shapes and text already there
  "voice.say.deleteAll": "Borra todo;(borra|elimina|quita|suprime) (lo |)todo;(borra|elimina) todo lo que hay",
  "voice.say.deselect": "Deselecciona;deselecciona (lo|la|todo);quita la selección;(selecciona|elige) nada",
  "voice.say.delete": "Borra {target};(borra|elimina|quita|suprime) {target};deshaz te de {target}",
  "voice.say.duplicate": "Duplica {target};(duplica|copia|clona) {target};haz (una |)copia de {target}",
  "voice.say.makeCopy": "haz una copia;haz otra copia",
  "voice.say.moveBy":
    "Mueve {target} {direction} {n} píxeles;(mueve|desplaza|empuja) {target} {n} píxeles {direction};(mueve|desplaza|empuja) {target} {direction} {n} píxeles",
  "voice.say.moveUpBy": "sube {target} {n} píxeles",
  "voice.say.moveDownBy": "baja {target} {n} píxeles",
  "voice.say.move": "Mueve {target} {direction};(mueve|desplaza|empuja) {target} (un poco |){direction}",
  "voice.say.place": "Pon {target} {cell};(pon|coloca|mueve|lleva) {target} (|a |en ){cell}",
  "voice.say.center": "centra {target}",
  "voice.say.muchBigger":
    "Agranda mucho {target};(haz|pon) {target} mucho más (grande|grandes);haz {target} el doble de (grande|grandes);agranda {target} mucho",
  "voice.say.bigger": "Agranda {target};(haz|pon) {target} (un poco |)más (grande|grandes);(agranda|amplía|aumenta) {target};agranda {target} un poco",
  "voice.say.muchSmaller":
    "Achica mucho {target};(haz|pon) {target} mucho más (pequeño|pequeña|pequeños|pequeñas|chico|chica);reduce {target} a la mitad",
  "voice.say.smaller":
    "Achica {target};(haz|pon) {target} (un poco |)más (pequeño|pequeña|pequeños|pequeñas|chico|chica);(achica|reduce|encoge) {target};(achica|reduce|encoge) {target} un poco",
  "voice.say.fill": "Rellena {target} de {color};rellena {target} (de|con|en) (|color ){color}",
  "voice.say.recolor":
    "Pinta {target} de {color};(haz|pon|pinta|colorea|cambia|deja) {target} (|de |en |a )(|color ){color};cambia el color de {target} a {color};(haz|pon) {color} {target};{target} en {color}",
  "voice.say.recolorIt": "cambia el color a {color};(cambia|pon) el color (a|en) {color};que sea {color}",
  "voice.say.muchThicker": "Engrosa mucho {target};haz {target} mucho más (grueso|gruesa|gruesos|gruesas)",
  "voice.say.thicker": "Engrosa {target};haz {target} más (grueso|gruesa|gruesos|gruesas)",
  "voice.say.muchThinner": "Afina mucho {target};haz {target} mucho más (fino|fina|delgado|delgada)",
  "voice.say.thinner": "Afina {target};haz {target} más (fino|fina|finos|finas|delgado|delgada)",
  "voice.say.outlineColor":
    "Contornea {target} en {color};(contornea|bordea) {target} (de|en) {color};(pon|haz) {target} un (contorno|borde) (de color |){color};(pon|agrega|añade) un (contorno|borde) (de color |){color} a {target};(agrega|añade) {target} un (contorno|borde) (de color |){color}",
  "voice.say.outline":
    "Contornea {target};(contornea|bordea) {target};(pon|haz) {target} un (contorno|borde);(pon|agrega|añade) un (contorno|borde) a {target};(agrega|añade) {target} un (contorno|borde)",
  "voice.say.outlineOff":
    "Deja {target} sin contorno;deja {target} sin (contorno|borde);(quita|elimina) el (contorno|borde) (de|a) {target};quita {target} el (contorno|borde)",
  "voice.say.outlineIt": "(pon|agrega|añade) un (contorno|borde)",
  "voice.say.outlineOffIt": "quita el (contorno|borde);sin contorno",
  "voice.say.hollow":
    "Vacía {target};(haz|deja|pon) {target} (hueco|hueca|huecos|huecas|vacío|vacía|sin relleno);(quita|elimina) el relleno (de|a) {target};vacía {target}",
  "voice.say.tiltLeft":
    "Inclina {target} {n} grados a la izquierda;(inclina|gira|rota) {target} {n} (|grados )(a|hacia) la izquierda",
  "voice.say.tilt": "Inclina {target} {n} grados;inclina {target} {n} (|grados|grados a la derecha)",
  "voice.say.turn": "gira {target} {n} grados;(gira|rota) {target} {n} (|grados|grados a la derecha)",
  "voice.say.upsideDown": "pon {target} boca abajo;(pon|voltea|gira) {target} (boca abajo|al revés)",
  "voice.say.front":
    "Trae {target} al frente;(trae|lleva|pon|manda) {target} (al frente|delante de todo|adelante de todo|encima de todo)",
  "voice.say.back":
    "Manda {target} al fondo;(manda|envía|lleva|pon) {target} (al fondo|detrás de todo|atrás de todo|debajo de todo)",
  "voice.say.forward": "Trae {target} adelante;(trae|lleva|mueve|pon) {target} (adelante|hacia adelante|un paso adelante)",
  "voice.say.backward": "Manda {target} atrás;(manda|envía|lleva|mueve|pon) {target} (atrás|hacia atrás|un paso atrás)",
  "voice.say.select": "Selecciona {target};(selecciona|elige|marca) {target}",
  // The help sheet's examples, spelled as people write them. The English is the
  // tables' own (CANVAS_PATTERNS and the rest).
  "voice.help.draw": "dibuja un círculo;dibuja una forma",
  "voice.help.drawMore": "dibuja una estrella grande roja arriba a la izquierda",
  "voice.help.arrow": "dibuja una flecha hacia la derecha",
  "voice.help.drawOutline": "dibuja un círculo sin relleno",
  "voice.help.write": "escribe hola mundo",
  "voice.help.recolor": "hazlo azul;pinta el círculo de azul",
  "voice.help.outline": "ponle un contorno azul;hazlo más grueso",
  "voice.help.fill": "rellénalo de verde;déjalo sin relleno",
  "voice.help.scale": "hazlo más grande;hazlo mucho más pequeño",
  "voice.help.turn": "inclínalo 15 grados;gira la flecha 45 grados",
  "voice.help.move": "muévelo a la izquierda;muévelo 50 píxeles hacia arriba",
  "voice.help.place": "ponlo abajo a la derecha;céntralo",
  "voice.help.order": "tráelo al frente;mándalo al fondo",
  "voice.help.duplicate": "duplícalo",
  "voice.help.select": "selecciona el círculo;deselecciona",
  "voice.help.all": "pinta todos los círculos de rojo;borra todo",
  "voice.help.join": "dibuja un círculo y hazlo rojo;hazlo rojo y más grande",
  "voice.help.delete": "bórralo;borra la flecha",
  "voice.help.brighter": "más claro;un poco más oscuro",
  "voice.help.more": "más contraste;menos color",
  "voice.help.by": "aumenta el brillo en 20;sube el contraste 10",
  "voice.help.tones": "aclara las sombras;recupera las luces",
  "voice.help.sharpen": "enfoca la foto;desenfoca la foto",
  "voice.help.gray": "ponla en blanco y negro",
  "voice.help.auto": "arregla la foto;ajuste automático",
  "voice.help.preset": "estilo intenso;aplica el preajuste noir",
  "voice.help.cropShape": "recorta en cuadrado;recorta a 16 por 9",
  "voice.help.cropFrom": "recorta en cuadrado desde arriba",
  "voice.help.cropOff": "recorta 100 píxeles de la izquierda;recorta un 5 por ciento de cada lado",
  "voice.help.cropBox": "aplica el recorte",
  "voice.help.resizeSide": "redimensiona a 1920 de ancho;redimensiona a 1080 de alto",
  "voice.help.resizeBy": "redimensiona al 50 por ciento;reduce la foto a la mitad",
  "voice.help.sizeJoin": "recorta en cuadrado y redimensiona a 1080 de ancho",
  "voice.help.exportAfter": "recorta en cuadrado y exporta como WebP",
  "voice.help.quality": "calidad 80",
  "voice.help.exportAs": "exporta como WebP;exporta como JPEG al 80 por ciento de calidad",
  "voice.help.layerAdd": "agrega una capa;duplica esta capa",
  "voice.help.layerHide": "oculta esta capa;muestra todas las capas",
  "voice.help.layerOpacity": "opacidad de la capa 50 por ciento",
  "voice.help.layerPick": "selecciona la capa de abajo;selecciona la primera capa",
  "voice.help.layerMove": "sube esta capa;combina hacia abajo",
  "voice.help.layerDelete": "elimina esta capa",
  "voice.help.zoom": "zoom al 150",
  "voice.help.zoomHome": "zoom al 100",
  "voice.help.rotateLeft": "gira a la izquierda",
  "voice.help.rotate": "gira 90 grados",
  "voice.help.brushSize": "tamaño del pincel 20",
  "voice.help.opacity": "opacidad 50 por ciento",
  "voice.help.hardness": "dureza 80",
  "voice.help.eraserSize": "tamaño del borrador 30",
  "voice.help.eraserOpacity": "opacidad del borrador 50",
  "voice.help.eraserHardness": "dureza del borrador 70",
  "voice.help.brushColor": "color del pincel azul",
} as const satisfies Record<keyof typeof source, string>;
