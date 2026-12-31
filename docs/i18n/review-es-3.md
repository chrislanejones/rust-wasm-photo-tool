# Spanish, part 3 of 6

[Start here](review-es.md): how to send a correction.

## Editor: files, sync and storage (296)

| Line | English | Spanish | Where |
| --- | --- | --- | --- |
| `editor/files/files.open.tooNarrow` | Layered files open in the editor, which doesn't load on a screen this narrow. Open it on a computer or in a wider window. | Los archivos con capas se abren en el editor, que no carga en una pantalla tan angosta. Ábrelo en una computadora o en una ventana más ancha. | Editor: files, sync and storage |
| `editor/files/files.open.noLayers` | The file has no layers to open. | El archivo no tiene capas que abrir. | Editor: files, sync and storage |
| `editor/files/files.open.galleryFull` | The gallery is full, so the file was not opened. | La galería está llena, así que el archivo no se abrió. | Editor: files, sync and storage |
| `editor/files/files.open.photoNotLoaded` | The new photo didn't load, so the file's layers weren't added to it. Open the file again. | La foto nueva no cargó, así que no se le agregaron las capas del archivo. Abre el archivo de nuevo. | Editor: files, sync and storage |
| `editor/files/files.open.notKept` | Another photo was picked before the file's layers could be saved, so they weren't kept. Open the file again. | Se eligió otra foto antes de guardar las capas del archivo, así que no se conservaron. Abre el archivo de nuevo. | Editor: files, sync and storage |
| `editor/files/files.open.busy` | Another photo was loading at the same time. | Se estaba cargando otra foto al mismo tiempo. | Editor: files, sync and storage |
| `editor/files/files.save.noImage` | Open or create an image first. | Primero abre o crea una imagen. | Editor: files, sync and storage |
| `editor/files/files.save.stillOpening` | A photo is still opening. Export again once it has. | Aún se está abriendo una foto. Exporta de nuevo cuando termine. | Editor: files, sync and storage |
| `editor/files/files.save.changed` | The photo changed while it was being exported, so nothing was saved. Export it again. | La foto cambió mientras se exportaba, así que no se guardó nada. Expórtala de nuevo. | Editor: files, sync and storage |
| `editor/files/files.save.layerSize` | Layer {layer} is {width}×{height} but the canvas is {canvasWidth}×{canvasHeight}. | La capa {layer} mide {width}×{height}, pero el lienzo mide {canvasWidth}×{canvasHeight}. | Editor: files, sync and storage |
| `editor/files/files.psd.notPsd` | Not a Photoshop file. A .psd starts with “8BPS”, and this one doesn't. | No es un archivo de Photoshop. Un .psd empieza con “8BPS” y este no. | Editor: files, sync and storage |
| `editor/files/files.psd.needsCanvas` | This PSD needs a feature Image Horse doesn't read (it asked for a canvas). | Este PSD necesita una función que Image Horse no lee (pidió un canvas). | Editor: files, sync and storage |
| `editor/files/files.psd.oneBit` | This PSD is a 1-bit bitmap. Image Horse reads 8-bit PSDs: in Photoshop, Image › Mode › Grayscale, then save a copy. | Este PSD es un mapa de bits de 1 bit. Image Horse lee PSD de 8 bits: en Photoshop, usa Imagen › Modo › Escala de grises y guarda una copia. | Editor: files, sync and storage |
| `editor/files/files.psd.bits` | This PSD is {bits}-bit. Image Horse reads 8-bit and 16-bit PSDs: in Photoshop, Image › Mode › 16 Bits/Channel, then save a copy. | Este PSD es de {bits} bits. Image Horse lee PSD de 8 y 16 bits: en Photoshop, usa Imagen › Modo › 16 bits/canal y guarda una copia. | Editor: files, sync and storage |
| `editor/files/files.psd.pixels` | This PSD's pixels aren't 8-bit or 16-bit, and Image Horse reads only those. | Los píxeles de este PSD no son de 8 ni de 16 bits, los únicos que lee Image Horse. | Editor: files, sync and storage |
| `editor/files/files.psd.noSize` | This PSD has no size. | Este PSD no tiene tamaño. | Editor: files, sync and storage |
| `editor/files/files.psd.tooWide` | This PSD is {width}×{height}. Image Horse opens up to {max} px a side. | Este PSD mide {width}×{height}. Image Horse abre hasta {max} px por lado. | Editor: files, sync and storage |
| `editor/files/files.psd.tooManyLayers` | This PSD has {layers} layers. Image Horse opens up to {max}. | Este PSD tiene {layers} capas. Image Horse abre hasta {max}. | Editor: files, sync and storage |
| `editor/files/files.psd.tooLarge` | This PSD is too large to open: {width}×{height}, {layers} layers, about {need} MB to open, and the limit is {limit} MB. | Este PSD es demasiado grande para abrirlo: {width}×{height}, {layers} capas; necesita unos {need} MB y el límite es de {limit} MB. | Editor: files, sync and storage |
| `editor/files/files.psd.overLimit` | This PSD is too large to open: it needs more than {limit} MB. | Este PSD es demasiado grande para abrirlo: necesita más de {limit} MB. | Editor: files, sync and storage |
| `editor/files/files.psd.colorMode` | This PSD is {mode}. Image Horse reads RGB and grayscale PSDs: in Photoshop, Image › Mode › RGB Color, then save a copy. | El modo de color de este PSD es {mode}. Image Horse lee PSD en RGB y en escala de grises: en Photoshop, usa Imagen › Modo › Color RGB y guarda una copia. | Editor: files, sync and storage |
| `editor/files/files.psd.unreadable` | This PSD couldn't be read: {reason} | No se pudo leer este PSD: {reason} | Editor: files, sync and storage |
| `editor/files/files.psd.empty` | This PSD has no layers and no image Image Horse can read. | Este PSD no tiene capas ni una imagen que Image Horse pueda leer. | Editor: files, sync and storage |
| `editor/files/files.psd.notWritten` | The PSD couldn't be written. Export it again. | No se pudo crear el PSD. Expórtalo de nuevo. | Editor: files, sync and storage |
| `editor/files/files.psd.layerSize` | Layer “{name}” is not {width}×{height}. | La capa “{name}” no mide {width}×{height}. | Editor: files, sync and storage |
| `editor/files/files.psd.maskSize` | Layer “{name}” has a mask that is not {width}×{height}. | La capa “{name}” tiene una máscara que no mide {width}×{height}. | Editor: files, sync and storage |
| `editor/files/files.psd.mode.other` | color mode {number} | el número {number} | Editor: files, sync and storage |
| `editor/files/files.psd.note.sixteenBit` | This PSD is 16-bit. It was opened as 8-bit, so very smooth gradients may show steps. | Este PSD es de 16 bits. Se abrió en 8 bits, así que los degradados muy suaves pueden mostrar escalones. | Editor: files, sync and storage |
| `editor/files/files.psd.note.colorMode` | This PSD is {mode}. It was converted to RGB, so colors may shift. | El modo de color de este PSD es {mode}. Se convirtió a RGB, así que los colores pueden variar. | Editor: files, sync and storage |
| `editor/files/files.psd.note.groups` | {count} layer group came in as plain layers; the folders are gone. \| {count} layer groups came in as plain layers; the folders are gone. | {count} grupo de capas entró como capas sueltas; las carpetas ya no están. \| {count} grupos de capas entraron como capas sueltas; las carpetas ya no están. | Editor: files, sync and storage |
| `editor/files/files.psd.note.blendModes` | Some layers use blend modes Image Horse doesn't have ({modes}). They came in as Normal, so they may look different. | Algunas capas usan modos de fusión que Image Horse no tiene ({modes}). Entraron como Normal, así que pueden verse distintas. | Editor: files, sync and storage |
| `editor/files/files.psd.note.groupMasks` | {count} group mask was dropped. The layers in the group came in unmasked. \| {count} group masks were dropped. The layers in the group came in unmasked. | Se descartó {count} máscara de grupo. Las capas del grupo entraron sin máscara. \| Se descartaron {count} máscaras de grupo. Las capas de esos grupos entraron sin máscara. | Editor: files, sync and storage |
| `editor/files/files.psd.note.vectorMasks` | {count} vector mask was dropped. Image Horse keeps pixel masks only. \| {count} vector masks were dropped. Image Horse keeps pixel masks only. | Se descartó {count} máscara vectorial. Image Horse solo conserva máscaras de píxeles. \| Se descartaron {count} máscaras vectoriales. Image Horse solo conserva máscaras de píxeles. | Editor: files, sync and storage |
| `editor/files/files.psd.note.disabledMasks` | {count} turned-off layer mask was dropped. \| {count} turned-off layer masks were dropped. | Se descartó {count} máscara de capa desactivada. \| Se descartaron {count} máscaras de capa desactivadas. | Editor: files, sync and storage |
| `editor/files/files.psd.note.softMasks` | {count} layer mask uses Density or Feather, which Image Horse doesn't apply. The mask came in at full strength with hard edges, so those layers may look different. \| {count} layer masks use Density or Feather, which Image Horse doesn't apply. The masks came in at full strength with hard edges, so those layers may look different. | {count} máscara de capa usa Densidad o Calado, que Image Horse no aplica. La máscara entró con toda su intensidad y bordes duros, así que esa capa puede verse distinta. \| {count} máscaras de capa usan Densidad o Calado, que Image Horse no aplica. Las máscaras entraron con toda su intensidad y bordes duros, así que esas capas pueden verse distintas. | Editor: files, sync and storage |
| `editor/files/files.psd.note.styles` | Some layer styles aren't in Image Horse ({styles}). They were dropped, so those layers may look different. | Image Horse no tiene algunos estilos de capa ({styles}). Se descartaron, así que esas capas pueden verse distintas. | Editor: files, sync and storage |
| `editor/files/files.psd.note.groupOpacity` | {count} group had an opacity below 100%. It was applied to each layer inside, so overlapping layers may look lighter. \| {count} groups had an opacity below 100%. It was applied to each layer inside, so overlapping layers may look lighter. | {count} grupo tenía una opacidad menor que 100%. Se aplicó a cada una de sus capas, así que las capas encimadas pueden verse más claras. \| {count} grupos tenían una opacidad menor que 100%. Se aplicó a cada una de sus capas, así que las capas encimadas pueden verse más claras. | Editor: files, sync and storage |
| `editor/files/files.psd.note.clipped` | {count} clipped layer came in unclipped. \| {count} clipped layers came in unclipped. | {count} capa con máscara de recorte entró sin recortar. \| {count} capas con máscara de recorte entraron sin recortar. | Editor: files, sync and storage |
| `editor/files/files.psd.note.adjustments` | {count} adjustment layer was dropped; they hold settings, not pixels. \| {count} adjustment layers were dropped; they hold settings, not pixels. | Se descartó {count} capa de ajuste: contiene ajustes, no píxeles. \| Se descartaron {count} capas de ajuste: contienen ajustes, no píxeles. | Editor: files, sync and storage |
| `editor/files/files.psd.note.text` | {count} text layer came in as pixels, so the text can't be edited. \| {count} text layers came in as pixels, so the text can't be edited. | {count} capa de texto entró como píxeles, así que el texto no se puede editar. \| {count} capas de texto entraron como píxeles, así que el texto no se puede editar. | Editor: files, sync and storage |
| `editor/files/files.psd.note.smartObjects` | {count} smart object came in as pixels. \| {count} smart objects came in as pixels. | {count} objeto inteligente entró como píxeles. \| {count} objetos inteligentes entraron como píxeles. | Editor: files, sync and storage |
| `editor/files/files.psd.style.colorOverlayMode` | Color Overlay in {mode} mode | Superposición de color en modo {mode} | Editor: files, sync and storage |
| `editor/files/files.ora.notZip` | It is not a .ora file (not a zip archive). | No es un archivo .ora (no es un archivo zip). | Editor: files, sync and storage |
| `editor/files/files.ora.wrongType` | It is not a .ora file (its type is "{type}"). | No es un archivo .ora (su tipo es “{type}”). | Editor: files, sync and storage |
| `editor/files/files.ora.noType` | It is not a .ora file (no mimetype entry). | No es un archivo .ora (no tiene la entrada mimetype). | Editor: files, sync and storage |
| `editor/files/files.ora.noStack` | The file has no stack.xml. | El archivo no tiene stack.xml. | Editor: files, sync and storage |
| `editor/files/files.ora.stackUnreadable` | Its stack.xml can't be read. | No se puede leer su stack.xml. | Editor: files, sync and storage |
| `editor/files/files.ora.stackBroken` | Invalid .ora file: stack.xml is not well-formed XML. | El archivo .ora no es válido: stack.xml no es un XML bien formado. | Editor: files, sync and storage |
| `editor/files/files.ora.stackNoImage` | Invalid .ora file: stack.xml has no {tag} root. | El archivo .ora no es válido: stack.xml no tiene {tag} como raíz. | Editor: files, sync and storage |
| `editor/files/files.ora.stackNoStack` | Invalid .ora file: stack.xml has no {tag}. | El archivo .ora no es válido: stack.xml no tiene {tag}. | Editor: files, sync and storage |
| `editor/files/files.ora.noSize` | Its stack.xml gives no canvas size. | Su stack.xml no indica el tamaño del lienzo. | Editor: files, sync and storage |
| `editor/files/files.ora.tooWide` | It is {width}×{height}. Image Horse opens up to {max} px a side. | Mide {width}×{height}. Image Horse abre hasta {max} px por lado. | Editor: files, sync and storage |
| `editor/files/files.ora.tooManyLayers` | It has {layers} layers. Image Horse opens up to {max}. | Tiene {layers} capas. Image Horse abre hasta {max}. | Editor: files, sync and storage |
| `editor/files/files.ora.tooLarge` | It is too large to open here: its layers would not fit in memory. | Es demasiado grande para abrirlo aquí: sus capas no caben en la memoria. | Editor: files, sync and storage |
| `editor/files/files.ora.note.missing` | {count} layer could not be read and was left out. \| {count} layers could not be read and were left out. | No se pudo leer {count} capa y se dejó fuera. \| No se pudieron leer {count} capas y se dejaron fuera. | Editor: files, sync and storage |
| `editor/files/files.ora.note.unstyled` | {count} layer came in as it looks: its mask or Color Overlay could not be read back as editable. \| {count} layers came in as they look: their mask or Color Overlay could not be read back as editable. | {count} capa entró tal como se ve: su máscara o su superposición de color ya no se puede editar. \| {count} capas entraron tal como se ven: su máscara o su superposición de color ya no se puede editar. | Editor: files, sync and storage |
| `editor/files/files.ora.note.blendModes` | {count} layer lost its blend mode and is blended as Normal. \| {count} layers lost their blend modes and are blended as Normal. | {count} capa perdió su modo de fusión y se fusiona como Normal. \| {count} capas perdieron su modo de fusión y se fusionan como Normal. | Editor: files, sync and storage |
| `editor/files/files.ora.note.groups` | {count} layer group was left out: Image Horse opens top-level layers only. \| {count} layer groups were left out: Image Horse opens top-level layers only. | {count} grupo de capas se dejó fuera: Image Horse solo abre las capas del primer nivel. \| {count} grupos de capas se dejaron fuera: Image Horse solo abre las capas del primer nivel. | Editor: files, sync and storage |
| `editor/files/files.project.notProject` | This file is not an Image Horse project. | Este archivo no es un proyecto de Image Horse. | Editor: files, sync and storage |
| `editor/files/files.project.notProjectOrDamaged` | This file is not an Image Horse project, or it is damaged. | Este archivo no es un proyecto de Image Horse, o está dañado. | Editor: files, sync and storage |
| `editor/files/files.project.noManifest` | This project is missing its manifest. | A este proyecto le falta su manifiesto. | Editor: files, sync and storage |
| `editor/files/files.project.damagedManifest` | This project's manifest is damaged. | El manifiesto de este proyecto está dañado. | Editor: files, sync and storage |
| `editor/files/files.project.wrongManifest` | This is not an Image Horse project. | Esto no es un proyecto de Image Horse. | Editor: files, sync and storage |
| `editor/files/files.project.newer` | A newer version of Image Horse made this project. Reload the page to update, then open it again. | Este proyecto se hizo con una versión más nueva de Image Horse. Recarga la página para actualizar y ábrelo de nuevo. | Editor: files, sync and storage |
| `editor/files/files.project.canvasSize` | This project's canvas size is not one Image Horse can open. | Image Horse no puede abrir un lienzo del tamaño de este proyecto. | Editor: files, sync and storage |
| `editor/files/files.project.noLayers` | This project has no layers. | Este proyecto no tiene capas. | Editor: files, sync and storage |
| `editor/files/files.project.tooManyLayers` | This project has more than {max} layers. | Este proyecto tiene más de {max} capas. | Editor: files, sync and storage |
| `editor/files/files.project.layerUnreadable` | Layer {layer} in this project is not readable. | No se puede leer la capa {layer} de este proyecto. | Editor: files, sync and storage |
| `editor/files/files.project.layerNoPixels` | Layer {layer} in this project has no pixels. | La capa {layer} de este proyecto no tiene píxeles. | Editor: files, sync and storage |
| `editor/files/files.project.missingPixels` | This project is missing the pixels of layer {layer}. | A este proyecto le faltan los píxeles de la capa {layer}. | Editor: files, sync and storage |
| `editor/files/files.project.missingMask` | This project is missing the mask of layer {layer}. | A este proyecto le falta la máscara de la capa {layer}. | Editor: files, sync and storage |
| `editor/files/files.project.missingPreview` | This project is missing its preview image. | A este proyecto le falta su imagen de vista previa. | Editor: files, sync and storage |
| `editor/files/files.project.layerDamaged` | A layer in this project is damaged. | Una capa de este proyecto está dañada. | Editor: files, sync and storage |
| `editor/files/files.project.layerSize` | A layer in this project is {width}×{height}, but its canvas is {canvasWidth}×{canvasHeight}. | Una capa de este proyecto mide {width}×{height}, pero su lienzo mide {canvasWidth}×{canvasHeight}. | Editor: files, sync and storage |
| `editor/files/files.project.galleryFull` | The gallery is full, so the project was not opened. | La galería está llena, así que el proyecto no se abrió. | Editor: files, sync and storage |
| `editor/files/files.project.photoNotLoaded` | The new photo didn't load, so the project wasn't opened into it. Try again. | La foto nueva no cargó, así que el proyecto no se abrió en ella. Intenta de nuevo. | Editor: files, sync and storage |
| `editor/files/files.project.notKept` | Another photo was picked before the project could be saved, so it wasn't kept. Open the file again. | Se eligió otra foto antes de guardar el proyecto, así que no se conservó. Abre el archivo de nuevo. | Editor: files, sync and storage |
| `editor/files/files.project.changed` | The photo changed while it was being saved. Try again. | La foto cambió mientras se guardaba. Intenta de nuevo. | Editor: files, sync and storage |
| `editor/files/files.task.failed` | Something went wrong. | Algo salió mal. | Editor: files, sync and storage |
| `editor/files/files.task.timedOut` | This operation timed out. | La operación tardó demasiado. | Editor: files, sync and storage |
| `editor/files/files.recipe.copyName` | {name} (copy) | {name} (copia) | Editor: files, sync and storage |
| `editor/files/files.recipe.writes.width` | {size} px wide {format} | {size} px de ancho, {format} | Editor: files, sync and storage |
| `editor/files/files.recipe.writes.long` | {size} px long edge {format} | {size} px de lado largo, {format} | Editor: files, sync and storage |
| `editor/files/files.recipe.writes.keep` | same size {format} | mismo tamaño, {format} | Editor: files, sync and storage |
| `editor/files/files.recipe.size.width` | {size} px wide | {size} px de ancho | Editor: files, sync and storage |
| `editor/files/files.recipe.size.long` | {size} px long edge | {size} px de lado largo | Editor: files, sync and storage |
| `editor/files/files.recipe.crop.one` | {width}×{height} from the center | {width}×{height} desde el centro | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/files/files.recipe.crop.all` | {cropped} of {total}, from the center | {cropped} de {total}, desde el centro | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/files/files.format.avif.unsupported` | Not supported here · saves as PNG | No disponible aquí · se guarda como PNG | Editor: files, sync and storage |
| `editor/files/files.format.ihorse` | Image Horse · stays editable | Image Horse · sigue editable | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/files/files.idle.continue` | Continue with Image Horse | Continuar con Image Horse | Editor: files, sync and storage |
| `editor/files/files.idle.body` | Background activity is throttled after a while idle. Your edits are safe. | Tras un rato de inactividad, se reduce la actividad en segundo plano. Tus ediciones están a salvo. | Editor: files, sync and storage |
| `editor/files/files.otherTab.body` | Image Horse is open in another tab. Only one can edit at a time, so two tabs can’t overwrite each other’s work. Your edits are safe. | Image Horse está abierto en otra pestaña. Solo se puede editar en una a la vez, para que dos pestañas no sobrescriban el trabajo de la otra. Tus ediciones están a salvo. | Editor: files, sync and storage |
| `editor/files/files.update.title` | Update to the latest version? | ¿Actualizar a la versión más reciente? | Editor: files, sync and storage |
| `editor/files/files.update.body` | A new version of Image Horse is ready. Updating reloads this tab. Your photos and edits are stored in this browser and stay where they are. | Hay una versión nueva de Image Horse. Al actualizar se recarga esta pestaña. Tus fotos y ediciones están guardadas en este navegador y se quedan donde están. | Editor: files, sync and storage |
| `editor/files/files.tile.failed` | {name} could not be displayed. Resume editing to open the photo. | No se pudo mostrar: {name}. Sigue editando para abrir la foto. | Editor: files, sync and storage |
| `editor/files/files.onlineOff.body` | Online features are off, so nothing leaves this tab. {what} | Las funciones en línea están desactivadas, así que nada sale de esta pestaña. {what} | [Editor: create/ocr](shots/es/editor-create-ocr.webp) |
| `editor/files/files.onlineOff.open` | Turn them on in Settings › Security | Actívalas en Configuración › Seguridad | [Editor: create/ocr](shots/es/editor-create-ocr.webp) |
| `editor/files/files.status.switchedTo` | Switched to {name} | Se cambió a {name} | Editor: files, sync and storage |
| `editor/files/files.status.site` | Visit imagehorse.app | Visitar imagehorse.app | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/files/files.status.site.aria` | Image Horse — visit imagehorse.app (opens in a new tab) | Image Horse: visitar imagehorse.app (se abre en una pestaña nueva) | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/files/files.status.backupFailed` | Not backed up — saved on this device | Sin copia de seguridad: guardado en este dispositivo | Editor: files, sync and storage |
| `editor/files/files.status.backupFailed.title` | Your edits are saved on this device. The cloud copy didn't upload; the next save tries again. | Tus ediciones están guardadas en este dispositivo. La copia en la nube no se subió; se intentará de nuevo la próxima vez que se guarde. | Editor: files, sync and storage |
| `editor/files/files.status.syncFailed` | Sync failed. Your changes are still saved on this device. | No se pudo sincronizar. Tus cambios siguen guardados en este dispositivo. | Editor: files, sync and storage |
| `editor/files/files.status.maskEditing` | Editing mask · black hides, white reveals | Editando máscara · el negro oculta, el blanco muestra | Editor: files, sync and storage |
| `editor/files/files.status.undo` | Undo {percent}% | Deshacer {percent}% | Editor: files, sync and storage |
| `editor/files/files.status.size.previewed` | Size at the Resize & Compress settings, the same as its Image weight | Tamaño con los ajustes de Tamaño y compresión, igual que en Peso de la imagen | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/files/files.status.size.stale` | The saved file is from before this edit. Resize & Compress and Export show this picture's size | El archivo guardado es anterior a esta edición. Tamaño y compresión y Exportar muestran el tamaño de esta imagen | Editor: files, sync and storage |
| `editor/files/files.status.original` | Original: {width}×{height} | Original: {width}×{height} | Editor: files, sync and storage |
| `editor/files/files.status.original.title` | Dimensions of the photo as uploaded | Medidas de la foto tal como se subió | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/files/files.status.photo` | Photo: {size} | Foto: {size} | Editor: files, sync and storage |
| `editor/files/files.status.photo.title` | Size of the photo itself, not the canvas it sits on | Tamaño de la foto en sí, no del lienzo donde está | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/files/files.share.gone.title` | This link is no longer available. | Este enlace ya no está disponible. | Editor: files, sync and storage |
| `editor/files/files.share.gone.body` | The share may have been deleted, or the link is incorrect. | Puede que se haya eliminado o que el enlace sea incorrecto. | Editor: files, sync and storage |
| `editor/files/files.share.expired` | This link has expired. | Este enlace venció. | Editor: files, sync and storage |
| `editor/files/files.share.viewLimit` | This link has reached its view limit. | Este enlace llegó a su límite de vistas. | Editor: files, sync and storage |
| `editor/files/files.share.turnedOff` | The owner has turned this link off. | Quien compartió este enlace lo desactivó. | Editor: files, sync and storage |
| `editor/files/files.share.unavailable` | shared {date}. Ask whoever sent it to turn it back on. | Se compartió el {date}. Pide a quien te lo envió que lo active de nuevo. | Editor: files, sync and storage |
| `editor/files/files.share.unavailable.titled` | “{title}”, shared {date}. Ask whoever sent it to turn it back on. | “{title}” se compartió el {date}. Pide a quien te lo envió que lo active de nuevo. | Editor: files, sync and storage |
| `editor/files/files.share.views` | {count} view \| {count} views | {count} vista \| {count} vistas | Editor: files, sync and storage |
| `editor/files/files.share.imageFailed` | This image could not be loaded. | No se pudo cargar esta imagen. | Editor: files, sync and storage |
| `editor/files/files.phone.online.allow` | Allow online features on this phone | Permitir funciones en línea en este teléfono | Editor: files, sync and storage |
| `editor/files/files.phone.online.label` | Online features — lets this phone send data to a server | Funciones en línea: permiten que este teléfono envíe datos a un servidor | Editor: files, sync and storage |
| `editor/files/files.transfer.send.body` | Pick photos here and they wait in the editor’s Inbox on your computer for 7 days. | Elige fotos aquí y esperarán 7 días en la bandeja de entrada del editor, en tu computadora. | Editor: files, sync and storage |
| `editor/files/files.transfer.send.onlineOff` | Transfer is off while everything stays in your browser. | Transferir está desactivado mientras todo se quede en tu navegador. | Editor: files, sync and storage |
| `editor/files/files.transfer.connecting` | Connecting to your account… | Conectando con tu cuenta… | [Editor: topbar.export](shots/es/editor-export.webp) |
| `editor/files/files.transfer.signedOut` | Sign in to send photos to your computer. | Inicia sesión para enviar fotos a tu computadora. | Editor: files, sync and storage |
| `editor/files/files.transfer.onlineOff` | Transfer is off while everything stays in your browser (Settings › Security). | Transferir está desactivado mientras todo se quede en tu navegador (Configuración › Seguridad). | Editor: files, sync and storage |
| `editor/files/files.transfer.tooBig` | Too big: {size} MB. The limit is {limit} MB a photo. | Demasiado grande: {size} MB. El límite es de {limit} MB por foto. | Editor: files, sync and storage |
| `editor/files/files.transfer.canceled` | Canceled. | Se canceló. | Editor: files, sync and storage |
| `editor/files/files.transfer.timedOut` | Upload timed out. Try again. | La subida tardó demasiado. Intenta de nuevo. | Editor: files, sync and storage |
| `editor/files/files.transfer.uploadFailed` | Upload failed ({status}). Try again. | No se pudo subir ({status}). Intenta de nuevo. | Editor: files, sync and storage |
| `editor/files/files.transfer.unknown` | Something went wrong. Try again. | Algo salió mal. Intenta de nuevo. | Editor: files, sync and storage |
| `editor/files/files.transfer.result.noneOfOne` | The photo was not sent. | La foto no se envió. | Editor: files, sync and storage |
| `editor/files/files.transfer.result.none` | No photos were sent. | No se envió ninguna foto. | Editor: files, sync and storage |
| `editor/files/files.transfer.result.all` | {count} photo sent. It'll wait 7 days. \| {count} photos sent. They'll wait 7 days. | Se envió {count} foto. Esperará 7 días. \| Se enviaron {count} fotos. Esperarán 7 días. | Editor: files, sync and storage |
| `editor/files/files.transfer.result.some` | {count} of {total} sent. It'll wait 7 days. \| {count} of {total} sent. They'll wait 7 days. | Se envió {count} de {total}. Esperará 7 días. \| Se enviaron {count} de {total}. Esperarán 7 días. | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.button` | Inbox: {count} photo from your phone \| Inbox: {count} photos from your phone | Bandeja de entrada: {count} foto de tu teléfono \| Bandeja de entrada: {count} fotos de tu teléfono | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.body` | Photos sent from your phone. Each waits 7 days and counts toward your storage until you add or delete it. | Fotos enviadas desde tu teléfono. Cada una espera 7 días y cuenta para tu almacenamiento hasta que la agregues o la elimines. | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.empty` | Nothing is waiting. | No hay nada en espera. | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.list` | Photos waiting in the inbox | Fotos en espera en la bandeja de entrada | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.from` | {size} · from {device} | {size} · de {device} | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.expiresIn` | Expires in {count} day \| Expires in {count} days | Vence en {count} día \| Vence en {count} días | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.add.label` | Add {name} to the gallery | Agregar a la galería: {name} | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.delete.label` | Delete {name} from the inbox | Eliminar {name} de la bandeja de entrada | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.added` | {count} added to the gallery. \| {count} added to the gallery. | Se agregó {count} a la galería. \| Se agregaron {count} a la galería. | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.full` | The gallery is full: {count} photo is still in the inbox. \| The gallery is full: {count} photos are still in the inbox. | La galería está llena: {count} foto sigue en la bandeja de entrada. \| La galería está llena: {count} fotos siguen en la bandeja de entrada. | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.gone` | This photo is no longer on the server. | Esta foto ya no está en el servidor. | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.downloadFailed` | Couldn't download it. Try again. | No se pudo descargar. Intenta de nuevo. | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.notConfirmed` | Added to the gallery, but the save could not be confirmed, so it stays here too. Delete it once you see it in the gallery. | Se agregó a la galería, pero no se pudo confirmar que se guardó, así que también se queda aquí. Elimínala cuando la veas en la galería. | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.notCleared` | Added to the gallery, but it couldn't be cleared from the inbox. Delete it here. | Se agregó a la galería, pero no se pudo quitar de la bandeja de entrada. Elimínala aquí. | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.deleteFailed` | Couldn't delete it. Try again. | No se pudo eliminar. Intenta de nuevo. | Editor: files, sync and storage |
| `editor/files/files.pair.body` | Connect your phone straight to this browser. No account needed, and photos don’t go through a server. | Conecta tu teléfono directamente a este navegador. No necesitas una cuenta y las fotos no pasan por un servidor. | Editor: files, sync and storage |
| `editor/files/files.pair.qr` | QR code for pairing a phone | Código QR para vincular un teléfono | Editor: files, sync and storage |
| `editor/files/files.pair.expiresIn` | Expires in {time} | Vence en {time} | Editor: files, sync and storage |
| `editor/files/files.pair.useInbox` | Use the Transfer inbox instead | Mejor usar la bandeja de entrada de Transferir | Editor: files, sync and storage |
| `editor/files/files.pair.onlineOff` | Pairing is off while everything stays in your browser. It asks a server to introduce your two devices, and photos then leave this tab. | Vincular está desactivado mientras todo se quede en tu navegador. Al vincular, un servidor presenta tus dos dispositivos y después las fotos salen de esta pestaña. | Editor: files, sync and storage |
| `editor/files/files.pair.onlineOff.computer` | Turn on online features in Settings › Security to pair. | Para vincular, activa las funciones en línea en Configuración › Seguridad. | Editor: files, sync and storage |
| `editor/files/files.pair.noServer` | Pairing isn't available in this build of Image Horse. | Esta versión de Image Horse no permite vincular dispositivos. | Editor: files, sync and storage |
| `editor/files/files.pair.unreachable.title` | Couldn't connect the two devices | No se pudieron conectar los dos dispositivos | Editor: files, sync and storage |
| `editor/files/files.pair.unreachable.body` | They didn't reach each other within 15 seconds. Some networks (offices, schools, some mobile carriers) block direct connections, and Image Horse doesn't relay photos through a server. Putting both on the same Wi-Fi usually works. | No se encontraron en 15 segundos. Algunas redes (oficinas, escuelas, algunas compañías de telefonía) bloquean las conexiones directas, e Image Horse no pasa fotos por un servidor. Suele funcionar si conectas los dos a la misma red Wi-Fi. | Editor: files, sync and storage |
| `editor/files/files.pair.tampered.title` | This connection couldn't be verified | No se pudo verificar esta conexión | Editor: files, sync and storage |
| `editor/files/files.pair.busy.title` | Too many people are pairing right now | Hay demasiadas personas vinculando dispositivos en este momento | Editor: files, sync and storage |
| `editor/files/files.pair.busy.body` | Try again in a minute. | Intenta de nuevo en un minuto. | Editor: files, sync and storage |
| `editor/files/files.pair.cannotStart.body` | This browser may not support direct connections. | Es posible que este navegador no admita conexiones directas. | Editor: files, sync and storage |
| `editor/files/files.pair.computer.waiting.title` | Scan this with your phone's camera | Escanéalo con la cámara de tu teléfono | Editor: files, sync and storage |
| `editor/files/files.pair.computer.waiting.body` | The code works once. | El código funciona una sola vez. | Editor: files, sync and storage |
| `editor/files/files.pair.computer.connecting` | Phone found. Connecting… | Se encontró el teléfono. Conectando… | Editor: files, sync and storage |
| `editor/files/files.pair.computer.connected.body` | Your phone and this computer are paired. Keep both open. | Tu teléfono y esta computadora están vinculados. Deja los dos abiertos. | Editor: files, sync and storage |
| `editor/files/files.pair.computer.expired.body` | Codes last 5 minutes. Make a new one to try again. | Los códigos duran 5 minutos. Crea uno nuevo para intentar de nuevo. | Editor: files, sync and storage |
| `editor/files/files.pair.computer.tampered.body` | The handshake didn't match the QR code, so it was dropped before anything connected. Make a new code and scan it again. | La conexión no coincidió con el código QR, así que se cortó antes de conectar nada. Crea un código nuevo y escanéalo. | Editor: files, sync and storage |
| `editor/files/files.pair.phone.fromCode` | This page was opened from a pairing code. | Esta página se abrió con un código para vincular. | Editor: files, sync and storage |
| `editor/files/files.pair.phone.connected.body` | Paired with your computer. Keep this page open. | Vinculado con tu computadora. Deja esta página abierta. | Editor: files, sync and storage |
| `editor/files/files.pair.phone.expired.title` | This code has expired or was already used | Este código venció o ya se usó | Editor: files, sync and storage |
| `editor/files/files.pair.phone.expired.body` | Make a new one on the computer and scan it again. | Crea uno nuevo en la computadora y escanéalo. | Editor: files, sync and storage |
| `editor/files/files.pair.phone.tampered.body` | The handshake didn't match the QR code, so it was dropped before anything connected. Make a new code on the computer and scan it again. | La conexión no coincidió con el código QR, así que se cortó antes de conectar nada. Crea un código nuevo en la computadora y escanéalo. | Editor: files, sync and storage |
| `editor/files/files.pair.phone.disconnected` | The computer disconnected | La computadora se desconectó | Editor: files, sync and storage |
| `editor/files/files.pair.phone.ended` | Close this to keep using the gallery. | Cierra esto para seguir usando la galería. | Editor: files, sync and storage |
| `editor/files/files.pair.phone.useInbox` | Send through the Transfer inbox instead | Mejor enviar por la bandeja de entrada de Transferir | Editor: files, sync and storage |
| `editor/files/files.pair.send.title` | Send to phone. Sends the originals; edits aren't included. | Enviar al teléfono. Se envían los originales, sin las ediciones. | Editor: files, sync and storage |
| `editor/files/files.pair.send.some` | Send {number} to phone | Enviar {number} al teléfono | Editor: files, sync and storage |
| `editor/files/files.pair.send.some.title` | Send {number} to phone. Sends the originals; edits aren't included. | Enviar {number} al teléfono. Se envían los originales, sin las ediciones. | Editor: files, sync and storage |
| `editor/files/files.pair.dialog.in` | Photos from your paired device. | Fotos de tu dispositivo vinculado. | Editor: files, sync and storage |
| `editor/files/files.pair.dialog.out` | Photos to your paired device. | Fotos para tu dispositivo vinculado. | Editor: files, sync and storage |
| `editor/files/files.pair.accept.some` | Accept {number} | Aceptar {number} | Editor: files, sync and storage |
| `editor/files/files.pair.size.kb` | {size} KB | {size} KB | Editor: files, sync and storage |
| `editor/files/files.pair.size.mb` | {size} MB | {size} MB | Editor: files, sync and storage |
| `editor/files/files.pair.batch` | {count} photo ({size}) \| {count} photos ({size}) | {count} foto ({size}) \| {count} fotos ({size}) | Editor: files, sync and storage |
| `editor/files/files.pair.progress.photo` | Photo {index} of {total}: {name} | Foto {index} de {total}: {name} | Editor: files, sync and storage |
| `editor/files/files.pair.progress.size` | {done} of {total} | {done} de {total} | Editor: files, sync and storage |
| `editor/files/files.pair.failed` | {name}: {error} | {name}: {error} | Editor: files, sync and storage |
| `editor/files/files.pair.failed.more` | {count} more weren't added. \| {count} more weren't added. | No se agregó {count} más. \| No se agregaron {count} más. | Editor: files, sync and storage |
| `editor/files/files.pair.offer.title` | {from} wants to send {photos} | {from} quiere enviar {photos} | Editor: files, sync and storage |
| `editor/files/files.pair.offer.noRoom` | Your gallery has room for {room} more, so {count} won't fit. \| Your gallery has room for {room} more, so {count} won't fit. | En tu galería solo hay lugar para {room} más, así que {count} no cabe. \| En tu galería solo hay lugar para {room} más, así que {count} no caben. | Editor: files, sync and storage |
| `editor/files/files.pair.offer.skipped` | {name} can't come: {reason}. | No se puede recibir {name}: {reason}. | Editor: files, sync and storage |
| `editor/files/files.pair.offer.skipped.more` | {count} more can't come. \| {count} more can't come. | No se puede recibir {count} más. \| No se pueden recibir {count} más. | Editor: files, sync and storage |
| `editor/files/files.pair.receiving` | Receiving from {from} | Recibiendo de: {from} | Editor: files, sync and storage |
| `editor/files/files.pair.discarded` | The photo in progress was discarded. | Se descartó la foto que estaba en camino. | Editor: files, sync and storage |
| `editor/files/files.pair.addedBefore` | {count} photo was added before that. \| {count} photos were added before that. | Antes de eso se agregó {count} foto. \| Antes de eso se agregaron {count} fotos. | Editor: files, sync and storage |
| `editor/files/files.pair.in.added` | {count} photo added to your gallery \| {count} photos added to your gallery | Se agregó {count} foto a tu galería \| Se agregaron {count} fotos a tu galería | Editor: files, sync and storage |
| `editor/files/files.pair.in.noRoom` | {count} didn't fit: the gallery is full. \| {count} didn't fit: the gallery is full. | {count} no cupo: la galería está llena. \| {count} no cupieron: la galería está llena. | Editor: files, sync and storage |
| `editor/files/files.pair.in.declined` | Declined. Nothing was added. | Rechazaste el envío. No se agregó nada. | Editor: files, sync and storage |
| `editor/files/files.pair.in.canceled` | {from} canceled | {from} canceló el envío | Editor: files, sync and storage |
| `editor/files/files.pair.in.refused.phone` | Photos from your phone were refused | No se aceptaron las fotos de tu teléfono | Editor: files, sync and storage |
| `editor/files/files.pair.in.refused.computer` | Photos from your computer were refused | No se aceptaron las fotos de tu computadora | Editor: files, sync and storage |
| `editor/files/files.pair.refused.malformed` | The list of photos it sent didn't make sense. | No se pudo entender la lista de fotos que envió. | Editor: files, sync and storage |
| `editor/files/files.pair.refused.overBatch` | It offered {count} photos, over the {max} a batch. \| It offered {count} photos, over the {max} a batch. | Ofreció {count} foto y el máximo por envío es {max}. \| Ofreció {count} fotos y el máximo por envío es {max}. | Editor: files, sync and storage |
| `editor/files/files.pair.refused.noPhotos` | None of them are photos this gallery can take. | Esta galería no puede recibir ninguna de ellas. | Editor: files, sync and storage |
| `editor/files/files.pair.refused.full` | Your gallery is full. | Tu galería está llena. | Editor: files, sync and storage |
| `editor/files/files.pair.editsNote` | Sends the original photos. Edits aren't included unless you export the photo first. | Se envían las fotos originales. Las ediciones no se incluyen, a menos que primero exportes la foto. | Editor: files, sync and storage |
| `editor/files/files.pair.out.skipped` | {name} can't go: {reason}. | No se puede enviar {name}: {reason}. | Editor: files, sync and storage |
| `editor/files/files.pair.out.skipped.more` | {count} more can't go. \| {count} more can't go. | No se puede enviar {count} más. \| No se pueden enviar {count} más. | Editor: files, sync and storage |
| `editor/files/files.pair.out.preparing` | Getting {count} photo ready… \| Getting {count} photos ready… | Preparando {count} foto… \| Preparando {count} fotos… | Editor: files, sync and storage |
| `editor/files/files.pair.out.waiting.phone` | Waiting for your phone to accept… | Esperando a que tu teléfono acepte… | Editor: files, sync and storage |
| `editor/files/files.pair.out.waiting.computer` | Waiting for your computer to accept… | Esperando a que tu computadora acepte… | Editor: files, sync and storage |
| `editor/files/files.pair.out.sent` | {count} photo sent \| {count} photos sent | Se envió {count} foto \| Se enviaron {count} fotos | Editor: files, sync and storage |
| `editor/files/files.pair.out.sentSome` | {count} of {total} sent \| {count} of {total} sent | Se envió {count} de {total} \| Se enviaron {count} de {total} | Editor: files, sync and storage |
| `editor/files/files.pair.out.noRoom.phone` | {count} didn't fit: your phone's gallery is full. \| {count} didn't fit: your phone's gallery is full. | {count} no cupo: la galería de tu teléfono está llena. \| {count} no cupieron: la galería de tu teléfono está llena. | Editor: files, sync and storage |
| `editor/files/files.pair.out.noRoom.computer` | {count} didn't fit: your computer's gallery is full. \| {count} didn't fit: your computer's gallery is full. | {count} no cupo: la galería de tu computadora está llena. \| {count} no cupieron: la galería de tu computadora está llena. | Editor: files, sync and storage |
| `editor/files/files.pair.out.full.phone` | Your phone's gallery is full. Nothing was sent. | La galería de tu teléfono está llena. No se envió nada. | Editor: files, sync and storage |
| `editor/files/files.pair.out.full.computer` | Your computer's gallery is full. Nothing was sent. | La galería de tu computadora está llena. No se envió nada. | Editor: files, sync and storage |
| `editor/files/files.pair.out.busy.phone` | Your phone is busy with other photos. Try again in a moment. | Tu teléfono está ocupado con otras fotos. Intenta de nuevo en un momento. | Editor: files, sync and storage |
| `editor/files/files.pair.out.busy.computer` | Your computer is busy with other photos. Try again in a moment. | Tu computadora está ocupada con otras fotos. Intenta de nuevo en un momento. | Editor: files, sync and storage |
| `editor/files/files.pair.out.refused.phone` | Your phone refused them. Nothing was sent. | Tu teléfono no las aceptó. No se envió nada. | Editor: files, sync and storage |
| `editor/files/files.pair.out.refused.computer` | Your computer refused them. Nothing was sent. | Tu computadora no las aceptó. No se envió nada. | Editor: files, sync and storage |
| `editor/files/files.pair.out.declined.phone` | Your phone declined. Nothing was sent. | Se rechazó el envío en tu teléfono. No se envió nada. | Editor: files, sync and storage |
| `editor/files/files.pair.out.declined.computer` | Your computer declined. Nothing was sent. | Se rechazó el envío en tu computadora. No se envió nada. | Editor: files, sync and storage |
| `editor/files/files.pair.out.lost` | The photo in progress didn't arrive. | La foto que estaba en camino no llegó. | Editor: files, sync and storage |
| `editor/files/files.pair.out.arrived` | {count} photo did. \| {count} photos did. | {count} foto sí llegó. \| {count} fotos sí llegaron. | Editor: files, sync and storage |
| `editor/files/files.pair.reason.tooBig` | {size} MB, over the {limit} MB limit for one photo | pesa {size} MB y el límite es de {limit} MB por foto | Editor: files, sync and storage |
| `editor/files/files.pair.reason.notPhoto` | not a photo Image Horse can open | no es una foto que Image Horse pueda abrir | Editor: files, sync and storage |
| `editor/files/files.pair.reason.overBatch` | over the {max} photos you can send at once | pasa del máximo de {max} fotos por envío | Editor: files, sync and storage |
| `editor/files/files.pair.reason.noOriginal` | its original isn't on this device | su original no está en este dispositivo | Editor: files, sync and storage |
| `editor/files/files.pair.reason.changed` | It changed on the way (the check didn't match), so it was dropped. | Cambió en el camino (la verificación no coincidió), así que se descartó. | Editor: files, sync and storage |
| `editor/files/files.pair.reason.wrongSize` | It was a different size than it said, so it was dropped. | Su tamaño no era el que indicaba, así que se descartó. | Editor: files, sync and storage |
| `editor/files/files.pair.reason.neverArrived` | It never arrived. | Nunca llegó. | Editor: files, sync and storage |
| `editor/files/files.pair.reason.full` | The gallery is full. | La galería está llena. | Editor: files, sync and storage |
| `editor/files/files.pair.reason.notAdded` | Couldn't add it to the gallery. | No se pudo agregar a la galería. | Editor: files, sync and storage |
| `editor/files/files.pair.reason.cannotAdd` | This page can't add photos right now. | Esta página no puede agregar fotos en este momento. | Editor: files, sync and storage |
| `editor/files/files.beta.connections.blurb` | Preview AI app setup, account access boundaries and example prompts. It is built, but switched off on our server until we have checked it by hand, so no app can connect yet. To ask for it, open an issue at github.com/chrislanejones/rust-wasm-photo-tool. | Conoce cómo se configurarán las apps de IA, los límites de acceso a la cuenta y mensajes de ejemplo. La función está lista, pero desactivada en nuestro servidor hasta que la revisemos a mano, así que ninguna app puede conectarse todavía. Para pedirla, abre un issue en github.com/chrislanejones/rust-wasm-photo-tool. | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.beta.trash.blurb` | Deleting a share link moves it to a Trash at the bottom of Settings › Shared instead of removing it. It stops working at once, and you can restore it for 7 days (30 on Pro). Trash still counts toward your storage until it is emptied. | Al eliminar un enlace compartido, pasa a una Papelera al final de Configuración › Compartidos en vez de borrarse. Deja de funcionar de inmediato y puedes restaurarlo durante 7 días (30 con Pro). La Papelera cuenta para tu almacenamiento hasta que se vacía. | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.beta.transfer.label` | Send photos from your phone | Enviar fotos desde tu teléfono | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.beta.transfer.blurb` | On your phone, Settings gets a Send to computer button. Photos you send wait in an Inbox in the editor's gallery for 7 days, and count toward your storage until you add or delete them. Turn this on on both devices. | En tu teléfono, Configuración muestra un botón Enviar a la computadora. Las fotos que envías esperan 7 días en una bandeja de entrada, en la galería del editor, y cuentan para tu almacenamiento hasta que las agregues o las elimines. Activa esto en los dos dispositivos. | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.beta.pair.blurb` | The gallery gets a Pair a phone button. It shows a QR code; scan it with your phone's camera and the two connect directly, with no sign-in. Then Send to phone in the gallery, or Send photos to computer on the phone, moves photos either way, straight between the two. Needs online features on, on both devices. | La galería muestra un botón Vincular un teléfono. Al abrirlo aparece un código QR: escanéalo con la cámara de tu teléfono y los dos se conectan directamente, sin iniciar sesión. Después, Enviar al teléfono, en la galería, o Enviar fotos a la computadora, en el teléfono, pasan fotos directamente de uno a otro. Necesita las funciones en línea activadas en los dos dispositivos. | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.beta.smartBrush.blurb` | Paint strokes that stop at an edge instead of running over it. The engine side is tested; what nobody has judged is the feel — whether a stroke stops where you expect. | Pinta trazos que se detienen en un borde en vez de pasarse. El motor ya está probado; lo que nadie ha evaluado es cómo se siente: si el trazo se detiene donde esperas. | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.beta.photoInfo.label` | Photo info, handled by the engine | Datos de la foto, a cargo del motor | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.beta.photoInfo.blurb` | Reads, strips and keeps your photos' camera info (EXIF and location) with the app's Rust engine instead of JavaScript. It is checked against the old way on every photo; if the two ever disagree you get the old result, and the difference is noted in Diagnostics. | Lee, quita y conserva los datos de cámara de tus fotos (EXIF y ubicación) con el motor en Rust de la app en vez de JavaScript. En cada foto se compara con el método anterior; si no coinciden, se usa el resultado anterior y la diferencia se anota en Diagnóstico. | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.beta.pageSpeed.blurb` | Auto Compress aims for the size Google PageSpeed actually allows for each photo — bytes against pixels — instead of a flat 200 KB. | La compresión automática busca el tamaño que Google PageSpeed de verdad permite para cada foto (bytes según sus píxeles) en vez de 200 KB fijos. | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.beta.branches.blurb` | Undo a few steps and then make a different edit, and the steps you undid are kept as a branch under History instead of thrown away. Click one to go back to it. Branches are saved with the photo and come back after a reload; on large photos there is often no room to keep one. | Si deshaces unos pasos y luego haces otra edición, los pasos que deshiciste se conservan como una rama en Historial en vez de perderse. Haz clic en una para volver a ella. Las ramas se guardan con la foto y siguen ahí al recargar; en fotos grandes muchas veces no hay espacio para conservar una. | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.beta.heic.label` | Open iPhone photos (HEIC) | Abrir fotos de iPhone (HEIC) | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.beta.heic.blurb` | Open the .heic photos an iPhone takes. They open like any other photo, camera info and all, and save as WebP. The first one takes a moment: a 2 MB decoder downloads then, and only then. | Abre las fotos .heic que toma un iPhone. Se abren como cualquier otra foto, con sus datos de cámara, y se guardan como WebP. La primera tarda un poco: solo en ese momento se descarga un decodificador de 2 MB. | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.beta.gpuBlur.label` | Blur on the graphics card | Desenfoque en la tarjeta gráfica | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.beta.gpuBlur.blurb` | Runs a whole-image blur through WebGPU when your machine has real graphics hardware, instead of the CPU. Measured faster on one image at a time; a software adapter is refused, and any failure falls back to the CPU. | Desenfoca la imagen completa con WebGPU en vez de la CPU cuando tu equipo tiene una tarjeta gráfica de verdad. En las mediciones fue más rápido con una imagen a la vez; un adaptador por software no se acepta, y si algo falla se usa la CPU. | [Editor: settings/beta](shots/es/editor-settings-beta.webp) |
| `editor/files/files.network.aiGeneration` | \<b>Create AI Image\</b> — your prompt and any images go to an AI server. | \<b>Crear imagen con IA\</b>: tu descripción y las imágenes que adjuntes van a un servidor de IA. | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/files/files.network.aiTools` | \<b>{group} › {tool}\</b> — the image goes to an AI server. | \<b>{group} › {tool}\</b>: la imagen va a un servidor de IA. | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/files/files.network.backup` | \<b>Edit backup\</b> — the latest uploaded copy of each photo you edit is kept on our server, with its layers and undo history, so earlier versions are in it too. | \<b>Copia de seguridad de ediciones\</b>: en nuestro servidor se guarda la última copia subida de cada foto que editas, con sus capas y su historial de deshacer, así que también incluye las versiones anteriores. | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/files/files.network.settings` | \<b>Your settings\</b> — your preferences are kept on your account, so your devices match. Own switch: Settings › Sync. | \<b>Tu configuración\</b>: tus preferencias se guardan en tu cuenta para que tus dispositivos coincidan. Tiene su propio interruptor: Configuración › Sincronización. | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/files/files.network.colors` | \<b>Your saved colors\</b> — your saved swatches are kept on your account. Signed in only. | \<b>Tus colores guardados\</b>: las muestras que guardas se quedan en tu cuenta. Solo si iniciaste sesión. | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/files/files.network.share` | \<b>Share links\</b> — a flat copy is stored on our server for anyone with the link to see. | \<b>Enlaces compartidos\</b>: en nuestro servidor se guarda una copia acoplada que puede ver cualquiera que tenga el enlace. | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/files/files.network.transfer` | \<b>Send from phone\</b> — each photo is held on our server up to 7 days, until your computer takes it or you delete it. | \<b>Enviar desde el teléfono\</b>: cada foto se queda en nuestro servidor hasta 7 días, hasta que tu computadora la reciba o tú la elimines. | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/files/files.network.pair` | \<b>Phone pairing\</b> — our server holds both devices' network addresses for up to 35 minutes from the start (Cloudflare's STUN server sees them too); photos go device to device. | \<b>Vincular un teléfono\</b>: nuestro servidor guarda las direcciones de red de los dos dispositivos hasta 35 minutos desde el inicio (el servidor STUN de Cloudflare también las ve); las fotos van de un dispositivo a otro. | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/files/files.network.voice` | \<b>Voice commands\</b> — the audio of what you say after pressing the mic goes to your browser's maker to become text; never your photos, and nothing to our server. Own switch: Settings › Security › Voice commands. | \<b>Comandos de voz\</b>: el audio de lo que dices después de presionar el micrófono va al fabricante de tu navegador para convertirse en texto; nunca tus fotos, y nada llega a nuestro servidor. Tiene su propio interruptor: Configuración › Seguridad › Comandos de voz. | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/files/files.network.account` | \<b>Signing in\</b> — your email, to the sign-in provider. | \<b>Iniciar sesión\</b>: tu correo, al proveedor de inicio de sesión. | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/files/files.network.analytics` | \<b>Anonymous usage analytics\</b> — page views and feature counts, with cookies — never your photos or file names. | \<b>Estadísticas de uso anónimas\</b>: páginas vistas y cuántas veces se usa cada función, con cookies; nunca tus fotos ni los nombres de tus archivos. | [Editor: settings/security](shots/es/editor-settings-security.webp) |
| `editor/files/files.look.brightness` | Brightness {change} | Brillo {change} | Editor: files, sync and storage |
| `editor/files/files.look.contrast` | Contrast {change} | Contraste {change} | Editor: files, sync and storage |
| `editor/files/files.look.saturation` | Saturation {change} | Saturación {change} | Editor: files, sync and storage |
| `editor/files/files.look.shadows` | Shadows {change} | Sombras {change} | Editor: files, sync and storage |
| `editor/files/files.look.highlights` | Highlights {change} | Luces {change} | Editor: files, sync and storage |
| `editor/files/files.look.sharpen` | Sharpen {change} | Enfoque {change} | Editor: files, sync and storage |
| `editor/files/files.look.blur` | Blur {change} | Desenfoque {change} | Editor: files, sync and storage |
| `editor/files/files.look.sessions` | {count} session, last: {changes} \| {count} sessions, last: {changes} | {count} sesión, la última: {changes} \| {count} sesiones, la última: {changes} | Editor: files, sync and storage |
| `editor/files/files.look.points` | black {black}, white {white}, gamma {gamma} | negro {black}, blanco {white}, gamma {gamma} | Editor: files, sync and storage |
| `editor/files/files.look.then` | {first}; then {next} | {first}; luego {next} | Editor: files, sync and storage |
| `editor/files/files.look.presets` | {count} preset \| {count} presets, in order | {count} preajuste \| {count} preajustes, en orden | Editor: files, sync and storage |
| `editor/files/files.svg.notSvg` | That isn't SVG code. It should start with \<svg. | Eso no es código SVG. Debe empezar con \<svg. | Editor: files, sync and storage |
| `editor/files/files.svg.empty` | This \<svg> is empty. There is nothing inside it to draw. | Este \<svg> está vacío. No tiene nada que dibujar. | Editor: files, sync and storage |
| `editor/files/files.ai.timedOut` | The AI service didn't answer in time. Your photo is unchanged. | El servicio de IA no respondió a tiempo. Tu foto no cambió. | Editor: files, sync and storage |
| `editor/files/files.ai.onlineOff` | Online features are off, so nothing is sent. Turn them on in Settings › Security to use this. | Las funciones en línea están desactivadas, así que no se envía nada. Para usar esto, actívalas en Configuración › Seguridad. | Editor: files, sync and storage |
| `editor/files/files.ai.generate.onlineOff` | Online features are off, so nothing is sent. Turn them on in Settings › Security. | Las funciones en línea están desactivadas, así que no se envía nada. Actívalas en Configuración › Seguridad. | Editor: files, sync and storage |
| `editor/files/files.ai.referenceFailed` | Reference upload failed ({status}) | No se pudo subir la imagen de referencia ({status}) | Editor: files, sync and storage |
| `editor/files/files.share.onlineOff` | Online features are off, so nothing leaves this tab. | Las funciones en línea están desactivadas, así que nada sale de esta pestaña. | [Editor: create/ocr](shots/es/editor-create-ocr.webp) |
| `editor/files/files.share.uploadFailed` | Snapshot upload failed ({status}) | No se pudo subir la copia ({status}) | Editor: files, sync and storage |
| `editor/files/files.sync.outOfStep` | This version of Image Horse is out of step with the server. Reload to update it. | Esta versión de Image Horse no coincide con la del servidor. Recarga la página para actualizarla. | Editor: files, sync and storage |
| `editor/files/files.sync.tooLarge` | One of your synced documents is larger than the server accepts. | Uno de tus documentos sincronizados es más grande de lo que acepta el servidor. | Editor: files, sync and storage |
| `editor/files/files.sync.signedOut` | The server did not recognize your sign-in. Sign in again to resume syncing. | El servidor no reconoció tu sesión. Inicia sesión de nuevo para seguir sincronizando. | Editor: files, sync and storage |
| `editor/files/files.sync.keptChanging` | "{name}" kept changing on another device while this one was sending. | “{name}” seguía cambiando en otro dispositivo mientras este enviaba sus cambios. | Editor: files, sync and storage |
| `editor/files/files.tier.layers` | {limit} per image | {limit} por imagen | Editor: files, sync and storage |
| `editor/files/files.switch.notSaved` | The outgoing edits couldn't be saved ({name}). They are still in the canvas; select that photo to continue editing or try again. | No se pudieron guardar las ediciones de la foto anterior ({name}). Siguen en el lienzo: selecciona esa foto para seguir editando o intenta de nuevo. | Editor: files, sync and storage |
| `editor/files/files.open.tooLarge` | Image is too large to open ({width}x{height}, {megapixels} MP). The limit is {limit} MP. | La imagen es demasiado grande para abrirla ({width}x{height}, {megapixels} MP). El límite es de {limit} MP. | Editor: files, sync and storage |
| `editor/files/files.heic.noImage` | No image found in this HEIC file | No se encontró ninguna imagen en este archivo HEIC | Editor: files, sync and storage |
| `editor/files/files.heic.noSize` | HEIC image reports no usable size | La imagen HEIC no indica un tamaño que se pueda usar | Editor: files, sync and storage |
| `editor/files/files.heic.noWorker` | HEIC files are decoded in a Web Worker, and this browser wouldn't start one. | Los archivos HEIC se decodifican en un Web Worker y este navegador no pudo iniciar uno. | Editor: files, sync and storage |
| `editor/files/files.undoDepth.full` | Undo can go back the full {max} steps. | Puedes deshacer los {max} pasos completos. | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/files/files.undoDepth.all` | Undo can go back {max} steps. | Puedes deshacer {max} pasos. | [Editor: enhance/compress](shots/es/editor-enhance-compress.webp) |
| `editor/files/files.undoDepth.some` | Undo can go back about {count} step of {max}. Each step keeps a whole copy of this image, and the room for copies is fixed, so the bigger the image, the fewer fit. \| Undo can go back about {count} steps of {max}. Each step keeps a whole copy of this image, and the room for copies is fixed, so the bigger the image, the fewer fit. | Puedes deshacer cerca de {count} paso de {max}. Cada paso guarda una copia completa de esta imagen y el espacio para copias es fijo: mientras más grande la imagen, menos caben. \| Puedes deshacer cerca de {count} pasos de {max}. Cada paso guarda una copia completa de esta imagen y el espacio para copias es fijo: mientras más grande la imagen, menos caben. | Editor: files, sync and storage |

