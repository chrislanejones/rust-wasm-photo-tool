# Glossary: Spanish and French

One word for one thing, everywhere. Drafted, not yet read by a native speaker.

The terms the product leans on most are also in [`glossary.ts`](glossary.ts), which
`pnpm i18n:glossary` holds every line to. The lines that say one of them another
way are in [`glossaryAllowed.ts`](glossaryAllowed.ts), and
`node scripts/i18n/glossary.mjs --list` prints the ones a native reader has to settle.

**Voice.** Spanish: neutral Latin American, *tú*, never *usted* or *vosotros*.
French: *vous*. Buttons are infinitives (*Exportar*, *Exporter*); messages are
plain sentences. Sentence case: *Tamaño del lienzo*, *Taille du canevas*. No
exclamation marks the English does not have.

**Punctuation.** Spanish opens questions with ¿. French puts a no-break space
(U+00A0) before : ; ? ! and inside « ». Both keep the single … character.
Numbers and sizes arrive already formatted in `{variables}`.

**Length.** Buttons, tabs and tiles are narrow. Take the shortest natural word.

**Never translated.** Image Horse, Pro, Beta, OpenRaster, Photoshop, Krita,
GIMP, Convex, Clerk, GitHub, MCP, WebGPU, WASM; PSD, PNG, JPEG, WebP, AVIF,
SVG, PDF, HEIC, ZIP, `.ihorse`, `.ora`; EXIF, GPS, OCR, QR, URL, HEX, and RGB
(French uses RVB and CMJN where it quotes Photoshop);
the keys Ctrl, Alt and PgUp; `{variables}`;
`<tags>`.

**What a person says to Voice** (`voiceWords.ts`, ADR-126) is spoken, not read:
informal commands ("dibuja un círculo", "dessine un cercle"), several ways to say
each one, `;` between them and `(a|b)` for a choice. The formal forms ("dibuje",
"dessinez") and the infinitive are understood from those, so they aren't listed.
`voiceSpoken.test.ts` says every line of it to the matcher.

**Keys** have the name a keyboard in that language prints. A shortcut in the code is
still written the English way: `shortcutLabel` (`app/src/lib/platform.ts`) translates it.

| Key | Español | Français |
| --- | --- | --- |
| Shift | Mayús | Maj |
| Enter | Intro | Entrée |
| Esc | Esc | Échap |
| Delete | Supr | Suppr |
| Backspace | Retroceso | Retour arrière |
| Space | Espacio | Espace |
| Shift+click | Mayús + clic | Maj + clic |

