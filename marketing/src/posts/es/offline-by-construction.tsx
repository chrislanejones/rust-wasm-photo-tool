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
        Describe lo que hay en la v8.85. Todo sale del repositorio: <Repo path="docs/02-Architecture.md">Architecture.md</Repo>, el código
        que guarda tu trabajo y los registros de decisiones que cita.
      </p>
      <PostAudio src="/audio/offline-by-construction.mp3" minutes={12} />

      <p>
        Estaba editando una foto en un hotel con mal wifi. Mientras desenfocaba una matrícula, se cortó la conexión. En muchas herramientas
        web, en ese momento la página deja de responder y no sabes si perdiste lo último que hiciste.
      </p>

      <p>
        En Image Horse no pasó nada, porque editar nunca necesita internet. El motor que procesa los píxeles corre dentro de la pestaña del
        navegador. Tus fotos, y cada cambio que les haces, se guardan en el propio navegador. Internet solo sirve para iniciar sesión,
        sincronizar en la nube y usar las funciones opcionales de IA. Sin conexión, esas funciones se detienen y la foto sigue ahí.
      </p>

      <p>
        Por eso “modo sin conexión” no es un buen nombre: no hay ningún modo que activar. El editor funciona siempre igual, con internet o
        sin él.
      </p>

      <blockquote className="post__quote post__quote--pull">
        <p>Para editar una foto no hace falta internet.</p>
      </blockquote>

      <h2 id="wire">Para qué se usa internet</h2>

      <p>
        Para saber qué necesita conexión y qué no, lo medí. Abrí la versión real de producción con todos los servidores externos bloqueados,
        y mostró la misma pantalla: <span className="fig">los mismos 166 caracteres de texto</span>, el lienzo en su lugar y ocho de los
        nueve botones. El que faltaba era el de iniciar sesión (<Repo path={ADR_049}>ADR-049</Repo>).
      </p>

      <table className="spec">
        <caption className="spec__caption">Con la pestaña abierta y sin red.</caption>
        <thead>
          <tr>
            <th scope="col">Sigue funcionando</th>
            <th scope="col">Deja de funcionar</th>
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
            <td>Tus originales, tus cambios y tu historial, guardados en el navegador incluso después de recargar</td>
            <td className="muted">Los trabajos de IA que corren en un servidor (quitar fondo, restaurar)</td>
          </tr>
          <tr>
            <td>Exportar: PNG, WebP, JPEG, y quitarle la ubicación a una foto</td>
            <td className="muted">Las fotos de muestra (están en <code>ufs.sh</code>)</td>
          </tr>
          <tr>
            <td>Cambiar nombres con la IA del dispositivo, una vez que sus 21,8&nbsp;MB se hayan cargado</td>
            <td className="muted">Google Fonts (se usa la fuente del sistema)</td>
          </tr>
        </tbody>
      </table>

      <p>
        La columna de la derecha es corta porque usar la app sin cuenta nunca fue una versión inferior. La cuenta y la sincronización son
        opcionales incluso al compilar. Sin claves configuradas, todo corre en tu dispositivo, y la documentación dice que es <em>una forma
        de uso compatible, no una versión reducida</em>. Sin conexión, Image Horse es eso mismo, sin el botón de iniciar sesión.
      </p>

      <Figure n={1} art={<Scene kind="cut" words={SCENE} />}>
        La conexión se corta a mitad de un trazo. Los trazos siguen llegando al motor, la imagen a la pantalla y los cambios al
        almacenamiento del navegador, porque nada de eso sale de la pestaña. La sincronización y el inicio de sesión se detienen. Cuando
        vuelve la conexión, se envía lo que estaba pendiente.
      </Figure>

      <h2 id="in-the-tab">El motor está en la pestaña</h2>

      <p>
        Desde la <span className="fig">v8.32</span>, el motor, <code>stamp_tool</code>, 814&nbsp;432 bytes de Rust compilados a WebAssembly,
        corre en un Web Worker. Una pestaña del navegador normalmente hace todo en un solo hilo: responde a cada clic, dibuja cada píxel y
        hace cada cálculo. Un Web Worker es un segundo hilo que hace el trabajo pesado mientras el primero sigue respondiendo.{" "}
        <Link to="/blog/engine-in-a-worker">El artículo anterior</Link> cuenta cómo se mudó el motor ahí. Lo que importa aquí es que el
        worker tiene su propia memoria y dibuja directamente en la pantalla. No interviene ningún servidor.
      </p>

      <p>
        Eso también reduce el uso de la red. Un solo fotograma HD de una foto pesa <span className="fig">7,9&nbsp;MiB</span>. Un editor que
        trabaja en un servidor tiene que enviar algo así, comprimido, con cada cambio, y con mala señal eso <em>decide</em> si se puede usar
        o no. Aquí los píxeles no viajan por la red. El único trayecto es entre dos hilos de la misma pestaña, y tarda{" "}
        <span className="fig">0,100&nbsp;ms</span>.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">
          También es una ventaja para la privacidad
        </p>
        <p>
          Como el motor está en la pestaña, la foto también. No va a un servidor de renderizado, ni a un servicio de miniaturas, ni a un
          modelo de IA, a menos que inicies sesión y pidas algo que lo necesite. Al exportar, el editor puede quitar los metadatos ocultos
          (cámara, fecha, GPS) antes de que el archivo salga de tu dispositivo, o quitar solo las coordenadas.
        </p>
      </aside>

      <h2 id="truth">Cómo se guarda tu trabajo</h2>

      <p>
        Que el motor siga funcionando no basta. Las laptops se cierran, las tabletas se bloquean y las baterías se agotan. Trabajar sin
        conexión solo sirve si después encuentras tu trabajo, y eso depende de cómo se guarda.
      </p>

      <p>
        Image Horse es <strong>local-first</strong>: lo primero es la copia local. Tres cosas se guardan en IndexedDB, el almacenamiento del
        navegador, y ninguna necesita red:
      </p>

      <blockquote className="post__quote post__quote--pull">
        <p>La copia principal es la local. La de la nube, si existe, es una réplica.</p>
      </blockquote>

      <table className="spec">
        <caption className="spec__caption">Qué hay en el dispositivo y cómo llegó ahí.</caption>
        <thead>
          <tr>
            <th scope="col">Almacén</th>
            <th scope="col">Contenido</th>
            <th scope="col">Cuándo se escribe</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Originales</th>
            <td className="muted">Los bytes exactos que importaste, identificados por su huella digital</td>
            <td>Al importar. Después no cambian.</td>
          </tr>
          <tr>
            <th scope="row">Copia de trabajo</th>
            <td className="muted">La versión que el motor edita (2048&nbsp;px en el lado largo)</td>
            <td>Al importar; se actualiza al guardar. Se usa si el historial no es confiable.</td>
          </tr>
          <tr>
            <th scope="row">Registro (op log)</th>
            <td className="muted">Cada cambio, en orden, una instantánea para aplicarlos de nuevo y tu posición en el historial de deshacer</td>
            <td><span className="fig">~2&nbsp;s</span> después de tu último cambio, o de inmediato cuando se juntan 25</td>
          </tr>
        </tbody>
      </table>

      <p>
        El registro funciona como un estado de cuenta del banco: tiene un saldo inicial y cada movimiento, y con eso se calcula el saldo
        actual. El motor anota cada cambio cuando llega. El código que guarda espera dos segundos sin actividad y prepara todos los datos{" "}
        <em>antes</em> de abrir la transacción, porque el navegador la cierra si hay una pausa. Después escribe los cambios, la instantánea
        y la posición en una sola operación, así que en el disco nunca queda un guardado a medias.
      </p>

      <SaveCode what="primero empacar, luego una sola escritura" />

      <p>
        Al volver a abrir la foto, se leen esos tres datos y se comparan entre sí. El motor aplica los cambios de nuevo y vuelve a la
        posición donde estabas, así que recuperas también tu historial de deshacer. Si alguna comprobación falla, la foto se abre sin
        historial, desde la copia de trabajo. En ninguno de los dos casos interviene un servidor.
      </p>

      <Figure n={2} art={<Scene kind="idb" controls words={SCENE} />}>
        <strong>Puedes controlarlo</strong>: reproduce, recorre o salta a un paso. Los cambios se acumulan en el worker, una sola escritura
        los guarda en tres almacenes, la pestaña se cierra, y al volver a abrirla un motor nuevo aplica el registro y vuelve a la posición
        donde estabas.
      </Figure>

      <aside className="post__callout">
        <p className="post__callout-title">
          El error que hizo confiable este sistema
        </p>
        <p>
          Un registro solo sirve si está completo. Hasta la <span className="fig">v8.36</span>, un tipo de cambio (el tampón de clonar en
          una foto de una sola capa) no se anotaba. El registro parecía correcto, pero al recargar, la foto volvía <em>sin</em> el clonado.
          Ahora se comparan dos números: cada cambio aumenta la pila de deshacer, pero solo los cambios anotados mueven el cursor del
          registro. Si la pila es más larga que el cursor, falta algo, y se usa la copia de trabajo. Si los números no coinciden por otro
          motivo, también se descarta el registro. Eso puede costarte el historial, pero nunca tu trabajo.
        </p>
      </aside>

      <h2 id="hospital">Un caso difícil: la red de un hospital</h2>

      <p>
        No pienso vender Image Horse a hospitales, pero son un buen caso de prueba, porque su red es de las más difíciles para cualquier
        programa. Está dividida en zonas, muy filtrada, tiene salas blindadas y se detiene a las 3 de la mañana por mantenimiento. Una
        herramienta que necesita conexión para editar falla en todas esas situaciones. La tabla muestra qué pasa con Image Horse, y vale
        para cualquier trabajo con mala señal:
      </p>

      <table className="spec">
        <caption className="spec__caption">Lo que falla y lo que sigue funcionando.</caption>
        <thead>
          <tr>
            <th scope="col">Dónde</th>
            <th scope="col">Qué falla</th>
            <th scope="col">Qué sigue funcionando</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Sala blindada</th>
            <td className="muted">El wifi no llega a la sala, pero la tableta sí entra.</td>
            <td>El motor está en la pestaña. Recortar, desenfocar, anotar y exportar: todo local. La sincronización continúa al salir.</td>
          </tr>
          <tr>
            <th scope="row">De ronda por el hospital</th>
            <td className="muted">El dispositivo cambia de punto de acceso y se bloquea y desbloquea cuarenta veces por turno.</td>
            <td>
              El registro se guarda <span className="fig">~2&nbsp;s</span> después de cada cambio. Si se agota la batería, pierdes dos
              segundos como máximo.
            </td>
          </tr>
          <tr>
            <th scope="row">Red muy restringida</th>
            <td className="muted">El firewall bloquea todos los servidores externos.</td>
            <td>Es el caso medido arriba: la misma pantalla, sin iniciar sesión, con todo lo demás. Para editar no hace falta autorizar ningún dominio.</td>
          </tr>
          <tr>
            <th scope="row">Dos pantallas en una sala</th>
            <td className="muted">La misma foto está abierta en la pantalla de la pared y en la de mano.</td>
            <td>Las dos pestañas se comunican dentro del dispositivo, al instante, sin cuenta y sin señal.</td>
          </tr>
          <tr>
            <th scope="row">Privacidad</th>
            <td className="muted">Una foto con una cara, y coordenadas GPS ocultas en el archivo.</td>
            <td>
              Los píxeles no salen de la pestaña a menos que inicies sesión y lo pidas. Los metadatos se quitan en cada exportación, antes de que los bytes
              salgan del dispositivo.
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        Lo mismo le sirve a quien investiga en un barco, trabaja en un sótano o inspecciona una planta sin cobertura, y a mí en aquel hotel.
        En un hospital importa más, porque si la app pide volver a conectarse, otra persona pierde tiempo.
      </p>

      <p>
        También importa qué pasa cuando vuelve la conexión. Un dispositivo con sesión no reemplaza lo que hay en la nube con lo que tenga
        guardado. Cada cambio sincronizado indica sobre qué versión se hizo, así que uno hecho sin conexión <em>no puede reemplazar un
        trabajo más reciente</em> de tu otra laptop. Las ediciones de fotos, por ahora, no se sincronizan
        (<Repo path={ADR_061}>ADR-061</Repo>). Sincronizar un registro entre dos dispositivos es otro problema, y así está documentado.
      </p>

      <h2 id="last-mile">Lo que falta: abrir la app sin conexión</h2>

      <p>
        Todo lo anterior funciona con la pestaña ya abierta. Falta poder abrirla sin conexión: hoy, una visita nueva todavía descarga la app
        del servidor, <span className="fig">~3,6&nbsp;MB en 9 archivos</span>, motor incluido. Si cierras la pestaña en una sala sin señal,
        no puedes volver a abrirla hasta que tengas conexión, aunque todo tu trabajo esté en el dispositivo.
      </p>

      <p>
        La solución es un service worker que guarda una copia de la app en el dispositivo, y ya está hecho. El{" "}
        <Repo path={ADR_019}>ADR-019</Repo> decidió su diseño en julio, el código está en el repositorio y lo cubren cinco pruebas
        completas. Por ahora está desactivado, hasta que esas pruebas corran en CI y se haya ensayado cómo revertirlo
        (<Repo path={ADR_049}>ADR-049</Repo>). Un service worker con errores es muy difícil de corregir: puede dejar a la gente en una
        versión vieja sin que nadie lo note. Por eso, la mayor parte del diseño trata de lo que <em>no</em> guarda en caché.
      </p>

      <table className="spec">
        <caption className="spec__caption">Qué hace la copia en caché, y qué no hace.</caption>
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
              Solo los archivos de la app, que llevan su huella en el nombre y no cambian. La sesión, la sincronización y los enlaces
              compartidos van directo a la red, porque una sesión o un documento viejos son peores que no tener caché.
            </td>
          </tr>
          <tr>
            <th scope="row">Actualizaciones</th>
            <td>
              <code>registerType: "prompt" · no skipWaiting</code>
            </td>
            <td className="muted">Una versión nueva espera a que hagas clic en Recargar, para no cambiar la app mientras editas.</td>
          </tr>
          <tr>
            <th scope="row">Comprobación de versión</th>
            <td>
              <code>version.json · never cached · no-store</code>
            </td>
            <td className="muted">
              Un archivo pequeño se pide siempre a la red y se compara con la versión de la app, al abrirla y al iniciar el motor. Así se
              detecta si el código en caché es viejo.
            </td>
          </tr>
          <tr>
            <th scope="row">Sesiones largas</th>
            <td>
              <code>registration.update() hourly</code>
            </td>
            <td className="muted">Los navegadores solo buscan una versión nueva cuando cambias de página, y al editar no cambias de página.</td>
          </tr>
          <tr>
            <th scope="row">Salida de emergencia</th>
            <td>
              <code>VITE_ENABLE_SW=kill</code>
            </td>
            <td className="muted">
              Una versión que se elimina a sí misma: borra la caché, se desinstala y recarga. Es la única forma segura de revertirlo una vez
              activado. No basta con apagar el interruptor.
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        Con el service worker activado, una visita repetida carga la app y el motor desde el dispositivo y solo pide a la red un archivo
        pequeño. Sin red, la app se abre igual.
      </p>

      <blockquote className="post__quote post__quote--pull">
        <p>El trabajo, el motor y la propia app están en el dispositivo.</p>
      </blockquote>

      <Figure n={3} art={<Scene kind="cache" controls words={SCENE} />}>
        <strong>Puedes controlarlo.</strong> La primera visita llena la caché desde el servidor. Las siguientes usan la caché, y solo{" "}
        <code>version.json</code> se pide a la red. Sin conexión, la pestaña se abre solo con la caché. Hecho y probado; desactivado hasta
        cumplir las condiciones del ADR-049.
      </Figure>

      <h2 id="see-it">Compruébalo tú</h2>

      <p>
        Abre el editor, suelta una foto y desactiva la conexión: DevTools → Network → <strong>Offline</strong>, o el modo avión. Sigue
        trabajando: pinta, desenfoca, agrega texto, deshaz. Después mira cómo se guarda:
      </p>

      <LookCode or="o desde la consola:" found="todo escrito con la red apagada" />

      <p>
        Vuelve a conectarte, recarga, y la foto aparece con su historial. (Recargar <em>mientras</em> estás sin conexión es lo único que
        todavía necesita señal; la copia en caché eliminará esa descarga.) Si quieres comparar, pon <code>ih_engine_worker=0</code> en
        localStorage y el motor vuelve al hilo principal en la siguiente carga. El trabajo se queda en tu dispositivo en los dos casos:
        puede ir más lento, pero el resultado es el mismo.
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

      <p className="post__kicker">
        Internet agrega funciones. Para editar no hace falta.
      </p>
    </>
  );
}