## Editor: voice (117)

| Line | English | Spanish | Where |
| --- | --- | --- | --- |
| `editor/voice/voice.where.device` | Commands, no AI · On this device | Comandos, sin IA · En este dispositivo | Editor: voice |
| `editor/voice/voice.where.service` | Commands, no AI · Browser's speech service | Comandos, sin IA · Servicio de voz del navegador | [Editor: settings/appearance](shots/es/editor-settings-appearance.webp) |
| `editor/voice/voice.again` | Didn't catch that, still listening | No te entendí, sigo escuchando | Editor: voice |
| `editor/voice/voice.typeIt` | Type a command, then press Enter | Escribe un comando y presiona Intro | Editor: voice |
| `editor/voice/voice.confirm.ask` | {label}? | ¿{label}? | Editor: voice |
| `editor/voice/voice.confirm.typed` | Press Enter to run it, Escape to cancel | Presiona Intro para hacerlo o Esc para cancelar | Editor: voice |
| `editor/voice/voice.editWords.title` | Stop listening and edit the words | Dejar de escuchar y editar las palabras | Editor: voice |
| `editor/voice/voice.stop.title` | Stop listening and run what was heard | Dejar de escuchar y hacer lo que se oyó | Editor: voice |
| `editor/voice/voice.tip` | Try “zoom in”, “brush”, “undo”. Say “what can I say” for more. | Prueba con “acercar”, “pincel” o “deshacer”. Di “qué puedo decir” para ver más. | Editor: voice |
| `editor/voice/voice.field.placeholder` | Type a command, e.g. zoom in | Escribe un comando, p. ej., acercar | Editor: voice |
| `editor/voice/voice.try` | Try: | Prueba: | Editor: voice |
| `editor/voice/voice.error.noSpeech` | Didn't hear anything — try again, or type it | No se oyó nada. Intenta de nuevo o escríbelo | Editor: voice |
| `editor/voice/voice.error.noMic` | No microphone found — check it's connected and not in use | No se encontró un micrófono. Revisa que esté conectado y que nada más lo use | Editor: voice |
| `editor/voice/voice.error.blocked` | Microphone blocked — allow it from the lock icon in the address bar, or type it | Micrófono bloqueado. Permítelo desde el candado de la barra de direcciones, o escríbelo | Editor: voice |
| `editor/voice/voice.error.noStart` | The microphone didn't start — check the mic permission in the address bar, or type it | El micrófono no se inició. Revisa el permiso en la barra de direcciones, o escríbelo | Editor: voice |
| `editor/voice/voice.error.offline` | You're offline — the browser's speech service needs a connection. Type it instead | No tienes conexión y el servicio de voz del navegador la necesita. Escríbelo | Editor: voice |
| `editor/voice/voice.error.network` | Couldn't reach the speech service — try again, or type it | No se pudo conectar con el servicio de voz. Intenta de nuevo o escríbelo | Editor: voice |
| `editor/voice/voice.error.stopped` | Voice stopped — try again, or type it | La voz se detuvo. Intenta de nuevo o escríbelo | Editor: voice |
| `editor/voice/voice.error.nothingHeld` | Didn't hear anything — try again | No se oyó nada. Intenta de nuevo | Editor: voice |
| `editor/voice/voice.error.deviceOnly` | Voice is set to this device only, and on-device speech isn't ready | La voz está en “Solo este dispositivo”, y el reconocimiento en el dispositivo no está listo | Editor: voice |
| `editor/voice/voice.error.noRecognizer` | No speech recognition here — type a command | Aquí no hay reconocimiento de voz. Escribe un comando | Editor: voice |
| `editor/voice/voice.miss.negated` | Heard “don't” or “not” — nothing ran | Se oyó un “no”, así que no se hizo nada | Editor: voice |
| `editor/voice/voice.miss.two` | Heard two different commands — pick one | Se oyeron dos comandos distintos. Elige uno | Editor: voice |
| `editor/voice/voice.miss.number` | Check the number, then press Enter | Revisa el número y presiona Intro | Editor: voice |
| `editor/voice/voice.unavailable` | {label} isn't available right now | “{label}” no está disponible ahora | Editor: voice |
| `editor/voice/voice.failed` | {label} didn't work — try again | “{label}” no funcionó. Intenta de nuevo | Editor: voice |
| `editor/voice/voice.repeat.never` | Won't repeat {label} | “{label}” no se repite | Editor: voice |
| `editor/voice/voice.log.asked` | {label}? (asked first) | ¿{label}? (se preguntó antes) | Editor: voice |
| `editor/voice/voice.steps.photoChanged` | Stopped after {done} of {total} — the photo changed | Se detuvo en {done} de {total} porque cambió la foto | Editor: voice |
| `editor/voice/voice.steps.partly` | Did {done} of {total}. Then: {why} | Se hizo {done} de {total}. Luego: {why} | Editor: voice |
| `editor/voice/voice.batch` | Voice edits one photo — leave Batch first | La voz edita una sola foto. Sal de Lote primero | Editor: voice |
| `editor/voice/voice.mask` | Finish painting the layer mask first | Termina primero de pintar la máscara de capa | Editor: voice |
| `editor/voice/voice.value.most` | {value} (the most) | {value} (el máximo) | Editor: voice |
| `editor/voice/voice.value.least` | {value} (the least) | {value} (el mínimo) | Editor: voice |
| `editor/voice/voice.pick.brush` | That's the Brush's — say “select brush” first | Eso es del Pincel. Di primero “usa el pincel” | Editor: voice |
| `editor/voice/voice.pick.eraser` | That's the Eraser's — say “select eraser” first | Eso es del Borrador. Di primero “usa el borrador” | Editor: voice |
| `editor/voice/voice.pick.opacity` | Opacity works with Brush, Pen, Text or Eraser — pick one first | La opacidad funciona con Pincel, Pluma, Texto o Borrador. Elige uno primero | Editor: voice |
| `editor/voice/voice.pick.hardness` | Hardness works with the Brush or the Eraser — pick one first | La dureza funciona con el Pincel o el Borrador. Elige uno primero | Editor: voice |
| `editor/voice/voice.noOpacity` | Magic Eraser has no opacity | El Borrador mágico no tiene opacidad | Editor: voice |
| `editor/voice/voice.penNoSize` | The Pen has no brush size | La Pluma no tiene tamaño de pincel | Editor: voice |
| `editor/voice/voice.quarterTurns` | Rotate turns a quarter at a time — say rotate left or rotate right | La foto gira de cuarto en cuarto. Di “gira a la izquierda” o “gira a la derecha” | Editor: voice |
| `editor/voice/voice.edit.nothingPicked` | Nothing is selected — draw something, or click a shape first | No hay nada seleccionado. Dibuja algo o haz clic en una forma primero | Editor: voice |
| `editor/voice/voice.edit.none` | There's no {thing} on this layer | En esta capa no hay {thing} | Editor: voice |
| `editor/voice/voice.edit.several` | There's more than one {thing} — click the one you mean first | Hay más de uno ({thing}). Haz clic primero en el que quieres | Editor: voice |
| `editor/voice/voice.edit.textOutline` | Text has no outline — only shapes do | El texto no tiene contorno, solo las formas | Editor: voice |
| `editor/voice/voice.edit.lineEdge` | A line is all edge — delete it instead | Una línea es solo contorno. Mejor bórrala | Editor: voice |
| `editor/voice/voice.edit.nothingLeft` | There'd be nothing left to see — fill it with a color first | No quedaría nada que ver. Rellénala primero de un color | Editor: voice |
| `editor/voice/voice.edit.noOutline` | It has no outline yet — say “add an outline” | Todavía no tiene contorno. Di “agrega un contorno” | Editor: voice |
| `editor/voice/voice.edit.drawnLine` | A drawn line can't be changed by voice yet — only moved, copied or deleted | Un trazo a mano aún no se puede cambiar con la voz, solo mover, copiar o borrar | Editor: voice |
| `editor/voice/voice.edit.smallest` | That's as small as it goes | Ya no se puede achicar más | Editor: voice |
| `editor/voice/voice.edit.textOnTop` | Text is always on top of the shapes | El texto siempre está encima de las formas | Editor: voice |
| `editor/voice/voice.edit.atFront` | It's already at the front | Ya está al frente | Editor: voice |
| `editor/voice/voice.edit.noDraw` | Couldn't draw on this layer | No se pudo dibujar en esta capa | Editor: voice |
| `editor/voice/voice.edit.noWrite` | Couldn't write on this layer | No se pudo escribir en esta capa | Editor: voice |
| `editor/voice/voice.edit.unavailable` | That isn't available right now | Eso no está disponible ahora | Editor: voice |
| `editor/voice/voice.layer.background` | The background layer is on — pick the photo's layer first | Está activa la capa de fondo. Elige primero la capa de la foto | Editor: voice |
| `editor/voice/voice.layer.hidden` | This layer is hidden — say “show layer” first | Esta capa está oculta. Di primero “muestra la capa” | Editor: voice |
| `editor/voice/voice.layer.onlyThatWay` | That's the only layer that way | No hay más capas en esa dirección | Editor: voice |
| `editor/voice/voice.layer.plan` | Checking your plan — try again in a moment | Estamos revisando tu plan. Intenta de nuevo en un momento | Editor: voice |
| `editor/voice/voice.layer.limit` | Layer limit reached ({limit}) | Llegaste al límite de capas ({limit}) | Editor: voice |
| `editor/voice/voice.layer.top` | It's already the top layer | Ya es la capa de más arriba | Editor: voice |
| `editor/voice/voice.layer.bottom` | It's already the bottom layer | Ya es la capa de más abajo | Editor: voice |
| `editor/voice/voice.layer.showing` | This layer is already showing | Esta capa ya se ve | Editor: voice |
| `editor/voice/voice.layer.isHidden` | This layer is already hidden | Esta capa ya está oculta | Editor: voice |
| `editor/voice/voice.layer.allShowing` | Every layer is already showing | Todas las capas ya se ven | Editor: voice |
| `editor/voice/voice.auto.unavailable` | Auto isn't available right now | El ajuste automático no está disponible ahora | Editor: voice |
| `editor/voice/voice.preset.none` | There's no {name} preset | No existe el preajuste {name} | Editor: voice |
| `editor/voice/voice.size.whichIt` | “It” could be the selected shape — say “resize the photo” | “Esto” podría ser la forma seleccionada. Di “redimensiona la foto” | Editor: voice |
| `editor/voice/voice.size.sameShape` | The photo is already that shape | La foto ya tiene esa proporción | Editor: voice |
| `editor/voice/voice.size.same` | The photo is already that size | La foto ya tiene ese tamaño | Editor: voice |
| `editor/voice/voice.size.only` | The photo is only {w} by {h} pixels | La foto solo mide {w} por {h} píxeles | Editor: voice |
| `editor/voice/voice.size.tooMuch` | That's more than there is — the photo is {w} by {h} pixels | Eso es más de lo que hay. La foto mide {w} por {h} píxeles | Editor: voice |
| `editor/voice/voice.size.stretch` | That would stretch the photo — say “resize to {w} wide”, or crop it first | Eso deformaría la foto. Di “redimensiona a {w} de ancho”, o recórtala primero | Editor: voice |
| `editor/voice/voice.size.tooBig` | That's too big — {max} pixels a side is the most | Es demasiado grande. El máximo es {max} píxeles por lado | Editor: voice |
| `editor/voice/voice.size.noBox` | Draw a crop box first, or say “crop to a square” | Dibuja primero un recuadro de recorte, o di “recorta en cuadrado” | Editor: voice |
| `editor/voice/voice.size.unavailable` | Resize isn't available right now | Cambiar el tamaño no está disponible ahora | Editor: voice |
| `editor/voice/voice.size.notSaved` | Resized, but it couldn't be saved — undo and try again | Se cambió el tamaño, pero no se pudo guardar. Deshaz e intenta de nuevo | Editor: voice |
| `editor/voice/voice.size.qualityRange` | Quality goes from 10 to 100 | La calidad va de 10 a 100 | Editor: voice |
| `editor/voice/voice.size.qualityAlready` | Quality is already {value} | La calidad ya es {value} | Editor: voice |
| `editor/voice/voice.export.unavailable` | Export isn't available right now | Exportar no está disponible ahora | Editor: voice |
| `editor/voice/voice.export.open` | Export is already open — pick it there | Exportar ya está abierto. Elígelo ahí | Editor: voice |
| `editor/voice/voice.export.noAvif` | This browser can't write AVIF — say WebP or JPEG | Este navegador no puede crear AVIF. Di WebP o JPEG | Editor: voice |
| `editor/voice/voice.export.pngQuality` | PNG keeps every pixel, so it has no quality — say JPEG or WebP | PNG conserva cada píxel, así que no tiene calidad. Di JPEG o WebP | Editor: voice |
| `editor/voice/voice.export.notOpened` | {why} — Export wasn't opened | {why}. Exportar no se abrió | Editor: voice |
| `editor/voice/voice.export.photoChanged` | The photo changed, so Export wasn't opened | La foto cambió, así que Exportar no se abrió | Editor: voice |
| `editor/voice/voice.export.didntOpen` | Export didn't open — try again | Exportar no se abrió. Intenta de nuevo | Editor: voice |
| `editor/voice/voice.help.body` | Press Voice or \<alt>Alt\</alt> \<key>M\</key> and say one. Hold either to talk, and let go to run it. | Presiona Voz o \<alt>Alt\</alt> \<key>M\</key> y di un comando. Mantén presionado para hablar y suelta para hacerlo. | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.help.englishToo` | English commands work in every language. | Los comandos en inglés también funcionan. | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.help.onNow` | {title} (on now) | {title} (activo) | Editor: voice |
| `editor/voice/voice.help.recent.note` | Kept for this session only — never saved or sent. | Solo durante esta sesión. No se guarda ni se envía. | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.help.diagnostics` | Diagnostics on · {count} events, this tab only | Diagnóstico activado · {count} eventos, solo en esta pestaña | Editor: voice |
| `editor/voice/voice.help.palette` | Anything in the command palette | Todo lo de la paleta de comandos | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.help.palette.body` | Say a tool or a Settings page by its name, the way the palette (\<alt>Alt\</alt> \<key>,\</key>) lists it. | Di una herramienta o una página de Configuración por su nombre, tal como aparece en la paleta (\<alt>Alt\</alt> \<key>,\</key>). | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.draw` | Any shape or arrow, in the middle, selected | Cualquier forma o flecha, en el centro y seleccionada | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.drawMore` | Say its size, color and place too | Di también el tamaño, el color y el lugar | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.write` | Text on the photo, word for word | Texto en la foto, palabra por palabra | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.order` | Above or below other shapes | Encima o debajo de otras formas | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.all` | Every one on the layer (a delete asks first) | Todas las de la capa (antes de borrar, pregunta) | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.delete` | Remove it (say undo to bring it back) | La borra (di “deshacer” para recuperarla) | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.brighter` | Brightness, a step at a time | Brillo, paso a paso | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.cropShape` | Any shape, from the middle | Cualquier proporción, desde el centro | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.cropFrom` | Choose which part to keep | Elige qué parte se queda | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.cropOff` | Cut from one side, or all of them | Corta de un lado, o de todos | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.quality` | How much a JPEG, WebP or AVIF keeps | Cuánto conserva un JPEG, WebP o AVIF | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.exportAs` | Opens Export with that picked | Abre Exportar con eso elegido | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.layerAdd` | A new layer above this one | Una capa nueva encima de esta | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.layerOpacity` | How see-through the layer is | Qué tan transparente es la capa | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.zoomHome` | Back to 100 %, like Alt + 0 | Vuelve al 100 %, como Alt + 0 | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.rotateLeft` | Turn the photo a quarter turn | Gira la foto un cuarto de vuelta | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.rotate` | Turn it right, in quarter turns | La gira a la derecha, de cuarto en cuarto | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.brushSize` | The brush's size, with Brush on | El tamaño del pincel, con Pincel activo | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.opacity` | Brush, Pen, Text or Eraser opacity | Opacidad de Pincel, Pluma, Texto o Borrador | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.hardness` | How crisp the brush's edge is | Qué tan definido es el borde del pincel | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.eraserSize` | The Eraser's size, with Eraser on | El tamaño del borrador, con Borrador activo | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.eraserHardness` | How crisp the Eraser's edge is | Qué tan definido es el borde del borrador | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.brushColor` | The Brush's color: a swatch's name, like red or black | El color del Pincel: el nombre de una muestra, como rojo o negro | [Editor: voice help](shots/es/editor-voice-help.webp) |
| `editor/voice/voice.does.again` | The last command again (never a delete) | Otra vez el último comando (nunca un borrado) | [Editor: voice help](shots/es/editor-voice-help.webp) |

