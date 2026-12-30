import PostAudio from "../../components/PostAudio";
import { Scene } from "../entropy.figures";
import { Figure, Repo } from "../parts";

const SCENE = {
  "Lines per file": "Líneas por archivo",
  "the five pinned caps · ui/ for scale": "los cinco topes · ui/ como escala",
  "the max-lines ceiling": "el techo de max-lines",
  "components/ui/ · 31 files · none over 900": "components/ui/ · 31 archivos · ninguno pasa de 900",
  "900 · max-lines · the five caps are errors since 09-26": "900 · max-lines · los cinco topes dan error desde el 26-09",
  "3,250 → 3,806 while it was being dismantled": "3250 → 3806 mientras lo desarmábamos",
  "cap 3,564 — an error now, not a warning": "tope 3564: ahora es un error, no un aviso",
  "one primitive, one set of states": "una pieza, un juego de estados",
  "call sites · schematic": "dónde se usa · esquema",
  "nine surfaces rendering the same control": "nueve pantallas con el mismo control",
  "ui/ · the one definition": "ui/ · la única definición",
  "Review panel": "Panel Revisar",
  "Layers list": "Lista de capas",
  "Settings sheet": "Configuración",
  "New dialog": "Ventana Nuevo",
  "Gallery bar": "Barra de galería",
  "Tool rail": "Barra de herramientas",
  "Export pane": "Panel Exportar",
  "36px · until 2026-08-20": "36px · hasta el 20-08-2026",
  "title= instead of the shared tooltip": "title= en vez del globo compartido",
  "a fix lands in the primitive": "llega un arreglo a la pieza",
  "six pasted copies never get it": "las seis copias pegadas nunca lo reciben",
  "The primitive gets copied, not imported": "La pieza se copia, no se importa",
  "The copies drift": "Las copias se van separando",
  "A fix lands — and reaches three of nine": "Llega un arreglo, y alcanza a tres de nueve",
  "1 · A button exists in ui/. Nine surfaces need one. Three import it; six paste the markup, because that was faster on the day.":
    "1 · Hay un botón en ui/. Nueve pantallas necesitan uno. Tres lo importan; seis pegan el código, porque ese día era más rápido.",
  "2 · Nothing changes on purpose. One copy inherits 24px from the zoom controls, another gets 36px to match the tool rail, one swaps the shared tooltip for a title= attribute. Three vocabularies within about 200px of each other.":
    "2 · Nadie cambia nada a propósito. Una copia hereda 24px de los controles de zoom, otra toma 36px para igualar la barra de herramientas, otra cambia el globo compartido por un atributo title=. Tres dialectos en unos 200px.",
  "3 · Someone fixes the disabled state in ui/. The three importers pick it up. The six copies do not. That is entropy: not one bad commit, just copies nobody re-synced.":
    "3 · Alguien arregla el estado desactivado en ui/. Los tres que lo importan lo reciben. Las seis copias, no. Eso es la entropía: ningún commit malo, solo copias que nadie volvió a igualar.",
  "pinned 27 Aug · errors since 26 Sep": "fijados 27-08 · errores 26-09",
  "the rule": "la regla",
  "an extraction lowers the cap in the same commit": "menos código, tope más bajo",
  "session hooks + a pure function": "hooks de sesión + una función pura",
  "cursor glyphs, arrow geometry": "cursores, geometría de flechas",
  "shared types, rubber-band previews": "tipos compartidos, vistas previas",
  "at its cap, left alone": "en su tope, sin tocar",
  "contract test": "prueba de contrato",
  "merge arithmetic — up, and said so": "aritmética de una fusión: subió, y se dijo",
  "{n} lines across the five": "{n} líneas entre los cinco",
  "src/lib.rs had one too. Retired 09-25 — refactored often enough that a blocking count cost more than it caught.":
    "src/lib.rs también tenía uno. Retirado el 25-09: se reorganiza tanto que un tope costaba más de lo que evitaba.",
  "Pinned at the sizes they were": "Fijados en el tamaño que tenían",
  "Four come down, one goes up": "Cuatro bajan, uno sube",
  "Where a ratchet was not worth keeping": "Donde el trinquete no valía la pena",
  "1 · On 27 August each of the five files past 900 lines was pinned at its exact size that day — not a round number, its measured size. The rule: this number only goes down, and an extraction lowers it in the same commit.":
    "1 · El 27 de agosto, cada uno de los cinco archivos de más de 900 líneas quedó fijado en su tamaño exacto de ese día: no un número redondo, el medido. La regla: ese número solo baja, y quien saca código lo baja en el mismo commit.",
  "2 · A month later, four are smaller and their caps came down with them. One is larger: the async contract test went 1,015 → 1,027 when a branch that lowered caps met a master that had grown the same files. It is written into eslint.config.mjs as merge arithmetic, because a cap that moves up quietly is the ratchet being unbolted.":
    "2 · Un mes después, cuatro son más chicos y sus topes bajaron con ellos. Uno es más grande: la prueba de contrato pasó de 1015 a 1027 cuando una rama que bajaba topes se encontró con un master donde esos archivos habían crecido. Está escrito en eslint.config.mjs como aritmética de la fusión, porque un tope que sube calladito es un trinquete al que le quitaron los tornillos.",
  "3 · The same idea on the Rust side did not survive. src/lib.rs is refactored often enough that a blocking line count cost more than it caught, so it was retired on 25 September. A ratchet is worth it where a file only ever accretes — not where it is genuinely being worked.":
    "3 · La misma idea no sobrevivió del lado de Rust. src/lib.rs se reorganiza tan seguido que un tope de líneas costaba más de lo que evitaba, así que se retiró el 25 de septiembre. Un trinquete vale la pena donde un archivo solo acumula, no donde de verdad se está trabajando.",
};

