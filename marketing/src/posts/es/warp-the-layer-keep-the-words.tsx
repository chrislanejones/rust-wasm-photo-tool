import PostAudio from "../../components/PostAudio";
import { Figure, Out, Repo, Sources } from "../parts";
import { LayerFigure } from "../warp-the-layer-keep-the-words.shared";

export default function WarpTheLayerKeepTheWords() {
  return (
    <>
      <p className="post__sourcenote">
        Describe las herramientas Perspectiva, Distorsión y Sesgo al 2 de diciembre de 2026. Una prueba,{" "}
        <Repo path="e2e/perspective-vector.spec.ts">perspective-vector.spec.ts</Repo>, comprueba los tres modos en el editor real.
      </p>
      <PostAudio src="/audio/warp-the-layer-keep-the-words.mp3" minutes={5} />

      <p>
        Image Horse tiene desde hace tiempo una herramienta de perspectiva: arrastras cuatro esquinas y presionas Aplicar. Tiene tres modos
        que comparten el mismo marco. <strong>Perspectiva</strong> refleja la esquina que arrastras, así que un rectángulo se vuelve un
        trapecio, como un edificio visto desde abajo. <strong>Distorsión</strong> deja mover cada esquina a cualquier lugar.{" "}
        <strong>Sesgo</strong> desliza una esquina a lo largo de su borde.
      </p>

      <p>
        También tenía un defecto importante. Si primero hacías clic en un cuadrado o en un texto, solo se deformaba ese objeto, y seguía
        siendo editable. Si no hacías clic en nada, se deformaban <em>solo los píxeles</em> de la foto, y el texto de encima se quedaba en
        su lugar. La única forma de mover las dos cosas juntas era acoplar el texto a la imagen, y entonces ya no podías corregir una
        errata.
      </p>

      <h2 id="target">Elige qué deformar: la capa o un solo objeto</h2>

      <p>
        El panel tiene ahora una fila, <strong>Qué deformar</strong>, con dos opciones, en los mismos botones que usa el resto del editor.
      </p>

      <ul>
        <li>
          <strong>Capa</strong> es la opción predeterminada. El marco rodea todo lo que hay en la capa activa: la foto, cada texto y cada
          forma. Aplicar lo deforma todo en <strong>un solo paso</strong>. Presiona Ctrl+Z una vez y la foto, el texto y el cuadrado vuelven
          juntos.
        </li>
        <li>
          <strong>Objeto</strong> deforma una sola cosa. Haz clic en ella en el lienzo, elígela en la lista Reseleccionar, o haz clic
          derecho en una forma y elige <em>Transformar objeto</em>. Si no hay nada elegido, no aparecen ni el marco ni el botón Aplicar.
        </li>
      </ul>

      <p>
        Esa última regla es la que más me importa. La herramienta anterior, si no tenía un objeto, deformaba los píxeles sin avisar. Ahora
        Objeto nunca se convierte en Capa sin decirlo, y Capa nunca acopla nada. Una capa oculta no se transforma: el panel dice <em>La capa
        está oculta</em> y Aplicar queda desactivado.
      </p>

      <Figure
        n={1}
        art={
          <LayerFigure label="A la izquierda, una capa con una foto, un texto y un cuadrado. A la derecha, la misma capa deformada en trapecio. La foto, el marco del texto y el cuadrado se movieron con la misma perspectiva." />
        }
      >
        Una capa, una deformación. El marco del texto y el cuadrado de la derecha son los rectángulos de la izquierda con la misma
        perspectiva que la foto. El texto sigue siendo texto: cada objeto recibe sus cuatro esquinas nuevas y las palabras se dibujan según
        ellas.
      </Figure>

      <h2 id="how">Cómo sigue siendo editable el texto</h2>

      <p>
        Deformar algo por sus cuatro esquinas es una operación matemática que se llama homografía. Su ventaja es que cuatro puntos la
        definen por completo: si sabes a dónde van las cuatro esquinas, sabes a dónde va cualquier otro punto.
      </p>

      <p>
        En Image Horse, cada texto y cada forma ya guarda sus propias cuatro esquinas, como fracciones de su marco. Por eso un texto
        deformado sigue siendo editable: el motor dibuja las palabras y luego las ajusta a esas esquinas. Deformar una capa no exige nada
        nuevo del motor. Para cada objeto toma las cuatro esquinas donde está dibujado <em>en este momento</em>, les aplica la deformación
        de la capa y guarda el resultado en el objeto.
      </p>

      <p>
        Como cuatro puntos definen una homografía, esto no es una aproximación. Un punto en medio del texto queda exactamente donde queda
        ese mismo punto de la foto, y una prueba unitaria lo comprueba. Si un objeto ya estaba inclinado, la deformación nueva se suma a la
        anterior.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">Lo que no cambió</p>
        <p>
          El formato en que se guarda. El registro de ediciones anota los mismos tres tipos de paso de siempre: deformar estos píxeles, dar
          estas esquinas a este texto, dar esas esquinas a esa forma. Ahora van unidos en un solo paso. Un archivo guardado hoy se abre en
          la versión de ayer, y al repetir el registro se obtiene la misma imagen.
        </p>
      </aside>

      <h2 id="tested">Cómo lo probamos</h2>

      <p>
        La prueba completa pone una foto, un texto y un cuadrado en una capa, y usa los tres modos en el editor real, en Chromium: arrastra
        una esquina, presiona Aplicar y consulta el resultado en el motor. La foto cambió, el cuadrado y el texto llevan una deformación, el
        texto sigue diciendo <code>Hello</code>, el contador de deshacer subió exactamente en uno, y un solo Ctrl+Z devuelve las tres cosas.
        Otras dos pruebas revisan los casos sin efecto: Objeto sin nada elegido no tiene marco, y una capa oculta no se puede deformar.
      </p>

      <h2 id="chrome">Mientras tanto, en Chrome</h2>

      <p>
        El navegador empieza a hacer algo parecido. Chrome tiene en marcha una prueba pública (<em>origin trial</em>) que se llama{" "}
        <Out href="https://developer.chrome.com/blog/html-in-canvas-origin-trial">HTML-in-Canvas</Out>. Permite que una página dibuje
        elementos HTML reales (texto, controles de formulario, diseños completos) en un <code>&lt;canvas&gt;</code> con{" "}
        <code>drawElementImage()</code>, y que luego los transforme como cualquier otra cosa del lienzo. La{" "}
        <Out href="https://developer.chrome.com/docs/modern-web-guidance/guides/visual-design/expose-canvas-content-to-browser-features.md.txt">guía
        de Google</Out> trata de lo que me importa aquí: que las funciones del navegador sigan reconociendo ese contenido, en vez de ver
        solo píxeles.
      </p>

      <p>
        Para que quede claro: <strong>Image Horse no usa HTML-in-Canvas.</strong> La deformación de capas la calcula nuestro propio motor, y
        funciona en todos los navegadores compatibles con el editor. HTML-in-Canvas todavía es un experimento y sigue cambiando: el atributo
        que lo activa en un lienzo <Out href="https://developer.chrome.com/blog/html-in-canvas-ot-changes">cambió de nombre durante la
        prueba</Out>. Quiero probarlo con plantillas gráficas hechas en HTML real, pero no entrará en el editor mientras sea una prueba. Si
        algún día entra, la regla será la misma: se puede transformar todo, pero el texto sigue siendo texto.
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
