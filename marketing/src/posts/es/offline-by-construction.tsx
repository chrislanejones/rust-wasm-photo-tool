import PostAudio from "../../components/PostAudio";
import { external } from "../../config";
import { Link, editorUrl } from "../../i18n/Link";
import { Scene } from "../offline-by-construction.figures";
import { LookCode, SaveCode } from "../offline-by-construction.shared";
import { Figure, Out, Repo, Sources } from "../parts";

const ADR_049 = "docs/adr/049-the-service-worker-is-blocked-on-eviction-reach-not-the-precache.md";
const ADR_019 = "docs/adr/019-opt-in-precache-service-worker.md";
const ADR_061 = "docs/adr/061-sync-is-a-document-layer-and-the-archive-is-not-in-it.md";

const SCENE = {
  Network: "Red",
  "Convex · Clerk · Replicate · sample images": "Convex · Clerk · Replicate · fotos",
  "Browser tab": "Pestaña del navegador",
  "UI · engine worker · IndexedDB": "interfaz · worker del motor · IndexedDB",
  "Convex · sync": "Convex · sincronización",
  "Clerk · sign-in": "Clerk · inicio de sesión",
  "Replicate · AI": "Replicate · IA",
  "ufs.sh · sample images": "ufs.sh · fotos de muestra",
  "UI · pointer": "interfaz · puntero",
  "engine · own wasm memory": "motor · su propia memoria wasm",
  "IndexedDB · originals · op log · keyframes": "IndexedDB · originales · op log",
  "sync · sign-in · AI over the wire": "sincronización · sesión · IA por el cable",
  "offline — no wire needed here": "sin conexión: aquí no hace falta cable",
  "held · replays on reconnect": "en espera · sale al reconectar",
  "Engine worker": "Worker del motor",
  "engine · linear memory · live op log": "motor · memoria lineal · op log vivo",
  "opLogs · chunks": "opLogs · bloques",
  "oplogManifests · counts · cursor": "oplogManifests · cuentas · cursor",
  input: "entrada",
  "op log · 0 ops": "op log · 0 ediciones",
  "op log · {n} ops · cursor {n}": "op log · {n} ediciones · cursor {n}",
  "op log · {n} ops · cursor {n} — restored": "op log · {n} ediciones · cursor {n}: restaurado",
  "tab closed — engine and memory gone": "pestaña cerrada: adiós al motor",
  "one readwrite transaction": "una sola transacción de escritura",
  "oplog_restore() replays": "oplog_restore() repite todo",
  "1 · Every committed edit appends an op to the engine's log, in arrival order. It lives in the worker's own memory — nothing has touched disk yet.":
    "1 · Cada edición terminada se anota en el registro del motor, en orden de llegada. Vive en la memoria del worker: todavía nada ha tocado el disco.",
  "2 · oplogPersistence.ts debounces ~2 s after the last change (or fires at 25 unpersisted ops), encodes outside the transaction, then commits op chunks, a PNG keyframe and the manifest in one Dexie transaction. No network anywhere in this path.":
    "2 · oplogPersistence.ts espera ~2 s desde el último cambio (o arranca al juntar 25 ediciones sin guardar), codifica fuera de la transacción y luego escribe los bloques de ediciones, un fotograma clave en PNG y el manifiesto en una sola transacción de Dexie. En este camino no hay red por ningún lado.",
  "3 · The tab closes, the battery dies, the browser crashes. The worker and its memory are gone. The three stores are not — IndexedDB is on the device's disk.":
    "3 · Se cierra la pestaña, se acaba la batería, se cae el navegador. El worker y su memoria ya no están. Los tres almacenes sí: IndexedDB está en el disco del dispositivo.",
  "4 · Next open: the base keyframe and the op frames come back out, oplog_restore() replays them and seeks the persisted cursor. Undo history included. The working copy is the fallback if anything fails validation.":
    "4 · Al volver a abrir, salen el fotograma base y las ediciones, oplog_restore() las repite y va al cursor guardado. Con todo y tu historial. Si algo no pasa la validación, ahí está la copia de trabajo.",
  "Edits land in the worker's op log": "Las ediciones caen en el op log del worker",
  "~2 s later: one transaction into IndexedDB": "~2 s después: una transacción a IndexedDB",
  "The tab closes": "La pestaña se cierra",
  "Restore replays the log": "Al restaurar se repite el registro",
  "imagehorse.app origin · version.json": "origen imagehorse.app · version.json",
  Browser: "Navegador",
  "the tab · Cache Storage: js · css · html · wasm · woff2": "Cache Storage: js · css · html · wasm · woff2",
  "origin · 9 hashed assets · ~3.6 MB": "origen · 9 archivos con hash · ~3,6 MB",
  "version.json · never precached · no-store": "version.json · nunca en caché · no-store",
  "the tab · index.html": "la pestaña · index.html",
  "stamp_tool.wasm · 817 KB": "stamp_tool.wasm · 817 KB",
  "no network": "sin red",
  "build hash → skew guard": "hash de la versión → guardia de desfase",
  "1 · First visit. The shell, styles, fonts and the 817 KB engine come down from the origin — and the service worker's install step writes the same nine build-hashed files into Cache Storage.":
    "1 · Primera visita. La app, los estilos, las fuentes y el motor de 817 KB bajan del origen, y la instalación del service worker escribe esos mismos nueve archivos en Cache Storage.",
  "2 · Repeat load. Every precached asset is served from Cache Storage; the network is asked for exactly one thing, version.json, fetched no-store and never cached, so a stale shell can be caught by the skew guard.":
    "2 · Visita repetida. Todo sale de Cache Storage; a la red se le pide una sola cosa, version.json, siempre en vivo y nunca en caché, para que la guardia de desfase atrape una app vieja.",
  "3 · Offline. The origin is unreachable. The shell and engine load from cache; the editor boots to the same UI, minus the sign-in button. Sign-in, sync and sample images are the only absentees.":
    "3 · Sin conexión. No se llega al origen. La app y el motor cargan de la caché; el editor arranca igual, sin el botón de iniciar sesión. Los únicos ausentes son la sesión, la sincronización y las fotos de muestra.",
  "First visit — everything from the network": "Primera visita: todo viene de la red",
  "Repeat load — shell and engine from Cache Storage": "Visita repetida: app y motor desde Cache Storage",
  "Offline — the tab boots anyway": "Sin conexión: la pestaña arranca igual",
};

