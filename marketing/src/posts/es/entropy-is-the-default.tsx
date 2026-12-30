import PostAudio from "../../components/PostAudio";
import { Scene } from "../entropy.figures";
import { Figure, Repo } from "../parts";

const SCENE = {
  "Lines per file": "Líneas por archivo",
  "the five pinned caps · ui/ for scale": "los cinco topes · ui/ como escala",
  "the max-lines ceiling": "el techo de max-lines",
  "components/ui/ · 31 files · none over 900": "components/ui/ · 31 archivos · ninguno pasa de 900",
  "900 · max-lines · the five caps are errors since 09-26": "900 · max-lines · los cinco topes dan error desde el 26-09",
  "3,250 → 3,806 while it was being dismantled": "3250 → 3806 mientras lo dividíamos",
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
    "2 · Nadie cambia nada a propósito. Una copia hereda 24px de los controles de zoom, otra toma 36px para igualar la barra de herramientas, otra cambia el globo compartido por un atributo title=. Tres versiones distintas en unos 200px.",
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
    "2 · Un mes después, cuatro son más pequeños y sus topes bajaron con ellos. Uno es más grande: la prueba de contrato pasó de 1015 a 1027 cuando una rama que bajaba topes se encontró con un master donde esos archivos habían crecido. Está escrito en eslint.config.mjs como aritmética de la fusión, porque un tope que sube sin explicación deja de ser un tope.",
  "3 · The same idea on the Rust side did not survive. src/lib.rs is refactored often enough that a blocking line count cost more than it caught, so it was retired on 25 September. A ratchet is worth it where a file only ever accretes — not where it is genuinely being worked.":
    "3 · La misma idea no sobrevivió del lado de Rust. src/lib.rs se reorganiza tan seguido que un tope de líneas costaba más de lo que evitaba, así que se retiró el 25 de septiembre. Un trinquete vale la pena donde un archivo solo acumula, no donde de verdad se está trabajando.",
};

