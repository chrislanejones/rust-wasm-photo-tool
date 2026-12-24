// Settings, the account and data panes: Shared, Export, Plugins, Connections, Beta, Feature flags, Current Image, Storage, AI Usage, Super User.
import type { Overlay } from "../../t";
import type { account as source } from "../en-US/account";

export const account = {
  // Plugins and Beta: the same pair of buttons.
  "account.switch.on": "Sí",
  "account.switch.off": "No",

  // Shared: the pane.
  "account.shared.title": "Compartidos",
  "account.shared.body":
    "Todos los enlaces que has creado y cuántas veces se abrió cada uno. Un enlace puede detenerse solo tras cierto número de vistas o en una fecha. Al pausarlo se conserva la imagen, así que puedes activarlo de nuevo. Al eliminarlo, no.",
  "account.shared.connecting": "Conectando con tu cuenta…",
  "account.shared.signIn": "Inicia sesión para ver tus enlaces.",
  "account.shared.loading": "Cargando tus enlaces",
  "account.shared.empty": "Aún no hay enlaces. Exportar › Compartir enlace crea uno y lo copia.",
  "account.shared.total.links": { one: "{shown} enlace", many: "{shown} de enlaces", other: "{shown} enlaces" },
  "account.shared.total.views": {
    one: "{shown} vista en total",
    many: "{shown} de vistas en total",
    other: "{shown} vistas en total",
  },
  "account.shared.total.mostOpened": "más abierto: {name}",
  "account.shared.untitled": "Sin título",

  // Shared: one link.
  "account.shared.status.live": "Activo",
  "account.shared.status.paused": "En pausa",
  "account.shared.status.views": "Llegó a su límite de vistas",
  "account.shared.status.expired": "Vencido",
  "account.shared.link.noPreview": "Vista previa no disponible",
  "account.shared.link.noPreviewHint": "Vista previa no disponible. Abre el enlace compartido para probar la imagen.",
  "account.shared.link.views": {
    one: "<b>{shown}</b> vista",
    many: "<b>{shown}</b> de vistas",
    other: "<b>{shown}</b> vistas",
  },
  "account.shared.link.viewsOfMax": "<b>{shown}</b> de {max} vistas",
  "account.shared.link.openedNow": "abierto por última vez ahora mismo",
  "account.shared.link.openedMinutes": "abierto por última vez hace {minutes} min",
  "account.shared.link.openedHours": "abierto por última vez hace {hours} h",
  "account.shared.link.openedDays": "abierto por última vez hace {days} d",
  "account.shared.link.expired": "venció el {date}",
  "account.shared.link.stops": "se detiene el {date}",
  "account.shared.link.made": "creado el {date}",
  "account.shared.link.copy": "Copiar enlace a {name}",
  "account.shared.link.resume": "Reanudar {name}",
  "account.shared.link.pause": "Pausar {name}",
  "account.shared.link.limits": "Límites de {name}",
  "account.shared.link.delete": "Eliminar {name}",
  "account.shared.toast.copied": "Enlace copiado al portapapeles",
  "account.shared.toast.resumed": "El enlace está activo de nuevo",
  "account.shared.toast.paused": "Enlace en pausa",
  "account.shared.toast.limitsSaved": "Límites guardados",
  "account.shared.toast.trashed": "Se movió a la papelera",
  "account.shared.toast.deleted": "Enlace eliminado",

  // Shared: a link's limits.
  "account.shared.limits.views": "Vistas máximas",
  "account.shared.limits.none": "Sin límite",
  "account.shared.limits.date": "Detener el",
  "account.shared.limits.save": "Guardar límites",
  "account.shared.limits.saving": "Guardando…",
  "account.shared.limits.invalid": "El límite de vistas debe ser un número entero, 1 o más.",
  "account.shared.limits.hint": "Al llegar a cualquiera de los límites, el enlace se pausa. Súbelo y el enlace vuelve a funcionar.",

  // Shared: deleting a link.
  "account.shared.confirm.cancel": "Cancelar",
  "account.shared.confirm.trashTitle": "¿Mover este enlace a la papelera?",
  "account.shared.confirm.trashBody":
    "El enlace deja de funcionar para todos de inmediato. Puedes restaurarlo desde la papelera, abajo, hasta que se elimine definitivamente; mientras tanto sigue contando en tu almacenamiento. Tu copia en el editor no cambia.",
  "account.shared.confirm.trash": "Mover a la papelera",
  "account.shared.confirm.deleteTitle": "¿Eliminar este enlace?",
  "account.shared.confirm.deleteBody":
    "El enlace deja de funcionar para todos y se elimina la imagen compartida. Tu copia en el editor no cambia. Esto no se puede deshacer.",
  "account.shared.confirm.delete": "Eliminar",

  // Shared: the trash under the list.
  "account.shared.trash.restored": "Enlace restaurado",
  "account.shared.trash.emptied": "Papelera vaciada",

  // Import / Export: words several formats share.
  "account.export.importing": "Importando…",
  "account.export.exporting": "Exportando…",
  "account.export.importFormat": "Importar {extension}",
  "account.export.exportFormat": "Exportar como {extension}",
  "account.export.retry": "Intentar de nuevo",

  // Import / Export: the .ihorse project.
  "account.export.project.title": "Proyecto de Image Horse (.ihorse)",
  "account.export.project.body":
    "Guarda tus capas, máscaras, texto y formas para seguir editando en otro dispositivo. También se guardan las capas ocultas y lo que oculta una máscara, así que podrá verlos cualquiera a quien le envíes el archivo.",
  "account.export.project.save": "Guardar proyecto",
  "account.export.project.saving": "Guardando…",
  "account.export.project.open": "Abrir proyecto",
  "account.export.project.opening": "Abriendo…",
  "account.export.project.sample": "Explorar un proyecto de ejemplo",
  "account.export.project.sampleLoading": "Cargando…",
  "account.export.project.sampleFailed": "No se pudo cargar el proyecto de ejemplo.",
  "account.export.project.opened": {
    one: "Se abrió como foto nueva · {count} capa",
    other: "Se abrió como foto nueva · {count} capas",
  },
  "account.export.project.failed": "No se pudo abrir ese proyecto. {reason}",
  "account.export.project.failedBusy":
    "No se pudo abrir ese proyecto. Se estaba cargando otra foto al mismo tiempo.",
  "account.export.project.timedOut": "Abrir el proyecto tardó demasiado. Es posible que aún termine de abrirse.",

  // Import / Export: OpenRaster.
  "account.export.import.title": "Importar",
  "account.export.import.body":
    "Abre un proyecto OpenRaster (.ora) como foto nueva, con todas sus capas. La foto que tienes abierta no cambia.",
  "account.export.import.done": {
    one: "Se importó como foto nueva · {count} capa",
    other: "Se importó como foto nueva · {count} capas",
  },
  "account.export.import.failed": "No se pudo importar ese archivo .ora. {reason}",
  "account.export.import.failedBusy":
    "No se pudo importar ese archivo .ora. Se estaba cargando otra foto al mismo tiempo.",
  "account.export.import.timedOut": "La importación tardó demasiado. Es posible que aún termine.",
  "account.export.export.title": "Exportar",
  "account.export.export.body":
    "Exporta el proyecto completo (todas las capas, con su máscara y su superposición de color) a OpenRaster (.ora), un formato abierto con capas que se abre en Krita, GIMP y otros editores. El texto y las formas pasan a ser píxeles en el archivo y aquí siguen siendo editables.",

  // Import / Export: Photoshop.
  "account.export.psd.body":
    "Abre un PSD como foto nueva con sus capas, o exporta todas las capas como PSD. Al importar, los grupos, las máscaras y los modos de fusión se acoplan en capas simples; al exportar, el texto y las formas editables pasan a ser píxeles.",
  "account.export.psd.file": "Importar archivo .psd",

  // Import / Export: formats that plugins add.
  "account.export.more.title": "Más formatos",
  "account.export.more.body":
    "Otros formatos con capas vienen como complementos. Agrega uno en Configuración → Complementos y aquí aparecerán sus botones Importar y Exportar.",
  "account.export.more.open": "Abrir Complementos",
  "account.export.plugin.title": "{format} (complemento {plugin})",
  "account.export.plugin.body":
    "{description} Abre uno como foto nueva con sus capas, o exporta el proyecto completo, con todas las capas, como {extension}.",
  "account.export.plugin.imported": "Se importó {extension} como foto nueva",
  "account.export.plugin.restored": { one: "Se recuperó {count} capa.", other: "Se recuperaron {count} capas." },
  "account.export.plugin.failed": "No se pudo importar ese archivo {extension}.",

  // Plugins: the pane.
  "account.plugins.title": "Complementos",
  "account.plugins.body":
    "Funciones adicionales que no son de Image Horse y están desactivadas hasta que las actives. Un complemento se guarda solo en este dispositivo, nunca se envía a ningún lado y nunca se descarga si no lo agregas tú. Tus píxeles siguen sin salir del navegador.",
  "account.plugins.allow.title": "Permitir complementos",
  "account.plugins.allow.body":
    "El interruptor general. Mientras esté en No, ningún complemento está activo, sin importar su propio interruptor, y nada de lo que agrega un complemento aparece en ninguna parte.",

  // Plugins: adding one.
  "account.plugins.add.title": "Agregar un complemento",
  "account.plugins.add.body":
    "Un complemento es un archivo JavaScript de un proyecto aparte, como el complemento Photoshop PSD. Descarga el archivo de ese proyecto y agrégalo aquí, o pega su enlace. Se guarda en este navegador y tiene el mismo acceso que la app, así que agrega solo complementos en los que confíes.",
  "account.plugins.add.file": "Agregar desde archivo",
  "account.plugins.add.adding": "Agregando…",
  "account.plugins.add.fileInput": "Archivo del complemento",
  "account.plugins.add.linkLabel": "O agrega desde un enlace",
  "account.plugins.add.link": "Agregar desde enlace",
  "account.plugins.add.done": "Se agregó {name} v{version}",
  "account.plugins.add.doneBody": "Agrega {formats}. Activa “Permitir complementos” arriba si está en No.",
  "account.plugins.add.tooLarge": "Ese archivo es demasiado grande para ser un complemento (más de 4 MB).",
  "account.plugins.add.failed": "No se pudo agregar ese complemento.",

  // Plugins: the ones on this device.
  "account.plugins.yours.title": "Tus complementos",
  "account.plugins.yours.empty": "Aún no hay nada. Cada complemento que agregues aparece aquí con su propio interruptor.",
  "account.plugins.yours.allowed":
    "Un complemento de formato agrega su tipo de archivo a la ventana Exportar y a Configuración → Importar / Exportar.",
  "account.plugins.yours.blocked": "Activa “Permitir complementos” arriba para usar cualquiera de estos.",
  "account.plugins.row.format": "Importar y exportar {extension}",
  "account.plugins.row.adds": "Agrega: {formats}",
  "account.plugins.row.fromLink": "agregado desde <url>{url}</url>",
  "account.plugins.row.fromFile": "agregado desde un archivo",
  "account.plugins.row.homepage": "sitio web",
  "account.plugins.row.remove": "Quitar",
  "account.plugins.row.removeNamed": "Quitar {name}",
  "account.plugins.row.removed": "Se quitó {name}",
  "account.plugins.row.removeFailed": "No se pudo quitar ese complemento.",
  "account.plugins.note":
    "Al quitar un complemento se elimina su archivo de este navegador. Si agregas un archivo más nuevo con el mismo id de complemento, reemplaza al anterior. En docs/08-Plugins.md se explica cómo se escribe un complemento.",

  // Connections: signing in.
  "account.connections.checking": "Verificando tu sesión…",
  "account.connections.signIn": "Inicia sesión para conectar una app de IA",

  // Connections: the switch.
  "account.connections.title": "Conectar una app de IA · Beta",
  "account.connections.body": "Deja que Claude, Cursor y otras apps de IA trabajen con tu cuenta de Image Horse.",
  "account.connections.switch.label": "Permitir que apps de IA usen mi cuenta",
  "account.connections.switch.offline":
    "Este navegador está en “Todo en tu navegador”. Primero activa las funciones en línea en Seguridad.",
  "account.connections.switch.wentOff": "Se desactivó cuando un dispositivo cambió a “Todo en tu navegador”.",
  "account.connections.switch.hint":
    "Al desactivarlo se corta el acceso de inmediato, aunque una app todavía tenga un token.",
  "account.connections.switch.otherDevices":
    "Cambiar un dispositivo a “Todo en tu navegador” también desactiva esto, siempre que tenga conexión en ese momento.",
  "account.connections.switch.failed": "No se pudo cambiar. Intenta de nuevo.",

  // Connections: the address and what it allows.
  "account.connections.url.title": "URL de conexión",
  "account.connections.url.copy": "Copiar URL",
  "account.connections.url.copied": "URL copiada",
  "account.connections.url.none": "Aún no está activada.",
  "account.connections.url.claude": "Claude: agrega un conector personalizado con esta URL y luego inicia sesión.",
  "account.connections.url.cursor":
    "Cursor: agrega un servidor MCP remoto con esta URL en Tools & MCP y luego inicia sesión.",
  "account.connections.copyFailed": "No se pudo copiar. Selecciona el texto y cópialo.",
  "account.connections.can.title": "Qué puede hacer una app de IA",
  "account.connections.can.body":
    "Ver tu uso, tus enlaces, tu paleta, tus estilos de texto recientes, tus recetas de exportación, los totales de tus copias de seguridad y tu bandeja de entrada de Transferir. Administrar tus enlaces y tu paleta, guardar recetas y enviar una imagen a tu bandeja. Si elimina un enlace, va a la papelera.",
  "account.connections.can.limits":
    "Las fotos de tu galería se quedan en tu navegador. Las apps de IA no pueden abrirlas, ejecutar tareas de IA, cambiar la facturación, eliminar copias de seguridad ni entrar a la cuenta de otra persona.",
  "account.connections.prompts.title": "Prueba esto después de conectar",
  "account.connections.prompts.account": "¿Qué hay en mi cuenta de Image Horse?",
  "account.connections.prompts.palette": "Agrega #1f6feb a mi paleta",
  "account.connections.prompts.send": "Envía esta imagen a Image Horse",
  "account.connections.prompts.copy": "Copiar mensaje",
  "account.connections.prompts.copied": "Mensaje copiado",

  // Connections: recent activity.
  "account.connections.activity.title": "Actividad reciente",
  "account.connections.activity.loading": "Cargando actividad…",
  "account.connections.activity.empty": "Ninguna app de IA ha usado tu cuenta todavía.",
  "account.connections.activity.app": "App",
  "account.connections.activity.tool": "Herramienta",
  "account.connections.activity.time": "Hora",
  "account.connections.activity.result": "Resultado",
  "account.connections.activity.ok": "Correcto",
  "account.connections.activity.error": "Error",

  // Beta.
  "account.beta.title": "Funciones beta",
  "account.beta.body":
    "Funciones sin terminar que puedes activar en este dispositivo antes de que lleguen a todos. Cada una está desactivada hasta que la actives, y activarla no cambia nada para nadie más: tus elecciones se guardan en este navegador y nunca se envían a ningún lado. Puede haber detalles por pulir: una función beta puede cambiar o desaparecer entre versiones.",
  "account.beta.empty": "No hay nada en beta por ahora. Cuando haya algo, aparecerá aquí.",
  "account.beta.reload": "Recarga la página después de cambiar esto: se lee al iniciar la app.",
  "account.beta.invite.copy": "Copiar enlace de invitación",
  "account.beta.invite.copied": "Enlace de invitación copiado",
  "account.beta.invite.toast": "Enlace de invitación copiado: activa {feature}",
  "account.beta.voice.title": "Comandos de voz",
  "account.beta.voice.body":
    "Di un comando en inglés o escríbelo. Están activados de forma predeterminada; su interruptor, y dónde se convierte tu voz en texto, están en Seguridad.",
  "account.beta.voice.open": "Abrir configuración de voz",
  "account.beta.note":
    "Un enlace de invitación activa una función para quien lo abra, en el dispositivo donde lo abra. Para salir, se puede elegir No arriba o abrir la app con <code>?beta=none</code>, que las desactiva todas.",

  // Feature flags.
  "account.flags.column.flag": "Interruptor de función",
  "account.flags.column.change": "Cambiar",
  "account.flags.on": "SÍ",
  "account.flags.off": "NO",
  "account.flags.overridden": "MODIFICADO",
  "account.flags.defaultOn": 'SÍ de forma predeterminada, "0" desactiva',
  "account.flags.defaultOff": 'NO de forma predeterminada, "1" activa',
  "account.flags.unset": "sin valor",
  "account.flags.stored": 'guardado "{value}"',
  "account.flags.reset": "Restablecer",
  "account.flags.disable": "Desactivar",
  "account.flags.enable": "Activar",
  "account.flags.gpu.probing": "<b>WebGPU en este equipo: </b>comprobando…",
  "account.flags.gpu.available":
    "<b>WebGPU en este equipo: </b>disponible — {adapter} · textura máx. {texture} · workgroup X máx. {workgroup}",
  "account.flags.gpu.unavailable": "<b>WebGPU en este equipo: </b>no disponible — {reason}",
  "account.flags.gpu.note":
    "Esto depende del hardware, no de un ajuste. El interruptor de arriba solo decide si la app lo usa.",
  "account.flags.someOverridden":
    "Hay uno o más interruptores modificados en este perfil del navegador. Recarga para aplicarlos; se mantienen hasta que los restablezcas.",
  "account.flags.allDefault": "Todos los interruptores están en su valor predeterminado.",
  "account.flags.reload": "Los cambios necesitan recargar la página: se leen al iniciar los módulos, no en cada cuadro.",

  // Current Image: the hashes.
  "account.image.none": "No hay ninguna imagen seleccionada.",
  "account.image.copy": "Copiar",
  "account.image.recompute": "Recalcular",
  "account.image.computing": "calculando…",
  "account.image.canvasHash.title": "SHA-256 del lienzo actual",
  "account.image.canvasHash.body": "hash de los píxeles actuales; cambia con cada edición",
  "account.image.originalHash.title": "SHA-256 del original",
  "account.image.originalHash.body": "clave de contenido del archivo original sin cambios (IndexedDB)",

  // Current Image: the file.
  "account.image.name": "Nombre",
  "account.image.mimeType": "Tipo MIME",
  "account.image.photoKey": "Clave de la foto",
  "account.image.originalSize": "Tamaño original",
  "account.image.currentSize": "Tamaño actual",
  "account.image.originalBytes": "Bytes del original",
  "account.image.currentBytes": "Bytes actuales",
  "account.image.canvasBytes": "Bytes del lienzo en PNG",

  // Current Image: what the camera wrote.
  "account.image.exif.title": "Metadatos de captura (EXIF)",
  "account.image.exif.none": "El original no tiene metadatos EXIF.",
  "account.image.exif.noneInFormat": "El original no tiene metadatos EXIF ({mimeType} no los incluye).",
  "account.image.exif.camera": "Cámara",
  "account.image.exif.lens": "Lente",
  "account.image.exif.taken": "Fecha de captura",
  "account.image.exif.exposure": "Exposición",
  "account.image.exif.orientation": "Orientación",
  "account.image.exif.software": "Software",
  "account.image.exif.noGps": "ninguno",
  "account.image.exif.gpsWarning":
    "La foto incluye su ubicación. Para quitar todos los metadatos o solo el GPS al exportar, ve a Configuración → Seguridad.",

  // Current Image: the edits.
  "account.image.undoSteps": "Pasos para deshacer",
  "account.image.redoSteps": "Pasos para rehacer",
  "account.image.modified": "Modificada",
  "account.image.modifiedYes": "sí, falta sincronizar",
  "account.image.modifiedNo": "no",
  "account.image.archive":
    "El archivo completo de ediciones (lienzo + deshacer/rehacer + capas + superposiciones) se sube al almacenamiento de Convex con la clave de la foto; los originales se identifican por su SHA-256. El hash del lienzo de arriba identifica los píxeles actuales dentro de ese archivo.",

  // Storage.
  "account.storage.title": "S3 / Alojamiento",
  "account.storage.body":
    "Conecta el lugar donde se guardan tus originales en resolución completa. Solo Pro: en el plan gratuito y la demo, los originales se quedan en el dispositivo.",
  "account.storage.loading": "Cargando tu plan…",
  "account.storage.signIn":
    "Inicia sesión con una cuenta Pro para conectar almacenamiento en la nube para tus originales.",
  "account.storage.pro.title": "Función Pro",
  "account.storage.pro.body":
    "Conectar almacenamiento en la nube para los originales en resolución completa es parte de Pro. En el plan gratuito tus ediciones se sincronizan, pero los originales se quedan en tu dispositivo. Cambia de plan en <b>Plan y facturación</b> para conectar un proveedor.",
  "account.storage.provider.s3": "Tu propio bucket de AWS: tus archivos nunca pasan por nuestros servidores.",
  "account.storage.provider.uploadthing": "Alojamiento administrado: sin configurar nada, con 5 GB incluidos.",
  "account.storage.provider.r2": "Almacenamiento compatible con S3, sin cargos por transferencia de salida.",
  "account.storage.connect": "Conectar",
  "account.storage.comingSoon": "Próximamente",
  "account.storage.note":
    "Las conexiones llegarán pronto. Cuando las subidas estén listas, al conectar un proveedor aquí se guardará en él cada original que subas.",

  // AI Usage.
  "account.usage.title": "Uso de IA",
  "account.usage.body":
    "Tareas que se hacen con Replicate: quitar fondo, quitar objetos y extraer texto de una imagen. Todo lo demás en el editor funciona en tu equipo y nunca se cuenta aquí.",
  "account.usage.loading": "Cargando tu uso…",
  "account.usage.signIn":
    "Inicia sesión para ver tu uso. Las tareas de IA necesitan una cuenta porque funcionan en equipos de terceros y cada una cuesta dinero; todas las demás herramientas funcionan sin iniciar sesión.",
  "account.usage.notIncluded":
    "Tu plan no incluye tareas de IA. Un plan superior agrega quitar fondo, quitar objetos y extraer texto.",
  "account.usage.limits.title": "Límites de uso",
  "account.usage.limits.info":
    "Hay dos límites: uno diario, para que un solo día no agote el mes, y uno mensual, que limita lo que cuesta mantener el plan.",
  "account.usage.limits.note": "Se aplica el límite al que llegues primero.",
  "account.usage.today": "Hoy",
  "account.usage.month": "Este mes",
  // {time} is one of the four under it.
  "account.usage.resets": "se renueva en {time}",
  "account.usage.spent": "Límite agotado. Podrás hacer más tareas en {time}.",
  "account.usage.time.underMinute": "menos de un minuto",
  "account.usage.time.minutes": "{minutes} min",
  "account.usage.time.hours": "{hours} h {minutes} min",
  "account.usage.time.days": "{days} d {hours} h",

  // Super User.
  "account.superUser.title": "Superusuario",
  "account.superUser.body":
    "Mira la app como si tuvieras otro tipo de cuenta. Esto cambia lo que ves TÚ, en este dispositivo, y nada más: tu cuenta, tus archivos y lo que permite el servidor no cambian. Usa <b>Aplicar</b>, abajo, para cambiar el nivel real de tu cuenta, o <b>Restablecer configuración</b> para salir de la vista previa.",
  "account.superUser.tier.demo": "Sin sesión",
  "account.superUser.tier.loggedIn": "Con sesión",
  "account.superUser.tier.paid": "De pago",
  "account.superUser.why":
    "Puedes ver los niveles inferiores al tuyo, nunca los superiores: verías botones que el servidor rechaza.",
  "account.superUser.gets.gallery": "Galería / sesión",
  "account.superUser.gets.images": { one: "{count} imagen", other: "{count} imágenes" },
  "account.superUser.gets.storage": "Almacenamiento de archivos",
  "account.superUser.gets.layers": "Capas / imagen",
  "account.superUser.gets.ai": "IA de Replicate",
  "account.superUser.gets.yes": "sí",
  "account.superUser.testUsername": "Usuario de prueba",
  "account.superUser.testPassword": "Contraseña de prueba",

  // Shared: the trash view itself.
  "account.trash.title": "Papelera",
  "account.trash.empty": "Vaciar papelera",
  "account.trash.none": "La papelera está vacía.",
  "account.trash.list": "Elementos en la papelera",
  "account.trash.restore": "Restaurar",
  "account.trash.restoreItem": "Restaurar {name}",
  "account.trash.delete": "Eliminar ahora",
  "account.trash.deleteItem": "Eliminar {name} ahora",
  "account.trash.confirm.title": "¿Vaciar la papelera?",
  "account.trash.confirm.body": {
    one: "Se eliminará definitivamente {count} elemento ({size}). Esto no se puede deshacer.",
    other: "Se eliminarán definitivamente {count} elementos ({size}). Esto no se puede deshacer.",
  },
} as const satisfies Overlay<typeof source>;