export default function EntropyIsTheDefault() {
  return (
    <>
      <p className="post__sourcenote">
        Todos los números de abajo salen de dos archivos del repositorio, <Repo path="eslint.config.mjs">eslint.config.mjs</Repo> y{" "}
        <Repo path="scripts/guardrails.sh">scripts/guardrails.sh</Repo>. Ninguno está redondeado para que la historia quede más bonita.
      </p>
      <PostAudio src="/audio/entropy-is-the-default.mp3" minutes={8} />

      <p>
        Toda app tiene un cajón de sastre. En Image Horse es un archivo que se llama <code>AppShell.tsx</code>, y con el tiempo fueron a parar
        ahí el botón de subir, la galería, el lienzo, las herramientas, deshacer, exportar, todas las ventanas emergentes y los controles de
        zoom. Nadie lo planeó. Pero una vez que un cajón tiene las tijeras y la cinta, lo siguiente también acaba ahí.
      </p>

      <p>
        El 27 de julio ese archivo tenía <span className="fig">3250</span> líneas. Después pasé un mes vaciándolo a propósito, mudando partes
        a su propia casa, y el 27 de agosto tenía <span className="fig">3806</span>. Un mes sacando cosas del cajón, y el cajón terminó con{" "}
        <span className="fig">556</span> líneas más.
      </p>

      <p>
        Si alguna vez seguiste a los Jaguars de Jacksonville, en la NFL, ya conoces la sensación. Cambian a los veteranos, fichan a los
        jóvenes, el entrenador se para frente al micrófono y anuncia una nueva era, y al septiembre siguiente la tabla se ve sospechosamente
        igual. Nadie hizo nada mal en la pretemporada. La reconstrucción fue de verdad. Lo que pasa es que los otros equipos también jugaban.
      </p>

      <p>
        A eso se le llama entropía del código. No hubo un commit malo. Tampoco era un archivo abandonado: era en el que más se trabajaba de
        toda la app. Las funciones nuevas llegaban más rápido de lo que se iban las viejas, así de simple, y nada en la compilación dijo ni pío.
      </p>

      <Figure n={1} art={<Scene kind="giants" words={SCENE} />}>
        Los cinco archivos de más de 900 líneas, junto a las 31 piezas pequeñas de <code>components/ui/</code> como escala. El más alto crece
        hasta 3250, sigue creciendo hasta 3806 <em>durante</em> el mes en que lo estábamos desarmando, y solo baja a 3564 cuando pasarse del
        tope empezó a dar error.
      </Figure>

      <h2 id="gravity">Dinero llama dinero, y código llama código</h2>

      <p>
        En mi casa pasa igual. Nadie decide tener once cojines. Llega uno de la tienda de decoración porque el sofá se veía pelado, y entonces
        el sofá ya es el lugar de los cojines, así que el siguiente va ahí también, y el otro estaba en oferta, o sea que casi no cuenta, y
        cuando llega la primavera hay un cojín decorativo cuidando a los demás cojines decorativos y yo sigo sentado en el piso. Cada compra
        tenía sentido ese día. El total es un sofá donde nadie se puede sentar.
      </p>

      <p>
        Un archivo grande es ese sofá. Ya tiene los datos y los botones conectados, así que el lugar más barato para agregar la próxima función
        es justo ahí. Cada decisión es la correcta esa tarde, y la suma de cien decisiones correctas es un archivo que no le cabe a nadie en la
        cabeza.
      </p>

      <p>
        Con el aspecto de la app pasa lo mismo. Hay un solo diseño de botón compartido. Nueve pantallas lo necesitan. Tres usan el compartido;
        seis lo copian y pegan, porque ese día era más rápido. Meses después las copias difieren en seis píxeles en tres lugares, y ningún
        cambio en particular tuvo la culpa. Arreglas el botón compartido y el arreglo llega a tres pantallas. Las seis copias son como los
        parientes que fotocopiaron la receta de la abuela antes de que ella la corrigiera: la van a seguir haciendo como antes.
      </p>

      <Figure n={2} art={<Scene kind="drift" controls words={SCENE} />}>
        Es un boceto, no un censo. Las pantallas son reales; el número da la forma del problema. Fíjate en el último paso: llega un arreglo a la
        pieza compartida y alcanza a las tres pantallas que la usan. Las seis que la copiaron tampoco van a recibir el próximo.
      </Figure>

      <h2 id="ratchet">La solución fue un número, no una regla</h2>

      <p>
        “Mantén los archivos chicos” suena a regla, pero no lo es. Es como “haz más ejercicio”. A mí me gusta hacer ejercicio, y hasta yo sé que
        “más” no es un número. Una regla sin una raya que cruzar no se puede romper, así que nadie la rompe nunca, y mencionarla en una
        revisión de código suena a opinión.
      </p>

      <p>
        Lo que funcionó fue más pequeño y más aburrido. El 27 de agosto, cada archivo que ya pasaba de 900 líneas quedó fijado{" "}
        <em>en su tamaño exacto de ese día</em>, no en un número redondo, y la nueva regla fue que ese número solo puede bajar. Eso es un
        trinquete, como el de las correas que sujetan la carga de un camión: aprieta un diente más y no se devuelve. Cuando alguien achica un
        archivo, baja su tope al nuevo tamaño en el mismo cambio. El tope baja con el archivo y no vuelve a subir.
      </p>

      <p>
        Al principio puse esos topes como avisos. Ahí estuvo el error. Un aviso es como el mensaje que cae en un grupo silenciado:
        técnicamente llegó, y nadie lo lee. En mi grupo, el único Android es el mío, así que sé de lo que hablo. Durante un mes, tres de los
        cinco archivos estuvieron por encima de su tope y la compilación siguió en verde. El 26 de septiembre los avisos pasaron a ser errores,
        y los tres volvieron a estar por debajo en ese mismo cambio. Mano de santo.
      </p>

      <Figure n={3} art={<Scene kind="ratchet" controls words={SCENE} />}>
        Los cinco archivos, desde el tamaño en que quedaron fijados el 27 de agosto hasta hoy. Cuatro bajaron. Uno subió, y está dibujado
        subiendo.
      </Figure>

      <h2 id="up">El que subió</h2>

      <p>
        Un archivo de pruebas pasó de <span className="fig">1015</span> a <span className="fig">1027</span> líneas. Dos trabajos le habían
        estado agregando cosas a la vez, y al juntarlos el resultado fue más grande de lo que cualquiera de los dos quería. Doce líneas más.
      </p>

      <p>
        La subida está escrita en la configuración con el motivo justo al lado, y de eso se trata. Un trinquete no falla cuando un número sube.
        Falla cuando sube <em>calladito</em>. La pregunta no es “¿alguna vez se movió el número para el lado equivocado?”. Es “cuando
        se movió, ¿alguien tuvo que dar explicaciones?”.
      </p>

      <h2 id="retired">Y el que quité</h2>

      <p>
        Había un segundo trinquete, en <code>src/lib.rs</code>, la puerta de entrada del motor que hace el trabajo de verdad con las fotos.
        Cumplió: de 5213 líneas a 4771 entre agosto y septiembre. El 25 de septiembre lo quité de todos modos. El motivo está en{" "}
        <Repo path="scripts/guardrails.sh">guardrails.sh</Repo>:{" "}
        <em>lib.rs se reorganiza tan seguido que un tope de líneas costaba más de lo que evitaba</em>.
      </p>

      <p>
        Piensa en un límite de velocidad en una calle que se repavimenta todas las semanas. No estás atrapando a los que corren, estás multando
        a los obreros. Un trinquete se gana el pan en un archivo que solo crece, porque ahí el número de líneas y el problema son la misma cosa.
        En uno que se parte y se reacomoda todo el tiempo, el número deja de medir el problema y empieza a cobrarles peaje a quienes lo están
        arreglando. Las dos cosas fueron ciertas en este repositorio con menos de un mes de diferencia. La regla no cambió. Cambió el archivo.
      </p>

      <h2 id="stays">Por qué esta vez el orden duró</h2>

      <p>
        Dos cosas evitaron que esto fuera cambiar los muebles de lugar para que todo siguiera igual. La primera: el nuevo almacén compartido
        acepta lo mismo que el <code>useState</code> de React. Si alguna vez escribiste <code>setCount(c =&gt; c + 1)</code>, ya conoces la
        forma. Gracias a eso, unos treinta lugares del código se mudaron sin tener que reescribirse. Una mudanza que obliga a reescribir a
        todos los que llaman es una mudanza que se queda a medias.
      </p>

      <p>
        La segunda: cada ajuste recibió un sí o un no sobre si debe sobrevivir a una recarga de la página. ¿El panel que dejaste abierto?
        Recuérdalo. ¿Una ventana que estaba a la vista cuando se cerró la pestaña? Olvídala, porque traerla de vuelta la pondría encima de una
        foto que ni siquiera has abierto. Eso se decidió una vez por ajuste y quedó por escrito, en vez de ser un valor por defecto que nadie
        eligió.
      </p>

      <h2 id="net">El marcador</h2>

      <p>
        El trinquete frenó el crecimiento. No lo deshizo. AppShell tiene ahora <span className="fig">3564</span> líneas. Son{" "}
        <span className="fig">242</span> menos que en su peor momento, y todavía <span className="fig">314</span> más que el día en que empecé
        a desarmarlo.
      </p>

      <p>
        Eso no quiere decir que el trinquete falle. Mientras tanto siguieron llegando funciones nuevas, y en algún lado tienen que caer. El
        archivo que sostiene toda la app va a seguir sumando líneas mientras la app siga creciendo. La entropía es el cuento de nunca acabar:
        le das al topo y ya asoma otro. No se gana. Solo se agarra más práctica.
      </p>

      <p>
        De la NFL solo me da tiempo de ver los resúmenes, no los partidos enteros, y es la mejor forma que tengo de explicar lo que dio el
        trinquete. No hizo chico el archivo. Es un resumen que llega todos los días, en vez de uno solo al final de una mala temporada, así que
        dejé de enterarme con un mes de retraso.
      </p>

      <h2 id="see">Compruébalo tú</h2>

      <p>
        Cada número de aquí está a un archivo de distancia. <code>eslint.config.mjs</code> tiene los cinco topes con su razón al lado, y{" "}
        <code>guardrails.sh</code> tiene las cuentas que solo pueden bajar, más la nota sobre la que se retiró. Si un número de este artículo no
        coincide con el archivo, créele al archivo.
      </p>
    </>
  );
}