## Website: about (17)

| Line | English | Spanish | Where |
| --- | --- | --- | --- |
| `site/about/eyebrow` | About · one person, one horse | Acerca de · una persona, un caballo | [Website: /about](shots/es/site-about.webp) |
| `site/about/heading` | Named after a horse. The horse is real. | Lleva el nombre de un caballo. El caballo es real. | [Website: /about](shots/es/site-about.webp) |
| `site/about/lede` | Image Horse is one person’s project. It started as a way to crop and compress a photo without handing it to somebody else’s server, and the browser turned out to be capable of far more than that. The idea hasn’t changed: editing that is simple enough to start in a tab and private enough to keep your pictures on your own device while you work. \<a>Try it in the editor\</a> | Image Horse es el proyecto de una sola persona. Empezó como una forma de recortar y comprimir una foto sin entregarla al servidor de otro, y resultó que el navegador podía mucho más que eso. La idea no ha cambiado: una edición tan simple que empieza en una pestaña y tan privada que tus fotos se quedan en tu propio dispositivo mientras trabajas. \<a>Pruébalo en el editor\</a> | [Website: /about](shots/es/site-about.webp) |
| `site/about/closing.line` | The editor is free and needs no account. | El editor es gratis y no necesita cuenta. | [Website: /about](shots/es/site-about.webp) |
| `site/about/closing.sub` | It runs on your own machine. Nothing you open is uploaded to edit it. | Funciona en tu propia computadora. Nada de lo que abres se sube para editarlo. | [Website: /about](shots/es/site-about.webp) |
| `site/about/chris.role` | Builds Image Horse | Construye Image Horse | [Website: /about](shots/es/site-about.webp) |
| `site/about/chris.alt` | Chris Lane Jones and Theo Browne at RenderATL, both wearing conference lanyards, in front of a pink-lit wall. | Chris Lane Jones y Theo Browne en RenderATL, los dos con credenciales de la conferencia, frente a una pared con luz rosa. | [Website: /about](shots/es/site-about.webp) |
| `site/about/chris.1` | I build web software, mostly in React and Next.js, and I still take WordPress work. Image Horse started because I wanted to crop and compress a photo without handing it to somebody else's server, and the browser turned out to be capable of far more than that. | Hago software para la web, sobre todo en React y Next.js, y todavía acepto trabajos de WordPress. Image Horse empezó porque quería recortar y comprimir una foto sin entregarla al servidor de otro, y resultó que el navegador podía mucho más que eso. | [Website: /about](shots/es/site-about.webp) |
| `site/about/chris.2` | I graduated from the University of North Florida in 2013 after three communications internships, and started out editing video. Building my own site was more interesting than the editing, so I changed careers. | Me gradué en la University of North Florida en 2013, después de tres prácticas en comunicación, y empecé editando video. Construir mi propio sitio me resultó más interesante que la edición, así que cambié de carrera. | [Website: /about](shots/es/site-about.webp) |
| `site/about/chris.3` | I ran Richmond's WordPress meetup from January 2022 to January 2025, and before that was Digital Director for the Jacksonville Online Marketing Meetup. Eight years in Virginia — Harrisonburg, then Louisa, close to Richmond and closer to the mountains — and in 2026 we moved back to Florida. I still work remotely for the Commonwealth of Virginia. | Dirigí el grupo de WordPress de Richmond de enero de 2022 a enero de 2025, y antes fui director digital del Jacksonville Online Marketing Meetup. Fueron ocho años en Virginia (Harrisonburg y luego Louisa, cerca de Richmond y más cerca de las montañas), y en 2026 volvimos a Florida. Sigo trabajando a distancia para la Commonwealth of Virginia. | [Website: /about](shots/es/site-about.webp) |
| `site/about/chris.contact` | Contact | Contacto | [Website: /](shots/es/site-home.webp) |
| `site/about/naji.role` | The horse | El caballo | [Website: /](shots/es/site-home.webp) |
| `site/about/naji.alt` | Naji, a chestnut horse in a blue and patterned halter, standing under a tree in a fenced green pasture and looking straight at the camera. | Naji, un caballo alazán con un cabezal azul estampado, de pie bajo un árbol en un pastizal verde cercado, mirando directo a la cámara. | [Website: /](shots/es/site-home.webp) |
| `site/about/naji.1` | Naji — Arabic for "survivor" — is an Arabian horse. He is the only horse of his herd who survived, which is what the name means. | Naji («sobreviviente» en árabe) es un caballo árabe. Es el único de su manada que sobrevivió, y eso es lo que significa el nombre. | [Website: /](shots/es/site-home.webp) |
| `site/about/naji.2` | He can be ridden, though he does not make it easy. He still lives in Louisa, Virginia. Becky wants him with us in Jacksonville, so we are working on bringing him down. | Se deja montar, aunque no lo pone fácil. Todavía vive en Louisa, Virginia. Becky lo quiere con nosotros en Jacksonville, así que estamos trabajando para traerlo. | [Website: /about](shots/es/site-about.webp) |
| `site/about/naji.3` | He has also worked as a therapy horse: my wife Becky counseled people with him through \<a>Heaven's Rays Ministries\</a>. A horse notices what a person is carrying before they say it out loud, which turns out to be the whole point. | También trabajó como caballo de terapia: mi esposa Becky aconsejaba a personas con él a través de \<a>Heaven's Rays Ministries\</a>. Un caballo nota lo que una persona lleva encima antes de que lo diga en voz alta, y al final de eso se trata. | [Website: /about](shots/es/site-about.webp) |
| `site/about/naji.4` | He is why the editor is named after a horse. A workhorse is a tool that does the job and does not fuss. Image Horse. | Es la razón por la que el editor lleva el nombre de un caballo. Un caballo de trabajo es una herramienta que hace lo suyo sin quejarse. Image Horse. | [Website: /](shots/es/site-home.webp) |

