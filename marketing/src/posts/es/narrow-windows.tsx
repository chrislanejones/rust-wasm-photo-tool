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
        elegida. Cualquier cambio de diseño altera estos números, así que solo valen para esa fecha.
      </p>

      <p>
        En las últimas semanas de trabajo de diseño medí píxeles de <em>alto</em>. ¿Qué tan baja puede ser la ventana antes de que el panel
        Pincel necesite una barra de desplazamiento? ¿Cabe el panel Recortar en 650 píxeles? ¿Qué filas se pueden plegar? Fue un trabajo
        útil, pero casi siempre lo hice con ventanas de entre 1366 y 1440 píxeles de ancho.
      </p>

      <p>
        Entonces alguien me recordó que hay pantallas con otra forma: un monitor vertical, o una laptop con el editor en media pantalla y
        una foto de referencia en la otra mitad. Esas ventanas tienen mucho alto y poco ancho, y nadie había medido qué le pasa al editor en
        ellas.
      </p>

      <p>Así que lo medí.</p>

      <h2 id="numbers">Doce ventanas, una foto</h2>

      <p>
        La prueba abre la misma foto de 1200×800 en doce tamaños de ventana. Anota el tamaño de la foto en pantalla, qué parte de la ventana
        ocupa y si los botones más usados siguen ahí. La foto es horizontal, como la mayoría. En una ventana angosta, una foto horizontal se
        ajusta por el <em>ancho</em>, así que cada píxel que toma el panel lateral lo pierde la foto, y el alto que sobra no lo compensa.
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
        Primero, lo bueno: nada queda cortado. En todos estos tamaños la página no se desplaza hacia los lados, y ningún botón ni etiqueta
        queda fuera del borde. El editor no se <em>rompe</em> en una ventana angosta. Lo que hace es reducir la foto.
      </p>

      <h2 id="panel">El panel no se reduce</h2>

      <p>
        El panel de herramientas mide siempre 260 píxeles de ancho y deja un margen de 12 píxeles a cada lado. Ese ancho se eligió para una
        ventana amplia. Como no se reduce, ocupa una parte cada vez mayor cuando la ventana es más angosta:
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

      <h2 id="portrait">Un monitor vertical</h2>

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
        Un monitor vertical de 1080p tiene 1080 píxeles de ancho, más que los 1000 en los que el editor pasa a su versión compacta. Por eso
        recibe el editor de escritorio completo, hecho para una pantalla horizontal. La foto mide 732 píxeles de ancho y queda en el centro,
        con mucho lienzo vacío arriba y abajo. El panel ocupa todo el alto de la ventana, y dos tercios están vacíos. Además, la barra
        superior muestra solo iconos, porque con el panel abierto quedan menos de 1276 píxeles para las etiquetas.
      </p>

      <p>
        Cada regla funciona como se escribió. Pero ninguna pregunta “¿esta ventana es más alta que ancha?”, y en este monitor eso es lo
        único que importa.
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
        Media pantalla de 1920×1080 son 960×1080. Con 1000 píxeles o menos, el editor pasa a su versión compacta: desaparece la barra
        superior, y una sola columna a la izquierda reúne los botones principales, el panel de herramientas y una pestaña de Galería. Ese
        cambio está bien, y la foto incluso gana 15 píxeles de ancho (las filas de 1001 y 1000 de la tabla). Pero hay dos problemas.
      </p>

      <p>
        <strong>Deshacer, Rehacer y el zoom desaparecen.</strong> Estaban en la barra superior, y la columna compacta no los tiene. Con 1001
        píxeles de ancho hay un botón Deshacer; con 1000 no hay ninguno. Ctrl+Z sigue funcionando, y la barra de estado muestra el atajo,
        pero con ratón o lápiz pierdes los dos botones que más usas.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">Arreglado</p>
        <p>
          Este arreglo se publicó junto con el artículo. La columna compacta tiene ahora una tercera fila: Deshacer, Rehacer, Alejar y
          Acercar, con los mismos atajos que en la barra superior. Una prueba en el navegador los revisa en 960×1080, 1000×900, 800×1000 y
          una ventana baja de 1000×640, y deshace y rehace un trazo real.
        </p>
        <p>
          <em>Actualización, 10 de diciembre.</em> La fila tiene un costo. Ocupa 36 píxeles de alto, así que el panel ahora empieza a 124
          píxeles en vez de 88. En casi todas las ventanas angostas no importa. En 640×400, que es lo que una laptop de 1280×800 le da a la
          página con el zoom al 200%, sí importa: a los ajustes les quedan entre 2 y 37 píxeles, según la herramienta, y hay que desplazarse
          para llegar a cada control. Lo medí después de publicar el arreglo. Está en la lista de abajo.
        </p>
      </aside>

      <p>
        <strong>La versión angosta que habíamos planeado nunca se activa.</strong> El código dice que por debajo de 900 píxeles los paneles
        laterales deben flotar sobre la foto, como un cajón, para que quede más lienzo. Ese cajón solo aparece cuando la ventana es angosta{" "}
        <em>y no</em> está en la versión compacta. Pero la versión compacta empieza en 1000, así que toda ventana de menos de 900 ya la usa,
        y el cajón no puede aparecer nunca. En su lugar, la columna compacta conserva sus 268 píxeles hasta los 600, donde empieza la
        versión para teléfono.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">
          Las ventanas anchas tienen el problema contrario
        </p>
        <p>
          Mientras medía encontré otro problema en los tamaños más comunes. En 1440×900, la foto se ajusta a un área que pasa <em>por
          debajo</em> de la barra superior flotante y de la tarjeta de la galería: la barra tapa 46 píxeles de arriba y la galería tapa 55
          de abajo. Es el 15% de la foto, en el tamaño en el que más pruebo. En las ventanas angostas y verticales no pasa, porque ahí la
          foto está limitada por el ancho y tiene espacio arriba y abajo.
        </p>
      </aside>

      <h2 id="why">Por qué no lo vimos</h2>

      <p>
        Las pruebas solo detectan lo que revisan. El conjunto principal de pruebas del editor en el navegador tiene 118 archivos. Los que no
        fijan un tamaño de ventana usan 1280×720, y los tamaños más comunes en los demás son 1600×1100 y 1280×800. Solo ocho archivos abren
        el editor con 1000 píxeles de ancho o menos. Uno usa una ventana vertical, y es una tableta (768×1024). Ninguno usa un monitor
        vertical ni media pantalla.
      </p>

      <p>
        Las revisiones de diseño tenían el mismo problema. Cuando yo preguntaba “¿esto cabe?”, quería decir “¿cabe a lo alto?”, y lo
        comprobaba en una ventana baja y ancha. Nadie probaba en las pantallas de las que trata este artículo, así que nadie vio el fallo.
      </p>

      <h2 id="next">Próximos pasos</h2>

      <p>
        Un punto está hecho y otro está hecho en parte. Esta es la lista, en el orden que yo seguiría:
      </p>

      <ol>
        <li>
          <strong>Volver a mostrar Deshacer, Rehacer y el zoom</strong> en la versión compacta. Era un error, y ya está arreglado: son la
          tercera fila de la columna.
        </li>
        <li>
          <strong>Hacer que el cajón angosto funcione, o quitarlo.</strong> O el panel flota sobre la foto por debajo de 900 píxeles, como
          dice el código, o se eliminan el comentario y el código que no se usa. Ahora mismo el código describe una versión que nadie puede
          ver.
        </li>
        <li>
          <strong>Aprovechar el alto que sobra en una ventana alta.</strong> En un monitor vertical el panel tiene más de mil píxeles
          vacíos, y la galería podría ir ahí en vez de ocupar una parte del lienzo. Hecho en parte desde este artículo: en una ventana alta
          los ajustes del panel tienen ahora más espacio entre ellos, y el botón Aplicar está al final del panel en vez de justo debajo del
          último ajuste. La idea de la galería sigue pendiente.
        </li>
        <li>
          <strong>Darle espacio al panel con el zoom al 200%.</strong> En 640×400 las filas de botones ocupan casi todo el alto del panel.
          Hay que reducir algo, y no deberían ser los ajustes.
        </li>
        <li>
          <strong>Dejar de tapar la foto en ventanas anchas.</strong> Ajustarla al espacio libre entre la barra superior y la galería.
        </li>
        <li>
          <strong>Probar los tamaños que faltaban.</strong> Agregar 1080×1920, 960×1080 y 800×1000 a las pruebas en el navegador, y
          comprobar cuánta ventana recibe la foto, para que el próximo cambio de diseño también lo tenga en cuenta.
        </li>
      </ol>

      <p>
        La lección es sencilla. Una ventana tiene dos dimensiones. Yo medí una con mucho cuidado, y el problema estaba en la otra.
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
