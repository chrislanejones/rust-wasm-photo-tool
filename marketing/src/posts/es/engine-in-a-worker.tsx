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
        Activado para todos en la v8.32, el 18 de septiembre de 2026. Todas las mediciones de abajo salen de los registros del propio repositorio: el{" "}
        <Repo path={ADR_024}>ADR-024</Repo>, la <Repo path={FEASIBILITY}>nota de viabilidad</Repo> que abrió la pregunta y el{" "}
        <Repo path="docs/15.2-Engine-Worker-A11-Finding.md">hallazgo sobre el lienzo transferido</Repo> que cerró la última objeción.
      </p>
      <PostAudio src="/audio/engine-in-a-worker.mp3" minutes={15} />

      <p>
        Imagina una ferretería enorme con un solo empleado. Cobra en la caja, contesta el teléfono, repone los estantes y te acompaña al pasillo 14 por el
        mazo de goma, y lo hace todo en orden, una cosa a la vez, así que cuando alguien le pide cortar cuarenta tablas, todos los que hacen fila en la caja
        se quedan ahí parados, esperando. Eso es una pestaña del navegador. El único empleado se llama hilo principal, y hasta agosto también era quien
        cargaba con el trabajo pesado de las fotos en Image Horse.
      </p>

      <p>
        El trabajo pesado lo hace un programa que se llama <code>stamp_tool</code>, escrito en Rust y compilado para correr en el navegador. Cada
        desenfoque, cada exportación, cada lote corría en el mismo hilo que dibuja tus pinceladas. Una operación grande congelaba la página durante{" "}
        <span className="fig">129–137&nbsp;ms</span>, y mientras tanto tu trazo iba a tirones.
      </p>

      <p>
        La solución obvia es un segundo empleado. Los navegadores tienen uno, se llama Web Worker, e Image Horse ya usaba uno para comprimir fotos a WebP y
        JPEG. Ese funciona porque lo que le pasan es pequeño, o ya viene en forma de un simple bloque de bytes. El motor es harina de otro costal. Es rápido
        porque la pantalla lee directamente de la memoria del motor, sin copia de por medio. Este artículo cuenta qué pasa con ese truco cuando levantas una
        pared entre el motor y la pantalla, y qué hice en su lugar.
      </p>

      <Figure n={1} art={<Scene kind="threads" words={SCENE} />}>
        Dónde vive cada cosa ahora. El motor, su memoria y la superficie de dibujo están en la trastienda. Las peticiones entran con un número de turno y
        reciben respuesta; el <em>blit</em> de cada fotograma, la llamada que pone la imagen en pantalla, no hace fila.
      </Figure>

      <h2 id="doors">Tres puertas y una pared</h2>

      <p>
        Hay exactamente tres maneras de pasar algo de un hilo a otro, y el navegador elige una según lo que le entregues. Piensa que estás mudando un
        archivador a la trastienda.
      </p>

      <table className="spec">
        <caption className="spec__caption">
          Cómo se porta cada puerta. El costo lo paga quien <em>envía</em>.
        </caption>
        <thead>
          <tr>
            <th scope="col">Puerta</th>
            <th scope="col">Mecanismo</th>
            <th scope="col">Costo</th>
            <th scope="col">¿Quien envía se lo queda?</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Copiar</th>
            <td>Structured clone: fotocopiar cada hoja</td>
            <td>Crece con el tamaño</td>
            <td className="muted">Sí, son dos archivadores distintos</td>
          </tr>
          <tr>
            <th scope="row">Mover</th>
            <td>Transfer list: entregar las llaves</td>
            <td>
              <span className="fig">O(1)</span>, lo mismo para cualquier tamaño
            </td>
            <td className="muted">No, la llave vieja ya no abre, y leer con ella da error</td>
          </tr>
          <tr>
            <th scope="row">Compartir</th>
            <td>
              <code>SharedArrayBuffer</code>: una cuenta conjunta
            </td>
            <td>Gratis después de la primera vez</td>
            <td className="muted">
              Sí, <em>los mismos bytes</em>, vistos desde los dos cuartos
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        Mover es la puerta que quieres para algo grande: cambia de dueño y no se copia nada. Funciona <em>soltando</em> la memoria: se desengancha de quien
        envía y se engancha en quien recibe. Y justo ahí el motor topa con pared.
      </p>

      <p>
        La memoria del motor no se puede soltar. La especificación le pone una marca interna que <code>postMessage</code> no puede llevar, así que la entrega
        falla (<Out href="https://github.com/whatwg/html/issues/4601">whatwg/html&nbsp;#4601</Out>). No es un archivador que puedas llevarte rodando por el
        pasillo. Es el piso sobre el que está parado el motor.
      </p>

      <Figure n={2} art={<Scene kind="doors" words={SCENE} />}>
        Las tres puertas, y la pared. Copiar duplica y cobra por byte. Mover es instantáneo y deja a quien envía con las manos vacías. Compartir es un bloque
        que se ve desde los dos cuartos. La memoria del motor está encadenada al suyo: tira, y la cadena la devuelve.
      </Figure>

      <aside className="post__callout">
        <p className="post__callout-title">La parte que muerde en la revisión, no al programar</p>
        <p>
          Los navegadores ni siquiera fallan igual. Firefox y Safari dan un error. Chrome, desde 2014, <strong>hace una copia sin decir nada</strong>, una
          costumbre más vieja que WebAssembly que sobrevivió porque hay sitios que dependen de ella. Así que la versión perezosa <em>parece funcionar</em> en
          Chrome, pagando la copia completa, hasta que alguien abre Safari y se viene abajo. Es el albañil que dice “eso aguanta, tranquilo” y se va antes de
          que apoyes el peso.
        </p>
      </aside>

      <h2 id="budgets">Por qué los píxeles no pueden hacer el viaje</h2>

      <p>
        Muy bien, entonces los copiamos. Copiar es la puerta por defecto, y no es gratis. Surma lo midió en cinco combinaciones de dispositivo y navegador, y
        encontró que el tiempo sigue casi al pie de la letra el tamaño de lo que envías (
        <Out href="https://surma.dev/things/is-postmessage-slow/">
          Surma, <em>Is postMessage slow?</em>
        </Out>
        ). De ahí salen dos presupuestos.
      </p>

      <table className="spec">
        <caption className="spec__caption">Cuánto puedes copiar por mensaje sin que se sienta, hasta en un teléfono lento.</caption>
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

      <p>Ahora pon un fotograma de una foto de Image Horse al lado de eso.</p>

      <Figure n={3} art={<PayloadChart say={CHART} />}>
        Copiar los píxeles en cada trazo queda descartado antes de empezar. Un fotograma HD es 810 veces el presupuesto, y entregarlos lo prohíbe la pared de
        arriba. Los píxeles, sencillamente, no pueden hacer ese viaje.
      </Figure>

      <h2 id="canvas">Si la montaña no viene a ti</h2>

      <p>
        Si los píxeles no pueden ir a la pantalla, la pantalla va a los píxeles. El navegador te deja sacar la superficie de dibujo de un elemento canvas (
        <code>transferControlToOffscreen()</code>) y entregarle <em>eso</em> a la trastienda. Un mensaje, una vez por lienzo, y desde entonces el worker dibuja
        directamente ahí. El elemento se queda en la página, donde el diseño le sigue dando su tamaño y lo que va encima sigue alineado con él. El mostrador,
        simplemente, ya no puede dibujar en él.
      </p>

      <p>
        Suena a más trabajo, y es menos. El peor código del camino viejo, el que leía del motor y escribía en la pantalla en cada fotograma, no necesita una
        reescritura con pinzas. Desaparece. Y cada argumento en contra de mudar el lienzo se midió antes de que nadie se lo creyera: el zoom y el
        desplazamiento sobrevivieron 11 de 11 veces en cuatro navegadores, lo que va encima siguió en su sitio 9 de 9, y el modo de dibujo de baja latencia
        siguió funcionando 4 de 4.
      </p>

      <p>Para que eso se sostuviera, tres cosas tenían que mudarse juntas.</p>

      <table className="spec">
        <caption className="spec__caption">Qué vive dónde, después de la mudanza.</caption>
        <thead>
          <tr>
            <th scope="col">Paso</th>
            <th scope="col">Antes</th>
            <th scope="col">En el worker</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Construir el motor</th>
            <td className="muted">Se construía en el mostrador y luego se entregaba</td>
            <td>Se construye en la trastienda, donde corre. Un motor, un historial.</td>
          </tr>
          <tr>
            <th scope="row">Combinar las capas</th>
            <td className="muted">mostrador</td>
            <td>trastienda</td>
          </tr>
          <tr>
            <th scope="row">Cambiar el tamaño del lienzo</th>
            <td className="muted">
              <code>canvas.width = w</code>
            </td>
            <td>el worker cambia el tamaño de la superficie, que es suya</td>
          </tr>
          <tr>
            <th scope="row">Poner la imagen en pantalla</th>
            <td className="muted">leer la memoria del motor → copiar → dibujar</td>
            <td>el mismo código, en la trastienda, con su propia memoria</td>
          </tr>
          <tr>
            <th scope="row">Cruza la pared</th>
            <td className="muted">nada</td>
            <td>un “ya” por fotograma, y nadie espera respuesta</td>
          </tr>
        </tbody>
      </table>

      <Figure n={4} art={<Scene kind="canvas" controls words={SCENE} />}>
        <strong>Aquí manejas tú</strong>: reproduce, recorre o salta a cualquiera de los cuatro pasos. La superficie sale del elemento de la página y aterriza
        junto al motor; desde entonces los píxeles van de la memoria a la pantalla sin salir de la trastienda, y lo único que cruza por fotograma es un “ya” que
        nadie espera.
      </Figure>

      <p>
        El dibujo en la trastienda es la misma docena de líneas que antes corría en el mostrador, con las mismas dos advertencias. Tiene que averiguar dónde
        están los píxeles en cada llamada, porque cuando el motor pide más memoria recibe un bloque nuevo y todos los punteros al viejo quedan muertos. Y copia
        los píxeles a un búfer propio antes de dibujar, porque dibujar directo de la memoria viva mientras el motor todavía está escribiendo es el error de
        “basura después de cinco trazos” que me enseñó Firefox.
      </p>

      <BlitCode file="engine.worker.ts: sin esperar respuesta, no pasa por la fila" copy="una sola copia, dentro del worker" />

      <p>
        Fíjate en lo que <em>no</em> hay ahí: ni número de turno, ni respuesta, ni fila. Dibujar la imagen no cambia nada en la foto, así que ponerla a esperar
        detrás de las ediciones pendientes retrasaría lo que ves sin proteger nada, y el viaje de ida y vuelta que agregaría es justo el retraso que todo este
        proyecto existe para quitar.
      </p>

      <h2 id="one-port">Una sola fila, y en orden</h2>

      <p>
        Todo lo que <em>sí</em> cambia la foto pasa por una única puerta y espera su turno en una fila estricta. No es cautela por deporte. El historial de
        Image Horse es un libro de cuentas de ediciones, y las anota <em>en el orden en que llegan</em>; ninguna edición trae su propio número. Así que el orden
        en que llegan los mensajes tiene que <em>ser</em> el orden del libro, y eso solo se cumple si todas las ediciones pasan por una puerta, de una en una.
        Imagina una carnicería que reparte números pero tiene tres ventanillas llamando a la vez: a todos los atienden, a nadie en orden, y ahora el libro dice
        que desenfocaste la matrícula antes de recortar la foto, cuando fue al revés, y deshacer te quita lo que no era sin avisarte.
      </p>

      <p>
        Cada petición lleva un número de turno que solo sube, así que dos peticiones en camino no pueden quedarse con la respuesta de la otra; una petición que
        ya quedó atrás se puede cancelar antes de que corra; y si el motor se cae, la petición falla en voz alta en vez de quedarse colgada para siempre. El
        primer borrador no tenía nada de eso.
      </p>

      <Figure n={5} art={<Queue />}>
        La puerta que sabe decir que no. Las ediciones enviadas sin esperar caen en la fila del worker en el orden en que se enviaron y pasan al libro de una en
        una; un turno cancelado se rechaza, no se salta. Con 16 ediciones de verdad en camino a la vez, el libro de la trastienda salió idéntico, byte por byte,
        al del viejo mostrador.
      </Figure>

      <table className="spec">
        <caption className="spec__caption">
          Prueba 3, la estampida: 16 ediciones disparadas de golpe sin esperar, y luego 6 más dirigidas a sus números de turno. Esperar educadamente a cada una
          no habría demostrado nada.
        </caption>
        <thead>
          <tr>
            <th scope="col">
              <span className="visually-hidden">Medida</span>
            </th>
            <th scope="col">Mostrador</th>
            <th scope="col">Trastienda</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">números de turno devueltos</th>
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
            <th scope="row">huella del libro</th>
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
        Una regla como “todas las ediciones pasan por la puerta” es de las que no conviene confiar a la memoria y sí a una prueba, así que hay una que falla si
        alguien abre una segunda puerta, construye un motor en otro lado o se cuela por la rendija. Las tres cosas se comprobaron rompiendo el código a propósito
        y viendo la prueba ponerse en rojo.
      </p>

      <p>
        A los cinco días la regla necesitó una corrección, y la corrección es la mitad interesante. Dos partes de la app construyen su propio motor con toda
        razón, la exportación por lotes y el panel de ajustes que hay detrás, para una foto que <em>no</em> estás editando. Mandarlas por la puerta principal
        pondría sus ediciones en el libro de la foto abierta, así que deshacer repetiría cambios de una foto que nunca abriste, y un lote de cuarenta fotos haría
        fila detrás de tu única imagen abierta. La primera versión de la regla decía “todas las ediciones”, una prueba exigía exactamente eso, y la forma más
        fácil de aprobarla era meter el error. Era la regla la que tenía que ser más precisa, no el código más obediente.
      </p>

      <p>
        Una cosa más que la puerta tenía que hacer bien. El mostrador le habla al motor a través de un suplente que pasa cada llamada a la trastienda. Un
        suplente que a todo dijera “claro, eso lo tengo” haría que cada “¿esta versión soporta X?” de la app contestara que sí, para cualquier X, siempre. Así
        que al arrancar el worker lee la lista de funciones del motor de verdad y la envía, y el suplente solo pasa esos nombres. Una lista que el motor escribió
        sobre sí mismo no puede desviarse del motor, y la prueba que pide una función inexistente y recibe un “no” es la que demuestra que la puerta está viva.
      </p>

      <h2 id="truthy">Más vale pájaro en mano</h2>

      <p>
        Esta es la parte del proyecto que más sueño me quitó, y nunca dio ni un solo mensaje de error. Cuando una llamada se muda a la trastienda, la respuesta ya
        no llega al momento. Lo que recibes es una promesa, que en JavaScript es un pagaré: “la respuesta viene en camino”. Si alguna vez miraste los
        derivados financieros, ya conoces la trampa. Un contrato de futuros por mil barriles de petróleo no son mil barriles de petróleo, y si revisas tu bodega
        preguntando “¿tengo un papel que habla de petróleo?”, la respuesta siempre es sí. Los holandeses lo aprendieron con los contratos de tulipanes en 1637, y
        desde entonces es una forma segura de perder dinero. Pájaro en mano, no ciento volando.
      </p>

      <p>
        En el código, una guardia como <code>if (!tool.has_source())</code> se lee igual de bien después de la mudanza. Pero si falta el <code>await</code>, lo
        que se revisa es un pagaré, y un pagaré nunca es “nada”, así que la guardia deja pasar siempre. Nada da error, nada queda anotado, y la herramienta hace
        calladita exactamente lo que la guardia existía para impedir.
      </p>

      <p>
        Las variantes empeoraban cuanto más escarbaba. Convierte un pagaré en lista y te da una lista vacía, que también cuenta como “algo”, así que una
        comprobación escrita justo para detectar un valor ausente no podía saltar nunca, y las cuentas que venían después volvían <code>NaN</code> un lote
        entero. Una llamada del motor dice si una capa tenía texto para acoplar; sin <code>await</code>, se lee como “sí” después de la primera capa, así que cada
        exportación te habría dicho que se había perdido tu historial de rehacer.
      </p>

      <p>
        TypeScript aquí no te salva, y vale la pena dejar escrito por qué. Una función que devuelve un pagaré por un número puede ocupar un lugar que dice “no
        devuelve nada”, porque un pagaré que vas a ignorar es, técnicamente, nada. Uno de los controladores de la pluma estaba justo en un lugar así, de modo que
        la mudanza habría pasado limpia por los tipos mientras una comprobación <code>typeof id === "number"</code> se volvía falsa en silencio y los trazados de
        la pluma dejaban de quedar seleccionados.
      </p>

      <blockquote className="post__quote post__quote--pull">
        <p>
          Que devuelva <code>void</code> no demuestra que nadie use lo que devuelve.
        </p>
      </blockquote>

      <p>
        Así que le puse un trinquete, igual que se lo puse al tamaño de los archivos en{" "}
        <Link to="/blog/entropy-is-the-default">el artículo sobre la entropía</Link>. Una prueba fija cuántas llamadas todavía leen la respuesta a la antigua, y
        ese número solo puede bajar; quien dice lo que falta es un script, no una lista hecha a mano; y cada tanda se comprobó volviendo a meter el error y viendo
        que una prueba se pusiera en rojo. Dos veces las pruebas atraparon algo que el script no podía ver por construcción, porque el script lee la línea donde
        se hace la llamada, y una guardia una línea más abajo desde ahí es invisible.
      </p>

      <h2 id="numbers">Los números</h2>

      <p>
        La velocidad nunca fue el obstáculo. Medí la pared entre los dos cuartos antes de escribir una línea de la mudanza, y el obstáculo de verdad resultó ser
        un problema de contar.
      </p>

      <blockquote className="post__quote" cite={repoFile(FEASIBILITY)}>
        <p>El obstáculo no es la latencia. El obstáculo son 117 lecturas síncronas.</p>
        <cite className="post__quote-cite">
          <Repo path={FEASIBILITY}>docs/15.1-Engine-Worker-Feasibility.md</Repo>
        </cite>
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
            <th scope="row">Ida y vuelta a la trastienda, mensaje vacío, 50 intentos</th>
            <td>
              <span className="fig">0,100&nbsp;ms</span> de mediana · 0,300&nbsp;ms el peor de 20 · <span className="muted">0,6% de un fotograma</span>
            </td>
          </tr>
          <tr>
            <th scope="row">Enfocar en frío una foto de 48&nbsp;MB, mostrador contra trastienda</th>
            <td>
              468,6&nbsp;ms → 483,6&nbsp;ms (<span className="fig">1,03×</span>)
            </td>
          </tr>
          <tr>
            <th scope="row">Dibujar un fotograma, trastienda contra mostrador</th>
            <td>22,1&nbsp;ms contra 23,9&nbsp;ms</td>
          </tr>
          <tr>
            <th scope="row">Arranque de la trastienda, en frío contra precalentada</th>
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
            <td className="muted">no hizo falta nada</td>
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
        La tercera puerta, la memoria compartida, nunca se abrió. Se probó y habría funcionado, pero una trastienda que tiene su propio motor y cambia de manos
        unas pocas cosas grandes no la necesita, y este proyecto ya había probado una vez WebAssembly con varios hilos y lo dejó, porque iba entre 8 y 31 veces
        más lento que la versión normal. Lo que se publicó es lo más sencillo que podía funcionar.
      </p>

      <h2 id="stages">Seis etapas, y cada una sirve sola</h2>

      <p>
        El plan iba por etapas a propósito. La uno y la dos no agregaron ningún worker ni cambiaron nada que se viera: pusieron cada llamada al motor detrás de una
        sola puerta y quitaron los lugares que leían y escribían la memoria del motor en el mismo aliento. Valía la pena publicarlas aunque todo lo demás se
        hubiera abandonado, y por eso van primero. La etapa tres construyó la trastienda y la dejó apagada, y la compilación ni siquiera la incluía, porque
        todavía nadie la usaba. Eso quedó escrito tal cual, sin maquillaje.
      </p>

      <p>
        Cada etapa se podía deshacer por separado, y todo estuvo detrás de un interruptor que pasó cinco semanas apagado. Quedó encendido para todos el 18 de
        septiembre de 2026, en la v8.32.
      </p>

      <h2 id="see-it">Compruébalo tú</h2>

      <p>
        La pared es una afirmación de una discusión de 2019 sobre la especificación, y los navegadores cambian. Pega esto en la consola de cualquier página, en
        cada navegador que te importe, y mira qué puerta elige.
      </p>

      <CloneCode
        why="structuredClone usa la misma maquinaria de transferencia que postMessage"
        copied="copió en silencio, byteLength sigue en"
        threw="dio error:"
      />

      <p>
        Y en el editor mismo, la trastienda es lo normal para cada foto. Agrega <code>?ih_engine_worker=0</code> a la dirección para devolver una pestaña al
        mostrador, aplica un desenfoque a una foto grande en cada una y mira el puntero. Hace efecto en la siguiente carga, como todos los interruptores de
        emergencia de esta app. Está ahí porque un cambio de este tamaño debería ser algo que puedas deshacer desde tu propio navegador, sin esperar a que yo
        publique una versión.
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

      <p className="post__kicker">Ahora el motor trabaja en la trastienda. La pestaña solo pinta.</p>
    </>
  );
}