## Website: architecture (218)

| Line | English | Spanish | Where |
| --- | --- | --- | --- |
| `site/architecture/eyebrow` | Architecture · as of {version}, {date} | Arquitectura · en la {version}, {date} | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/title` | One half is the editor. The other half is optional. | Una mitad es el editor. La otra mitad es opcional. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/lede` | Everything inside the solid box runs in your tab. Cut the dashed box off entirely and what’s left is still a complete image editor — that isn’t a fallback mode, it’s the free editor everyone gets. | Todo lo que está dentro del recuadro de línea continua funciona en tu pestaña. Quita por completo el de línea discontinua y lo que queda sigue siendo un editor de imágenes completo. No es un modo de emergencia: es el editor gratuito que recibe todo el mundo. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/filter.label` | Show the architecture for one kind of user | Mostrar la arquitectura para un tipo de usuario | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/filter.all` | Full architecture | Arquitectura completa | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/filter.all.sub` | every plane | todos los planos | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/filter.demo` | Logged out | Sin sesión | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/filter.demo.sub` | browser only | solo el navegador | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/filter.free` | Logged in | Con sesión | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/filter.free.sub` | + sync & shares | + sincronizar y compartir | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/filter.pro` | Paid | De pago | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/filter.pro.sub` | + AI passes | + pasadas de IA | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/note.all` | Everything, including the parts that aren’t built yet. | Todo, incluidas las partes que aún no están construidas. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/note.demo` | No account, and no photo ever goes to a server — every edit runs on your machine. Clerk's SDK still calls its own servers on load, so it isn't a zero-network page. The dashed plane stays shut, apart from one Beta: Pair a phone asks the server to introduce your phone to this browser, and the photos then go straight between the two. Voice commands (Beta) go to your browser's own speech service, not to us, and never carry a photo. This is the editor everyone gets, and it is the whole editor. | Sin cuenta, y ninguna foto va nunca a un servidor: cada edición se hace en tu computadora. El SDK de Clerk sí llama a sus propios servidores al cargar, así que no es una página sin red. El plano de línea discontinua queda cerrado, salvo por una Beta: Vincular un teléfono le pide al servidor que presente tu teléfono a este navegador, y luego las fotos van directo de uno a otro. Los comandos de voz (Beta) van al servicio de voz de tu propio navegador, no a nosotros, y nunca llevan una foto. Este es el editor que recibe todo el mundo, y es el editor entero. | Website: architecture |
| `site/architecture/note.free` | Signing in adds sync, history and share links, and as Betas, a trash for share links and sending photos from your phone. The AI proxy stays dark: nothing is sent to Replicate on this tier. | Iniciar sesión añade la sincronización, el historial y los enlaces compartidos y, como Betas, una papelera para esos enlaces y el envío de fotos desde tu teléfono. El proxy de IA sigue apagado: en este nivel no se envía nada a Replicate. | Website: architecture |
| `site/architecture/note.pro` | Everything that ships today. Paid is the only entitlement where a photo of yours reaches an inference server. An admin is entitled to all of this by role, not by purchase. | Todo lo que está disponible hoy. De pago es el único derecho de acceso con el que una foto tuya llega a un servidor de inferencia. Un administrador tiene acceso a todo esto por su rol, no por una compra. | Website: architecture |
| `site/architecture/take.mermaid` | Download the .mermaid source | Descargar el archivo .mermaid | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/take.pdf` | Download it as a PDF | Descargarlo en PDF | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/take.doc` | Read the full architecture doc | Leer el documento completo de arquitectura | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/take.foot` | flowchart TB · the dashed subgraph is the plane you can cut · the PDF is one page | flowchart TB · el subgrafo de línea discontinua es el plano que puedes cortar · el PDF tiene una página | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/fig.head` | Fig. {number} · {title} | Fig. {number} · {title} | Website: architecture |
| `site/architecture/fig.map` | System map | Mapa del sistema | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/fig.parts` | Parts list | Lista de piezas | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/fig.signal` | Signal path | Recorrido de la señal | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/fig.database` | Database | Base de datos | Website: architecture |
| `site/architecture/strip.fig` | Fig. | Fig. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/strip.fig.value` | {number} of {total} | {number} de {total} | Website: architecture |
| `site/architecture/strip.title` | Title | Título | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/strip.solid` | Solid line | Línea continua | [Website: /annotate-image](shots/es/site-annotate-image.webp) |
| `site/architecture/strip.solid.value` | Runs in your tab | Funciona en tu pestaña | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/strip.dashed` | Dashed line | Línea discontinua | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/strip.dashed.value` | A server, optional | Un servidor, opcional | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/strip.rev` | Rev | Rev. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/strip.pipeline` | Op-log pipeline | Proceso del registro de operaciones | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/strip.calls` | Server calls | Llamadas al servidor | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/strip.calls.value` | None | Ninguna | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/strip.since` | Live since | Activo desde | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/browser.tab` | Browser \<span>no server in the edit path · one {size} KB engine\</span> | Navegador \<span>ningún servidor en el camino de la edición · un solo motor de {size} KB\</span> | Website: architecture |
| `site/architecture/ui.title` | UI plane | Plano de interfaz | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/ui.shell` | AppShell: composition and layout only | AppShell: solo composición y disposición | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/ui.registry` | Tool registry: {count} modules registered; routing still hand-wired in AppShell | Registro de herramientas: {count} módulos registrados; el enrutamiento sigue conectado a mano en AppShell | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/ui.hooks` | Session hooks: image · selection · canvas · mask · resize & compress · shapes | Hooks de sesión: imagen · selección · lienzo · máscara · cambiar tamaño y comprimir · formas | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/ui.stores` | {count} Zustand stores: {names} | {count} stores de Zustand: {names} | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/store.ui` | UI | interfaz | Website: architecture |
| `site/architecture/store.view` | view | vista | Website: architecture |
| `site/architecture/store.tool` | tool | herramienta | Website: architecture |
| `site/architecture/store.gallery` | gallery | galería | Website: architecture |
| `site/architecture/store.annotation` | annotation | anotación | Website: architecture |
| `site/architecture/store.guides` | guides | guías | Website: architecture |
| `site/architecture/store.perspective` | perspective | perspectiva | Website: architecture |
| `site/architecture/store.textBox` | text box | cuadro de texto | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/store.cornerFocus` | corner focus | esquina activa | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/store.exportLimit` | export limit | límite de exportación | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/store.batchCrop` | batch crop | recorte por lote | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/store.batchGroup` | batch group | grupo del lote | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/store.batchRedact` | batch redact | censura por lote | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/store.batchResize` | batch resize | tamaño por lote | [Website: /](shots/es/site-home.webp) |
| `site/architecture/store.batchStrip` | batch strip info | quitar datos por lote | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/store.batchView` | batch view | vista del lote | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/store.branches` | history branches | ramas del historial | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/store.undo` | undo history | historial de deshacer | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/store.look` | look | estilo | Website: architecture |
| `site/architecture/store.compare` | screenshot compare | comparación de capturas | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/store.svg` | SVG source | código SVG | Website: architecture |
| `site/architecture/store.zip` | ZIP recipes | recetas ZIP | Website: architecture |
| `site/architecture/compute.title` | Compute plane | Plano de cálculo | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/compute.sub` | where the pixels are touched | donde se tocan los píxeles | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/compute.engine` | \<b>Engine worker\</b>: the engine and the canvas both live here, off the main thread. Main-thread blocking per heavy op: 129–137 ms → 0. | \<b>Worker del motor\</b>: el motor y el lienzo viven aquí, fuera del hilo principal. Bloqueo del hilo principal por operación pesada: 129–137 ms → 0. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/compute.wasm` | \<b>WASM engine, stamp_tool\</b>: kernels, TileBuffer, OpLog, PatchMatch | \<b>Motor WASM, stamp_tool\</b>: kernels, TileBuffer, OpLog, PatchMatch | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/compute.describer` | \<b>Local describer\</b>: names a photo from what’s in it, inside the engine. No account, no per-image cost. | \<b>Descriptor local\</b>: pone nombre a una foto según lo que hay en ella, dentro del motor. Sin cuenta y sin costo por imagen. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/compute.codec` | Codec worker: WebP/JPEG encode · gallery thumbnails | Worker de códecs: codificación WebP/JPEG · miniaturas de la galería | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/compute.fonts` | Fonts: three families served as static files, registered with the engine at runtime | Fuentes: tres familias servidas como archivos estáticos y registradas en el motor al ejecutarse | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/compute.rayon` | rayon worker pool: tried and dropped, 8–31× slower than the single-threaded kernel | grupo de workers rayon: probado y descartado, 8–31× más lento que el kernel de un solo hilo | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/compute.webgpu` | WebGPU backend: the whole-image blur, behind a Beta switch, back to the CPU on any failure | Backend WebGPU: el desenfoque de la imagen completa, tras un interruptor Beta, y de vuelta a la CPU ante cualquier fallo | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/persist.title` | Persistence plane | Plano de persistencia | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/persist.originals` | originals: content-addressed (SHA-256), immutable | originals: direccionados por contenido (SHA-256), inmutables | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/persist.opLogs` | opLogs + keyframes: the op format is at v{version} | opLogs + keyframes: el formato de operaciones va por la v{version} | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/persist.manifest` | gallery manifest | manifiesto de la galería | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/persist.cache` | renderCache: disposable | renderCache: desechable | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/browser.foot` | Plus localStorage for lightweight prefs, and a sync layer over both: a BroadcastChannel keeps every tab on this device in step, and, only when signed in, Convex carries the same three documents to your other devices. Your photos are not in it. | Además, localStorage para preferencias ligeras y una capa de sincronización sobre ambos: un BroadcastChannel mantiene al día todas las pestañas de este dispositivo y, solo con la sesión iniciada, Convex lleva los mismos tres documentos a tus otros dispositivos. Tus fotos no están ahí. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/cut` | sever here — the editor still works | corta aquí: el editor sigue funcionando | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/network.tab` | Network \<span>optional, additive only · the only place a photo of yours can travel\</span> | Red \<span>opcional, solo añade · el único lugar al que puede viajar una foto tuya\</span> | Website: architecture |
| `site/architecture/part.clerk.sub` | identity | identidad | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.convex.sub` | settings across devices · entitlements · gallery | configuración entre dispositivos · derechos de acceso · galería | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.proxy.title` | AI proxy → Replicate | Proxy de IA → Replicate | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.proxy.sub` | the server holds the provider key | el servidor guarda la clave del proveedor | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.share.title` | Share delivery | Entrega de enlaces compartidos | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.share.sub` | ShareViewer · view counts, timestamps only | ShareViewer · conteo de vistas, solo fecha y hora | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.inbox.title` | Transfer inbox | Bandeja de entrada de Transferir | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.inbox.sub` | Beta · phone → your computer · owner-only | Beta · teléfono → tu computadora · solo para su dueño | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.pair.title` | Pair a phone | Vincular un teléfono | [Website: /](shots/es/site-home.webp) |
| `site/architecture/part.pair.sub` | Beta · the server introduces the two · photos go device to device over WebRTC | Beta · el servidor presenta a los dos · las fotos van de dispositivo a dispositivo por WebRTC | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.speech.title` | Browser speech service | Servicio de voz del navegador | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.speech.sub` | Beta · Voice commands · one phrase of audio to Google, Microsoft or Apple · never a photo, never our server | Beta · Comandos de voz · una frase de audio a Google, Microsoft o Apple · nunca una foto, nunca nuestro servidor | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/parts.heading` | What’s in each plane | Qué hay en cada plano | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/parts.deck` | Three words, kept apart since v8.90: a \<b>tier\</b> is what an account paid for, a \<b>role\</b> is what a person is trusted to do, and an \<b>entitlement\</b> is what this session may use. The server decides all three. | Tres palabras, separadas desde la v8.90: un \<b>nivel\</b> es lo que pagó una cuenta, un \<b>rol\</b> es lo que se le confía a una persona y un \<b>derecho de acceso\</b> es lo que esta sesión puede usar. Los tres los decide el servidor. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/parts.count` | A{group} · {count} part \| A{group} · {count} parts | A{group} · {count} pieza \| A{group} · {count} piezas | Website: architecture |
| `site/architecture/parts.soon` | soon | pronto | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/parts.foot` | Clerk sign-in isn’t a webhook here. The client calls \<code>users.upsert\</code> once Convex’s own auth bridge comes up, and that is what actually creates the \<code>users\</code> row. Who is an admin is read from \<code>ADMIN_EMAILS\</code> on the deployment, never from the browser. | Aquí, el inicio de sesión de Clerk no es un webhook. El cliente llama a \<code>users.upsert\</code> cuando el puente de autenticación de Convex está listo, y eso es lo que de verdad crea la fila de \<code>users\</code>. Quién es administrador se lee de \<code>ADMIN_EMAILS\</code> en el despliegue, nunca del navegador. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/group.client` | Client layer | Capa del cliente | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/group.client.sub` | runs entirely in the browser | funciona por completo en el navegador | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.react.title` | React App | App de React | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.react.sub` | Vite + React 19 · Vercel static SPA | Vite + React 19 · SPA estática en Vercel | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.canvas.title` | Canvas Engine | Motor del lienzo | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.canvas.sub` | Engine worker · zero-copy blit to an OffscreenCanvas | Worker del motor · volcado sin copias a un OffscreenCanvas | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.state.title` | Zustand State | Estado con Zustand | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.state.sub` | {stores} stores · atomic selectors · prefs persisted to IndexedDB | {stores} stores · selectores atómicos · preferencias guardadas en IndexedDB | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/group.wasm` | WASM processing layer | Capa de procesamiento WASM | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/group.wasm.sub` | client-side Rust, one binary | Rust en el cliente, un solo binario | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.core.sub` | ImageBuffer · layer stack · composite / mask | ImageBuffer · pila de capas · composición / máscara | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.paint.sub` | Brush / eraser / mask · blur / pixelate / redact | Pincel / borrador / máscara · desenfocar / pixelar / censurar | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.annotations.sub` | Live text & shape overlays · magic-wand, edge-aware and lasso selection | Texto y formas editables por encima · selección con varita mágica, con bordes y con lazo | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.stamp.sub` | Clone brush · flip / rotate / resize / crop | Pincel de clonar · voltear / girar / cambiar tamaño / recortar | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.filters.sub` | Brightness · contrast · saturation · shadows / highlights · sharpen · gaussian blur | Brillo · contraste · saturación · sombras / luces · enfocar · desenfoque gaussiano | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.levels.sub` | Black / white / midtones · a preset is a stack of filters · Adjustments worked out from an untouched copy · one shared preview slot | Negros / blancos / medios tonos · un preajuste es una pila de filtros · Ajustes calculados a partir de una copia intacta · un único espacio de vista previa compartido | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.perspective.sub` | Four-corner warp for a whole layer — pixels, text and shapes in one step, text still editable · homography solved in Rust | Deformación por cuatro esquinas de una capa entera: píxeles, texto y formas en un paso, con el texto aún editable · homografía resuelta en Rust | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.drawing.sub` | Arrows / shapes / bézier · 3 typefaces, registered at runtime, rasterized in Rust | Flechas / formas / bézier · 3 tipografías, registradas al ejecutarse, rasterizadas en Rust | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.describe.sub` | Local image description — names a photo from its content, no account | Descripción local de imágenes: pone nombre a una foto según su contenido, sin cuenta | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.diff.sub` | Compare two photos pixel by pixel · look-alike fingerprints in all 8 orientations for Find duplicates · Copy look read from the op log · Auto tone from the histogram | Compara dos fotos píxel por píxel · huellas de fotos parecidas en las 8 orientaciones para Buscar duplicadas · Copiar estilo se lee del registro de operaciones · Tono automático a partir del histograma | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.codec.sub` | PNG encode (Rust) · palette PNGs · undo snapshots · op log at format v{opFormat} | Codificación PNG (Rust) · PNG con paleta · instantáneas para deshacer · registro de operaciones en formato v{opFormat} | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.exif.sub` | Camera info read, kept or stripped · checked byte for byte against the JavaScript way · Beta | Datos de cámara leídos, conservados o quitados · comprobado byte a byte contra la versión en JavaScript · Beta | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.ops.sub` | Op log · tile buffer · Magic Eraser fill | Registro de operaciones · búfer de teselas · relleno del Borrador mágico | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.simd.sub` | v128/f32x4 kernels · scalar fallback | Kernels v128/f32x4 · alternativa escalar | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/group.identity` | Identity & entitlement | Identidad y derechos de acceso | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/group.identity.sub` | Clerk decides who; the server decides what | Clerk decide quién; el servidor decide qué | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.clerkAuth.sub` | identity provider | proveedor de identidad | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.loggedOut.title` | Logged out | Sin sesión | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.loggedOut.sub` | entitlement: none · anonymous · 12 photos | acceso: none · anónimo · 12 fotos | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.loggedIn.title` | Logged in | Con sesión | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.loggedIn.sub` | entitlement: free · 24 photos | acceso: free · 24 fotos | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.paid.title` | Paid | De pago | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.paid.sub` | entitlement: paid · pro or team tier · Stripe | acceso: paid · nivel pro o team · Stripe | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.admin.title` | Admin | Administrador | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.admin.sub` | a role, not a tier — entitled to paid, from ADMIN_EMAILS on the server | un rol, no un nivel: con derecho a paid, según ADMIN_EMAILS en el servidor | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/group.functions` | Convex functions | Funciones de Convex | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/group.functions.sub` | signed-in only, apart from pairing | solo con sesión iniciada, salvo la vinculación | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.users.sub` | account row · me() with tier, role and entitlement | fila de la cuenta · me() con nivel, rol y derecho de acceso | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.entitlement.sub` | the one ladder: none → free → paid · a preview may only take away | la única escala: none → free → paid · una vista previa solo puede quitar | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.photoEdits.sub` | save / getEdit | guardar / getEdit | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.ai.sub` | dispatch to Replicate · 3 editing models, 6 image models | envío a Replicate · 3 modelos de edición, 6 modelos de imagen | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.aiJobs.sub` | job status (useQuery) · daily and monthly caps | estado del trabajo (useQuery) · topes diarios y mensuales | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.aiJobFiles.sub` | AI files expire 7 days after the job · a dry run until switched on | los archivos de IA caducan 7 días después del trabajo · es un simulacro hasta que se active | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.shares.sub` | public share links · pause, view cap, expiry | enlaces compartidos públicos · pausa, tope de vistas, caducidad | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.trash.sub` | Beta share-link trash · 7 days free, 30 paid · purge is a dry run until switched on | papelera Beta de enlaces compartidos · 7 días gratis, 30 de pago · la purga es un simulacro hasta que se active | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.transfers.sub` | Beta phone → computer inbox · 50 photos, 50 MB each | bandeja Beta de teléfono → computadora · 50 fotos, 50 MB cada una | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.pairSessions.sub` | Beta pairing · no sign-in, no user id · each row deletes itself after 5 or 30 minutes | vinculación Beta · sin iniciar sesión, sin id de usuario · cada fila se borra sola a los 5 o 30 minutos | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.storageUsage.sub` | an exact count of each account's stored bytes | un conteo exacto de los bytes guardados de cada cuenta | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.mcp.sub` | an MCP endpoint for AI apps · off by default, every route answers 404 | un endpoint MCP para apps de IA · desactivado de forma predeterminada, todas las rutas responden 404 | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.textHistory.sub` | recent texts | textos recientes | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.sync.sub` | settings across devices · compare-and-set on rev | configuración entre dispositivos · compare-and-set sobre rev | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.userColors.sub` | saved color palette · 32 per user | paleta de colores guardada · 32 por usuario | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.stripe.sub` | checkout / portal · plan status | pago / portal · estado del plan | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.http.sub` | webhook router · Replicate + Stripe, HMAC-verified | enrutador de webhooks · Replicate + Stripe, verificados con HMAC | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/group.storage` | Storage | Almacenamiento | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.indexedDb.sub` | Originals · SHA-256 content-addressed · your machine | Originales · direccionados por contenido con SHA-256 · tu computadora | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.fileStorage.sub` | Edit archives · shares · AI frames · phone transfers · a server | Archivos de ediciones · enlaces compartidos · imágenes de IA · transferencias del teléfono · un servidor | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/group.ai` | AI | IA | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/group.ai.sub` | Replicate, paid only | Replicate, solo de pago | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.rembg.sub` | background removal | quitar el fondo | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.ocr.sub` | text extract | extraer texto | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.removeObject.sub` | object removal (masked, LaMa) | quitar objetos (con máscara, LaMa) | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.create.title` | Create AI Image | Crear imagen con IA | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.upscale.sub` | 4× upscale | ampliación 4× | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/group.events` | Event handlers | Gestores de eventos | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/group.events.sub` | webhooks | webhooks | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.stripeHook.title` | Stripe webhook | Webhook de Stripe | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.stripeHook.sub` | subscription changes → subscriptions | cambios de suscripción → subscriptions | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.replicateHook.title` | Replicate webhook | Webhook de Replicate | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/part.replicateHook.sub` | AI complete → status + guarded reference cleanup | IA terminada → estado + limpieza protegida de referencias | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/signal.heading` | One edit, start to finish. | Una edición, de principio a fin. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/signal.deck` | Every step below happens in your tab. The op-log pipeline has been live since v7.36, and no stage can strand the editor: when the log can’t vouch for itself, the older snapshot undo carries on. | Todos los pasos de abajo ocurren en tu pestaña. El proceso del registro de operaciones está activo desde la v7.36, y ninguna etapa puede dejar tirado al editor: cuando el registro no puede responder por sí mismo, sigue el deshacer anterior, por instantáneas. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/step.draw.stage` | UI plane | Plano de interfaz | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/step.draw.title` | You draw | Dibujas | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/step.draw.text` | The stroke is handed to the engine worker, off the main thread. | El trazo pasa al worker del motor, fuera del hilo principal. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/step.commit.stage` | Compute | Cálculo | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/step.commit.title` | The engine commits | El motor lo confirma | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/step.commit.text` | Rust paints into one shared buffer. It is one WASM binary, so nothing is copied between modules. | Rust pinta en un único búfer compartido. Es un solo binario WASM, así que no se copia nada entre módulos. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/step.record.stage` | Op log | Registro de operaciones | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/step.record.title` | The edit is recorded | Se registra la edición | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/step.record.text` | Pixel ops record at commit points. Text and shapes are diffed when the picture is recomposited. | Las operaciones de píxeles se registran en los puntos de confirmación. El texto y las formas se comparan cuando se recompone la imagen. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/step.save.stage` | Persistence | Persistencia | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/step.save.title` | It is saved | Se guarda | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/step.save.text` | About 2 seconds after each flush: op chunks, PNG keyframes and a manifest, in one Dexie transaction. | Unos 2 segundos después de cada volcado: bloques de operaciones, keyframes PNG y un manifiesto, en una sola transacción de Dexie. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/step.undo.stage` | Undo | Deshacer | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/step.undo.title` | You change your mind | Cambias de idea | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/step.undo.text` | The log replays only when the picture hashes byte-identical to it. Otherwise snapshot undo takes over: 50 steps, 512 MB. | El registro solo se reproduce cuando el hash de la imagen coincide con él byte a byte. Si no, toma el relevo el deshacer por instantáneas: 50 pasos, 512 MB. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/why.title` | Why it’s built this way | Por qué está construido así | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/why.deck` | More than 110 decision records sit in \<code>docs/adr\</code>. These shape the drawings on this page. | Hay más de 110 registros de decisiones en \<code>docs/adr\</code>. Estas dan forma a los dibujos de esta página. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/why.binary.q` | Why one WASM binary? | ¿Por qué un solo binario WASM? | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/why.binary.a` | Separate modules would copy the full pixel buffer across memory boundaries on every operation. One binary shares one buffer. | Con módulos separados, cada operación copiaría el búfer de píxeles entero de una memoria a otra. Un solo binario comparte un solo búfer. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/why.codecs.q` | Why browser codecs for JPEG, WebP and AVIF? | ¿Por qué los códecs del navegador para JPEG, WebP y AVIF? | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/why.codecs.a` | The browser already has hardware-accelerated encoders. Rust handles PNG, which is lossless and needed for pixel-perfect export. | El navegador ya tiene codificadores acelerados por hardware. Rust se ocupa de PNG, que no tiene pérdida y hace falta para exportar con exactitud de píxel. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/why.undo.q` | Two undo mechanisms, one authoritative | Dos mecanismos para deshacer, uno con autoridad | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/why.undo.a` | Snapshots are the base and the fallback. The op log replays when it can prove it still describes the document. | Las instantáneas son la base y el respaldo. El registro de operaciones se reproduce cuando puede demostrar que aún describe el documento. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/why.fallback.q` | The codec worker always has a fallback | El worker de códecs siempre tiene un respaldo | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/why.fallback.a` | Export encoding and gallery thumbnails run in a worker. If it fails to start, every path falls back to the main thread silently. | La codificación al exportar y las miniaturas de la galería van en un worker. Si no arranca, todo vuelve al hilo principal sin avisar. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/why.plugin.q` | A plugin is a file you add | Un complemento es un archivo que añades | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/why.plugin.a` | It stays off until you add it and turn it on in Settings › Plugins, and it is kept in this browser. | Está desactivado hasta que lo añades y lo activas en Configuración › Complementos, y se guarda en este navegador. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/why.switches.q` | Kill switches stay in | Los interruptores de emergencia se quedan | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/why.switches.a` | Tile flush, op-log undo and op-log persistence can each be switched off per profile until the codec has real production mileage. | El volcado de teselas, el deshacer por registro de operaciones y la persistencia de ese registro se pueden apagar por separado en cada perfil, hasta que el códec tenga un rodaje real en producción. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/why.checks.q` | Checks scale with the risk | Las comprobaciones crecen con el riesgo | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/why.checks.a` | One CI workflow picks a lane from what changed: L0 cosmetic up to L3 critical for undo, persistence and saved formats. Master and the nightly run are always L3. | Un único flujo de CI elige un carril según lo que cambió: de L0, cosmético, a L3, crítico, para deshacer, persistencia y formatos guardados. Master y la ejecución nocturna son siempre L3. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/why.deploys.q` | Deploys build on push | Los despliegues se compilan con cada push | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/why.deploys.a` | The editor and the marketing site are separate Vercel projects. CI mirrors those builds so a break fails there first. | El editor y el sitio web son proyectos separados en Vercel. CI repite esas compilaciones para que un error falle allí primero. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/schema.heading` | What the server keeps, table by table. | Lo que guarda el servidor, tabla por tabla. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/schema.deck` | Every table the app reads or writes, with its fields and indexes. Every row belongs to a \<code>users\</code> row, except a pairing, which belongs to nobody and lasts 35 minutes at most. The tables hold no pixels, only pointers to files in storage. Signed out, nothing you edit is uploaded. Signed in, with online features on, storage can hold the latest copy of each photo you edit, a picture you share, a photo you send from your phone, and the images of an AI job. Signing out doesn’t delete them. | Todas las tablas que la app lee o escribe, con sus campos e índices. Cada fila pertenece a una fila de \<code>users\</code>, salvo una vinculación, que no es de nadie y dura 35 minutos como máximo. Las tablas no contienen píxeles, solo referencias a archivos guardados. Sin sesión, no se sube nada de lo que editas. Con la sesión iniciada y las funciones en línea activadas, ahí puede guardarse la copia más reciente de cada foto que editas, una imagen que compartes, una foto que envías desde tu teléfono y las imágenes de un trabajo de IA. Cerrar la sesión no las elimina. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/schema.relations` | Entity relationships | Relaciones entre entidades | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/badge.users` | Clerk-synced | sincronizada con Clerk | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/badge.shares` | public read | lectura pública | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/badge.shareViews` | new · timestamps only | nueva · solo fecha y hora | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/badge.pairSessions` | Beta · no user | Beta · sin usuario | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/badge.mcpCalls` | off by default | inactiva por defecto | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/table.more` | + {count} more fields \| + {count} more fields | + {count} campo más \| + {count} campos más | Website: architecture |
| `site/architecture/table.fewer` | Show fewer | Mostrar menos | Website: architecture |
| `site/architecture/table.noIndexes` | none | ninguno | Website: architecture |
| `site/architecture/coda.title` | Why draw it this way | Por qué dibujarlo así | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/coda.lede` | Because the boundary is the product. An editor that needs a server is an editor that can be switched off, rate-limited, or quietly trained on. The dashed box buys you sync, sharing and the AI passes — and it is the only place a photo of yours can travel. Signed out, no photo of yours ever reaches a server. | Porque la frontera es el producto. Un editor que necesita un servidor es un editor que se puede apagar, limitar o usar en silencio para entrenar una IA. El recuadro de línea discontinua te da la sincronización, los enlaces y las pasadas de IA, y es el único lugar al que puede viajar una foto tuya. Sin sesión, ninguna foto tuya llega nunca a un servidor. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/architecture/coda.source` | The map above is drawn by hand from \<code>system-architecture.mermaid\</code>, the flowchart the repo ships. Take the original from the box at the top of the page and render it wherever you like. | El mapa de arriba está dibujado a mano a partir de \<code>system-architecture.mermaid\</code>, el diagrama de flujo incluido en el repositorio. Descarga el original en el recuadro al principio de la página y renderízalo donde quieras. | [Website: /architecture](shots/es/site-architecture.webp) |