| English | Español | Français |
| --- | --- | --- |
| A/B Compare | Comparar A/B | Comparer A/B |
| adjustments | ajustes | réglages |
| AI | IA | IA |
| annotation | anotación | annotation |
| Apply | Aplicar | Appliquer |
| arrow | flecha | flèche |
| artboard | mesa de trabajo | plan de travail |
| background | fondo | arrière-plan |
| batch | lote (tab: Lote) | lot (tab : Lot) |
| blend mode | modo de fusión | mode de fusion |
| blur | desenfoque / desenfocar | flou / flouter |
| border | borde | bordure |
| brightness / contrast | brillo / contraste | luminosité / contraste |
| browser | navegador | navigateur |
| brush | pincel | pinceau |
| callout | llamada | légende (pin) / bulle (speech-bubble shape) |
| Cancel | Cancelar | Annuler |
| canvas | lienzo | canevas |
| clipboard | portapapeles | presse-papiers |
| Clone Stamp | Tampón de clonar | Tampon de duplication |
| compress | comprimir | compresser |
| Copy / Paste | Copiar / Pegar | Copier / Coller |
| Create (tab) | Crear | Créer |
| crop | recortar / recorte | recadrer / recadrage |
| Delete | Eliminar | Supprimer |
| download | descargar | télécharger |
| edge | borde | bord |
| Edit (tab) | Editar | Modifier |
| Enhance (tab) | Mejorar | Améliorer |
| eraser | borrador | gomme |
| Export | Exportar | Exporter |
| feather | calado | contour progressif (narrow tile: Progressif) |
| fill | relleno / rellenar | remplissage / remplir |
| flip | voltear | retourner |
| font | fuente | police |
| gallery | galería | galerie |
| grid / guides / rulers | cuadrícula / guías / reglas | grille / repères / règles |
| Heal | Corregir | Corriger |
| histogram | histograma | histogramme |
| history | historial | historique |
| hue / saturation | tono / saturación | teinte / saturation |
| layer | capa | calque |
| levels | niveles | niveaux |
| look (copy look) | estilo | style |
| Magic Eraser | Borrador mágico | Gomme magique |
| mask | máscara | masque |
| merge | combinar | fusionner |
| New | Nuevo | Nouveau |
| Off / On | No / Sí | Non / Oui |
| online features | funciones en línea | fonctions en ligne |
| opacity | opacidad | opacité |
| padding | margen interior | marge interne |
| margin (Batch) | margen | marge |
| perspective | perspectiva | perspective |
| phone / computer | teléfono / computadora | téléphone / ordinateur |
| photo / image | foto / imagen | photo / image |
| pin | marcador | repère numéroté ("repère" where it is tight) |
| preset | preajuste | préréglage |
| quality | calidad | qualité |
| recipe (export) | receta | recette |
| redact | censurar | caviarder |
| Redo / Undo | Rehacer / Deshacer | Rétablir / Annuler |
| Remove Background | Quitar fondo | Supprimer l'arrière-plan |
| rename | cambiar nombre | renommer |
| Reselect | Reseleccionar | Resélectionner |
| Reset | Restablecer | Réinitialiser |
| resize | cambiar tamaño | redimensionner |
| Review (panel) | Revisar | Vérifier |
| rotate | girar | pivoter |
| Save | Guardar | Enregistrer |
| Select (tab) | Seleccionar | Sélectionner |
| selection | selección | sélection |
| Settings | Configuración | Paramètres |
| shadow | sombra | ombre |
| shape | forma | forme |
| share / share link | compartir / enlace | partager / lien |
| sharpen | enfocar | netteté |
| shortcut | atajo | raccourci |
| sign in / sign out | iniciar sesión / cerrar sesión | se connecter / se déconnecter |
| size / width / height | tamaño / ancho / alto | taille / largeur / hauteur |
| stamp (placed image) | sello | tampon |
| step (undo step) | paso | étape |
| stroke | trazo | trait |
| sync | sincronizar | synchroniser |
| text | texto | texte |
| thumbnail | miniatura | vignette |
| toast "Couldn't …" | No se pudo … | Impossible de … |
| tool | herramienta | outil |
| transform | transformar | transformer |
| transparent | transparente | transparent |
| trash | papelera | corbeille |
| upload | subir | importer |
| zoom in / out | acercar / alejar | zoom avant / arrière |
| backing canvas | lienzo de fondo | canevas de fond |
| camera info | datos de cámara | infos de prise de vue |
| Exceptions / Main (Batch) | Excepciones / Principal | Exceptions / Principal |
| feature flag | interruptor | indicateur (de fonctionnalité) |
| Free / Paid plan | plan gratuito / plan de pago | forfait gratuit / forfait payant |
| Idle screen | Pantalla de inactividad | Écran de veille |
| Inbox / Transfer | bandeja de entrada / Transferir | boîte de réception / Transférer |
| Keep all / Remove location / Remove all | Conservar todo / Quitar ubicación / Quitar todo | Tout garder / Supprimer le lieu / Tout supprimer |
| long edge | lado largo | grand côté |
| look-alike / ticked | foto parecida / marcada | photo similaire / cochée |
| plugin | complemento | plugin |
| press / click | presiona / haz clic en | appuyer sur / cliquer sur |
| prompt (AI image) | descripción | description |
| Remove Object | Quitar objeto | Supprimer un objet |
| Restore (trash) | Restaurar | Restaurer |
| KB, MB, GB, DPI | KB, MB, GB, ppp | Ko, Mo, Go, ppp |
| share link, where "link" alone is unclear | enlace compartido | lien de partage |
| This cannot be undone | No se puede deshacer | Cette action est irréversible |
| remove (metadata, background) / remove (from a list) | quitar | supprimer / retirer |
| US dollars | US$10 | 10 $ US |
| Color Overlay | Superposición de color | Superposition de couleur (Photoshop's own style: Incrustation de couleur) |
| MP (megapixels) | MP | Mpx |
| pair (a phone) | vincular | associer |
| ratio (crop) | proporción | proportions |
| Remove (Select's content-aware fill) | Quitar | Combler |
| swatches | muestras | nuancier |
| branch (history) | rama | branche |
| Color Range | Gama de color | Plage de couleurs |
| eyedropper, Color Picker | Cuentagotas | Pipette |
| flatten | acoplar | aplatir |
| highlights / shadows (tones) | luces / sombras | hautes lumières / ombres |
| Magic Wand | Varita mágica | Baguette magique |
| Refine (selection) | Refinar | Affiner |
| Strip info | Quitar datos | Supprimer les infos |
