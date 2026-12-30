import type { Complete } from "../words";
import type { architecture } from "../en-US/architecture";

export default {
  // The opening.
  "eyebrow": "Arquitectura · en la {version}, {date}",
  "title": "Una mitad es el editor. La otra mitad es opcional.",
  "lede":
    "Todo lo que está dentro del recuadro de línea continua funciona en tu pestaña. Quita por completo el de línea discontinua y lo que queda sigue siendo un editor de imágenes completo. No es un modo de emergencia: es el editor gratuito que recibe todo el mundo.",

  // The tier filter. The notes are factual claims: see NOTES in Architecture.tsx.
  "filter.label": "Mostrar la arquitectura para un tipo de usuario",
  "filter.all": "Arquitectura completa",
  "filter.all.sub": "todos los planos",
  "filter.demo": "Sin sesión",
  "filter.demo.sub": "solo el navegador",
  "filter.free": "Con sesión",
  "filter.free.sub": "+ sincronizar y compartir",
  "filter.pro": "De pago",
  "filter.pro.sub": "+ pasadas de IA",
  "note.all": "Todo, incluidas las partes que aún no están construidas.",
  "note.demo":
    "Sin cuenta, y ninguna foto va nunca a un servidor: cada edición se hace en tu computadora. El SDK de Clerk sí llama a sus propios servidores al cargar, así que no es una página sin red. El plano de línea discontinua queda cerrado, salvo por una Beta: Vincular un teléfono le pide al servidor que presente tu teléfono a este navegador, y luego las fotos van directo de uno a otro. Los comandos de voz (Beta) van al servicio de voz de tu propio navegador, no a nosotros, y nunca llevan una foto. Este es el editor que recibe todo el mundo, y es el editor entero.",
  "note.free":
    "Iniciar sesión añade la sincronización, el historial y los enlaces compartidos y, como Betas, una papelera para esos enlaces y el envío de fotos desde tu teléfono. El proxy de IA sigue apagado: en este nivel no se envía nada a Replicate.",
  "note.pro":
    "Todo lo que está disponible hoy. De pago es el único derecho de acceso con el que una foto tuya llega a un servidor de inferencia. Un administrador tiene acceso a todo esto por su rol, no por una compra.",

  "take.mermaid": "Descargar el archivo .mermaid",
  "take.pdf": "Descargarlo en PDF",
  "take.doc": "Leer el documento completo de arquitectura",
  "take.foot": "flowchart TB · el subgrafo de línea discontinua es el plano que puedes cortar · el PDF tiene una página",

  // The figures and the strip along the foot of a sheet.
  "fig.head": "Fig. {number} · {title}",
  "fig.map": "Mapa del sistema",
  "fig.parts": "Lista de piezas",
  "fig.signal": "Recorrido de la señal",
  "fig.database": "Base de datos",
  "strip.fig": "Fig.",
  "strip.fig.value": "{number} de {total}",
  "strip.title": "Título",
  "strip.solid": "Línea continua",
  "strip.solid.value": "Funciona en tu pestaña",
  "strip.dashed": "Línea discontinua",
  "strip.dashed.value": "Un servidor, opcional",
  "strip.rev": "Rev.",
  "strip.pipeline": "Proceso del registro de operaciones",
  "strip.calls": "Llamadas al servidor",
  "strip.calls.value": "Ninguna",
  "strip.since": "Activo desde",

  // Fig. 1, the browser.
  "browser.tab": "Navegador <span>ningún servidor en el camino de la edición · un solo motor de {size} KB</span>",
  "ui.title": "Plano de interfaz",
  "ui.shell": "AppShell: solo composición y disposición",
  "ui.registry": "Registro de herramientas: {count} módulos registrados; el enrutamiento sigue conectado a mano en AppShell",
  "ui.hooks": "Hooks de sesión: imagen · selección · lienzo · máscara · cambiar tamaño y comprimir · formas",
  "ui.stores": "{count} stores de Zustand: {names}",
  "store.ui": "interfaz",
  "store.view": "vista",
  "store.tool": "herramienta",
  "store.gallery": "galería",
  "store.annotation": "anotación",
  "store.guides": "guías",
  "store.perspective": "perspectiva",
  "store.textBox": "cuadro de texto",
  "store.cornerFocus": "esquina activa",
  "store.exportLimit": "límite de exportación",
  "store.batchCrop": "recorte por lote",
  "store.batchGroup": "grupo del lote",
  "store.batchRedact": "censura por lote",
  "store.batchResize": "tamaño por lote",
  "store.batchStrip": "quitar datos por lote",
  "store.batchView": "vista del lote",
  "store.branches": "ramas del historial",
  "store.undo": "historial de deshacer",
  "store.look": "estilo",
  "store.compare": "comparación de capturas",
  "store.svg": "código SVG",
  "store.zip": "recetas ZIP",
  "compute.title": "Plano de cálculo",
  "compute.sub": "donde se tocan los píxeles",
  "compute.engine":
    "<b>Worker del motor</b>: el motor y el lienzo viven aquí, fuera del hilo principal. Bloqueo del hilo principal por operación pesada: 129–137 ms → 0.",
  "compute.wasm": "<b>Motor WASM, stamp_tool</b>: kernels, TileBuffer, OpLog, PatchMatch",
  "compute.describer":
    "<b>Descriptor local</b>: pone nombre a una foto según lo que hay en ella, dentro del motor. Sin cuenta y sin costo por imagen.",
  "compute.codec": "Worker de códecs: codificación WebP/JPEG · miniaturas de la galería",
  "compute.fonts": "Fuentes: tres familias servidas como archivos estáticos y registradas en el motor al ejecutarse",
  "compute.rayon": "grupo de workers rayon: probado y descartado, 8–31× más lento que el kernel de un solo hilo",
  "compute.webgpu":
    "Backend WebGPU: el desenfoque de la imagen completa, tras un interruptor Beta, y de vuelta a la CPU ante cualquier fallo",
  "persist.title": "Plano de persistencia",
  "persist.originals": "originals: direccionados por contenido (SHA-256), inmutables",
  "persist.opLogs": "opLogs + keyframes: el formato de operaciones va por la v{version}",
  "persist.manifest": "manifiesto de la galería",
  "persist.cache": "renderCache: desechable",
  "browser.foot":
    "Además, localStorage para preferencias ligeras y una capa de sincronización sobre ambos: un BroadcastChannel mantiene al día todas las pestañas de este dispositivo y, solo con la sesión iniciada, Convex lleva los mismos tres documentos a tus otros dispositivos. Tus fotos no están ahí.",
  "cut": "corta aquí: el editor sigue funcionando",

  // Fig. 1, the network.
  "network.tab": "Red <span>opcional, solo añade · el único lugar al que puede viajar una foto tuya</span>",
  "part.clerk.sub": "identidad",
  "part.convex.sub": "configuración entre dispositivos · derechos de acceso · galería",
  "part.proxy.title": "Proxy de IA → Replicate",
  "part.proxy.sub": "el servidor guarda la clave del proveedor",
  "part.share.title": "Entrega de enlaces compartidos",
  "part.share.sub": "ShareViewer · conteo de vistas, solo fecha y hora",
  "part.inbox.title": "Bandeja de entrada de Transferir",
  "part.inbox.sub": "Beta · teléfono → tu computadora · solo para su dueño",
  "part.pair.title": "Vincular un teléfono",
  "part.pair.sub": "Beta · el servidor presenta a los dos · las fotos van de dispositivo a dispositivo por WebRTC",
  "part.speech.title": "Servicio de voz del navegador",
  "part.speech.sub":
    "Beta · Comandos de voz · una frase de audio a Google, Microsoft o Apple · nunca una foto, nunca nuestro servidor",

  // Fig. 2, the parts.
  "parts.heading": "Qué hay en cada plano",
  "parts.deck":
    "Tres palabras, separadas desde la v8.90: un <b>nivel</b> es lo que pagó una cuenta, un <b>rol</b> es lo que se le confía a una persona y un <b>derecho de acceso</b> es lo que esta sesión puede usar. Los tres los decide el servidor.",
  "parts.count": { one: "A{group} · {count} pieza", other: "A{group} · {count} piezas" },
  "parts.soon": "pronto",
  "parts.foot":
    "Aquí, el inicio de sesión de Clerk no es un webhook. El cliente llama a <code>users.upsert</code> cuando el puente de autenticación de Convex está listo, y eso es lo que de verdad crea la fila de <code>users</code>. Quién es administrador se lee de <code>ADMIN_EMAILS</code> en el despliegue, nunca del navegador.",

  "group.client": "Capa del cliente",
  "group.client.sub": "funciona por completo en el navegador",
  "part.react.title": "App de React",
  "part.react.sub": "Vite + React 19 · SPA estática en Vercel",
  "part.canvas.title": "Motor del lienzo",
  "part.canvas.sub": "Worker del motor · volcado sin copias a un OffscreenCanvas",
  "part.state.title": "Estado con Zustand",
  "part.state.sub": "{stores} stores · selectores atómicos · preferencias guardadas en IndexedDB",

  "group.wasm": "Capa de procesamiento WASM",
  "group.wasm.sub": "Rust en el cliente, un solo binario",
  "part.core.sub": "ImageBuffer · pila de capas · composición / máscara",
  "part.paint.sub": "Pincel / borrador / máscara · desenfocar / pixelar / censurar",
  "part.annotations.sub": "Texto y formas editables por encima · selección con varita mágica, con bordes y con lazo",
  "part.stamp.sub": "Pincel de clonar · voltear / girar / cambiar tamaño / recortar",
  "part.filters.sub": "Brillo · contraste · saturación · sombras / luces · enfocar · desenfoque gaussiano",
  "part.levels.sub":
    "Negros / blancos / medios tonos · un preajuste es una pila de filtros · Ajustes calculados a partir de una copia intacta · un único espacio de vista previa compartido",
  "part.perspective.sub":
    "Deformación por cuatro esquinas de una capa entera: píxeles, texto y formas en un paso, con el texto aún editable · homografía resuelta en Rust",
  "part.drawing.sub": "Flechas / formas / bézier · 3 tipografías, registradas al ejecutarse, rasterizadas en Rust",
  "part.describe.sub": "Descripción local de imágenes: pone nombre a una foto según su contenido, sin cuenta",
  "part.diff.sub":
    "Compara dos fotos píxel por píxel · huellas de fotos parecidas en las 8 orientaciones para Buscar duplicadas · Copiar estilo se lee del registro de operaciones · Tono automático a partir del histograma",
  "part.codec.sub": "Codificación PNG (Rust) · PNG con paleta · instantáneas para deshacer · registro de operaciones en formato v{opFormat}",
  "part.exif.sub": "Datos de cámara leídos, conservados o quitados · comprobado byte a byte contra la versión en JavaScript · Beta",
  "part.ops.sub": "Registro de operaciones · búfer de teselas · relleno del Borrador mágico",
  "part.simd.sub": "Kernels v128/f32x4 · alternativa escalar",

  "group.identity": "Identidad y derechos de acceso",
  "group.identity.sub": "Clerk decide quién; el servidor decide qué",
  "part.clerkAuth.sub": "proveedor de identidad",
  "part.loggedOut.title": "Sin sesión",
  "part.loggedOut.sub": "acceso: none · anónimo · 12 fotos",
  "part.loggedIn.title": "Con sesión",
  "part.loggedIn.sub": "acceso: free · 24 fotos",
  "part.paid.title": "De pago",
  "part.paid.sub": "acceso: paid · nivel pro o team · Stripe",
  "part.admin.title": "Administrador",
  "part.admin.sub": "un rol, no un nivel: con derecho a paid, según ADMIN_EMAILS en el servidor",

  "group.functions": "Funciones de Convex",
  "group.functions.sub": "solo con sesión iniciada, salvo la vinculación",
  "part.users.sub": "fila de la cuenta · me() con nivel, rol y derecho de acceso",
  "part.entitlement.sub": "la única escala: none → free → paid · una vista previa solo puede quitar",
  "part.photoEdits.sub": "guardar / getEdit",
  "part.ai.sub": "envío a Replicate · 3 modelos de edición, 6 modelos de imagen",
  "part.aiJobs.sub": "estado del trabajo (useQuery) · topes diarios y mensuales",
  "part.aiJobFiles.sub": "los archivos de IA caducan 7 días después del trabajo · es un simulacro hasta que se active",
  "part.shares.sub": "enlaces compartidos públicos · pausa, tope de vistas, caducidad",
  "part.trash.sub": "papelera Beta de enlaces compartidos · 7 días gratis, 30 de pago · la purga es un simulacro hasta que se active",
  "part.transfers.sub": "bandeja Beta de teléfono → computadora · 50 fotos, 50 MB cada una",
  "part.pairSessions.sub": "vinculación Beta · sin iniciar sesión, sin id de usuario · cada fila se borra sola a los 5 o 30 minutos",
  "part.storageUsage.sub": "un conteo exacto de los bytes guardados de cada cuenta",
  "part.mcp.sub": "un endpoint MCP para apps de IA · desactivado de forma predeterminada, todas las rutas responden 404",
  "part.textHistory.sub": "textos recientes",
  "part.sync.sub": "configuración entre dispositivos · compare-and-set sobre rev",
  "part.userColors.sub": "paleta de colores guardada · 32 por usuario",
  "part.stripe.sub": "pago / portal · estado del plan",
  "part.http.sub": "enrutador de webhooks · Replicate + Stripe, verificados con HMAC",

  "group.storage": "Almacenamiento",
  "part.indexedDb.sub": "Originales · direccionados por contenido con SHA-256 · tu computadora",
  "part.fileStorage.sub": "Archivos de ediciones · enlaces compartidos · imágenes de IA · transferencias del teléfono · un servidor",

  "group.ai": "IA",
  "group.ai.sub": "Replicate, solo de pago",
  "part.rembg.sub": "quitar el fondo",
  "part.ocr.sub": "extraer texto",
  "part.removeObject.sub": "quitar objetos (con máscara, LaMa)",
  "part.create.title": "Crear imagen con IA",
  "part.upscale.sub": "ampliación 4×",

  "group.events": "Gestores de eventos",
  "group.events.sub": "webhooks",
  "part.stripeHook.title": "Webhook de Stripe",
  "part.stripeHook.sub": "cambios de suscripción → subscriptions",
  "part.replicateHook.title": "Webhook de Replicate",
  "part.replicateHook.sub": "IA terminada → estado + limpieza protegida de referencias",

  // Fig. 3, one edit through the op-log pipeline.
  "signal.heading": "Una edición, de principio a fin.",
  "signal.deck":
    "Todos los pasos de abajo ocurren en tu pestaña. El proceso del registro de operaciones está activo desde la v7.36, y ninguna etapa puede dejar tirado al editor: cuando el registro no puede responder por sí mismo, sigue el deshacer anterior, por instantáneas.",
  "step.draw.stage": "Plano de interfaz",
  "step.draw.title": "Dibujas",
  "step.draw.text": "El trazo pasa al worker del motor, fuera del hilo principal.",
  "step.commit.stage": "Cálculo",
  "step.commit.title": "El motor lo confirma",
  "step.commit.text":
    "Rust pinta en un único búfer compartido. Es un solo binario WASM, así que no se copia nada entre módulos.",
  "step.record.stage": "Registro de operaciones",
  "step.record.title": "Se registra la edición",
  "step.record.text":
    "Las operaciones de píxeles se registran en los puntos de confirmación. El texto y las formas se comparan cuando se recompone la imagen.",
  "step.save.stage": "Persistencia",
  "step.save.title": "Se guarda",
  "step.save.text":
    "Unos 2 segundos después de cada volcado: bloques de operaciones, keyframes PNG y un manifiesto, en una sola transacción de Dexie.",
  "step.undo.stage": "Deshacer",
  "step.undo.title": "Cambias de idea",
  "step.undo.text":
    "El registro solo se reproduce cuando el hash de la imagen coincide con él byte a byte. Si no, toma el relevo el deshacer por instantáneas: 50 pasos, 512 MB.",

  "why.title": "Por qué está construido así",
  "why.deck":
    "Hay más de 110 registros de decisiones en <code>docs/adr</code>. Estas dan forma a los dibujos de esta página.",
  "why.binary.q": "¿Por qué un solo binario WASM?",
  "why.binary.a":
    "Con módulos separados, cada operación copiaría el búfer de píxeles entero de una memoria a otra. Un solo binario comparte un solo búfer.",
  "why.codecs.q": "¿Por qué los códecs del navegador para JPEG, WebP y AVIF?",
  "why.codecs.a":
    "El navegador ya tiene codificadores acelerados por hardware. Rust se ocupa de PNG, que no tiene pérdida y hace falta para exportar con exactitud de píxel.",
  "why.undo.q": "Dos mecanismos para deshacer, uno con autoridad",
  "why.undo.a":
    "Las instantáneas son la base y el respaldo. El registro de operaciones se reproduce cuando puede demostrar que aún describe el documento.",
  "why.fallback.q": "El worker de códecs siempre tiene un respaldo",
  "why.fallback.a":
    "La codificación al exportar y las miniaturas de la galería van en un worker. Si no arranca, todo vuelve al hilo principal sin avisar.",
  "why.plugin.q": "Un complemento es un archivo que añades",
  "why.plugin.a":
    "Está desactivado hasta que lo añades y lo activas en Configuración › Complementos, y se guarda en este navegador.",
  "why.switches.q": "Los interruptores de emergencia se quedan",
  "why.switches.a":
    "El volcado de teselas, el deshacer por registro de operaciones y la persistencia de ese registro se pueden apagar por separado en cada perfil, hasta que el códec tenga un rodaje real en producción.",
  "why.checks.q": "Las comprobaciones crecen con el riesgo",
  "why.checks.a":
    "Un único flujo de CI elige un carril según lo que cambió: de L0, cosmético, a L3, crítico, para deshacer, persistencia y formatos guardados. Master y la ejecución nocturna son siempre L3.",
  "why.deploys.q": "Los despliegues se compilan con cada push",
  "why.deploys.a":
    "El editor y el sitio web son proyectos separados en Vercel. CI repite esas compilaciones para que un error falle allí primero.",

  // Fig. 4, the database.
  "schema.heading": "Lo que guarda el servidor, tabla por tabla.",
  "schema.deck":
    "Todas las tablas que la app lee o escribe, con sus campos e índices. Cada fila pertenece a una fila de <code>users</code>, salvo una vinculación, que no es de nadie y dura 35 minutos como máximo. Las tablas no contienen píxeles, solo referencias a archivos guardados. Sin sesión, no se sube nada de lo que editas. Con la sesión iniciada y las funciones en línea activadas, ahí puede guardarse la copia más reciente de cada foto que editas, una imagen que compartes, una foto que envías desde tu teléfono y las imágenes de un trabajo de IA. Cerrar la sesión no las elimina.",
  "schema.relations": "Relaciones entre entidades",
  "badge.users": "sincronizada con Clerk",
  "badge.shares": "lectura pública",
  "badge.shareViews": "nueva · solo fecha y hora",
  "badge.pairSessions": "Beta · sin usuario",
  "badge.mcpCalls": "inactiva por defecto",
  "table.more": { one: "+ {count} campo más", other: "+ {count} campos más" },
  "table.fewer": "Mostrar menos",
  "table.noIndexes": "ninguno",

  "coda.title": "Por qué dibujarlo así",
  "coda.lede":
    "Porque la frontera es el producto. Un editor que necesita un servidor es un editor que se puede apagar, limitar o usar en silencio para entrenar una IA. El recuadro de línea discontinua te da la sincronización, los enlaces y las pasadas de IA, y es el único lugar al que puede viajar una foto tuya. Sin sesión, ninguna foto tuya llega nunca a un servidor.",
  "coda.source":
    "El mapa de arriba está dibujado a mano a partir de <code>system-architecture.mermaid</code>, el diagrama de flujo incluido en el repositorio. Descarga el original en el recuadro al principio de la página y renderízalo donde quieras.",
} satisfies Complete<typeof architecture>;