## Website: blog (9)

| Line | English | Spanish | Where |
| --- | --- | --- | --- |
| `site/blog/eyebrow` | Blog · {count} post \| Blog · {count} posts | Blog · {count} artículo \| Blog · {count} artículos | Website: blog |
| `site/blog/heading` | The changelog says what. This says why. | El registro de cambios dice qué. Esto dice por qué. | [Website: /blog](shots/es/site-blog.webp) |
| `site/blog/lede` | Notes on how this thing is built. Each post takes one decision, says what it cost, and shows the measurements behind it. The line-by-line version is on the \<a>Trail Log\</a> — this is the part that needed more than a line. | Notas sobre cómo se construye esto. Cada artículo toma una decisión, dice lo que costó y muestra las mediciones que hay detrás. La versión línea por línea está en el \<a>Trail Log\</a>; esta es la parte que necesitaba más de una línea. | [Website: /blog](shots/es/site-blog.webp) |
| `site/blog/latest` | Latest | Lo último | [Website: /blog](shots/es/site-blog.webp) |
| `site/blog/read` | Read the post → | Leer el artículo → | [Website: /](shots/es/site-home.webp) |
| `site/blog/earlier` | Earlier posts | Artículos anteriores | [Website: /blog](shots/es/site-blog.webp) |
| `site/blog/closing.line` | Everything described here runs in your own tab. | Todo lo que se describe aquí funciona en tu propia pestaña. | [Website: /blog](shots/es/site-blog.webp) |
| `site/blog/closing.sub` | There is no account to make and nothing is uploaded — open an image and the engine is already on your machine. | No hay que crear una cuenta y no se sube nada: abre una imagen y el motor ya está en tu computadora. | [Website: /blog](shots/es/site-blog.webp) |
| `site/blog/closing.architecture` | See how it fits together | Ver cómo encaja todo | [Website: /blog](shots/es/site-blog.webp) |