export default function OfflineByConstruction() {
  return (
    <>
      <p className="post__sourcenote">
        Describe lo que hay en la v8.85. Todo lo de abajo está leído del repositorio: <Repo path="docs/02-Architecture.md">Architecture.md</Repo>,
        el código que guarda tu trabajo y los registros de decisiones que cita.
      </p>
      <PostAudio src="/audio/offline-by-construction.mp3" minutes={12} />

      <p>
        Estaba editando una foto en un cuarto de hotel, de esos donde la clave del wifi viene en una tarjeta plastificada y la tarjeta miente. A
        medio desenfocar una matrícula, el iconito del wifi se puso gris. En casi cualquier herramienta web, ese es el momento en que aparece la
        ruedita y los últimos dos minutos de tu trabajo quedan en veremos.
      </p>

      <p>
        En Image Horse no pasó nada. No es que “aguantara el golpe”. No pasó nada, porque nada en el camino de la edición usaba internet. El motor
        que trabaja con los píxeles es un programa que corre dentro de la pestaña del navegador, en su propia trastienda. Tus fotos, y cada cambio que
        les haces, están guardados en el archivador del propio navegador. Internet solo traía el inicio de sesión, la sincronización en la nube y los
        trabajos opcionales de IA, y esos se apagan solos sin llevarse la foto con ellos.
      </p>

      <p>
        Aquí va mi dato de Azerbaiyán de este artículo, lo hayas pedido o no: el mar Caspio, a cuya orilla está Azerbaiyán, legalmente es un lago.
        Siempre fue un lago. Lo llamamos mar tanto tiempo que se le quedó el nombre. “Modo sin conexión” es un nombre de esos. No hay ningún modo. El
        editor nunca estuvo conectado.
      </p>

      <blockquote className="post__quote post__quote--pull">
        <p>Motel 5 GHz: aquí lo único que se cae es el wifi.</p>
      </blockquote>

      <h2 id="wire">Para qué servía internet, en realidad</h2>

      <p>
        La forma honesta de hablar de trabajar sin conexión es hacer la lista de lo que la necesita y lo que no, así que en vez de discutirlo lo medí.
        Serví la versión real de producción con todos los servidores externos bloqueados, y arrancó en la misma pantalla:{" "}
        <span className="fig">los mismos 166 caracteres de texto</span>, el lienzo en su sitio, y de nueve botones, ocho. El que faltaba era el de
        iniciar sesión (<Repo path={ADR_049}>ADR-049</Repo>).
      </p>

      <table className="spec">
        <caption className="spec__caption">Con la pestaña abierta y sin red.</caption>
        <thead>
          <tr>
            <th scope="col">Sigue funcionando</th>
            <th scope="col">Se apaga</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>El motor: cada herramienta, cada filtro, cada capa, deshacer y rehacer</td>
            <td className="muted">Iniciar sesión</td>
          </tr>
          <tr>
            <td>Abrir un archivo, pegar, lienzo nuevo, la galería</td>
            <td className="muted">Sincronizar con tus otros dispositivos</td>
          </tr>
          <tr>
            <td>Tus originales, tus cambios y tu historial, guardados en el navegador y a prueba de recargas</td>
            <td className="muted">Los trabajos de IA que corren en un servidor (quitar fondo, restaurar)</td>
          </tr>
          <tr>
            <td>Exportar: PNG, WebP, JPEG, y quitarle la ubicación a una foto</td>
            <td className="muted">
              Las fotos de muestra (viven en <code>ufs.sh</code>)
            </td>
          </tr>
          <tr>
            <td>Cambiar nombres con la IA del dispositivo, una vez que sus 21,8&nbsp;MB se hayan cargado</td>
            <td className="muted">Google Fonts (entra la fuente del sistema)</td>
          </tr>
        </tbody>
      </table>

      <p>
        La columna de la derecha es corta porque usar la app sin cuenta nunca fue la versión pobre. La cuenta y la sincronización son opcionales desde
        la compilación misma; sin claves configuradas, todo corre en tu dispositivo, y la documentación dice con todas sus letras que eso es{" "}
        <em>un camino soportado y no uno degradado</em>. Image Horse sin conexión es ese camino, sin el botón de iniciar sesión.
      </p>

      <Figure n={1} art={<Scene kind="cut" words={SCENE} />}>
        El cable se corta a mitad de un trazo. Los trazos siguen llegando al motor, la imagen sigue llegando a la pantalla, lo guardado sigue llegando
        al archivador; nada de eso salió nunca de la pestaña. La sincronización para, la sesión para y el otro lado se atenúa. Cuando vuelve el cable,
        sale lo que estaba en espera.
      </Figure>

      <h2 id="in-the-tab">El motor vive en la pestaña</h2>

      <p>
        Desde la <span className="fig">v8.32</span>, el motor, <code>stamp_tool</code>, 814&nbsp;432 bytes de Rust compilados a WebAssembly, corre en un
        Web Worker. Si eso te suena a chino: una pestaña del navegador normalmente tiene un solo empleado, que atiende cada clic, dibuja cada píxel y
        hace cada cuenta. Un Web Worker es un segundo empleado en la trastienda, que carga con lo pesado mientras el primero sigue atendiendo el
        mostrador. <Link to="/blog/engine-in-a-worker">El artículo anterior</Link> contaba cómo llegó el motor a la trastienda. Lo que importa aquí es
        más sencillo: la trastienda tiene su propia memoria y dibuja directo en la pantalla, por una ventana que le entregaron una sola vez. En toda
        la cadena no hay ningún servidor.
      </p>

      <p>
        Eso importa para la red por la misma razón por la que importaba para la trastienda. Un solo fotograma HD de una foto pesa{" "}
        <span className="fig">7,9&nbsp;MiB</span>. Un editor que trabaja en un servidor tiene que mandar algo así, comprimido, cada vez que cambias
        algo, y con dos rayitas de señal de hotel eso <em>es</em> el producto entero. Aquí los píxeles no viajan. Entra un trazo, sale una imagen, y el
        viaje más largo que hace cualquier cosa es de un lado de la pestaña al otro, en <span className="fig">0,100&nbsp;ms</span>.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">La otra cara de la moneda: la privacidad</p>
        <p>
          Como el motor está en la pestaña, la foto está en la pestaña. No va a un servidor de renderizado, ni a un servicio de miniaturas, ni a un
          modelo de IA, a menos que inicies sesión y pidas algo que lo necesite. Y al exportar, el editor puede quitar los metadatos ocultos (cámara,
          fecha, GPS) antes de que el archivo salga de tu dispositivo, incluso solo las coordenadas. “Funciona sin conexión” y “la foto nunca salió de
          la habitación” resultan ser la misma frase.
        </p>
      </aside>

      <h2 id="truth">El original y los recibos</h2>

      <p>
        Un motor que sigue andando es la mitad del asunto. Las laptops se cierran, las tabletas se bloquean y se dejan por ahí, las baterías se mueren.
        Trabajar sin conexión solo cuenta si después el trabajo sigue ahí, y eso es cuestión de guardar, no de correr.
      </p>

      <p>
        Image Horse es <strong>local-first</strong> en el sentido literal: lo local va primero. Tres cosas van al archivador del navegador, IndexedDB, y
        las tres llegan sin red:
      </p>

      <blockquote className="post__quote post__quote--pull">
        <p>La copia local es la que vale. La de la nube, si la hay, es una réplica.</p>
      </blockquote>

      <table className="spec">
        <caption className="spec__caption">Qué hay en el dispositivo y cómo llegó ahí.</caption>
        <thead>
          <tr>
            <th scope="col">Cajón</th>
            <th scope="col">Guarda</th>
            <th scope="col">Se escribe</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Originales</th>
            <td className="muted">Los bytes exactos que importaste, archivados con su propia huella digital</td>
            <td>Al importar. Después no cambian nunca.</td>
          </tr>
          <tr>
            <th scope="row">Copia de trabajo</th>
            <td className="muted">La versión que el motor edita de verdad (2048&nbsp;px en el lado largo)</td>
            <td>Al importar; se renueva al guardar. Es el plan B si no se puede confiar en el historial.</td>
          </tr>
          <tr>
            <th scope="row">Registro (op log)</th>
            <td className="muted">
              Cada cambio, en orden, más una instantánea sobre la cual repetirlos, más una nota de por dónde ibas al deshacer
            </td>
            <td>
              <span className="fig">~2&nbsp;s</span> después de tu último cambio, o de inmediato cuando se juntan 25
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        El registro es el interesante, y lo más fácil es pensarlo como un estado de cuenta del banco. El estado de cuenta no guarda tu saldo. Guarda el
        saldo inicial y cada movimiento desde entonces, y el saldo sale solo. Los holandeses lo descubrieron en el siglo XVII, cuando en la bolsa de
        Ámsterdam se vendían acciones de barcos que seguían en alta mar: lo que vale no es la carga, son los libros. Image Horse lleva los libros. El
        motor anota cada cambio según llega; el código que guarda espera dos segundos de calma, lo empaca todo <em>antes</em> de abrir el cajón (el
        navegador te lo cierra en las narices si te quedas pensando con el cajón abierto) y luego escribe los cambios, la instantánea y la nota de un
        solo golpe, así que en el disco nunca queda medio guardado.
      </p>

      <SaveCode what="primero empacar, luego una sola escritura" />

      <p>
        Volver a abrir la foto es lo mismo al revés: salen la nota, los cambios y la instantánea, se comparan entre sí, y el motor repite los cambios y
        te deja parado donde estabas. Recuperas tu historial, no solo tus píxeles. Si alguna comprobación falla, la respuesta es “sin historial” y no una
        caída, y la copia de trabajo, que nunca dejó de guardarse, te saca del apuro. Dos caminos a la misma foto, y ninguno pasa por un servidor.
      </p>

      <Figure n={2} art={<Scene kind="idb" controls words={SCENE} />}>
        <strong>Aquí manejas tú</strong>: reproduce, recorre o salta a un paso. Los cambios se amontonan en la trastienda, una sola escritura los pone en
        tres cajones, la pestaña muere, y al volver a abrir se repite el registro en un motor nuevo, con el cursor donde lo dejaste.
      </Figure>

      <aside className="post__callout">
        <p className="post__callout-title">El error que hizo esto confiable</p>
        <p>
          Unos libros solo sirven si están completos. Hasta la <span className="fig">v8.36</span>, un tipo de cambio (el tampón de clonar en una foto de
          una sola capa) no se anotaba, así que el registro parecía sano y al recargar la foto volvía <em>sin</em> el clonado. El arreglo cuenta en vez
          de confiar: cada cambio hace crecer la pila de deshacer, pero solo los cambios anotados mueven el cursor del registro, así que si la pila es más
          larga que el cursor, falta algo, y punto. El registro se marca como vencido y entra la copia de trabajo. En cualquier otro caso en que los dos
          números no cuadren, se prefiere tirar un registro bueno, y eso te cuesta un atajo, nunca tu trabajo.
        </p>
      </aside>

      <h2 id="hospital">El edificio más difícil para tener señal</h2>

      <p>
        No pienso venderle Image Horse a los hospitales. Pero siempre vuelvo a ellos como caso de prueba, porque la red de un hospital es la más difícil
        con la que se va a topar casi cualquier programa, y no porque sea mala. Está dividida en zonas a propósito, filtrada con mano dura, llena de
        salas blindadas por diseño, y la bajan por mantenimiento a las 3 de la mañana porque a esa hora hay menos gente usándola. Una herramienta que
        necesita conexión para editar falla en todos esos lugares a la vez. Esto es lo que te dan ahí la trastienda y los libros, y en el fondo vale para
        cualquier trabajo donde la señal va y viene, que son muchos:
      </p>

      <table className="spec">
        <caption className="spec__caption">Lo que falla, y lo que aguanta.</caption>
        <thead>
          <tr>
            <th scope="col">Dónde</th>
            <th scope="col">Qué falla</th>
            <th scope="col">Qué aguanta</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Sala blindada</th>
            <td className="muted">El wifi se queda en la puerta; la tableta entró de todos modos.</td>
            <td>El motor en la pestaña. Recortar, desenfocar, anotar, exportar: todo local. La sincronización sigue en el pasillo.</td>
          </tr>
          <tr>
            <th scope="row">De ronda por el piso</th>
            <td className="muted">Saltando de un punto de acceso a otro; el dispositivo se bloquea y se desbloquea cuarenta veces por turno.</td>
            <td>
              El registro se guarda a los <span className="fig">~2&nbsp;s</span> de cada cambio. Una batería muerta te cuesta dos segundos, a lo mucho.
            </td>
          </tr>
          <tr>
            <th scope="row">Red cerrada a cal y canto</th>
            <td className="muted">Los servidores externos, bloqueados en el firewall, sin excepciones.</td>
            <td>
              El caso medido de arriba: la misma pantalla, sin iniciar sesión, y todo lo demás en su sitio. Nada de la edición necesita un dominio en una
              lista de permitidos.
            </td>
          </tr>
          <tr>
            <th scope="row">Dos pantallas, una sala</th>
            <td className="muted">La misma foto abierta en la pantalla de la pared y en la de mano.</td>
            <td>Las dos pestañas se hablan dentro del dispositivo, al instante, sin cuenta y sin señal.</td>
          </tr>
          <tr>
            <th scope="row">Privacidad</th>
            <td className="muted">Una foto con una cara y las coordenadas GPS escondidas en el archivo.</td>
            <td>
              Los píxeles no salen de la pestaña a menos que inicies sesión y lo pidas. Los metadatos se quitan en cada exportación, antes de que los bytes
              salgan del dispositivo.
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        La misma columna de respuestas le sirve a alguien que investiga en un barco, a quien trabaja en un sótano, a quien inspecciona una planta que
        bloquea su propia radio, y a mí en aquel hotel. El hospital es solo la versión más cruda, porque ahí “vuelve a conectarte para continuar” le
        cuesta tiempo a otra persona.
      </p>

      <p>
        Y aquí es donde suelen hacer trampa las herramientas sin conexión. Cuando vuelve la señal, un dispositivo con sesión no sobrescribe la nube con lo
        que tenga y listo. Cada cambio sincronizado dice sobre qué versión se hizo, así que uno que hiciste sin conexión{" "}
        <em>no puede caer encima de un trabajo más nuevo</em> de tu otra laptop. Las ediciones de fotos, por ahora, se quedan fuera de esa capa (
        <Repo path={ADR_061}>ADR-061</Repo>); sincronizar un registro entre dos dispositivos es otro problema, y está escrito como tal en vez de resuelto a
        medias.
      </p>

      <h2 id="last-mile">El último tramo: la propia app</h2>

      <p>
        Todo lo anterior vale una vez que la pestaña está abierta. Lo que falta es abrirla: hoy, una visita nueva todavía descarga la app,{" "}
        <span className="fig">~3,6&nbsp;MB en 9 archivos</span>, motor incluido, desde el servidor. Cierra la pestaña en la sala blindada y no podrás
        volver a abrirla hasta que tengas señal, aunque hasta el último byte de tu trabajo esté ahí mismo, en el dispositivo. Es como tener la caja de
        herramientas completa y depender de la compañía de luz para abrir el garaje.
      </p>

      <p>
        La respuesta es un service worker que guarda una copia de la app en el dispositivo, y ya está hecho: el{" "}
        <Repo path={ADR_019}>ADR-019</Repo> decidió su forma en julio, el código está en el repositorio y lo cubren cinco pruebas de punta a punta. Por
        ahora sale apagado, hasta que esas pruebas corran en CI y se haya ensayado la marcha atrás (<Repo path={ADR_049}>ADR-049</Repo>), porque un service
        worker equivocado es el peor error que puede publicar una app web: deja a la gente atascada en una versión vieja sin que nadie se dé cuenta. La
        mayor parte del diseño trata de lo que se <em>niega</em> a guardar en caché.
      </p>

      <table className="spec">
        <caption className="spec__caption">Lo que hace la copia en caché, y lo que se niega a hacer.</caption>
        <thead>
          <tr>
            <th scope="col">Propiedad</th>
            <th scope="col">Valor</th>
            <th scope="col">Por qué</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Qué guarda en caché</th>
            <td>
              <code>precache only · zero runtimeCaching</code>
            </td>
            <td className="muted">
              Solo los archivos de la propia app, que llevan su huella en el nombre y no cambian nunca. La sesión, la sincronización y los enlaces
              compartidos van directo a la red; una sesión o un documento viejos son peores que no tener caché.
            </td>
          </tr>
          <tr>
            <th scope="row">Actualizaciones</th>
            <td>
              <code>registerType: "prompt" · no skipWaiting</code>
            </td>
            <td className="muted">
              Una versión nueva espera a que hagas clic en Recargar. Cambiarte la app en plena edición es justo el fallo que esta app no se puede permitir.
            </td>
          </tr>
          <tr>
            <th scope="row">Guardia de desfase</th>
            <td>
              <code>version.json · never cached · no-store</code>
            </td>
            <td className="muted">
              Un archivo diminuto se pide siempre en vivo y se compara con la versión de la propia app, al arrancar y otra vez cuando arranca el motor. Así,
              una copia en caché nunca puede darle la razón por accidente a un código en caché.
            </td>
          </tr>
          <tr>
            <th scope="row">Sesiones largas</th>
            <td>
              <code>registration.update() hourly</code>
            </td>
            <td className="muted">Los navegadores solo buscan una versión nueva cuando navegas, y en una sesión de edición no se navega nunca.</td>
          </tr>
          <tr>
            <th scope="row">Salida de emergencia</th>
            <td>
              <code>VITE_ENABLE_SW=kill</code>
            </td>
            <td className="muted">
              Una versión que se autodestruye: borra la caché, se da de baja y recarga. Es la única marcha atrás segura una vez que salió encendido. Apagar el
              interruptor, sin más, no lo es.
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        Con esto encendido, una visita repetida carga la app y el motor desde el dispositivo y le pide a la red exactamente un archivo pequeño. Sin red, no
        pide nada y se abre igual.
      </p>

      <blockquote className="post__quote post__quote--pull">
        <p>El trabajo está en el dispositivo, el motor está en el dispositivo, y el programa que mueve al motor también.</p>
      </blockquote>

      <Figure n={3} art={<Scene kind="cache" controls words={SCENE} />}>
        <strong>Aquí manejas tú.</strong> La primera visita llena la caché desde el servidor. Las siguientes salen de la caché, con{" "}
        <code>version.json</code> como lo único que se pide en vivo. Sin conexión, el servidor se apaga y la pestaña se abre solo con la caché. Hecho y
        probado; apagado hasta cumplir las condiciones del ADR-049.
      </Figure>

      <h2 id="see-it">Compruébalo tú</h2>

      <p>
        Abre el editor, suelta una foto y corta el cable: DevTools → Network → <strong>Offline</strong>, o el modo avión. Sigue trabajando: pinta,
        desenfoca, agrega texto, deshaz. Después mira cómo llega lo guardado:
      </p>

      <LookCode or="o desde la consola:" found="todo escrito con la red apagada" />

      <p>
        Vuelve a conectarte, recarga, y la foto regresa con su historial. (Recargar <em>mientras</em> estás sin conexión es lo único que hoy todavía
        necesita señal; esa es la descarga que la copia en caché viene a quitar.) Si quieres ver la trastienda en particular, pon{" "}
        <code>ih_engine_worker=0</code> en localStorage y el motor vuelve al mostrador en la siguiente carga. El trabajo se queda en tu dispositivo de las
        dos formas: más lento cuando hay mucha carga, nunca mal.
      </p>

      <p className="post__actions">
        <a className="cta cta--fill" href={editorUrl()} {...external}>
          Abrir la beta
        </a>
        <Repo path="app/src/lib/oplogPersistence.ts" className="cta">
          Leer oplogPersistence.ts
        </Repo>
      </p>

      <Sources label="Fuentes:">
        <Repo path="docs/02-Architecture.md">Architecture.md</Repo>
        <Repo path="app/src/lib/oplogPersistence.ts">oplogPersistence.ts</Repo>
        <Repo path="docs/adr/024-engine-in-a-worker.md">ADR-024</Repo>
        <Repo path={ADR_019}>ADR-019</Repo>
        <Repo path={ADR_049}>ADR-049</Repo>
        <Repo path={ADR_061}>ADR-061</Repo>
        <Repo path="app/src/lib/pwa/swBoot.ts">swBoot.ts</Repo>
        <Out href="https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation">
          MDN, Offline and background operation
        </Out>
      </Sources>

      <p className="post__kicker">Internet trae los extras. Para trabajar, nunca hizo falta.</p>
    </>
  );
}
