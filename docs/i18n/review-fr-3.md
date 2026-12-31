# French, part 3 of 6

[Start here](review-fr.md): how to send a correction.

## Editor: files, sync and storage (296)

| Line | English | French | Where |
| --- | --- | --- | --- |
| `editor/files/files.open.tooNarrow` | Layered files open in the editor, which doesn't load on a screen this narrow. Open it on a computer or in a wider window. | Les fichiers à calques s'ouvrent dans l'éditeur, qui ne se charge pas sur un écran aussi étroit. Ouvrez celui-ci sur un ordinateur ou dans une fenêtre plus large. | Editor: files, sync and storage |
| `editor/files/files.open.noLayers` | The file has no layers to open. | Le fichier n'a aucun calque à ouvrir. | Editor: files, sync and storage |
| `editor/files/files.open.galleryFull` | The gallery is full, so the file was not opened. | La galerie est pleine : le fichier n'a pas été ouvert. | Editor: files, sync and storage |
| `editor/files/files.open.photoNotLoaded` | The new photo didn't load, so the file's layers weren't added to it. Open the file again. | La nouvelle photo ne s'est pas chargée : les calques du fichier n'y ont pas été ajoutés. Ouvrez à nouveau le fichier. | Editor: files, sync and storage |
| `editor/files/files.open.notKept` | Another photo was picked before the file's layers could be saved, so they weren't kept. Open the file again. | Une autre photo a été choisie avant l'enregistrement des calques du fichier : ils n'ont pas été gardés. Ouvrez à nouveau le fichier. | Editor: files, sync and storage |
| `editor/files/files.open.busy` | Another photo was loading at the same time. | Une autre photo se chargeait en même temps. | Editor: files, sync and storage |
| `editor/files/files.save.noImage` | Open or create an image first. | Ouvrez ou créez d'abord une image. | Editor: files, sync and storage |
| `editor/files/files.save.stillOpening` | A photo is still opening. Export again once it has. | Une photo est encore en cours d'ouverture. Exportez à nouveau ensuite. | Editor: files, sync and storage |
| `editor/files/files.save.changed` | The photo changed while it was being exported, so nothing was saved. Export it again. | La photo a changé pendant l'export : rien n'a été enregistré. Exportez-la à nouveau. | Editor: files, sync and storage |
| `editor/files/files.save.layerSize` | Layer {layer} is {width}×{height} but the canvas is {canvasWidth}×{canvasHeight}. | Le calque {layer} mesure {width}×{height}, mais le canevas {canvasWidth}×{canvasHeight}. | Editor: files, sync and storage |
| `editor/files/files.psd.notPsd` | Not a Photoshop file. A .psd starts with “8BPS”, and this one doesn't. | Ce n'est pas un fichier Photoshop. Un .psd commence par « 8BPS », et pas celui-ci. | Editor: files, sync and storage |
| `editor/files/files.psd.needsCanvas` | This PSD needs a feature Image Horse doesn't read (it asked for a canvas). | Ce PSD utilise une fonction qu'Image Horse ne lit pas (il a demandé un canevas). | Editor: files, sync and storage |
| `editor/files/files.psd.oneBit` | This PSD is a 1-bit bitmap. Image Horse reads 8-bit PSDs: in Photoshop, Image › Mode › Grayscale, then save a copy. | Ce PSD est un bitmap 1 bit. Image Horse lit les PSD 8 bits : dans Photoshop, Image › Mode › Niveaux de gris, puis enregistrez une copie. | Editor: files, sync and storage |
| `editor/files/files.psd.bits` | This PSD is {bits}-bit. Image Horse reads 8-bit and 16-bit PSDs: in Photoshop, Image › Mode › 16 Bits/Channel, then save a copy. | Ce PSD est en {bits} bits. Image Horse lit les PSD 8 bits et 16 bits : dans Photoshop, Image › Mode › 16 bits/couche, puis enregistrez une copie. | Editor: files, sync and storage |
| `editor/files/files.psd.pixels` | This PSD's pixels aren't 8-bit or 16-bit, and Image Horse reads only those. | Les pixels de ce PSD ne sont ni en 8 bits ni en 16 bits, les seuls qu'Image Horse lit. | Editor: files, sync and storage |
| `editor/files/files.psd.noSize` | This PSD has no size. | Ce PSD n'a pas de dimensions. | Editor: files, sync and storage |
| `editor/files/files.psd.tooWide` | This PSD is {width}×{height}. Image Horse opens up to {max} px a side. | Ce PSD mesure {width}×{height}. Image Horse ouvre jusqu'à {max} px par côté. | Editor: files, sync and storage |
| `editor/files/files.psd.tooManyLayers` | This PSD has {layers} layers. Image Horse opens up to {max}. | Ce PSD a {layers} calques. Image Horse en ouvre {max} au maximum. | Editor: files, sync and storage |
| `editor/files/files.psd.tooLarge` | This PSD is too large to open: {width}×{height}, {layers} layers, about {need} MB to open, and the limit is {limit} MB. | Ce PSD est trop grand pour être ouvert : {width}×{height}, {layers} calques, environ {need} Mo nécessaires, pour une limite de {limit} Mo. | Editor: files, sync and storage |
| `editor/files/files.psd.overLimit` | This PSD is too large to open: it needs more than {limit} MB. | Ce PSD est trop grand pour être ouvert : il demande plus de {limit} Mo. | Editor: files, sync and storage |
| `editor/files/files.psd.colorMode` | This PSD is {mode}. Image Horse reads RGB and grayscale PSDs: in Photoshop, Image › Mode › RGB Color, then save a copy. | Mode de ce PSD : {mode}. Image Horse lit les PSD RVB et en niveaux de gris : dans Photoshop, Image › Mode › Couleurs RVB, puis enregistrez une copie. | Editor: files, sync and storage |
| `editor/files/files.psd.unreadable` | This PSD couldn't be read: {reason} | Impossible de lire ce PSD : {reason} | Editor: files, sync and storage |
| `editor/files/files.psd.empty` | This PSD has no layers and no image Image Horse can read. | Ce PSD n'a ni calque ni image qu'Image Horse puisse lire. | Editor: files, sync and storage |
| `editor/files/files.psd.notWritten` | The PSD couldn't be written. Export it again. | Impossible d'écrire le PSD. Exportez-le à nouveau. | Editor: files, sync and storage |
| `editor/files/files.psd.layerSize` | Layer “{name}” is not {width}×{height}. | Le calque « {name} » ne mesure pas {width}×{height}. | Editor: files, sync and storage |
| `editor/files/files.psd.maskSize` | Layer “{name}” has a mask that is not {width}×{height}. | Le calque « {name} » a un masque qui ne mesure pas {width}×{height}. | Editor: files, sync and storage |
| `editor/files/files.psd.mode.other` | color mode {number} | mode de couleur {number} | Editor: files, sync and storage |
| `editor/files/files.psd.note.sixteenBit` | This PSD is 16-bit. It was opened as 8-bit, so very smooth gradients may show steps. | Ce PSD est en 16 bits. Il a été ouvert en 8 bits : des paliers peuvent apparaître dans les dégradés très doux. | Editor: files, sync and storage |
| `editor/files/files.psd.note.colorMode` | This PSD is {mode}. It was converted to RGB, so colors may shift. | Mode de ce PSD : {mode}. Il a été converti en RVB : les couleurs peuvent changer un peu. | Editor: files, sync and storage |
| `editor/files/files.psd.note.groups` | {count} layer group came in as plain layers; the folders are gone. \| {count} layer groups came in as plain layers; the folders are gone. | {count} groupe de calques est devenu de simples calques ; les dossiers ont disparu. \| {count} groupes de calques sont devenus de simples calques ; les dossiers ont disparu. | Editor: files, sync and storage |
| `editor/files/files.psd.note.blendModes` | Some layers use blend modes Image Horse doesn't have ({modes}). They came in as Normal, so they may look different. | Certains calques utilisent des modes de fusion qu'Image Horse n'a pas ({modes}). Ils sont passés en Normal et peuvent avoir un autre aspect. | Editor: files, sync and storage |
| `editor/files/files.psd.note.groupMasks` | {count} group mask was dropped. The layers in the group came in unmasked. \| {count} group masks were dropped. The layers in the group came in unmasked. | {count} masque de groupe a été abandonné. Les calques du groupe sont arrivés sans masque. \| {count} masques de groupe ont été abandonnés. Les calques du groupe sont arrivés sans masque. | Editor: files, sync and storage |
| `editor/files/files.psd.note.vectorMasks` | {count} vector mask was dropped. Image Horse keeps pixel masks only. \| {count} vector masks were dropped. Image Horse keeps pixel masks only. | {count} masque vectoriel a été abandonné. Image Horse ne garde que les masques de pixels. \| {count} masques vectoriels ont été abandonnés. Image Horse ne garde que les masques de pixels. | Editor: files, sync and storage |
| `editor/files/files.psd.note.disabledMasks` | {count} turned-off layer mask was dropped. \| {count} turned-off layer masks were dropped. | {count} masque de calque désactivé a été abandonné. \| {count} masques de calque désactivés ont été abandonnés. | Editor: files, sync and storage |
| `editor/files/files.psd.note.softMasks` | {count} layer mask uses Density or Feather, which Image Horse doesn't apply. The mask came in at full strength with hard edges, so those layers may look different. \| {count} layer masks use Density or Feather, which Image Horse doesn't apply. The masks came in at full strength with hard edges, so those layers may look different. | {count} masque de calque utilise Densité ou Contour progressif, qu'Image Horse n'applique pas. Le masque est arrivé à pleine force, avec des bords nets : ces calques peuvent avoir un autre aspect. \| {count} masques de calque utilisent Densité ou Contour progressif, qu'Image Horse n'applique pas. Les masques sont arrivés à pleine force, avec des bords nets : ces calques peuvent avoir un autre aspect. | Editor: files, sync and storage |
| `editor/files/files.psd.note.styles` | Some layer styles aren't in Image Horse ({styles}). They were dropped, so those layers may look different. | Certains styles de calque n'existent pas dans Image Horse ({styles}). Ils ont été abandonnés : ces calques peuvent avoir un autre aspect. | Editor: files, sync and storage |
| `editor/files/files.psd.note.groupOpacity` | {count} group had an opacity below 100%. It was applied to each layer inside, so overlapping layers may look lighter. \| {count} groups had an opacity below 100%. It was applied to each layer inside, so overlapping layers may look lighter. | {count} groupe avait une opacité inférieure à 100 %. Elle a été appliquée à chaque calque du groupe : les calques qui se chevauchent peuvent paraître plus clairs. \| {count} groupes avaient une opacité inférieure à 100 %. Elle a été appliquée à chaque calque des groupes : les calques qui se chevauchent peuvent paraître plus clairs. | Editor: files, sync and storage |
| `editor/files/files.psd.note.clipped` | {count} clipped layer came in unclipped. \| {count} clipped layers came in unclipped. | {count} calque écrêté est arrivé sans son écrêtage. \| {count} calques écrêtés sont arrivés sans leur écrêtage. | Editor: files, sync and storage |
| `editor/files/files.psd.note.adjustments` | {count} adjustment layer was dropped; they hold settings, not pixels. \| {count} adjustment layers were dropped; they hold settings, not pixels. | {count} calque de réglage a été abandonné : ces calques contiennent des réglages, pas des pixels. \| {count} calques de réglage ont été abandonnés : ils contiennent des réglages, pas des pixels. | Editor: files, sync and storage |
| `editor/files/files.psd.note.text` | {count} text layer came in as pixels, so the text can't be edited. \| {count} text layers came in as pixels, so the text can't be edited. | {count} calque de texte est arrivé en pixels : le texte n'est plus modifiable. \| {count} calques de texte sont arrivés en pixels : le texte n'est plus modifiable. | Editor: files, sync and storage |
| `editor/files/files.psd.note.smartObjects` | {count} smart object came in as pixels. \| {count} smart objects came in as pixels. | {count} objet dynamique est arrivé en pixels. \| {count} objets dynamiques sont arrivés en pixels. | Editor: files, sync and storage |
| `editor/files/files.psd.style.colorOverlayMode` | Color Overlay in {mode} mode | Incrustation de couleur en mode {mode} | Editor: files, sync and storage |
| `editor/files/files.ora.notZip` | It is not a .ora file (not a zip archive). | Ce n'est pas un fichier .ora (ce n'est pas une archive zip). | Editor: files, sync and storage |
| `editor/files/files.ora.wrongType` | It is not a .ora file (its type is "{type}"). | Ce n'est pas un fichier .ora (son type est « {type} »). | Editor: files, sync and storage |
| `editor/files/files.ora.noType` | It is not a .ora file (no mimetype entry). | Ce n'est pas un fichier .ora (aucune entrée mimetype). | Editor: files, sync and storage |
| `editor/files/files.ora.noStack` | The file has no stack.xml. | Le fichier n'a pas de stack.xml. | Editor: files, sync and storage |
| `editor/files/files.ora.stackUnreadable` | Its stack.xml can't be read. | Son stack.xml est illisible. | Editor: files, sync and storage |
| `editor/files/files.ora.stackBroken` | Invalid .ora file: stack.xml is not well-formed XML. | Fichier .ora non valide : stack.xml n'est pas du XML bien formé. | Editor: files, sync and storage |
| `editor/files/files.ora.stackNoImage` | Invalid .ora file: stack.xml has no {tag} root. | Fichier .ora non valide : stack.xml n'a pas de racine {tag}. | Editor: files, sync and storage |
| `editor/files/files.ora.stackNoStack` | Invalid .ora file: stack.xml has no {tag}. | Fichier .ora non valide : stack.xml n'a pas de {tag}. | Editor: files, sync and storage |
| `editor/files/files.ora.noSize` | Its stack.xml gives no canvas size. | Son stack.xml n'indique pas la taille du canevas. | Editor: files, sync and storage |
| `editor/files/files.ora.tooWide` | It is {width}×{height}. Image Horse opens up to {max} px a side. | Il mesure {width}×{height}. Image Horse ouvre jusqu'à {max} px par côté. | Editor: files, sync and storage |
| `editor/files/files.ora.tooManyLayers` | It has {layers} layers. Image Horse opens up to {max}. | Il a {layers} calques. Image Horse en ouvre {max} au maximum. | Editor: files, sync and storage |
| `editor/files/files.ora.tooLarge` | It is too large to open here: its layers would not fit in memory. | Il est trop grand pour être ouvert ici : ses calques ne tiendraient pas en mémoire. | Editor: files, sync and storage |
| `editor/files/files.ora.note.missing` | {count} layer could not be read and was left out. \| {count} layers could not be read and were left out. | {count} calque illisible a été laissé de côté. \| {count} calques illisibles ont été laissés de côté. | Editor: files, sync and storage |
| `editor/files/files.ora.note.unstyled` | {count} layer came in as it looks: its mask or Color Overlay could not be read back as editable. \| {count} layers came in as they look: their mask or Color Overlay could not be read back as editable. | {count} calque est arrivé tel qu'il apparaît : son masque ou sa superposition de couleur n'est plus modifiable. \| {count} calques sont arrivés tels qu'ils apparaissent : leur masque ou leur superposition de couleur n'est plus modifiable. | Editor: files, sync and storage |
| `editor/files/files.ora.note.blendModes` | {count} layer lost its blend mode and is blended as Normal. \| {count} layers lost their blend modes and are blended as Normal. | {count} calque a perdu son mode de fusion et passe en Normal. \| {count} calques ont perdu leur mode de fusion et passent en Normal. | Editor: files, sync and storage |
| `editor/files/files.ora.note.groups` | {count} layer group was left out: Image Horse opens top-level layers only. \| {count} layer groups were left out: Image Horse opens top-level layers only. | {count} groupe de calques a été laissé de côté : Image Horse n'ouvre que les calques de premier niveau. \| {count} groupes de calques ont été laissés de côté : Image Horse n'ouvre que les calques de premier niveau. | Editor: files, sync and storage |
| `editor/files/files.project.notProject` | This file is not an Image Horse project. | Ce fichier n'est pas un projet Image Horse. | Editor: files, sync and storage |
| `editor/files/files.project.notProjectOrDamaged` | This file is not an Image Horse project, or it is damaged. | Ce fichier n'est pas un projet Image Horse, ou il est endommagé. | Editor: files, sync and storage |
| `editor/files/files.project.noManifest` | This project is missing its manifest. | Le manifeste de ce projet est absent. | Editor: files, sync and storage |
| `editor/files/files.project.damagedManifest` | This project's manifest is damaged. | Le manifeste de ce projet est endommagé. | Editor: files, sync and storage |
| `editor/files/files.project.wrongManifest` | This is not an Image Horse project. | Ce n'est pas un projet Image Horse. | Editor: files, sync and storage |
| `editor/files/files.project.newer` | A newer version of Image Horse made this project. Reload the page to update, then open it again. | Ce projet a été créé par une version plus récente d'Image Horse. Rechargez la page pour mettre à jour, puis ouvrez-le à nouveau. | Editor: files, sync and storage |
| `editor/files/files.project.canvasSize` | This project's canvas size is not one Image Horse can open. | Image Horse ne peut pas ouvrir un canevas de la taille de celui de ce projet. | Editor: files, sync and storage |
| `editor/files/files.project.noLayers` | This project has no layers. | Ce projet n'a aucun calque. | Editor: files, sync and storage |
| `editor/files/files.project.tooManyLayers` | This project has more than {max} layers. | Ce projet a plus de {max} calques. | Editor: files, sync and storage |
| `editor/files/files.project.layerUnreadable` | Layer {layer} in this project is not readable. | Le calque {layer} de ce projet est illisible. | Editor: files, sync and storage |
| `editor/files/files.project.layerNoPixels` | Layer {layer} in this project has no pixels. | Le calque {layer} de ce projet n'a pas de pixels. | Editor: files, sync and storage |
| `editor/files/files.project.missingPixels` | This project is missing the pixels of layer {layer}. | Il manque à ce projet les pixels du calque {layer}. | Editor: files, sync and storage |
| `editor/files/files.project.missingMask` | This project is missing the mask of layer {layer}. | Il manque à ce projet le masque du calque {layer}. | Editor: files, sync and storage |
| `editor/files/files.project.missingPreview` | This project is missing its preview image. | Il manque à ce projet son image d'aperçu. | Editor: files, sync and storage |
| `editor/files/files.project.layerDamaged` | A layer in this project is damaged. | Un calque de ce projet est endommagé. | Editor: files, sync and storage |
| `editor/files/files.project.layerSize` | A layer in this project is {width}×{height}, but its canvas is {canvasWidth}×{canvasHeight}. | Un calque de ce projet mesure {width}×{height}, mais son canevas {canvasWidth}×{canvasHeight}. | Editor: files, sync and storage |
| `editor/files/files.project.galleryFull` | The gallery is full, so the project was not opened. | La galerie est pleine : le projet n'a pas été ouvert. | Editor: files, sync and storage |
| `editor/files/files.project.photoNotLoaded` | The new photo didn't load, so the project wasn't opened into it. Try again. | La nouvelle photo ne s'est pas chargée : le projet n'y a pas été ouvert. Réessayez. | Editor: files, sync and storage |
| `editor/files/files.project.notKept` | Another photo was picked before the project could be saved, so it wasn't kept. Open the file again. | Une autre photo a été choisie avant l'enregistrement du projet : il n'a pas été gardé. Ouvrez à nouveau le fichier. | Editor: files, sync and storage |
| `editor/files/files.project.changed` | The photo changed while it was being saved. Try again. | La photo a changé pendant l'enregistrement. Réessayez. | Editor: files, sync and storage |
| `editor/files/files.task.failed` | Something went wrong. | Un problème est survenu. | Editor: files, sync and storage |
| `editor/files/files.task.timedOut` | This operation timed out. | L'opération a pris trop de temps. | Editor: files, sync and storage |
| `editor/files/files.recipe.copyName` | {name} (copy) | {name} (copie) | Editor: files, sync and storage |
| `editor/files/files.recipe.writes.width` | {size} px wide {format} | largeur {size} px, {format} | Editor: files, sync and storage |
| `editor/files/files.recipe.writes.long` | {size} px long edge {format} | grand côté {size} px, {format} | Editor: files, sync and storage |
| `editor/files/files.recipe.writes.keep` | same size {format} | même taille, {format} | Editor: files, sync and storage |
| `editor/files/files.recipe.size.width` | {size} px wide | largeur {size} px | Editor: files, sync and storage |
| `editor/files/files.recipe.size.long` | {size} px long edge | grand côté {size} px | Editor: files, sync and storage |
| `editor/files/files.recipe.crop.one` | {width}×{height} from the center | {width}×{height} depuis le centre | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/files/files.recipe.crop.all` | {cropped} of {total}, from the center | {cropped} sur {total}, depuis le centre | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/files/files.format.avif.unsupported` | Not supported here · saves as PNG | Non pris en charge ici · enregistré en PNG | Editor: files, sync and storage |
| `editor/files/files.format.ihorse` | Image Horse · stays editable | Image Horse · reste modifiable | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/files/files.idle.continue` | Continue with Image Horse | Reprendre Image Horse | Editor: files, sync and storage |
| `editor/files/files.idle.body` | Background activity is throttled after a while idle. Your edits are safe. | L'activité en arrière-plan est ralentie après un moment d'inactivité. Vos modifications sont en sécurité. | Editor: files, sync and storage |
| `editor/files/files.otherTab.body` | Image Horse is open in another tab. Only one can edit at a time, so two tabs can’t overwrite each other’s work. Your edits are safe. | Image Horse est ouvert dans un autre onglet. Un seul peut modifier à la fois : ainsi, deux onglets n'écrasent pas le travail l'un de l'autre. Vos modifications sont en sécurité. | Editor: files, sync and storage |
| `editor/files/files.update.title` | Update to the latest version? | Passer à la dernière version ? | Editor: files, sync and storage |
| `editor/files/files.update.body` | A new version of Image Horse is ready. Updating reloads this tab. Your photos and edits are stored in this browser and stay where they are. | Une nouvelle version d'Image Horse est prête. La mise à jour recharge cet onglet. Vos photos et vos modifications sont stockées dans ce navigateur et y restent. | Editor: files, sync and storage |
| `editor/files/files.tile.failed` | {name} could not be displayed. Resume editing to open the photo. | Affichage impossible : {name}. Reprenez la modification pour ouvrir la photo. | Editor: files, sync and storage |
| `editor/files/files.onlineOff.body` | Online features are off, so nothing leaves this tab. {what} | Les fonctions en ligne sont désactivées : rien ne quitte cet onglet. {what} | [Editor: create/ocr](shots/fr/editor-create-ocr.webp) |
| `editor/files/files.onlineOff.open` | Turn them on in Settings › Security | Les activer dans Paramètres › Sécurité | [Editor: create/ocr](shots/fr/editor-create-ocr.webp) |
| `editor/files/files.status.switchedTo` | Switched to {name} | Photo ouverte : {name} | Editor: files, sync and storage |
| `editor/files/files.status.site` | Visit imagehorse.app | Visiter imagehorse.app | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/files/files.status.site.aria` | Image Horse — visit imagehorse.app (opens in a new tab) | Image Horse — visiter imagehorse.app (s'ouvre dans un nouvel onglet) | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/files/files.status.backupFailed` | Not backed up — saved on this device | Non sauvegardée — enregistrée sur cet appareil | Editor: files, sync and storage |
| `editor/files/files.status.backupFailed.title` | Your edits are saved on this device. The cloud copy didn't upload; the next save tries again. | Vos modifications sont enregistrées sur cet appareil. La copie en ligne n'a pas été envoyée ; le prochain enregistrement réessaiera. | Editor: files, sync and storage |
| `editor/files/files.status.syncFailed` | Sync failed. Your changes are still saved on this device. | Échec de la synchronisation. Vos changements restent enregistrés sur cet appareil. | Editor: files, sync and storage |
| `editor/files/files.status.maskEditing` | Editing mask · black hides, white reveals | Modification du masque · le noir masque, le blanc révèle | Editor: files, sync and storage |
| `editor/files/files.status.undo` | Undo {percent}% | Annulation {percent} % | Editor: files, sync and storage |
| `editor/files/files.status.size.previewed` | Size at the Resize & Compress settings, the same as its Image weight | Poids avec les valeurs de Redimensionner et compresser, le même que son Poids de l'image | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/files/files.status.size.stale` | The saved file is from before this edit. Resize & Compress and Export show this picture's size | Le fichier enregistré date d'avant cette modification. Redimensionner et compresser et Exporter montrent le poids de cette image | Editor: files, sync and storage |
| `editor/files/files.status.original` | Original: {width}×{height} | Originale : {width}×{height} | Editor: files, sync and storage |
| `editor/files/files.status.original.title` | Dimensions of the photo as uploaded | Dimensions de la photo importée | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/files/files.status.photo` | Photo: {size} | Photo : {size} | Editor: files, sync and storage |
| `editor/files/files.status.photo.title` | Size of the photo itself, not the canvas it sits on | Taille de la photo elle-même, pas du canevas où elle est posée | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/files/files.share.gone.title` | This link is no longer available. | Ce lien n'est plus disponible. | Editor: files, sync and storage |
| `editor/files/files.share.gone.body` | The share may have been deleted, or the link is incorrect. | Le partage a peut-être été supprimé, ou le lien est incorrect. | Editor: files, sync and storage |
| `editor/files/files.share.expired` | This link has expired. | Ce lien a expiré. | Editor: files, sync and storage |
| `editor/files/files.share.viewLimit` | This link has reached its view limit. | Ce lien a atteint sa limite de vues. | Editor: files, sync and storage |
| `editor/files/files.share.turnedOff` | The owner has turned this link off. | Ce lien a été désactivé par la personne qui l'a créé. | Editor: files, sync and storage |
| `editor/files/files.share.unavailable` | shared {date}. Ask whoever sent it to turn it back on. | partagée le {date}. Demandez à la personne qui l'a envoyée de réactiver le lien. | Editor: files, sync and storage |
| `editor/files/files.share.unavailable.titled` | “{title}”, shared {date}. Ask whoever sent it to turn it back on. | « {title} », partagée le {date}. Demandez à la personne qui l'a envoyée de réactiver le lien. | Editor: files, sync and storage |
| `editor/files/files.share.views` | {count} view \| {count} views | {count} vue \| {count} vues | Editor: files, sync and storage |
| `editor/files/files.share.imageFailed` | This image could not be loaded. | Impossible de charger cette image. | Editor: files, sync and storage |
| `editor/files/files.phone.online.allow` | Allow online features on this phone | Autoriser les fonctions en ligne sur ce téléphone | Editor: files, sync and storage |
| `editor/files/files.phone.online.label` | Online features — lets this phone send data to a server | Fonctions en ligne — permet à ce téléphone d'envoyer des données à un serveur | Editor: files, sync and storage |
| `editor/files/files.transfer.send.body` | Pick photos here and they wait in the editor’s Inbox on your computer for 7 days. | Choisissez des photos ici : elles attendent 7 jours dans la boîte de réception de l'éditeur, sur votre ordinateur. | Editor: files, sync and storage |
| `editor/files/files.transfer.send.onlineOff` | Transfer is off while everything stays in your browser. | Transférer est désactivé tant que tout reste dans votre navigateur. | Editor: files, sync and storage |
| `editor/files/files.transfer.connecting` | Connecting to your account… | Connexion à votre compte… | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/files/files.transfer.signedOut` | Sign in to send photos to your computer. | Connectez-vous pour envoyer des photos vers votre ordinateur. | Editor: files, sync and storage |
| `editor/files/files.transfer.onlineOff` | Transfer is off while everything stays in your browser (Settings › Security). | Transférer est désactivé tant que tout reste dans votre navigateur (Paramètres › Sécurité). | Editor: files, sync and storage |
| `editor/files/files.transfer.tooBig` | Too big: {size} MB. The limit is {limit} MB a photo. | Trop lourde : {size} Mo. La limite est de {limit} Mo par photo. | Editor: files, sync and storage |
| `editor/files/files.transfer.canceled` | Canceled. | Annulé. | Editor: files, sync and storage |
| `editor/files/files.transfer.timedOut` | Upload timed out. Try again. | L'envoi a pris trop de temps. Réessayez. | Editor: files, sync and storage |
| `editor/files/files.transfer.uploadFailed` | Upload failed ({status}). Try again. | Échec de l'envoi ({status}). Réessayez. | Editor: files, sync and storage |
| `editor/files/files.transfer.unknown` | Something went wrong. Try again. | Un problème est survenu. Réessayez. | Editor: files, sync and storage |
| `editor/files/files.transfer.result.noneOfOne` | The photo was not sent. | La photo n'a pas été envoyée. | Editor: files, sync and storage |
| `editor/files/files.transfer.result.none` | No photos were sent. | Aucune photo n'a été envoyée. | Editor: files, sync and storage |
| `editor/files/files.transfer.result.all` | {count} photo sent. It'll wait 7 days. \| {count} photos sent. They'll wait 7 days. | {count} photo envoyée. Elle attendra 7 jours. \| {count} photos envoyées. Elles attendront 7 jours. | Editor: files, sync and storage |
| `editor/files/files.transfer.result.some` | {count} of {total} sent. It'll wait 7 days. \| {count} of {total} sent. They'll wait 7 days. | {count} sur {total} envoyée. Elle attendra 7 jours. \| {count} sur {total} envoyées. Elles attendront 7 jours. | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.button` | Inbox: {count} photo from your phone \| Inbox: {count} photos from your phone | Boîte de réception : {count} photo de votre téléphone \| Boîte de réception : {count} photos de votre téléphone | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.transfer.inbox.body` | Photos sent from your phone. Each waits 7 days and counts toward your storage until you add or delete it. | Les photos envoyées depuis votre téléphone. Chacune attend 7 jours et compte dans votre stockage jusqu'à ce que vous l'ajoutiez ou la supprimiez. | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.empty` | Nothing is waiting. | Rien en attente. | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.list` | Photos waiting in the inbox | Photos en attente dans la boîte de réception | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.from` | {size} · from {device} | {size} · de {device} | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.expiresIn` | Expires in {count} day \| Expires in {count} days | Expire dans {count} jour \| Expire dans {count} jours | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.add.label` | Add {name} to the gallery | Ajouter à la galerie : {name} | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.delete.label` | Delete {name} from the inbox | Supprimer {name} de la boîte de réception | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.added` | {count} added to the gallery. \| {count} added to the gallery. | {count} ajoutée à la galerie. \| {count} ajoutées à la galerie. | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.full` | The gallery is full: {count} photo is still in the inbox. \| The gallery is full: {count} photos are still in the inbox. | La galerie est pleine : {count} photo est encore dans la boîte de réception. \| La galerie est pleine : {count} photos sont encore dans la boîte de réception. | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.gone` | This photo is no longer on the server. | Cette photo n'est plus sur le serveur. | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.downloadFailed` | Couldn't download it. Try again. | Impossible de la télécharger. Réessayez. | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.notConfirmed` | Added to the gallery, but the save could not be confirmed, so it stays here too. Delete it once you see it in the gallery. | Ajoutée à la galerie, mais l'enregistrement n'a pas pu être confirmé : elle reste donc aussi ici. Supprimez-la quand vous la voyez dans la galerie. | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.notCleared` | Added to the gallery, but it couldn't be cleared from the inbox. Delete it here. | Ajoutée à la galerie, mais impossible de la retirer de la boîte de réception. Supprimez-la ici. | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.deleteFailed` | Couldn't delete it. Try again. | Impossible de la supprimer. Réessayez. | Editor: files, sync and storage |
| `editor/files/files.pair.body` | Connect your phone straight to this browser. No account needed, and photos don’t go through a server. | Connectez votre téléphone directement à ce navigateur. Aucun compte requis, et les photos ne passent pas par un serveur. | Editor: files, sync and storage |
| `editor/files/files.pair.qr` | QR code for pairing a phone | Code QR pour associer un téléphone | Editor: files, sync and storage |
| `editor/files/files.pair.expiresIn` | Expires in {time} | Expire dans {time} | Editor: files, sync and storage |
| `editor/files/files.pair.useInbox` | Use the Transfer inbox instead | Utiliser plutôt la boîte de réception | Editor: files, sync and storage |
| `editor/files/files.pair.onlineOff` | Pairing is off while everything stays in your browser. It asks a server to introduce your two devices, and photos then leave this tab. | L'association est désactivée tant que tout reste dans votre navigateur. Elle demande à un serveur de mettre vos deux appareils en contact, et des photos quittent ensuite cet onglet. | Editor: files, sync and storage |
| `editor/files/files.pair.onlineOff.computer` | Turn on online features in Settings › Security to pair. | Activez les fonctions en ligne dans Paramètres › Sécurité pour associer. | Editor: files, sync and storage |
| `editor/files/files.pair.noServer` | Pairing isn't available in this build of Image Horse. | L'association n'est pas disponible dans cette version d'Image Horse. | Editor: files, sync and storage |
| `editor/files/files.pair.unreachable.title` | Couldn't connect the two devices | Impossible de connecter les deux appareils | Editor: files, sync and storage |
| `editor/files/files.pair.unreachable.body` | They didn't reach each other within 15 seconds. Some networks (offices, schools, some mobile carriers) block direct connections, and Image Horse doesn't relay photos through a server. Putting both on the same Wi-Fi usually works. | Ils ne se sont pas joints en 15 secondes. Certains réseaux (bureaux, écoles, certains opérateurs mobiles) bloquent les connexions directes, et Image Horse ne fait pas passer les photos par un serveur. En général, il suffit de mettre les deux sur le même Wi-Fi. | Editor: files, sync and storage |
| `editor/files/files.pair.tampered.title` | This connection couldn't be verified | Impossible de vérifier cette connexion | Editor: files, sync and storage |
| `editor/files/files.pair.busy.title` | Too many people are pairing right now | Trop d'associations en cours pour l'instant | Editor: files, sync and storage |
| `editor/files/files.pair.busy.body` | Try again in a minute. | Réessayez dans une minute. | Editor: files, sync and storage |
| `editor/files/files.pair.cannotStart.body` | This browser may not support direct connections. | Ce navigateur ne permet peut-être pas les connexions directes. | Editor: files, sync and storage |
| `editor/files/files.pair.computer.waiting.title` | Scan this with your phone's camera | Scannez ce code avec l'appareil photo de votre téléphone | Editor: files, sync and storage |
| `editor/files/files.pair.computer.waiting.body` | The code works once. | Le code ne sert qu'une fois. | Editor: files, sync and storage |
| `editor/files/files.pair.computer.connecting` | Phone found. Connecting… | Téléphone trouvé. Connexion… | Editor: files, sync and storage |
| `editor/files/files.pair.computer.connected.body` | Your phone and this computer are paired. Keep both open. | Votre téléphone et cet ordinateur sont associés. Gardez les deux ouverts. | Editor: files, sync and storage |
| `editor/files/files.pair.computer.expired.body` | Codes last 5 minutes. Make a new one to try again. | Un code dure 5 minutes. Créez-en un nouveau pour réessayer. | Editor: files, sync and storage |
| `editor/files/files.pair.computer.tampered.body` | The handshake didn't match the QR code, so it was dropped before anything connected. Make a new code and scan it again. | L'échange ne correspondait pas au code QR : il a été coupé avant toute connexion. Créez un nouveau code et scannez-le. | Editor: files, sync and storage |
| `editor/files/files.pair.phone.fromCode` | This page was opened from a pairing code. | Cette page a été ouverte à partir d'un code d'association. | Editor: files, sync and storage |
| `editor/files/files.pair.phone.connected.body` | Paired with your computer. Keep this page open. | Associé à votre ordinateur. Gardez cette page ouverte. | Editor: files, sync and storage |
| `editor/files/files.pair.phone.expired.title` | This code has expired or was already used | Ce code a expiré ou a déjà servi | Editor: files, sync and storage |
| `editor/files/files.pair.phone.expired.body` | Make a new one on the computer and scan it again. | Créez-en un nouveau sur l'ordinateur et scannez-le. | Editor: files, sync and storage |
| `editor/files/files.pair.phone.tampered.body` | The handshake didn't match the QR code, so it was dropped before anything connected. Make a new code on the computer and scan it again. | L'échange ne correspondait pas au code QR : il a été coupé avant toute connexion. Créez un nouveau code sur l'ordinateur et scannez-le. | Editor: files, sync and storage |
| `editor/files/files.pair.phone.disconnected` | The computer disconnected | L'ordinateur s'est déconnecté | Editor: files, sync and storage |
| `editor/files/files.pair.phone.ended` | Close this to keep using the gallery. | Fermez ceci pour continuer à utiliser la galerie. | Editor: files, sync and storage |
| `editor/files/files.pair.phone.useInbox` | Send through the Transfer inbox instead | Envoyer plutôt vers la boîte de réception | Editor: files, sync and storage |
| `editor/files/files.pair.send.title` | Send to phone. Sends the originals; edits aren't included. | Envoyer vers le téléphone. Envoie les originaux, sans les modifications. | Editor: files, sync and storage |
| `editor/files/files.pair.send.some` | Send {number} to phone | Envoyer {number} vers le téléphone | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.pair.send.some.title` | Send {number} to phone. Sends the originals; edits aren't included. | Envoyer {number} vers le téléphone. Envoie les originaux, sans les modifications. | Editor: files, sync and storage |
| `editor/files/files.pair.dialog.in` | Photos from your paired device. | Photos de votre appareil associé. | Editor: files, sync and storage |
| `editor/files/files.pair.dialog.out` | Photos to your paired device. | Photos vers votre appareil associé. | Editor: files, sync and storage |
| `editor/files/files.pair.accept.some` | Accept {number} | En accepter {number} | Editor: files, sync and storage |
| `editor/files/files.pair.size.kb` | {size} KB | {size} Ko | Editor: files, sync and storage |
| `editor/files/files.pair.size.mb` | {size} MB | {size} Mo | Editor: files, sync and storage |
| `editor/files/files.pair.batch` | {count} photo ({size}) \| {count} photos ({size}) | {count} photo ({size}) \| {count} photos ({size}) | Editor: files, sync and storage |
| `editor/files/files.pair.progress.photo` | Photo {index} of {total}: {name} | Photo {index} sur {total} : {name} | Editor: files, sync and storage |
| `editor/files/files.pair.progress.size` | {done} of {total} | {done} sur {total} | Editor: files, sync and storage |
| `editor/files/files.pair.failed` | {name}: {error} | {name} : {error} | Editor: files, sync and storage |
| `editor/files/files.pair.failed.more` | {count} more weren't added. \| {count} more weren't added. | {count} autre n'a pas été ajoutée. \| {count} autres n'ont pas été ajoutées. | Editor: files, sync and storage |
| `editor/files/files.pair.offer.title` | {from} wants to send {photos} | {from} veut envoyer {photos} | Editor: files, sync and storage |
| `editor/files/files.pair.offer.noRoom` | Your gallery has room for {room} more, so {count} won't fit. \| Your gallery has room for {room} more, so {count} won't fit. | Places libres dans votre galerie : {room}. {count} photo ne tiendra pas. \| Places libres dans votre galerie : {room}. {count} photos ne tiendront pas. | Editor: files, sync and storage |
| `editor/files/files.pair.offer.skipped` | {name} can't come: {reason}. | Réception impossible de {name} : {reason}. | Editor: files, sync and storage |
| `editor/files/files.pair.offer.skipped.more` | {count} more can't come. \| {count} more can't come. | {count} autre ne peut pas être reçue. \| {count} autres ne peuvent pas être reçues. | Editor: files, sync and storage |
| `editor/files/files.pair.receiving` | Receiving from {from} | Réception — {from} | Editor: files, sync and storage |
| `editor/files/files.pair.discarded` | The photo in progress was discarded. | La photo en cours a été abandonnée. | Editor: files, sync and storage |
| `editor/files/files.pair.addedBefore` | {count} photo was added before that. \| {count} photos were added before that. | {count} photo avait déjà été ajoutée. \| {count} photos avaient déjà été ajoutées. | Editor: files, sync and storage |
| `editor/files/files.pair.in.added` | {count} photo added to your gallery \| {count} photos added to your gallery | {count} photo ajoutée à votre galerie \| {count} photos ajoutées à votre galerie | Editor: files, sync and storage |
| `editor/files/files.pair.in.noRoom` | {count} didn't fit: the gallery is full. \| {count} didn't fit: the gallery is full. | {count} n'a pas trouvé de place : la galerie est pleine. \| {count} n'ont pas trouvé de place : la galerie est pleine. | Editor: files, sync and storage |
| `editor/files/files.pair.in.declined` | Declined. Nothing was added. | Refusé. Rien n'a été ajouté. | Editor: files, sync and storage |
| `editor/files/files.pair.in.canceled` | {from} canceled | {from} a annulé | Editor: files, sync and storage |
| `editor/files/files.pair.in.refused.phone` | Photos from your phone were refused | Les photos de votre téléphone ont été refusées | Editor: files, sync and storage |
| `editor/files/files.pair.in.refused.computer` | Photos from your computer were refused | Les photos de votre ordinateur ont été refusées | Editor: files, sync and storage |
| `editor/files/files.pair.refused.malformed` | The list of photos it sent didn't make sense. | La liste de photos envoyée est incompréhensible. | Editor: files, sync and storage |
| `editor/files/files.pair.refused.overBatch` | It offered {count} photos, over the {max} a batch. \| It offered {count} photos, over the {max} a batch. | {count} photo proposée, pour un maximum de {max} par envoi. \| {count} photos proposées, pour un maximum de {max} par envoi. | Editor: files, sync and storage |
| `editor/files/files.pair.refused.noPhotos` | None of them are photos this gallery can take. | Aucune n'est une photo que cette galerie peut recevoir. | Editor: files, sync and storage |
| `editor/files/files.pair.refused.full` | Your gallery is full. | Votre galerie est pleine. | Editor: files, sync and storage |
| `editor/files/files.pair.editsNote` | Sends the original photos. Edits aren't included unless you export the photo first. | Envoie les photos originales. Les modifications ne sont pas comprises, sauf si vous exportez d'abord la photo. | Editor: files, sync and storage |
| `editor/files/files.pair.out.skipped` | {name} can't go: {reason}. | Envoi impossible de {name} : {reason}. | Editor: files, sync and storage |
| `editor/files/files.pair.out.skipped.more` | {count} more can't go. \| {count} more can't go. | {count} autre ne peut pas être envoyée. \| {count} autres ne peuvent pas être envoyées. | Editor: files, sync and storage |
| `editor/files/files.pair.out.preparing` | Getting {count} photo ready… \| Getting {count} photos ready… | Préparation de {count} photo… \| Préparation de {count} photos… | Editor: files, sync and storage |
| `editor/files/files.pair.out.waiting.phone` | Waiting for your phone to accept… | En attente de l'accord de votre téléphone… | Editor: files, sync and storage |
| `editor/files/files.pair.out.waiting.computer` | Waiting for your computer to accept… | En attente de l'accord de votre ordinateur… | Editor: files, sync and storage |
| `editor/files/files.pair.out.sent` | {count} photo sent \| {count} photos sent | {count} photo envoyée \| {count} photos envoyées | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.pair.out.sentSome` | {count} of {total} sent \| {count} of {total} sent | {count} sur {total} envoyée \| {count} sur {total} envoyées | Editor: files, sync and storage |
| `editor/files/files.pair.out.noRoom.phone` | {count} didn't fit: your phone's gallery is full. \| {count} didn't fit: your phone's gallery is full. | {count} n'a pas trouvé de place : la galerie de votre téléphone est pleine. \| {count} n'ont pas trouvé de place : la galerie de votre téléphone est pleine. | Editor: files, sync and storage |
| `editor/files/files.pair.out.noRoom.computer` | {count} didn't fit: your computer's gallery is full. \| {count} didn't fit: your computer's gallery is full. | {count} n'a pas trouvé de place : la galerie de votre ordinateur est pleine. \| {count} n'ont pas trouvé de place : la galerie de votre ordinateur est pleine. | Editor: files, sync and storage |
| `editor/files/files.pair.out.full.phone` | Your phone's gallery is full. Nothing was sent. | La galerie de votre téléphone est pleine. Rien n'a été envoyé. | Editor: files, sync and storage |
| `editor/files/files.pair.out.full.computer` | Your computer's gallery is full. Nothing was sent. | La galerie de votre ordinateur est pleine. Rien n'a été envoyé. | Editor: files, sync and storage |
| `editor/files/files.pair.out.busy.phone` | Your phone is busy with other photos. Try again in a moment. | Votre téléphone est occupé avec d'autres photos. Réessayez dans un instant. | Editor: files, sync and storage |
| `editor/files/files.pair.out.busy.computer` | Your computer is busy with other photos. Try again in a moment. | Votre ordinateur est occupé avec d'autres photos. Réessayez dans un instant. | Editor: files, sync and storage |
| `editor/files/files.pair.out.refused.phone` | Your phone refused them. Nothing was sent. | Votre téléphone ne peut pas les recevoir. Rien n'a été envoyé. | Editor: files, sync and storage |
| `editor/files/files.pair.out.refused.computer` | Your computer refused them. Nothing was sent. | Votre ordinateur ne peut pas les recevoir. Rien n'a été envoyé. | Editor: files, sync and storage |
| `editor/files/files.pair.out.declined.phone` | Your phone declined. Nothing was sent. | Refusé sur votre téléphone. Rien n'a été envoyé. | Editor: files, sync and storage |
| `editor/files/files.pair.out.declined.computer` | Your computer declined. Nothing was sent. | Refusé sur votre ordinateur. Rien n'a été envoyé. | Editor: files, sync and storage |
| `editor/files/files.pair.out.lost` | The photo in progress didn't arrive. | La photo en cours n'est pas arrivée. | Editor: files, sync and storage |
| `editor/files/files.pair.out.arrived` | {count} photo did. \| {count} photos did. | {count} photo est arrivée. \| {count} photos sont arrivées. | Editor: files, sync and storage |
| `editor/files/files.pair.reason.tooBig` | {size} MB, over the {limit} MB limit for one photo | {size} Mo, au-dessus de la limite de {limit} Mo par photo | Editor: files, sync and storage |
| `editor/files/files.pair.reason.notPhoto` | not a photo Image Horse can open | ce n'est pas une photo qu'Image Horse peut ouvrir | Editor: files, sync and storage |
| `editor/files/files.pair.reason.overBatch` | over the {max} photos you can send at once | au-delà des {max} photos par envoi | Editor: files, sync and storage |
| `editor/files/files.pair.reason.noOriginal` | its original isn't on this device | l'original n'est pas sur cet appareil | Editor: files, sync and storage |
| `editor/files/files.pair.reason.changed` | It changed on the way (the check didn't match), so it was dropped. | Elle a changé en route (la vérification ne correspondait pas) : elle a été abandonnée. | Editor: files, sync and storage |
| `editor/files/files.pair.reason.wrongSize` | It was a different size than it said, so it was dropped. | Son poids n'était pas celui annoncé : elle a été abandonnée. | Editor: files, sync and storage |
| `editor/files/files.pair.reason.neverArrived` | It never arrived. | Elle n'est jamais arrivée. | Editor: files, sync and storage |
| `editor/files/files.pair.reason.full` | The gallery is full. | La galerie est pleine. | Editor: files, sync and storage |
| `editor/files/files.pair.reason.notAdded` | Couldn't add it to the gallery. | Impossible de l'ajouter à la galerie. | Editor: files, sync and storage |
| `editor/files/files.pair.reason.cannotAdd` | This page can't add photos right now. | Cette page ne peut pas ajouter de photos pour l'instant. | Editor: files, sync and storage |
| `editor/files/files.beta.connections.blurb` | Preview AI app setup, account access boundaries and example prompts. It is built, but switched off on our server until we have checked it by hand, so no app can connect yet. To ask for it, open an issue at github.com/chrislanejones/rust-wasm-photo-tool. | Un aperçu de la configuration des applications d'IA, des limites d'accès au compte et d'exemples de demandes. La fonction est prête, mais désactivée sur notre serveur tant que nous ne l'avons pas vérifiée à la main : aucune application ne peut donc se connecter pour l'instant. Pour la demander, ouvrez une issue sur github.com/chrislanejones/rust-wasm-photo-tool. | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.beta.trash.blurb` | Deleting a share link moves it to a Trash at the bottom of Settings › Shared instead of removing it. It stops working at once, and you can restore it for 7 days (30 on Pro). Trash still counts toward your storage until it is emptied. | Supprimer un lien de partage le place dans une corbeille, en bas de Paramètres › Partages, au lieu de l'effacer. Il cesse aussitôt de fonctionner, et vous pouvez le restaurer pendant 7 jours (30 avec Pro). La corbeille compte dans votre stockage tant qu'elle n'est pas vidée. | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.beta.transfer.label` | Send photos from your phone | Envoyer des photos depuis votre téléphone | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.beta.transfer.blurb` | On your phone, Settings gets a Send to computer button. Photos you send wait in an Inbox in the editor's gallery for 7 days, and count toward your storage until you add or delete them. Turn this on on both devices. | Sur votre téléphone, un bouton Envoyer vers l'ordinateur apparaît dans Paramètres. Les photos envoyées attendent 7 jours dans la boîte de réception, dans la galerie de l'éditeur, et comptent dans votre stockage jusqu'à ce que vous les ajoutiez ou les supprimiez. À activer sur les deux appareils. | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.beta.pair.blurb` | The gallery gets a Pair a phone button. It shows a QR code; scan it with your phone's camera and the two connect directly, with no sign-in. Then Send to phone in the gallery, or Send photos to computer on the phone, moves photos either way, straight between the two. Needs online features on, on both devices. | Un bouton Associer un téléphone apparaît dans la galerie. Il affiche un code QR : scannez-le avec l'appareil photo de votre téléphone et les deux se connectent directement, sans compte. Ensuite, Envoyer vers le téléphone dans la galerie, ou Envoyer des photos vers l'ordinateur sur le téléphone, transmet des photos dans un sens ou dans l'autre, sans intermédiaire. Les fonctions en ligne doivent être activées sur les deux appareils. | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.beta.smartBrush.blurb` | Paint strokes that stop at an edge instead of running over it. The engine side is tested; what nobody has judged is the feel — whether a stroke stops where you expect. | Des traits de pinceau qui s'arrêtent aux contours au lieu de déborder. Le moteur est testé ; ce que personne n'a encore jugé, c'est la sensation : le trait s'arrête-t-il là où vous l'attendez ? | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.beta.photoInfo.label` | Photo info, handled by the engine | Infos de la photo, gérées par le moteur | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.beta.photoInfo.blurb` | Reads, strips and keeps your photos' camera info (EXIF and location) with the app's Rust engine instead of JavaScript. It is checked against the old way on every photo; if the two ever disagree you get the old result, and the difference is noted in Diagnostics. | Lit, supprime et garde les infos de prise de vue de vos photos (EXIF et lieu) avec le moteur Rust de l'application au lieu de JavaScript. Le résultat est comparé à l'ancienne méthode sur chaque photo ; en cas de désaccord, vous obtenez l'ancien résultat, et la différence est notée dans Diagnostics. | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.beta.pageSpeed.blurb` | Auto Compress aims for the size Google PageSpeed actually allows for each photo — bytes against pixels — instead of a flat 200 KB. | La compression automatique vise le poids que Google PageSpeed autorise vraiment pour chaque photo — des octets selon les pixels — au lieu de 200 Ko pour toutes. | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.beta.branches.blurb` | Undo a few steps and then make a different edit, and the steps you undid are kept as a branch under History instead of thrown away. Click one to go back to it. Branches are saved with the photo and come back after a reload; on large photos there is often no room to keep one. | Annulez quelques étapes puis faites une autre modification : les étapes annulées sont gardées comme branche sous Historique au lieu d'être perdues. Cliquez sur une branche pour y revenir. Les branches sont enregistrées avec la photo et reviennent après un rechargement ; sur les grandes photos, il n'y a souvent pas la place d'en garder. | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.beta.heic.label` | Open iPhone photos (HEIC) | Ouvrir les photos d'iPhone (HEIC) | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.beta.heic.blurb` | Open the .heic photos an iPhone takes. They open like any other photo, camera info and all, and save as WebP. The first one takes a moment: a 2 MB decoder downloads then, and only then. | Ouvre les photos .heic prises par un iPhone. Elles s'ouvrent comme les autres, infos de prise de vue comprises, et s'enregistrent en WebP. La première prend un instant : un décodeur de 2 Mo est téléchargé à ce moment-là, et seulement alors. | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.beta.gpuBlur.label` | Blur on the graphics card | Flou sur la carte graphique | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.beta.gpuBlur.blurb` | Runs a whole-image blur through WebGPU when your machine has real graphics hardware, instead of the CPU. Measured faster on one image at a time; a software adapter is refused, and any failure falls back to the CPU. | Applique le flou d'une image entière avec WebGPU, au lieu du processeur, quand votre machine a une vraie carte graphique. Mesuré plus rapide pour une image à la fois ; un adaptateur logiciel est refusé, et tout échec revient au processeur. | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.network.aiGeneration` | \<b>Create AI Image\</b> — your prompt and any images go to an AI server. | \<b>Créer une image IA\</b> — votre description et les images jointes sont envoyées à un serveur d'IA. | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/files/files.network.aiTools` | \<b>{group} › {tool}\</b> — the image goes to an AI server. | \<b>{group} › {tool}\</b> — l'image est envoyée à un serveur d'IA. | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/files/files.network.backup` | \<b>Edit backup\</b> — the latest uploaded copy of each photo you edit is kept on our server, with its layers and undo history, so earlier versions are in it too. | \<b>Sauvegarde des modifications\</b> — la dernière copie envoyée de chaque photo que vous modifiez est gardée sur notre serveur, avec ses calques et son historique d'annulation : les versions précédentes y sont donc aussi. | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/files/files.network.settings` | \<b>Your settings\</b> — your preferences are kept on your account, so your devices match. Own switch: Settings › Sync. | \<b>Vos paramètres\</b> — vos préférences sont gardées dans votre compte, pour que vos appareils soient identiques. Réglage à part : Paramètres › Synchronisation. | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/files/files.network.colors` | \<b>Your saved colors\</b> — your saved swatches are kept on your account. Signed in only. | \<b>Vos couleurs enregistrées\</b> — votre palette est gardée dans votre compte. Seulement si vous êtes connecté. | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/files/files.network.share` | \<b>Share links\</b> — a flat copy is stored on our server for anyone with the link to see. | \<b>Liens de partage\</b> — une copie aplatie est stockée sur notre serveur, visible par toute personne qui a le lien. | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/files/files.network.transfer` | \<b>Send from phone\</b> — each photo is held on our server up to 7 days, until your computer takes it or you delete it. | \<b>Envoi depuis le téléphone\</b> — chaque photo est gardée sur notre serveur 7 jours au maximum, jusqu'à ce que votre ordinateur la prenne ou que vous la supprimiez. | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/files/files.network.pair` | \<b>Phone pairing\</b> — our server holds both devices' network addresses for up to 35 minutes from the start (Cloudflare's STUN server sees them too); photos go device to device. | \<b>Association d'un téléphone\</b> — notre serveur garde les adresses réseau des deux appareils jusqu'à 35 minutes après le début (le serveur STUN de Cloudflare les voit aussi) ; les photos vont d'un appareil à l'autre. | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/files/files.network.voice` | \<b>Voice commands\</b> — the audio of what you say after pressing the mic goes to your browser's maker to become text; never your photos, and nothing to our server. Own switch: Settings › Security › Voice commands. | \<b>Commandes vocales\</b> — l'audio de ce que vous dites après avoir appuyé sur le micro est envoyé à l'éditeur de votre navigateur pour devenir du texte ; jamais vos photos, et rien vers notre serveur. Réglage à part : Paramètres › Sécurité › Commandes vocales. | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/files/files.network.account` | \<b>Signing in\</b> — your email, to the sign-in provider. | \<b>Connexion\</b> — votre e-mail, envoyé au fournisseur de connexion. | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/files/files.network.analytics` | \<b>Anonymous usage analytics\</b> — page views and feature counts, with cookies — never your photos or file names. | \<b>Statistiques d'utilisation anonymes\</b> — pages vues et nombre d'utilisations des fonctions, avec des cookies — jamais vos photos ni vos noms de fichiers. | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/files/files.look.brightness` | Brightness {change} | Luminosité {change} | Editor: files, sync and storage |
| `editor/files/files.look.contrast` | Contrast {change} | Contraste {change} | Editor: files, sync and storage |
| `editor/files/files.look.saturation` | Saturation {change} | Saturation {change} | Editor: files, sync and storage |
| `editor/files/files.look.shadows` | Shadows {change} | Ombres {change} | Editor: files, sync and storage |
| `editor/files/files.look.highlights` | Highlights {change} | Hautes lumières {change} | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/files/files.look.sharpen` | Sharpen {change} | Netteté {change} | Editor: files, sync and storage |
| `editor/files/files.look.blur` | Blur {change} | Flou {change} | Editor: files, sync and storage |
| `editor/files/files.look.sessions` | {count} session, last: {changes} \| {count} sessions, last: {changes} | {count} série, la dernière : {changes} \| {count} séries, la dernière : {changes} | Editor: files, sync and storage |
| `editor/files/files.look.points` | black {black}, white {white}, gamma {gamma} | noir {black}, blanc {white}, gamma {gamma} | Editor: files, sync and storage |
| `editor/files/files.look.then` | {first}; then {next} | {first} ; puis {next} | Editor: files, sync and storage |
| `editor/files/files.look.presets` | {count} preset \| {count} presets, in order | {count} préréglage \| {count} préréglages, dans l'ordre | Editor: files, sync and storage |
| `editor/files/files.svg.notSvg` | That isn't SVG code. It should start with \<svg. | Ce n'est pas du code SVG. Il devrait commencer par \<svg. | Editor: files, sync and storage |
| `editor/files/files.svg.empty` | This \<svg> is empty. There is nothing inside it to draw. | Ce \<svg> est vide. Il ne contient rien à dessiner. | Editor: files, sync and storage |
| `editor/files/files.ai.timedOut` | The AI service didn't answer in time. Your photo is unchanged. | Le service d'IA n'a pas répondu à temps. Votre photo n'a pas changé. | Editor: files, sync and storage |
| `editor/files/files.ai.onlineOff` | Online features are off, so nothing is sent. Turn them on in Settings › Security to use this. | Les fonctions en ligne sont désactivées : rien n'est envoyé. Activez-les dans Paramètres › Sécurité pour utiliser cet outil. | Editor: files, sync and storage |
| `editor/files/files.ai.generate.onlineOff` | Online features are off, so nothing is sent. Turn them on in Settings › Security. | Les fonctions en ligne sont désactivées : rien n'est envoyé. Activez-les dans Paramètres › Sécurité. | Editor: files, sync and storage |
| `editor/files/files.ai.referenceFailed` | Reference upload failed ({status}) | Échec de l'envoi de l'image de référence ({status}) | Editor: files, sync and storage |
| `editor/files/files.share.onlineOff` | Online features are off, so nothing leaves this tab. | Les fonctions en ligne sont désactivées : rien ne quitte cet onglet. | [Editor: create/ocr](shots/fr/editor-create-ocr.webp) |
| `editor/files/files.share.uploadFailed` | Snapshot upload failed ({status}) | Échec de l'envoi de la copie ({status}) | Editor: files, sync and storage |
| `editor/files/files.sync.outOfStep` | This version of Image Horse is out of step with the server. Reload to update it. | Cette version d'Image Horse n'est plus compatible avec le serveur. Rechargez la page pour la mettre à jour. | Editor: files, sync and storage |
| `editor/files/files.sync.tooLarge` | One of your synced documents is larger than the server accepts. | L'un de vos documents synchronisés dépasse la taille acceptée par le serveur. | Editor: files, sync and storage |
| `editor/files/files.sync.signedOut` | The server did not recognize your sign-in. Sign in again to resume syncing. | Le serveur n'a pas reconnu votre connexion. Connectez-vous à nouveau pour reprendre la synchronisation. | Editor: files, sync and storage |
| `editor/files/files.sync.keptChanging` | "{name}" kept changing on another device while this one was sending. | « {name} » changeait sans cesse sur un autre appareil pendant l'envoi depuis celui-ci. | Editor: files, sync and storage |
| `editor/files/files.tier.layers` | {limit} per image | {limit} par image | Editor: files, sync and storage |
| `editor/files/files.switch.notSaved` | The outgoing edits couldn't be saved ({name}). They are still in the canvas; select that photo to continue editing or try again. | Impossible d'enregistrer les modifications de la photo quittée ({name}). Elles sont encore dans le canevas ; sélectionnez cette photo pour continuer ou réessayer. | Editor: files, sync and storage |
| `editor/files/files.open.tooLarge` | Image is too large to open ({width}x{height}, {megapixels} MP). The limit is {limit} MP. | L'image est trop grande pour être ouverte ({width}x{height}, {megapixels} Mpx). La limite est de {limit} Mpx. | Editor: files, sync and storage |
| `editor/files/files.heic.noImage` | No image found in this HEIC file | Aucune image dans ce fichier HEIC | Editor: files, sync and storage |
| `editor/files/files.heic.noSize` | HEIC image reports no usable size | L'image HEIC n'indique pas de taille utilisable | Editor: files, sync and storage |
| `editor/files/files.heic.noWorker` | HEIC files are decoded in a Web Worker, and this browser wouldn't start one. | Les fichiers HEIC sont décodés dans un Web Worker, et ce navigateur n'a pas voulu en démarrer un. | Editor: files, sync and storage |
| `editor/files/files.undoDepth.full` | Undo can go back the full {max} steps. | Vous pouvez annuler les {max} étapes, le maximum. | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/files/files.undoDepth.all` | Undo can go back {max} steps. | Vous pouvez annuler {max} étapes. | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/files/files.undoDepth.some` | Undo can go back about {count} step of {max}. Each step keeps a whole copy of this image, and the room for copies is fixed, so the bigger the image, the fewer fit. \| Undo can go back about {count} steps of {max}. Each step keeps a whole copy of this image, and the room for copies is fixed, so the bigger the image, the fewer fit. | Vous pouvez annuler environ {count} étape sur {max}. Chaque étape garde une copie entière de cette image, et la place pour ces copies est fixe : plus l'image est grande, moins il en tient. \| Vous pouvez annuler environ {count} étapes sur {max}. Chaque étape garde une copie entière de cette image, et la place pour ces copies est fixe : plus l'image est grande, moins il en tient. | Editor: files, sync and storage |

## Editor: voice (117)

| Line | English | French | Where |
| --- | --- | --- | --- |
| `editor/voice/voice.where.device` | Commands, no AI · On this device | Commandes, sans IA · Sur cet appareil | Editor: voice |
| `editor/voice/voice.where.service` | Commands, no AI · Browser's speech service | Commandes, sans IA · Service vocal du navigateur | [Editor: settings/appearance](shots/fr/editor-settings-appearance.webp) |
| `editor/voice/voice.again` | Didn't catch that, still listening | Je n'ai pas compris, j'écoute encore | Editor: voice |
| `editor/voice/voice.typeIt` | Type a command, then press Enter | Écrivez une commande, puis appuyez sur Entrée | Editor: voice |
| `editor/voice/voice.confirm.ask` | {label}? | {label} ? | Editor: voice |
| `editor/voice/voice.confirm.typed` | Press Enter to run it, Escape to cancel | Appuyez sur Entrée pour valider, Échap pour annuler | Editor: voice |
| `editor/voice/voice.editWords.title` | Stop listening and edit the words | Arrêter l'écoute et modifier les mots | Editor: voice |
| `editor/voice/voice.stop.title` | Stop listening and run what was heard | Arrêter l'écoute et exécuter ce qui a été entendu | Editor: voice |
| `editor/voice/voice.tip` | Try “zoom in”, “brush”, “undo”. Say “what can I say” for more. | Essayez « zoom avant », « pinceau », « annuler ». Dites « que puis-je dire » pour en savoir plus. | Editor: voice |
| `editor/voice/voice.field.placeholder` | Type a command, e.g. zoom in | Écrivez une commande, ex. : zoom avant | Editor: voice |
| `editor/voice/voice.try` | Try: | Essayez : | Editor: voice |
| `editor/voice/voice.error.noSpeech` | Didn't hear anything — try again, or type it | Rien entendu. Réessayez, ou écrivez la commande | Editor: voice |
| `editor/voice/voice.error.noMic` | No microphone found — check it's connected and not in use | Aucun micro trouvé. Vérifiez qu'il est branché et libre | Editor: voice |
| `editor/voice/voice.error.blocked` | Microphone blocked — allow it from the lock icon in the address bar, or type it | Micro bloqué. Autorisez-le avec le cadenas de la barre d'adresse, ou écrivez la commande | Editor: voice |
| `editor/voice/voice.error.noStart` | The microphone didn't start — check the mic permission in the address bar, or type it | Le micro n'a pas démarré. Vérifiez son autorisation dans la barre d'adresse, ou écrivez la commande | Editor: voice |
| `editor/voice/voice.error.offline` | You're offline — the browser's speech service needs a connection. Type it instead | Vous êtes hors connexion et le service vocal du navigateur en a besoin. Écrivez la commande | Editor: voice |
| `editor/voice/voice.error.network` | Couldn't reach the speech service — try again, or type it | Impossible de joindre le service vocal. Réessayez, ou écrivez la commande | Editor: voice |
| `editor/voice/voice.error.stopped` | Voice stopped — try again, or type it | La voix s'est arrêtée. Réessayez, ou écrivez la commande | Editor: voice |
| `editor/voice/voice.error.nothingHeld` | Didn't hear anything — try again | Rien entendu. Réessayez | Editor: voice |
| `editor/voice/voice.error.deviceOnly` | Voice is set to this device only, and on-device speech isn't ready | La voix est réglée sur « Cet appareil seulement », et la reconnaissance sur l'appareil n'est pas prête | Editor: voice |
| `editor/voice/voice.error.noRecognizer` | No speech recognition here — type a command | Pas de reconnaissance vocale ici. Écrivez une commande | Editor: voice |
| `editor/voice/voice.miss.negated` | Heard “don't” or “not” — nothing ran | Une négation a été entendue : rien n'a été fait | Editor: voice |
| `editor/voice/voice.miss.two` | Heard two different commands — pick one | Deux commandes différentes entendues. Choisissez-en une | Editor: voice |
| `editor/voice/voice.miss.number` | Check the number, then press Enter | Vérifiez le nombre, puis appuyez sur Entrée | Editor: voice |
| `editor/voice/voice.unavailable` | {label} isn't available right now | « {label} » n'est pas disponible pour l'instant | Editor: voice |
| `editor/voice/voice.failed` | {label} didn't work — try again | « {label} » n'a pas marché. Réessayez | Editor: voice |
| `editor/voice/voice.repeat.never` | Won't repeat {label} | « {label} » n'est pas répété | Editor: voice |
| `editor/voice/voice.log.asked` | {label}? (asked first) | {label} ? (demandé avant) | Editor: voice |
| `editor/voice/voice.steps.photoChanged` | Stopped after {done} of {total} — the photo changed | Arrêt après {done} sur {total} : la photo a changé | Editor: voice |
| `editor/voice/voice.steps.partly` | Did {done} of {total}. Then: {why} | {done} sur {total} fait. Ensuite : {why} | Editor: voice |
| `editor/voice/voice.batch` | Voice edits one photo — leave Batch first | La voix modifie une seule photo. Quittez d'abord Lot | Editor: voice |
| `editor/voice/voice.mask` | Finish painting the layer mask first | Terminez d'abord de peindre le masque de calque | Editor: voice |
| `editor/voice/voice.value.most` | {value} (the most) | {value} (le maximum) | Editor: voice |
| `editor/voice/voice.value.least` | {value} (the least) | {value} (le minimum) | Editor: voice |
| `editor/voice/voice.pick.brush` | That's the Brush's — say “select brush” first | C'est pour le Pinceau. Dites d'abord « utilise le pinceau » | Editor: voice |
| `editor/voice/voice.pick.eraser` | That's the Eraser's — say “select eraser” first | C'est pour la Gomme. Dites d'abord « utilise la gomme » | Editor: voice |
| `editor/voice/voice.pick.opacity` | Opacity works with Brush, Pen, Text or Eraser — pick one first | L'opacité marche avec Pinceau, Plume, Texte ou Gomme. Choisissez-en un d'abord | Editor: voice |
| `editor/voice/voice.pick.hardness` | Hardness works with the Brush or the Eraser — pick one first | La dureté marche avec le Pinceau ou la Gomme. Choisissez-en un d'abord | Editor: voice |
| `editor/voice/voice.noOpacity` | Magic Eraser has no opacity | La Gomme magique n'a pas d'opacité | Editor: voice |
| `editor/voice/voice.penNoSize` | The Pen has no brush size | La Plume n'a pas de taille de pinceau | Editor: voice |
| `editor/voice/voice.quarterTurns` | Rotate turns a quarter at a time — say rotate left or rotate right | La photo pivote par quarts de tour. Dites « pivote à gauche » ou « pivote à droite » | Editor: voice |
| `editor/voice/voice.edit.nothingPicked` | Nothing is selected — draw something, or click a shape first | Rien n'est sélectionné. Dessinez quelque chose, ou cliquez d'abord sur une forme | Editor: voice |
| `editor/voice/voice.edit.none` | There's no {thing} on this layer | Pas de {thing} sur ce calque | Editor: voice |
| `editor/voice/voice.edit.several` | There's more than one {thing} — click the one you mean first | Il y en a plusieurs ({thing}). Cliquez d'abord sur le bon | Editor: voice |
| `editor/voice/voice.edit.textOutline` | Text has no outline — only shapes do | Le texte n'a pas de contour, seules les formes en ont un | Editor: voice |
| `editor/voice/voice.edit.lineEdge` | A line is all edge — delete it instead | Une ligne n'est qu'un contour. Supprimez-la plutôt | Editor: voice |
| `editor/voice/voice.edit.nothingLeft` | There'd be nothing left to see — fill it with a color first | Il ne resterait rien à voir. Remplissez-la d'abord d'une couleur | Editor: voice |
| `editor/voice/voice.edit.noOutline` | It has no outline yet — say “add an outline” | Elle n'a pas encore de contour. Dites « ajoute un contour » | Editor: voice |
| `editor/voice/voice.edit.drawnLine` | A drawn line can't be changed by voice yet — only moved, copied or deleted | Un trait à main levée ne peut pas encore être changé à la voix, seulement déplacé, copié ou supprimé | Editor: voice |
| `editor/voice/voice.edit.smallest` | That's as small as it goes | Impossible de réduire davantage | Editor: voice |
| `editor/voice/voice.edit.textOnTop` | Text is always on top of the shapes | Le texte est toujours au-dessus des formes | Editor: voice |
| `editor/voice/voice.edit.atFront` | It's already at the front | C'est déjà au premier plan | Editor: voice |
| `editor/voice/voice.edit.noDraw` | Couldn't draw on this layer | Impossible de dessiner sur ce calque | Editor: voice |
| `editor/voice/voice.edit.noWrite` | Couldn't write on this layer | Impossible d'écrire sur ce calque | Editor: voice |
| `editor/voice/voice.edit.unavailable` | That isn't available right now | Ce n'est pas disponible pour l'instant | Editor: voice |
| `editor/voice/voice.layer.background` | The background layer is on — pick the photo's layer first | Le calque d'arrière-plan est actif. Choisissez d'abord celui de la photo | Editor: voice |
| `editor/voice/voice.layer.hidden` | This layer is hidden — say “show layer” first | Ce calque est masqué. Dites d'abord « affiche le calque » | Editor: voice |
| `editor/voice/voice.layer.onlyThatWay` | That's the only layer that way | Il n'y a pas d'autre calque de ce côté | Editor: voice |
| `editor/voice/voice.layer.plan` | Checking your plan — try again in a moment | Vérification de votre forfait. Réessayez dans un instant | Editor: voice |
| `editor/voice/voice.layer.limit` | Layer limit reached ({limit}) | Limite de calques atteinte ({limit}) | Editor: voice |
| `editor/voice/voice.layer.top` | It's already the top layer | C'est déjà le calque du haut | Editor: voice |
| `editor/voice/voice.layer.bottom` | It's already the bottom layer | C'est déjà le calque du bas | Editor: voice |
| `editor/voice/voice.layer.showing` | This layer is already showing | Ce calque est déjà affiché | Editor: voice |
| `editor/voice/voice.layer.isHidden` | This layer is already hidden | Ce calque est déjà masqué | Editor: voice |
| `editor/voice/voice.layer.allShowing` | Every layer is already showing | Tous les calques sont déjà affichés | Editor: voice |
| `editor/voice/voice.auto.unavailable` | Auto isn't available right now | Le réglage automatique n'est pas disponible pour l'instant | Editor: voice |
| `editor/voice/voice.preset.none` | There's no {name} preset | Le préréglage {name} n'existe pas | Editor: voice |
| `editor/voice/voice.size.whichIt` | “It” could be the selected shape — say “resize the photo” | « Ça » pourrait être la forme sélectionnée. Dites « redimensionne la photo » | Editor: voice |
| `editor/voice/voice.size.sameShape` | The photo is already that shape | La photo a déjà ces proportions | Editor: voice |
| `editor/voice/voice.size.same` | The photo is already that size | La photo a déjà cette taille | Editor: voice |
| `editor/voice/voice.size.only` | The photo is only {w} by {h} pixels | La photo ne fait que {w} par {h} pixels | Editor: voice |
| `editor/voice/voice.size.tooMuch` | That's more than there is — the photo is {w} by {h} pixels | C'est plus que ce qu'il y a. La photo fait {w} par {h} pixels | Editor: voice |
| `editor/voice/voice.size.stretch` | That would stretch the photo — say “resize to {w} wide”, or crop it first | La photo serait déformée. Dites « redimensionne à {w} de large », ou recadrez-la d'abord | Editor: voice |
| `editor/voice/voice.size.tooBig` | That's too big — {max} pixels a side is the most | C'est trop grand. Le maximum est de {max} pixels par côté | Editor: voice |
| `editor/voice/voice.size.noBox` | Draw a crop box first, or say “crop to a square” | Tracez d'abord un cadre de recadrage, ou dites « recadre en carré » | Editor: voice |
| `editor/voice/voice.size.unavailable` | Resize isn't available right now | Le redimensionnement n'est pas disponible pour l'instant | Editor: voice |
| `editor/voice/voice.size.notSaved` | Resized, but it couldn't be saved — undo and try again | Taille changée, mais l'enregistrement a échoué. Annulez et réessayez | Editor: voice |
| `editor/voice/voice.size.qualityRange` | Quality goes from 10 to 100 | La qualité va de 10 à 100 | Editor: voice |
| `editor/voice/voice.size.qualityAlready` | Quality is already {value} | La qualité est déjà à {value} | Editor: voice |
| `editor/voice/voice.export.unavailable` | Export isn't available right now | L'exportation n'est pas disponible pour l'instant | Editor: voice |
| `editor/voice/voice.export.open` | Export is already open — pick it there | L'exportation est déjà ouverte. Choisissez-le là | Editor: voice |
| `editor/voice/voice.export.noAvif` | This browser can't write AVIF — say WebP or JPEG | Ce navigateur ne peut pas créer d'AVIF. Dites WebP ou JPEG | Editor: voice |
| `editor/voice/voice.export.pngQuality` | PNG keeps every pixel, so it has no quality — say JPEG or WebP | Le PNG garde chaque pixel, donc il n'a pas de qualité. Dites JPEG ou WebP | Editor: voice |
| `editor/voice/voice.export.notOpened` | {why} — Export wasn't opened | {why}. L'exportation ne s'est pas ouverte | Editor: voice |
| `editor/voice/voice.export.photoChanged` | The photo changed, so Export wasn't opened | La photo a changé, donc l'exportation ne s'est pas ouverte | Editor: voice |
| `editor/voice/voice.export.didntOpen` | Export didn't open — try again | L'exportation ne s'est pas ouverte. Réessayez | Editor: voice |
| `editor/voice/voice.help.body` | Press Voice or \<alt>Alt\</alt> \<key>M\</key> and say one. Hold either to talk, and let go to run it. | Appuyez sur Voix ou \<alt>Alt\</alt> \<key>M\</key> et dites une commande. Maintenez pour parler, relâchez pour l'exécuter. | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.help.englishToo` | English commands work in every language. | Les commandes en anglais marchent aussi. | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.help.onNow` | {title} (on now) | {title} (actif) | Editor: voice |
| `editor/voice/voice.help.recent.note` | Kept for this session only — never saved or sent. | Seulement pendant cette session. Rien n'est enregistré ni envoyé. | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.help.diagnostics` | Diagnostics on · {count} events, this tab only | Diagnostic activé · {count} événements, cet onglet seulement | Editor: voice |
| `editor/voice/voice.help.palette` | Anything in the command palette | Tout ce qui est dans la palette de commandes | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.help.palette.body` | Say a tool or a Settings page by its name, the way the palette (\<alt>Alt\</alt> \<key>,\</key>) lists it. | Dites le nom d'un outil ou d'une page des Paramètres, comme dans la palette (\<alt>Alt\</alt> \<key>,\</key>). | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.draw` | Any shape or arrow, in the middle, selected | N'importe quelle forme ou flèche, au centre et sélectionnée | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.drawMore` | Say its size, color and place too | Dites aussi sa taille, sa couleur et sa place | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.write` | Text on the photo, word for word | Du texte sur la photo, mot pour mot | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.order` | Above or below other shapes | Au-dessus ou en dessous des autres formes | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.all` | Every one on the layer (a delete asks first) | Toutes celles du calque (demande avant de supprimer) | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.delete` | Remove it (say undo to bring it back) | La supprime (dites « annuler » pour la récupérer) | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.brighter` | Brightness, a step at a time | La luminosité, pas à pas | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.cropShape` | Any shape, from the middle | N'importe quel format, depuis le centre | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.cropFrom` | Choose which part to keep | Choisissez la partie à garder | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.cropOff` | Cut from one side, or all of them | Coupe d'un côté, ou de tous | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.quality` | How much a JPEG, WebP or AVIF keeps | Ce que garde un JPEG, WebP ou AVIF | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.exportAs` | Opens Export with that picked | Ouvre l'exportation avec ce choix | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.layerAdd` | A new layer above this one | Un nouveau calque au-dessus | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.layerOpacity` | How see-through the layer is | La transparence du calque | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.zoomHome` | Back to 100 %, like Alt + 0 | Retour à 100 %, comme Alt + 0 | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.rotateLeft` | Turn the photo a quarter turn | Pivote la photo d'un quart de tour | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.rotate` | Turn it right, in quarter turns | La pivote à droite, par quarts de tour | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.brushSize` | The brush's size, with Brush on | La taille du pinceau, avec Pinceau actif | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.opacity` | Brush, Pen, Text or Eraser opacity | Opacité de Pinceau, Plume, Texte ou Gomme | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.hardness` | How crisp the brush's edge is | La netteté du bord du pinceau | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.eraserSize` | The Eraser's size, with Eraser on | La taille de la gomme, avec Gomme active | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.eraserHardness` | How crisp the Eraser's edge is | La netteté du bord de la gomme | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.brushColor` | The Brush's color: a swatch's name, like red or black | La couleur du Pinceau : le nom d'un échantillon, comme rouge ou noir | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.again` | The last command again (never a delete) | Encore la dernière commande (jamais une suppression) | [Editor: voice help](shots/fr/editor-voice-help.webp) |

## Website: about (17)

| Line | English | French | Where |
| --- | --- | --- | --- |
| `site/about/eyebrow` | About · one person, one horse | À propos · une personne, un cheval | [Website: /about](shots/fr/site-about.webp) |
| `site/about/heading` | Named after a horse. The horse is real. | Il porte le nom d’un cheval. Le cheval existe. | [Website: /about](shots/fr/site-about.webp) |
| `site/about/lede` | Image Horse is one person’s project. It started as a way to crop and compress a photo without handing it to somebody else’s server, and the browser turned out to be capable of far more than that. The idea hasn’t changed: editing that is simple enough to start in a tab and private enough to keep your pictures on your own device while you work. \<a>Try it in the editor\</a> | Image Horse est le projet d’une seule personne. Au départ, il s’agissait de recadrer et de compresser une photo sans la confier au serveur de quelqu’un d’autre, et le navigateur s’est révélé capable de bien plus. L’idée n’a pas changé : des retouches assez simples pour commencer dans un onglet, et assez privées pour que vos images restent sur votre appareil pendant que vous travaillez. \<a>Essayez-le dans l’éditeur\</a> | [Website: /about](shots/fr/site-about.webp) |
| `site/about/closing.line` | The editor is free and needs no account. | L’éditeur est gratuit et ne demande aucun compte. | [Website: /about](shots/fr/site-about.webp) |
| `site/about/closing.sub` | It runs on your own machine. Nothing you open is uploaded to edit it. | Il tourne sur votre propre machine. Rien de ce que vous ouvrez n’est envoyé pour être modifié. | [Website: /about](shots/fr/site-about.webp) |
| `site/about/chris.role` | Builds Image Horse | Construit Image Horse | [Website: /about](shots/fr/site-about.webp) |
| `site/about/chris.alt` | Chris Lane Jones and Theo Browne at RenderATL, both wearing conference lanyards, in front of a pink-lit wall. | Chris Lane Jones et Theo Browne à RenderATL, badges de la conférence autour du cou, devant un mur éclairé en rose. | [Website: /about](shots/fr/site-about.webp) |
| `site/about/chris.1` | I build web software, mostly in React and Next.js, and I still take WordPress work. Image Horse started because I wanted to crop and compress a photo without handing it to somebody else's server, and the browser turned out to be capable of far more than that. | Je crée des logiciels web, surtout en React et Next.js, et j’accepte encore des travaux WordPress. Image Horse est né parce que je voulais recadrer et compresser une photo sans la confier au serveur de quelqu’un d’autre, et le navigateur s’est révélé capable de bien plus. | [Website: /about](shots/fr/site-about.webp) |
| `site/about/chris.2` | I graduated from the University of North Florida in 2013 after three communications internships, and started out editing video. Building my own site was more interesting than the editing, so I changed careers. | J’ai obtenu mon diplôme de l’University of North Florida en 2013 après trois stages en communication, et j’ai commencé par le montage vidéo. Construire mon propre site m’intéressait plus que le montage, alors j’ai changé de métier. | [Website: /about](shots/fr/site-about.webp) |
| `site/about/chris.3` | I ran Richmond's WordPress meetup from January 2022 to January 2025, and before that was Digital Director for the Jacksonville Online Marketing Meetup. Eight years in Virginia — Harrisonburg, then Louisa, close to Richmond and closer to the mountains — and in 2026 we moved back to Florida. I still work remotely for the Commonwealth of Virginia. | J’ai animé le meetup WordPress de Richmond de janvier 2022 à janvier 2025, après avoir été directeur numérique du Jacksonville Online Marketing Meetup. Huit ans en Virginie (Harrisonburg, puis Louisa, près de Richmond et plus près encore des montagnes), et en 2026 nous sommes revenus en Floride. Je travaille toujours à distance pour le Commonwealth of Virginia. | [Website: /about](shots/fr/site-about.webp) |
| `site/about/chris.contact` | Contact | Contact | [Website: /](shots/fr/site-home.webp) |
| `site/about/naji.role` | The horse | Le cheval | [Website: /](shots/fr/site-home.webp) |
| `site/about/naji.alt` | Naji, a chestnut horse in a blue and patterned halter, standing under a tree in a fenced green pasture and looking straight at the camera. | Naji, un cheval alezan au licol bleu à motifs, debout sous un arbre dans un pré vert clôturé, regarde droit vers l’appareil. | [Website: /](shots/fr/site-home.webp) |
| `site/about/naji.1` | Naji — Arabic for "survivor" — is an Arabian horse. He is the only horse of his herd who survived, which is what the name means. | Naji (« survivant » en arabe) est un pur-sang arabe. Il est le seul cheval de son troupeau à avoir survécu, et c’est ce que dit son nom. | [Website: /](shots/fr/site-home.webp) |
| `site/about/naji.2` | He can be ridden, though he does not make it easy. He still lives in Louisa, Virginia. Becky wants him with us in Jacksonville, so we are working on bringing him down. | On peut le monter, même s’il ne facilite pas les choses. Il vit encore à Louisa, en Virginie. Becky veut l’avoir près de nous à Jacksonville, alors nous préparons sa venue. | [Website: /about](shots/fr/site-about.webp) |
| `site/about/naji.3` | He has also worked as a therapy horse: my wife Becky counseled people with him through \<a>Heaven's Rays Ministries\</a>. A horse notices what a person is carrying before they say it out loud, which turns out to be the whole point. | Il a aussi été cheval de thérapie : ma femme Becky accompagnait des personnes avec lui au sein de \<a>Heaven's Rays Ministries\</a>. Un cheval remarque ce qu’une personne porte avant qu’elle le dise à voix haute, et c’est là tout l’intérêt. | [Website: /about](shots/fr/site-about.webp) |
| `site/about/naji.4` | He is why the editor is named after a horse. A workhorse is a tool that does the job and does not fuss. Image Horse. | C’est grâce à lui que l’éditeur porte le nom d’un cheval. Un cheval de trait est un outil qui fait le travail sans faire d’histoires. Image Horse. | [Website: /](shots/fr/site-home.webp) |

## Website: architecture (218)

| Line | English | French | Where |
| --- | --- | --- | --- |
| `site/architecture/eyebrow` | Architecture · as of {version}, {date} | Architecture · à la {version}, {date} | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/title` | One half is the editor. The other half is optional. | Une moitié est l’éditeur. L’autre est facultative. | [Website: /](shots/fr/site-home.webp) |
| `site/architecture/lede` | Everything inside the solid box runs in your tab. Cut the dashed box off entirely and what’s left is still a complete image editor — that isn’t a fallback mode, it’s the free editor everyone gets. | Tout ce qui se trouve dans le cadre plein tourne dans votre onglet. Retirez entièrement le cadre en pointillés : ce qui reste est toujours un éditeur d’images complet. Ce n’est pas un mode de secours, c’est l’éditeur gratuit que tout le monde reçoit. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/filter.label` | Show the architecture for one kind of user | Afficher l’architecture pour un type d’utilisateur | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/filter.all` | Full architecture | Architecture complète | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/filter.all.sub` | every plane | tous les plans | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/filter.demo` | Logged out | Non connecté | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/filter.demo.sub` | browser only | navigateur seul | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/filter.free` | Logged in | Connecté | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/filter.free.sub` | + sync & shares | + synchro et partage | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/filter.pro` | Paid | Payant | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/filter.pro.sub` | + AI passes | + passes d’IA | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/note.all` | Everything, including the parts that aren’t built yet. | Tout, y compris les parties qui ne sont pas encore construites. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/note.demo` | No account, and no photo ever goes to a server — every edit runs on your machine. Clerk's SDK still calls its own servers on load, so it isn't a zero-network page. The dashed plane stays shut, apart from one Beta: Pair a phone asks the server to introduce your phone to this browser, and the photos then go straight between the two. Voice commands (Beta) go to your browser's own speech service, not to us, and never carry a photo. This is the editor everyone gets, and it is the whole editor. | Pas de compte, et aucune photo ne part jamais vers un serveur : chaque retouche se fait sur votre machine. Le SDK de Clerk appelle quand même ses propres serveurs au chargement, ce n’est donc pas une page sans réseau. Le plan en pointillés reste fermé, à une Beta près : Associer un téléphone demande au serveur de présenter votre téléphone à ce navigateur, puis les photos passent directement de l’un à l’autre. Les commandes vocales (Beta) vont au service vocal de votre propre navigateur, pas chez nous, et ne transportent jamais de photo. C’est l’éditeur que tout le monde reçoit, et c’est l’éditeur entier. | Website: architecture |
| `site/architecture/note.free` | Signing in adds sync, history and share links, and as Betas, a trash for share links and sending photos from your phone. The AI proxy stays dark: nothing is sent to Replicate on this tier. | Se connecter ajoute la synchronisation, l’historique et les liens de partage et, en Beta, une corbeille pour ces liens et l’envoi de photos depuis votre téléphone. Le proxy d’IA reste éteint : à ce niveau, rien n’est envoyé à Replicate. | Website: architecture |
| `site/architecture/note.pro` | Everything that ships today. Paid is the only entitlement where a photo of yours reaches an inference server. An admin is entitled to all of this by role, not by purchase. | Tout ce qui est disponible aujourd’hui. Payant est le seul droit d’accès avec lequel une de vos photos atteint un serveur d’inférence. Un administrateur a droit à tout cela par son rôle, pas par un achat. | Website: architecture |
| `site/architecture/take.mermaid` | Download the .mermaid source | Télécharger la source .mermaid | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/take.pdf` | Download it as a PDF | Le télécharger en PDF | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/take.doc` | Read the full architecture doc | Lire le document d’architecture complet | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/take.foot` | flowchart TB · the dashed subgraph is the plane you can cut · the PDF is one page | flowchart TB · le sous-graphe en pointillés est le plan que vous pouvez couper · le PDF tient en une page | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/fig.head` | Fig. {number} · {title} | Fig. {number} · {title} | Website: architecture |
| `site/architecture/fig.map` | System map | Carte du système | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/fig.parts` | Parts list | Liste des pièces | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/fig.signal` | Signal path | Trajet du signal | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/fig.database` | Database | Base de données | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/strip.fig` | Fig. | Fig. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/strip.fig.value` | {number} of {total} | {number} sur {total} | Website: architecture |
| `site/architecture/strip.title` | Title | Titre | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/strip.solid` | Solid line | Trait plein | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/strip.solid.value` | Runs in your tab | Tourne dans votre onglet | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/strip.dashed` | Dashed line | Pointillés | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/strip.dashed.value` | A server, optional | Un serveur, facultatif | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/strip.rev` | Rev | Rév. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/strip.pipeline` | Op-log pipeline | Chaîne du journal d’opérations | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/strip.calls` | Server calls | Appels au serveur | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/strip.calls.value` | None | Aucun | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/strip.since` | Live since | Actif depuis | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/browser.tab` | Browser \<span>no server in the edit path · one {size} KB engine\</span> | Navigateur \<span>aucun serveur sur le trajet des retouches · un seul moteur de {size} Ko\</span> | Website: architecture |
| `site/architecture/ui.title` | UI plane | Plan d’interface | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/ui.shell` | AppShell: composition and layout only | AppShell : composition et mise en page seulement | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/ui.registry` | Tool registry: {count} modules registered; routing still hand-wired in AppShell | Registre des outils : {count} modules enregistrés ; le routage est encore câblé à la main dans AppShell | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/ui.hooks` | Session hooks: image · selection · canvas · mask · resize & compress · shapes | Hooks de session : image · sélection · canevas · masque · redimensionner et compresser · formes | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/ui.stores` | {count} Zustand stores: {names} | {count} stores Zustand : {names} | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/store.ui` | UI | interface | Website: architecture |
| `site/architecture/store.view` | view | vue | Website: architecture |
| `site/architecture/store.tool` | tool | outil | Website: architecture |
| `site/architecture/store.gallery` | gallery | galerie | Website: architecture |
| `site/architecture/store.annotation` | annotation | annotation | Website: architecture |
| `site/architecture/store.guides` | guides | repères | Website: architecture |
| `site/architecture/store.perspective` | perspective | perspective | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/store.textBox` | text box | zone de texte | Website: architecture |
| `site/architecture/store.cornerFocus` | corner focus | coin actif | Website: architecture |
| `site/architecture/store.exportLimit` | export limit | limite d’export | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/store.batchCrop` | batch crop | recadrage par lot | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/store.batchGroup` | batch group | groupe du lot | Website: architecture |
| `site/architecture/store.batchRedact` | batch redact | caviardage par lot | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/store.batchResize` | batch resize | taille par lot | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/store.batchStrip` | batch strip info | suppression des infos par lot | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/store.batchView` | batch view | vue du lot | Website: architecture |
| `site/architecture/store.branches` | history branches | branches de l’historique | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/store.undo` | undo history | historique d’annulation | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/store.look` | look | style | Website: architecture |
| `site/architecture/store.compare` | screenshot compare | comparaison de captures | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/store.svg` | SVG source | source SVG | Website: architecture |
| `site/architecture/store.zip` | ZIP recipes | recettes ZIP | Website: architecture |
| `site/architecture/compute.title` | Compute plane | Plan de calcul | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/compute.sub` | where the pixels are touched | là où l’on touche aux pixels | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/compute.engine` | \<b>Engine worker\</b>: the engine and the canvas both live here, off the main thread. Main-thread blocking per heavy op: 129–137 ms → 0. | \<b>Worker du moteur\</b> : le moteur et le canevas vivent tous deux ici, hors du fil principal. Blocage du fil principal par opération lourde : 129–137 ms → 0. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/compute.wasm` | \<b>WASM engine, stamp_tool\</b>: kernels, TileBuffer, OpLog, PatchMatch | \<b>Moteur WASM, stamp_tool\</b> : noyaux, TileBuffer, OpLog, PatchMatch | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/compute.describer` | \<b>Local describer\</b>: names a photo from what’s in it, inside the engine. No account, no per-image cost. | \<b>Descripteur local\</b> : nomme une photo d’après ce qu’elle contient, dans le moteur. Pas de compte, pas de coût par image. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/compute.codec` | Codec worker: WebP/JPEG encode · gallery thumbnails | Worker des codecs : encodage WebP/JPEG · vignettes de la galerie | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/compute.fonts` | Fonts: three families served as static files, registered with the engine at runtime | Polices : trois familles servies en fichiers statiques, enregistrées dans le moteur à l’exécution | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/compute.rayon` | rayon worker pool: tried and dropped, 8–31× slower than the single-threaded kernel | groupe de workers rayon : essayé puis abandonné, 8–31× plus lent que le noyau à un seul fil | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/compute.webgpu` | WebGPU backend: the whole-image blur, behind a Beta switch, back to the CPU on any failure | Backend WebGPU : le flou de l’image entière, derrière un interrupteur Beta, avec retour au CPU au moindre échec | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/persist.title` | Persistence plane | Plan de persistance | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/persist.originals` | originals: content-addressed (SHA-256), immutable | originals : adressés par leur contenu (SHA-256), immuables | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/persist.opLogs` | opLogs + keyframes: the op format is at v{version} | opLogs + keyframes : le format des opérations en est à la v{version} | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/persist.manifest` | gallery manifest | manifeste de la galerie | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/persist.cache` | renderCache: disposable | renderCache : jetable | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/browser.foot` | Plus localStorage for lightweight prefs, and a sync layer over both: a BroadcastChannel keeps every tab on this device in step, and, only when signed in, Convex carries the same three documents to your other devices. Your photos are not in it. | S’y ajoutent localStorage pour les préférences légères et une couche de synchronisation au-dessus des deux : un BroadcastChannel garde au même point tous les onglets de cet appareil et, seulement si vous êtes connecté, Convex porte les trois mêmes documents sur vos autres appareils. Vos photos n’en font pas partie. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/cut` | sever here — the editor still works | coupez ici : l’éditeur marche toujours | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/network.tab` | Network \<span>optional, additive only · the only place a photo of yours can travel\</span> | Réseau \<span>facultatif, ne fait qu’ajouter · le seul endroit où une de vos photos peut voyager\</span> | Website: architecture |
| `site/architecture/part.clerk.sub` | identity | identité | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.convex.sub` | settings across devices · entitlements · gallery | paramètres d’un appareil à l’autre · droits d’accès · galerie | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.proxy.title` | AI proxy → Replicate | Proxy d’IA → Replicate | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.proxy.sub` | the server holds the provider key | le serveur détient la clé du fournisseur | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.share.title` | Share delivery | Diffusion des partages | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.share.sub` | ShareViewer · view counts, timestamps only | ShareViewer · nombre de vues, date et heure seulement | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.inbox.title` | Transfer inbox | Boîte de réception Transférer | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.inbox.sub` | Beta · phone → your computer · owner-only | Beta · téléphone → votre ordinateur · réservée à son propriétaire | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.pair.title` | Pair a phone | Associer un téléphone | [Website: /](shots/fr/site-home.webp) |
| `site/architecture/part.pair.sub` | Beta · the server introduces the two · photos go device to device over WebRTC | Beta · le serveur présente les deux appareils · les photos passent de l’un à l’autre par WebRTC | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.speech.title` | Browser speech service | Service vocal du navigateur | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.speech.sub` | Beta · Voice commands · one phrase of audio to Google, Microsoft or Apple · never a photo, never our server | Beta · Commandes vocales · une phrase d’audio à Google, Microsoft ou Apple · jamais une photo, jamais notre serveur | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/parts.heading` | What’s in each plane | Ce que contient chaque plan | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/parts.deck` | Three words, kept apart since v8.90: a \<b>tier\</b> is what an account paid for, a \<b>role\</b> is what a person is trusted to do, and an \<b>entitlement\</b> is what this session may use. The server decides all three. | Trois mots, distincts depuis la v8.90 : un \<b>niveau\</b> est ce qu’un compte a payé, un \<b>rôle\</b> est ce qu’on confie à une personne, et un \<b>droit d’accès\</b> est ce que cette session peut utiliser. Le serveur décide des trois. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/parts.count` | A{group} · {count} part \| A{group} · {count} parts | A{group} · {count} pièce \| A{group} · {count} pièces | Website: architecture |
| `site/architecture/parts.soon` | soon | bientôt | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/parts.foot` | Clerk sign-in isn’t a webhook here. The client calls \<code>users.upsert\</code> once Convex’s own auth bridge comes up, and that is what actually creates the \<code>users\</code> row. Who is an admin is read from \<code>ADMIN_EMAILS\</code> on the deployment, never from the browser. | Ici, la connexion par Clerk n’est pas un webhook. Le client appelle \<code>users.upsert\</code> une fois que le pont d’authentification de Convex est prêt, et c’est cela qui crée vraiment la ligne \<code>users\</code>. Qui est administrateur se lit dans \<code>ADMIN_EMAILS\</code> sur le déploiement, jamais dans le navigateur. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/group.client` | Client layer | Couche client | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/group.client.sub` | runs entirely in the browser | tourne entièrement dans le navigateur | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.react.title` | React App | App React | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.react.sub` | Vite + React 19 · Vercel static SPA | Vite + React 19 · SPA statique sur Vercel | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.canvas.title` | Canvas Engine | Moteur du canevas | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.canvas.sub` | Engine worker · zero-copy blit to an OffscreenCanvas | Worker du moteur · transfert sans copie vers un OffscreenCanvas | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.state.title` | Zustand State | État Zustand | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.state.sub` | {stores} stores · atomic selectors · prefs persisted to IndexedDB | {stores} stores · sélecteurs atomiques · préférences conservées dans IndexedDB | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/group.wasm` | WASM processing layer | Couche de traitement WASM | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/group.wasm.sub` | client-side Rust, one binary | Rust côté client, un seul binaire | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.core.sub` | ImageBuffer · layer stack · composite / mask | ImageBuffer · pile de calques · composition / masque | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.paint.sub` | Brush / eraser / mask · blur / pixelate / redact | Pinceau / gomme / masque · flouter / pixelliser / caviarder | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.annotations.sub` | Live text & shape overlays · magic-wand, edge-aware and lasso selection | Texte et formes modifiables par-dessus · sélection à la baguette magique, par contours et au lasso | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.stamp.sub` | Clone brush · flip / rotate / resize / crop | Pinceau de duplication · retourner / pivoter / redimensionner / recadrer | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.filters.sub` | Brightness · contrast · saturation · shadows / highlights · sharpen · gaussian blur | Luminosité · contraste · saturation · ombres / hautes lumières · netteté · flou gaussien | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.levels.sub` | Black / white / midtones · a preset is a stack of filters · Adjustments worked out from an untouched copy · one shared preview slot | Noirs / blancs / tons moyens · un préréglage est une pile de filtres · Réglages calculés depuis une copie intacte · un seul emplacement d’aperçu partagé | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.perspective.sub` | Four-corner warp for a whole layer — pixels, text and shapes in one step, text still editable · homography solved in Rust | Déformation par quatre coins d’un calque entier : pixels, texte et formes en une étape, texte toujours modifiable · homographie résolue en Rust | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.drawing.sub` | Arrows / shapes / bézier · 3 typefaces, registered at runtime, rasterized in Rust | Flèches / formes / bézier · 3 polices, enregistrées à l’exécution, pixellisées en Rust | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.describe.sub` | Local image description — names a photo from its content, no account | Description locale des images : nomme une photo d’après son contenu, sans compte | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.diff.sub` | Compare two photos pixel by pixel · look-alike fingerprints in all 8 orientations for Find duplicates · Copy look read from the op log · Auto tone from the histogram | Compare deux photos pixel par pixel · empreintes des photos similaires dans les 8 orientations pour Trouver les doublons · Copier le style lu dans le journal d’opérations · Tons automatiques d’après l’histogramme | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.codec.sub` | PNG encode (Rust) · palette PNGs · undo snapshots · op log at format v{opFormat} | Encodage PNG (Rust) · PNG à palette · instantanés d’annulation · journal d’opérations au format v{opFormat} | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.exif.sub` | Camera info read, kept or stripped · checked byte for byte against the JavaScript way · Beta | Infos de prise de vue lues, gardées ou supprimées · vérifié octet par octet avec la version JavaScript · Beta | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.ops.sub` | Op log · tile buffer · Magic Eraser fill | Journal d’opérations · tampon de tuiles · remplissage de la Gomme magique | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.simd.sub` | v128/f32x4 kernels · scalar fallback | Noyaux v128/f32x4 · repli scalaire | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/group.identity` | Identity & entitlement | Identité et droits d’accès | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/group.identity.sub` | Clerk decides who; the server decides what | Clerk décide qui ; le serveur décide quoi | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.clerkAuth.sub` | identity provider | fournisseur d’identité | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.loggedOut.title` | Logged out | Non connecté | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.loggedOut.sub` | entitlement: none · anonymous · 12 photos | accès : none · anonyme · 12 photos | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.loggedIn.title` | Logged in | Connecté | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.loggedIn.sub` | entitlement: free · 24 photos | accès : free · 24 photos | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.paid.title` | Paid | Payant | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.paid.sub` | entitlement: paid · pro or team tier · Stripe | accès : paid · niveau pro ou team · Stripe | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.admin.title` | Admin | Administrateur | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.admin.sub` | a role, not a tier — entitled to paid, from ADMIN_EMAILS on the server | un rôle, pas un niveau : a droit à paid, d’après ADMIN_EMAILS sur le serveur | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/group.functions` | Convex functions | Fonctions Convex | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/group.functions.sub` | signed-in only, apart from pairing | connecté seulement, sauf pour l’association | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.users.sub` | account row · me() with tier, role and entitlement | ligne du compte · me() avec niveau, rôle et droit d’accès | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.entitlement.sub` | the one ladder: none → free → paid · a preview may only take away | la seule échelle : none → free → paid · un aperçu ne peut que retirer | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.photoEdits.sub` | save / getEdit | enregistrer / getEdit | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.ai.sub` | dispatch to Replicate · 3 editing models, 6 image models | envoi à Replicate · 3 modèles de retouche, 6 modèles d’image | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.aiJobs.sub` | job status (useQuery) · daily and monthly caps | état de la tâche (useQuery) · plafonds par jour et par mois | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.aiJobFiles.sub` | AI files expire 7 days after the job · a dry run until switched on | les fichiers d’IA expirent 7 jours après la tâche · un essai à blanc tant que ce n’est pas activé | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.shares.sub` | public share links · pause, view cap, expiry | liens de partage publics · pause, plafond de vues, expiration | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.trash.sub` | Beta share-link trash · 7 days free, 30 paid · purge is a dry run until switched on | corbeille Beta des liens de partage · 7 jours en gratuit, 30 en payant · la purge est un essai à blanc tant qu’elle n’est pas activée | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.transfers.sub` | Beta phone → computer inbox · 50 photos, 50 MB each | boîte de réception Beta téléphone → ordinateur · 50 photos, 50 Mo chacune | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.pairSessions.sub` | Beta pairing · no sign-in, no user id · each row deletes itself after 5 or 30 minutes | association Beta · sans connexion, sans identifiant d’utilisateur · chaque ligne s’efface seule après 5 ou 30 minutes | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.storageUsage.sub` | an exact count of each account's stored bytes | le total exact des octets stockés par chaque compte | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.mcp.sub` | an MCP endpoint for AI apps · off by default, every route answers 404 | un point d’accès MCP pour les apps d’IA · désactivé par défaut, chaque route répond 404 | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.textHistory.sub` | recent texts | textes récents | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.sync.sub` | settings across devices · compare-and-set on rev | paramètres d’un appareil à l’autre · compare-and-set sur rev | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.userColors.sub` | saved color palette · 32 per user | nuancier enregistré · 32 couleurs par utilisateur | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.stripe.sub` | checkout / portal · plan status | paiement / portail · état du forfait | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.http.sub` | webhook router · Replicate + Stripe, HMAC-verified | routeur de webhooks · Replicate + Stripe, vérifiés par HMAC | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/group.storage` | Storage | Stockage | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.indexedDb.sub` | Originals · SHA-256 content-addressed · your machine | Originaux · adressés par leur contenu en SHA-256 · votre machine | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.fileStorage.sub` | Edit archives · shares · AI frames · phone transfers · a server | Archives de retouches · partages · images d’IA · transferts du téléphone · un serveur | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/group.ai` | AI | IA | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/group.ai.sub` | Replicate, paid only | Replicate, payant seulement | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.rembg.sub` | background removal | suppression de l’arrière-plan | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.ocr.sub` | text extract | extraction du texte | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.removeObject.sub` | object removal (masked, LaMa) | suppression d’objets (avec masque, LaMa) | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.create.title` | Create AI Image | Créer une image IA | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.upscale.sub` | 4× upscale | agrandissement 4× | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/group.events` | Event handlers | Gestionnaires d’événements | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/group.events.sub` | webhooks | webhooks | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.stripeHook.title` | Stripe webhook | Webhook Stripe | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.stripeHook.sub` | subscription changes → subscriptions | changements d’abonnement → subscriptions | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.replicateHook.title` | Replicate webhook | Webhook Replicate | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/part.replicateHook.sub` | AI complete → status + guarded reference cleanup | IA terminée → état + nettoyage protégé des références | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/signal.heading` | One edit, start to finish. | Une retouche, du début à la fin. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/signal.deck` | Every step below happens in your tab. The op-log pipeline has been live since v7.36, and no stage can strand the editor: when the log can’t vouch for itself, the older snapshot undo carries on. | Chaque étape ci-dessous se passe dans votre onglet. La chaîne du journal d’opérations est active depuis la v7.36, et aucune étape ne peut laisser l’éditeur en plan : quand le journal ne peut pas se porter garant de lui-même, l’ancienne annulation par instantanés prend la suite. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/step.draw.stage` | UI plane | Plan d’interface | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/step.draw.title` | You draw | Vous dessinez | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/step.draw.text` | The stroke is handed to the engine worker, off the main thread. | Le trait passe au worker du moteur, hors du fil principal. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/step.commit.stage` | Compute | Calcul | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/step.commit.title` | The engine commits | Le moteur valide | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/step.commit.text` | Rust paints into one shared buffer. It is one WASM binary, so nothing is copied between modules. | Rust peint dans un seul tampon partagé. C’est un seul binaire WASM : rien n’est copié d’un module à l’autre. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/step.record.stage` | Op log | Journal d’opérations | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/step.record.title` | The edit is recorded | La retouche est consignée | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/step.record.text` | Pixel ops record at commit points. Text and shapes are diffed when the picture is recomposited. | Les opérations sur les pixels sont consignées aux points de validation. Le texte et les formes sont comparés quand l’image est recomposée. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/step.save.stage` | Persistence | Persistance | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/step.save.title` | It is saved | Elle est enregistrée | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/step.save.text` | About 2 seconds after each flush: op chunks, PNG keyframes and a manifest, in one Dexie transaction. | Environ 2 secondes après chaque vidage : blocs d’opérations, keyframes PNG et manifeste, en une seule transaction Dexie. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/step.undo.stage` | Undo | Annulation | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/step.undo.title` | You change your mind | Vous changez d’avis | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/step.undo.text` | The log replays only when the picture hashes byte-identical to it. Otherwise snapshot undo takes over: 50 steps, 512 MB. | Le journal n’est rejoué que si le hachage de l’image lui correspond à l’octet près. Sinon, l’annulation par instantanés prend le relais : 50 étapes, 512 Mo. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/why.title` | Why it’s built this way | Pourquoi c’est construit ainsi | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/why.deck` | More than 110 decision records sit in \<code>docs/adr\</code>. These shape the drawings on this page. | Plus de 110 comptes rendus de décision se trouvent dans \<code>docs/adr\</code>. Voici ceux qui façonnent les dessins de cette page. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/why.binary.q` | Why one WASM binary? | Pourquoi un seul binaire WASM ? | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/why.binary.a` | Separate modules would copy the full pixel buffer across memory boundaries on every operation. One binary shares one buffer. | Des modules séparés copieraient tout le tampon de pixels d’une mémoire à l’autre à chaque opération. Un seul binaire partage un seul tampon. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/why.codecs.q` | Why browser codecs for JPEG, WebP and AVIF? | Pourquoi les codecs du navigateur pour JPEG, WebP et AVIF ? | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/why.codecs.a` | The browser already has hardware-accelerated encoders. Rust handles PNG, which is lossless and needed for pixel-perfect export. | Le navigateur a déjà des encodeurs accélérés par le matériel. Rust se charge du PNG, sans perte et nécessaire à un export exact au pixel près. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/why.undo.q` | Two undo mechanisms, one authoritative | Deux mécanismes d’annulation, un seul fait autorité | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/why.undo.a` | Snapshots are the base and the fallback. The op log replays when it can prove it still describes the document. | Les instantanés sont la base et le repli. Le journal d’opérations est rejoué quand il peut prouver qu’il décrit encore le document. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/why.fallback.q` | The codec worker always has a fallback | Le worker des codecs a toujours un repli | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/why.fallback.a` | Export encoding and gallery thumbnails run in a worker. If it fails to start, every path falls back to the main thread silently. | L’encodage à l’export et les vignettes de la galerie tournent dans un worker. S’il ne démarre pas, tout revient au fil principal sans rien dire. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/why.plugin.q` | A plugin is a file you add | Un plugin est un fichier que vous ajoutez | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/why.plugin.a` | It stays off until you add it and turn it on in Settings › Plugins, and it is kept in this browser. | Il reste désactivé jusqu’à ce que vous l’ajoutiez et l’activiez dans Paramètres › Plugins, et il est conservé dans ce navigateur. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/why.switches.q` | Kill switches stay in | Les coupe-circuits restent | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/why.switches.a` | Tile flush, op-log undo and op-log persistence can each be switched off per profile until the codec has real production mileage. | Le vidage des tuiles, l’annulation par journal d’opérations et la persistance de ce journal peuvent chacun être coupés profil par profil, jusqu’à ce que le codec ait vraiment fait ses preuves en production. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/why.checks.q` | Checks scale with the risk | Les contrôles suivent le risque | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/why.checks.a` | One CI workflow picks a lane from what changed: L0 cosmetic up to L3 critical for undo, persistence and saved formats. Master and the nightly run are always L3. | Un seul workflow de CI choisit une voie selon ce qui a changé : de L0, cosmétique, à L3, critique, pour l’annulation, la persistance et les formats enregistrés. Master et l’exécution de nuit sont toujours en L3. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/why.deploys.q` | Deploys build on push | Les déploiements se compilent à chaque push | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/why.deploys.a` | The editor and the marketing site are separate Vercel projects. CI mirrors those builds so a break fails there first. | L’éditeur et le site web sont deux projets Vercel distincts. La CI reproduit ces compilations pour qu’une erreur y échoue d’abord. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/schema.heading` | What the server keeps, table by table. | Ce que garde le serveur, table par table. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/schema.deck` | Every table the app reads or writes, with its fields and indexes. Every row belongs to a \<code>users\</code> row, except a pairing, which belongs to nobody and lasts 35 minutes at most. The tables hold no pixels, only pointers to files in storage. Signed out, nothing you edit is uploaded. Signed in, with online features on, storage can hold the latest copy of each photo you edit, a picture you share, a photo you send from your phone, and the images of an AI job. Signing out doesn’t delete them. | Toutes les tables que l’app lit ou écrit, avec leurs champs et leurs index. Chaque ligne appartient à une ligne de \<code>users\</code>, sauf une association, qui n’appartient à personne et dure 35 minutes au plus. Les tables ne contiennent aucun pixel, seulement des renvois vers des fichiers stockés. Sans être connecté, rien de ce que vous retouchez n’est envoyé. Une fois connecté, avec les fonctions en ligne activées, on peut y trouver la dernière copie de chaque photo que vous retouchez, une image que vous partagez, une photo que vous envoyez depuis votre téléphone et les images d’une tâche d’IA. Se déconnecter ne les supprime pas. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/schema.relations` | Entity relationships | Relations entre les entités | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/badge.users` | Clerk-synced | synchronisée avec Clerk | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/badge.shares` | public read | lecture publique | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/badge.shareViews` | new · timestamps only | nouvelle · horodatage seul | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/badge.pairSessions` | Beta · no user | Beta · sans utilisateur | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/badge.mcpCalls` | off by default | désactivée par défaut | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/table.more` | + {count} more fields \| + {count} more fields | + {count} autre champ \| + {count} autres champs | Website: architecture |
| `site/architecture/table.fewer` | Show fewer | Afficher moins | Website: architecture |
| `site/architecture/table.noIndexes` | none | aucun | Website: architecture |
| `site/architecture/coda.title` | Why draw it this way | Pourquoi le dessiner ainsi | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/coda.lede` | Because the boundary is the product. An editor that needs a server is an editor that can be switched off, rate-limited, or quietly trained on. The dashed box buys you sync, sharing and the AI passes — and it is the only place a photo of yours can travel. Signed out, no photo of yours ever reaches a server. | Parce que la frontière est le produit. Un éditeur qui a besoin d’un serveur est un éditeur qu’on peut éteindre, brider ou utiliser en silence pour entraîner une IA. Le cadre en pointillés vous apporte la synchronisation, le partage et les passes d’IA, et c’est le seul endroit où une de vos photos peut voyager. Sans être connecté, aucune de vos photos n’atteint jamais un serveur. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/architecture/coda.source` | The map above is drawn by hand from \<code>system-architecture.mermaid\</code>, the flowchart the repo ships. Take the original from the box at the top of the page and render it wherever you like. | La carte ci-dessus est dessinée à la main d’après \<code>system-architecture.mermaid\</code>, l’organigramme fourni dans le dépôt. Prenez l’original dans l’encadré en haut de la page et affichez-le où vous voulez. | [Website: /architecture](shots/fr/site-architecture.webp) |

## Website: blog (9)

| Line | English | French | Where |
| --- | --- | --- | --- |
| `site/blog/eyebrow` | Blog · {count} post \| Blog · {count} posts | Blog · {count} article \| Blog · {count} articles | Website: blog |
| `site/blog/heading` | The changelog says what. This says why. | Le journal des versions dit quoi. Ici, on dit pourquoi. | [Website: /blog](shots/fr/site-blog.webp) |
| `site/blog/lede` | Notes on how this thing is built. Each post takes one decision, says what it cost, and shows the measurements behind it. The line-by-line version is on the \<a>Trail Log\</a> — this is the part that needed more than a line. | Des notes sur la construction de cet éditeur. Chaque article prend une décision, dit ce qu’elle a coûté et montre les mesures derrière. La version ligne par ligne est dans le \<a>Trail Log\</a> ; ici, c’est ce qui demandait plus d’une ligne. | [Website: /blog](shots/fr/site-blog.webp) |
| `site/blog/latest` | Latest | Le dernier | [Website: /blog](shots/fr/site-blog.webp) |
| `site/blog/read` | Read the post → | Lire l’article → | [Website: /](shots/fr/site-home.webp) |
| `site/blog/earlier` | Earlier posts | Articles précédents | [Website: /blog](shots/fr/site-blog.webp) |
| `site/blog/closing.line` | Everything described here runs in your own tab. | Tout ce qui est décrit ici tourne dans votre onglet. | [Website: /blog](shots/fr/site-blog.webp) |
| `site/blog/closing.sub` | There is no account to make and nothing is uploaded — open an image and the engine is already on your machine. | Pas de compte à créer, rien n’est envoyé : ouvrez une image et le moteur est déjà sur votre machine. | [Website: /blog](shots/fr/site-blog.webp) |
| `site/blog/closing.architecture` | See how it fits together | Voir comment tout s’assemble | [Website: /blog](shots/fr/site-blog.webp) |

## Website: What's Coming (34)

| Line | English | French | Where |
| --- | --- | --- | --- |
| `site/coming/eyebrow` | What’s coming · {count} entry, no dates \| What’s coming · {count} entries, no dates | À venir · {count} entrée, pas de dates \| À venir · {count} entrées, pas de dates | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/heading` | What’s coming, and how sure we are. | Ce qui arrive, et à quel point nous en sommes sûrs. | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/lede` | Everything below is either being built, decided on, or thought about — it says which. There are no dates, because we ship when it’s ready and that varies. When something lands it moves to the \<a>Trail Log\</a>, where you can see the commit that did it. | Tout ce qui suit est en chantier, décidé ou à l’étude, et c’est indiqué à chaque fois. Il n’y a pas de dates, parce que nous publions quand c’est prêt et que cela varie. Quand quelque chose sort, il passe au \<a>Trail Log\</a>, où vous pouvez voir le commit qui l’a fait. | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/numbers` | None,One,Two,Three,Four,Five,Six,Seven,Eight,Nine,Ten,Eleven,Twelve | Aucune,Une,Deux,Trois,Quatre,Cinq,Six,Sept,Huit,Neuf,Dix,Onze,Douze | Website: What's Coming |
| `site/coming/beta.heading` | {n} you can turn on today | {n} à activer dès aujourd’hui | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/beta.lede` | Each one is off until you switch it on in Settings › Beta, on this device only. Pick one to see what it actually does. | Chacune est désactivée tant que vous ne l’activez pas dans Paramètres › Beta, sur cet appareil seulement. Choisissez-en une pour voir ce qu’elle fait vraiment. | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/beta.tab` | Beta · {count} switch \| Beta · {count} switches | Beta · {count} interrupteur \| Beta · {count} interrupteurs | Website: What's Coming |
| `site/coming/beta.position` | {n} of {total} | {n} sur {total} | Website: What's Coming |
| `site/coming/beta.position.paused` | {n} of {total} · paused | {n} sur {total} · en pause | Website: What's Coming |
| `site/coming/beta.play` | Play | Lecture | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/beta.pause` | Pause | Pause | [Website: /](shots/fr/site-home.webp) |
| `site/coming/beta.where` | Where it shows up | Où elle apparaît | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/beta.needs` | What it needs | Ce qu’il lui faut | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/beta.catch` | The catch | Le bémol | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/beta.open` | Turn it on in the editor | L’activer dans l’éditeur | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/beta.key` | Solid box: on your machine. Dashed: our server. | Cadre plein : sur votre machine. En tirets : notre serveur. | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/node.step` | Step {n} | Étape {n} | Website: What's Coming |
| `site/coming/node.server` | Server {n} | Serveur {n} | Website: What's Coming |
| `site/coming/list.heading` | The whole list, by how sure we are | Toute la liste, selon notre degré de certitude | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/list.lede` | An entry moves left to right. The outline tells you how far along it is. | Une entrée avance de gauche à droite. Le contour vous dit où elle en est. | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/stage.building` | Real work, already in the repo. {n} has a Beta switch. \| Real work, already in the repo. {n} have a Beta switch. | Du vrai travail, déjà dans le dépôt. {n} a un interrupteur Beta. \| Du vrai travail, déjà dans le dépôt. {n} ont un interrupteur Beta. | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/stage.shipped` | Shipped | Sorti | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/stage.shipped.line` | Moves to the Trail Log in the same release. | Passe au Trail Log dans la même version. | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/note.building` | {n} · solid outline | {n} · contour plein | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/note.decided` | {n} · dashed outline · not started | {n} · contour en tirets · pas commencé | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/note.exploring` | {n} · just notes so far | {n} · de simples notes pour l’instant | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/card.beta` | Beta switch | Interrupteur Beta | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/card.repo` | In the repo | Dans le dépôt | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/card.see` | See what it does ↑ | Voir ce qu’elle fait ↑ | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/honest.heading` | How this list stays honest | Comment cette liste reste honnête | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/honest.state` | \<b>Every entry shows its state.\</b> Being built, decided, or thinking about it — you can tell the difference. | \<b>Chaque entrée affiche son état.\</b> En chantier, décidée ou à l’étude : la différence se voit. | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/honest.dates` | \<b>No dates.\</b> A missed date is worth less than the honesty it costs. | \<b>Pas de dates.\</b> Une date manquée vaut moins que l’honnêteté qu’elle coûte. | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/honest.code` | \<b>Nothing goes up the code can’t already partly do\</b> — unless it’s marked as something we’re thinking about. | \<b>Rien n’est affiché que le code ne sache déjà faire en partie\</b>, sauf ce qui est marqué comme étant à l’étude. | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/coming/honest.retire` | \<b>Entries retire.\</b> Shipped moves to the Trail Log in the same release. Abandoned comes off and says so once. | \<b>Les entrées se retirent.\</b> Ce qui sort passe au Trail Log dans la même version. Ce qui est abandonné disparaît, et c’est dit une fois. | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |

## Website: contact (102)

| Line | English | French | Where |
| --- | --- | --- | --- |
| `site/contact/eyebrow` | Contact · one inbox | Contact · une seule boîte | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/heading` | It reaches the person who wrote the code. | Votre message arrive à la personne qui a écrit le code. | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/lede` | Image Horse is one person’s project. Questions, feedback, a tool you wish it had — pick what it’s about and it lands in the right place. | Image Horse est le projet d’une seule personne. Questions, avis, un outil qui vous manque : choisissez le sujet et le message arrive au bon endroit. | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/write.label` | Write a message | Écrire un message | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/topics` | What is this about | De quoi s’agit-il | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/topic.question.label` | Question | Question | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/topic.question.count` | or feedback | ou avis | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/topic.question.title` | Ask anything, or tell me what you think. | Posez une question, ou dites-moi ce que vous en pensez. | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/topic.question.blurb` | Questions, feedback, a tool you wish it had. Short is fine. | Questions, avis, un outil qui vous manque. Un message court suffit. | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/topic.question.message` | Your message | Votre message | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/topic.question.hint` | What's on your mind? | À quoi pensez-vous ? | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/topic.question.cta` | Send | Envoyer | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/topic.question.note` | Replies come from the one person who wrote the code, usually within a few days. | C’est la seule personne à avoir écrit le code qui répond, en général sous quelques jours. | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/topic.bug.label` | Bug | Bug | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/topic.bug.count` | something broke | quelque chose a cassé | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/topic.bug.title` | Something broke. | Quelque chose a cassé. | Website: contact |
| `site/contact/topic.bug.blurb` | A screenshot and the name of your browser make a bug much quicker to find. If you'd rather it be public, open an issue instead — but leave out anything private. | Une capture d’écran et le nom de votre navigateur aident à trouver un bug bien plus vite. Si vous préférez que ce soit public, ouvrez plutôt un ticket, mais n’y mettez rien de privé. | Website: contact |
| `site/contact/topic.bug.message` | What happened, and what you expected | Ce qui s’est passé, et ce que vous attendiez | Website: contact |
| `site/contact/topic.bug.hint` | I clicked … and then … | J’ai cliqué sur … et puis … | Website: contact |
| `site/contact/topic.bug.cta` | Report it | Signaler le bug | Website: contact |
| `site/contact/topic.bug.note` | Issues on GitHub and Codeberg are public. This form is not. | Les tickets sur GitHub et Codeberg sont publics. Ce formulaire ne l’est pas. | Website: contact |
| `site/contact/topic.bug.github` | Open an issue on GitHub | Ouvrir un ticket sur GitHub | Website: contact |
| `site/contact/topic.bug.codeberg` | …or on Codeberg | …ou sur Codeberg | Website: contact |
| `site/contact/topic.feature.label` | Feature | Fonction | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/topic.feature.count` | a tool you wish it had | un outil qui vous manque | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/topic.feature.title` | A tool you wish it had. | Un outil qui vous manque. | Website: contact |
| `site/contact/topic.feature.blurb` | Say what you were trying to do, not just the button you wanted. The What's coming page shows what's already decided. | Dites ce que vous cherchiez à faire, pas seulement le bouton que vous vouliez. La page À venir montre ce qui est déjà décidé. | Website: contact |
| `site/contact/topic.feature.message` | What were you trying to do? | Que cherchiez-vous à faire ? | Website: contact |
| `site/contact/topic.feature.hint` | I had forty photos and needed to … | J’avais quarante photos et je devais … | Website: contact |
| `site/contact/topic.feature.cta` | Suggest it | Proposer l’idée | Website: contact |
| `site/contact/topic.feature.note` | Ideas that fit the no-upload principle get the most attention. | Les idées fidèles au principe « aucun envoi » reçoivent le plus d’attention. | Website: contact |
| `site/contact/topic.feature.coming` | See what's already coming | Voir ce qui est déjà prévu | Website: contact |
| `site/contact/topic.security.label` | Security | Sécurité | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/topic.security.count` | private report | signalement privé | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/topic.security.title` | You found a way in. | Vous avez trouvé une faille. | Website: contact |
| `site/contact/topic.security.blurb` | If you can reach something you shouldn't be able to, send it here rather than opening an issue, so it can be fixed before it is public. | Si vous pouvez atteindre quelque chose qui devrait vous être fermé, envoyez-le ici plutôt que d’ouvrir un ticket, pour que ce soit corrigé avant d’être public. | Website: contact |
| `site/contact/topic.security.message` | What you found, and how to reproduce it | Ce que vous avez trouvé, et comment le reproduire | Website: contact |
| `site/contact/topic.security.hint` | Steps, URLs, and what you saw | Les étapes, les URL et ce que vous avez vu | Website: contact |
| `site/contact/topic.security.cta` | Report privately | Signaler en privé | Website: contact |
| `site/contact/topic.security.note` | Private by default. You'll hear back, and be credited if you want to be. | Privé par défaut. Vous aurez une réponse, et votre nom sera cité si vous le souhaitez. | Website: contact |
| `site/contact/topic.account.label` | Account | Compte | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/topic.account.count` | your data | vos données | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/topic.account.title` | Your account and your data. | Votre compte et vos données. | Website: contact |
| `site/contact/topic.account.blurb` | Without an account, your photos and edits live in your browser and never reach me. If you made one, write from the address you signed in with to have it — and everything stored with it — deleted. | Sans compte, vos photos et vos retouches restent dans votre navigateur et ne me parviennent jamais. Si vous en avez créé un, écrivez depuis l’adresse de connexion de ce compte pour le faire supprimer, avec tout ce qui y est stocké. | Website: contact |
| `site/contact/topic.account.message` | What would you like done? | Que souhaitez-vous ? | Website: contact |
| `site/contact/topic.account.hint` | Please delete my account and everything with it | Merci de supprimer mon compte et tout ce qu’il contient | Website: contact |
| `site/contact/topic.account.cta` | Send request | Envoyer la demande | Website: contact |
| `site/contact/topic.account.note` | The Privacy Policy lists exactly what is stored with an account. | La Politique de confidentialité énumère exactement ce qui est stocké avec un compte. | Website: contact |
| `site/contact/topic.account.privacy` | Privacy Policy | Politique de confidentialité | [Website: /privacy-policy](shots/fr/site-privacy-policy.webp) |
| `site/contact/topic.words.label` | Translation | Traduction | Website: contact |
| `site/contact/topic.words.count` | a better word | un meilleur mot | Website: contact |
| `site/contact/topic.words.title` | What should it say? | Que faudrait-il lire ? | Website: contact |
| `site/contact/topic.words.blurb` | The page and the line are filled in when you come from a “Send a correction” link. Write the better words and press Send: nothing goes out before that. | La page et la ligne sont déjà remplies si vous venez d’un lien « Envoyer une correction ». Écrivez les mots qui conviennent mieux et envoyez : rien ne part avant. | Website: contact |
| `site/contact/topic.words.message` | It should say | Il faudrait lire | Website: contact |
| `site/contact/topic.words.cta` | Send correction | Envoyer la correction | Website: contact |
| `site/contact/topic.words.note` | One word is enough. | Un seul mot suffit. | Website: contact |
| `site/contact/words.page` | Page or panel | Page ou panneau | Website: contact |
| `site/contact/words.line` | Line | Ligne | Website: contact |
| `site/contact/words.text` | It says now | Texte actuel | Website: contact |
| `site/contact/form.name` | Name | Nom | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/form.name.hint` | Optional, but nicer | Facultatif, mais plus sympathique | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/form.email` | Email to reply to | E-mail pour vous répondre | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/form.email.hint` | you@example.com | vous@exemple.com | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/form.browser` | Browser and device | Navigateur et appareil | Website: contact |
| `site/contact/form.browser.hint` | e.g. Chrome 130 on a MacBook | p. ex. Chrome 130 sur un MacBook | Website: contact |
| `site/contact/form.screenshot.form` | Got a screenshot? Leave an email above and you’ll be asked for it in the reply — this form can’t carry files. | Vous avez une capture d’écran ? Laissez un e-mail ci-dessus et elle vous sera demandée dans la réponse : ce formulaire ne peut pas transmettre de fichiers. | Website: contact |
| `site/contact/form.screenshot.mail` | Got a screenshot? Attach it in your mail app when it opens — this form can’t carry files. | Vous avez une capture d’écran ? Joignez-la dans votre messagerie quand elle s’ouvre : ce formulaire ne peut pas transmettre de fichiers. | Website: contact |
| `site/contact/form.error` | That didn’t go through. Try again, or \<a>send it from your mail app\</a> instead. | L’envoi a échoué. Réessayez, ou \<a>envoyez-le depuis votre messagerie\</a>. | Website: contact |
| `site/contact/form.sending` | Sending… | Envoi… | Website: contact |
| `site/contact/form.foot.form` | Goes straight to one inbox. Nothing is stored on this site. | Va droit dans une seule boîte. Rien n’est stocké sur ce site. | Website: contact |
| `site/contact/form.foot.mail` | Opens your mail app, addressed to one inbox. Nothing is stored on this site. | Ouvre votre messagerie, à l’adresse d’une seule boîte. Rien n’est stocké sur ce site. | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/sent.kicker` | Sent | Envoyé | Website: contact |
| `site/contact/sent.title` | It’s in the inbox. | Votre message est arrivé. | Website: contact |
| `site/contact/sent.body` | If you left an email, the reply comes from the same person who wrote the code, usually within a few days. | Si vous avez laissé un e-mail, la réponse viendra de la personne qui a écrit le code, en général sous quelques jours. | Website: contact |
| `site/contact/sent.again` | Write another | En écrire un autre | Website: contact |
| `site/contact/ready.kicker` | Ready to send | Prêt à envoyer | Website: contact |
| `site/contact/ready.title` | Your mail app should have opened. | Votre messagerie devrait s’être ouverte. | Website: contact |
| `site/contact/ready.body` | Send it from there. If nothing opened, write to \<a>{email}\</a> — replies come from the same person who wrote the code, usually within a few days. | Envoyez-le depuis là. Si rien ne s’est ouvert, écrivez à \<a>{email}\</a>. C’est la personne qui a écrit le code qui répond, en général sous quelques jours. | Website: contact |
| `site/contact/ready.again` | Start over | Recommencer | Website: contact |
| `site/contact/route.heading` | Where your message goes | Où va votre message | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/route.key` | Solid box: on your machine. Dashed: a server. There is no ticket system behind this. | Cadre plein : sur votre machine. En tirets : un serveur. Il n’y a aucun système de tickets derrière. | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/route.write.tab` | Step 1 | Étape 1 | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/route.write.title` | You write it here | Vous l’écrivez ici | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/route.write.body.form` | Nothing is stored on this site. If the form can’t send, it opens your own mail app instead. | Rien n’est stocké sur ce site. Si le formulaire ne peut pas l’envoyer, il ouvre votre propre messagerie. | Website: contact |
| `site/contact/route.write.body.mail` | Nothing is stored on this site. Send opens your own mail app, already addressed. | Rien n’est stocké sur ce site. Envoyer ouvre votre propre messagerie, l’adresse déjà remplie. | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/route.inbox.tab` | Server 2 | Serveur 2 | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/route.inbox.title` | It goes to one inbox | Il va dans une seule boîte | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/route.inbox.body` | Straight there. A form can’t carry files, so a screenshot follows in the reply. | Tout droit. Un formulaire ne transmet pas de fichiers, la capture d’écran suit donc dans la réponse. | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/route.read.tab` | Step 3 | Étape 3 | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/route.read.title` | One person reads it | Une personne le lit | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/route.read.body` | The same person who wrote the code. Replies usually come within a few days. | Celle qui a écrit le code. Les réponses arrivent en général sous quelques jours. | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/sheet.fig` | Fig. | Fig. | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/contact/sheet.fig.value` | 1 of 1 | 1 sur 1 | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/sheet.title` | Title | Titre | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/contact/sheet.title.value` | One inbox | Une seule boîte | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/sheet.tickets` | Tickets | Tickets | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/sheet.tickets.value` | None | Aucun | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/contact/sheet.reply` | Reply | Réponse | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/sheet.reply.value` | A few days | Quelques jours | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/skip.heading` | Or skip the message and try it. | Ou passez le message et essayez-le. | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/skip.note` | No account, no upload, nothing to sign. | Pas de compte, aucun envoi, rien à signer. | [Website: /contact](shots/fr/site-contact.webp) |
| `site/contact/skip.email` | Prefer plain email? \<a>{email}\</a> | Vous préférez un simple e-mail ? \<a>{email}\</a> | [Website: /contact](shots/fr/site-contact.webp) |