## Website: What's Coming (34)

| Line | English | Spanish | Where |
| --- | --- | --- | --- |
| `site/coming/eyebrow` | What’s coming · {count} entry, no dates \| What’s coming · {count} entries, no dates | Lo que viene · {count} entrada, sin fechas \| Lo que viene · {count} entradas, sin fechas | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/heading` | What’s coming, and how sure we are. | Lo que viene, y qué tan seguros estamos. | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/lede` | Everything below is either being built, decided on, or thought about — it says which. There are no dates, because we ship when it’s ready and that varies. When something lands it moves to the \<a>Trail Log\</a>, where you can see the commit that did it. | Todo lo de abajo se está construyendo, está decidido o es algo que estamos pensando, y cada cosa dice cuál. No hay fechas, porque lo publicamos cuando está listo y eso varía. Cuando algo sale, pasa al \<a>Trail Log\</a>, donde puedes ver el commit que lo hizo. | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/numbers` | None,One,Two,Three,Four,Five,Six,Seven,Eight,Nine,Ten,Eleven,Twelve | Ninguna,Una,Dos,Tres,Cuatro,Cinco,Seis,Siete,Ocho,Nueve,Diez,Once,Doce | Website: What's Coming |
| `site/coming/beta.heading` | {n} you can turn on today | {n} para activar hoy mismo | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/beta.lede` | Each one is off until you switch it on in Settings › Beta, on this device only. Pick one to see what it actually does. | Cada una está desactivada hasta que la actives en Configuración › Beta, solo en este dispositivo. Elige una para ver qué hace en realidad. | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/beta.tab` | Beta · {count} switch \| Beta · {count} switches | Beta · {count} interruptor \| Beta · {count} interruptores | Website: What's Coming |
| `site/coming/beta.position` | {n} of {total} | {n} de {total} | Website: What's Coming |
| `site/coming/beta.position.paused` | {n} of {total} · paused | {n} de {total} · en pausa | Website: What's Coming |
| `site/coming/beta.play` | Play | Reproducir | Website: What's Coming |
| `site/coming/beta.pause` | Pause | Pausar | [Website: /](shots/es/site-home.webp) |
| `site/coming/beta.where` | Where it shows up | Dónde aparece | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/beta.needs` | What it needs | Qué necesita | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/beta.catch` | The catch | El detalle | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/beta.open` | Turn it on in the editor | Activarla en el editor | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/beta.key` | Solid box: on your machine. Dashed: our server. | Cuadro de línea continua: en tu computadora. Discontinua: nuestro servidor. | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/node.step` | Step {n} | Paso {n} | Website: What's Coming |
| `site/coming/node.server` | Server {n} | Servidor {n} | Website: What's Coming |
| `site/coming/list.heading` | The whole list, by how sure we are | La lista completa, según qué tan seguros estamos | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/list.lede` | An entry moves left to right. The outline tells you how far along it is. | Una entrada avanza de izquierda a derecha. El contorno te dice en qué punto está. | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/stage.building` | Real work, already in the repo. {n} has a Beta switch. \| Real work, already in the repo. {n} have a Beta switch. | Trabajo real, ya en el repositorio. {n} tiene interruptor Beta. \| Trabajo real, ya en el repositorio. {n} tienen interruptor Beta. | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/stage.shipped` | Shipped | Publicado | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/stage.shipped.line` | Moves to the Trail Log in the same release. | Pasa al Trail Log en la misma versión. | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/note.building` | {n} · solid outline | {n} · contorno continuo | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/note.decided` | {n} · dashed outline · not started | {n} · contorno discontinuo · sin empezar | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/note.exploring` | {n} · just notes so far | {n} · por ahora, solo notas | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/card.beta` | Beta switch | Interruptor Beta | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/card.repo` | In the repo | En el repositorio | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/card.see` | See what it does ↑ | Ver qué hace ↑ | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/honest.heading` | How this list stays honest | Cómo se mantiene honesta esta lista | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/honest.state` | \<b>Every entry shows its state.\</b> Being built, decided, or thinking about it — you can tell the difference. | \<b>Cada entrada muestra su estado.\</b> En construcción, decidida o en la fase de pensarlo: se nota la diferencia. | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/honest.dates` | \<b>No dates.\</b> A missed date is worth less than the honesty it costs. | \<b>Sin fechas.\</b> Una fecha incumplida vale menos que la honestidad que cuesta. | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/honest.code` | \<b>Nothing goes up the code can’t already partly do\</b> — unless it’s marked as something we’re thinking about. | \<b>Aquí no entra nada que el código no pueda hacer ya en parte\</b>, salvo que esté marcado como algo que estamos pensando. | [Website: /in-the-works](shots/es/site-in-the-works.webp) |
| `site/coming/honest.retire` | \<b>Entries retire.\</b> Shipped moves to the Trail Log in the same release. Abandoned comes off and says so once. | \<b>Las entradas se retiran.\</b> Lo publicado pasa al Trail Log en la misma versión. Lo abandonado se quita, y se dice una vez. | [Website: /in-the-works](shots/es/site-in-the-works.webp) |

