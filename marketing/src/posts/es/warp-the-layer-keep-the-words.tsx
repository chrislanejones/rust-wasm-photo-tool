import PostAudio from "../../components/PostAudio";
import { Figure, Out, Repo, Sources } from "../parts";
import { LayerFigure } from "../warp-the-layer-keep-the-words.shared";

export default function WarpTheLayerKeepTheWords() {
  return (
    <>
      <p className="post__sourcenote">
        Describe las herramientas Perspectiva, Distorsión y Sesgo al 2 de diciembre de 2026. Lo que se cuenta aquí lo vigila{" "}
        <Repo path="e2e/perspective-vector.spec.ts">perspective-vector.spec.ts</Repo>, que pasa el editor real por los tres modos.
      </p>
      <PostAudio src="/audio/warp-the-layer-keep-the-words.mp3" minutes={5} />

      <p>
        Image Horse tiene desde hace tiempo una herramienta de perspectiva: cuatro esquinas, las arrastras, Aplicar. Venía en tres sabores que
        comparten el mismo marco. <strong>Perspectiva</strong> repite en espejo la esquina que arrastras, así que un rectángulo se vuelve un
        trapecio, como un edificio visto desde abajo. <strong>Distorsión</strong> deja que cada esquina vaya a donde quiera.{" "}
        <strong>Sesgo</strong> desliza una esquina a lo largo de su borde.
      </p>

      <p>
        También tenía un punto ciego, y de los grandes. Si primero hacías clic en un cuadrado o en un texto, la deformación caía sobre ese único
        objeto, que seguía siendo editable. Si no hacías clic en nada, el marco rodeaba la foto y la deformación movía{" "}
        <em>solo los píxeles</em>. El texto que habías puesto encima se quedaba clavado en su sitio, flotando sobre una foto que se había
        inclinado debajo de él. La única forma de mover las dos cosas juntas era acoplar el texto a la imagen, y una palabra acoplada es la foto
        de una palabra. A una foto no le corriges una errata.
      </p>

      <h2 id="target">Elige qué deformar: la capa o una sola cosa</h2>

      <p>
        El panel tiene ahora una fila, <strong>Qué deformar</strong>, con dos opciones, en los mismos botones que usa el resto del editor.
      </p>

      <ul>
        <li>
          <strong>Capa</strong> es lo que viene elegido. El marco rodea todo lo que hay en la capa activa: la foto, cada texto y cada forma.
          Aplicar lo deforma todo, y es <strong>un solo paso</strong>. Presiona Ctrl+Z una vez y la foto, el texto y el cuadrado vuelven juntos.
        </li>
        <li>
          <strong>Objeto</strong> deforma una sola cosa. Haz clic en ella en el lienzo, elígela en la lista Reseleccionar, o haz clic derecho en
          una forma y elige <em>Transformar objeto</em>. Si no hay nada elegido, no hay marco ni botón Aplicar: solo los objetos, esperando el
          clic.
        </li>
      </ul>

      <p>
        Esa última línea es la regla que más me importa. Cuando la herramienta vieja no tenía objeto, deformaba los píxeles y no decía nada.
        Ahora Objeto nunca se convierte en Capa por debajo del agua, y Capa nunca acopla nada. Una capa oculta no se transforma: el panel dice{" "}
        <em>La capa está oculta</em> y Aplicar queda desactivado.
      </p>

      <Figure
        n={1}
        art={
          <LayerFigure label="A la izquierda, una capa con una foto, un texto y un cuadrado. A la derecha, la misma capa deformada en trapecio. La foto, el marco del texto y el cuadrado se movieron con la misma perspectiva." />
        }
      >
        Una capa, una deformación. El marco del texto y el cuadrado de la derecha son los rectángulos de la izquierda pasados por la misma
        perspectiva que la foto. El texto sigue siendo texto: cada objeto recibe sus cuatro esquinas nuevas y las palabras se dibujan a través de
        ellas.
      </Figure>

      <h2 id="how">Cómo se salvan las palabras</h2>

      <p>
        Deformar algo por sus cuatro esquinas es una operación matemática concreta que se llama homografía. Lo útil de una homografía es que
        cuatro puntos la definen por completo: dime a dónde van cuatro esquinas y todos los demás puntos van detrás.
      </p>

      <p>
        En Image Horse, cada texto y cada forma ya guarda sus propias cuatro esquinas, como fracciones de su propio marco. Por eso un texto
        deformado sigue siendo editable: el motor dibuja las palabras y luego las dobla a través de esas esquinas. Así que deformar una capa no
        le pide nada nuevo al motor. Para cada objeto toma las cuatro esquinas donde está dibujado <em>en este momento</em>, las pasa por la
        deformación de la capa y le devuelve las cuatro respuestas.
      </p>

      <p>
        Como cuatro puntos definen una homografía, esto no es una aproximación. Un punto en medio del texto cae exactamente donde cae ese mismo
        punto de la foto. Una de las pruebas unitarias comprueba justo eso. Y si un objeto ya estaba inclinado, la deformación nueva se suma a la
        anterior en vez de borrarla.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">Lo que no cambió</p>
        <p>
          El formato en que se guarda. El registro de ediciones anota los mismos tres tipos de paso de siempre: deforma estos píxeles, dale estas
          esquinas a este texto, dale aquellas a esa forma. Solo que ahora van unidos en un paso. Un archivo guardado hoy se abre en la versión de
          ayer, y al repetir el registro sale la misma imagen.
        </p>
      </aside>

      <h2 id="tested">Probado a la antigua</h2>

      <p>
        La prueba de punta a punta pone una foto, un texto y un cuadrado en una capa, y pasa los tres modos por el editor real en Chromium:
        arrastra una esquina, presiona Aplicar y le pregunta al motor qué tiene ahora. La foto cambió, el cuadrado lleva una deformación, el
        texto lleva una y sigue diciendo <code>Hello</code>, el contador de deshacer subió exactamente en uno, y un solo Ctrl+Z devuelve las
        tres cosas. Otras dos pruebas revisan las negativas: Objeto sin nada elegido no tiene marco, y a una capa oculta no se le puede aplicar
        nada.
      </p>

      <h2 id="chrome">Mientras tanto, en Chrome</h2>

      <p>
        El navegador empieza a ir por el mismo camino. Chrome tiene en marcha una prueba pública (<em>origin trial</em>) que se llama{" "}
        <Out href="https://developer.chrome.com/blog/html-in-canvas-origin-trial">HTML-in-Canvas</Out>. Permite que una página dibuje elementos
        HTML de verdad (texto, controles de formulario, diseños completos) en un <code>&lt;canvas&gt;</code> con{" "}
        <code>drawElementImage()</code>, y que luego los transforme como cualquier otra cosa del lienzo. La{" "}
        <Out href="https://developer.chrome.com/docs/modern-web-guidance/guides/visual-design/expose-canvas-content-to-browser-features.md.txt">
          guía de Google
        </Out>{" "}
        trata justo de lo que me importa aquí: que lo dibujado siga a la vista de las funciones del propio navegador, en vez de volverse un montón
        de píxeles anónimos.
      </p>

      <p>
        Para que quede claro qué es lo que hay hoy: <strong>Image Horse no usa HTML-in-Canvas.</strong> La deformación de capas de arriba son las
        matemáticas de nuestro propio motor, y funciona en todos los navegadores donde corre el editor. HTML-in-Canvas todavía es un experimento
        y sigue cambiando: el atributo que lo activa en un lienzo{" "}
        <Out href="https://developer.chrome.com/blog/html-in-canvas-ot-changes">cambió de nombre en plena prueba</Out>. Lo tengo en la lista para
        probarlo con gráficos de plantilla hechos en HTML real, y no va a entrar en el editor mientras sea una prueba. Si algún día entra, la
        regla de este artículo sigue en pie: transfórmalo, pero que las palabras sigan siendo palabras.
      </p>

      <Sources label="Fuentes:">
        <Repo path="app/src/lib/perspectiveLayer.ts">perspectiveLayer.ts</Repo>
        <Repo path="app/src/hooks/usePerspectiveTool.ts">usePerspectiveTool.ts</Repo>
        <Repo path="e2e/perspective-vector.spec.ts">perspective-vector.spec.ts</Repo>
        <Out href="https://developer.chrome.com/blog/html-in-canvas-origin-trial">Prueba de HTML-in-Canvas</Out>
        <Out href="https://groups.google.com/a/chromium.org/g/Blink-dev/c/t_nGEmJ_v4s">Intent to Experiment (blink-dev)</Out>
      </Sources>
    </>
  );
}
