import { Link } from "../../i18n/Link";
import { Repo, Sources } from "../parts";

export default function SaveTheWorkNotThePicture() {
  return (
    <>
      <p className="post__sourcenote">
        Describe la versión 1 del formato .ihorse al 15 de diciembre de 2026. Una prueba,{" "}
        <Repo path="e2e/ihorse-roundtrip.spec.ts">ihorse-roundtrip.spec.ts</Repo>, guarda un proyecto en el editor real, lo vuelve a abrir y
        compara los dos documentos.
      </p>

      <p>
        Hasta esta versión, Image Horse tenía dos formas de guardar tu trabajo, y ninguna lo guardaba completo. Un <strong>PNG</strong>{" "}
        conserva solo la imagen. Un <Link to="/openraster">.ora de OpenRaster</Link> mantiene las capas separadas, y por eso Krita y GIMP lo
        abren, pero el formato no admite cuadros de texto. Cada texto, flecha y marcador numerado queda pintado en su capa y ya no se puede
        editar, ni siquiera para corregir una errata.
      </p>

      <p>
        Un archivo <strong>.ihorse</strong> es el formato propio del editor, y resuelve ese problema. Guarda un proyecto, ábrelo la semana
        que viene en otra computadora, y podrás reescribir el texto o cambiar la fuente. Las flechas, las máscaras y las superposiciones de
        color también siguen siendo editables. Puedes <Link to="/ihorse">abrir un proyecto de muestra en tu navegador</Link> ahora mismo.
      </p>

      <h2 id="inside">Qué hay en el archivo</h2>

      <p>
        Es un ZIP, igual que un .ora, y a propósito. No tiene nada secreto: cámbiale la extensión a .zip y puedes leer cada parte.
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
        La parte más importante es <code>project.json</code>. Cada texto y cada forma se guarda ahí en el formato del propio motor, el mismo
        JSON que ya usa el autoguardado. Así no hay ninguna conversión que pueda fallar ni perder datos.
      </p>

      <p>
        El proyecto de muestra enseña la ventaja. Su capa <em>Warm tone</em> es un tinte naranja sobre la foto, con una máscara para que
        solo cubra la mitad derecha. Al exportarla como .ora, la capa sale con los píxeles originales de la foto, sin el tinte ni la
        máscara; solo se ven en la vista previa acoplada que acompaña al archivo. En el .ihorse, <code>layers/2.png</code> es, byte por
        byte, igual a la capa de la foto: 572&nbsp;KB. El tinte es un color y una opacidad en el JSON, y la máscara va aparte. Si desactivas
        cualquiera de los dos, la foto de abajo está intacta. El proyecto entero, con cinco capas y seis objetos editables, pesa
        126&nbsp;KB.
      </p>

      <p>
        <em>Actualización, 16 de diciembre.</em> Lo que dije sobre el .ora era cierto el día que se publicó esto, y ya no lo es. Una prueba
        con usuarios encontró el mismo problema. Ahora un .ora lleva la máscara y el tinte de cada capa dos veces: aplicados en la capa,
        para que Krita y GIMP muestren lo mismo que Image Horse, y como los píxeles originales más la máscara y el color, que Image Horse
        vuelve a abrir como una máscara y una superposición. Guardarlo también dejó de cambiar la foto abierta. La diferencia que queda son
        los textos, las flechas y los marcadores: un .ora los guarda como píxeles.
      </p>

      <h2 id="masks">Dos llamadas nuevas al motor, y sin historial</h2>

      <p>
        El motor ya podía entregar y recibir casi todo lo que necesita un proyecto: las capas, sus nombres, su orden, su opacidad y cada
        objeto. Las máscaras eran la excepción, porque solo existían durante la sesión. La versión 1 le agrega dos llamadas al motor de
        Rust: una devuelve la máscara de una capa y otra la restaura. Restaurar no registra un paso para deshacer, porque abrir un archivo
        no es una edición.
      </p>

      <p>
        Eso lleva a la decisión más importante: <strong>un proyecto no incluye tu historial</strong>. Guarda el documento como está ahora,
        no cómo llegó hasta ahí. En parte es por el tamaño, pero sobre todo por la privacidad. El historial registra todo lo que deshiciste:
        el nombre que desenfocaste, el recorte que dejó a alguien fuera. Eso no debería salir de tu computadora solo porque envías un
        archivo. Un proyecto recién abierto empieza con el historial vacío.
      </p>

      <h2 id="privacy">El archivo avisa de lo que contiene</h2>

      <p>
        Aunque no lleve historial, un proyecto guarda cosas que la imagen no muestra: capas ocultas, capas con la opacidad en 0% y los
        píxeles que hay debajo de una máscara. Ocultar no es borrar. Eso es útil cuando quieres retomar el trabajo, pero también es una
        forma de revelar algo sin querer.
      </p>

      <p>
        Por eso el editor avisa al guardar. Si el proyecto contiene algo de eso, el mensaje lo nombra. Con la muestra, dice: <em>“Este
        proyecto también incluye 1 capa oculta, 1 máscara (lo que oculta una máscara sigue en el archivo). Cualquiera a quien se lo envíes
        puede ver esto en Image Horse.”</em> La sección de Configuración dice lo mismo junto al botón, antes de que lo presiones. El consejo
        es sencillo: si solo quieres enviar la imagen, envía un PNG.
      </p>

      <h2 id="untrusted">Leer un archivo que no escribiste tú</h2>

      <p>
        El archivo que te envían puede no haber salido de Image Horse, así que Abrir no confía en <code>project.json</code>. Revisa el
        formato y la versión, y rechaza un archivo de una versión más nueva en vez de adivinar. Cada ruta interna tiene que apuntar dentro
        del archivo, los tamaños y el número de capas tienen un límite, y un objeto con un número que no sea finito se considera ilegible.
      </p>

      <p>
        La forma más fácil de limpiar un objeto es conservar solo los campos de una lista y descartar el resto. Ese método ya nos había
        causado un error: una lista así en el autoguardado perdió, sin avisar, el ajuste de línea del texto y las opciones de sombra durante
        varias versiones
        (<Repo path="docs/adr/060-an-edit-op-merges-the-fields-it-cannot-carry-and-the-archive-stops-being-an-allowlist.md">ADR-060</Repo>).
        La primera versión de este revisor repitió el error a menor escala. Conservaba los números y descartaba las listas, y las cuatro
        esquinas de perspectiva de un objeto son una lista. Cada texto <Link to="/blog/warp-the-layer-keep-the-words">deformado con la
        herramienta Perspectiva</Link> habría vuelto plano. Una prueba unitaria lo detectó antes de publicarlo. Ahora el revisor conserva
        los campos por su tipo (números, textos, listas de números) y no por su nombre, así que un campo que el motor agregue más adelante
        también se conservará.
      </p>

      <h2 id="tested">Cómo lo probamos</h2>

      <p>
        La prueba completa crea un documento con todo lo que el formato promete conservar: un texto, una flecha, un marcador, una máscara
        pintada, una superposición de color y una capa oculta. Lo guarda con el botón real de Configuración y vuelve a abrir el archivo.
        Después compara el nombre, el orden, la opacidad y la visibilidad de cada capa, cada campo de texto y de forma menos los
        identificadores, un hash de cada máscara y un hash de la imagen final. Todo tiene que coincidir, y el contador de deshacer tiene que
        estar en cero. Cuando desactivamos a propósito la restauración de máscaras, la prueba falló, y así sabemos que las revisa de verdad.
      </p>

      <p>
        Al conectar Abrir con el resto del editor (soltar un archivo en la ventana, Elegir archivos, la paleta de comandos) encontramos un
        error de la primera versión, que nunca llegó a publicarse. Abrir un proyecto agrega su imagen a tu galería como una foto nueva y
        luego reconstruye las capas encima. Con la galería llena, la foto no se agregaba, pero la reconstrucción seguía y habría cambiado la
        foto que ya tenías abierta. Ahora solo se reconstruye si la foto se agregó, y con la galería llena recibes un mensaje claro.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">Lo que la versión 1 no hace</p>
        <p>
          No guarda el historial, a propósito. No tiene grupos de capas, porque el editor todavía no los tiene. Cada capa mide lo mismo que
          el lienzo. Y las máscaras siguen perdiéndose al recargar el editor, porque el autoguardado no las conserva. Por ahora, un archivo
          de proyecto es la forma de guardar una máscara para otro día. Eso hay que arreglarlo en el autoguardado, no en este archivo.
        </p>
        <p>
          <em>Actualización, 16 de diciembre.</em> Se arregló en el autoguardado, al día siguiente: una recarga ahora devuelve la máscara de una
          capa y su superposición de color tal como estaban.
        </p>
      </aside>

      <h2 id="viewer">Abrirlo sin el editor</h2>

      <p>
        La <Link to="/ihorse">página de .ihorse</Link> de este sitio tiene un visor que abre la muestra, o cualquier proyecto que sueltes
        ahí, sin subir nada. Puedes ocultar y atenuar capas, ver una máscara por separado y señalar cada texto y cada marcador. No carga el
        motor del editor: lee el ZIP y dibuja con el lienzo del navegador, en el mismo orden que el motor (píxeles, objetos, superposición,
        máscara, opacidad). Fuera del texto, la imagen coincide con la que guardó el editor, con una diferencia de hasta 2 niveles de 255.
        El texto se parece mucho pero no es exacto, porque solo el motor dibuja sus fuentes. La página lo dice, y su botón <em>Como se
        guardó</em> muestra la imagen original.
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
