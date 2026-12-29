import { Figure, Repo, Shot, Sources } from "../parts";

/* Window, layout, photo on screen, its share, Undo and zoom on screen. */
const ROWS = [
  ["1920×1080", "Escritorio", "1220×820", "48%", "Sí"],
  ["1440×900", "Escritorio", "1024×688", "54%", "Sí"],
  ["1280×800", "Escritorio", "875×588", "50%", "Sí"],
  ["1080×1920 (monitor vertical)", "Escritorio", "732×492", "17%", "Sí"],
  ["1024×768", "Escritorio", "676×454", "39%", "Sí"],
  ["1001×900", "Escritorio", "653×439", "32%", "Sí"],
  ["1000×900", "Compacta", "668×449", "33%", "No"],
  ["960×1080 (media pantalla de 1080p)", "Compacta", "628×422", "26%", "No"],
  ["900×1000", "Compacta", "568×382", "24%", "No"],
  ["800×1000", "Compacta", "468×315", "18%", "No"],
  ["768×1024", "Compacta", "436×293", "16%", "No"],
  ["640×1000", "Compacta", "308×207", "10%", "No"],
];

export default function NarrowWindows() {
  return (
    <>
      <p className="post__sourcenote">
        Medido el 9 de diciembre de 2026 con el editor de master en Chromium, una foto de prueba de 1200×800 abierta y la herramienta Pincel
        elegida. Cualquier cambio de diseño mueve estos números, así que tómalos como una foto del momento.
      </p>

      <p>
        En las últimas semanas de trabajo de diseño estuve contando píxeles de <em>alto</em>. ¿Qué tan baja puede ser la ventana antes de que el
        panel Pincel necesite una barra de desplazamiento? ¿Cabe el panel Recortar en 650 píxeles? ¿Qué filas se pueden plegar? Fue un trabajo
        útil, y casi siempre lo medí con ventanas de entre 1366 y 1440 píxeles de ancho.
      </p>

      <p>
        Entonces alguien señaló la otra forma que puede tener una pantalla. Un monitor puesto de lado. Una laptop con el editor en media pantalla
        y una foto de referencia en la otra. A esas ventanas les sobra alto. Lo que les falta es ancho, y nadie había medido qué le pasa al editor
        cuando el ancho se acaba.
      </p>

      <p>Así que lo medí.</p>

      <h2 id="numbers">Doce ventanas, una foto</h2>

      <p>
        La prueba abre la misma foto de 1200×800 en doce tamaños de ventana y anota de qué tamaño queda la foto en pantalla, qué parte de la
        ventana ocupa y si los botones de todos los días siguen ahí. La foto es horizontal, como la mayoría. Eso importa: en una ventana angosta,
        una foto horizontal se ajusta por el <em>ancho</em>, así que cada píxel que toma el panel lateral es un píxel que pierde la foto, y el alto
        que sobra no compra ninguno de vuelta.
      </p>

      <table className="spec">
        <caption className="spec__caption">
          Una foto de 1200×800 ajustada a la ventana. “Versión” es la del editor que toca con ese ancho. La última columna es lo que se midió antes
          del arreglo que se cuenta más abajo.
        </caption>
        <thead>
          <tr>
            <th scope="col">Ventana</th>
            <th scope="col">Versión</th>
            <th scope="col">Foto en pantalla</th>
            <th scope="col">Parte de la ventana</th>
            <th scope="col">Botones de deshacer y zoom</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map(([size, ...cells]) => (
            <tr key={size}>
              <th scope="row">{size}</th>
              {cells.map((cell, i) => (
                <td key={i}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <p>
        Primero la buena noticia: nada se sale por el costado. En todos estos tamaños la página no se desplaza hacia los lados, ningún botón queda
        fuera del borde y ninguna etiqueta aparece cortada. El editor no se <em>rompe</em> cuando la ventana se angosta. Lo que hace es encoger lo
        único que viniste a ver.
      </p>

      <h2 id="panel">El panel no cede</h2>

      <p>
        El panel de herramientas mide 260 píxeles de ancho, siempre, y deja un margen de 12 píxeles a cada lado. Ese ancho se eligió para una
        ventana amplia, y ahí es discreto. Como no se achica, se va quedando con una tajada cada vez más grande a medida que la ventana se angosta:
      </p>

      <ul>
        <li>
          <strong>1440 de ancho:</strong> 284 píxeles, más o menos una quinta parte de la ventana.
        </li>
        <li>
          <strong>1024 de ancho:</strong> los mismos 284, que ahora son el 28%.
        </li>
        <li>
          <strong>800 de ancho:</strong> 268 píxeles en la versión compacta, un tercio de la ventana.
        </li>
        <li>
          <strong>640 de ancho:</strong> otra vez 268, el 42%. A la foto le quedan 308 píxeles.
        </li>
      </ul>

      <h2 id="portrait">Un monitor de pie</h2>

      <Figure
        n={1}
        art={
          <Shot
            src="/blog/narrow-windows/1080x1920.webp"
            width={720}
            height={1280}
            maxWidth={420}
            alt="El editor en una ventana vertical de 1080 por 1920. Una franja de foto queda en medio de un lienzo alto y casi vacío. El panel de herramientas de la izquierda ocupa todo el alto, con los controles en el tercio de arriba y espacio vacío debajo."
          />
        }
      >
        1080×1920. La foto ocupa el 17% de la ventana. El panel mide 1860 píxeles de alto, y los 1255 de abajo están vacíos.
      </Figure>

      <p>
        Un monitor vertical de 1080p tiene 1080 píxeles de ancho, más que los 1000 en los que el editor pasa a su versión compacta. Así que recibe
        el editor de escritorio completo, hecho para una pantalla horizontal, puesto de pie. La foto mide 732 píxeles de ancho y queda como una
        franja en el medio, con una columna alta de lienzo vacío arriba y otra abajo. El panel se estira por todo el alto de la ventana, así que
        dos tercios están en blanco. La barra superior, además, perdió sus etiquetas y se quedó solo con los iconos, porque con el panel abierto
        hay menos de 1276 píxeles para acomodarlas.
      </p>

      <p>
        Nada de eso está mal, en rigor. Cada regla hace lo que le pidieron. Pero ninguna pregunta “¿esta ventana es más alta que ancha?”, y en este
        monitor esa es la única pregunta que importa.
      </p>

      <h2 id="half">Media pantalla</h2>

      <Figure
        n={2}
        art={
          <Shot
            src="/blog/narrow-windows/960x1080.webp"
            width={960}
            height={1080}
            maxWidth={560}
            alt="El editor en una ventana de 960 por 1080, en su versión compacta. Una columna a la izquierda tiene los botones Voz, Herramientas, Galería y Revisar, y luego los controles del pincel. No hay botones de deshacer, rehacer ni zoom en ninguna parte."
          />
        }
      >
        960×1080, media pantalla de 1080p, antes del arreglo. La versión compacta. Busca Deshacer: está en la barra de estado como atajo de teclado,
        y en ningún otro lado.
      </Figure>

      <p>
        Ajusta una ventana a media pantalla de 1920×1080 y te quedan 960×1080. De 1000 píxeles para abajo el editor pasa a su versión compacta: se va
        la barra superior y una sola columna a la izquierda reúne los botones principales, el panel de herramientas y una pestaña de Galería. Ese
        cambio está bien, y la foto hasta gana 15 píxeles de ancho en el momento en que ocurre (las filas de 1001 y 1000 de la tabla). Hay dos cosas
        que no están bien.
      </p>

      <p>
        <strong>Deshacer, Rehacer y el zoom desaparecen.</strong> Estaban en la barra superior, y la columna compacta no los tiene. Con 1001 píxeles
        de ancho hay un botón Deshacer; con 1000 no hay ninguno en pantalla. Ctrl+Z sigue funcionando, y la barra de estado muestra el atajo, pero
        si usas ratón o lápiz perdiste los dos botones que más presionas.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">Arreglado</p>
        <p>
          Este salió junto con el artículo. La columna compacta tiene ahora una tercera fila: Deshacer, Rehacer, Alejar y Acercar, los mismos
          botones con los mismos atajos que la barra superior. Una prueba en el navegador los revisa en 960×1080, 1000×900, 800×1000 y una ventana
          baja de 1000×640, y pasa un trazo de verdad por Deshacer y Rehacer.
        </p>
        <p>
          <em>Actualización, 10 de diciembre.</em> La fila no sale gratis. Son 36 píxeles de alto, así que el panel ahora empieza 124 píxeles más
          abajo en vez de 88. En casi todas las ventanas angostas no pasa nada. En 640×400, que es lo que una laptop de 1280×800 le da a la página
          con el zoom al 200%, sí pasa: a los ajustes les quedan entre 2 y 37 píxeles, según la herramienta, y hay que desplazarse para cada
          control. Eso lo medí después de publicar el arreglo. Está en la lista de abajo.
        </p>
      </aside>

      <p>
        <strong>La versión angosta que teníamos planeada nunca se enciende.</strong> El código dice que por debajo de 900 píxeles los paneles
        laterales deben dejar de empujar la foto y flotar encima de ella como un cajón, para que una ventana angosta conserve un lienzo que sirva.
        Ese cajón solo aparece cuando la ventana es angosta <em>y no</em> está en la versión compacta. Pero la versión compacta empieza en 1000, así
        que toda ventana de menos de 900 ya está en ella. El cajón es la pescadilla que se muerde la cola: no puede aparecer nunca. En su lugar, la
        columna compacta conserva sus 268 píxeles hasta llegar a 600, donde entra la versión para teléfono.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">Las ventanas anchas tienen lo suyo</p>
        <p>
          Mientras medía encontré el problema contrario en los tamaños de siempre. En 1440×900, la foto se ajusta a un área que pasa{" "}
          <em>por debajo</em> de la barra superior flotante y de la tarjeta de la galería: 46 píxeles de la parte de arriba quedan detrás de la barra
          y 55 de la de abajo quedan detrás de la galería. Es el 15% de la foto, tapado, en el tamaño en el que más pruebo. Las ventanas angostas y
          verticales no lo sufren, porque ahí a la foto la limita el ancho y le sobra espacio arriba y abajo.
        </p>
      </aside>

      <h2 id="why">Por qué se nos pasó</h2>

      <p>
        Las pruebas atrapan lo que miran. La suite principal del editor en el navegador tiene 118 archivos. Los que no fijan un tamaño de ventana
        corren en 1280×720, y los tamaños más comunes en los demás son 1600×1100 y 1280×800. Solo ocho archivos llegan a abrir el editor con 1000
        píxeles de ancho o menos. Uno usa una ventana vertical, y es una tableta (768×1024). Ninguno es un monitor vertical ni media pantalla.
      </p>

      <p>
        Las revisiones de diseño tenían el mismo punto ciego. Cuando yo preguntaba “¿esto cabe?”, quería decir “¿cabe a lo alto?”, y lo comprobaba en
        una ventana baja y ancha. Ojos que no ven: nadie probaba en la forma de pantalla de la que trata este artículo, así que ahí nunca falló nada.
      </p>

      <h2 id="next">Lo que sigue</h2>

      <p>Un punto está hecho y otro a medias. Esta es la lista, en el orden en que yo la haría:</p>

      <ol>
        <li>
          <strong>Devolver a la pantalla Deshacer, Rehacer y el zoom</strong> en la versión compacta. Era un error, sin más, y ya está arreglado: son
          la tercera fila de la columna.
        </li>
        <li>
          <strong>Hacer realidad el cajón angosto, o quitarlo.</strong> O el panel flota sobre la foto por debajo de 900 píxeles, como dice el código,
          o se van el comentario y la rama muerta. Ahora mismo el código describe una versión que nadie puede ver.
        </li>
        <li>
          <strong>Darle uso al alto que sobra en una ventana alta.</strong> En un monitor vertical el panel tiene más de mil píxeles vacíos, y la
          galería podría ir ahí en vez de quitarle una franja al lienzo. A medias desde este artículo: en una ventana alta los ajustes del panel ahora
          se reparten con más aire, y el botón Aplicar queda al pie del panel en vez de pegado al último ajuste. La idea de la galería sigue abierta.
        </li>
        <li>
          <strong>Darle espacio al panel con el zoom al 200%.</strong> En 640×400 las filas de botones de encima se comen casi todo el alto del panel.
          Algo tiene que ceder ahí, y no deberían ser los ajustes.
        </li>
        <li>
          <strong>Dejar de tapar la foto en ventanas anchas.</strong> Ajustarla al espacio que dejan libre la barra superior y la galería, no al que hay
          debajo de ellas.
        </li>
        <li>
          <strong>Probar las formas que se nos pasaron.</strong> Agregar 1080×1920, 960×1080 y 800×1000 a las pruebas en el navegador, con una
          comprobación de cuánta ventana recibe la foto, para que el próximo cambio de diseño tenga que rendir cuentas.
        </li>
      </ol>

      <p>
        La lección es sencilla. Una ventana tiene dos dimensiones. Medí una con lupa, y a la gente le apretaba el zapato en la otra.
      </p>

      <Sources label="Fuentes:">
        <Repo path="app/src/lib/layout.ts">layout.ts</Repo>
        <Repo path="app/src/lib/useBreakpoint.ts">useBreakpoint.ts</Repo>
        <Repo path="app/src/app/AppShell.tsx">AppShell.tsx</Repo>
        <Repo path="app/src/components/master-bar/MasterBar.tsx">MasterBar.tsx</Repo>
        <Repo path="playwright.config.ts">playwright.config.ts</Repo>
      </Sources>
    </>
  );
}
