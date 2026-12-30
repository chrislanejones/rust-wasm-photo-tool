import PostAudio from "../../components/PostAudio";
import { external, repoFile } from "../../config";
import { Link, editorUrl } from "../../i18n/Link";
import { Queue, Scene } from "../engine-in-a-worker.figures";
import "../engine-in-a-worker.figures.css";
import { BlitCode, CloneCode, PayloadChart } from "../engine-in-a-worker.shared";
import { Figure, Out, Repo, Sources } from "../parts";

const ADR_024 = "docs/adr/024-engine-in-a-worker.md";
const FEASIBILITY = "docs/15.1-Engine-Worker-Feasibility.md";

const SCENE = {
  "Main thread": "Hilo principal",
  "React · pointer input · layout": "React · puntero · maquetación",
  "Engine worker": "Worker del motor",
  "engine · own wasm memory · canvas": "motor · su memoria wasm · lienzo",
  UI: "interfaz",
  input: "entrada",
  "<canvas> — element stays, surface gone": "<canvas>: queda el elemento, sin superficie",
  engine: "motor",
  "linear memory": "memoria lineal",
  "OffscreenCanvas · putImageData here": "OffscreenCanvas · aquí va putImageData",
  "call { id, method, args } →": "llamada { id, method, args } →",
  "← reply { id, ok, value }": "← respuesta { id, ok, value }",
  "blit → (no reply, not queued)": "blit → (sin respuesta, sin fila)",
  sender: "emisor",
  "receiver (worker)": "receptor (worker)",
  Copy: "Copiar",
  Move: "Mover",
  Share: "Compartir",
  "WASM memory": "Memoria WASM",
  "structured clone · ∝ payload size": "structured clone · ∝ tamaño",
  "transfer list · O(1), sender detached": "transfer list · O(1), el emisor la pierde",
  "SharedArrayBuffer · same bytes, both sides": "SharedArrayBuffer · los mismos bytes en ambos lados",
  "[[ArrayBufferDetachKey]] · cannot detach": "[[ArrayBufferDetachKey]] · no se puede soltar",
  "two independent values": "dos valores independientes",
  "byteLength → 0 on the sender": "byteLength → 0 en el emisor",
  "needs COOP + COEP · not used": "pide COOP + COEP · no se usa",
  "Firefox/Safari throw · Chrome copies": "Firefox/Safari dan error · Chrome copia",
  "DOM · the <canvas> element": "DOM · el elemento <canvas>",
  "engine · linear memory · OffscreenCanvas": "motor · memoria · OffscreenCanvas",
  "engine · linear memory": "motor · memoria lineal",
  "element stays in the DOM · no 2D context here any more": "el elemento sigue en el DOM · aquí ya no hay contexto 2D",
  "blit → fire-and-forget": "blit → sin esperar respuesta",
  "1 · Before. The canvas element lives on the main thread; the engine and its memory now live in the worker. A pointer into the worker's memory means nothing here — the pixels cannot be read across.":
    "1 · Antes. El elemento canvas vive en el hilo principal; el motor y su memoria ya viven en el worker. Un puntero a la memoria del worker aquí no significa nada: los píxeles no se pueden leer desde este lado.",
  "2 · canvas.transferControlToOffscreen(). One message carries the OffscreenCanvas across — O(1), once per element, ever. The element stays in the DOM; its surface has left.":
    "2 · canvas.transferControlToOffscreen(). Un mensaje lleva el OffscreenCanvas al otro lado: O(1), una sola vez por elemento. El elemento se queda en el DOM; su superficie se fue.",
  "3 · Every frame, worker-side: recomposite(), a zero-copy view of linear memory, putImageData onto the OffscreenCanvas. The composite never crosses the boundary.":
    "3 · En cada fotograma, dentro del worker: recomposite(), una vista sin copia de la memoria lineal, putImageData sobre el OffscreenCanvas. La imagen compuesta nunca cruza la frontera.",
  "4 · What still crosses per frame is one blit message with no request id and no reply. Main-thread blocking per heavy operation: 129–137 ms → 0.":
    "4 · Lo que todavía cruza en cada fotograma es un mensaje blit, sin número de turno y sin respuesta. Bloqueo del hilo principal por operación pesada: 129–137 ms → 0.",
  "Before — engine and canvas on opposite threads": "Antes: motor y lienzo en hilos opuestos",
  "Pixels flow memory → canvas, worker-side": "Los píxeles van de memoria a lienzo, dentro del worker",
  "One fire-and-forget blit per frame": "Un blit por fotograma, sin esperar respuesta",
};