## Website: contact (102)

| Line | English | Spanish | Where |
| --- | --- | --- | --- |
| `site/contact/eyebrow` | Contact · one inbox | Contacto · un solo buzón | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/heading` | It reaches the person who wrote the code. | Le llega a la persona que escribió el código. | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/lede` | Image Horse is one person’s project. Questions, feedback, a tool you wish it had — pick what it’s about and it lands in the right place. | Image Horse es el proyecto de una sola persona. Preguntas, comentarios, una herramienta que te gustaría tener: elige de qué se trata y llegará al lugar correcto. | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/write.label` | Write a message | Escribir un mensaje | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/topics` | What is this about | De qué se trata | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/topic.question.label` | Question | Pregunta | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/topic.question.count` | or feedback | o comentario | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/topic.question.title` | Ask anything, or tell me what you think. | Pregunta lo que quieras, o dime qué te parece. | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/topic.question.blurb` | Questions, feedback, a tool you wish it had. Short is fine. | Preguntas, comentarios, una herramienta que te gustaría tener. Puede ser corto. | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/topic.question.message` | Your message | Tu mensaje | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/topic.question.hint` | What's on your mind? | ¿Qué tienes en mente? | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/topic.question.cta` | Send | Enviar | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/topic.question.note` | Replies come from the one person who wrote the code, usually within a few days. | Responde la única persona que escribió el código, normalmente en unos días. | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/topic.bug.label` | Bug | Error | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/topic.bug.count` | something broke | algo falló | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/topic.bug.title` | Something broke. | Algo falló. | Website: contact |
| `site/contact/topic.bug.blurb` | A screenshot and the name of your browser make a bug much quicker to find. If you'd rather it be public, open an issue instead — but leave out anything private. | Con una captura de pantalla y el nombre de tu navegador, un error se encuentra mucho más rápido. Si prefieres que sea público, abre un issue, pero no incluyas nada privado. | Website: contact |
| `site/contact/topic.bug.message` | What happened, and what you expected | Qué pasó y qué esperabas | Website: contact |
| `site/contact/topic.bug.hint` | I clicked … and then … | Hice clic en … y entonces … | Website: contact |
| `site/contact/topic.bug.cta` | Report it | Informar del error | Website: contact |
| `site/contact/topic.bug.note` | Issues on GitHub and Codeberg are public. This form is not. | Los issues de GitHub y Codeberg son públicos. Este formulario no. | Website: contact |
| `site/contact/topic.bug.github` | Open an issue on GitHub | Abrir un issue en GitHub | Website: contact |
| `site/contact/topic.bug.codeberg` | …or on Codeberg | …o en Codeberg | Website: contact |
| `site/contact/topic.feature.label` | Feature | Función | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/topic.feature.count` | a tool you wish it had | una herramienta que te gustaría tener | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/topic.feature.title` | A tool you wish it had. | Una herramienta que te gustaría tener. | Website: contact |
| `site/contact/topic.feature.blurb` | Say what you were trying to do, not just the button you wanted. The What's coming page shows what's already decided. | Cuenta qué intentabas hacer, no solo el botón que querías. La página Lo que viene muestra lo que ya está decidido. | Website: contact |
| `site/contact/topic.feature.message` | What were you trying to do? | ¿Qué intentabas hacer? | Website: contact |
| `site/contact/topic.feature.hint` | I had forty photos and needed to … | Tenía cuarenta fotos y necesitaba … | Website: contact |
| `site/contact/topic.feature.cta` | Suggest it | Sugerirla | Website: contact |
| `site/contact/topic.feature.note` | Ideas that fit the no-upload principle get the most attention. | Las ideas que encajan con el principio de no subir nada reciben más atención. | Website: contact |
| `site/contact/topic.feature.coming` | See what's already coming | Ver lo que ya viene | Website: contact |
| `site/contact/topic.security.label` | Security | Seguridad | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/topic.security.count` | private report | informe privado | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/topic.security.title` | You found a way in. | Encontraste una forma de entrar. | Website: contact |
| `site/contact/topic.security.blurb` | If you can reach something you shouldn't be able to, send it here rather than opening an issue, so it can be fixed before it is public. | Si puedes llegar a algo a lo que no deberías, envíalo aquí en vez de abrir un issue, para que se pueda corregir antes de que sea público. | Website: contact |
| `site/contact/topic.security.message` | What you found, and how to reproduce it | Qué encontraste y cómo reproducirlo | Website: contact |
| `site/contact/topic.security.hint` | Steps, URLs, and what you saw | Pasos, URL y lo que viste | Website: contact |
| `site/contact/topic.security.cta` | Report privately | Informar en privado | Website: contact |
| `site/contact/topic.security.note` | Private by default. You'll hear back, and be credited if you want to be. | Privado por defecto. Recibirás respuesta, y crédito si lo quieres. | Website: contact |
| `site/contact/topic.account.label` | Account | Cuenta | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/topic.account.count` | your data | tus datos | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/topic.account.title` | Your account and your data. | Tu cuenta y tus datos. | Website: contact |
| `site/contact/topic.account.blurb` | Without an account, your photos and edits live in your browser and never reach me. If you made one, write from the address you signed in with to have it — and everything stored with it — deleted. | Sin una cuenta, tus fotos y ediciones viven en tu navegador y nunca me llegan. Si creaste una, escribe desde la dirección con la que iniciaste sesión para que se elimine, junto con todo lo que guarda. | Website: contact |
| `site/contact/topic.account.message` | What would you like done? | ¿Qué quieres que se haga? | Website: contact |
| `site/contact/topic.account.hint` | Please delete my account and everything with it | Por favor, elimina mi cuenta y todo lo que guarda | Website: contact |
| `site/contact/topic.account.cta` | Send request | Enviar solicitud | Website: contact |
| `site/contact/topic.account.note` | The Privacy Policy lists exactly what is stored with an account. | La Política de privacidad enumera exactamente qué se guarda con una cuenta. | Website: contact |
| `site/contact/topic.account.privacy` | Privacy Policy | Política de privacidad | [Website: /](shots/es/site-home.webp) |
| `site/contact/topic.words.label` | Translation | Traducción | Website: contact |
| `site/contact/topic.words.count` | a better word | una palabra mejor | Website: contact |
| `site/contact/topic.words.title` | What should it say? | ¿Qué debería decir? | Website: contact |
| `site/contact/topic.words.blurb` | The page and the line are filled in when you come from a “Send a correction” link. Write the better words and press Send: nothing goes out before that. | La página y la línea ya están rellenas si llegas desde un enlace «Enviar una corrección». Escribe las palabras mejores y pulsa Enviar: nada sale antes. | Website: contact |
| `site/contact/topic.words.message` | It should say | Debería decir | Website: contact |
| `site/contact/topic.words.cta` | Send correction | Enviar corrección | Website: contact |
| `site/contact/topic.words.note` | One word is enough. | Con una palabra basta. | Website: contact |
| `site/contact/words.page` | Page or panel | Página o panel | Website: contact |
| `site/contact/words.line` | Line | Línea | Website: contact |
| `site/contact/words.text` | It says now | Ahora dice | Website: contact |
| `site/contact/form.name` | Name | Nombre | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/form.name.hint` | Optional, but nicer | Opcional, pero más amable | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/form.email` | Email to reply to | Correo para responderte | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/form.email.hint` | you@example.com | tu@ejemplo.com | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/form.browser` | Browser and device | Navegador y dispositivo | Website: contact |
| `site/contact/form.browser.hint` | e.g. Chrome 130 on a MacBook | p. ej., Chrome 130 en una MacBook | Website: contact |
| `site/contact/form.screenshot.form` | Got a screenshot? Leave an email above and you’ll be asked for it in the reply — this form can’t carry files. | ¿Tienes una captura de pantalla? Deja un correo arriba y te la pediremos en la respuesta; este formulario no puede llevar archivos. | Website: contact |
| `site/contact/form.screenshot.mail` | Got a screenshot? Attach it in your mail app when it opens — this form can’t carry files. | ¿Tienes una captura de pantalla? Adjúntala en tu app de correo cuando se abra; este formulario no puede llevar archivos. | Website: contact |
| `site/contact/form.error` | That didn’t go through. Try again, or \<a>send it from your mail app\</a> instead. | No se pudo enviar. Inténtalo de nuevo o \<a>envíalo desde tu app de correo\</a>. | Website: contact |
| `site/contact/form.sending` | Sending… | Enviando… | Website: contact |
| `site/contact/form.foot.form` | Goes straight to one inbox. Nothing is stored on this site. | Va directo a un solo buzón. No se guarda nada en este sitio. | Website: contact |
| `site/contact/form.foot.mail` | Opens your mail app, addressed to one inbox. Nothing is stored on this site. | Abre tu app de correo, con la dirección de un solo buzón. No se guarda nada en este sitio. | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/sent.kicker` | Sent | Enviado | Website: contact |
| `site/contact/sent.title` | It’s in the inbox. | Ya está en el buzón. | Website: contact |
| `site/contact/sent.body` | If you left an email, the reply comes from the same person who wrote the code, usually within a few days. | Si dejaste un correo, te responderá la misma persona que escribió el código, normalmente en unos días. | Website: contact |
| `site/contact/sent.again` | Write another | Escribir otro | Website: contact |
| `site/contact/ready.kicker` | Ready to send | Listo para enviar | Website: contact |
| `site/contact/ready.title` | Your mail app should have opened. | Tu app de correo debería haberse abierto. | Website: contact |
| `site/contact/ready.body` | Send it from there. If nothing opened, write to \<a>{email}\</a> — replies come from the same person who wrote the code, usually within a few days. | Envíalo desde ahí. Si no se abrió nada, escribe a \<a>{email}\</a>. Responde la misma persona que escribió el código, normalmente en unos días. | Website: contact |
| `site/contact/ready.again` | Start over | Empezar de nuevo | Website: contact |
| `site/contact/route.heading` | Where your message goes | A dónde va tu mensaje | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/route.key` | Solid box: on your machine. Dashed: a server. There is no ticket system behind this. | Cuadro de línea continua: en tu computadora. Discontinua: un servidor. Detrás no hay ningún sistema de tickets. | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/route.write.tab` | Step 1 | Paso 1 | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/route.write.title` | You write it here | Lo escribes aquí | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/route.write.body.form` | Nothing is stored on this site. If the form can’t send, it opens your own mail app instead. | No se guarda nada en este sitio. Si el formulario no puede enviarlo, abre tu propia app de correo. | Website: contact |
| `site/contact/route.write.body.mail` | Nothing is stored on this site. Send opens your own mail app, already addressed. | No se guarda nada en este sitio. Enviar abre tu propia app de correo, con la dirección ya puesta. | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/route.inbox.tab` | Server 2 | Servidor 2 | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/route.inbox.title` | It goes to one inbox | Va a un solo buzón | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/route.inbox.body` | Straight there. A form can’t carry files, so a screenshot follows in the reply. | Directo. Un formulario no puede llevar archivos, así que la captura va después, en la respuesta. | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/route.read.tab` | Step 3 | Paso 3 | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/route.read.title` | One person reads it | Lo lee una persona | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/route.read.body` | The same person who wrote the code. Replies usually come within a few days. | La misma que escribió el código. Las respuestas suelen llegar en unos días. | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/sheet.fig` | Fig. | Fig. | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/contact/sheet.fig.value` | 1 of 1 | 1 de 1 | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/sheet.title` | Title | Título | [Website: /architecture](shots/es/site-architecture.webp) |
| `site/contact/sheet.title.value` | One inbox | Un solo buzón | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/sheet.tickets` | Tickets | Tickets | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/sheet.tickets.value` | None | Ninguno | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/sheet.reply` | Reply | Respuesta | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/sheet.reply.value` | A few days | Unos días | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/skip.heading` | Or skip the message and try it. | O sáltate el mensaje y pruébalo. | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/skip.note` | No account, no upload, nothing to sign. | Sin cuenta, sin subir nada, sin nada que firmar. | [Website: /contact](shots/es/site-contact.webp) |
| `site/contact/skip.email` | Prefer plain email? \<a>{email}\</a> | ¿Prefieres un correo normal? \<a>{email}\</a> | [Website: /contact](shots/es/site-contact.webp) |
