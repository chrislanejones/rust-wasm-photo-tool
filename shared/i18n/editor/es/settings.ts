// Settings: the window itself, General, Appearance, Layers and Canvas,
// Rulers & Grids, Security, Sync.
import type { Overlay } from "../../t";
import type { settings as source } from "../en-US/settings";

export const settings = {
  "settings.general.history.title": "Historial de deshacer",
  "settings.general.history.body":
    "Cuántos pasos para deshacer guarda el editor. Más pasos usan más memoria. El motor WASM toma el cambio al presionar Aplicar (si bajas el número, recorta el historial de inmediato).",
  "settings.general.history.depth": "Pasos que se guardan",
  "settings.general.history.steps": " pasos",
  "settings.general.review.title": "Revisar",
  "settings.general.review.body":
    "Las secciones con las que se abre el panel Revisar, hasta tres. En el panel puedes agregar y cerrar secciones; aquí solo eliges cómo empieza.",
  "settings.general.review.empty": "Arrastra una sección aquí. Si queda vacío, Revisar se abre sin nada.",
  // The badge field: pick some, put them in order (ui/badge-field).
  "badgeField.available": "Disponibles",
  "badgeField.add": "Agregar {label}",
  "badgeField.added": "{label}, ya en la lista",
  "badgeField.remove": "Quitar {label}",
  "badgeField.help": "Arrastra para reordenar o usa las teclas de flecha. Lo primero va arriba.",
  "badgeField.full": "El máximo es {max}: quita algo para agregar más.",
  "badgeField.said.placed": "{label}, {place} de {total}",
  "badgeField.said.removed": "Se quitó {label}",
  "settings.general.idle.title": "Pantalla de inactividad",
  "settings.general.idle.body":
    "Tras este tiempo sin actividad, Image Horse se atenúa, muestra la pantalla “Continuar” y pausa el trabajo en segundo plano para ahorrar CPU. Tus ediciones se conservan.",
  "settings.general.idle.minutes": "{minutes} min",
  "settings.general.idle.never": "Nunca",
  "settings.general.return.title": "Al volver",
  "settings.general.return.body":
    "Si cierras la pestaña y vuelves, puedes abrir tu última galería justo donde la dejaste o empezar de cero. En ambos casos tus ediciones quedan guardadas.",
  "settings.general.return.reopen": "Abrir la última sesión",
  "settings.general.return.fresh": "Empezar de cero",
  "settings.general.language.title": "Idioma",
  "settings.general.language.body":
    "El idioma de los botones y mensajes del editor. “Igual que el navegador” sigue el ajuste de este dispositivo.",
  "settings.general.language.auto": "Igual que el navegador",
  "settings.general.language.beta":
    "El español y el francés son traducciones automáticas que ningún hablante nativo ha revisado todavía. <contact>Enviar una corrección</contact>",
  "settings.general.language.contactUrl": "https://imagehorse.app/es/contact",
  "settings.general.language.suggest": "Proponer una palabra mejor",
  "settings.general.install.title": "Instalar",
  "settings.general.install.body":
    "Instala Image Horse en esta computadora como una aplicación, con su propia ventana y su ícono. Sigue necesitando conexión para iniciarse.",
  "settings.general.install.button": "Instalar Image Horse",

  // The Settings window. `tab.*` name the panes, in the rail and the page title.
  "settings.title": "Configuración",
  "settings.sections": "Secciones de la configuración",
  "settings.tab.general": "General",
  "settings.tab.appearance": "Apariencia",
  "settings.tab.canvas": "Capas y lienzo",
  "settings.tab.security": "Seguridad",
  "settings.tab.sync": "Sincronización",
  "settings.tab.shared": "Compartidos",
  "settings.tab.export": "Importar / Exportar",
  "settings.tab.plugins": "Complementos",
  "settings.tab.storage": "S3 / Alojamiento",
  "settings.tab.billing": "Plan y facturación",
  "settings.tab.aiusage": "Uso de IA",
  "settings.tab.connections": "Conexiones",
  "settings.tab.beta": "Beta",
  "settings.tab.flags": "Interruptores",
  "settings.tab.image": "Imagen actual",
  "settings.tab.superuser": "Superusuario",

  // The window's footer and its Restore question.
  "settings.restore.open": "Restablecer configuración",
  "settings.apply": "Aplicar",
  "settings.restore.title": "¿Restablecer la configuración?",
  "settings.restore.confirm": "Restablecer",
  "settings.cancel": "Cancelar",
  "settings.restore.body":
    "Todas tus preferencias vuelven a sus valores predeterminados. Tus imágenes y ediciones no cambian.",

  // The toast after Apply: a title, then one short line per change.
  "settings.applied": "Configuración aplicada",
  "settings.changes.review": "Revisar → {sections}",
  "settings.changes.review.none": "Revisar → Nada abierto",
  "settings.changes.language": "Idioma → {language}",
  "settings.changes.history": "Historial de deshacer → {steps}",
  "settings.changes.idle.never": "Pantalla de inactividad → Nunca",
  "settings.changes.idle.minutes": "Pantalla de inactividad → {minutes} min",
  "settings.changes.theme.system": "Tema → Sistema",
  "settings.changes.theme.dark": "Tema → Modo oscuro",
  "settings.changes.theme.light": "Tema → Modo claro",
  "settings.changes.rulers.on": "Reglas → Sí",
  "settings.changes.rulers.off": "Reglas → No",
  "settings.changes.grid.on": "Cuadrícula → Sí",
  "settings.changes.grid.off": "Cuadrícula → No",
  "settings.changes.gridLayout.square": "Diseño de cuadrícula → cuadros",
  "settings.changes.gridLayout.golden": "Diseño de cuadrícula → áurea",
  "settings.changes.gridLayout.grid": "Diseño de cuadrícula → columnas y filas",
  "settings.changes.motion.reduced": "Movimiento → Reducido",
  "settings.changes.motion.full": "Movimiento → Completo",
  "settings.changes.import.canvas": "Lienzo al importar → Lienzo + foto",
  "settings.changes.import.photo": "Lienzo al importar → Solo la foto",
  "settings.changes.canvasBorder": "Borde del lienzo → {px} px",
  "settings.changes.backing.transparent": "Lienzo de fondo → Transparente",
  "settings.changes.backing.solid": "Lienzo de fondo → {hex}",

  // Plan & Billing.
  "settings.billing.loading": "Cargando tu plan…",
  "settings.billing.signIn": "Inicia sesión para ver y administrar tu plan.",
  "settings.billing.current": "Plan actual",
  "settings.billing.price": "US$10<unit>/mes</unit>",
  "settings.billing.pro.aiTools": "Todas las herramientas de IA: quitar fondo, OCR y quitar objetos",
  "settings.billing.pro.images": "100 imágenes por sesión",
  "settings.billing.pro.layers": "Capas y proyectos ilimitados",
  "settings.billing.pro.storage": "5 GB de almacenamiento permanente",
  "settings.billing.pro.shareLinks": "Enlaces para compartir ilimitados",
  "settings.billing.manage": "Administrar suscripción",
  "settings.billing.upgrade": "Pasar a Pro",
  "settings.billing.cancels": "Tu plan se cancela al final del periodo actual.",

  // Appearance. Also in the phone's Settings sheet.
  "settings.appearance.theme.title": "Tema",
  "settings.appearance.theme.body":
    "Usa el tema de tu sistema o elige siempre oscuro o claro. El cambio se hace al presionar Aplicar; “Según el sistema” sigue el ajuste de tu sistema operativo y cambia con él.",
  "settings.appearance.theme.system": "Según el sistema",
  "settings.appearance.theme.dark": "Modo oscuro",
  "settings.appearance.theme.light": "Modo claro",
  "settings.appearance.motion.title": "Movimiento",
  "settings.appearance.motion.body":
    "Reduce las animaciones (paneles que se deslizan, fundidos y transiciones) para una interfaz más tranquila y rápida. Útil si el movimiento te molesta.",
  "settings.appearance.motion.full": "Animaciones",
  "settings.appearance.motion.reduced": "Reducir movimiento",

  // Layers and Canvas.
  "settings.canvas.import.title": "Al importar: un lienzo en cada imagen o fondo nuevo",
  "settings.canvas.import.body":
    "Cómo se abre una foto nueva. “Lienzo + foto” coloca la imagen sobre un lienzo de fondo un poco más grande, en dos capas (el fondo y la foto encima), como en Photoshop. “Solo la foto” usa una sola capa sin bordes, del tamaño exacto de la foto. Se aplica a lo que importes desde ahora.",
  "settings.canvas.import.canvas": "Lienzo + foto",
  "settings.canvas.photoOnly": "Solo la foto",
  "settings.canvas.border": "Borde del lienzo",
  "settings.canvas.backing.title": "Lienzo de fondo",
  "settings.canvas.backing.body":
    "El relleno de la capa de fondo. “Transparente” deja ver el tablero de cuadros en el borde.",
  "settings.canvas.export.title": "Al exportar: incluir el lienzo como fondo (también al copiar el lienzo al portapapeles)",
  "settings.canvas.export.body":
    "El lienzo de fondo de arriba (“Lienzo + foto”) es una guía de composición. “Solo la foto”, la opción predeterminada, lo deja fuera de lo que descargas, compartes y copias: se exporta la foto a su propio tamaño. “Incluir lienzo” agrega el fondo completo con su margen. Se aplica tanto al copiar una selección como al copiar todo el lienzo. JPEG no admite transparencia, así que un fondo transparente nunca se incluye en un JPEG: saldría como un borde negro.",
  "settings.canvas.export.include": "Incluir lienzo",

  // Rulers and Grid, in the Tools sidebar. `menu.*` are the same two switches in
  // the canvas right-click menu.
  "settings.rulers.title": "Reglas y cuadrícula",
  "settings.rulers.info":
    "<b>Reglas</b> muestra reglas arriba y a la izquierda del lienzo; sus números siguen el nivel de zoom. Las pulgadas y los centímetros se calculan a 96\u00a0DPI: una imagen web no tiene tamaño físico propio, así que es una convención fija y no una medida de impresión. <b>Cuadrícula</b> es una guía para componer y alinear. Se dibuja sobre el lienzo y nunca toca la imagen, así que no aparece en lo que exportas.",
  "settings.rulers.rulers": "Reglas",
  "settings.rulers.grid": "Cuadrícula",
  "settings.rulers.menu.rulers.hide": "Ocultar reglas",
  "settings.rulers.menu.rulers.show": "Mostrar reglas",
  "settings.rulers.menu.grid.hide": "Ocultar cuadrícula",
  "settings.rulers.menu.grid.show": "Mostrar cuadrícula",
  "settings.rulers.units.title": "Unidades",
  "settings.rulers.units.px": "Píxeles",
  "settings.rulers.units.in": "Pulgadas",
  "settings.rulers.units.cm": "cm",
  "settings.rulers.layout.title": "Diseño",
  "settings.rulers.layout.info":
    "<b>Cuadros</b> dibuja cuadros iguales con el espaciado que elijas. <b>Áurea</b> dibuja guías de proporción áurea y no tiene opciones. <b>Col. × filas</b> divide el lienzo en un número fijo de columnas y filas. El color y la opacidad se aplican a las tres.",
  "settings.rulers.layout.square": "Cuadros",
  "settings.rulers.layout.golden": "Áurea",
  "settings.rulers.layout.grid": "Col. × filas",
  "settings.rulers.spacing": "Espaciado",
  "settings.rulers.columns": "Columnas",
  "settings.rulers.rows": "Filas",
  "settings.rulers.opacity": "Opacidad",
  "settings.rulers.color": "Color",

  // Security: the online-features switch and what it covers.
  "settings.security.online.title": "Todo en tu navegador",
  "settings.security.online.body":
    "Desactivadas (lo predeterminado): tus fotos se quedan en esta pestaña. La edición y la exportación se hacen en tu equipo, y tus fotos y ediciones se guardan en este navegador. Al activarlas se agregan las funciones que necesitan un servidor. La sincronización de la configuración y los colores guardados tienen sus propias reglas, que se explican abajo. La ventana Nuevo tiene el mismo interruptor.",
  "settings.security.online.local": "En tu navegador",
  "settings.security.online.online": "Funciones en línea",
  "settings.security.online.locked":
    "Bloqueado mientras escribes una descripción para la IA en la ventana Nuevo: cambiarlo ahora cerraría ese paso y perderías el texto. Primero presiona Atrás ahí.",
  "settings.security.covers.title": "Qué activan las funciones en línea",
  "settings.security.covers.note":
    "Si están desactivadas, todo esto aparece en gris y no se sube nada. Las herramientas que funcionan en tu dispositivo, como Borrador mágico, sirven en ambos casos, y siempre puedes eliminar algo que ya subiste.",
  "settings.security.notCovered.title": "Qué no incluyen",

  // Security: voice commands.
  "settings.security.voice.title": "Comandos de voz",
  "settings.security.voice.body":
    "Presiona el micrófono o Alt+M y di un comando en español o en inglés. Los comandos se reconocen en esta pestaña con reglas fijas, sin IA, sin importar el interruptor de arriba. Para convertir la voz en texto, Chrome envía a Google el audio de lo que dices y Edge lo envía a Microsoft; Safari puede hacerlo en tu dispositivo o enviarlo a Apple. Elige “Solo este dispositivo” abajo y, si el navegador puede hacerlo, el audio no se envía a ningún lado. Tus fotos nunca salen de la pestaña y nada llega a nuestro servidor. Si eliges No, se ocultan el micrófono y el atajo Alt+M en este dispositivo.",
  "settings.security.voice.on": "Sí",
  "settings.security.voice.off": "No",
  "settings.security.voice.where.title": "Usar solo en este dispositivo",
  "settings.security.voice.where.browser": "Lo que elija el navegador",
  "settings.security.voice.where.device": "Solo este dispositivo",
  "settings.security.voice.status.checking": "Consultando a tu navegador…",
  "settings.security.voice.status.downloading": "Descargando el paquete de voz…",
  "settings.security.voice.status.failed":
    "No se pudo descargar el paquete de voz. Intenta de nuevo o sigue con el servicio de tu navegador.",
  "settings.security.voice.status.local": "En uso: este dispositivo. El audio no se envía a ningún lado.",
  "settings.security.voice.status.cannot": "Este navegador no puede convertir la voz en texto en el dispositivo.",
  "settings.security.voice.status.cloud":
    "En uso: el servicio de voz de tu navegador. “Solo este dispositivo” primero consulta a tu navegador y, si hace falta, descarga un paquete de voz.",

  // Security: export metadata.
  "settings.security.exif.title": "Metadatos al exportar (EXIF)",
  "settings.security.exif.body":
    "Conserva los metadatos de tu cámara (GPS, hora de captura, lente) en los archivos JPEG y WebP que exportes, o quítalos por privacidad antes de que la imagen salga de la pestaña. Se aplica a Exportar, Exportar todo y Exportar selección.",
  "settings.security.exif.keep": "Conservar EXIF",
  "settings.security.exif.strip": "Quitar EXIF",
  "settings.security.exif.scope.title": "Qué quitar",
  "settings.security.exif.scope.body":
    "“Todos los metadatos” quita EXIF, GPS, notas del fabricante y XMP/IPTC. “Solo la ubicación” quita únicamente el GPS; la cámara, el lente y la fecha se conservan.",
  "settings.security.exif.scope.location": "Solo la ubicación",
  "settings.security.exif.scope.all": "Todos los metadatos",

  // Sync. Also in the phone's Settings sheet.
  "settings.sync.title": "Sincronización",
  "settings.sync.body":
    "Tu configuración, los paneles que dejaste abiertos y los modos de herramienta que usabas, iguales en todos los dispositivos donde inicies sesión. Tus fotos no se incluyen: se quedan en este navegador y en este dispositivo, como siempre.",
  "settings.sync.on": "Sincronizar",
  "settings.sync.off": "No sincronizar",
  "settings.sync.draft.on": "Presiona Aplicar para activar la sincronización.",
  "settings.sync.draft.off": "Presiona Aplicar para desactivar la sincronización.",
  "settings.sync.note":
    "Solo cambia este dispositivo; los demás siguen sincronizando. Si la desactivas, no se recibe ni se envía nada, y las pestañas de aquí siguen iguales entre sí. Al volver a activarla se empieza de nuevo: este dispositivo toma la copia de tu cuenta.",

  // Sync: the status line. `syncedAt` replaces `synced` once there is a time to show.
  "settings.sync.state.disabled.title": "Solo entre pestañas",
  "settings.sync.state.disabled.body":
    "Esta versión no tiene un servidor en la nube configurado, así que tu configuración se queda en este dispositivo. Todas las pestañas de Image Horse de aquí siguen mostrando lo mismo.",
  "settings.sync.state.local.title": "Solo este dispositivo",
  "settings.sync.state.local.body":
    "Tu configuración se guarda en este dispositivo y se comparte entre sus pestañas. Inicia sesión para tenerla también en tu teléfono y en tus otras computadoras.",
  "settings.sync.state.off.title": "La sincronización está desactivada en este dispositivo",
  "settings.sync.state.off.body":
    "No se recibe nada de tu cuenta ni se le envía nada. Tu configuración se queda aquí, y todas las pestañas de Image Horse de este dispositivo siguen mostrando lo mismo.",
  "settings.sync.state.connecting.title": "Conectando",
  "settings.sync.state.connecting.body": "Buscando lo último que guardaron tus otros dispositivos.",
  "settings.sync.state.standby.title": "Sincronizando en otra pestaña",
  "settings.sync.state.standby.body":
    "Image Horse está abierto en otra pestaña, que envía y recibe por este dispositivo. Esta se mantiene al día con ella.",
  "settings.sync.state.syncing.title": "Sincronizando",
  "settings.sync.state.syncing.body": "Enviando los cambios de este dispositivo.",
  "settings.sync.state.synced.title": "Al día",
  "settings.sync.state.syncedAt.title": "Al día · última vez: {time}",
  "settings.sync.state.synced.body":
    "Tu configuración, los paneles recordados y los modos de herramienta son iguales en todos los dispositivos donde iniciaste sesión.",
  "settings.sync.state.error.title": "No se pudo conectar con el servidor",
  "settings.sync.state.error.body":
    "No se perdió nada. Tu configuración está guardada en este dispositivo, igual que la lista de cambios por enviar. Se seguirá intentando.",
  "settings.sync.state.refused.title": "El servidor rechazó un cambio",
  "settings.sync.state.refused.body":
    "No se perdió nada. Tu configuración está guardada en este dispositivo. No se seguirá intentando con este cambio: se intentará de nuevo la próxima vez que cambies algo.",
  "settings.sync.lastMatched.now": "Última sincronización: ahora mismo.",
  "settings.sync.lastMatched.minutes": "Última sincronización: hace {minutes} min.",
  "settings.sync.lastMatched.hours": "Última sincronización: hace {hours} h.",
  "settings.sync.lastMatched.days": "Última sincronización: hace {days} d.",

  // Sync: the buttons that send this device's settings, and forget the account's copy.
  "settings.sync.send.title": "Tu cuenta está vacía",
  "settings.sync.send.body":
    "No se envía nada hasta que cambies algo en la configuración. Envía lo que este dispositivo tiene ahora y lo recibirán los demás dispositivos donde iniciaste sesión.",
  "settings.sync.send.standby":
    "La que sincroniza es otra pestaña de Image Horse en este dispositivo, así que un envío desde aquí no tendría efecto. “Usar aquí” hace que sincronice esta pestaña y pausa la otra.",
  "settings.sync.send.action": "Enviar configuración actual",
  "settings.sync.send.busy": "Enviando…",
  "settings.sync.send.here": "Usar aquí",
  "settings.sync.forget.title": "Olvidar la copia sincronizada",
  "settings.sync.forget.body":
    "Elimina la configuración guardada en tu cuenta. Cada dispositivo conserva la suya, y no se vuelve a subir nada hasta que cambies algo que se sincroniza (un ajuste, el panel abierto, un modo de herramienta o la lista de recientes de la paleta de comandos) o envíes la configuración desde un dispositivo donde iniciaste sesión.",
  "settings.sync.forget.busy": "Olvidando…",

  // The phone's Settings sheet.
  "settings.mobile.body":
    "Tema y movimiento, datos de cámara en las fotos guardadas y si este dispositivo se sincroniza con tu cuenta.",
  "settings.mobile.sync.on": "La sincronización está activada en este dispositivo.",
  "settings.mobile.sync.off": "La sincronización está desactivada en este dispositivo.",
  "settings.billing.signupOff": "Pro todavía no acepta registros.",
} as const satisfies Overlay<typeof source>;
