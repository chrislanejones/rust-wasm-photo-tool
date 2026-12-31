# Image Horse in Spanish: for a native reader

Every Spanish line in the editor and on the website: 7,495 of them, drafted and not yet
read by a native speaker. **To send a correction**, edit the Spanish column on GitHub (the pencil on
this page) and open a pull request, or use **Send a correction** in the editor (Settings › General ›
Language) or at the foot of any Spanish page of [the website](https://imagehorse.app/es): it opens a
form with the page already filled in. One line is as welcome as a hundred. Leave
`{words in braces}` and `<tags>` as they are; `one | other` is a line's singular and plural. The voice we
aim for is in [GLOSSARY.md](../../shared/i18n/GLOSSARY.md).

The lines people see most are on this page. The rest:

- [Part 2](review-es-2.md): Editor: settings (80), Editor: account (130), Editor: top bar and shell (101), Editor: toasts (121), Editor: tools (152), Editor: text, shapes and pins (257), Editor: canvas (123), Editor: gallery (139), Editor: tool names and the command palette (79)
- [Part 3](review-es-3.md): Editor: files, sync and storage (296), Editor: voice (117), Website: about (17), Website: architecture (218), Website: blog (9), Website: What's Coming (34), Website: contact (102)
- [Part 4](review-es-4.md): Website: design system (1004), Website: faq (60), Website: features (55)
- [Part 5](review-es-5.md): Website: formats (286), Website: ihorse (217), Website: legal pages (54), Website: palette (28), Website: photopea (81), Website: blog posts' frame (23), Website: blog titles and summaries (63), Website: pricing (142), Website: search results (106), Website: sitemap (26), Website: tool pages (207), Website: tools (37), Website: trail (42)
- [Part 6](review-es-6.md): Website: Features page cards (192), Website: Features page notes (99), Website: What's Coming items (147), Editor: what Voice listens for, spoken and not shown (315)

## Words to settle

These lines say one thing two ways. Which word is right?

| English | Most lines say | These say | Lines |
| --- | --- | --- | --- |
| sample | muestra | ejemplo | 5: `editor/account/account.export.project.sample`, `editor/account/account.export.project.sampleFailed`, `editor/chrome/new.samples`, … |
| resize | cambiar tamaño | tamaño | 40: `editor/tools/tools.paste.compress`, `editor/tools/tools.paste.compress.title`, `editor/text/resize.title`, … |
| resize | cambiar tamaño | redimensionar | 3: `editor/voice/voice.size.whichIt`, `editor/voice/voice.size.stretch`, `site/designSystem/numberField.hover.looks` |
| preset | preajuste | valores rápidos | 1: `editor/commands/commands.ui.presets` |
| undo | deshacer | paso | 16: `site/designSystem/enhance.resize.commits`, `site/designSystem/enhance.adjustments.commits`, `site/designSystem/enhance.levels.commits`, … |
| export | exportar | archivo | 4: `editor/chrome/exportLimit.error`, `editor/chrome/exportCompare.status.error`, `editor/chrome/exportCompare.status.measuring`, … |
| upload | subir | original | 7: `editor/account/account.image.originalHash.body`, `editor/account/account.storage.body`, `editor/account/account.storage.signIn`, … |
| sign in | iniciar sesión | con sesión | 2: `editor/account/account.connections.checking`, `site/pricing/tier.free.tag` |
| sign in | iniciar sesión | cuenta | 2: `site/home/runs.off.cap`, `site/featureNotes/mcp-connections-preview-beta-settings-beta.detail` |

## The top bar (12)

| Line | English | Spanish | Where |
| --- | --- | --- | --- |
| `editor/chrome/topbar.controls` | Editor controls | Controles del editor | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/chrome/topbar.tools` | Tools | Herramientas | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/chrome/topbar.gallery` | Gallery | Galería | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/chrome/topbar.review` | Review | Revisar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/chrome/topbar.zoom` | Zoom | Zoom | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/chrome/topbar.new` | New | Nuevo | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/chrome/topbar.compare` | Compare | Comparar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/chrome/topbar.compare.show` | A/B Compare | Comparar A/B | Editor: top bar and shell |
| `editor/chrome/topbar.compare.hide` | Hide A/B Compare | Ocultar Comparar A/B | Editor: top bar and shell |
| `editor/chrome/topbar.comparePhotos` | Compare two photos | Comparar dos fotos | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/chrome/topbar.comparePhotos.stop` | Stop comparing | Dejar de comparar | Editor: top bar and shell |
| `editor/chrome/topbar.export` | Export | Exportar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |

## Tool names (96)

| Line | English | Spanish | Where |
| --- | --- | --- | --- |
| `editor/commands/commands.tool.enhance` | Enhance | Mejorar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.enhance.body` | Shrink it, resize it, adjust the pixels, or hand it to a model | Comprime, cambia el tamaño, ajusta los píxeles o usa un modelo de IA | Editor: tool names and the command palette |
| `editor/commands/commands.tool.enhance.compress` | Resize & Compress | Tamaño y compresión | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.enhance.compress.body` | Set new dimensions and shrink the file — one panel, both scores | Cambia las medidas y reduce el archivo: un panel, los dos resultados | Editor: tool names and the command palette |
| `editor/commands/commands.tool.enhance.adjustments` | Adjustments | Ajustes | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.enhance.adjustments.body` | Brightness, contrast, saturation, shadows and sharpen | Brillo, contraste, saturación, sombras y enfoque | Editor: tool names and the command palette |
| `editor/commands/commands.tool.enhance.levels` | Levels | Niveles | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.enhance.levels.body` | Set the black point, white point and midtones, with a live preview | Fija el punto negro, el punto blanco y los medios tonos, con vista previa en vivo | Editor: tool names and the command palette |
| `editor/commands/commands.tool.enhance.presets` | Presets | Preajustes | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.enhance.presets.body` | One-click color looks, previewed on your photo before you commit | Estilos de color con un clic, con vista previa en tu foto antes de aplicarlos | Editor: tool names and the command palette |
| `editor/commands/commands.tool.enhance.ai` | AI | IA | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.enhance.ai.body` | Background removal and object removal, run on a model | Quita el fondo o un objeto con un modelo | Editor: tool names and the command palette |
| `editor/commands/commands.tool.select` | Select | Seleccionar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.select.body` | Wand, edge-aware, lasso, color range or marquee | Varita, con bordes, lazo, gama de color o marco | Editor: tool names and the command palette |
| `editor/commands/commands.tool.select.magicWand` | Magic Wand | Varita mágica | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/commands/commands.tool.select.magicWand.body` | Flood-fill a region within a color tolerance | Selecciona una zona según la tolerancia de color | Editor: tool names and the command palette |
| `editor/commands/commands.tool.select.edgeAware` | Edge-aware | Con bordes | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/commands/commands.tool.select.edgeAware.body` | Same fill, walled in by the edge map so it stops at the outline | Lo mismo, pero se detiene en el contorno de los objetos | Editor: tool names and the command palette |
| `editor/commands/commands.tool.select.magneticLasso` | Magnetic Lasso | Lazo magnético | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/commands/commands.tool.select.magneticLasso.body` | Click anchors and the wire path-finds along the edges | Pon puntos con clics y la línea sigue los bordes | Editor: tool names and the command palette |
| `editor/commands/commands.tool.select.colorRange` | Color Range | Gama de color | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/commands/commands.tool.select.colorRange.body` | Every pixel near the clicked color, anywhere in the image | Todos los píxeles parecidos al color elegido, en toda la imagen | Editor: tool names and the command palette |
| `editor/commands/commands.tool.select.rectangle` | Rectangle | Rectángulo | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/commands/commands.tool.select.rectangle.body` | Drag out a rectangular marquee | Arrastra un marco rectangular | Editor: tool names and the command palette |
| `editor/commands/commands.tool.select.ellipse` | Ellipse | Elipse | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/commands/commands.tool.select.ellipse.body` | Drag out the ellipse inscribed in that rectangle | Arrastra la elipse que cabe en ese rectángulo | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create` | Create | Crear | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.create.body` | Paint, draw, stamp, annotate and type onto the image | Pinta, dibuja, pon sellos, anota y escribe en la imagen | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.brush` | Brush | Pincel | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.brush.body` | Freehand paint straight onto the canvas | Pinta a mano alzada en el lienzo | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.pen` | Pen | Pluma | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.pen.body` | Bézier paths — click anchors, drag to curve | Trazados Bézier: haz clic para poner puntos y arrastra para curvar | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.cloneStamp` | Clone Stamp | Tampón de clonar | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.cloneStamp.body` | Alt+click a source point, then paint pixels from it | Alt+clic en un punto de origen y pinta con sus píxeles | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.blurBrush` | Blur Brush | Pincel de desenfoque | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.blurBrush.body` | Soften whatever you drag across | Suaviza lo que recorras | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.eraser` | Eraser | Borrador | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.eraser.body` | Rub pixels out by hand | Borra píxeles a mano | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.magicEraser` | Magic Eraser | Borrador mágico | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.magicEraser.body` | Paint over something and let PatchMatch fill it in | Pinta sobre algo y PatchMatch rellena el espacio | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.text` | Text | Texto | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.text.body` | Add a caption, with an optional plate or bubble behind it | Agrega un texto, con una placa o un globo detrás si quieres | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.ocr` | OCR | OCR | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.ocr.body` | Read the text out of the image | Lee el texto de la imagen | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.shapes` | Shapes | Formas | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.shapes.body` | Rectangles, circles, hand-drawn outlines and lines | Rectángulos, círculos, contornos a mano y líneas | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.pins` | Pins | Marcadores | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.pins.body` | Drop numbered or lettered markers for callouts | Pon marcadores con números o letras para señalar algo | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.selectObjects` | Select objects | Seleccionar objetos | [Editor: create/select-objects](shots/es/editor-create-select-objects.webp) |
| `editor/commands/commands.tool.create.selectObjects.body` | Pick several annotations — click, Shift-click or drag a box — then move, align or delete them together | Elige varias anotaciones con clic, Mayús + clic o un recuadro, y muévelas, alinéalas o elimínalas juntas | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.arrow` | Arrows & Diagram Shapes | Flechas y diagramas | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.arrow.body` | Arrows, plus 30 flowchart, basic and block-arrow diagram shapes | Flechas y 30 formas para diagramas: de flujo, básicas y flechas de bloque | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.emoji` | Emoji | Emoji | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.emoji.body` | Drop an emoji sticker anywhere on the image | Pon un emoji en cualquier parte de la imagen | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.stamps` | Stamps | Sellos | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.stamps.body` | Approved, rejected or any word — a bordered stamp you can move, retype and recolor | Aprobado, rechazado o cualquier palabra: un sello con borde que puedes mover, reescribir y cambiar de color | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit` | Edit | Editar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.edit.body` | Crop, transform, pick colors, and size the layer or canvas | Recorta, transforma, toma colores y cambia el tamaño de la capa o del lienzo | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.crop` | Crop | Recortar | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.crop.body` | Pick a ratio, drag the box, then apply | Elige una proporción, arrastra el recuadro y aplica | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.transform` | Transform | Transformar | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.transform.body` | Flip or rotate the active layer in place | Voltea o gira la capa activa en su lugar | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.perspective` | Perspective | Perspectiva | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.perspective.body` | Keystone — drag a corner and its neighbour mirrors it | Arrastra una esquina y la de al lado la sigue en espejo | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.distort` | Distort | Distorsión | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.distort.body` | Drag any corner freely — full four-point projective warp | Arrastra cualquier esquina con libertad: deformación de cuatro puntos | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.skew` | Skew | Sesgo | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.skew.body` | Shear — slide a whole edge along its own axis | Inclina: desliza un borde entero sobre su propio eje | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.colorPicker` | Color Picker | Cuentagotas | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.colorPicker.body` | Eyedropper — sample a pixel into the brush and text color | Toma el color de un píxel para el pincel y el texto | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.resizeLayer` | Layers | Capas | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.resizeLayer.body` | Pick a layer, then move, scale or mask it | Elige una capa para moverla, escalarla o ponerle una máscara | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.canvasSize` | Canvas Size | Tamaño del lienzo | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.canvasSize.body` | Grow or shrink the background canvas without resampling | Agranda o reduce el lienzo de fondo sin recalcular píxeles | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.guides` | Guides | Guías | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.guides.body` | Draggable horizontal and vertical alignment lines | Líneas horizontales y verticales que puedes arrastrar para alinear | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.rulers` | Rulers and Grid | Reglas y cuadrícula | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.rulers.body` | Top and left rulers, plus a grid overlay for composition | Reglas arriba y a la izquierda, y una cuadrícula para componer | Editor: tool names and the command palette |
| `editor/commands/commands.tool.batch` | Batch | Lote | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.batch.body` | Stamp a logo, add text, crop or rename every loaded photo at once — tick exceptions to treat a few differently | Pon un logo, agrega texto, recorta o cambia el nombre de todas las fotos cargadas a la vez; marca excepciones para tratar algunas de otra forma | Editor: tool names and the command palette |
| `editor/commands/commands.tool.batch.logo` | Logo | Logo | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/commands/commands.tool.batch.logo.body` | Stamp a logo onto every loaded photo at once | Pon un logo en todas las fotos cargadas a la vez | Editor: tool names and the command palette |
| `editor/commands/commands.tool.batch.text` | Text | Texto | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/commands/commands.tool.batch.text.body` | Add the same caption to every loaded photo | Agrega el mismo texto a todas las fotos cargadas | Editor: tool names and the command palette |
| `editor/commands/commands.tool.batch.crop` | Crop | Recortar | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.batch.crop.body` | Crop every loaded photo to the same ratio and size — exceptions get their own crop | Recorta todas las fotos cargadas con la misma proporción y tamaño; las excepciones tienen su propio recorte | Editor: tool names and the command palette |
| `editor/commands/commands.tool.batch.rename` | Rename | Cambiar nombre | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/commands/commands.tool.batch.rename.body` | Rename the whole gallery from a pattern | Cambia los nombres de toda la galería con un patrón | Editor: tool names and the command palette |
| `editor/commands/commands.tool.batch.aiRename` | AI Rename | Nombrar con IA | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/commands/commands.tool.batch.aiRename.body` | Name every photo from what the engine sees in it | Pone nombre a cada foto según lo que el motor ve en ella | Editor: tool names and the command palette |
| `editor/commands/commands.tool.batch.stripinfo` | Strip info | Quitar datos | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/commands/commands.tool.batch.stripinfo.body` | Remove the location, or all camera info, from every photo's stored file | Quita la ubicación, o todos los datos de cámara, del archivo guardado de cada foto | Editor: tool names and the command palette |
| `editor/commands/commands.tool.batch.resize` | Resize & Compress | Tamaño y compresión | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.batch.resize.body` | Resize and re-encode every photo at once, never making a file bigger | Cambia el tamaño y vuelve a codificar todas las fotos a la vez, sin que ningún archivo pese más | Editor: tool names and the command palette |
| `editor/commands/commands.tool.batch.redact` | Redact | Censurar | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/commands/commands.tool.batch.redact.body` | Hide the same spot on every photo — an email, an account number, a face | Oculta el mismo lugar en todas las fotos: un correo, un número de cuenta, una cara | Editor: tool names and the command palette |

## Buttons (1768)

| Line | English | Spanish | Where |
| --- | --- | --- | --- |
| `editor/settings/settings.general.history.title` | Undo history | Historial de deshacer | [Editor: settings/connections](shots/es/editor-settings-connections.webp) |
| `editor/settings/settings.general.history.depth` | History depth | Pasos que se guardan | [Editor: settings/connections](shots/es/editor-settings-connections.webp) |
| `editor/settings/settings.general.history.steps` |  steps |  pasos | Editor: settings |
| `editor/settings/settings.general.review.title` | Review | Revisar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/settings/badgeField.available` | Available | Disponibles | [Editor: settings/connections](shots/es/editor-settings-connections.webp) |
| `editor/settings/settings.general.idle.title` | Idle screen | Pantalla de inactividad | [Editor: settings/connections](shots/es/editor-settings-connections.webp) |
| `editor/settings/settings.general.idle.never` | Never | Nunca | [Editor: settings/connections](shots/es/editor-settings-connections.webp) |
| `editor/settings/settings.general.return.title` | When you return | Al volver | [Editor: settings/connections](shots/es/editor-settings-connections.webp) |
| `editor/settings/settings.general.return.reopen` | Reopen last session | Abrir la última sesión | [Editor: settings/connections](shots/es/editor-settings-connections.webp) |
| `editor/settings/settings.general.return.fresh` | Start fresh | Empezar de cero | [Editor: settings/connections](shots/es/editor-settings-connections.webp) |
| `editor/settings/settings.general.language.title` | Language | Idioma | [Editor: settings/connections](shots/es/editor-settings-connections.webp) |
| `editor/settings/settings.general.language.auto` | Match browser | Igual que el navegador | [Editor: settings/connections](shots/es/editor-settings-connections.webp) |
| `editor/settings/settings.general.language.suggest` | Suggest a better word | Proponer una palabra mejor | [Editor: settings/connections](shots/es/editor-settings-connections.webp) |
| `editor/settings/settings.general.install.title` | Install | Instalar | Editor: settings |
| `editor/settings/settings.general.install.button` | Install Image Horse | Instalar Image Horse | Editor: settings |
| `editor/settings/settings.title` | Settings | Configuración | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/settings/settings.sections` | Settings sections | Secciones de la configuración | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.general` | General | General | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.appearance` | Appearance | Apariencia | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.canvas` | Layers and Canvas | Capas y lienzo | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.security` | Security | Seguridad | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.sync` | Sync | Sincronización | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.shared` | Shared | Compartidos | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.export` | Import / Export | Importar / Exportar | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.plugins` | Plugins | Complementos | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.storage` | S3 / Image Hosting | S3 / Alojamiento | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.billing` | Plan & Billing | Plan y facturación | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.aiusage` | AI Usage | Uso de IA | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.connections` | Connections | Conexiones | Editor: settings |
| `editor/settings/settings.tab.beta` | Beta | Beta | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/settings/settings.tab.flags` | Feature Flags | Interruptores | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.image` | Current Image | Imagen actual | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.superuser` | Super User | Superusuario | Editor: settings |
| `editor/settings/settings.restore.open` | Restore Settings | Restablecer configuración | [Editor: settings/appearance](shots/es/editor-settings-appearance.webp) |
| `editor/settings/settings.apply` | Apply | Aplicar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/settings/settings.restore.title` | Restore settings? | ¿Restablecer la configuración? | Editor: settings |
| `editor/settings/settings.restore.confirm` | Restore | Restablecer | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/settings/settings.cancel` | Cancel | Cancelar | [Editor: edit/distort](shots/es/editor-edit-distort.webp) |
| `editor/settings/settings.applied` | Settings applied | Configuración aplicada | Editor: settings |
| `editor/settings/settings.changes.review.none` | Review → Nothing open | Revisar → Nada abierto | Editor: settings |
| `editor/settings/settings.changes.idle.never` | Idle screen → Never | Pantalla de inactividad → Nunca | Editor: settings |
| `editor/settings/settings.changes.theme.system` | Theme → System | Tema → Sistema | Editor: settings |
| `editor/settings/settings.changes.theme.dark` | Theme → Dark mode | Tema → Modo oscuro | Editor: settings |
| `editor/settings/settings.changes.theme.light` | Theme → Light mode | Tema → Modo claro | Editor: settings |
| `editor/settings/settings.changes.rulers.on` | Rulers → On | Reglas → Sí | Editor: settings |
| `editor/settings/settings.changes.rulers.off` | Rulers → Off | Reglas → No | Editor: settings |
| `editor/settings/settings.changes.grid.on` | Grid → On | Cuadrícula → Sí | Editor: settings |
| `editor/settings/settings.changes.grid.off` | Grid → Off | Cuadrícula → No | Editor: settings |
| `editor/settings/settings.changes.gridLayout.square` | Grid layout → square | Diseño de cuadrícula → cuadros | Editor: settings |
| `editor/settings/settings.changes.gridLayout.golden` | Grid layout → golden | Diseño de cuadrícula → áurea | Editor: settings |
| `editor/settings/settings.changes.gridLayout.grid` | Grid layout → grid | Diseño de cuadrícula → columnas y filas | Editor: settings |
| `editor/settings/settings.changes.motion.reduced` | Motion → Reduced | Movimiento → Reducido | Editor: settings |
| `editor/settings/settings.changes.motion.full` | Motion → Full | Movimiento → Completo | Editor: settings |
| `editor/settings/settings.billing.loading` | Loading your plan… | Cargando tu plan… | [Editor: settings/billing](shots/es/editor-settings-billing.webp) |
| `editor/settings/settings.billing.current` | Current plan | Plan actual | Editor: settings |
| `editor/settings/settings.billing.price` | $10\<unit>/mo\</unit> | US$10\<unit>/mes\</unit> | Editor: settings |
| `editor/settings/settings.billing.pro.images` | 100 images per session | 100 imágenes por sesión | Editor: settings |
| `editor/settings/settings.billing.pro.storage` | 5 GB persistent storage | 5 GB de almacenamiento permanente | Editor: settings |
| `editor/settings/settings.billing.pro.shareLinks` | Unlimited share links | Enlaces para compartir ilimitados | Editor: settings |
| `editor/settings/settings.billing.manage` | Manage subscription | Administrar suscripción | Editor: settings |
| `editor/settings/settings.billing.upgrade` | Upgrade to Pro | Pasar a Pro | Editor: settings |
| `editor/settings/settings.appearance.theme.title` | Theme | Tema | [Editor: settings/appearance](shots/es/editor-settings-appearance.webp) |
| `editor/settings/settings.appearance.theme.system` | System setting | Según el sistema | [Editor: settings/appearance](shots/es/editor-settings-appearance.webp) |
| `editor/settings/settings.appearance.theme.dark` | Dark mode | Modo oscuro | [Editor: settings/appearance](shots/es/editor-settings-appearance.webp) |
| `editor/settings/settings.appearance.theme.light` | Light mode | Modo claro | [Editor: settings/appearance](shots/es/editor-settings-appearance.webp) |
| `editor/settings/settings.appearance.motion.title` | Motion | Movimiento | [Editor: settings/appearance](shots/es/editor-settings-appearance.webp) |
| `editor/settings/settings.appearance.motion.full` | Animations | Animaciones | [Editor: settings/appearance](shots/es/editor-settings-appearance.webp) |
| `editor/settings/settings.appearance.motion.reduced` | Reduce motion | Reducir movimiento | [Editor: settings/appearance](shots/es/editor-settings-appearance.webp) |
| `editor/settings/settings.canvas.import.canvas` | Canvas + photo | Lienzo + foto | [Editor: settings/canvas](shots/es/editor-settings-canvas.webp) |
| `editor/settings/settings.canvas.photoOnly` | Photo only | Solo la foto | [Editor: settings/canvas](shots/es/editor-settings-canvas.webp) |
| `editor/settings/settings.canvas.border` | Canvas border | Borde del lienzo | [Editor: settings/canvas](shots/es/editor-settings-canvas.webp) |
| `editor/settings/settings.canvas.backing.title` | Backing canvas | Lienzo de fondo | [Editor: settings/canvas](shots/es/editor-settings-canvas.webp) |
| `editor/settings/settings.canvas.export.include` | Include canvas | Incluir lienzo | [Editor: settings/canvas](shots/es/editor-settings-canvas.webp) |
| `editor/settings/settings.rulers.title` | Rulers and Grid | Reglas y cuadrícula | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/settings/settings.rulers.rulers` | Rulers | Reglas | [Editor: edit/rulers](shots/es/editor-edit-rulers.webp) |
| `editor/settings/settings.rulers.grid` | Grid | Cuadrícula | [Editor: edit/rulers](shots/es/editor-edit-rulers.webp) |
| `editor/settings/settings.rulers.menu.rulers.hide` | Hide rulers | Ocultar reglas | Editor: settings |
| `editor/settings/settings.rulers.menu.rulers.show` | Show rulers | Mostrar reglas | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/settings/settings.rulers.menu.grid.hide` | Hide grid | Ocultar cuadrícula | Editor: settings |
| `editor/settings/settings.rulers.menu.grid.show` | Show grid | Mostrar cuadrícula | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/settings/settings.rulers.units.title` | Units | Unidades | Editor: settings |
| `editor/settings/settings.rulers.units.px` | Pixels | Píxeles | Editor: settings |
| `editor/settings/settings.rulers.units.in` | Inches | Pulgadas | Editor: settings |
| `editor/settings/settings.rulers.units.cm` | Cm | cm | Editor: settings |
| `editor/settings/settings.rulers.layout.title` | Layout | Diseño | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/settings/settings.rulers.layout.square` | Square | Cuadros | Editor: settings |
| `editor/settings/settings.rulers.layout.golden` | Golden | Áurea | Editor: settings |
| `editor/settings/settings.rulers.layout.grid` | Grid | Col. × filas | Editor: settings |
| `editor/settings/settings.rulers.spacing` | Spacing | Espaciado | Editor: settings |
| `editor/settings/settings.rulers.columns` | Columns | Columnas | Editor: settings |
| `editor/settings/settings.rulers.rows` | Rows | Filas | Editor: settings |
| `editor/settings/settings.rulers.opacity` | Opacity | Opacidad | [Editor: create/brush](shots/es/editor-create-brush.webp) |
| `editor/settings/settings.rulers.color` | Color | Color | [Editor: create/brush](shots/es/editor-create-brush.webp) |
| `editor/settings/settings.security.online.local` | In your browser | En tu navegador | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/settings/settings.security.online.online` | Online features | Funciones en línea | [Editor: topbar.new](shots/es/editor-new.webp) |
| `editor/settings/settings.security.covers.title` | What "on" turns on | Qué activan las funciones en línea | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/settings/settings.security.notCovered.title` | What it does not cover | Qué no incluyen | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/settings/settings.security.voice.title` | Voice commands | Comandos de voz | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/settings/settings.security.voice.on` | On | Sí | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/settings/settings.security.voice.off` | Off | No | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/settings/settings.security.voice.where.title` | Use on this device only | Usar solo en este dispositivo | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/settings/settings.security.voice.where.browser` | Browser's choice | Lo que elija el navegador | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/settings/settings.security.voice.where.device` | This device only | Solo este dispositivo | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/settings/settings.security.voice.status.checking` | Asking your browser… | Consultando a tu navegador… | Editor: settings |
| `editor/settings/settings.security.exif.title` | Export metadata (EXIF) | Metadatos al exportar (EXIF) | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/settings/settings.security.exif.keep` | Keep EXIF | Conservar EXIF | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/settings/settings.security.exif.strip` | Strip EXIF | Quitar EXIF | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/settings/settings.security.exif.scope.title` | Strip scope | Qué quitar | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/settings/settings.security.exif.scope.location` | Location only | Solo la ubicación | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/settings/settings.security.exif.scope.all` | All metadata | Todos los metadatos | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/settings/settings.sync.title` | Sync | Sincronización | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/settings/settings.sync.on` | Sync on | Sincronizar | [Editor: settings/sync](shots/es/editor-settings-sync.webp) |
| `editor/settings/settings.sync.off` | Sync off | No sincronizar | [Editor: settings/sync](shots/es/editor-settings-sync.webp) |
| `editor/settings/settings.sync.state.disabled.title` | Tabs only | Solo entre pestañas | Editor: settings |
| `editor/settings/settings.sync.state.local.title` | This device only | Solo este dispositivo | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/settings/settings.sync.state.connecting.title` | Connecting | Conectando | [Editor: settings/sync](shots/es/editor-settings-sync.webp) |
| `editor/settings/settings.sync.state.standby.title` | Syncing in another tab | Sincronizando en otra pestaña | Editor: settings |
| `editor/settings/settings.sync.state.syncing.title` | Syncing | Sincronizando | Editor: settings |
| `editor/settings/settings.sync.state.synced.title` | Up to date | Al día | Editor: settings |
| `editor/settings/settings.sync.send.title` | Your account is empty | Tu cuenta está vacía | Editor: settings |
| `editor/settings/settings.sync.send.action` | Send current settings | Enviar configuración actual | Editor: settings |
| `editor/settings/settings.sync.send.busy` | Sending… | Enviando… | Editor: settings |
| `editor/settings/settings.sync.send.here` | Use here | Usar aquí | Editor: settings |
| `editor/settings/settings.sync.forget.title` | Forget the synced copy | Olvidar la copia sincronizada | Editor: settings |
| `editor/settings/settings.sync.forget.busy` | Forgetting… | Olvidando… | Editor: settings |
| `editor/account/account.switch.on` | On | Sí | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/account/account.switch.off` | Off | No | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/account/account.shared.title` | Shared | Compartidos | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/account/account.shared.loading` | Loading your share links | Cargando tus enlaces | Editor: account |
| `editor/account/account.shared.untitled` | Untitled | Sin título | Editor: account |
| `editor/account/account.shared.status.live` | Live | Activo | Editor: account |
| `editor/account/account.shared.status.paused` | Paused | En pausa | Editor: account |
| `editor/account/account.shared.status.views` | Hit its view limit | Llegó a su límite de vistas | Editor: account |
| `editor/account/account.shared.status.expired` | Expired | Vencido | Editor: account |
| `editor/account/account.shared.link.noPreview` | Preview unavailable | Vista previa no disponible | Editor: account |
| `editor/account/account.shared.link.openedNow` | last opened just now | abierto por última vez ahora mismo | Editor: account |
| `editor/account/account.shared.toast.resumed` | Link is live again | El enlace está activo de nuevo | Editor: account |
| `editor/account/account.shared.toast.paused` | Link paused | Enlace en pausa | Editor: account |
| `editor/account/account.shared.toast.limitsSaved` | Limits saved | Límites guardados | Editor: account |
| `editor/account/account.shared.toast.trashed` | Moved to the trash | Se movió a la papelera | Editor: account |
| `editor/account/account.shared.toast.deleted` | Share link deleted | Enlace eliminado | Editor: account |
| `editor/account/account.shared.limits.views` | Stop after views | Vistas máximas | Editor: account |
| `editor/account/account.shared.limits.none` | No limit | Sin límite | Editor: account |
| `editor/account/account.shared.limits.date` | Stop on | Detener el | Editor: account |
| `editor/account/account.shared.limits.save` | Save limits | Guardar límites | Editor: account |
| `editor/account/account.shared.limits.saving` | Saving… | Guardando… | Editor: account |
| `editor/account/account.shared.confirm.cancel` | Cancel | Cancelar | [Editor: edit/distort](shots/es/editor-edit-distort.webp) |
| `editor/account/account.shared.confirm.trash` | Move to trash | Mover a la papelera | Editor: account |
| `editor/account/account.shared.confirm.deleteTitle` | Delete this share link? | ¿Eliminar este enlace? | Editor: account |
| `editor/account/account.shared.confirm.delete` | Delete | Eliminar | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/account/account.shared.trash.restored` | Share link restored | Enlace restaurado | Editor: account |
| `editor/account/account.shared.trash.emptied` | Trash emptied | Papelera vaciada | Editor: account |
| `editor/account/account.export.importing` | Importing… | Importando… | Editor: account |
| `editor/account/account.export.exporting` | Exporting… | Exportando… | Editor: account |
| `editor/account/account.export.retry` | Try again | Intentar de nuevo | Editor: account |
| `editor/account/account.export.project.save` | Save project | Guardar proyecto | [Editor: settings/export](shots/es/editor-settings-export.webp) |
| `editor/account/account.export.project.saving` | Saving… | Guardando… | Editor: account |
| `editor/account/account.export.project.open` | Open project | Abrir proyecto | [Editor: settings/export](shots/es/editor-settings-export.webp) |
| `editor/account/account.export.project.opening` | Opening… | Abriendo… | Editor: account |
| `editor/account/account.export.project.sample` | Explore a sample project | Explorar un proyecto de ejemplo | [Editor: settings/export](shots/es/editor-settings-export.webp) |
| `editor/account/account.export.project.sampleLoading` | Loading… | Cargando… | Editor: account |
| `editor/account/account.export.import.title` | Import | Importar | [Editor: settings/export](shots/es/editor-settings-export.webp) |
| `editor/account/account.export.export.title` | Export | Exportar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/account/account.export.more.title` | More formats | Más formatos | [Editor: settings/export](shots/es/editor-settings-export.webp) |
| `editor/account/account.export.more.open` | Open Plugins | Abrir Complementos | [Editor: settings/export](shots/es/editor-settings-export.webp) |
| `editor/account/account.plugins.title` | Plugins | Complementos | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/account/account.plugins.allow.title` | Allow plugins | Permitir complementos | [Editor: settings/plugins](shots/es/editor-settings-plugins.webp) |
| `editor/account/account.plugins.add.title` | Add a plugin | Agregar un complemento | [Editor: settings/plugins](shots/es/editor-settings-plugins.webp) |
| `editor/account/account.plugins.add.file` | Add from file | Agregar desde archivo | [Editor: settings/plugins](shots/es/editor-settings-plugins.webp) |
| `editor/account/account.plugins.add.adding` | Adding… | Agregando… | Editor: account |
| `editor/account/account.plugins.add.fileInput` | Plugin file | Archivo del complemento | [Editor: settings/plugins](shots/es/editor-settings-plugins.webp) |
| `editor/account/account.plugins.add.linkLabel` | Or add from a link | O agrega desde un enlace | [Editor: settings/plugins](shots/es/editor-settings-plugins.webp) |
| `editor/account/account.plugins.add.link` | Add from link | Agregar desde enlace | [Editor: settings/plugins](shots/es/editor-settings-plugins.webp) |
| `editor/account/account.plugins.yours.title` | Your plugins | Tus complementos | [Editor: settings/plugins](shots/es/editor-settings-plugins.webp) |
| `editor/account/account.plugins.row.fromFile` | added from a file | agregado desde un archivo | Editor: account |
| `editor/account/account.plugins.row.homepage` | homepage | sitio web | Editor: account |
| `editor/account/account.plugins.row.remove` | Remove | Quitar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/account/account.connections.checking` | Checking sign-in… | Verificando tu sesión… | Editor: account |
| `editor/account/account.connections.title` | Connect an AI app · Beta | Conectar una app de IA · Beta | Editor: account |
| `editor/account/account.connections.url.title` | Connection URL | URL de conexión | Editor: account |
| `editor/account/account.connections.url.copy` | Copy URL | Copiar URL | Editor: account |
| `editor/account/account.connections.url.copied` | URL copied | URL copiada | Editor: account |
| `editor/account/account.connections.can.title` | What an AI app can do | Qué puede hacer una app de IA | Editor: account |
| `editor/account/account.connections.prompts.title` | Try after connecting | Prueba esto después de conectar | Editor: account |
| `editor/account/account.connections.prompts.copy` | Copy prompt | Copiar mensaje | Editor: account |
| `editor/account/account.connections.prompts.copied` | Prompt copied | Mensaje copiado | Editor: account |
| `editor/account/account.connections.activity.title` | Recent activity | Actividad reciente | Editor: account |
| `editor/account/account.connections.activity.loading` | Loading activity… | Cargando actividad… | Editor: account |
| `editor/account/account.connections.activity.app` | App | App | Editor: account |
| `editor/account/account.connections.activity.tool` | Tool | Herramienta | Editor: account |
| `editor/account/account.connections.activity.time` | Time | Hora | Editor: account |
| `editor/account/account.connections.activity.result` | Result | Resultado | Editor: account |
| `editor/account/account.connections.activity.ok` | OK | Correcto | Editor: account |
| `editor/account/account.connections.activity.error` | Error | Error | Editor: account |
| `editor/account/account.beta.title` | Beta features | Funciones beta | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/account/account.beta.invite.copy` | Copy invite link | Copiar enlace de invitación | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/account/account.beta.invite.copied` | Invite link copied | Enlace de invitación copiado | Editor: account |
| `editor/account/account.beta.voice.title` | Voice commands | Comandos de voz | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/account/account.beta.voice.open` | Open Voice settings | Abrir configuración de voz | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/account/account.flags.column.flag` | Feature flag | Interruptor de función | [Editor: settings/flags](shots/es/editor-settings-flags.webp) |
| `editor/account/account.flags.column.change` | Change | Cambiar | [Editor: settings/flags](shots/es/editor-settings-flags.webp) |
| `editor/account/account.flags.on` | ON | SÍ | [Editor: settings/flags](shots/es/editor-settings-flags.webp) |
| `editor/account/account.flags.off` | OFF | NO | [Editor: settings/flags](shots/es/editor-settings-flags.webp) |
| `editor/account/account.flags.overridden` | OVERRIDDEN | MODIFICADO | Editor: account |
| `editor/account/account.flags.defaultOn` | default ON, "0" kills | SÍ de forma predeterminada, "0" desactiva | [Editor: settings/flags](shots/es/editor-settings-flags.webp) |
| `editor/account/account.flags.defaultOff` | default OFF, "1" enables | NO de forma predeterminada, "1" activa | [Editor: settings/flags](shots/es/editor-settings-flags.webp) |
| `editor/account/account.flags.unset` | unset | sin valor | [Editor: settings/flags](shots/es/editor-settings-flags.webp) |
| `editor/account/account.flags.reset` | Reset to default | Restablecer | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/account/account.flags.disable` | Disable | Desactivar | [Editor: settings/flags](shots/es/editor-settings-flags.webp) |
| `editor/account/account.flags.enable` | Enable | Activar | [Editor: settings/flags](shots/es/editor-settings-flags.webp) |
| `editor/account/account.image.copy` | Copy | Copiar | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/account/account.image.recompute` | Recompute | Recalcular | [Editor: settings/image](shots/es/editor-settings-image.webp) |
| `editor/account/account.image.computing` | computing… | calculando… | Editor: account |
| `editor/account/account.image.canvasHash.title` | Current canvas SHA-256 | SHA-256 del lienzo actual | [Editor: settings/image](shots/es/editor-settings-image.webp) |
| `editor/account/account.image.originalHash.title` | Original SHA-256 | SHA-256 del original | [Editor: settings/image](shots/es/editor-settings-image.webp) |
| `editor/account/account.image.name` | Name | Nombre | [Editor: settings/image](shots/es/editor-settings-image.webp) |
| `editor/account/account.image.mimeType` | MIME type | Tipo MIME | [Editor: settings/image](shots/es/editor-settings-image.webp) |
| `editor/account/account.image.photoKey` | Photo key | Clave de la foto | [Editor: settings/image](shots/es/editor-settings-image.webp) |
| `editor/account/account.image.originalSize` | Original size | Tamaño original | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/account/account.image.currentSize` | Current size | Tamaño actual | [Editor: settings/image](shots/es/editor-settings-image.webp) |
| `editor/account/account.image.originalBytes` | Original bytes | Bytes del original | [Editor: settings/image](shots/es/editor-settings-image.webp) |
| `editor/account/account.image.currentBytes` | Current bytes | Bytes actuales | [Editor: settings/image](shots/es/editor-settings-image.webp) |
| `editor/account/account.image.canvasBytes` | Canvas PNG bytes | Bytes del lienzo en PNG | [Editor: settings/image](shots/es/editor-settings-image.webp) |
| `editor/account/account.image.exif.title` | Capture metadata (EXIF) | Metadatos de captura (EXIF) | [Editor: settings/image](shots/es/editor-settings-image.webp) |
| `editor/account/account.image.exif.camera` | Camera | Cámara | Editor: account |
| `editor/account/account.image.exif.lens` | Lens | Lente | Editor: account |
| `editor/account/account.image.exif.taken` | Taken | Fecha de captura | Editor: account |
| `editor/account/account.image.exif.exposure` | Exposure | Exposición | Editor: account |
| `editor/account/account.image.exif.orientation` | Orientation | Orientación | Editor: account |
| `editor/account/account.image.exif.software` | Software | Software | Editor: account |
| `editor/account/account.image.exif.noGps` | none | ninguno | Editor: account |
| `editor/account/account.image.undoSteps` | Undo steps | Pasos para deshacer | [Editor: settings/image](shots/es/editor-settings-image.webp) |
| `editor/account/account.image.redoSteps` | Redo steps | Pasos para rehacer | [Editor: settings/image](shots/es/editor-settings-image.webp) |
| `editor/account/account.image.modified` | Modified | Modificada | [Editor: settings/image](shots/es/editor-settings-image.webp) |
| `editor/account/account.image.modifiedYes` | yes — pending sync | sí, falta sincronizar | Editor: account |
| `editor/account/account.image.modifiedNo` | no | no | [Editor: settings/image](shots/es/editor-settings-image.webp) |
| `editor/account/account.storage.title` | S3 / Image Hosting | S3 / Alojamiento | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/account/account.storage.loading` | Loading your plan… | Cargando tu plan… | [Editor: settings/billing](shots/es/editor-settings-billing.webp) |
| `editor/account/account.storage.pro.title` | Pro feature | Función Pro | [Editor: enhance/ai](shots/es/editor-enhance-ai.webp) |
| `editor/account/account.storage.connect` | Connect | Conectar | Editor: account |
| `editor/account/account.storage.comingSoon` | Coming soon | Próximamente | Editor: account |
| `editor/account/account.usage.title` | AI Usage | Uso de IA | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/account/account.usage.loading` | Loading your usage… | Cargando tu uso… | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/account/account.usage.limits.title` | Usage limits | Límites de uso | Editor: account |
| `editor/account/account.usage.today` | Today | Hoy | Editor: account |
| `editor/account/account.usage.month` | This month | Este mes | Editor: account |
| `editor/account/account.usage.time.underMinute` | under a minute | menos de un minuto | Editor: account |
| `editor/account/account.superUser.title` | Super User | Superusuario | Editor: account |
| `editor/account/account.superUser.tier.demo` | No Login | Sin sesión | Editor: account |
| `editor/account/account.superUser.tier.loggedIn` | Logged In | Con sesión | Editor: account |
| `editor/account/account.superUser.tier.paid` | Paid | De pago | Editor: account |
| `editor/account/account.superUser.gets.gallery` | Gallery / session | Galería / sesión | Editor: account |
| `editor/account/account.superUser.gets.storage` | File storage | Almacenamiento de archivos | Editor: account |
| `editor/account/account.superUser.gets.layers` | Layers / image | Capas / imagen | Editor: account |
| `editor/account/account.superUser.gets.ai` | Replicate AI | IA de Replicate | Editor: account |
| `editor/account/account.superUser.gets.yes` | yes | sí | Editor: account |
| `editor/account/account.superUser.testUsername` | Test username | Usuario de prueba | Editor: account |
| `editor/account/account.superUser.testPassword` | Test password | Contraseña de prueba | Editor: account |
| `editor/account/account.trash.title` | Trash | Papelera | Editor: account |
| `editor/account/account.trash.empty` | Empty trash | Vaciar papelera | Editor: account |
| `editor/account/account.trash.list` | Items in the trash | Elementos en la papelera | Editor: account |
| `editor/account/account.trash.restore` | Restore | Restaurar | Editor: account |
| `editor/account/account.trash.delete` | Delete now | Eliminar ahora | Editor: account |
| `editor/account/account.trash.confirm.title` | Empty the trash? | ¿Vaciar la papelera? | Editor: account |
| `editor/chrome/dialog.close` | Close | Cerrar | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/dialog.back` | Back | Atrás | Editor: top bar and shell |
| `editor/chrome/dialog.cancel` | Cancel | Cancelar | [Editor: edit/distort](shots/es/editor-edit-distort.webp) |
| `editor/chrome/userMenu.signIn` | Sign in | Iniciar sesión | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/chrome/new.title` | New image | Imagen nueva | Editor: top bar and shell |
| `editor/chrome/new.browse` | Browse Files | Elegir archivos | [Editor: topbar.new](shots/es/editor-new.webp) |
| `editor/chrome/new.paste` | Paste (Ctrl+V) | Pegar (Ctrl+V) | [Editor: topbar.new](shots/es/editor-new.webp) |
| `editor/chrome/new.canvas` | New Canvas | Lienzo nuevo | [Editor: topbar.new](shots/es/editor-new.webp) |
| `editor/chrome/new.canvas.tooltip` | Start with a new canvas | Empezar con un lienzo nuevo | [Editor: topbar.new](shots/es/editor-new.webp) |
| `editor/chrome/new.samples` | Sample Images | Imágenes de ejemplo | [Editor: topbar.new](shots/es/editor-new.webp) |
| `editor/chrome/new.ai` | Create AI Image | Crear imagen con IA | [Editor: topbar.new](shots/es/editor-new.webp) |
| `editor/chrome/new.svg` | Paste SVG | Pegar SVG | [Editor: topbar.new](shots/es/editor-new.webp) |
| `editor/chrome/new.link.website` | Image Horse website | Sitio web de Image Horse | [Editor: topbar.new](shots/es/editor-new.webp) |
| `editor/chrome/new.link.website.tooltip` | Image Horse Website | Sitio web de Image Horse | [Editor: topbar.new](shots/es/editor-new.webp) |
| `editor/chrome/new.link.github` | View source on GitHub | Ver el código en GitHub | [Editor: topbar.new](shots/es/editor-new.webp) |
| `editor/chrome/new.link.codeberg` | View source on Codeberg | Ver el código en Codeberg | [Editor: topbar.new](shots/es/editor-new.webp) |
| `editor/chrome/new.online.on` | Online features on | Funciones en línea activadas | Editor: top bar and shell |
| `editor/chrome/new.canvas.width` | width | ancho | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/chrome/new.canvas.height` | height | alto | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/chrome/new.canvas.type` | Canvas type | Tipo de lienzo | Editor: top bar and shell |
| `editor/chrome/new.canvas.type.social` | Social | Redes | Editor: top bar and shell |
| `editor/chrome/new.canvas.type.web` | Web | Web | Editor: top bar and shell |
| `editor/chrome/new.canvas.type.video` | Video | Video | Editor: top bar and shell |
| `editor/chrome/new.canvas.type.paper` | Paper | Papel | Editor: top bar and shell |
| `editor/chrome/new.canvas.pageSize` | Page size | Tamaño de página | Editor: top bar and shell |
| `editor/chrome/new.canvas.background` | Background | Fondo | [Editor: create/pen](shots/es/editor-create-pen.webp) |
| `editor/chrome/new.canvas.transparent` | Transparent background | Fondo transparente | Editor: top bar and shell |
| `editor/chrome/new.canvas.create` | Create Canvas | Crear lienzo | Editor: top bar and shell |
| `editor/chrome/new.size.igPortrait` | IG Portrait | IG vertical | Editor: top bar and shell |
| `editor/chrome/new.size.igStory` | Story / Reel | Historia / Reel | Editor: top bar and shell |
| `editor/chrome/new.size.fbCover` | FB Cover | Portada FB | Editor: top bar and shell |
| `editor/chrome/new.size.liCover` | LI Banner | Portada LI | Editor: top bar and shell |
| `editor/chrome/new.size.og` | OG / Share | OG / Compartir | Editor: top bar and shell |
| `editor/chrome/new.size.leaderboard` | Leaderboard | Leaderboard | Editor: top bar and shell |
| `editor/chrome/new.size.billboard` | Billboard | Billboard | Editor: top bar and shell |
| `editor/chrome/new.size.favicon` | Favicon | Favicon | Editor: top bar and shell |
| `editor/chrome/new.size.ytThumb` | YT Thumb | Miniatura YT | Editor: top bar and shell |
| `editor/chrome/new.size.ytBanner` | YT Banner | Banner YT | Editor: top bar and shell |
| `editor/chrome/new.size.vertical` | Vertical | Vertical | Editor: top bar and shell |
| `editor/chrome/new.size.square` | Square | Cuadrado | Editor: top bar and shell |
| `editor/chrome/new.size.letter` | Letter | Carta | Editor: top bar and shell |
| `editor/chrome/new.size.legal` | Legal | Legal | Editor: top bar and shell |
| `editor/chrome/download.title` | Export | Exportar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/chrome/download.what` | What to export | Qué exportar | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/download.what.selected` | Selected image | Imagen seleccionada | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/download.fileName` | File Name | Nombre del archivo | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/download.format` | Format | Formato | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/download.notCompressed` | Not compressed | Sin comprimir | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/download.clipboard` | Clipboard | Portapapeles | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/download.button.project` | Save Project | Guardar proyecto | [Editor: settings/export](shots/es/editor-settings-export.webp) |
| `editor/chrome/download.shareAll` | Share All · Soon | Compartir todo · Pronto | Editor: top bar and shell |
| `editor/chrome/share.button` | Share link | Compartir enlace | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/share.button.busy` | Creating… | Creando… | Editor: top bar and shell |
| `editor/chrome/share.tooltip.signIn` | Sign in to share | Inicia sesión para compartir | Editor: top bar and shell |
| `editor/chrome/share.toast.onlineOff.settings` | Settings | Configuración | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/chrome/share.toast.created` | Share link created | Enlace creado | Editor: top bar and shell |
| `editor/chrome/recipe.label` | Recipe | Receta | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/recipe.group.builtIn` | Built in | Incluidas | Editor: top bar and shell |
| `editor/chrome/recipe.group.saved` | Saved | Guardadas | Editor: top bar and shell |
| `editor/chrome/recipe.edit` | Edit recipe | Editar receta | Editor: top bar and shell |
| `editor/chrome/recipe.delete` | Delete recipe | Eliminar receta | Editor: top bar and shell |
| `editor/chrome/recipe.save` | Save recipe | Guardar receta | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/recipe.settings.image` | Image settings | Ajustes de la imagen | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/recipe.settings.batch` | Batch settings | Ajustes del lote | Editor: top bar and shell |
| `editor/chrome/recipe.size` | Size | Tamaño | [Editor: create/emoji](shots/es/editor-create-emoji.webp) |
| `editor/chrome/recipe.size.original` | Original size | Tamaño original | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/recipe.naming` | Naming | Nombres | Editor: top bar and shell |
| `editor/chrome/recipe.naming.original` | Original file names | Nombres de archivo originales | Editor: top bar and shell |
| `editor/chrome/recipe.cameraInfo` | Camera info | Datos de cámara | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/recipe.form.new` | New recipe | Receta nueva | Editor: top bar and shell |
| `editor/chrome/recipe.form.name` | Recipe name | Nombre de la receta | Editor: top bar and shell |
| `editor/chrome/recipe.form.name.placeholder` | Blog 1200 | Blog 1200 | Editor: top bar and shell |
| `editor/chrome/recipe.form.format` | Recipe format | Formato de la receta | Editor: top bar and shell |
| `editor/chrome/recipe.fit.exact` | Exact | Exacto | Editor: top bar and shell |
| `editor/chrome/recipe.fit.long` | Long edge | Lado largo | [Editor: batch/resize](shots/es/editor-batch-resize.webp) |
| `editor/chrome/recipe.fit.width` | Width | Ancho | [Editor: batch/crop](shots/es/editor-batch-crop.webp) |
| `editor/chrome/recipe.fit.keep` | Keep | Original | Editor: top bar and shell |
| `editor/chrome/recipe.form.widthPx` | Width (px) | Ancho (px) | Editor: top bar and shell |
| `editor/chrome/recipe.form.sizePx` | Size (px) | Tamaño (px) | Editor: top bar and shell |
| `editor/chrome/recipe.form.heightPx` | Height (px) | Alto (px) | Editor: top bar and shell |
| `editor/chrome/recipe.form.quality` | Quality | Calidad | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/chrome/recipe.form.pattern` | Name pattern | Patrón del nombre | [Editor: batch/rename](shots/es/editor-batch-rename.webp) |
| `editor/chrome/recipe.form.update` | Update recipe | Actualizar receta | Editor: top bar and shell |
| `editor/chrome/exportLimit.label` | Limit file size | Limitar tamaño del archivo | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/exportLimit.under` | Under | Menos de | Editor: top bar and shell |
| `editor/chrome/exportLimit.unit` | KB | KB | Editor: top bar and shell |
| `editor/chrome/exportLimit.unit.note` | (1 KB = 1,000 bytes) | (1 KB = 1000 bytes) | Editor: top bar and shell |
| `editor/chrome/exportLimit.resize` | Resize… | Cambiar tamaño… | Editor: top bar and shell |
| `editor/chrome/exportLimit.compare` | Compare… | Comparar… | Editor: top bar and shell |
| `editor/chrome/exportCompare.show` | Show | Mostrar | Editor: top bar and shell |
| `editor/chrome/exportCompare.split` | Split | Dividida | Editor: top bar and shell |
| `editor/chrome/exportCompare.edited` | Edited | Editada | Editor: top bar and shell |
| `editor/chrome/exportCompare.export` | Export | Exportada | Editor: top bar and shell |
| `editor/chrome/exportCompare.difference` | Difference | Diferencia | Editor: top bar and shell |
| `editor/chrome/exportCompare.zoom` | Zoom | Zoom | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/chrome/exportCompare.fit` | Fit | Ajustar | Editor: top bar and shell |
| `editor/chrome/exportCompare.status.decoding` | Decoding the export… | Decodificando el archivo… | Editor: top bar and shell |
| `editor/chrome/camera.section` | Privacy & Metadata | Privacidad y metadatos | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/camera.label` | Camera Info | Datos de cámara | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/camera.keep` | Keep all | Conservar todo | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/camera.keep.summary` | Keep All Metadata | Conservar todos los metadatos | Editor: top bar and shell |
| `editor/chrome/camera.location` | Remove location | Quitar ubicación | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/camera.location.summary` | Remove Location Metadata | Quitar los metadatos de ubicación | Editor: top bar and shell |
| `editor/chrome/camera.all` | Remove all | Quitar todo | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/camera.all.summary` | Remove All Metadata | Quitar todos los metadatos | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/chrome/deleteAll.button` | Delete All | Eliminar todo | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/chrome/deleteAll.button.tooltip` | Delete all images | Eliminar todas las imágenes | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/chrome/deleteAll.title` | Delete all images? | ¿Eliminar todas las imágenes? | Editor: top bar and shell |
| `editor/chrome/deleteAll.confirm` | Delete all | Eliminar todo | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/chrome/deleteImage.title` | Delete this image? | ¿Eliminar esta imagen? | Editor: top bar and shell |
| `editor/chrome/deleteImage.confirm` | Delete image | Eliminar imagen | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/chrome/deleteSelected.title` | Delete selected images? | ¿Eliminar las imágenes seleccionadas? | Editor: top bar and shell |
| `editor/chrome/deleteSelected.confirm` | Delete selected | Eliminar selección | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/chrome/shell.skipToCanvas` | Skip to canvas | Ir al lienzo | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/chrome/shell.canvas` | Image canvas | Lienzo de la imagen | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/chrome/shell.batch.empty` | No photos loaded | No hay fotos cargadas | Editor: top bar and shell |
| `editor/chrome/shell.batch.selected` | Selected | Seleccionada | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/chrome/shell.hint.flip` | flip | voltear | [Editor: edit/color-picker](shots/es/editor-edit-color-picker.webp) |
| `editor/chrome/shell.hint.brushSize` | brush size | tamaño del pincel | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/chrome/shell.hint.move` | move | mover | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/chrome/shell.hint.place` | place / cancel | colocar / cancelar | Editor: top bar and shell |
| `editor/chrome/shell.toast.unknownError` | Unknown error | Error desconocido | Editor: top bar and shell |
| `editor/chrome/shell.toast.compressing` | Compressing… | Comprimiendo… | Editor: top bar and shell |
| `editor/chrome/shell.toast.compressingResizing` | Compressing & resizing… | Comprimiendo y cambiando tamaño… | Editor: top bar and shell |
| `editor/toasts/toast.tryAgain` | Try again | Intentar de nuevo | Editor: toasts |
| `editor/toasts/toast.unknownError` | Unknown error | Error desconocido | Editor: toasts |
| `editor/toasts/toast.project.saveAs` | Save As… | Guardar como… | Editor: toasts |
| `editor/toasts/toast.copy.noImage` | No image to copy | No hay ninguna imagen para copiar | Editor: toasts |
| `editor/toasts/toast.copy.done` | Copied to clipboard | Se copió al portapapeles | Editor: toasts |
| `editor/toasts/toast.zip.packaging` | Packaging ZIP… | Creando el ZIP… | Editor: toasts |
| `editor/toasts/toast.zip.exifRemoved` | EXIF + GPS removed | Se quitaron EXIF y GPS | Editor: toasts |
| `editor/toasts/toast.inbox.open` | Open Inbox | Abrir bandeja | Editor: toasts |
| `editor/toasts/toast.mobile.saveFailed` | Couldn't save this image | No se pudo guardar esta imagen | Editor: toasts |
| `editor/toasts/toast.link.copied` | Link copied | Enlace copiado | Editor: toasts |
| `editor/toasts/toast.link.shareCopied` | Link copied to clipboard | Enlace copiado al portapapeles | Editor: toasts |
| `editor/toasts/toast.install.yes` | Install | Instalar | Editor: toasts |
| `editor/toasts/toast.install.notNow` | Not now | Ahora no | Editor: toasts |
| `editor/toasts/toast.voice.notReady.setUp` | Set up | Configurar | Editor: toasts |
| `editor/toasts/toast.voice.micBlocked` | Microphone blocked | Micrófono bloqueado | Editor: toasts |
| `editor/toasts/toast.voice.diagnosticsCopyFailed` | Couldn't copy | No se pudo copiar | Editor: toasts |
| `editor/tools/tools.noImage` | No image | Sin imagen | Editor: tools |
| `editor/tools/tools.color` | Color | Color | [Editor: create/brush](shots/es/editor-create-brush.webp) |
| `editor/tools/tools.size` | Size | Tamaño | [Editor: create/emoji](shots/es/editor-create-emoji.webp) |
| `editor/tools/tools.brushSize` | Brush Size | Tamaño del pincel | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/tools/tools.opacity` | Opacity | Opacidad | [Editor: create/brush](shots/es/editor-create-brush.webp) |
| `editor/tools/tools.hardness` | Hardness | Dureza | [Editor: create/brush](shots/es/editor-create-brush.webp) |
| `editor/tools/tools.strokeWidth` | Stroke Width | Grosor del trazo | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.strokeColor` | Stroke Color | Color del trazo | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.fillColor` | Fill Color | Color de relleno | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/tools/tools.blockSize` | Block Size | Tamaño de bloque | [Editor: batch/redact](shots/es/editor-batch-redact.webp) |
| `editor/tools/tools.swatches.transparent` | Transparent | Transparente | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/tools/tools.swatches.edit` | Edit swatches | Editar muestras | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/tools/tools.swatches.custom` | Pick a custom color | Elegir otro color | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.swatches.tints` | Tints & Shades | Claros y oscuros | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.picker.title` | Pick a color | Elegir un color | [Editor: color picker](shots/es/editor-color-picker.webp) |
| `editor/tools/tools.picker.shape` | Picker shape | Forma del selector | [Editor: color picker](shots/es/editor-color-picker.webp) |
| `editor/tools/tools.picker.wheel` | Wheel | Rueda | [Editor: color picker](shots/es/editor-color-picker.webp) |
| `editor/tools/tools.picker.rect` | Rectangle | Rectángulo | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.picker.brightness` | Brightness | Brillo | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/tools/tools.picker.hue` | Hue | Tono | Editor: tools |
| `editor/tools/tools.picker.palette` | Palette | Paleta | [Editor: color picker](shots/es/editor-color-picker.webp) |
| `editor/tools/tools.picker.saved` | Saved colors | Colores guardados | Editor: tools |
| `editor/tools/tools.picker.reset` | Reset | Restablecer | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/tools/tools.picker.ok` | OK | Aceptar | [Editor: color picker](shots/es/editor-color-picker.webp) |
| `editor/tools/tools.dimensions.scale` | Scale | Escala | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/tools/tools.dimensions.width` | width | ancho | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/tools/tools.dimensions.widthShort` | W | An | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/tools/tools.dimensions.height` | height | alto | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/tools/tools.dimensions.heightShort` | H | Al | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/tools/tools.dimensions.lock` | Lock aspect ratio | Bloquear proporción | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/tools/tools.dimensions.unlock` | Unlock aspect ratio | Desbloquear proporción | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/tools/tools.placement.name` | Placement | Posición | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.placement.topLeft` | Top left | Arriba a la izquierda | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.placement.topCenter` | Top center | Arriba al centro | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.placement.topRight` | Top right | Arriba a la derecha | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.placement.middleLeft` | Middle left | En medio a la izquierda | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.placement.center` | Center | Centro | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.placement.middleRight` | Middle right | En medio a la derecha | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.placement.bottomLeft` | Bottom left | Abajo a la izquierda | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.placement.bottomCenter` | Bottom center | Abajo al centro | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.placement.bottomRight` | Bottom right | Abajo a la derecha | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.paint.brush` | Brush | Pincel | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.paint.blur` | Blur Brush | Pincel de desenfoque | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.paint.pen` | Pen | Pluma | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.paint.smart` | Smart Brush | Pincel inteligente | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/tools/tools.paint.smart.strength` | Edge strength | Fuerza del borde | Editor: tools |
| `editor/tools/tools.paint.blurMode` | Blur mode | Modo de desenfoque | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/tools/tools.paint.blurMode.blur` | Blur | Desenfocar | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/tools/tools.paint.blurMode.pixelate` | Pixelate | Pixelar | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/tools/tools.paint.blurMode.solid` | Solid | Sólido | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/tools/tools.paint.blurIntensity` | Blur Intensity | Intensidad del desenfoque | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/tools/tools.paint.background` | Background | Fondo | [Editor: create/pen](shots/es/editor-create-pen.webp) |
| `editor/tools/tools.paint.background.none` | None | Ninguno | [Editor: create/pen](shots/es/editor-create-pen.webp) |
| `editor/tools/tools.paint.background.solid` | Solid | Sólido | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/tools/tools.paint.backgroundColor` | Background Color | Color de fondo | Editor: tools |
| `editor/tools/tools.stabilizer` | Stroke Stabilizer | Estabilizador de trazo | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/tools/tools.stabilizer.short` | Stabilizer | Estabilizador | Editor: tools |
| `editor/tools/tools.stabilizer.off` | Off | No | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/tools/tools.stabilizer.low` | Low | Bajo | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/tools/tools.stabilizer.med` | Med | Medio | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/tools/tools.stabilizer.high` | High | Alto | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/tools/tools.stamp.clone` | Clone Stamp | Tampón de clonar | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.stamp.emoji` | Emoji | Emoji | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.stamp.emoji.size` | Emoji size | Tamaño del emoji | [Editor: create/emoji](shots/es/editor-create-emoji.webp) |
| `editor/tools/tools.stamps.approved` | Approved | Aprobado | [Editor: create/stamps](shots/es/editor-create-stamps.webp) |
| `editor/tools/tools.stamps.rejected` | Rejected | Rechazado | [Editor: create/stamps](shots/es/editor-create-stamps.webp) |
| `editor/tools/tools.stamps.draft` | Draft | Borrador | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.stamps.confidential` | Confidential | Confidencial | [Editor: create/stamps](shots/es/editor-create-stamps.webp) |
| `editor/tools/tools.stamps.review` | Under Review | En revisión | [Editor: create/stamps](shots/es/editor-create-stamps.webp) |
| `editor/tools/tools.stamps.pick` | Stamp | Sello | [Editor: create/stamps](shots/es/editor-create-stamps.webp) |
| `editor/tools/tools.stamps.word` | Word | Palabra | [Editor: create/stamps](shots/es/editor-create-stamps.webp) |
| `editor/tools/tools.stamps.placeholder` | PAID | PAGADO | [Editor: create/stamps](shots/es/editor-create-stamps.webp) |
| `editor/tools/tools.stamps.size` | Stamp size | Tamaño del sello | [Editor: create/stamps](shots/es/editor-create-stamps.webp) |
| `editor/tools/tools.corner.label` | Corner Radius | Radio de esquina | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/tools/tools.corner.topLeft` | Top Left | Arriba izq. | Editor: tools |
| `editor/tools/tools.corner.topRight` | Top Right | Arriba der. | Editor: tools |
| `editor/tools/tools.corner.bottomRight` | Bottom Right | Abajo der. | Editor: tools |
| `editor/tools/tools.corner.bottomLeft` | Bottom Left | Abajo izq. | Editor: tools |
| `editor/tools/tools.corner.top` | Top | Arriba | Editor: tools |
| `editor/tools/tools.corner.right` | Right | Derecha | Editor: tools |
| `editor/tools/tools.corner.bottom` | Bottom | Abajo | Editor: tools |
| `editor/tools/tools.corner.left` | Left | Izquierda | Editor: tools |
| `editor/tools/tools.corner.square` | Square | Rectas | Editor: tools |
| `editor/tools/tools.corner.rounded` | Rounded | Suaves | Editor: tools |
| `editor/tools/tools.corner.round` | Round | Redondas | Editor: tools |
| `editor/tools/tools.corner.pill` | Pill | Píldora | Editor: tools |
| `editor/tools/tools.corner.group` | Corner | Esquina | Editor: tools |
| `editor/tools/tools.corner.all` | All | Todas | Editor: tools |
| `editor/tools/tools.corner.allCorners` | All corners | Todas las esquinas | Editor: tools |
| `editor/tools/tools.corner.mixed` | Mixed | Varios | Editor: tools |
| `editor/tools/tools.corner.one` | One corner | Una esquina | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/tools/tools.shapes.title` | Shapes | Formas | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.shapes.pins` | Pins | Marcadores | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.shapes.arrows` | Arrows & Diagram Shapes | Flechas y diagramas | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.shapes.shape` | Shape | Forma | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/tools/tools.shapes.rect` | Rectangle | Rectángulo | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.shapes.circle` | Circle | Círculo | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/tools/tools.shapes.line` | Line | Línea | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/tools/tools.shapes.diamond` | Diamond | Rombo | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/tools/tools.shapes.star` | Star | Estrella | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/tools/tools.shapes.triangle` | Triangle | Triángulo | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/tools/tools.shapes.points` | Points | Puntas | Editor: tools |
| `editor/tools/tools.shapes.sloppiness` | Sloppiness | Irregularidad | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/tools/tools.shapes.pinLabel` | Pin label style | Estilo del marcador | [Editor: create/pins](shots/es/editor-create-pins.webp) |
| `editor/tools/tools.shapes.pinLabel.numbers` | Numbers | Números | [Editor: create/pins](shots/es/editor-create-pins.webp) |
| `editor/tools/tools.shapes.pinLabel.letters` | Letters | Letras | [Editor: create/pins](shots/es/editor-create-pins.webp) |
| `editor/tools/tools.shapes.pinLabel.roman` | Roman | Romanos | [Editor: create/pins](shots/es/editor-create-pins.webp) |
| `editor/tools/tools.shapes.arrowStyle` | Arrows | Flechas | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.shapes.arrowStyle.single` | Single | Simple | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.shapes.arrowStyle.double` | Double | Doble | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.shapes.stroke` | Stroke | Trazo | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/tools/tools.shapes.stroke.none` | None | Ninguno | [Editor: create/pen](shots/es/editor-create-pen.webp) |
| `editor/tools/tools.shapes.fill` | Fill | Relleno | Editor: tools |
| `editor/tools/tools.shapes.fill.none` | None | Ninguno | [Editor: create/pen](shots/es/editor-create-pen.webp) |
| `editor/tools/tools.shapes.fill.solid` | Solid | Sólido | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/tools/tools.shapes.fill.gradient` | Gradient | Degradado | Editor: tools |
| `editor/tools/tools.shapes.fill.pixelate` | Pixelate | Pixelar | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/tools/tools.shapes.from` | From | Desde | Editor: tools |
| `editor/tools/tools.shapes.to` | To | Hasta | Editor: tools |
| `editor/tools/tools.shapes.direction` | Direction | Dirección | Editor: tools |
| `editor/tools/tools.diagram.flowchart` | Flowchart | Diagrama de flujo | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.basic` | Basic | Básicas | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.blockArrows` | Block arrows | Flechas de bloque | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.terminator` | Terminator | Terminador | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.data` | Data | Datos | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.document` | Document | Documento | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.multiDocument` | Documents | Documentos | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.predefinedProcess` | Subprocess | Subproceso | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.manualInput` | Manual Input | Entrada manual | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.manualOperation` | Manual Op | Op. manual | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.preparation` | Preparation | Preparación | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.database` | Database | Base de datos | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.internalStorage` | Storage | Almacén | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.offPageConnector` | Off-page | Otra página | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.delay` | Delay | Retraso | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.display` | Display | Pantalla | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.storedData` | Stored Data | Datos guardados | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.merge` | Merge | Combinar | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.card` | Card | Tarjeta | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.punchedTape` | Tape | Cinta | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.summingJunction` | Junction | Unión | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.pentagon` | Pentagon | Pentágono | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.octagon` | Octagon | Octágono | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.cloud` | Cloud | Nube | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.callout` | Callout | Llamada | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.cross` | Cross | Cruz | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.cube` | Cube | Cubo | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.note` | Note | Nota | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.blockArrow` | Block Arrow | Flecha de bloque | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.doubleBlockArrow` | Double | Doble | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.quadArrow` | Four-way | Cuatro puntas | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.chevron` | Chevron | Cheurón | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.stepArrow` | Step | Paso | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.pins.steps` | Steps | Pasos | [Editor: create/pins](shots/es/editor-create-pins.webp) |
| `editor/tools/tools.pins.drop` | Drop | Colocar | [Editor: create/pins](shots/es/editor-create-pins.webp) |
| `editor/tools/tools.pins.drop.pin` | Pin | Marcador | [Editor: create/pins](shots/es/editor-create-pins.webp) |
| `editor/tools/tools.pins.drop.callout` | Callout | Llamada | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.pins.leader` | Leader | Conector | Editor: tools |
| `editor/tools/tools.pins.leader.line` | Line | Línea | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/tools/tools.pins.leader.arrow` | Arrow | Flecha | Editor: tools |
| `editor/tools/tools.pins.next` | Next | Siguiente | [Editor: create/pins](shots/es/editor-create-pins.webp) |
| `editor/tools/tools.pins.renumber` | Renumber | Renumerar | [Editor: create/pins](shots/es/editor-create-pins.webp) |
| `editor/tools/tools.select.wand` | Magic Wand | Varita mágica | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.select.edge` | Edge-aware | Con bordes | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.select.lasso` | Magnetic Lasso | Lazo magnético | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.select.colorRange` | Color Range | Gama de color | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.select.rect` | Rectangle | Rectángulo | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.select.ellipse` | Ellipse | Elipse | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.select.nothing` | Nothing selected | Nada seleccionado | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.select.tolerance` | Tolerance | Tolerancia | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.select.threshold` | Edge threshold | Umbral de borde | [Editor: select/edge-aware](shots/es/editor-select-edge-aware.webp) |
| `editor/tools/tools.select.actions` | Selection actions | Acciones de selección | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.select.all` | All | Todo | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.select.all.title` | Select all (Alt+A) | Seleccionar todo (Alt+A) | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.select.all.menu` | Select all | Seleccionar todo | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.select.deselect` | Deselect | Nada | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.select.deselect.title` | Deselect (Alt+D) | Nada: quitar la selección (Alt+D) | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.select.deselect.menu` | Deselect | Quitar selección | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/tools/tools.select.copy` | Copy | Copiar | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.select.copy.menu` | Copy to new layer | Copiar a capa nueva | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/tools/tools.select.cut` | Cut | Cortar | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.select.cut.menu` | Cut to new layer | Cortar a capa nueva | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/tools/tools.select.delete` | Delete | Eliminar | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.select.delete.menu` | Delete selection | Eliminar selección | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/tools/tools.select.remove` | Remove | Quitar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/tools/tools.select.remove.menu` | Remove object | Quitar objeto | [Editor: enhance/ai](shots/es/editor-enhance-ai.webp) |
| `editor/tools/tools.refine.title` | Refine | Refinar | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.refine.busy` | Refining… | Refinando… | Editor: tools |
| `editor/tools/tools.refine.pending` | Preview not applied | Vista previa sin aplicar | Editor: tools |
| `editor/tools/tools.refine.needs` | Needs a selection | Necesita una selección | Editor: tools |
| `editor/tools/tools.refine.cleanUp` | Clean Up | Limpiar | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.refine.operation` | Refine operation | Operación para refinar | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.refine.islands` | Islands | Motas | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.refine.holes` | Holes | Huecos | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.refine.smooth` | Smooth | Suavizar | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.refine.feather` | Feather | Calado | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.refine.expand` | Expand | Expandir | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.refine.apply` | Apply refine | Aplicar refinado | Editor: tools |
| `editor/tools/tools.refine.working` | Refining selection… | Refinando la selección… | Editor: tools |
| `editor/tools/tools.perspective.perspective` | Perspective | Perspectiva | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/tools/tools.perspective.distort` | Distort | Distorsión | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/tools/tools.perspective.skew` | Skew | Sesgo | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/tools/tools.perspective.target` | Target | Qué deformar | [Editor: edit/distort](shots/es/editor-edit-distort.webp) |
| `editor/tools/tools.perspective.layer` | Layer | Capa | [Editor: edit/distort](shots/es/editor-edit-distort.webp) |
| `editor/tools/tools.perspective.layer.menu` | Transform layer | Transformar capa | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/tools/tools.perspective.layer.already` | Already the whole layer | Ya es toda la capa | Editor: tools |
| `editor/tools/tools.perspective.object` | Object | Objeto | [Editor: edit/distort](shots/es/editor-edit-distort.webp) |
| `editor/tools/tools.perspective.object.menu` | Transform object | Transformar objeto | Editor: tools |
| `editor/tools/tools.perspective.notReady` | Not ready yet | Aún no está listo | Editor: tools |
| `editor/tools/tools.perspective.place` | Place box | Colocar recuadro | Editor: tools |
| `editor/tools/tools.perspective.apply` | Apply | Aplicar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/tools/tools.perspective.apply.nothing` | Nothing to apply | No hay nada que aplicar | Editor: tools |
| `editor/tools/tools.perspective.apply.crossed` | The corners cross | Las esquinas se cruzan | Editor: tools |
| `editor/tools/tools.perspective.reset` | Reset | Restablecer | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/tools/tools.perspective.reset.already` | Already a rectangle | Ya es un rectángulo | Editor: tools |
| `editor/tools/tools.perspective.cancel` | Cancel | Cancelar | [Editor: edit/distort](shots/es/editor-edit-distort.webp) |
| `editor/tools/tools.layers.title` | Layers | Capas | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/tools/tools.layers.layer` | Layer | Capa | [Editor: edit/distort](shots/es/editor-edit-distort.webp) |
| `editor/tools/tools.layers.hidden` | (hidden) | (oculta) | Editor: tools |
| `editor/tools/tools.layers.masked` | masked | con máscara | Editor: tools |
| `editor/tools/tools.layers.tinted` | tinted | con color | Editor: tools |
| `editor/tools/tools.layers.move` | Move | Mover | [Editor: edit/resize-layer](shots/es/editor-edit-resize-layer.webp) |
| `editor/tools/tools.layers.resize` | Resize | Cambiar tamaño | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/tools/tools.layers.resize.menu` | Resize layer | Cambiar tamaño de la capa | Editor: tools |
| `editor/tools/tools.layers.resize.off` | Not available | No disponible | Editor: tools |
| `editor/tools/tools.mask.add` | Add mask | Agregar máscara | [Editor: edit/resize-layer](shots/es/editor-edit-resize-layer.webp) |
| `editor/tools/tools.mask.showAll` | Show entire layer | Mostrar toda la capa | [Editor: edit/resize-layer](shots/es/editor-edit-resize-layer.webp) |
| `editor/tools/tools.mask.hideAll` | Hide entire layer | Ocultar toda la capa | [Editor: edit/resize-layer](shots/es/editor-edit-resize-layer.webp) |
| `editor/tools/tools.mask.revealSelection` | Reveal selection | Mostrar selección | [Editor: edit/resize-layer](shots/es/editor-edit-resize-layer.webp) |
| `editor/tools/tools.mask.hideSelection` | Hide selection | Ocultar selección | [Editor: edit/resize-layer](shots/es/editor-edit-resize-layer.webp) |
| `editor/tools/tools.mask.hideSelection.title` | Hide what is selected | Ocultar lo seleccionado | [Editor: edit/resize-layer](shots/es/editor-edit-resize-layer.webp) |
| `editor/tools/tools.mask.subject` | Select subject… | Seleccionar sujeto… | [Editor: edit/resize-layer](shots/es/editor-edit-resize-layer.webp) |
| `editor/tools/tools.mask.title` | Layer Mask | Máscara de capa | Editor: tools |
| `editor/tools/tools.mask.on` | Painting | Pintando | Editor: tools |
| `editor/tools/tools.mask.off` | Not painting | Sin pintar | Editor: tools |
| `editor/tools/tools.mask.paint` | Paint mask | Pintar máscara | Editor: tools |
| `editor/tools/tools.mask.paint.on` | Painting mask | Pintando máscara | Editor: tools |
| `editor/tools/tools.mask.paint.stop` | Stop painting mask | Dejar de pintar la máscara | Editor: tools |
| `editor/tools/tools.mask.brushPaints` | Brush paints | El pincel sirve para | Editor: tools |
| `editor/tools/tools.mask.hide` | Hide | Ocultar | Editor: tools |
| `editor/tools/tools.mask.reveal` | Reveal | Mostrar | Editor: tools |
| `editor/tools/tools.mask.brush` | Mask brush | Pincel de máscara | Editor: tools |
| `editor/tools/tools.mask.feather` | Feather | Calado | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.mask.invert` | Invert | Invertir | Editor: tools |
| `editor/tools/tools.mask.invert.title` | Invert mask | Invertir máscara | Editor: tools |
| `editor/tools/tools.mask.apply` | Apply | Aplicar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/tools/tools.mask.apply.menu` | Apply mask | Aplicar máscara | Editor: tools |
| `editor/tools/tools.mask.remove` | Remove | Quitar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/tools/tools.mask.remove.title` | Remove mask | Quitar máscara | Editor: tools |
| `editor/tools/tools.overlay.title` | Color Overlay | Superposición de color | [Editor: edit/resize-layer](shots/es/editor-edit-resize-layer.webp) |
| `editor/tools/tools.overlay.off` | Off | No | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/tools/tools.overlay.color` | Overlay Color | Color de superposición | [Editor: edit/resize-layer](shots/es/editor-edit-resize-layer.webp) |
| `editor/tools/tools.overlay.strength` | Strength | Intensidad | Editor: tools |
| `editor/tools/tools.overlay.strength.name` | Color overlay strength | Intensidad de la superposición de color | Editor: tools |
| `editor/tools/tools.overlay.apply` | Apply | Aplicar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/tools/tools.overlay.remove` | Remove | Quitar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/tools/tools.overlay.remove.title` | Remove color overlay | Quitar superposición de color | Editor: tools |
| `editor/tools/tools.guides.title` | Guides | Guías | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/tools/tools.guides.locked` | Locked | Bloqueadas | Editor: tools |
| `editor/tools/tools.guides.h` | H | H | [Editor: edit/guides](shots/es/editor-edit-guides.webp) |
| `editor/tools/tools.guides.h.title` | Add horizontal guide | Agregar guía horizontal | [Editor: edit/guides](shots/es/editor-edit-guides.webp) |
| `editor/tools/tools.guides.v` | V | V | [Editor: edit/guides](shots/es/editor-edit-guides.webp) |
| `editor/tools/tools.guides.v.title` | Add vertical guide | Agregar guía vertical | [Editor: edit/guides](shots/es/editor-edit-guides.webp) |
| `editor/tools/tools.guides.clear` | Clear | Quitar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/tools/tools.guides.clear.title` | Remove all guides | Quitar todas las guías | [Editor: edit/guides](shots/es/editor-edit-guides.webp) |
| `editor/tools/tools.guides.clear.menu` | Clear guides | Quitar guías | Editor: tools |
| `editor/tools/tools.guides.none` | No guides | No hay guías | Editor: tools |
| `editor/tools/tools.guides.lock` | Lock | Bloquear | [Editor: edit/guides](shots/es/editor-edit-guides.webp) |
| `editor/tools/tools.guides.lock.menu` | Lock guides | Bloquear guías | Editor: tools |
| `editor/tools/tools.guides.unlock.menu` | Unlock guides | Desbloquear guías | Editor: tools |
| `editor/tools/tools.guides.color` | Guide Color | Color de guías | [Editor: edit/guides](shots/es/editor-edit-guides.webp) |
| `editor/tools/tools.guides.reselect` | Reselect guide | Reseleccionar guía | Editor: tools |
| `editor/tools/tools.guides.delete` | Delete guide | Eliminar guía | Editor: tools |
| `editor/tools/tools.canvas.title` | Canvas Size | Tamaño del lienzo | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/tools/tools.canvas.remove` | Remove | Quitar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/tools/tools.canvas.remove.name` | Remove canvas | Quitar lienzo | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/tools/tools.canvas.remove.none` | No canvas to remove | No hay lienzo que quitar | Editor: tools |
| `editor/tools/tools.canvas.resize` | Resize | Cambiar tamaño | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/tools/tools.canvas.resize.name` | Resize canvas | Cambiar tamaño del lienzo | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/tools/tools.paste.title` | Pasted image | Imagen pegada | Editor: tools |
| `editor/tools/tools.paste.compress` | Resize & Compress | Tamaño y compresión | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/tools/tools.paste.fit` | Fit | Ajustar | Editor: tools |
| `editor/tools/tools.paste.fill` | Fill | Rellenar | Editor: tools |
| `editor/tools/tools.paste.newImage` | New image | Imagen nueva | Editor: tools |
| `editor/tools/tools.paste.delete` | Delete | Eliminar | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/tools/tools.paste.place` | Place | Colocar | [Editor: create/pins](shots/es/editor-create-pins.webp) |
| `editor/tools/tools.crop.title` | Crop | Recortar | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/tools/tools.crop.ratio` | Ratio | Proporción | [Editor: edit/crop](shots/es/editor-edit-crop.webp) |
| `editor/tools/tools.crop.free` | Free | Libre | [Editor: edit/crop](shots/es/editor-edit-crop.webp) |
| `editor/tools/tools.crop.apply` | Apply Crop | Aplicar recorte | [Editor: edit/crop](shots/es/editor-edit-crop.webp) |
| `editor/tools/tools.crop.dragFirst` | Drag a crop box first | Primero arrastra un recuadro de recorte | Editor: tools |
| `editor/tools/tools.transform.title` | Transform | Transformar | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/tools/tools.transform.flipH` | Flip H | Voltear H | [Editor: edit/transform](shots/es/editor-edit-transform.webp) |
| `editor/tools/tools.transform.flipH.title` | Flip horizontal | Voltear horizontalmente | [Editor: edit/transform](shots/es/editor-edit-transform.webp) |
| `editor/tools/tools.transform.flipV` | Flip V | Voltear V | [Editor: edit/transform](shots/es/editor-edit-transform.webp) |
| `editor/tools/tools.transform.flipV.title` | Flip vertical | Voltear verticalmente | [Editor: edit/transform](shots/es/editor-edit-transform.webp) |
| `editor/tools/tools.transform.cw` | Rotate 90° | Girar 90° | [Editor: edit/transform](shots/es/editor-edit-transform.webp) |
| `editor/tools/tools.transform.cw.title` | Rotate 90° clockwise | Girar 90° a la derecha | [Editor: edit/transform](shots/es/editor-edit-transform.webp) |
| `editor/tools/tools.transform.ccw` | Rotate −90° | Girar −90° | [Editor: edit/transform](shots/es/editor-edit-transform.webp) |
| `editor/tools/tools.eyedropper.title` | Color Picker | Cuentagotas | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/tools/tools.eyedropper.start` | Activate Eyedropper | Activar cuentagotas | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/tools/tools.eyedropper.stop` | Stop picking | Dejar de tomar colores | Editor: tools |
| `editor/tools/tools.eyedropper.picking` | Click image to pick | Haz clic en la imagen | [Editor: edit/color-picker](shots/es/editor-edit-color-picker.webp) |
| `editor/tools/tools.eyedropper.usedFor` | brush & text color | color de pincel y texto | Editor: tools |
| `editor/tools/tools.eyedropper.recent` | Recent Colors | Colores recientes | Editor: tools |
| `editor/tools/tools.eyedropper.clear` | Clear | Borrar | Editor: tools |
| `editor/tools/tools.eyedropper.reapply` | Re-apply this color | Volver a usar este color | Editor: tools |
| `editor/tools/tools.eyedropper.forget` | Forget this color | Olvidar este color | Editor: tools |
| `editor/tools/tools.object.square` | Square | Cuadrado | Editor: tools |
| `editor/tools/tools.object.circle` | Circle | Círculo | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/tools/tools.object.line` | Line | Línea | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/tools/tools.object.handDrawn` | Hand-drawn | Trazo a mano | Editor: tools |
| `editor/tools/tools.object.arrow` | Arrow | Flecha | Editor: tools |
| `editor/tools/tools.object.pin` | Pin | Marcador | [Editor: create/pins](shots/es/editor-create-pins.webp) |
| `editor/tools/tools.object.pen` | Pen | Pluma | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/tools/tools.object.penPath` | Pen Path | Trazado de pluma | Editor: tools |
| `editor/tools/tools.object.shape` | Shape | Forma | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/tools/tools.perspective.blocked.hidden` | The layer is hidden | La capa está oculta | Editor: tools |
| `editor/tools/tools.perspective.blocked.empty` | Nothing on this layer | No hay nada en esta capa | Editor: tools |
| `editor/text/savings.same` | same size | mismo tamaño | Editor: text, shapes and pins |
| `editor/text/selectObjects.title` | Select objects | Seleccionar objetos | [Editor: create/select-objects](shots/es/editor-create-select-objects.webp) |
| `editor/text/panelAction.working` | Working… | Procesando… | Editor: text, shapes and pins |
| `editor/text/panelAction.noImage` | No image | Sin imagen | Editor: text, shapes and pins |
| `editor/text/textTool.mode.text` | Text | Texto | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/textTool.mode.background` | Background | Fondo | [Editor: create/pen](shots/es/editor-create-pen.webp) |
| `editor/text/textTool.mode.ocr` | OCR | OCR | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/textTool.mode.stamps` | Stamps | Sellos | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/textTool.color` | Text Color | Color del texto | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/textTool.fontSize` | Font Size | Tamaño de fuente | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/textTool.fontFamily` | Font Family | Fuente | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/textTool.fontWeight` | Font Weight | Grosor de fuente | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/textTool.fontWeight.normal` | Normal | Normal | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/textTool.fontWeight.bold` | Bold | Negrita | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/textTool.bg` | Background | Fondo | [Editor: create/pen](shots/es/editor-create-pen.webp) |
| `editor/text/textTool.bg.style` | Style | Estilo | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/textTool.bg.none` | None | Ninguno | [Editor: create/pen](shots/es/editor-create-pen.webp) |
| `editor/text/textTool.bg.rect` | Text BG | Recuadro | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/textTool.bg.bubble` | Bubble | Globo | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/textTool.bg.color` | Background Color | Color de fondo | Editor: text, shapes and pins |
| `editor/text/textTool.bg.padding` | Padding | Margen interior | Editor: text, shapes and pins |
| `editor/text/textTool.bg.tail` | Tail Direction | Dirección de la punta | Editor: text, shapes and pins |
| `editor/text/textTool.bg.opacity` | Opacity | Opacidad | [Editor: create/brush](shots/es/editor-create-brush.webp) |
| `editor/text/textTool.bg.opacity.name` | Background opacity | Opacidad del fondo | Editor: text, shapes and pins |
| `editor/text/textTool.border` | Border | Borde | Editor: text, shapes and pins |
| `editor/text/textTool.border.color` | Border Color | Color del borde | Editor: text, shapes and pins |
| `editor/text/textTool.border.opacity` | Border Opacity | Opacidad del borde | Editor: text, shapes and pins |
| `editor/text/textTool.stroke` | Stroke | Trazo | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/text/textTool.stroke.off` | Off | No | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/text/textTool.stroke.width` | Stroke Width | Grosor del trazo | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/textTool.stroke.color` | Stroke Color | Color del trazo | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/textTool.stroke.opacity` | Stroke Opacity | Opacidad del trazo | Editor: text, shapes and pins |
| `editor/text/textTool.shadow` | Drop Shadow | Sombra | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/textTool.shadow.from` | Cast From | Sombra de | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/textTool.shadow.off` | Off | No | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/text/textTool.shadow.box` | Box | Recuadro | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/textTool.shadow.text` | Text | Texto | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/textTool.shadow.both` | Both | Ambos | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/textTool.shadow.color` | Shadow Color | Color de la sombra | Editor: text, shapes and pins |
| `editor/text/textTool.shadow.opacity` | Shadow Opacity | Opacidad de la sombra | Editor: text, shapes and pins |
| `editor/text/textTool.shadow.offsetX` | Offset X | Desplazamiento X | Editor: text, shapes and pins |
| `editor/text/textTool.shadow.offsetY` | Offset Y | Desplazamiento Y | Editor: text, shapes and pins |
| `editor/text/textTool.shadow.blur` | Blur | Desenfoque | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/text/textTool.ocr.extract` | Extract Text | Extraer texto | [Editor: create/ocr](shots/es/editor-create-ocr.webp) |
| `editor/text/textTool.ocr.result` | Extracted text | Texto extraído | Editor: text, shapes and pins |
| `editor/text/textTool.ocr.copy` | Copy | Copiar | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/text/textTool.ocr.copied` | Copied | Copiado | Editor: text, shapes and pins |
| `editor/text/textTool.ocr.copied.said` | Copied to clipboard | Se copió al portapapeles | Editor: text, shapes and pins |
| `editor/text/textTool.inBox` | Text in Box | Texto en el recuadro | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/textTool.inBox.topLeft` | Top left | Arriba a la izquierda | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/textTool.inBox.topCenter` | Top center | Arriba al centro | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/textTool.inBox.topRight` | Top right | Arriba a la derecha | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/textTool.inBox.middleLeft` | Middle left | En medio a la izquierda | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/textTool.inBox.center` | Center | Centro | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/textTool.inBox.middleRight` | Middle right | En medio a la derecha | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/textTool.inBox.bottomLeft` | Bottom left | Abajo a la izquierda | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/textTool.inBox.bottomCenter` | Bottom center | Abajo al centro | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/textTool.inBox.bottomRight` | Bottom right | Abajo a la derecha | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/textTool.placement` | Placement | Posición | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/aiTool.eraser` | Eraser | Borrador | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/aiTool.eraser.size` | Eraser Size | Tamaño del borrador | [Editor: create/eraser](shots/es/editor-create-eraser.webp) |
| `editor/text/aiTool.opacity` | Opacity | Opacidad | [Editor: create/brush](shots/es/editor-create-brush.webp) |
| `editor/text/aiTool.hardness` | Hardness | Dureza | [Editor: create/brush](shots/es/editor-create-brush.webp) |
| `editor/text/aiTool.brushSize` | Brush Size | Tamaño del pincel | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/text/aiTool.magic` | Magic Eraser | Borrador mágico | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/aiTool.magic.soon` | Coming Soon | Próximamente | Editor: text, shapes and pins |
| `editor/text/aiTool.title` | AI | IA | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/aiTool.removeBackground` | Remove Background | Quitar fondo | [Editor: enhance/ai](shots/es/editor-enhance-ai.webp) |
| `editor/text/aiTool.removeObject` | Remove Object | Quitar objeto | [Editor: enhance/ai](shots/es/editor-enhance-ai.webp) |
| `editor/text/aiTool.removeObject.title` | Remove an object (Pro) | Quitar un objeto (Pro) | [Editor: enhance/ai](shots/es/editor-enhance-ai.webp) |
| `editor/text/aiTool.retry` | Try again | Intentar de nuevo | Editor: text, shapes and pins |
| `editor/text/aiTool.mask` | Remove Object mask | Máscara de Quitar objeto | Editor: text, shapes and pins |
| `editor/text/aiTool.mask.undo` | Undo Stroke | Deshacer trazo | Editor: text, shapes and pins |
| `editor/text/aiTool.mask.clear` | Clear Mask | Borrar máscara | Editor: text, shapes and pins |
| `editor/text/aiTool.mask.clear.title` | Clear the whole mask | Borrar toda la máscara | Editor: text, shapes and pins |
| `editor/text/aiTool.mask.hide` | Hide Mask | Ocultar máscara | Editor: text, shapes and pins |
| `editor/text/aiTool.mask.cancel` | Cancel | Cancelar | [Editor: edit/distort](shots/es/editor-edit-distort.webp) |
| `editor/text/adjustments.title` | Adjustments | Ajustes | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/adjustments.brightness` | Brightness | Brillo | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/text/adjustments.contrast` | Contrast | Contraste | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/text/adjustments.saturation` | Saturation | Saturación | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/text/adjustments.shadows` | Shadows | Sombras | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/text/adjustments.highlights` | Highlights | Luces | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/text/adjustments.blur` | Blur | Desenfoque | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/text/adjustments.sharpen` | Sharpen | Enfoque | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/text/adjustments.reset` | Reset | Restablecer | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/text/adjustments.auto` | Auto | Automático | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/text/adjustments.menu.reset` | Reset adjustments | Restablecer ajustes | Editor: text, shapes and pins |
| `editor/text/adjustments.menu.nothing` | Nothing to reset | No hay nada que restablecer | Editor: text, shapes and pins |
| `editor/text/levels.title` | Levels | Niveles | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/levels.black` | Black point | Punto negro | [Editor: enhance/levels](shots/es/editor-enhance-levels.webp) |
| `editor/text/levels.midtones` | Midtones | Medios tonos | [Editor: enhance/levels](shots/es/editor-enhance-levels.webp) |
| `editor/text/levels.white` | White point | Punto blanco | [Editor: enhance/levels](shots/es/editor-enhance-levels.webp) |
| `editor/text/levels.reset` | Reset | Restablecer | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/text/levels.apply` | Apply | Aplicar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/levels.menu.apply` | Apply levels | Aplicar niveles | Editor: text, shapes and pins |
| `editor/text/levels.menu.reset` | Reset levels | Restablecer niveles | Editor: text, shapes and pins |
| `editor/text/levels.menu.unchanged` | Levels are unchanged | Los niveles no han cambiado | Editor: text, shapes and pins |
| `editor/text/presets.title` | Presets | Preajustes | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/presets.enhance` | Enhance | Realce | [Editor: enhance/presets](shots/es/editor-enhance-presets.webp) |
| `editor/text/presets.vivid` | Vivid | Intenso | [Editor: enhance/presets](shots/es/editor-enhance-presets.webp) |
| `editor/text/presets.fade` | Fade | Desvaído | [Editor: enhance/presets](shots/es/editor-enhance-presets.webp) |
| `editor/text/presets.dark` | Dark | Oscuro | [Editor: enhance/presets](shots/es/editor-enhance-presets.webp) |
| `editor/text/presets.warm` | Warm | Cálido | [Editor: enhance/presets](shots/es/editor-enhance-presets.webp) |
| `editor/text/presets.cool` | Cool | Frío | [Editor: enhance/presets](shots/es/editor-enhance-presets.webp) |
| `editor/text/presets.mono` | Mono | Gris | [Editor: enhance/presets](shots/es/editor-enhance-presets.webp) |
| `editor/text/presets.noir` | Noir | Noir | [Editor: enhance/presets](shots/es/editor-enhance-presets.webp) |
| `editor/text/presets.airy` | Airy | Luminoso | [Editor: enhance/presets](shots/es/editor-enhance-presets.webp) |
| `editor/text/presets.moody` | Moody | Dramático | [Editor: enhance/presets](shots/es/editor-enhance-presets.webp) |
| `editor/text/presets.recover` | Recover | Recuperar | [Editor: enhance/presets](shots/es/editor-enhance-presets.webp) |
| `editor/text/presets.lift` | Lift | Aclarar | [Editor: enhance/presets](shots/es/editor-enhance-presets.webp) |
| `editor/text/resize.title` | Resize & Compress | Tamaño y compresión | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/resize.scale` | Scale | Escala | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/resize.quality` | Quality | Calidad | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/resize.resampling` | Resampling | Remuestreo | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/resize.method` | Method | Método | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/resize.method.nearest` | Nearest | Más cercano | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/resize.format` | Format preview | Vista previa del formato | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/resize.weight` | Image weight | Peso de la imagen | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/resize.upload` | Than upload | Frente al original | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/resize.quick.resize` | Resize Image | Cambiar tamaño | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/resize.quick.compress` | Compress Image | Comprimir imagen | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/resize.apply` | Apply | Aplicar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/resize.apply.resize` | Apply Resize | Aplicar tamaño | Editor: text, shapes and pins |
| `editor/text/resize.apply.compression` | Apply Compression | Aplicar compresión | Editor: text, shapes and pins |
| `editor/text/batch.groups` | Which photos | Qué fotos | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/text/batch.main` | Main | Principal | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/text/batch.exceptions` | Exceptions | Excepciones | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/text/batch.opacity` | Opacity | Opacidad | [Editor: create/brush](shots/es/editor-create-brush.webp) |
| `editor/text/batch.margin` | Margin | Margen | [Editor: batch/logo](shots/es/editor-batch-logo.webp) |
| `editor/text/batch.placement` | Placement | Posición | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/batch.width.keep` | Keep | Original | Editor: text, shapes and pins |
| `editor/text/batch.note.svg` | SVG — kept as a vector | SVG: se conserva como vector | Editor: text, shapes and pins |
| `editor/text/batch.note.failed` | failed | error | Editor: text, shapes and pins |
| `editor/text/batch.preview` | Preview | Vista previa | [Editor: batch/rename](shots/es/editor-batch-rename.webp) |
| `editor/text/batch.preview.names` | Proposed names | Nombres propuestos | [Editor: batch/rename](shots/es/editor-batch-rename.webp) |
| `editor/text/batch.preview.becomes` | becomes | pasa a ser | [Editor: batch/rename](shots/es/editor-batch-rename.webp) |
| `editor/text/batch.preview.fewer` | Show fewer | Mostrar menos | Editor: text, shapes and pins |
| `editor/text/batch.logo.title` | Logo | Logo | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/text/batch.logo.pick` | Pick a logo image | Elegir la imagen de un logo | [Editor: batch/logo](shots/es/editor-batch-logo.webp) |
| `editor/text/batch.logo.alt` | logo preview | vista previa del logo | Editor: text, shapes and pins |
| `editor/text/batch.logo.replace` | Replace | Reemplazar | [Editor: batch/rename](shots/es/editor-batch-rename.webp) |
| `editor/text/batch.logo.remove` | Remove logo | Quitar logo | Editor: text, shapes and pins |
| `editor/text/batch.logo.size` | Logo size | Tamaño del logo | [Editor: batch/logo](shots/es/editor-batch-logo.webp) |
| `editor/text/batch.logo.applyAll` | Apply Logo to All Images | Aplicar logo a todas las imágenes | [Editor: batch/logo](shots/es/editor-batch-logo.webp) |
| `editor/text/batch.text.title` | Text | Texto | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/batch.text.field` | Overlay text | Texto superpuesto | [Editor: batch/text](shots/es/editor-batch-text.webp) |
| `editor/text/batch.text.placeholder` | Enter overlay text… | Escribe el texto… | [Editor: batch/text](shots/es/editor-batch-text.webp) |
| `editor/text/batch.text.fontSize` | Font size | Tamaño de fuente | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/batch.text.fontFamily` | Font Family | Fuente | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/batch.text.fontFamily.name` | Font family | Fuente | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/batch.text.fontFamily.default` | Default | Predeterminada | Editor: text, shapes and pins |
| `editor/text/batch.text.fontWeight` | Font weight | Grosor de fuente | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/batch.text.fontWeight.normal` | Normal | Normal | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/batch.text.fontWeight.bold` | Bold | Negrita | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/batch.text.color` | Color | Color | [Editor: create/brush](shots/es/editor-create-brush.webp) |
| `editor/text/batch.text.bg` | Background | Fondo | [Editor: create/pen](shots/es/editor-create-pen.webp) |
| `editor/text/batch.text.bg.box` | Box | Recuadro | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/batch.text.bg.none` | None | Ninguno | [Editor: create/pen](shots/es/editor-create-pen.webp) |
| `editor/text/batch.text.bg.background` | Background | Fondo | [Editor: create/pen](shots/es/editor-create-pen.webp) |
| `editor/text/batch.text.bg.color` | Background Color | Color de fondo | Editor: text, shapes and pins |
| `editor/text/batch.text.bg.padding` | Padding | Margen interior | Editor: text, shapes and pins |
| `editor/text/batch.text.applyAll` | Apply Text to All Images | Aplicar texto a todas las imágenes | [Editor: batch/text](shots/es/editor-batch-text.webp) |
| `editor/text/batch.crop.title` | Crop | Recortar | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/text/batch.crop.ratio` | Ratio | Proporción | [Editor: edit/crop](shots/es/editor-edit-crop.webp) |
| `editor/text/batch.crop.output` | Output width | Ancho final | [Editor: batch/crop](shots/es/editor-batch-crop.webp) |
| `editor/text/batch.crop.width` | Width | Ancho | [Editor: batch/crop](shots/es/editor-batch-crop.webp) |
| `editor/text/batch.crop.anchor` | Keep | Conservar | [Editor: batch/crop](shots/es/editor-batch-crop.webp) |
| `editor/text/batch.crop.framed.reset` | Reset this frame | Restablecer este encuadre | Editor: text, shapes and pins |
| `editor/text/batch.resize.title` | Resize & Compress | Tamaño y compresión | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/batch.resize.fit` | Fit | Medida | [Editor: batch/resize](shots/es/editor-batch-resize.webp) |
| `editor/text/batch.resize.fit.width` | Width | Ancho | [Editor: batch/crop](shots/es/editor-batch-crop.webp) |
| `editor/text/batch.resize.fit.long` | Long edge | Lado largo | [Editor: batch/resize](shots/es/editor-batch-resize.webp) |
| `editor/text/batch.resize.size` | Size | Tamaño | [Editor: create/emoji](shots/es/editor-create-emoji.webp) |
| `editor/text/batch.resize.size.name` | Output size | Tamaño final | [Editor: batch/resize](shots/es/editor-batch-resize.webp) |
| `editor/text/batch.resize.format` | Format | Formato | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/text/batch.resize.format.keep` | Keep | Igual | [Editor: batch/resize](shots/es/editor-batch-resize.webp) |
| `editor/text/batch.resize.quality` | Quality | Calidad | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/batch.resize.under` | Under (KB, optional) | Menos de (KB, opcional) | [Editor: batch/resize](shots/es/editor-batch-resize.webp) |
| `editor/text/batch.resize.under.none` | No target | Libre | [Editor: edit/crop](shots/es/editor-edit-crop.webp) |
| `editor/text/batch.resize.look.same` | same size | mismo tamaño | Editor: text, shapes and pins |
| `editor/text/batch.resize.stop` | Stop after this photo | Detener después de esta foto | Editor: text, shapes and pins |
| `editor/text/batch.resize.results` | Resize results | Resultados del cambio de tamaño | Editor: text, shapes and pins |
| `editor/text/batch.resize.row.resized` | resized | cambiada | Editor: text, shapes and pins |
| `editor/text/batch.resize.row.skipped` | skipped | omitida | Editor: text, shapes and pins |
| `editor/text/batch.resize.row.failed` | failed | error | Editor: text, shapes and pins |
| `editor/text/batch.redact.title` | Redact | Censurar | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/text/batch.redact.style` | Style | Estilo | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/text/batch.redact.style.pixelate` | Pixelate | Pixelar | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/text/batch.redact.style.blur` | Blur | Desenfocar | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/text/batch.redact.style.solid` | Solid | Sólido | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/text/batch.redact.blockSize` | Block Size | Tamaño de bloque | [Editor: batch/redact](shots/es/editor-batch-redact.webp) |
| `editor/text/batch.redact.blurStrength` | Blur Strength | Intensidad del desenfoque | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/text/batch.redact.position` | Position | Posición | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/batch.redact.where.relative` | Same spot | Mismo lugar | [Editor: batch/redact](shots/es/editor-batch-redact.webp) |
| `editor/text/batch.redact.where.anchored` | Pinned to a corner | Fijo a una esquina | [Editor: batch/redact](shots/es/editor-batch-redact.webp) |
| `editor/text/batch.redact.corner` | Corner | Esquina | Editor: text, shapes and pins |
| `editor/text/batch.redact.corner.topLeft` | Top left | Arriba a la izquierda | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/batch.redact.corner.top` | Top | Arriba | Editor: text, shapes and pins |
| `editor/text/batch.redact.corner.topRight` | Top right | Arriba a la derecha | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/batch.redact.corner.left` | Left | Izquierda | Editor: text, shapes and pins |
| `editor/text/batch.redact.corner.center` | Center | Centro | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/batch.redact.corner.right` | Right | Derecha | Editor: text, shapes and pins |
| `editor/text/batch.redact.corner.bottomLeft` | Bottom left | Abajo a la izquierda | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/batch.redact.corner.bottom` | Bottom | Abajo | Editor: text, shapes and pins |
| `editor/text/batch.redact.corner.bottomRight` | Bottom right | Abajo a la derecha | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/text/batch.redact.boxes.clear` | Clear boxes | Quitar recuadros | Editor: text, shapes and pins |
| `editor/text/batch.redact.results` | Redact results | Resultados de la censura | Editor: text, shapes and pins |
| `editor/text/batch.redact.row.redacted` | redacted | censurada | Editor: text, shapes and pins |
| `editor/text/batch.redact.row.skipped` | skipped | omitida | Editor: text, shapes and pins |
| `editor/text/batch.redact.row.failed` | failed | error | Editor: text, shapes and pins |
| `editor/text/batch.redact.note.noBoxes` | no boxes for this group | este grupo no tiene recuadros | Editor: text, shapes and pins |
| `editor/text/batch.redact.note.noLayer` | no photo layer | no tiene capa de foto | Editor: text, shapes and pins |
| `editor/text/batch.strip.title` | Strip info | Quitar datos | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/text/batch.strip.choice` | Camera info | Datos de cámara | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/text/batch.strip.choice.location` | Remove location | Quitar ubicación | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/text/batch.strip.choice.all` | Remove all | Quitar todo | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/text/batch.strip.choice.keep` | Leave as is | Dejar igual | [Editor: batch/stripinfo](shots/es/editor-batch-stripinfo.webp) |
| `editor/text/batch.strip.confirm.title` | Remove camera info? | ¿Quitar los datos de cámara? | Editor: text, shapes and pins |
| `editor/text/batch.strip.confirm.yes` | Remove | Quitar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/text/batch.strip.results` | Strip info results | Resultados de Quitar datos | Editor: text, shapes and pins |
| `editor/text/batch.strip.row.stripped` | removed | se quitaron | Editor: text, shapes and pins |
| `editor/text/batch.strip.row.clean` | nothing to remove | nada que quitar | Editor: text, shapes and pins |
| `editor/text/batch.strip.row.skipped` | skipped | omitida | Editor: text, shapes and pins |
| `editor/text/batch.strip.row.failed` | failed | error | Editor: text, shapes and pins |
| `editor/text/batch.strip.note.keep` | left as is | se dejó igual | Editor: text, shapes and pins |
| `editor/text/batch.strip.note.svg` | SVG — no camera info | SVG: sin datos de cámara | Editor: text, shapes and pins |
| `editor/text/batch.rename.title` | Rename | Cambiar nombre | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/text/batch.rename.pattern` | Name pattern | Patrón del nombre | [Editor: batch/rename](shots/es/editor-batch-rename.webp) |
| `editor/text/batch.rename.start` | Start # | Empezar en | [Editor: batch/rename](shots/es/editor-batch-rename.webp) |
| `editor/text/batch.rename.pad` | Pad digits | Dígitos | [Editor: batch/rename](shots/es/editor-batch-rename.webp) |
| `editor/text/batch.rename.findReplace` | Find & Replace | Buscar y reemplazar | [Editor: batch/rename](shots/es/editor-batch-rename.webp) |
| `editor/text/batch.rename.findReplace.off` | Off | No | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/text/batch.rename.findReplace.nothing` | nothing | nada | Editor: text, shapes and pins |
| `editor/text/batch.rename.find` | Find | Buscar | [Editor: batch/rename](shots/es/editor-batch-rename.webp) |
| `editor/text/batch.rename.replace` | Replace | Reemplazar | [Editor: batch/rename](shots/es/editor-batch-rename.webp) |
| `editor/text/batch.rename.reading` | Reading dates and names… | Leyendo fechas y nombres… | Editor: text, shapes and pins |
| `editor/text/batch.aiRename.title` | AI Rename | Nombrar con IA | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/text/batch.aiRename.local` | Local | Local | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/text/nameToken.name` | the current name | el nombre actual | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/text/nameToken.n` | sequence number | número de secuencia | Editor: text, shapes and pins |
| `editor/text/nameToken.width` | width in pixels | ancho en píxeles | Editor: text, shapes and pins |
| `editor/text/nameToken.height` | height in pixels | alto en píxeles | Editor: text, shapes and pins |
| `editor/text/nameToken.color` | dominant color | color dominante | Editor: text, shapes and pins |
| `editor/text/nameToken.contrast` | flat / punchy | flat (plano) / punchy (intenso) | Editor: text, shapes and pins |
| `editor/canvas/canvas.command.undo` | Undo | Deshacer | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/canvas/canvas.command.redo` | Redo | Rehacer | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/canvas/canvas.command.zoomIn` | Zoom in | Acercar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/canvas/canvas.command.zoomOut` | Zoom out | Alejar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/canvas/canvas.review.title` | Review | Revisar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/canvas/canvas.review.closePanel` | Close Review | Cerrar Revisar | Editor: canvas |
| `editor/canvas/canvas.review.section.history` | History | Historial | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/canvas/canvas.review.section.layers` | Layers | Capas | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/canvas/canvas.review.section.reselect` | Reselect | Reseleccionar | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/canvas/canvas.review.section.histogram` | Histogram | Histograma | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.review.section.combine` | Combine | Combinar | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/canvas/canvas.review.add` | Add section | Agregar sección | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/canvas/canvas.review.picker.title` | Choose a section | Elige una sección | Editor: canvas |
| `editor/canvas/canvas.review.picker.cancel` | Cancel adding a section | Cancelar: no agregar una sección | Editor: canvas |
| `editor/canvas/canvas.history.empty` | No history yet | Aún no hay historial | Editor: canvas |
| `editor/canvas/canvas.history.delete` | Delete entry | Eliminar entrada | Editor: canvas |
| `editor/canvas/canvas.history.current` | Current state | Estado actual | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/canvas/canvas.branches.title` | Time Machine | Máquina del tiempo | Editor: canvas |
| `editor/canvas/canvas.branches.drops.title` | Take this branch? | ¿Ir a esta rama? | Editor: canvas |
| `editor/canvas/canvas.branches.drops.take` | Take it | Ir a la rama | Editor: canvas |
| `editor/canvas/canvas.branches.drops.cancel` | Cancel | Cancelar | [Editor: edit/distort](shots/es/editor-edit-distort.webp) |
| `editor/canvas/canvas.layers.openTool` | Open the Layers tool | Abrir la herramienta Capas | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/canvas/canvas.layers.add` | Add layer | Agregar capa | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/canvas/canvas.layers.add.checking` | Checking your plan… | Verificando tu plan… | Editor: canvas |
| `editor/canvas/canvas.layers.flatten` | Flatten all layers | Acoplar todas las capas | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/canvas/canvas.layers.locked` | Log in to unlock layers | Inicia sesión para usar capas | Editor: canvas |
| `editor/canvas/canvas.layers.list` | Layers | Capas | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/canvas/canvas.layers.summary.empty` | no shapes or text | sin formas ni texto | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/canvas/canvas.reselect.pick` | Select objects | Seleccionar objetos | [Editor: create/select-objects](shots/es/editor-create-select-objects.webp) |
| `editor/canvas/canvas.histogram.empty` | No image to analyze | No hay imagen que analizar | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.histogram.channels` | Histogram channels | Canales del histograma | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.histogram.luma` | Luma | Luminancia | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.combine.title` | Combine | Combinar | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/canvas/canvas.combine.new` | New selection | Nueva selección | Editor: canvas |
| `editor/canvas/canvas.combine.newShort` | New | Nueva | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/canvas/canvas.combine.add` | Add | Agregar | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/canvas/canvas.combine.subtract` | Subtract | Restar | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/canvas/canvas.combine.intersect` | Intersect | Intersecar | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/canvas/canvas.combine.mode` | Combine mode | Modo de combinar | Editor: canvas |
| `editor/canvas/canvas.combine.nothing` | Nothing selected | Nada seleccionado | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/canvas/canvas.step.current` | Current State | Estado actual | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/canvas/canvas.step.addArrow` | Add Arrow | Flecha agregada | Editor: canvas |
| `editor/canvas/canvas.step.addLayer` | Add Layer | Capa agregada | Editor: canvas |
| `editor/canvas/canvas.step.addMask` | Add Mask | Máscara agregada | Editor: canvas |
| `editor/canvas/canvas.step.addPenPath` | Add Pen Path | Trazado agregado | Editor: canvas |
| `editor/canvas/canvas.step.addPin` | Add Pin | Marcador agregado | Editor: canvas |
| `editor/canvas/canvas.step.addSelection` | Add Selection | Selección ampliada | Editor: canvas |
| `editor/canvas/canvas.step.addShape` | Add Shape | Forma agregada | Editor: canvas |
| `editor/canvas/canvas.step.addText` | Add Text | Texto agregado | Editor: canvas |
| `editor/canvas/canvas.step.adjustments` | Adjustments | Ajustes | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/canvas/canvas.step.align` | Align | Alineación | Editor: canvas |
| `editor/canvas/canvas.step.applyColorOverlay` | Apply Color Overlay | Superposición de color aplicada | Editor: canvas |
| `editor/canvas/canvas.step.applyMask` | Apply Mask | Máscara aplicada | Editor: canvas |
| `editor/canvas/canvas.step.blur` | Blur | Desenfoque | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.step.brightness` | Brightness | Brillo | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.step.canvasBorder` | Canvas Border | Borde del lienzo | [Editor: settings/canvas](shots/es/editor-settings-canvas.webp) |
| `editor/canvas/canvas.step.canvasSize` | Canvas Size | Tamaño del lienzo | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/canvas/canvas.step.colorOverlay` | Color Overlay | Superposición de color | [Editor: edit/resize-layer](shots/es/editor-edit-resize-layer.webp) |
| `editor/canvas/canvas.step.colorRange` | Color Range | Gama de color | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/canvas/canvas.step.compress` | Compress | Compresión | Editor: canvas |
| `editor/canvas/canvas.step.contrast` | Contrast | Contraste | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.step.crop` | Crop | Recorte | Editor: canvas |
| `editor/canvas/canvas.step.delete` | Delete | Eliminación | Editor: canvas |
| `editor/canvas/canvas.step.deleteLayer` | Delete Layer | Capa eliminada | Editor: canvas |
| `editor/canvas/canvas.step.deletePin` | Delete Pin | Marcador eliminado | Editor: canvas |
| `editor/canvas/canvas.step.deleteSelection` | Delete Selection | Selección eliminada | Editor: canvas |
| `editor/canvas/canvas.step.deleteShape` | Delete Shape | Forma eliminada | Editor: canvas |
| `editor/canvas/canvas.step.deleteText` | Delete Text | Texto eliminado | Editor: canvas |
| `editor/canvas/canvas.step.deselect` | Deselect | Selección quitada | Editor: canvas |
| `editor/canvas/canvas.step.distribute` | Distribute | Distribución | Editor: canvas |
| `editor/canvas/canvas.step.duplicate` | Duplicate | Duplicado | Editor: canvas |
| `editor/canvas/canvas.step.duplicateLayer` | Duplicate Layer | Capa duplicada | Editor: canvas |
| `editor/canvas/canvas.step.duplicateShape` | Duplicate Shape | Forma duplicada | Editor: canvas |
| `editor/canvas/canvas.step.duplicateText` | Duplicate Text | Texto duplicado | Editor: canvas |
| `editor/canvas/canvas.step.edgeSelect` | Edge Select | Selección con bordes | Editor: canvas |
| `editor/canvas/canvas.step.edit` | Edit | Edición | Editor: canvas |
| `editor/canvas/canvas.step.editPenPath` | Edit Pen Path | Trazado editado | Editor: canvas |
| `editor/canvas/canvas.step.editShape` | Edit Shape | Forma editada | Editor: canvas |
| `editor/canvas/canvas.step.editText` | Edit Text | Texto editado | Editor: canvas |
| `editor/canvas/canvas.step.ellipseMarquee` | Ellipse Marquee | Marco elíptico | Editor: canvas |
| `editor/canvas/canvas.step.emoji` | Emoji | Emoji | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/canvas/canvas.step.erase` | Erase | Borrado | Editor: canvas |
| `editor/canvas/canvas.step.fill` | Fill | Relleno | Editor: canvas |
| `editor/canvas/canvas.step.flatten` | Flatten | Capas acopladas | Editor: canvas |
| `editor/canvas/canvas.step.flattenImage` | Flatten Image | Imagen acoplada | Editor: canvas |
| `editor/canvas/canvas.step.flipH` | Flip H | Volteo H | Editor: canvas |
| `editor/canvas/canvas.step.flipV` | Flip V | Volteo V | Editor: canvas |
| `editor/canvas/canvas.step.highlights` | Highlights | Luces | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.step.intersectSelection` | Intersect Selection | Selección intersecada | Editor: canvas |
| `editor/canvas/canvas.step.invertMask` | Invert Mask | Máscara invertida | Editor: canvas |
| `editor/canvas/canvas.step.levels` | Levels | Niveles | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/canvas/canvas.step.magicWand` | Magic Wand | Varita mágica | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/canvas/canvas.step.magneticLasso` | Magnetic Lasso | Lazo magnético | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/canvas/canvas.step.markChanges` | Mark Changes | Cambios marcados | Editor: canvas |
| `editor/canvas/canvas.step.marquee` | Marquee | Marco | Editor: canvas |
| `editor/canvas/canvas.step.mask` | Mask | Máscara | Editor: canvas |
| `editor/canvas/canvas.step.mergeDown` | Merge Down | Combinada hacia abajo | Editor: canvas |
| `editor/canvas/canvas.step.move` | Move | Movimiento | [Editor: settings/appearance](shots/es/editor-settings-appearance.webp) |
| `editor/canvas/canvas.step.moveLayer` | Move Layer | Capa movida | Editor: canvas |
| `editor/canvas/canvas.step.paint` | Paint | Pintura | Editor: canvas |
| `editor/canvas/canvas.step.paste` | Paste | Pegado | Editor: canvas |
| `editor/canvas/canvas.step.perspective` | Perspective | Perspectiva | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/canvas/canvas.step.pixelate` | Pixelate | Pixelado | Editor: canvas |
| `editor/canvas/canvas.step.place` | Place | Imagen colocada | Editor: canvas |
| `editor/canvas/canvas.step.preset` | Preset | Preajuste | Editor: canvas |
| `editor/canvas/canvas.step.quality` | Quality | Calidad | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/canvas/canvas.step.redact` | Redact | Censura | Editor: canvas |
| `editor/canvas/canvas.step.refineSelection` | Refine Selection | Selección refinada | Editor: canvas |
| `editor/canvas/canvas.step.removeBackground` | Remove Background | Fondo quitado | Editor: canvas |
| `editor/canvas/canvas.step.removeColorOverlay` | Remove Color Overlay | Superposición de color quitada | Editor: canvas |
| `editor/canvas/canvas.step.removeMask` | Remove Mask | Máscara quitada | Editor: canvas |
| `editor/canvas/canvas.step.removeObject` | Remove Object | Objeto quitado | Editor: canvas |
| `editor/canvas/canvas.step.renumberPins` | Renumber Pins | Marcadores renumerados | Editor: canvas |
| `editor/canvas/canvas.step.reorderLayer` | Reorder Layer | Capa reordenada | Editor: canvas |
| `editor/canvas/canvas.step.reorderShape` | Reorder Shape | Forma reordenada | Editor: canvas |
| `editor/canvas/canvas.step.resize` | Resize | Cambio de tamaño | Editor: canvas |
| `editor/canvas/canvas.step.resizeLayer` | Resize Layer | Tamaño de capa | Editor: canvas |
| `editor/canvas/canvas.step.rotateCw` | Rotate 90° CW | Giro de 90° a la derecha | Editor: canvas |
| `editor/canvas/canvas.step.rotateCcw` | Rotate 90° CCW | Giro de 90° a la izquierda | Editor: canvas |
| `editor/canvas/canvas.step.rotateLayer` | Rotate Layer | Capa girada | Editor: canvas |
| `editor/canvas/canvas.step.rotateShape` | Rotate Shape | Forma girada | Editor: canvas |
| `editor/canvas/canvas.step.saturation` | Saturation | Saturación | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.step.selectAll` | Select All | Todo seleccionado | Editor: canvas |
| `editor/canvas/canvas.step.selectionToLayer` | Selection to Layer | Selección a capa | Editor: canvas |
| `editor/canvas/canvas.step.selectionToLayerCut` | Selection to Layer (Cut) | Selección a capa (cortada) | Editor: canvas |
| `editor/canvas/canvas.step.shadows` | Shadows | Sombras | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.step.sharpen` | Sharpen | Enfoque | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.step.subtractSelection` | Subtract Selection | Selección restada | Editor: canvas |
| `editor/canvas/canvas.step.text` | Text | Texto | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/canvas/canvas.step.textAlign` | Text Align | Alineación del texto | Editor: canvas |
| `editor/canvas/canvas.step.textBorder` | Text Border | Borde del texto | Editor: canvas |
| `editor/canvas/canvas.step.textColor` | Text Color | Color del texto | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/canvas/canvas.step.textFont` | Text Font | Fuente del texto | Editor: canvas |
| `editor/canvas/canvas.step.textShadow` | Text Shadow | Sombra del texto | Editor: canvas |
| `editor/canvas/canvas.step.textStroke` | Text Stroke | Trazo del texto | Editor: canvas |
| `editor/canvas/canvas.menu.status.brush` | Canvas · paint ready | Lienzo · listo para pintar | Editor: canvas |
| `editor/canvas/canvas.menu.status.penEditing` | Editing path | Editando trazado | Editor: canvas |
| `editor/canvas/canvas.menu.status.penDrawing` | Path in progress | Trazado en curso | Editor: canvas |
| `editor/canvas/canvas.menu.status.sourceSet` | Source set | Origen fijado | Editor: canvas |
| `editor/canvas/canvas.menu.status.sourceNotSet` | Source not set | Sin origen | Editor: canvas |
| `editor/canvas/canvas.menu.status.blur` | Canvas · blur ready | Lienzo · listo para desenfocar | Editor: canvas |
| `editor/canvas/canvas.menu.status.eraser` | Canvas · erase ready | Lienzo · listo para borrar | Editor: canvas |
| `editor/canvas/canvas.menu.status.magicEraser` | Canvas · removal ready | Lienzo · listo para quitar | Editor: canvas |
| `editor/canvas/canvas.menu.status.ocrOffline` | Online features off | Funciones en línea desactivadas | Editor: canvas |
| `editor/canvas/canvas.menu.status.ocrChecking` | Checking your plan | Verificando tu plan | Editor: canvas |
| `editor/canvas/canvas.menu.status.ocrBusy` | Reading text… | Leyendo texto… | Editor: canvas |
| `editor/canvas/canvas.menu.status.ocrReady` | Ready to read text | Listo para leer texto | Editor: canvas |
| `editor/canvas/canvas.menu.status.noEmoji` | No emoji chosen yet | Aún no eliges un emoji | Editor: canvas |
| `editor/canvas/canvas.menu.status.nothingSelected` | Nothing selected | Nada seleccionado | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/canvas/canvas.menu.status.shape` | Shape under pointer | Forma bajo el cursor | Editor: canvas |
| `editor/canvas/canvas.menu.sampleColor` | Sample color here | Tomar el color de aquí | Editor: canvas |
| `editor/canvas/canvas.menu.resetBrush` | Reset brush settings | Restablecer pincel | Editor: canvas |
| `editor/canvas/canvas.menu.penFinish` | Finish path | Terminar trazado | Editor: canvas |
| `editor/canvas/canvas.menu.penClose` | Close path | Cerrar trazado | Editor: canvas |
| `editor/canvas/canvas.menu.penCancelEdit` | Cancel edit | Cancelar edición | Editor: canvas |
| `editor/canvas/canvas.menu.penCancel` | Cancel path | Cancelar trazado | Editor: canvas |
| `editor/canvas/canvas.menu.setSource` | Set clone source here | Fijar aquí el origen de clonación | Editor: canvas |
| `editor/canvas/canvas.menu.clearSource` | Clear clone source | Quitar el origen de clonación | Editor: canvas |
| `editor/canvas/canvas.menu.resetBlur` | Reset blur settings | Restablecer desenfoque | Editor: canvas |
| `editor/canvas/canvas.menu.resetEraser` | Reset eraser settings | Restablecer borrador | Editor: canvas |
| `editor/canvas/canvas.menu.switchToBrush` | Switch to Brush | Cambiar a Pincel | Editor: canvas |
| `editor/canvas/canvas.menu.resetText` | Reset text style | Restablecer estilo del texto | Editor: canvas |
| `editor/canvas/canvas.menu.extractText` | Extract Text | Extraer texto | [Editor: create/ocr](shots/es/editor-create-ocr.webp) |
| `editor/canvas/canvas.menu.openOcr` | Open OCR settings | Abrir ajustes de OCR | Editor: canvas |
| `editor/canvas/canvas.menu.resetShape` | Reset fill and stroke | Restablecer relleno y trazo | Editor: canvas |
| `editor/canvas/canvas.menu.renumberPins` | Renumber pins | Renumerar marcadores | Editor: canvas |
| `editor/canvas/canvas.menu.openShapes` | Open shape library | Abrir biblioteca de formas | Editor: canvas |
| `editor/canvas/canvas.menu.chooseEmoji` | Choose emoji | Elegir emoji | Editor: canvas |
| `editor/canvas/canvas.menu.resetStamp` | Reset stamp | Restablecer sello | Editor: canvas |
| `editor/canvas/canvas.menu.unknownTool` | tool | herramienta | Editor: canvas |
| `editor/canvas/canvas.menu.why.twoPoints` | A path needs two points | Un trazado necesita dos puntos | Editor: canvas |
| `editor/canvas/canvas.menu.why.noSource` | No source is set | No hay un origen fijado | Editor: canvas |
| `editor/canvas/canvas.menu.why.ocrClosed` | Open OCR settings first | Primero abre los ajustes de OCR | Editor: canvas |
| `editor/canvas/canvas.menu.why.ocrBusy` | Reading text… | Leyendo texto… | Editor: canvas |
| `editor/canvas/canvas.menu.why.noGaps` | No gaps to close | No hay huecos que cerrar | Editor: canvas |
| `editor/canvas/canvas.menu.why.noImage` | No image | Sin imagen | Editor: canvas |
| `editor/canvas/canvas.menu.why.nothingSelected` | Nothing selected | Nada seleccionado | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/canvas/canvas.menu.shape` | Shape | Forma | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/canvas/canvas.stack.front` | Bring to Front | Traer al frente | Editor: canvas |
| `editor/canvas/canvas.stack.forward` | Bring Forward | Traer hacia adelante | Editor: canvas |
| `editor/canvas/canvas.stack.backward` | Send Backward | Enviar hacia atrás | Editor: canvas |
| `editor/canvas/canvas.stack.back` | Send to Back | Enviar al fondo | Editor: canvas |
| `editor/canvas/canvas.stack.atFront` | Already at the front | Ya está al frente | Editor: canvas |
| `editor/canvas/canvas.stack.atBack` | Already at the back | Ya está al fondo | Editor: canvas |
| `editor/canvas/canvas.menu.transformObject` | Transform object | Transformar objeto | Editor: canvas |
| `editor/canvas/canvas.menu.row.color` | Color | Color | [Editor: create/brush](shots/es/editor-create-brush.webp) |
| `editor/canvas/canvas.menu.row.size` | Size | Tamaño | [Editor: create/emoji](shots/es/editor-create-emoji.webp) |
| `editor/canvas/canvas.menu.row.opacity` | Opacity | Opacidad | [Editor: create/brush](shots/es/editor-create-brush.webp) |
| `editor/canvas/canvas.menu.row.hardness` | Hardness | Dureza | [Editor: create/brush](shots/es/editor-create-brush.webp) |
| `editor/canvas/canvas.menu.row.strokeColor` | Stroke color | Color del trazo | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/canvas/canvas.menu.row.strokeWidth` | Stroke width | Grosor del trazo | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/canvas/canvas.menu.row.fill` | Fill | Relleno | Editor: canvas |
| `editor/canvas/canvas.menu.fill.none` | None | Ninguno | [Editor: create/pen](shots/es/editor-create-pen.webp) |
| `editor/canvas/canvas.menu.fill.solid` | Solid | Sólido | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/canvas/canvas.menu.row.fillColor` | Fill color | Color de relleno | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/canvas/canvas.menu.row.intensity` | Intensity | Intensidad | Editor: canvas |
| `editor/canvas/canvas.menu.row.blockSize` | Block size | Tamaño de bloque | [Editor: batch/redact](shots/es/editor-batch-redact.webp) |
| `editor/canvas/canvas.menu.row.effect` | Effect | Efecto | Editor: canvas |
| `editor/canvas/canvas.menu.effect.blur` | Blur | Desenfocar | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/canvas/canvas.menu.effect.pixelate` | Pixelate | Pixelar | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/canvas/canvas.menu.effect.solid` | Solid | Sólido | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/canvas/canvas.menu.row.brushSize` | Brush size | Tamaño del pincel | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/canvas/canvas.menu.row.font` | Font | Fuente | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/canvas/canvas.menu.row.fontSize` | Font size | Tamaño de fuente | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/canvas/canvas.menu.row.textColor` | Text color | Color del texto | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/canvas/canvas.menu.row.weight` | Weight | Grosor | Editor: canvas |
| `editor/canvas/canvas.menu.weight.regular` | Regular | Normal | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/canvas/canvas.menu.weight.bold` | Bold | Negrita | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/canvas/canvas.menu.row.background` | Background | Fondo | [Editor: create/pen](shots/es/editor-create-pen.webp) |
| `editor/canvas/canvas.menu.background.none` | None | Ninguno | [Editor: create/pen](shots/es/editor-create-pen.webp) |
| `editor/canvas/canvas.menu.background.plate` | Plate | Placa | Editor: canvas |
| `editor/canvas/canvas.menu.background.bubble` | Bubble | Globo | [Editor: create/text](shots/es/editor-create-text.webp) |
| `editor/canvas/canvas.menu.row.shape` | Shape | Forma | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/canvas/canvas.menu.shape.rectangle` | Rectangle | Rectángulo | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/canvas/canvas.menu.shape.arrow` | Arrow | Flecha | Editor: canvas |
| `editor/canvas/canvas.menu.shape.doubleArrow` | Double arrow | Flecha doble | Editor: canvas |
| `editor/canvas/canvas.menu.row.stroke` | Stroke | Trazo | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/canvas/canvas.menu.stroke.none` | None | Ninguno | [Editor: create/pen](shots/es/editor-create-pen.webp) |
| `editor/canvas/canvas.menu.row.width` | Width | Ancho | [Editor: batch/crop](shots/es/editor-batch-crop.webp) |
| `editor/canvas/canvas.menu.row.nextLabel` | Next label | Siguiente | [Editor: create/pins](shots/es/editor-create-pins.webp) |
| `editor/canvas/canvas.menu.row.labels` | Labels | Etiquetas | Editor: canvas |
| `editor/canvas/canvas.menu.labels.numbers` | Numbers | Números | [Editor: create/pins](shots/es/editor-create-pins.webp) |
| `editor/canvas/canvas.menu.labels.letters` | Letters | Letras | [Editor: create/pins](shots/es/editor-create-pins.webp) |
| `editor/canvas/canvas.menu.labels.roman` | Roman | Romanos | [Editor: create/pins](shots/es/editor-create-pins.webp) |
| `editor/canvas/canvas.menu.row.emoji` | Emoji | Emoji | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/canvas/canvas.menu.emoji.none` | None | Ninguno | [Editor: create/pen](shots/es/editor-create-pen.webp) |
| `editor/canvas/canvas.menu.row.stamp` | Stamp | Sello | [Editor: create/stamps](shots/es/editor-create-stamps.webp) |
| `editor/canvas/canvas.menu.stamp.custom` | Custom | Propio | Editor: canvas |
| `editor/canvas/canvas.menu.row.word` | Word | Palabra | [Editor: create/stamps](shots/es/editor-create-stamps.webp) |
| `editor/canvas/canvas.menu.word.example` | PAID | PAGADO | [Editor: create/stamps](shots/es/editor-create-stamps.webp) |
| `editor/canvas/canvas.menu.precision` | Precision sliders | Deslizadores de precisión | Editor: canvas |
| `editor/canvas/canvas.menu.precision.on` | On | Sí | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/canvas/canvas.menu.pro` | Pro feature | Función Pro | [Editor: enhance/ai](shots/es/editor-enhance-ai.webp) |
| `editor/canvas/canvas.menu.appWide` | App-wide | En toda la app | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/canvas/canvas.menu.history` | History | Historial | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/canvas/canvas.menu.zoom` | Zoom | Zoom | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/canvas/canvas.menu.copy` | Copy to Clipboard | Copiar al portapapeles | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/canvas/canvas.menu.selectObjects` | Select Objects | Seleccionar objetos | [Editor: create/select-objects](shots/es/editor-create-select-objects.webp) |
| `editor/canvas/canvas.menu.palette` | Command Palette | Paleta de comandos | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/canvas/canvas.menu.more` | More actions | Más acciones | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/canvas/canvas.menu.copySelection` | Copy Selection | Copiar selección | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/canvas/canvas.menu.exportAll` | Export All (ZIP) | Exportar todo (ZIP) | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/canvas/canvas.menu.eyedropper` | Activate Eyedropper | Activar cuentagotas | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/canvas/canvas.menu.flipHorizontal` | Flip Horizontal | Voltear horizontalmente | [Editor: edit/transform](shots/es/editor-edit-transform.webp) |
| `editor/canvas/canvas.menu.transformLayer` | Transform Layer | Transformar capa | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/canvas/canvas.menu.deleteImage` | Delete image… | Eliminar imagen… | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/canvas/canvas.menu.deleteImage.plain` | Delete image | Eliminar imagen | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/canvas/canvas.shape.bar` | Shape actions | Acciones de la forma | Editor: canvas |
| `editor/canvas/canvas.shape.apply` | Apply | Aplicar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/canvas/canvas.shape.apply.title` | Apply (Enter) | Aplicar (Intro) | Editor: canvas |
| `editor/canvas/canvas.shape.cancel` | Cancel | Cancelar | [Editor: edit/distort](shots/es/editor-edit-distort.webp) |
| `editor/canvas/canvas.shape.cancel.title` | Cancel (Esc) | Cancelar (Esc) | Editor: canvas |
| `editor/canvas/canvas.shape.duplicate` | Duplicate | Duplicar | Editor: canvas |
| `editor/canvas/canvas.shape.duplicate.on` | Stop duplicating | Dejar de duplicar | Editor: canvas |
| `editor/canvas/canvas.shape.connect` | Connect | Conectar | Editor: canvas |
| `editor/canvas/canvas.shape.connect.on` | Stop connecting | Dejar de conectar | Editor: canvas |
| `editor/canvas/canvas.shape.disconnect` | Disconnect | Desconectar | Editor: canvas |
| `editor/canvas/canvas.shape.disconnect.on` | Stop disconnecting | Dejar de desconectar | Editor: canvas |
| `editor/canvas/canvas.objects.bar` | Selected objects | Objetos seleccionados | Editor: canvas |
| `editor/canvas/canvas.objects.align` | Align | Alinear | Editor: canvas |
| `editor/canvas/canvas.objects.distribute` | Distribute | Distribuir | Editor: canvas |
| `editor/canvas/canvas.objects.duplicate` | Duplicate | Duplicar | Editor: canvas |
| `editor/canvas/canvas.objects.delete` | Delete | Eliminar | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/canvas/canvas.objects.align.left` | Align left | Alinear a la izquierda | Editor: canvas |
| `editor/canvas/canvas.objects.align.centerH` | Align centers | Alinear al centro | Editor: canvas |
| `editor/canvas/canvas.objects.align.right` | Align right | Alinear a la derecha | Editor: canvas |
| `editor/canvas/canvas.objects.align.top` | Align top | Alinear arriba | Editor: canvas |
| `editor/canvas/canvas.objects.align.middleV` | Align middles | Alinear en medio | Editor: canvas |
| `editor/canvas/canvas.objects.align.bottom` | Align bottom | Alinear abajo | Editor: canvas |
| `editor/canvas/canvas.objects.alignShort.left` | left | izquierda | Editor: canvas |
| `editor/canvas/canvas.objects.alignShort.centerH` | centers | centro | Editor: canvas |
| `editor/canvas/canvas.objects.alignShort.right` | right | derecha | Editor: canvas |
| `editor/canvas/canvas.objects.alignShort.top` | top | arriba | Editor: canvas |
| `editor/canvas/canvas.objects.alignShort.middleV` | middles | en medio | Editor: canvas |
| `editor/canvas/canvas.objects.alignShort.bottom` | bottom | abajo | Editor: canvas |
| `editor/canvas/canvas.objects.distribute.h.title` | Distribute horizontally | Distribuir horizontalmente | Editor: canvas |
| `editor/canvas/canvas.objects.distribute.h` | Horizontally | Horizontalmente | Editor: canvas |
| `editor/canvas/canvas.objects.distribute.v.title` | Distribute vertically | Distribuir verticalmente | Editor: canvas |
| `editor/canvas/canvas.objects.distribute.v` | Vertically | Verticalmente | Editor: canvas |
| `editor/canvas/canvas.objects.toCanvas` | to the canvas | con el lienzo | Editor: canvas |
| `editor/canvas/canvas.text.box` | Text | Texto | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/canvas/canvas.text.placeholder` | Type text… | Escribe texto… | Editor: canvas |
| `editor/canvas/canvas.callout.label` | Callout label | Etiqueta de la llamada | Editor: canvas |
| `editor/canvas/canvas.callout.placeholder` | Label, then Enter | Etiqueta e Intro | Editor: canvas |
| `editor/canvas/canvas.paste.bar` | Pasted image actions | Acciones de la imagen pegada | Editor: canvas |
| `editor/canvas/canvas.paste.compress` | Resize & Compress | Tamaño y compresión | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/canvas/canvas.paste.fit` | Fit | Ajustar | Editor: canvas |
| `editor/canvas/canvas.paste.fill` | Fill | Rellenar | Editor: canvas |
| `editor/canvas/canvas.paste.newImage` | New image | Imagen nueva | Editor: canvas |
| `editor/canvas/canvas.paste.delete` | Delete | Eliminar | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/canvas/canvas.paste.place` | Place | Colocar | [Editor: create/pins](shots/es/editor-create-pins.webp) |
| `editor/canvas/canvas.perspective.bar` | Perspective actions | Acciones de perspectiva | [Editor: edit/distort](shots/es/editor-edit-distort.webp) |
| `editor/canvas/canvas.perspective.apply` | Apply | Aplicar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/canvas/canvas.perspective.reset` | Reset | Restablecer | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.perspective.cancel` | Cancel | Cancelar | [Editor: edit/distort](shots/es/editor-edit-distort.webp) |
| `editor/canvas/canvas.perspective.text` | Text | Texto | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/canvas/canvas.perspective.layer` | Layer | Capa | [Editor: edit/distort](shots/es/editor-edit-distort.webp) |
| `editor/canvas/canvas.compare.original` | Original | Original | Editor: canvas |
| `editor/canvas/canvas.compare.edited` | Edited | Editada | Editor: canvas |
| `editor/canvas/canvas.compare.unavailable` | Original unavailable | Original no disponible | Editor: canvas |
| `editor/canvas/canvas.compare.bar` | Compare | Comparar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/canvas/canvas.compare.view` | View | Vista | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/canvas/canvas.compare.view.overlay` | Overlay | Superponer | Editor: canvas |
| `editor/canvas/canvas.compare.view.side` | Side by side | Lado a lado | Editor: canvas |
| `editor/canvas/canvas.compare.view.blink` | Blink | Alternar | Editor: canvas |
| `editor/canvas/canvas.compare.view.slider` | Slider | Deslizador | Editor: canvas |
| `editor/canvas/canvas.compare.showA` | Show A | Mostrar A | Editor: canvas |
| `editor/canvas/canvas.compare.showB` | Show B | Mostrar B | Editor: canvas |
| `editor/canvas/canvas.compare.showingA` | Showing A | Mostrando A | Editor: canvas |
| `editor/canvas/canvas.compare.showingB` | Showing B | Mostrando B | Editor: canvas |
| `editor/canvas/canvas.compare.sideA.unnamed` | A · other photo | A · otra foto | Editor: canvas |
| `editor/canvas/canvas.compare.sideB` | B · this photo | B · esta foto | Editor: canvas |
| `editor/canvas/canvas.compare.sensitivity` | Sensitivity | Sensibilidad | Editor: canvas |
| `editor/canvas/canvas.compare.working` | Comparing… | Comparando… | Editor: canvas |
| `editor/canvas/canvas.compare.mark` | Mark changes | Marcar cambios | Editor: canvas |
| `editor/canvas/canvas.compare.done` | Done | Listo | Editor: canvas |
| `editor/canvas/canvas.compare.sizeNote` | Size note | Nota sobre el tamaño | Editor: canvas |
| `editor/canvas/canvas.compare.changes` | Changes | Cambios | Editor: canvas |
| `editor/canvas/canvas.batch.bar` | Batch photos | Fotos del lote | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/canvas/canvas.batch.layout` | Layout | Diseño | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/canvas/canvas.batch.layout.grid` | Grid | Cuadrícula | [Editor: edit/rulers](shots/es/editor-edit-rulers.webp) |
| `editor/canvas/canvas.batch.layout.grid.title` | Grid view | Vista de cuadrícula | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/canvas/canvas.batch.layout.masonry` | Masonry | Mosaico | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/canvas/canvas.batch.layout.masonry.title` | Masonry view | Vista de mosaico | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/canvas/canvas.batch.previous` | Previous photos | Fotos anteriores | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/canvas/canvas.batch.next` | Next photos | Fotos siguientes | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/canvas/canvas.batch.exception` | Exception | Excepción | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/canvas/canvas.compare.count.none` | No changes | Sin cambios | Editor: canvas |
| `editor/gallery/gallery.photo.previous` | Previous photo | Foto anterior | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.photo.next` | Next photo | Foto siguiente | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.bar.close` | Close Gallery | Cerrar galería | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.bar.scrollUp` | Scroll up | Desplazar hacia arriba | Editor: gallery |
| `editor/gallery/gallery.bar.scrollDown` | Scroll down | Desplazar hacia abajo | Editor: gallery |
| `editor/gallery/gallery.bar.scrollLeft` | Scroll left | Desplazar a la izquierda | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.bar.scrollRight` | Scroll right | Desplazar a la derecha | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.count.limit` | Gallery limit | Límite de la galería | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.count.limit.loggedOut` | Logged out | Sin sesión | Editor: gallery |
| `editor/gallery/gallery.count.limit.loggedIn` | Logged in | Con sesión | Editor: gallery |
| `editor/gallery/gallery.nav.photo` | Photo | Foto | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/gallery/gallery.nav.ticked` | selected \| selected | marcada \| marcadas | Editor: gallery |
| `editor/gallery/gallery.nav.first` | This is the first photo | Esta es la primera foto | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.nav.last` | This is the last photo | Esta es la última foto | Editor: gallery |
| `editor/gallery/gallery.nav.group` | Photo navigation | Navegación entre fotos | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.action.unselect` | Unselect | Desmarcar | Editor: gallery |
| `editor/gallery/gallery.action.unselect.tooltip` | Clear selection | Quitar la selección | Editor: gallery |
| `editor/gallery/gallery.action.export` | Export | Exportar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.action.export.long` | Export or Share Image | Exportar o compartir imagen | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.action.export.tooltip` | Export or share image | Exportar o compartir la imagen | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.compress` | Compress | Comprimir | Editor: gallery |
| `editor/gallery/gallery.compress.selected` | Compress Selected | Comprimir selección | Editor: gallery |
| `editor/gallery/gallery.compress.image` | Compress Image | Comprimir imagen | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.compress.all` | Compress All | Comprimir todo | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.compare` | Compare | Comparar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.compare.name` | Compare two photos | Comparar dos fotos | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.compare.stop` | Stop comparing | Dejar de comparar | Editor: gallery |
| `editor/gallery/gallery.selectBy` | Select | Seleccionar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.selectBy.name` | Select by | Seleccionar por | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.selectBy.portrait` | Portrait | Verticales | Editor: gallery |
| `editor/gallery/gallery.selectBy.landscape` | Landscape | Horizontales | Editor: gallery |
| `editor/gallery/gallery.selectBy.square` | Square | Cuadradas | Editor: gallery |
| `editor/gallery/gallery.selectBy.larger` | Larger than… | Mayores que… | Editor: gallery |
| `editor/gallery/gallery.selectBy.larger.size` | File size | Tamaño del archivo | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/gallery/gallery.selectBy.larger.apply` | Tick | Marcar | Editor: gallery |
| `editor/gallery/gallery.selectBy.edited` | Edited | Editadas | Editor: gallery |
| `editor/gallery/gallery.selectBy.unedited` | Unedited | Sin editar | Editor: gallery |
| `editor/gallery/gallery.selectBy.invert` | Invert | Invertir | Editor: gallery |
| `editor/gallery/gallery.selectBy.duplicates` | Find duplicates… | Buscar duplicadas… | Editor: gallery |
| `editor/gallery/gallery.duplicates.title` | Find duplicates | Buscar duplicadas | Editor: gallery |
| `editor/gallery/gallery.duplicates.keep` | Keep | Conservar | [Editor: batch/crop](shots/es/editor-batch-crop.webp) |
| `editor/gallery/gallery.duplicates.sizeUnknown` | Size unknown | Tamaño desconocido | Editor: gallery |
| `editor/gallery/gallery.duplicates.edited` | Edited | Editada | Editor: gallery |
| `editor/gallery/gallery.duplicates.notEdited` | Not edited | Sin editar | Editor: gallery |
| `editor/gallery/gallery.duplicates.tick` | Tick | Marcar | Editor: gallery |
| `editor/gallery/gallery.thumb.remove` | Remove | Quitar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.thumb.remove.name` | Remove image | Quitar imagen | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.thumb.select` | Select | Seleccionar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.thumb.select.name` | Select image | Seleccionar imagen | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.thumb.deselect` | Deselect | Desmarcar | Editor: gallery |
| `editor/gallery/gallery.thumb.compareWith` | Compare with this | Comparar con esta | Editor: gallery |
| `editor/gallery/gallery.thumb.pick` | Pick to compare | Elegir para comparar | Editor: gallery |
| `editor/gallery/gallery.thumb.unpick` | Unpick | Desmarcar | Editor: gallery |
| `editor/gallery/gallery.thumb.exception` | Exception | Excepción | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/gallery/gallery.thumb.exception.back` | Back to Main | Volver a Principal | Editor: gallery |
| `editor/gallery/gallery.mark.working` | Uploading | Subiendo | Editor: gallery |
| `editor/gallery/gallery.mark.backedUp` | Backed up | Con copia de seguridad | Editor: gallery |
| `editor/gallery/gallery.mark.resolve` | Resolve the conflict | Resolver el conflicto | Editor: gallery |
| `editor/gallery/gallery.mark.resolve.keepThis` | Keep this one | Conservar esta | Editor: gallery |
| `editor/gallery/gallery.mark.resolve.useOther` | Use the other version | Usar la otra versión | Editor: gallery |
| `editor/gallery/gallery.mark.resolve.keepBoth` | Keep both | Conservar ambas | Editor: gallery |
| `editor/gallery/gallery.fullscreen` | Full-screen gallery | Galería en pantalla completa | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.fullscreen.short` | Full Screen | Pantalla completa | Editor: gallery |
| `editor/gallery/gallery.grid.title` | Gallery | Galería | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.grid.show` | Show | Mostrar | Editor: gallery |
| `editor/gallery/gallery.grid.show.all` | All | Todas | Editor: gallery |
| `editor/gallery/gallery.grid.size` | Preview size | Tamaño de las miniaturas | Editor: gallery |
| `editor/gallery/gallery.grid.size.small` | Small previews | Miniaturas pequeñas | Editor: gallery |
| `editor/gallery/gallery.grid.size.medium` | Medium previews | Miniaturas medianas | Editor: gallery |
| `editor/gallery/gallery.grid.size.large` | Large previews | Miniaturas grandes | Editor: gallery |
| `editor/gallery/gallery.grid.clear` | Clear selection | Quitar selección | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/gallery/gallery.grid.all` | All photos | Todas las fotos | [Editor: batch/crop](shots/es/editor-batch-crop.webp) |
| `editor/gallery/gallery.grid.selected` | Selected photos | Fotos seleccionadas | Editor: gallery |
| `editor/gallery/gallery.grid.open` | Open | Abierta | Editor: gallery |
| `editor/gallery/gallery.single.back.all` | All Photos | Todas las fotos | [Editor: batch/crop](shots/es/editor-batch-crop.webp) |
| `editor/gallery/gallery.single.back.all.tooltip` | Back to all photos (Esc) | Volver a todas las fotos (Esc) | Editor: gallery |
| `editor/gallery/gallery.single.back.selected` | Selected Photos | Fotos seleccionadas | Editor: gallery |
| `editor/gallery/gallery.single.stored` | Stored image | Imagen guardada | Editor: gallery |
| `editor/gallery/gallery.single.select` | Select | Seleccionar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.single.select.tooltip` | Tick this photo | Marcar esta foto | Editor: gallery |
| `editor/gallery/gallery.single.selected` | Selected | Seleccionada | [Editor: batch/ai-rename](shots/es/editor-batch-ai-rename.webp) |
| `editor/gallery/gallery.single.selected.tooltip` | Untick this photo | Desmarcar esta foto | Editor: gallery |
| `editor/gallery/gallery.single.openInEditor` | Open in Editor | Abrir en el editor | Editor: gallery |
| `editor/gallery/gallery.single.previous.tooltip` | Previous (←) | Anterior (←) | Editor: gallery |
| `editor/gallery/gallery.single.next.tooltip` | Next (→) | Siguiente (→) | Editor: gallery |
| `editor/gallery/gallery.single.filmstrip` | Photos | Fotos | Editor: gallery |
| `editor/gallery/gallery.single.filmstrip.hide` | Hide filmstrip | Ocultar tira de fotos | Editor: gallery |
| `editor/gallery/gallery.single.filmstrip.show` | Show filmstrip | Mostrar tira de fotos | Editor: gallery |
| `editor/gallery/gallery.single.filmstrip.show.tooltip` | Show the filmstrip | Mostrar la tira de fotos | Editor: gallery |
| `editor/gallery/gallery.single.zoom` | Zoom | Zoom | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/gallery/gallery.single.zoom.out` | Zoom out | Alejar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.single.zoom.in` | Zoom in | Acercar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/gallery/gallery.single.zoom.fit` | Fit | Ajustar | Editor: gallery |
| `editor/gallery/gallery.look.copy` | Copy look | Copiar estilo | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/gallery/gallery.look.paste` | Paste look to selected… | Pegar estilo en la selección… | Editor: gallery |
| `editor/gallery/gallery.look.paste.tooltip.empty` | Copy a look first | Primero copia un estilo | Editor: gallery |
| `editor/gallery/gallery.look.title` | Paste look | Pegar estilo | Editor: gallery |
| `editor/gallery/gallery.look.kinds` | Paste | Pegar | Editor: gallery |
| `editor/gallery/gallery.look.note.svg` | SVG — kept as a vector | SVG: se conserva como vector | Editor: gallery |
| `editor/gallery/gallery.look.note.failed` | failed | no se pudo pegar | Editor: gallery |
| `editor/gallery/upload.overlay.title` | Drop image to import | Suelta la imagen para importarla | Editor: gallery |
| `editor/gallery/upload.import.title` | Add this image | Agregar esta imagen | [Editor: add an image](shots/es/editor-add-an-image.webp) |
| `editor/gallery/upload.import.preview` | Image to import | Imagen por importar | Editor: gallery |
| `editor/gallery/upload.import.preview.none` | Preview unavailable | Vista previa no disponible | Editor: gallery |
| `editor/gallery/upload.import.layer` | Add to Layer | Agregar como capa | [Editor: add an image](shots/es/editor-add-an-image.webp) |
| `editor/gallery/upload.import.layer.tooltip.noPhoto` | Open an image first | Primero abre una imagen | Editor: gallery |
| `editor/gallery/upload.import.layer.tooltip.logIn` | Log in to use layers | Inicia sesión para usar capas | Editor: gallery |
| `editor/gallery/upload.import.gallery` | Add Image to Gallery | Agregar a la galería | [Editor: add an image](shots/es/editor-add-an-image.webp) |
| `editor/gallery/upload.start.loading` | Loading Image Horse | Cargando Image Horse | Editor: gallery |
| `editor/gallery/upload.start.ready` | Get started | Empezar | Editor: gallery |
| `editor/gallery/upload.resume.title` | Welcome back | Hola de nuevo | Editor: gallery |
| `editor/gallery/upload.resume.continue` | Resume editing | Seguir editando | Editor: gallery |
| `editor/gallery/upload.resume.fresh` | Start fresh | Empezar de cero | [Editor: settings/connections](shots/es/editor-settings-connections.webp) |
| `editor/gallery/upload.svg.code` | SVG code | Código SVG | Editor: gallery |
| `editor/gallery/upload.ai.model` | Model | Modelo | Editor: gallery |
| `editor/gallery/upload.ai.prompt` | Prompt | Descripción | Editor: gallery |
| `editor/gallery/upload.ai.references` | Reference Images | Imágenes de referencia | Editor: gallery |
| `editor/gallery/upload.ai.references.add` | Add a reference image | Agregar una imagen de referencia | Editor: gallery |
| `editor/gallery/upload.ai.ratio` | Aspect Ratio | Proporción | [Editor: edit/crop](shots/es/editor-edit-crop.webp) |
| `editor/gallery/upload.ai.sending` | Sending your prompt… | Enviando tu descripción… | Editor: gallery |
| `editor/gallery/upload.ai.generate` | Generate Image | Generar imagen | Editor: gallery |
| `editor/gallery/upload.ai.generate.busy` | Generating… | Generando… | Editor: gallery |
| `editor/gallery/mobile.header.subtitle` | Mobile — upload & view | Móvil: subir y ver | [Editor: settings](shots/es/phone-settings.webp) |
| `editor/gallery/mobile.header.settings.tooltip` | Theme and motion | Tema y movimiento | [Editor: settings](shots/es/phone-settings.webp) |
| `editor/gallery/mobile.add` | Add Images | Agregar imágenes | [Editor: settings](shots/es/phone-settings.webp) |
| `editor/gallery/mobile.photo.download` | Download image | Descargar imagen | [Editor: one photo](shots/es/phone-one-photo.webp) |
| `editor/gallery/mobile.photo.delete` | Delete image | Eliminar imagen | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/gallery/notice.compact.title` | Compact version | Versión compacta | Editor: gallery |
| `editor/gallery/notice.compact.confirm` | Continue | Continuar | Editor: gallery |
| `editor/gallery/notice.mobile.title` | Mobile version | Versión móvil | [Editor: notice](shots/es/phone-notice.webp) |
| `editor/gallery/notice.mobile.confirm` | Got it | Entendido | [Editor: notice](shots/es/phone-notice.webp) |
| `editor/gallery/celebration.stat.releases` | releases | versiones | Editor: gallery |
| `editor/gallery/celebration.stat.allTime` | all-time | en total | Editor: gallery |
| `editor/gallery/celebration.stat.thisMonth` | this month | este mes | Editor: gallery |
| `editor/gallery/celebration.close` | Keep shipping | A seguir creando | Editor: gallery |
| `editor/commands/commands.mode.textBackground` | Background | Fondo | [Editor: create/pen](shots/es/editor-create-pen.webp) |
| `editor/commands/commands.mode.backgroundRemoval` | Background Removal | Quitar fondo | [Editor: enhance/ai](shots/es/editor-enhance-ai.webp) |
| `editor/commands/commands.mode.objectRemoval` | Object Removal | Quitar objeto | [Editor: enhance/ai](shots/es/editor-enhance-ai.webp) |
| `editor/commands/commands.module.paint` | Paint | Pintar | Editor: tool names and the command palette |
| `editor/commands/commands.module.adjust` | Adjust | Ajustar | Editor: tool names and the command palette |
| `editor/commands/commands.toolbar.options` | Tool options | Opciones de la herramienta | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.toolbar.close` | Close Tools | Cerrar Herramientas | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.toolbar.groups` | Select tool group | Elegir grupo de herramientas | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.toolbar.scrollMore` | Scroll for more | Desplázate para ver más | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/commands/commands.toolbar.histogram` | Histogram | Histograma | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/commands/commands.masterBar.name` | Master bar | Barra principal | [Editor: settings](shots/es/phone-settings.webp) |
| `editor/commands/commands.palette.title` | Command Palette | Paleta de comandos | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/commands/commands.palette.search` | Search commands | Buscar comandos | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.palette.groups` | Command groups | Grupos de comandos | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.palette.all` | All | Todo | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/commands/commands.palette.tools` | Tools | Herramientas | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.palette.settings` | Settings | Configuración | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.palette.actions` | Actions | Acciones | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.palette.goTo` | Go to | Ir a | Editor: tool names and the command palette |
| `editor/commands/commands.palette.mostUsed` | Most used | Más usados | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.command.openSettings` | Open Settings | Abrir configuración | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/commands/commands.command.security` | Security & EXIF | Seguridad y EXIF | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.command.sync` | Sync Settings | Sincronizar configuración | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.command.shared` | Shared Links | Enlaces compartidos | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/commands/commands.command.beta` | Beta Features | Funciones beta | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/commands/commands.command.plugins` | Plugins | Complementos | [Editor: settings/aiusage](shots/es/editor-settings-aiusage.webp) |
| `editor/commands/commands.command.rulers.hide` | Hide Rulers | Ocultar reglas | Editor: tool names and the command palette |
| `editor/commands/commands.command.rulers.show` | Show Rulers | Mostrar reglas | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.command.grid.hide` | Hide Grid | Ocultar cuadrícula | Editor: tool names and the command palette |
| `editor/commands/commands.command.grid.show` | Show Grid | Mostrar cuadrícula | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.command.new` | New / Import Photos | Nuevo / Importar fotos | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.command.export` | Export Photo… | Exportar foto… | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.command.openPsd` | Open PSD… | Abrir PSD… | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.command.exportPsd` | Export as PSD | Exportar como PSD | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.command.toggleTools` | Toggle Tools Sidebar | Mostrar u ocultar Herramientas | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.command.toggleGallery` | Toggle Gallery | Mostrar u ocultar la galería | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.command.toggleHistory` | Toggle Edit History | Mostrar u ocultar el historial | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.command.copyLink` | Copy link to this view | Copiar enlace a esta vista | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.command.goto` | Go to route… | Ir a una ruta… | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.command.shortcuts` | Keyboard Shortcuts | Atajos de teclado | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.command.currentImage` | Current image info | Datos de la imagen actual | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.shortcuts.title` | Keyboard Shortcuts | Atajos de teclado | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.shortcuts.groups` | Tool groups (bare keys) | Grupos de herramientas (una sola tecla) | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.nav` | Navigation | Navegación | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.nav.pan` | Hold to Pan (drag image) | Mantener presionada para mover la vista (arrastra la imagen) | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.nav.previousPhoto` | Previous Photo | Foto anterior | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.shortcuts.nav.nextPhoto` | Next Photo | Foto siguiente | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.shortcuts.panels` | Panels | Paneles | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.panels.commandPalette` | Command Palette | Paleta de comandos | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/commands/commands.shortcuts.panels.toggleNew` | Toggle New | Abrir o cerrar Nuevo | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.panels.toggleTools` | Toggle Tools | Mostrar u ocultar Herramientas | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.shortcuts.panels.toggleGallery` | Toggle Gallery | Mostrar u ocultar la galería | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.shortcuts.panels.toggleReview` | Toggle Review | Mostrar u ocultar Revisar | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.panels.compare` | Toggle A/B Compare | Activar o desactivar Comparar A/B | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.panels.voiceCommand` | Voice Command | Comando de voz | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.panels.help` | Toggle This Modal | Abrir o cerrar esta ventana | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.edit` | Edit | Editar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.shortcuts.edit.undo` | Undo | Deshacer | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.shortcuts.edit.redo` | Redo | Rehacer | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.shortcuts.edit.copySelection` | Copy Selection / Canvas | Copiar selección / lienzo | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.edit.copyToClipboard` | Copy to Clipboard | Copiar al portapapeles | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/commands/commands.shortcuts.edit.deleteAllImages` | Delete All Images | Eliminar todas las imágenes | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.shortcuts.edit.copyLook` | Copy Look | Copiar estilo | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.edit.pasteLookToSelected` | Paste Look to Selected | Pegar estilo en la selección | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.edit.saveProjectAs` | Save Project As… | Guardar proyecto como… | [Editor: command palette](shots/es/editor-command-palette.webp) |
| `editor/commands/commands.shortcuts.layers` | Layers | Capas | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/commands/commands.shortcuts.layers.toggleMoveLayer` | Toggle Move Layer | Activar o desactivar Mover capa | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.layers.newLayerViaCopy` | New Layer via Copy | Copiar a capa nueva | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/commands/commands.shortcuts.layers.newLayerViaCut` | New Layer via Cut | Cortar a capa nueva | [Editor: canvas menu](shots/es/editor-canvas-menu.webp) |
| `editor/commands/commands.shortcuts.layers.layerToFront` | Layer to Front | Traer capa al frente | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.layers.layerToBack` | Layer to Back | Enviar capa al fondo | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.shapes` | Shapes (selected shape) | Formas (la seleccionada) | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.shapes.selectObjects` | Select Objects | Seleccionar objetos | [Editor: create/select-objects](shots/es/editor-create-select-objects.webp) |
| `editor/commands/commands.shortcuts.shapes.bringShapeForward` | Bring Shape Forward | Traer forma hacia adelante | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.shapes.sendShapeBackward` | Send Shape Backward | Enviar forma hacia atrás | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.shapes.bringShapeToFront` | Bring Shape to Front | Traer forma al frente | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.shapes.sendShapeToBack` | Send Shape to Back | Enviar forma al fondo | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.transform` | Transform | Transformar | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/commands/commands.shortcuts.transform.flipHorizontal` | Flip Horizontal | Voltear horizontalmente | [Editor: edit/transform](shots/es/editor-edit-transform.webp) |
| `editor/commands/commands.shortcuts.transform.flipVertical` | Flip Vertical | Voltear verticalmente | [Editor: edit/transform](shots/es/editor-edit-transform.webp) |
| `editor/commands/commands.shortcuts.transform.openSettings` | Open Settings | Abrir configuración | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/commands/commands.shortcuts.brushSize.decreaseBrushSize` | Decrease Brush Size | Reducir el pincel | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.brushSize.increaseBrushSize` | Increase Brush Size | Agrandar el pincel | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.clone` | Stamps (Clone) | Tampón de clonar | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/commands/commands.shortcuts.clone.setSourcePoint` | Set Source Point | Fijar el punto de origen | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.view` | View | Vista | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.view.zoom` | Zoom In / Out | Acercar / alejar | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.view.zoomIn` | Zoom In | Acercar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.shortcuts.view.zoomOut` | Zoom Out | Alejar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.shortcuts.export` | Export | Exportar | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.shortcuts.export.open` | Open Export | Abrir Exportar | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.export.all` | Export all images (ZIP) | Exportar todas las imágenes (ZIP) | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.dev` | Dev Tools | Herramientas de desarrollo | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.dev.celebration` | Shipping celebration | Celebrar las novedades | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.key.space` | Space | Espacio | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.key.click` | Click | Clic | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.key.scroll` | Scroll | Rueda | [Editor: color picker](shots/es/editor-color-picker.webp) |
| `editor/commands/commands.shortcuts.key.shift` | Shift | Mayús | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.key.enter` | Enter | Intro | Editor: tool names and the command palette |
| `editor/commands/commands.shortcuts.key.esc` | Esc | Esc | [Editor: settings/appearance](shots/es/editor-settings-appearance.webp) |
| `editor/commands/commands.shortcuts.key.delete` | Delete | Supr | [Editor: shortcuts](shots/es/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.key.backspace` | Backspace | Retroceso | Editor: tool names and the command palette |
| `editor/commands/commands.voice.button` | Voice | Voz | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.voice.listening` | Listening… click to stop | Escuchando… haz clic para detener | Editor: tool names and the command palette |
| `editor/commands/commands.ui.working` | Working… | Procesando… | Editor: tool names and the command palette |
| `editor/commands/commands.ui.saved` | Saved | Guardado | Editor: tool names and the command palette |
| `editor/commands/commands.ui.loading` | Loading… | Cargando… | Editor: tool names and the command palette |
| `editor/commands/commands.ui.spinner` | Loading | Cargando | Editor: tool names and the command palette |
| `editor/commands/commands.ui.changed` | Changed on this photo | Con cambios en esta foto | Editor: tool names and the command palette |
| `editor/commands/commands.ui.mode` | Mode | Modo | Editor: tool names and the command palette |
| `editor/commands/commands.ui.pro` | Pro feature | Función Pro | [Editor: enhance/ai](shots/es/editor-enhance-ai.webp) |
| `editor/commands/commands.ui.beta` | Beta | Beta | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.ui.image.loading` | Loading image preview | Cargando vista previa de la imagen | Editor: tool names and the command palette |
| `editor/commands/commands.ui.row.selected` | , selected | , selección actual | Editor: tool names and the command palette |
| `editor/commands/commands.ui.row.forward` | Bring forward | Traer hacia adelante | Editor: tool names and the command palette |
| `editor/commands/commands.ui.row.backward` | Send backward | Enviar hacia atrás | Editor: tool names and the command palette |
| `editor/commands/commands.ui.row.duplicate` | Duplicate | Duplicar | Editor: tool names and the command palette |
| `editor/commands/commands.ui.row.delete` | Delete | Eliminar | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/commands/commands.ui.quota.title` | Storage | Almacenamiento | Editor: tool names and the command palette |
| `editor/commands/commands.ui.toasts` | Notifications | Notificaciones | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/commands/commands.ui.toasts.close` | Close toast | Cerrar notificación | Editor: tool names and the command palette |
| `editor/files/files.psd.mode.bitmap` | bitmap | mapa de bits | Editor: files, sync and storage |
| `editor/files/files.psd.mode.grayscale` | grayscale | escala de grises | Editor: files, sync and storage |
| `editor/files/files.psd.mode.indexed` | indexed color | color indexado | Editor: files, sync and storage |
| `editor/files/files.psd.mode.cmyk` | CMYK | CMYK | Editor: files, sync and storage |
| `editor/files/files.psd.mode.multichannel` | multichannel | multicanal | Editor: files, sync and storage |
| `editor/files/files.psd.mode.duotone` | duotone | duotono | Editor: files, sync and storage |
| `editor/files/files.psd.mode.lab` | Lab | Lab | Editor: files, sync and storage |
| `editor/files/files.psd.mode.notRgb` | not RGB | distinto de RGB | Editor: files, sync and storage |
| `editor/files/files.psd.style.dropShadow` | Drop Shadow | Sombra paralela | Editor: files, sync and storage |
| `editor/files/files.psd.style.innerShadow` | Inner Shadow | Sombra interior | Editor: files, sync and storage |
| `editor/files/files.psd.style.outerGlow` | Outer Glow | Resplandor exterior | Editor: files, sync and storage |
| `editor/files/files.psd.style.innerGlow` | Inner Glow | Resplandor interior | Editor: files, sync and storage |
| `editor/files/files.psd.style.bevel` | Bevel & Emboss | Bisel y relieve | Editor: files, sync and storage |
| `editor/files/files.psd.style.satin` | Satin | Satinado | Editor: files, sync and storage |
| `editor/files/files.psd.style.stroke` | Stroke | Trazo | [Editor: create/shapes](shots/es/editor-create-shapes.webp) |
| `editor/files/files.psd.style.gradientOverlay` | Gradient Overlay | Superposición de degradado | Editor: files, sync and storage |
| `editor/files/files.psd.style.patternOverlay` | Pattern Overlay | Superposición de motivo | Editor: files, sync and storage |
| `editor/files/files.psd.style.colorOverlay` | Color Overlay | Superposición de color | [Editor: edit/resize-layer](shots/es/editor-edit-resize-layer.webp) |
| `editor/files/files.psd.style.colorOverlayGroup` | Color Overlay on a group | Superposición de color en un grupo | Editor: files, sync and storage |
| `editor/files/files.project.pickerType` | Image Horse project | Proyecto de Image Horse | [Editor: settings/export](shots/es/editor-settings-export.webp) |
| `editor/files/files.recipe.article` | Article image | Imagen de artículo | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/files/files.recipe.product` | Product photo | Foto de producto | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/files/files.recipe.social` | Social card | Tarjeta para redes | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/files/files.recipe.web` | Web 1600 | Web de 1600 | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/files/files.recipe.email` | Email small | Correo ligero | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/files/files.recipe.term.format` | Format | Formato | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/files/files.recipe.term.crop` | Crop | Recorte | Editor: files, sync and storage |
| `editor/files/files.recipe.term.quality` | Quality | Calidad | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/files/files.format.jpeg` | Small · no transparency | Ligero · sin transparencia | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/files/files.format.png` | Lossless · transparency | Sin pérdida · transparencia | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/files/files.format.webp` | Small · transparency | Ligero · transparencia | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/files/files.format.avif` | Smallest · modern | El más ligero · moderno | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/files/files.boot.loading` | Loading your workspace… | Cargando tu espacio de trabajo… | Editor: files, sync and storage |
| `editor/files/files.loadingImage` | Loading image | Cargando imagen | Editor: files, sync and storage |
| `editor/files/files.idle.title` | Paused to save power | En pausa para ahorrar energía | Editor: files, sync and storage |
| `editor/files/files.otherTab.title` | Use Image Horse here? | ¿Usar Image Horse aquí? | Editor: files, sync and storage |
| `editor/files/files.otherTab.useHere` | Use here | Usar aquí | Editor: files, sync and storage |
| `editor/files/files.update.no` | No | Ahora no | Editor: files, sync and storage |
| `editor/files/files.update.yes` | Yes | Sí | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.tile.alt` | Photo preview | Vista previa de la foto | Editor: files, sync and storage |
| `editor/files/files.status.hint.undo` | undo | deshacer | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/files/files.status.hint.redo` | redo | rehacer | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/files/files.status.hint.pan.keys` | H or Space | H o Espacio | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/files/files.status.hint.pan` | pan | mover la vista | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/files/files.status.hint.photos` | photos | fotos | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/files/files.status.hint.zoom` | zoom | acercar o alejar | Editor: files, sync and storage |
| `editor/files/files.status.hint.share.keys` | Alt+, → copy link | Alt+, → copiar enlace | Editor: files, sync and storage |
| `editor/files/files.status.hint.share` | share this view | compartir esta vista | Editor: files, sync and storage |
| `editor/files/files.status.hint.shortcuts` | shortcuts | atajos | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/files/files.status.hint.commands` | commands | comandos | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/files/files.status.saveFailed` | Couldn’t save changes | No se pudieron guardar los cambios | Editor: files, sync and storage |
| `editor/files/files.status.syncRetry` | Retry | Intentar de nuevo | Editor: files, sync and storage |
| `editor/files/files.status.loading` | Loading | Cargando | Editor: files, sync and storage |
| `editor/files/files.status.loading.title` | Loading… | Cargando… | Editor: files, sync and storage |
| `editor/files/files.status.size` | Size of the saved file | Tamaño del archivo guardado | [Editor: enhance/adjustments](shots/es/editor-enhance-adjustments.webp) |
| `editor/files/files.share.heading` | Shared image | Imagen compartida | Editor: files, sync and storage |
| `editor/files/files.share.loading` | Loading shared image | Cargando imagen compartida | Editor: files, sync and storage |
| `editor/files/files.share.openEditor` | Open the editor | Abrir el editor | Editor: files, sync and storage |
| `editor/files/files.share.download` | Download | Descargar | Editor: files, sync and storage |
| `editor/files/files.share.copyLink` | Copy link | Copiar enlace | Editor: files, sync and storage |
| `editor/files/files.share.retry` | Try again | Intentar de nuevo | Editor: files, sync and storage |
| `editor/files/files.device.androidPhone` | Android phone | Teléfono Android | Editor: files, sync and storage |
| `editor/files/files.device.androidTablet` | Android tablet | Tableta Android | Editor: files, sync and storage |
| `editor/files/files.device.phone` | Phone | Teléfono | Editor: files, sync and storage |
| `editor/files/files.device.computer` | Computer | Computadora | Editor: files, sync and storage |
| `editor/files/files.transfer.send.title` | Send to computer | Enviar a la computadora | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.transfer.send.choose` | Choose photos | Elegir fotos | Editor: files, sync and storage |
| `editor/files/files.transfer.send.list` | Photos being sent | Fotos en envío | Editor: files, sync and storage |
| `editor/files/files.transfer.status.waiting` | Waiting | En espera | Editor: files, sync and storage |
| `editor/files/files.transfer.status.sending` | Sending… | Enviando… | Editor: files, sync and storage |
| `editor/files/files.transfer.status.sent` | Sent | Enviada | Editor: files, sync and storage |
| `editor/files/files.transfer.status.failed` | Not sent | No se envió | Editor: files, sync and storage |
| `editor/files/files.transfer.status.canceled` | Canceled | Cancelada | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.title` | Inbox | Bandeja de entrada | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.expiresToday` | Expires today | Vence hoy | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.expired` | Expired, removed soon | Venció; se quitará pronto | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.add` | Add to gallery | Agregar a la galería | [Editor: add an image](shots/es/editor-add-an-image.webp) |
| `editor/files/files.transfer.inbox.adding` | Adding… | Agregando… | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.delete` | Delete | Eliminar | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/files/files.transfer.inbox.addAll` | Add all | Agregar todas | Editor: files, sync and storage |
| `editor/files/files.pair.title` | Pair a phone | Vincular un teléfono | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.pair.button.connected` | Paired with a phone | Vinculado con un teléfono | Editor: files, sync and storage |
| `editor/files/files.pair.button.paired` | Paired | Vinculado | Editor: files, sync and storage |
| `editor/files/files.pair.copyLink` | Copy link | Copiar enlace | Editor: files, sync and storage |
| `editor/files/files.pair.newCode` | New code | Código nuevo | Editor: files, sync and storage |
| `editor/files/files.pair.disconnect` | Disconnect | Desconectar | Editor: files, sync and storage |
| `editor/files/files.pair.connected` | Connected | Conectado | Editor: files, sync and storage |
| `editor/files/files.pair.cannotStart.title` | Pairing couldn't start | No se pudo empezar a vincular | Editor: files, sync and storage |
| `editor/files/files.pair.computer.starting` | Making a code… | Creando un código… | Editor: files, sync and storage |
| `editor/files/files.pair.computer.expired.title` | This code expired | Este código venció | Editor: files, sync and storage |
| `editor/files/files.pair.computer.disconnected` | The phone disconnected | El teléfono se desconectó | Editor: files, sync and storage |
| `editor/files/files.pair.phone.title` | Pair with your computer | Vincular con tu computadora | Editor: files, sync and storage |
| `editor/files/files.pair.phone.close` | Close pairing | Cerrar Vincular | Editor: files, sync and storage |
| `editor/files/files.pair.phone.connecting` | Pairing with computer… | Vinculando con la computadora… | Editor: files, sync and storage |
| `editor/files/files.pair.phone.send` | Send photos to computer | Enviar fotos a la computadora | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.pair.send` | Send to phone | Enviar al teléfono | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.pair.decline` | Decline | Rechazar | Editor: files, sync and storage |
| `editor/files/files.pair.accept` | Accept | Aceptar | [Editor: color picker](shots/es/editor-color-picker.webp) |
| `editor/files/files.pair.done` | Done | Listo | Editor: files, sync and storage |
| `editor/files/files.pair.canceled` | Canceled | Se canceló | Editor: files, sync and storage |
| `editor/files/files.pair.disconnected` | Disconnected | Desconectado | Editor: files, sync and storage |
| `editor/files/files.pair.peer.phone` | Your phone | Tu teléfono | Editor: files, sync and storage |
| `editor/files/files.pair.peer.computer` | Your computer | Tu computadora | Editor: files, sync and storage |
| `editor/files/files.pair.in.nothing` | Nothing was added | No se agregó nada | Editor: files, sync and storage |
| `editor/files/files.pair.out.sending.phone` | Sending to your phone | Enviando a tu teléfono | Editor: files, sync and storage |
| `editor/files/files.pair.out.sending.computer` | Sending to your computer | Enviando a tu computadora | Editor: files, sync and storage |
| `editor/files/files.pair.out.canceled.phone` | Your phone canceled | Se canceló en tu teléfono | Editor: files, sync and storage |
| `editor/files/files.pair.out.canceled.computer` | Your computer canceled | Se canceló en tu computadora | Editor: files, sync and storage |
| `editor/files/files.pair.reason.empty` | empty | el archivo está vacío | Editor: files, sync and storage |
| `editor/files/files.beta.connections.label` | MCP Connections preview | Vista previa de Conexiones MCP | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.beta.trash.label` | Trash for share links | Papelera para enlaces compartidos | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.beta.pair.label` | Pair a phone | Vincular un teléfono | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.beta.smartBrush.label` | Smart Brush | Pincel inteligente | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.beta.pageSpeed.label` | PageSpeed budget | Límite de PageSpeed | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.beta.branches.label` | Keep the steps you undo | Conservar los pasos que deshaces | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.look.adjustments` | Adjustments | Ajustes | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/files/files.look.preset` | Preset | Preajuste | Editor: files, sync and storage |
| `editor/files/files.look.levels` | Levels | Niveles | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/files/files.ai.failed` | AI job failed | La tarea de IA falló | Editor: files, sync and storage |
| `editor/files/files.ai.generationFailed` | Generation failed | No se pudo generar la imagen | Editor: files, sync and storage |
| `editor/files/files.tier.anonymous` | anonymous | sin cuenta | Editor: files, sync and storage |
| `editor/files/files.tier.free` | free | gratis | Editor: files, sync and storage |
| `editor/files/files.tier.price` | $10/mo | US$10/mes | Editor: files, sync and storage |
| `editor/files/files.switch.currentPhoto` | current photo | foto actual | Editor: files, sync and storage |
| `editor/voice/voice.title` | Voice | Voz | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/voice/voice.close` | Close voice | Cerrar la voz | [Editor: settings/appearance](shots/es/editor-settings-appearance.webp) |
| `editor/voice/voice.close.title` | Close (Esc) | Cerrar (Esc) | [Editor: settings/appearance](shots/es/editor-settings-appearance.webp) |
| `editor/voice/voice.starting` | Starting the microphone… | Iniciando el micrófono… | Editor: voice |
| `editor/voice/voice.listening` | Listening… say a command | Escuchando… di un comando | Editor: voice |
| `editor/voice/voice.confirm.spoken` | Say yes or press Enter | Di sí o presiona Intro | Editor: voice |
| `editor/voice/voice.cancelled` | Cancelled | Cancelado | Editor: voice |
| `editor/voice/voice.yes` | yes | sí | Editor: voice |
| `editor/voice/voice.editWords` | Edit the words | Editar las palabras | Editor: voice |
| `editor/voice/voice.stop` | Stop | Detener | Editor: voice |
| `editor/voice/voice.field.label` | Voice command words | Palabras del comando de voz | Editor: voice |
| `editor/voice/voice.run` | Run | Hacer | Editor: voice |
| `editor/voice/voice.miss` | Didn't match a command | No coincide con ningún comando | Editor: voice |
| `editor/voice/voice.miss.side` | Wide or tall? Pick one | ¿De ancho o de alto? Elige uno | Editor: voice |
| `editor/voice/voice.repeat.nothing` | Nothing to repeat | No hay nada que repetir | Editor: voice |
| `editor/voice/voice.log.negated` | negated | negado | Editor: voice |
| `editor/voice/voice.log.two` | two commands heard | se oyeron dos comandos | Editor: voice |
| `editor/voice/voice.log.none` | no match | ningún comando | Editor: voice |
| `editor/voice/voice.log.number` | unconfirmed number | número sin confirmar | Editor: voice |
| `editor/voice/voice.value.brushSize` | Brush size | Tamaño del pincel | [Editor: create/blur-brush](shots/es/editor-create-blur-brush.webp) |
| `editor/voice/voice.value.eraserSize` | Eraser size | Tamaño del borrador | [Editor: create/eraser](shots/es/editor-create-eraser.webp) |
| `editor/voice/voice.value.opacity` | Opacity | Opacidad | [Editor: create/brush](shots/es/editor-create-brush.webp) |
| `editor/voice/voice.value.brushOpacity` | Brush opacity | Opacidad del pincel | Editor: voice |
| `editor/voice/voice.value.eraserOpacity` | Eraser opacity | Opacidad del borrador | Editor: voice |
| `editor/voice/voice.value.hardness` | Hardness | Dureza | [Editor: create/brush](shots/es/editor-create-brush.webp) |
| `editor/voice/voice.value.brushHardness` | Brush hardness | Dureza del pincel | Editor: voice |
| `editor/voice/voice.value.eraserHardness` | Eraser hardness | Dureza del borrador | Editor: voice |
| `editor/voice/voice.pick.any` | Pick a brush first | Elige primero un pincel | Editor: voice |
| `editor/voice/voice.rotate.left` | Rotate left | Gira a la izquierda | Editor: voice |
| `editor/voice/voice.rotate.right` | Rotate right | Gira a la derecha | Editor: voice |
| `editor/voice/voice.rotate.half` | Rotate 180° | Gira 180° | Editor: voice |
| `editor/voice/voice.flip.h` | Flip horizontal | Voltea en horizontal | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.flip.v` | Flip vertical | Voltea en vertical | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.flip` | Flip | Voltear | Editor: voice |
| `editor/voice/voice.noun.text` | text | texto | Editor: voice |
| `editor/voice/voice.noun.shape` | shape | forma | Editor: voice |
| `editor/voice/voice.noun.any` | shape or text | forma ni texto | Editor: voice |
| `editor/voice/voice.edit.nonePicked` | Nothing is selected | No hay nada seleccionado | Editor: voice |
| `editor/voice/voice.edit.noTurn` | That one can't be turned | Esa no se puede girar | Editor: voice |
| `editor/voice/voice.edit.unchanged` | Nothing changed | No cambió nada | Editor: voice |
| `editor/voice/voice.edit.atBack` | It's already at the back | Ya está al fondo | Editor: voice |
| `editor/voice/voice.edit.noMove` | It didn't move | No se movió | Editor: voice |
| `editor/voice/voice.edit.already` | It's already there | Ya está ahí | Editor: voice |
| `editor/voice/voice.edit.noDelete` | Nothing was deleted | No se borró nada | Editor: voice |
| `editor/voice/voice.edit.noCopy` | Nothing was copied | No se copió nada | Editor: voice |
| `editor/voice/voice.layer.noneOn` | No layer is on | No hay ninguna capa activa | Editor: voice |
| `editor/voice/voice.layer.only` | It's the only layer | Es la única capa | Editor: voice |
| `editor/voice/voice.layer.noneBelow` | There's no layer below | No hay ninguna capa debajo | Editor: voice |
| `editor/voice/voice.help.title` | What you can say | Qué puedes decir | [Editor: settings/appearance](shots/es/editor-settings-appearance.webp) |
| `editor/voice/voice.help.or` | or | o | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.help.recent` | Recently heard | Lo último que se oyó | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.help.copy` | Copy | Copiar | [Editor: select/color-range](shots/es/editor-select-color-range.webp) |
| `editor/voice/voice.help.diagnostics.copy` | Copy diagnostics | Copiar diagnóstico | Editor: voice |
| `editor/voice/voice.help.draw` | Draw and edit | Dibujar y editar | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.help.photo` | The whole photo | Toda la foto | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.help.size` | Crop, resize and export | Recortar, cambiar tamaño y exportar | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.help.layers` | Layers | Capas | [Editor: edit/canvas-size](shots/es/editor-edit-canvas-size.webp) |
| `editor/voice/voice.help.navigate` | Find your way | Moverse por el editor | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.help.canvas` | The canvas | El lienzo | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.help.brush` | Brush | Pincel | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/voice/voice.help.eraser` | Eraser | Borrador | [Editor: create/arrow](shots/es/editor-create-arrow.webp) |
| `editor/voice/voice.help.again` | Once more | Una vez más | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.arrow` | Left, right, up or down | Izquierda, derecha, arriba o abajo | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.drawOutline` | No fill, only the edge | Sin relleno, solo el contorno | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.recolor` | Recolor it | Cambia el color | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.outline` | The line around it | La línea de alrededor | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.fill` | The inside | El interior | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.scale` | Resize it | Cambia el tamaño | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.turn` | Turn it | La gira | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.move` | Nudge it | La mueve un poco | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.place` | Place it on the photo | La coloca en la foto | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.duplicate` | A copy beside it | Una copia al lado | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.select` | Choose what “it” is | Elige con qué trabajas | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.join` | Join them with “and” | Únelos con “y” | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.more` | Contrast or saturation | Contraste o saturación | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.by` | Exactly that far | Exactamente esa cantidad | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.tones` | Dark or light tones only | Solo los tonos oscuros o claros | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.sharpen` | The whole photo | Toda la foto | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.gray` | Takes the color out | Quita el color | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.auto` | Auto, from Adjustments | Automático, de Ajustes | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.preset` | Any preset, by name | Cualquier preajuste, por su nombre | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.cropBox` | Crop to the box you drew | Recorta al recuadro que dibujaste | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.resizeSide` | The other side follows | El otro lado se ajusta solo | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.resizeBy` | By how much | Cuánto cambia | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.sizeJoin` | Both, in order | Los dos, en orden | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.exportAfter` | Edit, then open Export | Edita y luego abre Exportar | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.layerHide` | Hide or show | Ocultar o mostrar | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.layerPick` | Change which layer is on | Cambia la capa activa | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.layerMove` | Restack or combine | Reordenar o combinar | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.layerDelete` | Asks first | Pregunta antes | [Editor: batch/stripinfo](shots/es/editor-batch-stripinfo.webp) |
| `editor/voice/voice.does.zoom` | Any zoom, 10 to 1000 % | Cualquier zoom, de 10 a 1000 % | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.eraserOpacity` | How strongly it erases | Con qué fuerza borra | [Editor: voice help](shots/es/editor-voice-help.webp) |

## The website's home page (238)

| Line | English | Spanish | Where |
| --- | --- | --- | --- |
| `site/home/of` | {n} of {total} | {n} de {total} | Website: home |
| `site/home/play` | Play | Reproducir | Website: home |
| `site/home/pause` | Pause | Pausar | [Website: /](shots/es/site-home.webp) |
| `site/home/hero.eyebrow` | Browser-based image annotation and photo editing | Anota imágenes y edita fotos en el navegador | [Website: /](shots/es/site-home.webp) |
| `site/home/hero.circle` | Circle it. | Rodéalo. | [Website: /](shots/es/site-home.webp) |
| `site/home/hero.crop` | Crop it. | Recórtalo. | [Website: /](shots/es/site-home.webp) |
| `site/home/hero.shrink` | Shrink it. | Redúcelo. | [Website: /](shots/es/site-home.webp) |
| `site/home/hero.send` | Send it. | Envíalo. | [Website: /](shots/es/site-home.webp) |
| `site/home/hero.trust.free` | $0, forever | $0, para siempre | [Website: /](shots/es/site-home.webp) |
| `site/home/hero.trust.signup` | No signup | Sin registro | [Website: /](shots/es/site-home.webp) |
| `site/home/hero.trust.network` | Keeps working if the network drops | Sigue funcionando si se cae la red | [Website: /](shots/es/site-home.webp) |
| `site/home/hero.trust.upload` | No upload to edit | Editas sin subir nada | [Website: /](shots/es/site-home.webp) |
| `site/home/hero.local` | How local editing works | Cómo funciona la edición local | [Website: /](shots/es/site-home.webp) |
| `site/home/hero.loose` | The prints and the note are loose. Drag them. | Las fotos y la nota están sueltas. Arrástralas. | Website: home |
| `site/home/hero.loose.stickers` | The prints, the note, the horse and the barn are loose. Drag them. | Las fotos, la nota, el caballo y el granero están sueltos. Arrástralos. | [Website: /](shots/es/site-home.webp) |
| `site/home/hero.reset` | Put them back | Volver a ponerlos en su lugar | Website: home |
| `site/home/hero.movable` | {name} Movable: drag it, or use the arrow keys. | {name} Se puede mover: arrastra o usa las teclas de flecha. | Website: home |
| `site/home/hero.note` | Point out a problem with an arrow, number the steps in a screenshot or resize a whole set of photos. Edit right in your browser without uploading your images or creating an account. | Señala un problema con una flecha, numera los pasos en una captura de pantalla o cambia el tamaño de toda una serie de fotos. Edita directo en tu navegador, sin subir tus imágenes ni crear una cuenta. | [Website: /](shots/es/site-home.webp) |
| `site/home/print.circle.name` | Print one, Circle it. | Foto uno, Rodéalo. | Website: home |
| `site/home/print.circle.line` | Loop the problem and label it. | Encierra el problema y ponle una etiqueta. | [Website: /](shots/es/site-home.webp) |
| `site/home/print.circle.alt` | A white Fiat 500 parked on a stone street, with a red loop drawn around its windscreen and a yellow label reading Window Repair. | Un Fiat 500 blanco estacionado en una calle de piedra, con un trazo rojo alrededor del parabrisas y una etiqueta amarilla que dice Window Repair. | [Website: /](shots/es/site-home.webp) |
| `site/home/print.crop.name` | Print two, Crop it. | Foto dos, Recórtalo. | Website: home |
| `site/home/print.crop.line` | Drag to the shape you need. | Arrastra hasta la forma que necesitas. | [Website: /](shots/es/site-home.webp) |
| `site/home/print.crop.alt` | Naji, a chestnut horse, with a 4 by 5 crop frame over his head and shoulders. | Naji, un caballo alazán, con un marco de recorte de 4 por 5 sobre la cabeza y los hombros. | [Website: /](shots/es/site-home.webp) |
| `site/home/print.shrink.name` | Print three, Shrink it. | Foto tres, Redúcelo. | Website: home |
| `site/home/print.shrink.line` | 1168 × 784 down to 866 × 570, and 92% lighter. | De 1168 × 784 a 866 × 570, y un 92% más liviana. | [Website: /](shots/es/site-home.webp) |
| `site/home/print.shrink.alt` | A red sports car by the beach, split down the middle between Original and Edited. | Un auto deportivo rojo junto a la playa, dividido por la mitad entre Original y Editada. | [Website: /](shots/es/site-home.webp) |
| `site/home/print.shrink.chip` | −92% · 21 KB | −92% · 21 KB | [Website: /](shots/es/site-home.webp) |
| `site/home/print.note.name` | Sticky note. | Nota adhesiva. | Website: home |
| `site/home/print.horse.name` | Sticker, the Image Horse horse holding a candy cane. | Calcomanía, el caballo de Image Horse con un bastón de caramelo. | Website: home |
| `site/home/print.horse.alt` | A cartoon horse head holding a red and white candy cane in its mouth. | La cabeza de un caballo de caricatura con un bastón de caramelo rojo y blanco en la boca. | Website: home |
| `site/home/print.barn.name` | Sticker, a red barn with Christmas lights and a horse in the doorway. | Calcomanía, un granero rojo con luces de Navidad y un caballo en la puerta. | Website: home |
| `site/home/print.barn.alt` | A red barn with snow on the roof and Christmas lights along the eaves, doors open on a chestnut horse inside. | Un granero rojo con nieve en el techo y luces de Navidad a lo largo del alero; por las puertas abiertas se ve un caballo alazán. | Website: home |
| `site/home/print.winterhorse.name` | Sticker, the Image Horse horse in a blue scarf. | Calcomanía, el caballo de Image Horse con una bufanda azul. | Website: home |
| `site/home/print.winterhorse.alt` | A cartoon horse head in a blue and cream striped scarf, snowflakes in its mane and a carrot in its mouth. | La cabeza de un caballo de caricatura con una bufanda de rayas azules y crema, copos de nieve en la crin y una zanahoria en la boca. | [Website: /](shots/es/site-home.webp) |
| `site/home/print.winterbarn.name` | Sticker, a snowed-in red stable with a horse at the door. | Calcomanía, un establo rojo cubierto de nieve con un caballo en la puerta. | Website: home |
| `site/home/print.winterbarn.alt` | A red stable deep in snow with icicles on the eaves and lamps lit, a horse in a blue scarf looking out over the half door and a small snowman beside it. | Un establo rojo cubierto de nieve, con carámbanos en el alero y los faroles encendidos; un caballo con bufanda azul se asoma por la media puerta, junto a un pequeño muñeco de nieve. | [Website: /](shots/es/site-home.webp) |
| `site/home/send.line` | Export it, or copy a share link. | Expórtalo o copia un enlace para compartir. | [Website: /](shots/es/site-home.webp) |
| `site/home/tag.share` | Share link | Enlace compartido | [Website: /](shots/es/site-home.webp) |
| `site/home/tag.arrows` | Arrows | Flechas | [Website: /](shots/es/site-home.webp) |
| `site/home/tag.pins` | Numbered pins | Marcadores numerados | [Website: /](shots/es/site-home.webp) |
| `site/home/tag.labels` | Text labels | Etiquetas de texto | [Website: /](shots/es/site-home.webp) |
| `site/home/tag.blur` | Blur | Desenfocar | [Website: /](shots/es/site-home.webp) |
| `site/home/tag.bubbles` | Text bubbles | Globos de texto | Website: home |
| `site/home/tag.freehand` | Freehand | A mano alzada | Website: home |
| `site/home/tag.emoji` | Emoji | Emojis | [Website: /features](shots/es/site-features.webp) |
| `site/home/tag.crop` | Crop | Recortar | Website: home |
| `site/home/tag.autoTone` | Auto tone | Tono automático | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/home/tag.eraser` | Magic Eraser | Borrador mágico | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/home/tag.presets` | Presets | Preajustes | [Website: /](shots/es/site-home.webp) |
| `site/home/tag.pixelate` | Pixelate | Pixelar | [Website: /](shots/es/site-home.webp) |
| `site/home/tag.blackBox` | Black box | Caja negra | Website: home |
| `site/home/tag.gps` | Strip GPS | Quitar GPS | Website: home |
| `site/home/tag.batch` | Batch resize | Cambiar tamaño por lote | Website: home |
| `site/home/tag.logo` | Logo stamp | Sello con tu logo | Website: home |
| `site/home/jobs.title` | Made for the jobs in between. | Hecho para las tareas de todos los días. | [Website: /](shots/es/site-home.webp) |
| `site/home/jobs.deck` | Not a darkroom. Not a design suite. Image Horse is for the five-minute picture job that keeps landing on your desk. Here are five, start to finish. | No es un cuarto oscuro. No es una suite de diseño. Image Horse es para esa tarea de cinco minutos con una imagen que siempre termina en tu escritorio. Aquí tienes cinco, de principio a fin. | [Website: /](shots/es/site-home.webp) |
| `site/home/jobs.label` | Five jobs | Cinco tareas | [Website: /](shots/es/site-home.webp) |
| `site/home/jobs.tray` | DEVELOPER | REVELADOR | [Website: /](shots/es/site-home.webp) |
| `site/home/link.annotate` | See annotation tools | Ver las herramientas de anotación | [Website: /](shots/es/site-home.webp) |
| `site/home/link.photo` | See the photo editor | Ver el editor de fotos | Website: home |
| `site/home/link.blur` | See blur and redaction | Ver desenfoque y censura | Website: home |
| `site/home/link.batch` | See the batch editor | Ver el editor por lote | Website: home |
| `site/home/job.steps.who` | Support walkthrough | Guía de soporte | [Website: /](shots/es/site-home.webp) |
| `site/home/job.steps.title` | Number the steps on a screenshot. | Numera los pasos en una captura. | [Website: /](shots/es/site-home.webp) |
| `site/home/job.steps.body` | Drop an arrow on the button to press, a numbered pin on each step and a short label beside it. Blur the email address in the corner, then export it straight into the help article. | Pon una flecha en el botón que hay que presionar, un marcador numerado en cada paso y una etiqueta corta al lado. Desenfoca el correo de la esquina y expórtala directo al artículo de ayuda. | [Website: /](shots/es/site-home.webp) |
| `site/home/job.steps.alt` | The Image Horse editor with three numbered pins on it and the address bar blurred. | El editor de Image Horse con tres marcadores numerados encima y la barra de direcciones desenfocada. | [Website: /](shots/es/site-home.webp) |
| `site/home/job.note.who` | Photo note | Nota en una foto | [Website: /](shots/es/site-home.webp) |
| `site/home/job.note.title` | Say it right on the photo. | Dilo sobre la misma foto. | Website: home |
| `site/home/job.note.body` | Drop a text bubble, pick one of three typefaces and draw straight on the picture. Add an emoji if the moment calls for it. | Agrega un globo de texto, elige una de tres tipografías y dibuja directo sobre la imagen. Suma un emoji si el momento lo pide. | Website: home |
| `site/home/job.note.alt` | Naji, a chestnut horse, under a tree in his pasture, with a text bubble reading Meet Naji!, a red arrow drawn to his face and a heart emoji. | Naji, un caballo alazán, bajo un árbol en su pastizal, con un globo de texto que dice Meet Naji!, una flecha roja dibujada hacia su cara y un emoji de corazón. | Website: home |
| `site/home/job.cleanup.who` | Photo cleanup | Limpieza de una foto | [Website: /](shots/es/site-home.webp) |
| `site/home/job.cleanup.title` | Crop it, brighten it, erase the stray sign. | Recórtala, dale luz y borra el letrero que sobra. | Website: home |
| `site/home/job.cleanup.body` | Crop to the shape you need, press Auto for a starting point, then paint over the bin in the background and the Magic Eraser fills it in from the pixels around it. | Recorta con la forma que necesitas, presiona Auto para tener un punto de partida y pinta sobre el bote de basura del fondo: el Borrador mágico lo rellena con los píxeles de alrededor. | Website: home |
| `site/home/job.cleanup.alt` | A green Porsche under palm trees, split between Original on the left and Edited on the right. | Un Porsche verde bajo unas palmeras, dividido entre Original a la izquierda y Editada a la derecha. | Website: home |
| `site/home/job.cleanup.chip` | Preset: Warm | Preajuste: Cálido | Website: home |
| `site/home/job.redact.who` | Redaction | Censura | [Website: /](shots/es/site-home.webp) |
| `site/home/job.redact.title` | Hide what shouldn’t be seen. | Oculta lo que no debe verse. | Website: home |
| `site/home/job.redact.body` | Blur a face, pixelate a number plate or put a black box over an address. Then keep the camera data, strip it, or drop just the GPS. | Desenfoca una cara, pixela una placa o pon una caja negra sobre una dirección. Luego conserva los datos de cámara, quítalos o elimina solo el GPS. | Website: home |
| `site/home/job.redact.alt` | A grey SUV in a car park, with its number plate covered by a black box and the building behind it blurred. | Una camioneta gris en un estacionamiento, con la placa tapada por una caja negra y el edificio de atrás desenfocado. | Website: home |
| `site/home/job.batch.who` | Batch resize | Cambio de tamaño por lote | [Website: /](shots/es/site-home.webp) |
| `site/home/job.batch.title` | Forty product photos, one pass. | Cuarenta fotos de producto, una pasada. | Website: home |
| `site/home/job.batch.body` | Resize and compress a whole folder at once, crop them all to one shape, stamp your logo on every frame and export to WebP or AVIF for a faster page. | Cambia el tamaño y comprime una carpeta entera a la vez, recorta todas con la misma forma, pon tu logo en cada una y exporta a WebP o AVIF para que la página cargue más rápido. | Website: home |
| `site/home/job.batch.alt` | Six car photos in a grid | Seis fotos de autos en una cuadrícula | Website: home |
| `site/home/job.batch.chip` | 6 photos · one pass | 6 fotos · una pasada | Website: home |
| `site/home/tools.title` | Every tool you’d reach for. None you’d have to learn. | Todas las herramientas que buscas. Nada que aprender. | [Website: /](shots/es/site-home.webp) |
| `site/home/tools.deck` | All of it is free, and with a photo open it keeps working if the network drops. Your edits are kept in this browser between visits; sign in only if you want them on another machine, a share link, or the AI tools. | Todo es gratis y, con una foto abierta, sigue funcionando si se cae la red. Tus ediciones se guardan en este navegador entre visitas; inicia sesión solo si las quieres en otra computadora, un enlace para compartir o las herramientas de IA. | [Website: /](shots/es/site-home.webp) |
| `site/home/tools.label` | {total} tools | {total} herramientas | Website: home |
| `site/home/tool.presets.name` | Presets | Preajustes | [Website: /](shots/es/site-home.webp) |
| `site/home/tool.presets.text` | Twelve looks. Preview one on the photo before you keep it. | Doce estilos. Mira uno en la foto antes de conservarlo. | [Website: /](shots/es/site-home.webp) |
| `site/home/tool.presets.alt` | The editor in a Chrome window, open to Presets: a red Viper split between the original and a Mono preview. | El editor en una ventana de Chrome, abierto en Preajustes: un Viper rojo dividido entre el original y una vista previa de Gris. | [Website: /](shots/es/site-home.webp) |
| `site/home/tool.wand.name` | Magic wand | Varita mágica | [Website: /](shots/es/site-home.webp) |
| `site/home/tool.wand.text` | One click and the selection hugs the edge. Everything you do next stays inside it. | Un clic y la selección se ciñe al borde. Todo lo que hagas después se queda adentro. | Website: home |
| `site/home/tool.wand.alt` | The editor open to Magic Wand, with the sky selected right up to the roof and hood of a white Grand Wagoneer. | El editor abierto en Varita mágica, con el cielo seleccionado justo hasta el techo y el capó de un Grand Wagoneer blanco. | [Website: /](shots/es/site-home.webp) |
| `site/home/tool.brush.name` | Brush | Pincel | [Website: /](shots/es/site-home.webp) |
| `site/home/tool.brush.text` | Paint on the photo. Stroke Stabilizer smooths a shaky hand or a trackpad. | Pinta sobre la foto. El Estabilizador de trazo suaviza el pulso tembloroso o el trazo con trackpad. | Website: home |
| `site/home/tool.brush.alt` | The editor open to Brush, with a red circle and arrow painted around the headlight of a silver Porsche 911. | El editor abierto en Pincel, con un círculo y una flecha rojos pintados alrededor del faro de un Porsche 911 plateado. | [Website: /](shots/es/site-home.webp) |
| `site/home/tool.shapes.name` | Shapes | Formas | [Website: /](shots/es/site-home.webp) |
| `site/home/tool.shapes.text` | Boxes and callouts, with a corner radius and a sloppiness slider. | Recuadros y llamadas, con radio de esquina y un control de irregularidad. | Website: home |
| `site/home/tool.shapes.alt` | The editor open to Shapes, with an orange rounded box around the front of a black Rivian and a circle around its back wheel. | El editor abierto en Formas, con un recuadro naranja redondeado alrededor del frente de un Rivian negro y un círculo alrededor de la rueda trasera. | [Website: /](shots/es/site-home.webp) |
| `site/home/tool.pins.name` | Pins | Marcadores | [Website: /](shots/es/site-home.webp) |
| `site/home/tool.pins.text` | Numbered or lettered pins, one on each step. | Marcadores con números o letras, uno en cada paso. | Website: home |
| `site/home/tool.pins.alt` | The editor open to Pins, with pins 1, 2 and 3 on the headlight, grille and wheel of a blue Buick Envision. | El editor abierto en Marcadores, con los marcadores 1, 2 y 3 en el faro, la parrilla y la rueda de un Buick Envision azul. | [Website: /](shots/es/site-home.webp) |
| `site/home/tool.layers.name` | Layers | Capas | [Website: /](shots/es/site-home.webp) |
| `site/home/tool.layers.text` | Move, resize or mask a layer. Real layers, so you can undo any of it. | Mueve una capa, cambia su tamaño o ponle una máscara. Son capas reales, así que todo se puede deshacer. | Website: home |
| `site/home/tool.layers.alt` | The editor open to Layers, with the words Grand Wagoneer on their own layer over a photo of a black one, and the layer list on the right. | El editor abierto en Capas, con las palabras Grand Wagoneer en su propia capa sobre la foto de uno negro, y la lista de capas a la derecha. | [Website: /](shots/es/site-home.webp) |
| `site/home/tool.resize.name` | Resize & Compress | Tamaño y compresión | [Website: /](shots/es/site-home.webp) |
| `site/home/tool.resize.text` | One click to resize, one to compress, with the image weight shown against Google’s PageSpeed limit. | Un clic para cambiar el tamaño, otro para comprimir, con el peso de la imagen junto al límite de PageSpeed de Google. | Website: home |
| `site/home/tool.resize.alt` | The editor open to Resize and Compress, with a gray Buick Envision scaled to 80 percent and its weight passing Google’s PageSpeed limit. | El editor abierto en Tamaño y compresión, con un Buick Envision gris reducido al 80 por ciento y su peso dentro del límite de PageSpeed de Google. | [Website: /](shots/es/site-home.webp) |
| `site/home/tool.batch.name` | Batch | Lote | [Website: /](shots/es/site-home.webp) |
| `site/home/tool.batch.text` | Resize and compress a whole folder in one pass. | Cambia el tamaño y comprime una carpeta entera de una pasada. | Website: home |
| `site/home/tool.batch.alt` | The editor open to Batch Resize and Compress, with all eight car photos in the run, set to 800 pixels wide and WebP. | El editor abierto en Tamaño y compresión de Lote, con las ocho fotos de autos incluidas, a 800 píxeles de ancho y en WebP. | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.off.cap` | Browser only · No sign-in | Solo el navegador · Sin cuenta | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.off.title` | Your photos stay on your computer. | Tus fotos se quedan en tu computadora. | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.off.lead` | Most online editors upload your picture the moment you open it. Image Horse crops, annotates and exports it inside this tab instead, with no upload and no account. | La mayoría de los editores en línea suben tu imagen en cuanto la abres. Image Horse la recorta, la anota y la exporta dentro de esta pestaña, sin subirla y sin cuenta. | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.off.hint` | Switch on to see what reaches a server. | Actívalo para ver qué llega a un servidor. | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.on.cap` | Online features · Only if you use them | Funciones en línea · Solo si las usas | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.on.title` | You choose what goes online. | Tú decides qué sale a internet. | Website: home |
| `site/home/runs.on.lead` | Everyday edits still run in your browser. The AI tools, sync and share links send images to a server, and only once you sign in and use them. | Las ediciones de todos los días siguen en tu navegador. Las herramientas de IA, la sincronización y los enlaces para compartir envían imágenes a un servidor, y solo cuando inicias sesión y los usas. | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.on.hint` | Switch off for editing that never leaves the tab. | Desactívalo para editar sin salir nunca de la pestaña. | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.switch` | Online features | Funciones en línea | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.switch.off` | Browser only | Solo el navegador | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.switch.on` | Online tools | Herramientas en línea | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.word.on` | ON | SÍ | Website: home |
| `site/home/runs.word.off` | OFF | NO | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.disclaim` | Preview only · Your settings won’t change | Solo una muestra · Tu configuración no cambia | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.filter` | Filter by where it runs | Filtrar por dónde funciona | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.filter.all` | Everything | Todo | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.filter.local` | On your computer | En tu computadora | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.filter.server` | On a server | En un servidor | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.table` | Every operation, and where it runs | Cada operación y dónde funciona | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.tag.local` | In your browser | En tu navegador | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.tag.optional` | Online · optional | En línea · opcional | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.tag.off` | Online · off | En línea · inactivo | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.weight` | \<b>1 MB\</b> is the whole editor to download, smaller than most photos you’ll open in it. After that, your computer does the work. | \<b>1 MB\</b> es todo el editor que se descarga, menos que la mayoría de las fotos que abrirás en él. Después, tu computadora hace el trabajo. | [Website: /](shots/es/site-home.webp) |
| `site/home/runs.voice` | One more, with no sign-in: \<b>Voice commands\</b> (Beta). Your browser sends what you say to its maker to turn it into text. Never a photo, and nothing to us. | Una más, sin iniciar sesión: \<b>Comandos de voz\</b> (Beta). Tu navegador envía lo que dices a la empresa que lo hace para convertirlo en texto. Nunca una foto, y nada a nosotros. | [Website: /](shots/es/site-home.webp) |
| `site/home/op.adjust.op` | Crop, resize, filters, presets | Recorte, tamaño, filtros, preajustes | [Website: /](shots/es/site-home.webp) |
| `site/home/op.adjust.detail` | Your processor does the maths, in the page | Tu procesador hace los cálculos, en la página | [Website: /](shots/es/site-home.webp) |
| `site/home/op.annotate.op` | Arrows, pins, text, blur and redaction | Flechas, marcadores, texto, desenfoque y censura | [Website: /](shots/es/site-home.webp) |
| `site/home/op.annotate.detail` | Real layers, so you can move or undo any of it | Capas reales: puedes mover o deshacer cualquier cosa | [Website: /](shots/es/site-home.webp) |
| `site/home/op.shrink.op` | Shrinking to PNG · JPEG · WebP · AVIF | Reducir a PNG · JPEG · WebP · AVIF | [Website: /](shots/es/site-home.webp) |
| `site/home/op.shrink.detail` | One click to resize, one to compress | Un clic para cambiar el tamaño, otro para comprimir | [Website: /](shots/es/site-home.webp) |
| `site/home/op.history.op` | Your originals and edit history | Tus originales y el historial de edición | [Website: /](shots/es/site-home.webp) |
| `site/home/op.history.detail` | Kept in this browser, undo to 1000 steps | Se guardan en este navegador; deshaz hasta 1000 pasos | [Website: /](shots/es/site-home.webp) |
| `site/home/op.camera.op` | Camera data (location, device) | Datos de cámara (ubicación, dispositivo) | [Website: /](shots/es/site-home.webp) |
| `site/home/op.camera.detail` | Keep it, strip it, or drop just the GPS | Consérvalos, quítalos o elimina solo el GPS | [Website: /](shots/es/site-home.webp) |
| `site/home/op.ai.op` | Remove background, remove object, read text | Quitar fondo, quitar objeto, leer texto | [Website: /](shots/es/site-home.webp) |
| `site/home/op.ai.detail` | AI models that don’t fit in a browser. Sign in first | Modelos de IA que no caben en un navegador. Primero inicia sesión | [Website: /](shots/es/site-home.webp) |
| `site/home/op.sync.op` | Sync and share links | Sincronización y enlaces para compartir | [Website: /](shots/es/site-home.webp) |
| `site/home/op.sync.detail` | Optional. Local editing needs no upload | Opcional. La edición local no necesita subir nada | [Website: /](shots/es/site-home.webp) |
| `site/home/files.title` | Open a layered file, right here. | Abre un archivo con capas, aquí mismo. | [Website: /](shots/es/site-home.webp) |
| `site/home/files.deck` | Drop a .psd, .ora or .ihorse anywhere on this panel. It isn’t uploaded. Hide, reorder and save the layers, then export as PNG, layered PSD or .ora. \<a>More about OpenRaster\</a> | Suelta un .psd, .ora o .ihorse en cualquier parte de este panel. No se sube. Oculta, reordena y guarda las capas, y luego exporta como PNG, PSD con capas u .ora. \<a>Más sobre OpenRaster\</a> | [Website: /](shots/es/site-home.webp) |
| `site/home/files.close` | Close file | Cerrar archivo | Website: home |
| `site/home/files.upload` | Upload file | Subir archivo | [Website: /](shots/es/site-home.webp) |
| `site/home/files.drop.title` | Drop a .psd, .ora or .ihorse file here | Suelta aquí un archivo .psd, .ora o .ihorse | [Website: /](shots/es/site-home.webp) |
| `site/home/files.drop.sub` | The file is opened here, in this tab. | El archivo se abre aquí, en esta pestaña. | [Website: /](shots/es/site-home.webp) |
| `site/home/files.sample` | Open the sample | Abrir la muestra | [Website: /](shots/es/site-home.webp) |
| `site/home/files.preview` | Preview of {file}: {showing} of {total} layers showing. | Vista previa de {file}: capas visibles, {showing} de {total}. | Website: home |
| `site/home/files.layers` | Layers, top first | Capas, de arriba abajo | [Website: /openraster](shots/es/site-openraster.webp) |
| `site/home/files.layers.showing` | Layers, top first · {showing} of {total} showing | Capas, de arriba abajo · {showing} de {total} a la vista | Website: home |
| `site/home/files.layer.hide` | Hide {name} | Ocultar {name} | Website: home |
| `site/home/files.layer.show` | Show {name} | Mostrar {name} | Website: home |
| `site/home/files.layer.up` | Move {name} up | Subir {name} | Website: home |
| `site/home/files.layer.down` | Move {name} down | Bajar {name} | Website: home |
| `site/home/files.export` | Export | Exportar | [Website: /design-system](shots/es/site-design-system.webp) |
| `site/home/files.export.psd` | Layered PSD | PSD con capas | Website: home |
| `site/home/files.note.ora` | .ora is the open layered format shared by Krita, GIMP and MyPaint: a ZIP with one PNG per layer. | .ora es el formato abierto con capas que comparten Krita, GIMP y MyPaint: un ZIP con un PNG por capa. | Website: home |
| `site/home/files.note.ihorse` | .ihorse is Image Horse’s own project file. Text, arrows and pins stay editable in it; here they are drawn into their layers. \<a>Take one apart on the .ihorse page\</a>. | .ihorse es el archivo de proyecto propio de Image Horse. En él, los textos, flechas y marcadores siguen siendo editables; aquí se dibujan dentro de sus capas. \<a>Desarma uno en la página de .ihorse\</a>. | Website: home |
| `site/home/files.note.psd` | .psd is Photoshop’s layered file. It opens here, no Photoshop needed, and saves as PNG, layered PSD or .ora. PSD in the editor is being built; see \<a>What’s coming\</a>. | .psd es el archivo con capas de Photoshop. Se abre aquí, sin Photoshop, y se guarda como PNG, PSD con capas u .ora. El PSD en el editor está en construcción; mira \<a>Lo que viene\</a>. | Website: home |
| `site/home/files.note.psd.editor` | .psd is Photoshop’s layered file. Image Horse opens and saves it without Photoshop. | .psd es el archivo con capas de Photoshop. Image Horse lo abre y lo guarda sin Photoshop. | Website: home |
| `site/home/files.loading` | Loading | Cargando | [Website: /](shots/es/site-home.webp) |
| `site/home/files.status.opening` | Opening {file}… | Abriendo {file}… | Website: home |
| `site/home/files.status.writing` | Writing… | Escribiendo… | Website: home |
| `site/home/files.status.saved` | Saved {file}, {size} | Se guardó {file}, {size} | Website: home |
| `site/home/files.status.other` | {file} was not opened: this panel opens .psd, .ora and .ihorse files. | {file} no se abrió: este panel abre archivos .psd, .ora y .ihorse. | Website: home |
| `site/home/files.error.type` | That isn't a .psd, .ora or .ihorse file. | Ese archivo no es un .psd, .ora ni .ihorse. | Website: home |
| `site/home/files.error.read` | That file could not be read. | No se pudo leer ese archivo. | Website: home |
| `site/home/files.error.write` | That file could not be written. | No se pudo escribir ese archivo. | Website: home |
| `site/home/files.error.sample` | The sample couldn't be downloaded. Upload a file instead. | No se pudo descargar la muestra. Mejor sube un archivo. | Website: home |
| `site/home/files.formats` | File formats | Formatos de archivo | [Website: /](shots/es/site-home.webp) |
| `site/home/files.formats.label` | File format pages | Páginas de formatos de archivo | [Website: /](shots/es/site-home.webp) |
| `site/home/naji.eyebrow` | The horse | El caballo | [Website: /](shots/es/site-home.webp) |
| `site/home/naji.title` | Named after Naji. | Lleva el nombre de Naji. | [Website: /](shots/es/site-home.webp) |
| `site/home/naji.alt` | Naji, a chestnut horse in a blue and patterned halter, standing under a tree in a fenced green pasture and looking straight at the camera. | Naji, un caballo alazán con un cabezal azul estampado, de pie bajo un árbol en un pastizal verde cercado, mirando directo a la cámara. | [Website: /](shots/es/site-home.webp) |
| `site/home/naji.1` | Naji — Arabic for “survivor” — is an Arabian horse. He is the only horse of his herd who survived, which is what the name means. | Naji («sobreviviente» en árabe) es un caballo árabe. Es el único de su manada que sobrevivió, y eso es lo que significa el nombre. | [Website: /](shots/es/site-home.webp) |
| `site/home/naji.2` | He is why the editor is named after a horse. A workhorse is a tool that does the job and does not fuss. Image Horse. | Es la razón por la que el editor lleva el nombre de un caballo. Un caballo de trabajo es una herramienta que hace lo suyo sin quejarse. Image Horse. | [Website: /](shots/es/site-home.webp) |
| `site/home/naji.more` | Read his story | Leer su historia | [Website: /](shots/es/site-home.webp) |
| `site/home/history.title` | How it got here. | Cómo llegó hasta aquí. | [Website: /](shots/es/site-home.webp) |
| `site/home/history.deck` | Every frame is a real capture, linked back to the commit it came from. Drag the rail to walk the editor back through its own releases. | Cada imagen es una captura real, con un enlace al commit del que salió. Arrastra el control para recorrer el editor hacia atrás, versión por versión. | [Website: /](shots/es/site-home.webp) |
| `site/home/history.rail` | Show the editor as it looked at an earlier release | Mostrar el editor como se veía en una versión anterior | [Website: /](shots/es/site-home.webp) |
| `site/home/history.stop` | {date} — {note} | {date}: {note} | Website: home |
| `site/home/history.callouts` | What this screenshot points out | Lo que señala esta captura | [Website: /](shots/es/site-home.webp) |
| `site/home/shot.tanstack.note` | Before there was an engine, and back when it was blue. A batch compressor on TanStack Start whose whole argument was the Core Web Vitals meter grading what came out. | Antes de que hubiera un motor, y cuando todavía era azul. Un compresor por lote hecho con TanStack Start cuyo único argumento era el medidor de Core Web Vitals que calificaba el resultado. | Website: home |
| `site/home/shot.tanstack.alt` | The 2025 app in a navy-blue theme: twelve photo thumbnails across the top, each badged with a compression percentage, a photo of a city at sunset on the canvas, and a Resize & Optimize panel on the right with width and height sliders, an Aggressive compression level, a Core Web Vitals meter reading “Needs Improvement”, and a bulk zip download. | La app de 2025 con un tema azul marino: doce miniaturas arriba, cada una con su porcentaje de compresión, la foto de una ciudad al atardecer en el lienzo y, a la derecha, un panel para cambiar el tamaño y optimizar, con controles de ancho y alto, un nivel de compresión agresivo, un medidor de Core Web Vitals que dice “Needs Improvement” y una descarga en ZIP de todo. | Website: home |
| `site/home/shot.yetAnother.note` | The rewrite that still called itself Yet Another Image App: ten color-coded tool squares, a text tool with three recent-text slots, and everything in JavaScript. | La reescritura que todavía se llamaba Yet Another Image App: diez cuadros de herramientas, cada uno de su color, una herramienta de texto con tres espacios para textos recientes, y todo en JavaScript. | Website: home |
| `site/home/shot.yetAnother.alt` | An early browser editor: a Tools panel of bright colored squares on the left over Font Size, Font Weight and Text Color controls, a photo captioned “The 90s” on the canvas, and a nine-photo gallery along the bottom. | Un editor temprano en el navegador: a la izquierda, un panel de herramientas con cuadros de colores vivos sobre los controles de tamaño, grosor y color del texto; una foto con el rótulo “The 90s” en el lienzo y una galería de nueve fotos abajo. | Website: home |
| `site/home/shot.rustWasm.note` | Three weeks into the Rust engine, on a Netlify subdomain and under the working title Clone Stamp Tool. The tool squares survived the rewrite; almost nothing else did. | Tres semanas después de empezar el motor en Rust, en un subdominio de Netlify y con el título provisional Clone Stamp Tool. Los cuadros de herramientas sobrevivieron a la reescritura; casi nada más lo hizo. | Website: home |
| `site/home/shot.rustWasm.alt` | A browser window at rust-wasm-photo-tool.netlify.app: a Tools panel of colored squares with an Arrow & Pointer section — stroke width, arrow style, a ten-swatch color grid — a street photo on the canvas, and a gallery of twelve. | Una ventana del navegador en rust-wasm-photo-tool.netlify.app: un panel de herramientas con cuadros de colores y una sección de flechas y punteros (ancho del trazo, estilo de flecha, una cuadrícula de diez muestras de color), una foto de una calle en el lienzo y una galería de doce. | Website: home |
| `site/home/shot.cloneReview.note` | The Review rail arrives on the right: History lists every step you took, and Layers is still a panel that says “Coming soon”. | Llega el panel Revisar a la derecha: Historial enumera cada paso que diste, y Capas es todavía un panel que dice «Próximamente». | Website: home |
| `site/home/shot.cloneReview.alt` | The editor with a Clone, Stamps and Emojis panel on the left — brush size, hardness and opacity — a photo annotated with a drawn heart and a “Touching Grass” speech bubble, and a Review rail on the right listing History entries. | El editor con un panel de clonado, sellos y emojis a la izquierda (tamaño, dureza y opacidad del pincel), una foto anotada con un corazón dibujado y un globo que dice “Touching Grass”, y a la derecha el panel Revisar con las entradas de Historial. | Website: home |
| `site/home/shot.textBubble.note` | A week later the text tool grows speech bubbles — style, padding, corners, tail direction — and the layer stack goes behind a sign-in. | Una semana después, a la herramienta de texto le salen globos, con estilo, margen interior, esquinas y dirección de la cola, y las capas pasan a pedir inicio de sesión. | Website: home |
| `site/home/shot.textBubble.alt` | The editor's Text panel open on Background settings — bubble style, color swatches, padding, corners and tail direction — beside a Tokyo street photo carrying two speech-bubble captions. | El panel Texto del editor abierto en los ajustes de fondo (estilo de globo, muestras de color, margen interior, esquinas y dirección de la cola) junto a una foto de una calle de Tokio con dos globos de texto. | Website: home |
| `site/home/shot.aiTools.note` | The server-side work gets a panel of its own — background removal, text extraction, object removal — and it is the only panel that reaches a server. | El trabajo que va al servidor recibe su propio panel, con quitar fondo, extraer texto y quitar objetos, y es el único panel que llega a un servidor. | Website: home |
| `site/home/shot.aiTools.alt` | The editor with an AI Tools panel on the left — Remove Background, Extract Text, Remove Object, and a grayed-out 4× Upscale marked Coming Soon — a white Fiat 500 ringed in red and labeled “Window Repair” on the canvas, with History and Layers on the right. | El editor con un panel de herramientas de IA a la izquierda (quitar fondo, extraer texto, quitar objeto y una ampliación 4× en gris marcada como próximamente), un Fiat 500 blanco rodeado de rojo con la etiqueta “Window Repair” en el lienzo, e Historial y Capas a la derecha. | Website: home |
| `site/home/shot.aiTools.callout.history` | \<b>History\</b> — every step you took, newest last. Click one to jump back to that moment; it survives a reload. | \<b>Historial:\</b> cada paso que diste, el más nuevo al final. Haz clic en uno para volver a ese momento; sigue ahí al recargar. | Website: home |
| `site/home/shot.stabilizer.note` | The toolbar settles into five groups and stops being a color chart. Paint gains the Stroke Stabilizer; the whole interface goes quiet so the photo can be loud. | La barra de herramientas se ordena en cinco grupos y deja de ser una carta de colores. Pintar estrena el Estabilizador de trazo; toda la interfaz baja la voz para que la foto se luzca. | Website: home |
| `site/home/shot.stabilizer.alt` | The editor in its quiet dark palette: a monochrome tool rail, a Paint panel with brush size, opacity, hardness, a color row and Stroke Stabilizer set to Off, a Tokyo crossing on the canvas, and twelve photos in the gallery strip. | El editor con su paleta oscura y discreta: una barra de herramientas monocroma, un panel para pintar con tamaño, opacidad y dureza del pincel, una fila de colores y el Estabilizador de trazo desactivado, un cruce de Tokio en el lienzo y doce fotos en la tira de la galería. | Website: home |
| `site/home/shot.stabilizer.callout.stabilizer` | \<b>Stroke Stabilizer\</b> smooths a shaky hand or trackpad while you draw — the line follows a steadied cursor. Off, Low, Med or High. | \<b>Estabilizador de trazo:\</b> suaviza el pulso tembloroso o el trazo con trackpad mientras dibujas; la línea sigue a un cursor estabilizado. No, bajo, medio o alto. | Website: home |
| `site/home/shot.august.note` | Magic-wand select, real layer stacks, undo to a thousand steps — and a 310 KB engine doing all of it inside the tab. | Selección con varita mágica, capas reales, mil pasos para deshacer, y un motor de 310 KB que hace todo eso dentro de la pestaña. | Website: home |
| `site/home/shot.august.alt` | The Image Horse editor open on a photo of a white Mercedes SUV, a magic-wand selection marching around the bonnet, with the Wand and Selection panels on the left and History and Layers on the right — five photos in the gallery strip below, all held in the browser. | El editor de Image Horse abierto en la foto de una camioneta Mercedes blanca, con una selección de varita mágica alrededor del capó, los paneles Varita y Selección a la izquierda, e Historial y Capas a la derecha; abajo, cinco fotos en la tira de la galería, todas guardadas en el navegador. | Website: home |
| `site/home/shot.august.callout.wand` | \<b>Magic wand → mask.\</b> One click on the bonnet and the marching ants hug its edge. Everything you do next — blur, recolor, cut, copy — stays inside it. | \<b>Varita mágica → máscara.\</b> Un clic en el capó y la línea punteada se ciñe a su borde. Todo lo que hagas después (desenfocar, recolorear, cortar, copiar) se queda adentro. | Website: home |
| `site/home/shot.september.note` | Presets you preview on the photo before you keep them, an Original / Edited split to see what changed, and a Viper shrunk 92% without leaving the tab. | Preajustes que ves en la foto antes de conservarlos, una división Original / Editada para ver qué cambió, y un Viper un 92% más liviano sin salir de la pestaña. | Website: home |
| `site/home/shot.september.alt` | The Image Horse editor open on a photo of a red Viper parked by the ocean, split down the middle between Original and Edited, with the Presets panel on the left previewing Enhance and History, Layers and a histogram on the right — eight cars in the gallery strip below, the Viper tagged −92%. | El editor de Image Horse abierto en la foto de un Viper rojo estacionado junto al mar, dividida por la mitad entre Original y Editada, con el panel Preajustes a la izquierda en vista previa e Historial, Capas y un histograma a la derecha; abajo, ocho autos en la tira de la galería, el Viper con la marca −92%. | Website: home |
| `site/home/shot.september.callout.compare` | \<b>Original ⟷ Edited\</b> side by side. | \<b>Original ⟷ Editada\</b> lado a lado. | Website: home |
| `site/home/shot.september.callout.compress` | \<b>Compress All\</b> — every photo to your target size or smaller, one pass. | \<b>Comprimir todo:\</b> cada foto al peso que elijas o menos, de una pasada. | Website: home |
| `site/home/shot.september.callout.saved` | \<b>−92%\</b> — the thumbnail says what each photo saved. | \<b>−92%:\</b> la miniatura dice cuánto ahorró cada foto. | Website: home |
| `site/home/shot.october.note` | A histogram under the presets that moves while you preview, Select ▾ to tick photos by a rule, and a Cayenne under the palms going warm before you commit to it. | Un histograma bajo los preajustes que se mueve durante la vista previa, Seleccionar ▾ para marcar fotos según una regla, y un Cayenne bajo las palmeras que se vuelve cálido antes de que te decidas. | Website: home |
| `site/home/shot.october.alt` | The Image Horse editor open on a photo of a green Porsche Cayenne parked under palm trees beside a cream wall, split down the middle between Original and Edited, with the Presets panel on the left previewing Warm above a histogram, and History and Layers on the right — nine cars in the gallery strip below. | El editor de Image Horse abierto en la foto de un Porsche Cayenne verde estacionado bajo palmeras junto a una pared crema, dividida por la mitad entre Original y Editada, con el panel Preajustes a la izquierda mostrando Cálido sobre un histograma, e Historial y Capas a la derecha; abajo, nueve autos en la tira de la galería. | Website: home |
| `site/home/shot.october.callout.presets` | \<b>Presets\</b> — preview before you keep. | \<b>Preajustes:\</b> míralos antes de conservarlos. | Website: home |
| `site/home/shot.october.callout.histogram` | \<b>Histogram\</b> — pinned under the presets, and it moves while you preview. | \<b>Histograma:\</b> fijo bajo los preajustes, y se mueve durante la vista previa. | Website: home |
| `site/home/shot.october.callout.select` | \<b>Select ▾\</b> — tick photos by a rule: portrait, landscape, edited, larger than a size. | \<b>Seleccionar ▾\</b> marca fotos según una regla: verticales, horizontales, editadas, mayores que cierto tamaño. | Website: home |
| `site/home/shot.batch.note` | Batch has two groups now. Set one size for the whole folder, tick the photos that need their own, and one button resizes both. | Lote ahora tiene dos grupos. Elige un tamaño para toda la carpeta, marca las fotos que necesitan el suyo, y un solo botón cambia el tamaño de ambos. | [Website: /](shots/es/site-home.webp) |
| `site/home/shot.batch.alt` | The Image Horse editor in a browser window, open to Batch Resize and Compress: eight car photos in the grid, each with an Exception tick box, and the Main and Exceptions switch at the top of the panel. | El editor de Image Horse en una ventana del navegador, abierto en Tamaño y compresión de Lote: ocho fotos de autos en la cuadrícula, cada una con una casilla Excepción, y el selector Principal y Excepciones en la parte de arriba del panel. | [Website: /](shots/es/site-home.webp) |
| `site/home/shot.batch.callout.groups` | \<b>Main \| Exceptions\</b> — one size for the folder, another for the photos you tick. | \<b>Principal \| Excepciones:\</b> un tamaño para la carpeta, otro para las fotos que marques. | [Website: /](shots/es/site-home.webp) |
| `site/home/shot.batch.callout.exception` | \<b>Exception\</b> — every photo in the grid has its own tick box. | \<b>Excepción:\</b> cada foto de la cuadrícula tiene su propia casilla. | [Website: /](shots/es/site-home.webp) |
| `site/home/more.label` | More to read | Más para leer | [Website: /](shots/es/site-home.webp) |
| `site/home/more.beta.tab` | Beta · behind a flag | Beta · tras un interruptor | [Website: /](shots/es/site-home.webp) |
| `site/home/more.beta.title` | Try what’s still being built. | Prueba lo que todavía está en construcción. | [Website: /](shots/es/site-home.webp) |
| `site/home/more.beta.body` | Some features are finished enough to use but not switched on yet. Turn one on and it opens in the editor. | Algunas funciones ya se pueden usar, pero aún no vienen activadas. Activa una y se abre en el editor. | [Website: /](shots/es/site-home.webp) |
| `site/home/more.beta.link` | See what’s coming | Ver lo que viene | [Website: /](shots/es/site-home.webp) |
| `site/home/more.post.tab` | Latest post · {date} | Último · {date} | Website: home |
| `site/home/more.post.link` | Read the post | Leer el artículo | [Website: /](shots/es/site-home.webp) |
| `site/home/more.learn.tab` | Learn · Architecture | Conocer · Arquitectura | [Website: /](shots/es/site-home.webp) |
| `site/home/more.learn.title` | One plane is the editor. The other is optional. | Una mitad es el editor. La otra es opcional. | [Website: /](shots/es/site-home.webp) |
| `site/home/more.learn.body` | The editor is Rust compiled to WebAssembly, running on your machine. The server handles sign-in, sync and share links, and the editor works with it switched off. | El editor es Rust compilado a WebAssembly y funciona en tu computadora. El servidor se encarga del inicio de sesión, la sincronización y los enlaces para compartir, y el editor funciona con él apagado. | [Website: /](shots/es/site-home.webp) |
| `site/home/more.learn.link` | Read how it’s built | Leer cómo está hecho | [Website: /](shots/es/site-home.webp) |
| `site/home/close.title` | Open an image. That’s the whole signup. | Abre una imagen. Ese es todo el registro. | [Website: /](shots/es/site-home.webp) |
| `site/home/close.license` | MIT licensed · open source | Licencia MIT · código abierto | [Website: /](shots/es/site-home.webp) |

## The website's header and footer (222)

| Line | English | Spanish | Where |
| --- | --- | --- | --- |
| `site/site/skip` | Skip to content | Saltar al contenido | [Website: /](shots/es/site-home.webp) |
| `site/site/editor.open` | Open the editor | Abrir el editor | [Website: /](shots/es/site-home.webp) |
| `site/site/editor.open.short` | Open editor | Abrir editor | [Website: /](shots/es/site-home.webp) |
| `site/site/header.main` | Main | Principal | [Website: /](shots/es/site-home.webp) |
| `site/site/header.home` | Home | Inicio | [Website: /](shots/es/site-home.webp) |
| `site/site/header.tools` | Tools | Herramientas | [Website: /](shots/es/site-home.webp) |
| `site/site/header.learn` | Learn | Conocer | [Website: /](shots/es/site-home.webp) |
| `site/site/header.pricing` | Pricing | Precios | [Website: /](shots/es/site-home.webp) |
| `site/site/header.contact` | Contact | Contacto | [Website: /](shots/es/site-home.webp) |
| `site/site/header.search` | Search | Buscar | [Website: /](shots/es/site-home.webp) |
| `site/site/header.search.label` | Search this site | Buscar en este sitio | [Website: /](shots/es/site-home.webp) |
| `site/site/header.search.keys` | Search this site ({keys}) | Buscar en este sitio ({keys}) | [Website: /about](shots/es/site-about.webp) |
| `site/site/header.menu` | Menu | Menú | [Website: /design-system](shots/es/site-design-system.webp) |
| `site/site/header.menu.open` | Open the menu | Abrir el menú | [Website: /](shots/es/site-home.webp) |
| `site/site/header.menu.close` | Close | Cerrar | Website: every page's header and footer |
| `site/site/header.menu.all` | All pages | Todas las páginas | [Website: /sitemap](shots/es/site-sitemap.webp) |
| `site/site/header.menu.rest` | The rest | Lo demás | Website: every page's header and footer |
| `site/site/header.menu.pages` | {count} page \| {count} pages | {count} página \| {count} páginas | Website: every page's header and footer |
| `site/site/header.server` | Runs on a server | Funciona en un servidor | [Website: /background-remover](shots/es/site-background-remover.webp) |
| `site/site/header.both` | AI pass on a server | Pasada de IA en un servidor | Website: every page's header and footer |
| `site/site/header.tools.eye` | The principle | El principio | [Website: /background-remover](shots/es/site-background-remover.webp) |
| `site/site/header.tools.title` | An image editor with no upload. | Un editor de imágenes sin subir nada. | Website: every page's header and footer |
| `site/site/header.tools.desc` | Your pictures stay on your computer. Point at a tool to see what it does, and whether any part of it needs a server. | Tus fotos se quedan en tu computadora. Señala una herramienta para ver qué hace y si alguna parte necesita un servidor. | Website: every page's header and footer |
| `site/site/header.tools.foot` | The no-upload page | La página sobre no subir nada | [Website: /annotate-image](shots/es/site-annotate-image.webp) |
| `site/site/header.learn.eye` | Learn | Conocer | [Website: /](shots/es/site-home.webp) |
| `site/site/header.learn.title` | How it's built, and why. | Cómo está hecho, y por qué. | Website: every page's header and footer |
| `site/site/header.learn.desc` | The architecture, the writing, the release log, the feature list, and the people. Point at anything on the right to see what's behind it. | La arquitectura, los artículos, el registro de versiones, la lista de funciones y las personas. Señala cualquier cosa a la derecha para ver qué hay detrás. | Website: every page's header and footer |
| `site/site/header.learn.foot` | Start with Architecture | Empieza por la arquitectura | Website: every page's header and footer |
| `site/site/language.label` | Language: {language} | Idioma: {language} | Website: every page's header and footer |
| `site/site/language.title` | Language | Idioma | [Website: /](shots/es/site-home.webp) |
| `site/site/language.beta` | Beta | Beta | [Website: /](shots/es/site-home.webp) |
| `site/site/language.correct` | Send a correction | Enviar una corrección | [Website: /](shots/es/site-home.webp) |
| `site/site/language.correct.tip` | Select the wrong words first and they come along. | Selecciona antes las palabras equivocadas y se añadirán solas. | [Website: /](shots/es/site-home.webp) |
| `site/site/banner.label` | Announcement | Aviso | [Website: /](shots/es/site-home.webp) |
| `site/site/banner.naji` | We’re working on bringing \<b>Naji\</b> — the horse behind the name — home to the First Coast. | Estamos trabajando para traer a \<b>Naji\</b>, el caballo que le da nombre al editor, a casa, en la First Coast. | [Website: /](shots/es/site-home.webp) |
| `site/site/footer.line` | Your pictures, your computer. The cloud only when you ask. | Tus fotos, tu computadora. La nube, solo cuando tú la pides. | [Website: /](shots/es/site-home.webp) |
| `site/site/footer.about` | Image Horse is a free online photo editor for cropping, resizing, annotating, compressing, retouching and organizing images. Most editing happens directly in your browser, so your photos don’t need to be uploaded just to edit them. | Image Horse es un editor de fotos en línea gratuito para recortar, cambiar el tamaño, anotar, comprimir, retocar y organizar imágenes. Casi toda la edición ocurre directamente en tu navegador, así que no hace falta subir tus fotos solo para editarlas. | [Website: /](shots/es/site-home.webp) |
| `site/site/footer.tools` | Tools | Herramientas | [Website: /](shots/es/site-home.webp) |
| `site/site/footer.formats` | File formats | Formatos de archivo | [Website: /](shots/es/site-home.webp) |
| `site/site/footer.learn` | Learn | Conocer | [Website: /](shots/es/site-home.webp) |
| `site/site/footer.seeAll` | {label} · see all | {label} · ver todo | Website: every page's header and footer |
| `site/site/footer.copyright` | © {year} Chris Lane Jones. Made with ♥ from Florida. The source code is MIT licensed. | © {year} Chris Lane Jones. Hecho con ♥ desde Florida. El código fuente tiene licencia MIT. | [Website: /](shots/es/site-home.webp) |
| `site/site/footer.github` | Source on GitHub | Código en GitHub | [Website: /](shots/es/site-home.webp) |
| `site/site/footer.designSystem` | Design System | Sistema de diseño | [Website: /](shots/es/site-home.webp) |
| `site/site/take.title` | Take it with you | Llévatelo | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/site/take.newTab` | (opens in a new tab) | (se abre en una pestaña nueva) | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/site/404.title` | Page not found — Image Horse | Página no encontrada — Image Horse | Website: every page's header and footer |
| `site/site/404.eye` | Error 404 · page missing | Error 404 · falta la página | Website: every page's header and footer |
| `site/site/404.heading` | That trail doesn’t go \<mark>anywhere.\</mark> | Ese sendero no lleva \<mark>a ninguna parte.\</mark> | Website: every page's header and footer |
| `site/site/404.lede` | The page may have moved. Let’s get you back on track. | Puede que la página se haya movido. Volvamos al camino. | Website: every page's header and footer |
| `site/site/404.home` | Go home | Ir al inicio | Website: every page's header and footer |
| `site/site/404.map` | Browse the site map | Ver el mapa del sitio | Website: every page's header and footer |
| `site/site/404.art` | A bay horse stepping out through a torn hole in the page, looking back with a folded trail map in its mouth. | Un caballo castaño sale por un agujero rasgado en la página y mira hacia atrás con un mapa de senderos doblado en la boca. | Website: every page's header and footer |
| `site/site/404.popular` | Popular destinations | Destinos populares | Website: every page's header and footer |
| `site/site/404.popular.tools` | Explore the tools | Explorar las herramientas | Website: every page's header and footer |
| `site/site/404.popular.png` | Convert .ora to PNG | Convertir .ora a PNG | [Website: /ora-to-png](shots/es/site-ora-to-png.webp) |
| `site/site/404.popular.log` | Trail Log | Trail Log | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.group.enhance` | Enhance | Mejorar | [Website: /annotate-image](shots/es/site-annotate-image.webp) |
| `site/site/nav.group.select` | Select | Seleccionar | [Website: /background-remover](shots/es/site-background-remover.webp) |
| `site/site/nav.group.create` | Create | Crear | [Website: /annotate-image](shots/es/site-annotate-image.webp) |
| `site/site/nav.group.edit` | Edit | Editar | [Website: /annotate-image](shots/es/site-annotate-image.webp) |
| `site/site/nav.group.batch` | Batch | Lote | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.photo-editor.title` | Photo editor | Editor de fotos | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.photo-editor.desc` | Crop, Auto tone, brightness, contrast, twelve presets. | Recorte, tono automático, brillo, contraste y doce preajustes. | [Website: /annotate-image](shots/es/site-annotate-image.webp) |
| `site/site/nav.photo-editor.detail` | Crop with rule-of-thirds guides, press Auto for a starting point, then fix brightness, contrast, shadows and highlights, or set levels against a live histogram. Twelve one-click presets preview on your own photo before you keep one. Every step is an undo entry, and nothing leaves your computer. | Recorta con guías de la regla de los tercios, presiona Auto para tener un punto de partida y luego corrige brillo, contraste, sombras y luces, o ajusta los niveles con un histograma en vivo. Doce preajustes de un clic se ven en tu propia foto antes de que elijas uno. Cada paso se puede deshacer y nada sale de tu computadora. | [Website: /photo-editor](shots/es/site-photo-editor.webp) |
| `site/site/nav.image-compressor.title` | Image compressor | Compresor de imágenes | [Website: /batch-image-editor](shots/es/site-batch-image-editor.webp) |
| `site/site/nav.image-compressor.short` | Compress | Compri&shy;mir | Website: every page's header and footer |
| `site/site/nav.image-compressor.desc` | Resize, set the quality, see the weight against Google's limit. | Cambia el tamaño, elige la calidad y compara el peso con el límite de Google. | [Website: /batch-image-editor](shots/es/site-batch-image-editor.webp) |
| `site/site/nav.image-compressor.detail` | Type a size or drag Scale, set the quality, and the panel shows what the file Apply would write actually weighs — next to the limit Google PageSpeed uses for that many pixels, with Pass or Over. Or skip the sliders: Resize Image and Compress Image each apply in one click. It all runs on your own machine, and Compress All does the whole gallery in one pass. | Escribe un tamaño o arrastra Escala, elige la calidad, y el panel muestra cuánto pesa de verdad el archivo que escribiría Aplicar, junto al límite que usa Google PageSpeed para esa cantidad de píxeles, con Aprobado o Excedido. O sáltate los controles: Cambiar tamaño y Comprimir imagen se aplican con un clic. Todo ocurre en tu propia computadora, y Comprimir todo hace la galería entera de una pasada. | [Website: /image-compressor](shots/es/site-image-compressor.webp) |
| `site/site/nav.crop-image.title` | Crop an image | Recortar una imagen | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.crop-image.short` | Crop | Recortar | Website: every page's header and footer |
| `site/site/nav.crop-image.desc` | A frame with eight handles and thirds guides, free or locked to a ratio. | Un marco con ocho controles y guías de tercios, libre o con proporción fija. | [Website: /crop-image](shots/es/site-crop-image.webp) |
| `site/site/nav.crop-image.detail` | Drag a frame with eight handles and rule-of-thirds guides, or lock it to a ratio. The crop is done by your own computer, and every crop is a step you can undo. Got a folder to do? Crop every photo to the same shape in one pass. | Arrastra un marco con ocho controles y guías de la regla de los tercios, o fíjalo a una proporción. El recorte lo hace tu propia computadora, y cada uno es un paso que puedes deshacer. ¿Tienes una carpeta entera? Recorta todas las fotos con la misma forma de una pasada. | [Website: /crop-image](shots/es/site-crop-image.webp) |
| `site/site/nav.resize-image.title` | Resize an image | Cambiar el tamaño de una imagen | [Website: /crop-image](shots/es/site-crop-image.webp) |
| `site/site/nav.resize-image.short` | Resize | Cambiar tamaño | [Website: /design-system](shots/es/site-design-system.webp) |
| `site/site/nav.resize-image.desc` | Type a width and height, or press once to fit within 2500 px. | Escribe ancho y alto, o presiona una vez para ajustarla a 2500 px. | [Website: /crop-image](shots/es/site-crop-image.webp) |
| `site/site/nav.resize-image.detail` | Type a width and height, or drag Scale, and the panel shows what the file would actually weigh before you apply. Or press Resize Image once and the photo is fitted within 2500 px a side. It all runs on your own machine. | Escribe ancho y alto, o arrastra Escala, y el panel muestra cuánto pesaría de verdad el archivo antes de aplicar. O presiona Cambiar tamaño una vez y la foto se ajusta a 2500 px por lado. Todo ocurre en tu propia computadora. | [Website: /resize-image](shots/es/site-resize-image.webp) |
| `site/site/nav.background-remover.title` | Background remover | Quitar el fondo | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.background-remover.short` | Remove back&shy;ground | Quitar fondo | Website: every page's header and footer |
| `site/site/nav.background-remover.desc` | Cut the subject out cleanly. rembg, on a server. | Recorta el sujeto con limpieza. rembg, en un servidor. | [Website: /background-remover](shots/es/site-background-remover.webp) |
| `site/site/nav.background-remover.detail` | One click and the subject is lifted off its background with a clean edge. This one runs on a server we pay for, so it needs a Pro account and online features switched on. The photo goes up and the cut-out comes back. | Un clic y el sujeto se separa del fondo con un borde limpio. Esta herramienta funciona en un servidor que pagamos nosotros, así que necesita una cuenta Pro y las funciones en línea activadas. La foto sube y vuelve recortada. | [Website: /background-remover](shots/es/site-background-remover.webp) |
| `site/site/nav.remove-object-from-photo.title` | Remove an object | Quitar un objeto | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.remove-object-from-photo.short` | Remove object | Quitar objeto | Website: every page's header and footer |
| `site/site/nav.remove-object-from-photo.desc` | Paint over it. Magic eraser locally; an AI pass on Pro. | Píntalo encima. Borrador mágico en tu equipo; una pasada de IA en Pro. | [Website: /background-remover](shots/es/site-background-remover.webp) |
| `site/site/nav.remove-object-from-photo.detail` | Paint over the thing you want gone. The Magic Eraser fills it in from the surrounding pixels on your own machine, free. For harder cases, Pro adds an AI pass that runs on a server and sends back a cleaner fill. | Pinta sobre lo que quieres que desaparezca. El Borrador mágico lo rellena con los píxeles de alrededor en tu propia computadora, gratis. Para los casos más difíciles, Pro suma una pasada de IA que funciona en un servidor y devuelve un relleno más limpio. | [Website: /remove-object-from-photo](shots/es/site-remove-object-from-photo.webp) |
| `site/site/nav.annotate-image.title` | Annotate an image | Anotar una imagen | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.annotate-image.short` | Annotate | Anotar | [Website: /photopea-alternative](shots/es/site-photopea-alternative.webp) |
| `site/site/nav.annotate-image.desc` | Arrows, boxes, circles, triangles, stars, numbered pins, text bubbles, emoji. | Flechas, cuadros, círculos, triángulos, estrellas, marcadores numerados, globos de texto y emojis. | [Website: /annotate-image](shots/es/site-annotate-image.webp) |
| `site/site/nav.annotate-image.detail` | Arrows, boxes, circles, diamonds, triangles, stars, numbered pins, speech bubbles, text in real typefaces, emoji, and stamps with any word (APPROVED, PAID…) that you can retype later. Turn any shape by its handle. Everything stays an object you can move, recolor or delete until you export. Snap to a nine-cell grid to line things up. | Flechas, cuadros, círculos, rombos, triángulos, estrellas, marcadores numerados, globos de texto, texto en tipografías reales, emojis y sellos con cualquier palabra (APROBADO, PAGADO…) que puedes cambiar después. Gira cualquier forma por su control. Todo sigue siendo un objeto que puedes mover, recolorear o eliminar hasta que exportas. Ajusta a una cuadrícula de nueve celdas para alinear. | [Website: /annotate-image](shots/es/site-annotate-image.webp) |
| `site/site/nav.clone-stamp.title` | Clone stamp | Tampón de clonar | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.clone-stamp.short` | Clone stamp | Tampón de clonar | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.clone-stamp.desc` | Paint one part of a photo over another. | Pinta una parte de la foto sobre otra. | [Website: /annotate-image](shots/es/site-annotate-image.webp) |
| `site/site/nav.clone-stamp.detail` | Alt-click a source point, then paint: the pixels from the source follow your brush. Adjustable size, hardness, opacity and spacing, with the Stroke Stabilizer steadying your hand. | Haz Alt-clic en un punto de origen y pinta: los píxeles del origen siguen tu pincel. Tamaño, dureza, opacidad y espaciado ajustables, con el estabilizador de trazo para que la mano no tiemble. | [Website: /clone-stamp](shots/es/site-clone-stamp.webp) |
| `site/site/nav.pixelate-image.title` | Pixelate an image | Pixelar una imagen | [Website: /annotate-image](shots/es/site-annotate-image.webp) |
| `site/site/nav.pixelate-image.short` | Pixelate | Pixelar | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.pixelate-image.desc` | Block out a face, a plate, a password. | Tapa una cara, una placa, una contraseña. | [Website: /annotate-image](shots/es/site-annotate-image.webp) |
| `site/site/nav.pixelate-image.detail` | Paint a region and it turns to blocks; choose the block size. Or use the black-box redaction for a hard cover. It happens on your computer, the original never goes anywhere, and a flat export carries the blocks, not the pixels under them. | Pinta una zona y se convierte en bloques; tú eliges su tamaño. O usa la censura con caja negra para taparla por completo. Ocurre en tu computadora, el original no va a ninguna parte, y una exportación plana lleva los bloques, no los píxeles que hay debajo. | [Website: /pixelate-image](shots/es/site-pixelate-image.webp) |
| `site/site/nav.blur-image.title` | Blur an image | Desenfocar una imagen | [Website: /blur-image](shots/es/site-blur-image.webp) |
| `site/site/nav.blur-image.short` | Blur | Desen&shy;focar | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.blur-image.desc` | Soften a background or hide a detail. | Suaviza un fondo o esconde un detalle. | [Website: /blur-image](shots/es/site-blur-image.webp) |
| `site/site/nav.blur-image.detail` | Brush a blur over just the part you want softened, or blur the whole photo with a slider. Radius and strength are yours to set. Runs on your machine, and with a Beta switched on, on the graphics card. | Pinta el desenfoque solo sobre la parte que quieres suavizar, o desenfoca toda la foto con un control. Tú decides el radio y la intensidad. Funciona en tu computadora y, con una Beta activada, en la tarjeta gráfica. | [Website: /blur-image](shots/es/site-blur-image.webp) |
| `site/site/nav.batch-image-editor.title` | Batch image editor | Editor de imágenes por lote | [Website: /batch-image-editor](shots/es/site-batch-image-editor.webp) |
| `site/site/nav.batch-image-editor.short` | Batch | Lote | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.batch-image-editor.desc` | Resize, compress, crop to one shape, stamp a logo, rename — one pass. | Cambia tamaño, comprime, recorta igual, pon un logo y renombra, de una pasada. | [Website: /batch-image-editor](shots/es/site-batch-image-editor.webp) |
| `site/site/nav.batch-image-editor.detail` | Load a folder's worth of photos and do one thing to all of them: resize, compress to a size, crop to one shape, stamp a logo or text, hide the same spot on every one, rename by pattern or by what the engine sees. One pass, on your own machine, then export the lot. | Carga una carpeta de fotos y haz lo mismo con todas: cambia el tamaño, comprime hasta cierto peso, recorta con la misma forma, pon un logo o un texto, tapa el mismo punto en cada una, renombra con un patrón o según lo que ve el motor. Una pasada, en tu propia computadora, y luego exporta todo. | [Website: /batch-image-editor](shots/es/site-batch-image-editor.webp) |
| `site/site/nav.architecture.title` | Architecture | Arquitectura | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.architecture.short` | Archi&shy;tecture | Arqui&shy;tectura | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.architecture.desc` | One half is the editor. The other half is optional. | Una mitad es el editor. La otra mitad es opcional. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/site/nav.architecture.detail` | Two halves. One is the editor — Rust compiled to WebAssembly, running in a Web Worker on your machine, with your photos in the browser's own database. The other is a server for sign-in, sync, share links and AI passes, and the editor works with it switched off. The page draws where the line is, table by table. | Dos mitades. Una es el editor: Rust compilado a WebAssembly, en un Web Worker de tu computadora, con tus fotos en la base de datos del propio navegador. La otra es un servidor para iniciar sesión, sincronizar, compartir enlaces y las pasadas de IA, y el editor funciona con ella apagada. La página dibuja dónde está la línea, tabla por tabla. | Website: every page's header and footer |
| `site/site/nav.blog.title` | Blog | Blog | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.blog.desc` | One decision per post, with the measurements. | Una decisión por artículo, con las mediciones. | Website: every page's header and footer |
| `site/site/nav.blog.detail` | Longer than a changelog line. Each post takes one engineering decision — moving the engine off the main thread, keeping the editor working with no network — says what it cost, and shows the measurements behind it. | Más largo que una línea del registro de cambios. Cada artículo toma una decisión de ingeniería, como sacar el motor del hilo principal o lograr que el editor funcione sin red, cuenta lo que costó y muestra las mediciones que hay detrás. | Website: every page's header and footer |
| `site/site/nav.trail-log.title` | Trail Log | Trail Log | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.trail-log.desc` | Every release, newest first, and the commits behind them. | Todas las versiones, de la más nueva a la más vieja, y sus commits. | Website: every page's header and footer |
| `site/site/nav.trail-log.detail` | Every release, newest first, with the commits behind it. Press a month to narrow the log; the year pill brings it all back. Each month opens with what it amounted to. | Todas las versiones, de la más nueva a la más vieja, con los commits que hay detrás. Presiona un mes para acotar el registro; el botón del año lo trae todo de vuelta. Cada mes empieza con lo que sumó. | Website: every page's header and footer |
| `site/site/nav.features.title` | Features | Funciones | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.features.desc` | The whole list — engine and interface. | La lista completa: motor e interfaz. | Website: every page's header and footer |
| `site/site/nav.features.detail` | All the features from the repo's own list, regrouped by what you're trying to do — annotate, select, enhance, export. Each has a plain line and the engineering line underneath. | Todas las funciones de la lista del propio repositorio, agrupadas por lo que quieres hacer: anotar, seleccionar, mejorar, exportar. Cada una tiene una línea sencilla y, debajo, la línea de ingeniería. | Website: every page's header and footer |
| `site/site/nav.openraster.title` | OpenRaster (.ora) | OpenRaster (.ora) | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.openraster.short` | .ora files | Archivos .ora | Website: every page's header and footer |
| `site/site/nav.openraster.desc` | Open a layered .psd or .ora here. Save it as PNG, PSD or .ora. | Abre aquí un .psd o .ora con capas. Guárdalo como PNG, PSD o .ora. | Website: every page's header and footer |
| `site/site/nav.openraster.detail` | OpenRaster is the open layered format Krita, GIMP and MyPaint share. Drop a .ora on the page to see every layer, then save it as PNG, a layered PSD or a fresh .ora — all in the tab, never uploaded. | OpenRaster es el formato abierto con capas que comparten Krita, GIMP y MyPaint. Suelta un .ora en la página para ver todas sus capas y guárdalo como PNG, como PSD con capas o como un .ora nuevo, todo en la pestaña y sin subir nada. | Website: every page's header and footer |
| `site/site/nav.ihorse.title` | Project file (.ihorse) | Archivo de proyecto (.ihorse) | [Website: /features](shots/es/site-features.webp) |
| `site/site/nav.ihorse.short` | .ihorse files | Archivos .ihorse | Website: every page's header and footer |
| `site/site/nav.ihorse.desc` | Save the work, not just the picture. | Guarda el trabajo, no solo la imagen. | [Website: /openraster](shots/es/site-openraster.webp) |
| `site/site/nav.ihorse.detail` | A .ihorse keeps every layer, mask and color overlay, and the text, arrows and pins you added, still editable. Open the sample on the page and take it apart: hide layers, inspect a mask, pick out an object — in the tab, never uploaded. | Un .ihorse conserva todas las capas, máscaras y superposiciones de color, y los textos, flechas y marcadores que agregaste siguen siendo editables. Abre la muestra en la página y desármala: oculta capas, mira una máscara, elige un objeto, en la pestaña y sin subir nada. | Website: every page's header and footer |
| `site/site/nav.in-the-works.title` | What's coming | Lo que viene | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.in-the-works.short` | What’s coming | Lo que viene | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.in-the-works.desc` | Being built, decided, or thought about — it says which. | En construcción, decidido o apenas pensado: dice cuál. | Website: every page's header and footer |
| `site/site/nav.in-the-works.detail` | What's being built, what's decided, and what's still just an idea — it says which. No dates. When something lands it moves to the Trail Log. | Lo que se está construyendo, lo que está decidido y lo que todavía es solo una idea; dice cuál es cuál. Sin fechas. Cuando algo sale, pasa al Trail Log. | Website: every page's header and footer |
| `site/site/nav.about.title` | About | Acerca de | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.about.desc` | Who builds it, and the horse. | Quién lo hace, y el caballo. | Website: every page's header and footer |
| `site/site/nav.about.detail` | Image Horse is one person's project, and it is named after a horse. Chris builds it. Naji, an Arabian who survived his herd and later worked as a therapy horse, lent the name. | Image Horse es el proyecto de una sola persona y lleva el nombre de un caballo. Chris lo construye. Naji, un caballo árabe que sobrevivió a su manada y después trabajó como caballo de terapia, le prestó el nombre. | Website: every page's header and footer |
| `site/site/nav.design-system.title` | Design System | Sistema de diseño | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.design-system.short` | Design | Diseño | Website: every page's header and footer |
| `site/site/nav.design-system.desc` | The editor's colors, typography, controls, and interaction rules. | Los colores, la tipografía, los controles y las reglas del editor. | Website: every page's header and footer |
| `site/site/nav.design-system.detail` | How the editor looks and behaves, and why: both themes with their real color values, the type scale, the spacing, every shared control, how loading and errors show, and the accessibility rules each panel is held to. | Cómo se ve y se comporta el editor, y por qué: los dos temas con sus colores reales, la escala tipográfica, los espacios, cada control compartido, cómo se muestran las cargas y los errores, y las reglas de accesibilidad que cumple cada panel. | Website: every page's header and footer |
| `site/site/nav.menu.edit` | Edit photos | Editar fotos | [Website: /features](shots/es/site-features.webp) |
| `site/site/nav.photo-editor.menu` | Photo editor | Editor de fotos | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.background-remover.menu` | Remove background | Quitar fondo | Website: every page's header and footer |
| `site/site/nav.remove-object-from-photo.menu` | Remove object | Quitar objeto | Website: every page's header and footer |
| `site/site/nav.clone-stamp.menu` | Clone stamp | Tampón de clonar | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.menu.resize` | Resize & export | Tamaño y exportación | Website: every page's header and footer |
| `site/site/nav.crop-image.menu` | Crop | Recortar | Website: every page's header and footer |
| `site/site/nav.resize-image.menu` | Resize | Cambiar tamaño | [Website: /design-system](shots/es/site-design-system.webp) |
| `site/site/nav.image-compressor.menu` | Compress | Comprimir | Website: every page's header and footer |
| `site/site/nav.batch-image-editor.menu` | Batch editor | Editor por lote | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.menu.mark` | Mark up & hide | Marcar y ocultar | Website: every page's header and footer |
| `site/site/nav.annotate-image.menu` | Annotate | Anotar | [Website: /photopea-alternative](shots/es/site-photopea-alternative.webp) |
| `site/site/nav.blur-image.menu` | Blur | Desenfocar | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.pixelate-image.menu` | Pixelate | Pixelar | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.tools.menu` | All tools | Todas | Website: every page's header and footer |
| `site/site/nav.tools.title` | All tools | Todas las herramientas | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.tools.desc` | Every tool on one page, with what it does and where it runs. | Todas las herramientas en una página: qué hace cada una y dónde funciona. | Website: every page's header and footer |
| `site/site/nav.menu.explore` | Explore | Explorar | Website: every page's header and footer |
| `site/site/nav.features.menu` | Features | Funciones | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.blog.menu` | Blog | Blog | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.in-the-works.menu` | What’s coming | Lo que viene | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.about.menu` | About | Acerca de | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.menu.inside` | Inside Image Horse | Image Horse por dentro | Website: every page's header and footer |
| `site/site/nav.architecture.menu` | Architecture | Arquitectura | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.design-system.menu` | Design system | Sistema de diseño | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.trail-log.menu` | Trail Log | Trail Log | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.ihorse.menu` | Project file (.ihorse) | Proyecto (.ihorse) | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.menu.formats` | File formats | Formatos de archivo | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.openraster.menu` | OpenRaster (.ora) | OpenRaster (.ora) | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.psd-viewer.menu` | PSD viewer | Visor de PSD | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.psd-viewer.title` | PSD viewer | Visor de PSD | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.psd-viewer.desc` | Open a Photoshop file and see its layers. Save a PNG or a .ora. | Abre un archivo de Photoshop y mira sus capas. Guarda un PNG o un .ora. | Website: every page's header and footer |
| `site/site/nav.ora-to-png.menu` | .ora to PNG | .ora a PNG | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.ora-to-png.title` | .ora to PNG | .ora a PNG | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.ora-to-png.desc` | Flatten a .ora to one PNG, or unpack every layer as its own. | Acopla un .ora en un solo PNG, o saca cada capa en el suyo. | Website: every page's header and footer |
| `site/site/nav.ora-to-psd.menu` | .ora to PSD | .ora a PSD | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.ora-to-psd.title` | .ora to PSD | .ora a PSD | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.ora-to-psd.desc` | A .ora into a layered PSD, with names, order and blend modes kept. | De .ora a un PSD con capas, con nombres, orden y modos de fusión. | Website: every page's header and footer |
| `site/site/nav.photo-editor.footer` | Photo editor | Editor de fotos | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.image-compressor.footer` | Image compressor | Comprimir imágenes | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.crop-image.footer` | Crop an image | Recortar una imagen | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.resize-image.footer` | Resize an image | Cambiar el tamaño | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.annotate-image.footer` | Annotate an image | Anotar una imagen | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.batch-image-editor.footer` | Batch image editor | Editor por lote | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.background-remover.footer` | Background remover | Quitar el fondo | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.remove-object-from-photo.footer` | Remove an object | Quitar un objeto | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.clone-stamp.footer` | Clone stamp | Tampón de clonar | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.blur-image.footer` | Blur an image | Desenfocar | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.pixelate-image.footer` | Pixelate an image | Pixelar | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.image-editor-no-upload.footer` | No-upload editor | Editor sin subidas | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.offline-photo-editor.footer` | Offline editor | Editor sin conexión | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.openraster.footer` | OpenRaster (.ora) | OpenRaster (.ora) | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.what-is-ora.footer` | What is a .ora file? | ¿Qué es un .ora? | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.ora-to-png.footer` | .ora to PNG | .ora a PNG | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.psd-viewer.footer` | PSD viewer | Visor de PSD | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.ora-to-psd.footer` | .ora to PSD | .ora a PSD | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.ihorse.footer` | Project file (.ihorse) | Proyecto (.ihorse) | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.features.footer` | Features | Funciones | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.architecture.footer` | Architecture | Arquitectura | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.trail-log.footer` | Trail Log | Trail Log | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.in-the-works.footer` | What’s coming | Lo que viene | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.blog.footer` | Blog | Blog | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.photopea-alternative.footer` | vs Photopea | Frente a Photopea | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.pricing.footer` | Pricing | Precios | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.about.footer` | About | Acerca de | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.contact.footer` | Contact | Contacto | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.sitemap.footer` | Site map | Mapa del sitio | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.privacy-policy.footer` | Privacy policy | Política de privacidad | [Website: /](shots/es/site-home.webp) |
| `site/site/nav.terms-of-service.footer` | Terms of service | Términos del servicio | [Website: /](shots/es/site-home.webp) |
| `site/site/narration.box` | Listen to this post | Escucha este artículo | Website: every page's header and footer |
| `site/site/narration.tab` | Listen · narrated · {minutes} min | Escuchar · narración en inglés · {minutes} min | Website: every page's header and footer |
| `site/site/narration.play` | Play the narration | Reproducir la narración | Website: every page's header and footer |
| `site/site/narration.pause` | Pause the narration | Pausar la narración | Website: every page's header and footer |
| `site/site/narration.stays` | Keeps playing if you go to another page. | Sigue sonando si pasas a otra página. | Website: every page's header and footer |
| `site/site/narration.now` | Now playing | Sonando ahora | Website: every page's header and footer |
| `site/site/narration.voice` |  · narrated |  · narración en inglés | Website: every page's header and footer |
| `site/site/narration.artist` | Image Horse blog | Blog de Image Horse | [Website: /blog](shots/es/site-blog.webp) |
| `site/site/narration.seek` | Seek | Avanzar o retroceder | Website: every page's header and footer |
| `site/site/narration.at` | {at} of {length} | {at} de {length} | Website: every page's header and footer |
| `site/site/narration.volume` | Volume | Volumen | Website: every page's header and footer |
| `site/site/narration.level` | Level | Nivel | Website: every page's header and footer |
| `site/site/narration.mute` | Mute | Silenciar | Website: every page's header and footer |
| `site/site/narration.unmute` | Unmute | Activar el sonido | Website: every page's header and footer |
| `site/site/narration.close` | Stop and close the player | Detener y cerrar el reproductor | Website: every page's header and footer |
| `site/site/narration.untitled` | Narration | Narración | Website: every page's header and footer |