export default function EntropyIsTheDefault() {
  return (
    <>
      <p className="post__sourcenote">
        Todos los números de este artículo salen de dos archivos del repositorio, <Repo path="eslint.config.mjs">eslint.config.mjs</Repo> y{" "}
        <Repo path="scripts/guardrails.sh">scripts/guardrails.sh</Repo>. Ninguno está redondeado.
      </p>
      <PostAudio src="/audio/entropy-is-the-default.mp3" minutes={8} />

      <p>
        En casi todas las casas hay un cajón donde se guarda de todo. En Image Horse ese cajón es un archivo que se llama{" "}
        <code>AppShell.tsx</code>. Con el tiempo reunió el botón de subir, la galería, el lienzo, las herramientas, deshacer, exportar, las
        ventanas emergentes y los controles de zoom. Nadie lo planeó.
      </p>

      <p>
        El 27 de julio el archivo tenía <span className="fig">3250</span> líneas. Pasé un mes sacando partes a otros archivos, y el 27 de agosto
        tenía <span className="fig">3806</span>: <span className="fig">556</span> líneas más.
      </p>

      <p>
        A eso se le llama entropía del código. No hubo un commit malo ni un archivo abandonado: era el archivo en el que más se trabajaba. Las
        funciones nuevas llegaban más rápido de lo que salían las viejas, y la compilación no avisaba.
      </p>

      <Figure n={1} art={<Scene kind="giants" words={SCENE} />}>
        Los cinco archivos de más de 900 líneas, junto a las 31 piezas pequeñas de <code>components/ui/</code> como escala. El más alto llega a
        3250, sigue creciendo hasta 3806 <em>durante</em> el mes en que lo estábamos dividiendo, y solo baja a 3564 cuando pasar del tope se
        convirtió en un error.
      </Figure>

      <h2 id="gravity">Los archivos grandes atraen más código</h2>

      <p>
        En mi casa pasa lo mismo con los cojines. Compré uno porque el sofá se veía vacío, y luego otro. Ahora hay once y nadie puede sentarse.
        Cada compra tenía sentido; el problema es la suma.
      </p>

      <p>
        Un archivo grande es ese sofá. Ya tiene los datos y los botones conectados, así que es el lugar más fácil para agregar la próxima
        función. Después de cien decisiones razonables, nadie puede entender el archivo completo.
      </p>

      <p>
        Con el aspecto de la app pasa lo mismo. Hay un diseño de botón compartido y nueve pantallas que lo necesitan. Tres usan el compartido y
        seis lo copiaron, porque ese día era más rápido. Meses después, las copias difieren en seis píxeles en tres lugares. Cuando se arregla
        el botón compartido, el arreglo llega a tres pantallas y no a las otras seis.
      </p>

      <Figure n={2} art={<Scene kind="drift" controls words={SCENE} />}>
        Es un esquema, no un conteo. Las pantallas son reales; el número ilustra el problema. En el último paso, un arreglo en la pieza
        compartida llega a las tres pantallas que la usan. Las seis que la copiaron tampoco recibirán el próximo.
      </Figure>

      <h2 id="ratchet">La solución fue un número, no una regla</h2>

      <p>
        “Mantén los archivos pequeños” parece una regla, pero no dice cuánto es pequeño. Sin un límite concreto, nadie sabe cuándo la incumple,
        y mencionarla en una revisión de código suena a opinión.
      </p>

      <p>
        Lo que funcionó fue más simple. El 27 de agosto, cada archivo que ya pasaba de 900 líneas quedó fijado{" "}
        <em>en su tamaño exacto de ese día</em>, y desde entonces ese número solo puede bajar.
      </p>

      <p>
        Eso es un trinquete: un mecanismo que avanza en una sola dirección. Quien reduce un archivo baja también su tope, en el mismo
        cambio.
      </p>

      <p>
        Al principio los topes eran solo avisos, y ese fue el error: nadie los leía. Durante un mes, tres de los cinco archivos estuvieron por
        encima de su tope y la compilación siguió en verde. El 26 de septiembre los avisos pasaron a ser errores, y los tres archivos volvieron
        a estar por debajo en ese mismo cambio.
      </p>

      <Figure n={3} art={<Scene kind="ratchet" controls words={SCENE} />}>
        Los cinco archivos, desde el tamaño en que quedaron fijados el 27 de agosto hasta hoy. Cuatro bajaron. Uno subió, y la figura lo muestra.
      </Figure>

      <h2 id="up">El que subió</h2>

      <p>
        Un archivo de pruebas pasó de <span className="fig">1015</span> a <span className="fig">1027</span> líneas. Dos ramas de trabajo le
        habían agregado código a la vez, y al unirlas el resultado superó el tope por doce líneas.
      </p>

      <p>
        La subida está escrita en la configuración, con el motivo al lado. Eso es lo importante. El trinquete no falla cuando un número sube;
        falla cuando sube <em>sin que nadie lo explique</em>.
      </p>

      <h2 id="retired">Y el que quité</h2>

      <p>
        Había un segundo trinquete en <code>src/lib.rs</code>, el archivo principal del motor que procesa las fotos. Funcionó: entre agosto y
        septiembre el archivo bajó de 5213 líneas a 4771. Aun así, lo quité el 25 de septiembre. El motivo está en{" "}
        <Repo path="scripts/guardrails.sh">guardrails.sh</Repo>:{" "}
        <em>lib.rs se reorganiza con tanta frecuencia que un tope de líneas costaba más de lo que evitaba</em>.
      </p>

      <p>
        Un trinquete sirve en un archivo que solo crece, porque ahí el número de líneas es el problema. En un archivo que se divide y se
        reorganiza todo el tiempo, el tope solo estorba a quienes lo están mejorando.
      </p>

      <h2 id="stays">Por qué la limpieza duró</h2>

      <p>
        Por dos razones. La primera: el nuevo almacén compartido acepta lo mismo que la función de <code>useState</code> en React, por ejemplo{" "}
        <code>setCount(c =&gt; c + 1)</code>. Gracias a eso, unos treinta lugares del código se cambiaron sin reescribirlos. Si un cambio obliga
        a reescribir todo lo que depende de él, suele quedar a medias.
      </p>

      <p>
        La segunda: para cada ajuste se decidió si debe conservarse al recargar la página. El panel que dejaste abierto se conserva. Una ventana
        emergente no, porque aparecería sobre una foto que todavía no has abierto. Cada decisión quedó por escrito.
      </p>

      <h2 id="net">El resultado</h2>

      <p>
        El trinquete frenó el crecimiento, pero no lo deshizo. AppShell tiene ahora <span className="fig">3564</span> líneas:{" "}
        <span className="fig">242</span> menos que en su punto más alto, y <span className="fig">314</span> más que el día en que empecé a
        dividirlo.
      </p>

      <p>
        Eso no significa que el trinquete falle. Mientras la app crezca, el archivo que la une seguirá recibiendo código.
      </p>

      <p>
        La entropía no se elimina; se controla. La diferencia es que ahora me entero el mismo día, y no un mes después.
      </p>

      <h2 id="see">Compruébalo tú</h2>

      <p>
        <code>eslint.config.mjs</code> contiene los cinco topes, cada uno con su motivo. <code>guardrails.sh</code> contiene los conteos que solo
        pueden bajar y la nota sobre el que se retiró. Si un número de este artículo no coincide con el archivo, el correcto es el del archivo.
      </p>
    </>
  );
}