const CHART = {
  head: "Bytes por postMessage, escala logarítmica",
  range: "1 KiB → 64 MiB",
  rows: [
    ["Evento de puntero", "~60 B"],
    ["Presupuesto por fotograma", "10 KiB"],
    ["Presupuesto por interacción", "100 KiB"],
    ["Fotograma RGBA de 1920×1080", "7,9 MiB"],
    ["Capa RGBA de 4096×4096", "64 MiB"],
  ],
  over: (times: string) => `${times}× de más`,
  foot: "La línea marca el presupuesto de 10\u00a0KiB por fotograma. Cada barra que la pasa es un fotograma que pierdes.",
} as const;

export default function EngineInAWorker() {
  return (
    <>
      <p className="post__sourcenote">
        Activado para todos en la v8.32, el 18 de septiembre de 2026. Todas las mediciones salen de los registros del propio repositorio: el{" "}
        <Repo path={ADR_024}>ADR-024</Repo>, la <Repo path={FEASIBILITY}>nota de viabilidad</Repo> que planteó la pregunta y el{" "}
        <Repo path="docs/15.2-Engine-Worker-A11-Finding.md">hallazgo sobre el lienzo transferido</Repo> que resolvió la última objeción.
      </p>
      <PostAudio src="/audio/engine-in-a-worker.mp3" minutes={15} />

      <p>
        Imagina una ferretería con un solo empleado, que cobra, contesta el teléfono y corta la madera. Mientras corta cuarenta tablas,
        todos los demás esperan. Una pestaña del navegador funciona así. Ese único empleado se llama hilo principal, y hasta agosto también
        hacía el trabajo pesado de las fotos en Image Horse.
      </p>

      <p>
        Ese trabajo lo hace un programa que se llama <code>stamp_tool</code>, escrito en Rust y compilado para el navegador. Cada
        desenfoque, exportación o lote corría en el mismo hilo que dibuja tus pinceladas. Una operación grande congelaba la página durante{" "}
        <span className="fig">129–137&nbsp;ms</span>, y el trazo se detenía.
      </p>

      <p>
        La solución es un segundo empleado. Los navegadores tienen uno, se llama Web Worker, e Image Horse ya usaba uno para comprimir fotos
        a WebP y JPEG. Eso era fácil, porque los datos son pequeños o ya son un simple bloque de bytes. Con el motor es distinto: es rápido
        porque la pantalla lee directamente de su memoria, sin hacer copias. Este artículo explica por qué eso deja de funcionar cuando el
        motor está en otro hilo, y qué hice en su lugar.
      </p>

      <Figure n={1} art={<Scene kind="threads" words={SCENE} />}>
        Dónde está cada cosa ahora. El motor, su memoria y la superficie de dibujo están en el worker. Cada petición lleva un número y
        recibe una respuesta. El <em>blit</em> de cada fotograma, la llamada que pone la imagen en pantalla, no espera en la fila.
      </Figure>

      <h2 id="doors">Tres maneras de pasar datos, y un límite</h2>

      <p>
        Hay exactamente tres maneras de pasar algo de un hilo a otro, y el navegador elige una según lo que le entregues.
      </p>

      <table className="spec">
        <caption className="spec__caption">Cómo funciona cada una. El costo lo paga quien <em>envía</em>.</caption>
        <thead>
          <tr>
            <th scope="col">Manera</th>
            <th scope="col">Mecanismo</th>
            <th scope="col">Costo</th>
            <th scope="col">¿Quien envía lo conserva?</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Copiar</th>
            <td>Structured clone: duplica todos los datos</td>
            <td>Crece con el tamaño</td>
            <td className="muted">Sí, son dos copias independientes</td>
          </tr>
          <tr>
            <th scope="row">Mover</th>
            <td>Transfer list: entrega la memoria</td>
            <td>
              <span className="fig">O(1)</span>, lo mismo para cualquier tamaño
            </td>
            <td className="muted">No, y leerla después da error</td>
          </tr>
          <tr>
            <th scope="row">Compartir</th>
            <td><code>SharedArrayBuffer</code>: memoria común</td>
            <td>Gratis después de la primera vez</td>
            <td className="muted">Sí, <em>los mismos bytes</em>, vistos desde los dos hilos</td>
          </tr>
        </tbody>
      </table>

      <p>
        Mover es lo mejor para algo grande: cambia de dueño y no se copia nada. Funciona <em>separando</em> la memoria de quien la envía
        para dársela a quien la recibe. Pero con el motor no es posible.
      </p>

      <p>
        La memoria del motor no se puede separar. La especificación le pone una marca interna que <code>postMessage</code> no puede
        transferir, así que el envío falla (<Out href="https://github.com/whatwg/html/issues/4601">whatwg/html&nbsp;#4601</Out>). El motor
        depende de esa memoria para funcionar.
      </p>

      <Figure n={2} art={<Scene kind="doors" words={SCENE} />}>
        Las tres maneras y el límite. Copiar duplica los datos y cuesta según el tamaño. Mover es instantáneo, pero quien envía pierde los
        datos. Compartir usa un solo bloque visible desde los dos hilos. La memoria del motor no se puede mover.
      </Figure>

      <aside className="post__callout">
        <p className="post__callout-title">
          Un error difícil de ver al programar
        </p>
        <p>
          Los navegadores no fallan igual. Firefox y Safari dan un error. Chrome, desde 2014, <strong>hace una copia sin avisar</strong>, un
          comportamiento anterior a WebAssembly que se mantiene porque algunos sitios dependen de él. Así que la versión más sencilla{" "}
          <em>parece funcionar</em> en Chrome, con el costo de la copia completa, y falla cuando alguien la abre en Safari.
        </p>
      </aside>

      <h2 id="budgets">Por qué no se pueden enviar los píxeles</h2>

      <p>
        La otra opción es copiarlos, pero copiar cuesta tiempo. Surma lo midió en cinco combinaciones de dispositivo y navegador, y encontró
        que el tiempo depende casi por completo del tamaño (<Out href="https://surma.dev/things/is-postmessage-slow/">Surma, <em>Is
        postMessage slow?</em></Out>). De ahí salen dos límites.
      </p>

      <table className="spec">
        <caption className="spec__caption">Cuánto puedes copiar por mensaje sin que se note, incluso en un teléfono lento.</caption>
        <thead>
          <tr>
            <th scope="col">Si estás…</th>
            <th scope="col">Tiempo</th>
            <th scope="col">Tamaño máximo</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Respondiendo a un clic</th>
            <td>
              <span className="fig">100&nbsp;ms</span>
            </td>
            <td>
              <span className="fig">100&nbsp;KiB</span>
            </td>
          </tr>
          <tr>
            <th scope="row">Dibujando un fotograma de una animación</th>
            <td>
              <span className="fig">16&nbsp;ms</span>
            </td>
            <td>
              <span className="fig">10&nbsp;KiB</span>
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        Compáralo con un fotograma de una foto de Image Horse.
      </p>

      <Figure n={3} art={<PayloadChart say={CHART} />}>
        Copiar los píxeles en cada trazo no es viable: un fotograma HD es 810 veces el límite. Y moverlos tampoco se puede, por lo que se
        explica arriba.
      </Figure>

      <h2 id="canvas">La solución: mover el lienzo</h2>

      <p>
        Si los píxeles no pueden ir a la pantalla, la superficie de dibujo puede ir a donde están los píxeles. El navegador permite separar
        esa superficie de un elemento canvas (<code>transferControlToOffscreen()</code>) y entregarle <em>eso</em> al worker. Basta un
        mensaje por lienzo, y desde entonces el worker dibuja directamente ahí. El elemento se queda en la página, con su tamaño y alineado
        con lo que tiene encima, pero el hilo principal ya no puede dibujar en él.
      </p>

      <p>
        Parece más trabajo, y es menos. El código más delicado, el que leía del motor y escribía en la pantalla en cada fotograma, ya no
        hace falta. Además, cada duda sobre mover el lienzo se comprobó con mediciones: el zoom y el desplazamiento funcionaron 11 de 11
        veces en cuatro navegadores, los elementos superpuestos siguieron en su lugar 9 de 9, y el modo de dibujo de baja latencia siguió
        funcionando 4 de 4.
      </p>

      <p>
        Para lograrlo, había que mover tres cosas a la vez.
      </p>

      <table className="spec">
        <caption className="spec__caption">Dónde está cada cosa, antes y después.</caption>
        <thead>
          <tr>
            <th scope="col">Paso</th>
            <th scope="col">Antes</th>
            <th scope="col">En el worker</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Crear el motor</th>
            <td className="muted">Se creaba en el hilo principal y luego se entregaba</td>
            <td>Se crea en el worker, donde corre. Un motor, un historial.</td>
          </tr>
          <tr>
            <th scope="row">Combinar las capas</th>
            <td className="muted">hilo principal</td>
            <td>worker</td>
          </tr>
          <tr>
            <th scope="row">Cambiar el tamaño del lienzo</th>
            <td className="muted">
              <code>canvas.width = w</code>
            </td>
            <td>el worker cambia el tamaño de su propia superficie</td>
          </tr>
          <tr>
            <th scope="row">Poner la imagen en pantalla</th>
            <td className="muted">leer la memoria del motor → copiar → dibujar</td>
            <td>el mismo código, en el worker, con su propia memoria</td>
          </tr>
          <tr>
            <th scope="row">Pasa entre los hilos</th>
            <td className="muted">nada</td>
            <td>un aviso por fotograma, sin esperar respuesta</td>
          </tr>
        </tbody>
      </table>

      <Figure n={4} art={<Scene kind="canvas" controls words={SCENE} />}>
        <strong>Puedes controlarlo</strong>: reproduce, recorre o salta a cualquiera de los cuatro pasos. La superficie pasa del elemento de
        la página al worker. Desde entonces los píxeles van de la memoria a la pantalla dentro del worker, y entre los hilos solo pasa un
        aviso por fotograma.
      </Figure>

      <p>
        El código que dibuja en el worker es la misma docena de líneas que antes estaba en el hilo principal, con las mismas dos
        precauciones. Tiene que buscar dónde están los píxeles en cada llamada, porque cuando el motor pide más memoria, las direcciones
        anteriores dejan de valer. Y copia los píxeles a un búfer propio antes de dibujar, porque leer la memoria mientras el motor escribe
        en ella produce una imagen dañada después de unos cinco trazos, un error que descubrí en Firefox.
      </p>

      <BlitCode file="engine.worker.ts: sin esperar respuesta, no pasa por la fila" copy="una sola copia, dentro del worker" />

      <p>
        Dibujar <em>no</em> lleva número, ni respuesta, ni fila. Como no cambia nada en la foto, hacerlo esperar detrás de las ediciones
        retrasaría la imagen sin proteger nada, y evitar ese retraso es el objetivo de todo el proyecto.
      </p>

      <h2 id="one-port">Una sola fila, en orden</h2>

      <p>
        Todo lo que <em>sí</em> cambia la foto pasa por un único punto y espera su turno. El historial de Image Horse es un registro que
        anota las ediciones <em>en el orden en que llegan</em>, y ninguna edición lleva su propio número. Por eso, el orden de los mensajes
        tiene que <em>ser</em> el orden del registro, y eso solo se cumple si las ediciones pasan de una en una. Con varios puntos de
        entrada, el registro podría decir que desenfocaste la matrícula antes de recortar la foto, cuando fue al revés, y deshacer quitaría
        el cambio equivocado sin avisar.
      </p>

      <p>
        Cada petición lleva un número que solo aumenta, así que dos peticiones a la vez no pueden confundir sus respuestas. Una petición que
        ya no hace falta se puede cancelar antes de que corra. Y si el motor falla, la petición da un error en vez de quedarse esperando
        para siempre. La primera versión no tenía nada de eso.
      </p>

      <Figure n={5} art={<Queue />}>
        La entrada única. Las ediciones enviadas sin esperar llegan al worker en orden y se anotan de una en una. Una petición cancelada
        recibe un rechazo, no se ignora. Con 16 ediciones reales a la vez, el registro del worker fue idéntico, byte por byte, al del hilo
        principal.
      </Figure>

      <table className="spec">
        <caption className="spec__caption">Prueba 3: 16 ediciones enviadas de golpe sin esperar, y luego 6 más dirigidas a sus números. Esperar a cada una no habría demostrado nada.</caption>
        <thead>
          <tr>
            <th scope="col">
              <span className="visually-hidden">Medida</span>
            </th>
            <th scope="col">Hilo principal</th>
            <th scope="col">Worker</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">números devueltos</th>
            <td>1..16 en orden</td>
            <td>1..16 en orden</td>
          </tr>
          <tr>
            <th scope="row">ediciones · bytes</th>
            <td>
              <span className="fig">7 · 910</span>
            </td>
            <td>
              <span className="fig">7 · 910</span>
            </td>
          </tr>
          <tr>
            <th scope="row">huella del registro</th>
            <td>
              <span className="fig">ea77112d…</span>
            </td>
            <td>
              <span className="fig">ea77112d…</span> idéntica
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        Una regla como “todas las ediciones pasan por el mismo punto” no debe depender de la memoria de nadie. Por eso hay una prueba que
        falla si alguien agrega otro punto de entrada, crea un motor en otro lugar o evita la regla. Comprobé los tres casos rompiendo el
        código a propósito y viendo fallar la prueba.
      </p>

      <p>
        A los cinco días hubo que corregir la regla. Dos partes de la app crean su propio motor por una buena razón, la exportación por
        lotes y su panel de ajustes, para una foto que <em>no</em> estás editando. Si pasaran por el mismo punto, sus ediciones quedarían en
        el registro de la foto abierta: deshacer aplicaría cambios de otra foto, y un lote de cuarenta fotos esperaría detrás de la tuya. La
        primera versión de la regla decía “todas las ediciones”, una prueba lo exigía, y la forma más fácil de cumplirla era introducir ese
        error. Había que precisar la regla, no cambiar el código.
      </p>

      <p>
        Faltaba un detalle. El hilo principal habla con el motor a través de un objeto intermediario que pasa cada llamada al worker. Si ese
        intermediario aceptara cualquier nombre, cada vez que la app preguntara “¿esta versión admite X?” la respuesta sería sí, aunque
        fuera falso. Por eso, al iniciar, el worker lee la lista de funciones del motor real y la envía, y el intermediario solo acepta esos
        nombres. Una prueba pide una función que no existe y comprueba que la respuesta es no.
      </p>

      <h2 id="truthy">Una promesa no es una respuesta</h2>

      <p>
        Esta fue la parte más difícil del proyecto, porque nunca dio un mensaje de error. Cuando una llamada pasa al worker, la respuesta ya
        no llega al momento. Lo que recibes es una promesa: un objeto de JavaScript que dice que la respuesta llegará después. El problema
        aparece cuando el código trata la promesa como si fuera la respuesta. Si preguntas “¿hay algo aquí?”, siempre dirá que sí, porque la
        promesa ya es algo, aunque la respuesta final sea “nada”.
      </p>

      <p>
        Por ejemplo, una comprobación como <code>if (!tool.has_source())</code> se lee igual que antes. Pero si falta el <code>await</code>,
        revisa la promesa y no la respuesta, así que siempre deja pasar. No hay ningún error, y la herramienta hace justo lo que la
        comprobación debía impedir.
      </p>

      <p>
        Encontré casos peores. Una promesa convertida en lista da una lista vacía, que también cuenta como “algo”. Por eso, una comprobación
        escrita para detectar un valor ausente no se activaba nunca, y los cálculos siguientes daban <code>NaN</code> en un lote entero.
        Otra llamada dice si una capa tenía texto para acoplar. Sin <code>await</code>, siempre parece que sí, y cada exportación te habría
        avisado, sin motivo, de que se perdió tu historial de rehacer.
      </p>

      <p>
        TypeScript no detecta este error. Una función que devuelve la promesa de un número se puede usar donde se espera una que no devuelve
        nada, porque se supone que el resultado se ignora. Uno de los controladores de la pluma estaba en ese caso. El cambio habría pasado
        la revisión de tipos, mientras una comprobación <code>typeof id === "number"</code> pasaba a ser siempre falsa y los trazados de la
        pluma dejaban de quedar seleccionados.
      </p>

      <blockquote className="post__quote post__quote--pull">
        <p>
          Que devuelva <code>void</code> no demuestra que nadie use lo que devuelve.
        </p>
      </blockquote>

      <p>
        Así que puse un límite que solo puede bajar, como el del tamaño de los archivos en <Link to="/blog/entropy-is-the-default">el
        artículo sobre la entropía</Link>. Una prueba fija cuántas llamadas todavía leen la respuesta como antes. Un script, y no una lista
        hecha a mano, dice cuáles faltan. Y en cada grupo de cambios volví a introducir el error para comprobar que una prueba fallaba. Dos
        veces las pruebas encontraron algo que el script no podía ver, porque el script solo lee la línea de la llamada, no la siguiente.
      </p>

      <h2 id="numbers">Los números</h2>

      <p>
        La velocidad nunca fue el problema. Medí la comunicación entre los dos hilos antes de empezar, y lo difícil resultó ser la cantidad
        de llamadas que había que cambiar.
      </p>

      <blockquote className="post__quote" cite={repoFile(FEASIBILITY)}>
        <p>El obstáculo no es la latencia. Son 117 lecturas síncronas.</p> <cite className="post__quote-cite">{" "}
        <Repo path={FEASIBILITY}>docs/15.1-Engine-Worker-Feasibility.md</Repo> </cite>
      </blockquote>

      <table className="spec">
        <caption className="spec__caption">Medido, no estimado. Son medianas, salvo que se diga otra cosa.</caption>
        <thead>
          <tr>
            <th scope="col">Medida</th>
            <th scope="col">Resultado</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Ida y vuelta al worker, mensaje vacío, 50 intentos</th>
            <td>
              <span className="fig">0,100&nbsp;ms</span> de mediana · 0,300&nbsp;ms el peor de 20 · <span className="muted">0,6% de un fotograma</span>
            </td>
          </tr>
          <tr>
            <th scope="row">Primer enfoque de una foto de 48&nbsp;MB, hilo principal contra worker</th>
            <td>
              468,6&nbsp;ms → 483,6&nbsp;ms (<span className="fig">1,03×</span>)
            </td>
          </tr>
          <tr>
            <th scope="row">Dibujar un fotograma, worker contra hilo principal</th>
            <td>22,1&nbsp;ms contra 23,9&nbsp;ms</td>
          </tr>
          <tr>
            <th scope="row">Arranque del worker, sin preparar contra preparado</th>
            <td>
              715,4&nbsp;ms contra <span className="fig">392,1&nbsp;ms</span>
            </td>
          </tr>
          <tr>
            <th scope="row">Lugares de la app que llaman al motor</th>
            <td>
              206 en total: 77 no necesitan respuesta · <span className="fig">117 leen la respuesta</span> · 12 en el camino crítico
            </td>
          </tr>
          <tr>
            <th scope="row">Memoria compartida, cabeceras especiales, WebAssembly con hilos</th>
            <td className="muted">no hizo falta</td>
          </tr>
          <tr>
            <th scope="row">Congelamiento de la página por operación pesada</th>
            <td>
              129–137&nbsp;ms → <span className="fig">0</span>
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        La memoria compartida nunca se usó. La probé y habría funcionado, pero un worker con su propio motor no la necesita. Este proyecto
        ya había probado WebAssembly con varios hilos y lo dejó, porque era entre 8 y 31 veces más lento que la versión normal. Se publicó
        la solución más sencilla que funcionaba.
      </p>

      <h2 id="stages">Seis etapas, cada una útil por sí sola</h2>

      <p>
        El plan se dividió en etapas a propósito. La uno y la dos no agregaron ningún worker ni cambios visibles: hicieron pasar cada
        llamada al motor por un solo punto y quitaron el código que leía y escribía su memoria a la vez. Valía la pena publicarlas aunque el
        resto se cancelara, y por eso fueron las primeras. La etapa tres creó el worker, pero desactivado. La compilación ni siquiera lo
        incluía, porque todavía no se usaba, y así quedó documentado.
      </p>

      <p>
        Cada etapa se podía revertir por separado, y todo estuvo detrás de un interruptor apagado durante cinco semanas. Se activó para
        todos el 18 de septiembre de 2026, en la v8.32.
      </p>

      <h2 id="see-it">Compruébalo tú</h2>

      <p>
        El límite que describo viene de una discusión de 2019 sobre la especificación, y los navegadores cambian. Pega esto en la consola de
        cualquier página, en cada navegador que te interese, y mira cuál de las tres maneras usa.
      </p>

      <CloneCode
        why="structuredClone usa la misma maquinaria de transferencia que postMessage"
        copied="copió en silencio, byteLength sigue en"
        threw="dio error:"
      />

      <p>
        En el editor, el worker se usa para todas las fotos. Agrega <code>?ih_engine_worker=0</code> a la dirección de una pestaña para
        volver al hilo principal, aplica un desenfoque a una foto grande en cada una y mira el puntero. El cambio se aplica en la siguiente
        carga. Existe porque un cambio tan grande debería poder revertirse desde tu propio navegador, sin esperar una versión nueva.
      </p>

      <p className="post__actions">
        <a className="cta cta--fill" href={editorUrl()} {...external}>
          Abrir la beta
        </a>
        <Repo path="app/src/workers/engine.worker.ts" className="cta">
          Leer engine.worker.ts
        </Repo>
      </p>

      <Sources label="Fuentes:">
        <Repo path={FEASIBILITY}>Viabilidad, fase 0</Repo>
        <Repo path="docs/15.3-Engine-Worker-A12-Design.md">Diseño y pruebas de a12</Repo>
        <Repo path={ADR_024}>ADR-024</Repo>
        <Out href="https://surma.dev/things/is-postmessage-slow/">Surma, Is postMessage slow?</Out>
        <Out href="https://github.com/whatwg/html/issues/4601">whatwg/html #4601</Out>
        <Out href="https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects">MDN, Transferable objects</Out>
      </Sources>

      <p className="post__kicker">
        Ahora el motor trabaja en otro hilo, y la página ya no se congela.
      </p>
    </>
  );
}
