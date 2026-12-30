import { Link } from "../../i18n/Link";
import { Repo, Sources } from "../parts";

export default function SaveTheWorkNotThePicture() {
  return (
    <>
      <p className="post__sourcenote">
        Describe la versión 1 del formato .ihorse al 15 de diciembre de 2026. La ida y vuelta de la que se habla abajo la vigila{" "}
        <Repo path="e2e/ihorse-roundtrip.spec.ts">ihorse-roundtrip.spec.ts</Repo>, que guarda un proyecto en el editor real, lo vuelve a abrir y
        compara los dos documentos.
      </p>

      <p>
        Hasta esta versión, Image Horse tenía dos formas de guardar tu trabajo, y ninguna lo guardaba completo. Un <strong>PNG</strong> conserva
        la imagen y nada más. Un <Link to="/openraster">.ora de OpenRaster</Link> mantiene las capas separadas, y por eso Krita y GIMP lo abren,
        pero el formato no tiene ni idea de lo que es un cuadro de texto. Así que cuando Image Horse escribe uno, cada texto, flecha y marcador
        numerado queda pintado en su capa. Vuelve a abrir ese archivo y el texto es la foto de un texto. Si tenía una errata, ahora es la foto de
        una errata.
      </p>

      <p>
        Un archivo <strong>.ihorse</strong> es el formato propio del editor, y eso lo arregla. Guarda un proyecto, ábrelo en otra computadora la
        semana que viene, y el texto sigue siendo texto: haz clic, reescríbelo, cámbiale la fuente. Las flechas siguen teniendo sus dos puntas.
        Las máscaras siguen siendo máscaras, y las superposiciones de color se pueden apagar. Si quieres,{" "}
        <Link to="/ihorse">abre un proyecto de muestra en tu navegador</Link> ahora mismo y desármalo a tu gusto.
      </p>

      <h2 id="inside">Qué hay en el archivo</h2>

      <p>
        Es un ZIP, igual que un .ora, y a propósito. No tiene nada de secreto: cámbiale la extensión a .zip y puedes leer cada parte.
      </p>

      <pre className="post__code">
        {`mimetype                  primero, sin comprimir: application/vnd.imagehorse.project
project.json              la lista de capas, y cada objeto de cada capa
layers/0.png …            un PNG por capa
masks/2.png               la máscara de una capa: blanco muestra, negro oculta
mergedimage.png           la imagen completa, tal como la dibujó el editor
Thumbnails/thumbnail.png  una vista previa pequeña`}
      </pre>

      <p>
        Lo interesante es <code>project.json</code>. Cada texto y cada forma está escrito ahí con las palabras del propio motor, el mismo JSON
        que ya usa el autoguardado del editor. Eso importa porque no hay ningún paso de traducción que pueda salir mal. Nada se reescribe en un
        formato que sepa menos que el editor.
      </p>

      <p>
        El proyecto de muestra enseña lo que se gana. Su capa <em>Warm tone</em> es un tinte naranja sobre la foto, con una máscara para que solo
        cubra la mitad derecha. Expórtala como .ora y la capa sale con los píxeles pelados de la foto: el tinte y la máscara se quedan en el
        camino, y solo los verías en la vista previa acoplada que el archivo lleva aparte. En el .ihorse, <code>layers/2.png</code> es, byte por
        byte, los mismos 572&nbsp;KB que la capa de la foto. El tinte es un color y una opacidad en el JSON, y la media pantalla es una máscara
        aparte. Apaga cualquiera de los dos al reabrir el archivo y la foto de abajo está intacta. El proyecto entero, cinco capas y seis
        objetos editables, pesa 126&nbsp;KB.
      </p>

      <p>
        <em>Actualización, 16 de diciembre.</em> Esa frase sobre el .ora era cierta el día que se publicó esto, y ya no lo es. Una prueba con
        usuarios encontró el mismo hueco, y ahora un .ora lleva la máscara y el tinte de cada capa dos veces: aplicados en la capa, para que Krita y
        GIMP muestren lo mismo que Image Horse, y como los píxeles limpios más la máscara y el color, que Image Horse vuelve a abrir como una
        máscara y una superposición. Guardarlo también dejó de cambiar la foto abierta. Lo que sigue separando los dos archivos son los textos,
        las flechas y los marcadores: un .ora los guarda como pintura.
      </p>

      <h2 id="masks">Dos llamadas nuevas al motor, y nada de historial</h2>

      <p>
        Casi todo lo que necesita un proyecto, el motor ya sabía entregarlo y recibirlo: las capas, sus nombres y su orden, su opacidad, cada
        objeto. Las máscaras eran la excepción. Viven solo durante la sesión, así que no había forma de sacar una como datos ni de volver a
        ponerla. La versión 1 le agrega dos llamadas al motor de Rust: una devuelve la máscara de una capa y otra la restaura. La que restaura no
        registra un paso para deshacer, y es a propósito: abrir un archivo no es una edición que quieras deshacer.
      </p>

      <p>
        Eso lleva a la decisión de fondo: <strong>un proyecto no incluye tu historial</strong>. Guarda el documento como está ahora, no cómo
        llegó hasta ahí. En parte es por el tamaño. La razón de peso es la privacidad. Un historial es el registro de todo aquello de lo que te
        arrepentiste: el nombre que desenfocaste, el recorte que dejó a alguien fuera. Eso no debería salir de tu computadora solo porque le
        mandaste un archivo a un amigo. Un proyecto recién abierto empieza con borrón y cuenta nueva.
      </p>

      <h2 id="privacy">El archivo pone las cartas sobre la mesa</h2>

      <p>
        Que no lleve historial no lo vuelve inocente. Para ser un proyecto, tiene que guardar cosas que la imagen no muestra: capas ocultas,
        capas con la opacidad en 0% y los píxeles que hay debajo de una máscara. Ocultar algo no es borrarlo, y esa es justo la gracia cuando
        quieres retomar el trabajo. También es exactamente como se filtra un documento.
      </p>

      <p>
        Por eso Guardar lo dice sin rodeos. Si el proyecto lleva algo de eso, el mensaje que sale al guardar lo nombra. Con la muestra, dice:{" "}
        <em>
          “Este proyecto también incluye 1 capa oculta, 1 máscara (lo que oculta una máscara sigue en el archivo). Cualquiera a quien se lo envíes
          puede ver esto en Image Horse.”
        </em>{" "}
        La sección de Configuración dice lo mismo junto al botón, antes de que lo presiones. El consejo es el aburrido de siempre: si lo que
        quieres mandar es la foto, manda un PNG.
      </p>

      <h2 id="untrusted">Leer un archivo que no escribiste tú</h2>

      <p>
        Un formato para guardar también es un formato para abrir, y el archivo que te pasan puede no haber salido de Image Horse. Así que Abrir
        no se fía de <code>project.json</code>. Revisa el formato y la versión, y si el archivo es de una versión más nueva lo rechaza en vez de
        adivinar. Cada ruta interna tiene que apuntar dentro del archivo, los tamaños y el número de capas tienen tope, y cualquier número que no
        sea finito deja ilegible ese objeto.
      </p>

      <p>
        Lo tentador para limpiar un objeto es una lista de los campos que esperas, y tirar el resto. Con esa piedra ya nos habíamos tropezado.
        Una lista así en el autoguardado se comió, sin avisar, el ajuste de línea del texto y las opciones de sombra durante varias versiones (
        <Repo path="docs/adr/060-an-edit-op-merges-the-fields-it-cannot-carry-and-the-archive-stops-being-an-allowlist.md">ADR-060</Repo>). Y la
        primera versión de este revisor tropezó con la misma piedra, en chico: conservaba los números y tiraba las listas, y las cuatro esquinas
        de perspectiva de un objeto son una lista. Cada texto que hubieras{" "}
        <Link to="/blog/warp-the-layer-keep-the-words">doblado con la herramienta Perspectiva</Link> habría vuelto plano. Una prueba unitaria lo
        atrapó antes de que saliera. Ahora el revisor conserva los campos de un objeto por su forma (números, textos, listas de números) y no por
        su nombre, así que un campo que el motor agregue el año que viene pasa sin que nadie tenga que acordarse de sumarlo.
      </p>

      <h2 id="tested">Probado a la antigua</h2>

      <p>
        La prueba de punta a punta arma un documento con todo lo que el formato promete conservar: un texto, una flecha, un marcador, una máscara
        pintada, una superposición de color y una capa oculta. Lo guarda con el botón real de Configuración y vuelve a abrir el archivo. Después
        le pregunta todo al motor: el nombre, el orden, la opacidad y la visibilidad de cada capa, cada campo de texto y de forma menos los
        identificadores, un hash de cada máscara y un hash de la imagen final. Todo tiene que coincidir, y el contador de deshacer tiene que estar
        en cero. Cuando apagamos a propósito la restauración de máscaras, la prueba falló, y así sabemos que de verdad revisa las máscaras.
      </p>

      <p>
        Al conectar Abrir con el resto del editor (soltar un archivo en la ventana, Elegir archivos, la paleta de comandos) apareció un error de la
        primera versión que vale la pena confesar, aunque nunca llegó a publicarse. Abrir un proyecto agrega su imagen a tu galería como una foto
        nueva y luego reconstruye las capas encima. Con la galería llena, la foto no se agregaba, pero nada detenía la reconstrucción, que habría
        caído sobre la foto que ya tenías abierta. Ahora la reconstrucción solo corre si la foto de verdad se agregó, y con la galería llena
        recibes un mensaje claro.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">Lo que la versión 1 no hace</p>
        <p>
          No hay historial, a propósito. No hay grupos de capas, porque el editor todavía no tiene. Cada capa mide lo mismo que el lienzo. Y hay un
          hueco que este archivo deja más a la vista: las máscaras siguen sin sobrevivir a una recarga normal del editor, porque el autoguardado
          nunca aprendió a conservarlas. Por ahora, un archivo de proyecto es la forma de que una máscara pase la noche. Eso hay que arreglarlo en
          el autoguardado, no pidiéndole más a este archivo.
        </p>
        <p>
          <em>Actualización, 16 de diciembre.</em> Se arregló en el autoguardado, al día siguiente: una recarga ahora devuelve la máscara de una
          capa y su superposición de color tal como estaban.
        </p>
      </aside>

      <h2 id="viewer">Abrirlo sin el editor</h2>

      <p>
        La <Link to="/ihorse">página de .ihorse</Link> de este sitio tiene un visor que abre la muestra, o cualquier proyecto que sueltes ahí, sin
        subir nada. Puedes ocultar y atenuar capas, ver una máscara por separado y señalar cada texto y cada marcador. No carga el motor del
        editor. Lee el ZIP y dibuja con el lienzo del navegador, y sigue el orden del motor al pie de la letra: píxeles, objetos, superposición,
        máscara, opacidad. Fuera del texto, la imagen que dibuja coincide con la que guardó el editor con una diferencia de hasta 2 niveles de
        255. El texto se parece mucho pero no es exacto, porque solo el motor dibuja sus fuentes. La página lo dice, y su botón{" "}
        <em>Como se guardó</em> muestra la imagen auténtica.
      </p>

      <Sources label="Fuentes:">
        <Repo path="docs/21-Ihorse-Project-Format.md">El archivo de proyecto (documentación)</Repo>
        <Repo path="docs/adr/117-ihorse-is-the-native-project-file-a-zip-of-pngs-and-the-engines-own-json-without-history.md">ADR-117</Repo>
        <Repo path="app/src/lib/ihorse/format.ts">format.ts</Repo>
        <Repo path="e2e/ihorse-roundtrip.spec.ts">ihorse-roundtrip.spec.ts</Repo>
        <Repo path="marketing/e2e/ihorse.spec.ts">las pruebas del visor</Repo>
      </Sources>
    </>
  );
}
