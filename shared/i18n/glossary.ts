// One word per concept per language, for `pnpm i18n:glossary` (part of `pnpm
// gate`): a line whose English has the term must use its word in Spanish and
// in French, or be in glossaryAllowed.ts with a reason.
//
// The words were not picked: each is the one the dictionaries already used most
// (12-31-2026). Where some lines say it another way, `also` names that word
// and glossaryAllowed.ts lists the lines. Which one is right is for a native
// reader. GLOSSARY.md has the wider list, the voice and the punctuation rules.
//
// `en` finds the term and `forms` finds the word: whole words, any case, `*`
// for any ending. `not` is English that has the word and means something else.
//
// Imported by scripts only, never by the editor or the website.

export interface Word {
  /** As a person would look it up. */
  readonly word: string;
  readonly forms: readonly string[];
  /** Other words some lines use for the same thing. */
  readonly also?: readonly string[];
}
export interface Term {
  readonly en: readonly string[];
  readonly not?: readonly string[];
  /** Match the English capitals too: "Settings" the window, not "settings". */
  readonly exact?: true;
  readonly where: string;
  readonly es: Word;
  readonly fr: Word;
}

export const GLOSSARY = {
  // ── The picture and what is on it ──
  layer: {
    en: ["layer", "layers"],
    not: ["client layer", "processing layer", "sync layer"],
    where: "Review › Layers, Edit › Resize Layer, the .ora, .psd and .ihorse pages",
    es: { word: "capa", forms: ["capa", "capas"] },
    fr: { word: "calque", forms: ["calque", "calques"] },
  },
  mask: {
    en: ["mask", "masks"],
    where: "Edit › Resize Layer › Mask, the .ihorse viewer",
    es: { word: "máscara", forms: ["máscara", "máscaras", "enmascar*"] },
    fr: { word: "masque", forms: ["masque", "masques", "masquer"] },
  },
  canvas: {
    en: ["canvas", "canvases"],
    not: ["browser canvas"],
    where: "New › Blank canvas, Edit › Canvas Size",
    es: { word: "lienzo", forms: ["lienzo", "lienzos"] },
    fr: { word: "canevas", forms: ["canevas"] },
  },
  artboard: {
    en: ["artboard", "artboards"],
    where: "Opening a .psd that has them",
    es: { word: "mesa de trabajo", forms: ["mesa de trabajo", "mesas de trabajo"] },
    fr: { word: "plan de travail", forms: ["plan de travail", "plans de travail"] },
  },
  background: {
    en: ["background", "backgrounds"],
    not: ["background work", "background activity"],
    where: "Create › Text › Background, Enhance › AI, New",
    es: { word: "fondo", forms: ["fondo", "fondos"] },
    fr: { word: "arrière-plan", forms: ["arrière-plan", "arrière-plans"], also: ["fond"] },
  },
  selection: {
    en: ["selection", "selections"],
    where: "The Select tab, the canvas menu",
    es: { word: "selección", forms: ["selección", "selecciones"] },
    fr: { word: "sélection", forms: ["sélection", "sélections"] },
  },
  thumbnail: {
    en: ["thumbnail", "thumbnails"],
    where: "The Gallery",
    es: { word: "miniatura", forms: ["miniatura", "miniaturas"] },
    fr: { word: "vignette", forms: ["vignette", "vignettes"] },
  },
  sample: {
    en: ["sample", "samples"],
    not: ["sample color", "sample a pixel", "sample.ora", "sample.ihorse"],
    where: "New › Sample images, the viewers' sample files",
    es: { word: "muestra", forms: ["muestra", "muestras"], also: ["ejemplo"] },
    fr: { word: "exemple", forms: ["exemple", "exemples"] },
  },

  // ── Create ──
  brush: {
    en: ["brush", "brushes"],
    where: "Create › Brush",
    es: { word: "pincel", forms: ["pincel", "pinceles"] },
    fr: { word: "pinceau", forms: ["pinceau", "pinceaux"] },
  },
  eraser: {
    en: ["eraser", "erasers"],
    where: "Create › Eraser",
    es: { word: "borrador", forms: ["borrador", "borradores"] },
    fr: { word: "gomme", forms: ["gomme", "gommes"] },
  },
  "Magic Eraser": {
    en: ["magic eraser"],
    where: "Create › Magic Eraser",
    es: { word: "Borrador mágico", forms: ["borrador mágico"] },
    fr: { word: "Gomme magique", forms: ["gomme magique"] },
  },
  "Clone Stamp": {
    en: ["clone stamp"],
    not: ["Clone Stamp App", "Clone Stamp Tool"],
    where: "Create › Clone Stamp",
    es: { word: "Tampón de clonar", forms: ["tampón de clonar"] },
    fr: { word: "Tampon de duplication", forms: ["tampon de duplication"] },
  },
  stamp: {
    en: ["stamp", "stamps"],
    not: ["clone stamp", "stamp a", "stamp your", "stamp {number}", "stamp copies"],
    where: "Create › Stamps",
    es: { word: "sello", forms: ["sello", "sellos"] },
    fr: { word: "tampon", forms: ["tampon", "tampons"] },
  },
  sticker: {
    en: ["sticker", "stickers"],
    where: "Design System, Create › Emoji",
    es: { word: "calcomanía", forms: ["calcomanía", "calcomanías"] },
    fr: { word: "autocollant", forms: ["autocollant", "autocollants"] },
  },
  shape: {
    en: ["shape", "shapes"],
    // Its other meaning, a photo's proportions, is on the allow-list line by line.
    not: ["decision records sit"],
    where: "Create › Shapes",
    es: { word: "forma", forms: ["forma", "formas"] },
    fr: { word: "forme", forms: ["forme", "formes"] },
  },
  arrow: {
    en: ["arrow", "arrows"],
    not: ["arrow key", "arrow keys"],
    where: "Create › Arrows & Diagram Shapes",
    es: { word: "flecha", forms: ["flecha", "flechas"] },
    fr: { word: "flèche", forms: ["flèche", "flèches"] },
  },
  pin: {
    en: ["pin", "pins"],
    not: ["pin light"],
    where: "Create › Pins",
    es: { word: "marcador", forms: ["marcador", "marcadores"] },
    fr: { word: "repère", forms: ["repère", "repères"] },
  },
  callout: {
    en: ["callout", "callouts"],
    where: "Create › Pins › Callout",
    es: { word: "llamada", forms: ["llamada", "llamadas"] },
    fr: { word: "légende", forms: ["légende", "légendes"] },
  },
  text: {
    en: ["text"],
    not: ["text-2xs", "text-xs", "text-sm"],
    where: "Create › Text, Batch › Text",
    es: { word: "texto", forms: ["texto", "textos"] },
    fr: { word: "texte", forms: ["texte", "textes"] },
  },
  font: {
    en: ["font", "fonts"],
    where: "Create › Text",
    es: { word: "fuente", forms: ["fuente", "fuentes"] },
    fr: { word: "police", forms: ["police", "polices"], also: ["texte"] },
  },
  stroke: {
    en: ["stroke", "strokes"],
    where: "Create › Shapes, Pen and Text",
    es: { word: "trazo", forms: ["trazo", "trazos"] },
    fr: { word: "trait", forms: ["trait", "traits"], also: ["contour", "épaisseur"] },
  },
  fill: {
    en: ["fill", "fills", "filled"],
    not: ["whose fill is clamped", "the ellipse fills", "sections fill", "it will fill", "filled button", "fill is the main action"],
    where: "Create › Shapes, Select › Remove",
    es: { word: "relleno, rellenar", forms: ["rellen*", "rellén*"] },
    fr: { word: "remplissage, remplir", forms: ["rempli*"] },
  },
  border: {
    en: ["border", "borders"],
    not: ["border-border"],
    where: "Create › Text › Border, Batch › Logo",
    es: { word: "borde", forms: ["borde", "bordes"] },
    fr: { word: "bordure", forms: ["bordure", "bordures"] },
  },
  shadow: {
    en: ["shadow", "shadows"],
    where: "Create › Text › Drop shadow, Enhance › Adjustments",
    es: { word: "sombra", forms: ["sombra", "sombras"] },
    fr: { word: "ombre", forms: ["ombre", "ombres"] },
  },
  opacity: {
    en: ["opacity"],
    where: "Every tool that paints, Review › Layers",
    es: { word: "opacidad", forms: ["opacidad"] },
    fr: { word: "opacité", forms: ["opacité"] },
  },
  transparent: {
    en: ["transparent", "transparency"],
    where: "New › Blank canvas, the color swatches",
    es: { word: "transparente", forms: ["transparente*", "transparencia*"] },
    fr: { word: "transparent", forms: ["transparent*", "transparence*"] },
  },
  swatch: {
    en: ["swatch", "swatches"],
    where: "Every color field",
    es: { word: "muestra", forms: ["muestra", "muestras"] },
    fr: { word: "nuancier, couleur", forms: ["nuancier", "nuanciers", "couleur", "couleurs"], also: ["échantillon"] },
  },
  eyedropper: {
    en: ["eyedropper"],
    where: "Edit › Color Picker",
    es: { word: "cuentagotas", forms: ["cuentagotas"] },
    fr: { word: "pipette", forms: ["pipette"] },
  },

  // ── Enhance and Edit ──
  crop: {
    en: ["crop", "crops", "cropped", "cropping"],
    where: "Edit › Crop, Batch › Crop",
    es: { word: "recortar, recorte", forms: ["recort*", "recórt*"] },
    fr: { word: "recadrer, recadrage", forms: ["recadr*"], also: ["cadre"] },
  },
  resize: {
    en: ["resize", "resized", "resizing"],
    where: "Enhance › Resize & Compress, Batch, Edit › Resize Layer",
    es: { word: "cambiar tamaño", forms: ["cambi* tamaño", "cambi* el tamaño", "cambi* de tamaño", "cambi* su tamaño", "cambio de tamaño"], also: ["tamaño", "redimensionar"] },
    fr: { word: "redimensionner", forms: ["redimension*"], also: ["taille"] },
  },
  compress: {
    en: ["compress", "compressed", "compressing", "compression"],
    where: "Enhance › Resize & Compress",
    es: { word: "comprimir", forms: ["comprim*", "compres*"] },
    fr: { word: "compresser", forms: ["compress*"] },
  },
  quality: {
    en: ["quality"],
    where: "Enhance › Resize & Compress, Export",
    es: { word: "calidad", forms: ["calidad"] },
    fr: { word: "qualité", forms: ["qualité"] },
  },
  preset: {
    en: ["preset", "presets"],
    where: "Enhance › Presets",
    es: { word: "preajuste", forms: ["preajuste", "preajustes"], also: ["valores rápidos"] },
    fr: { word: "préréglage", forms: ["préréglage", "préréglages"], also: ["valeurs rapides"] },
  },
  levels: {
    en: ["levels"],
    where: "Enhance › Levels",
    es: { word: "niveles", forms: ["niveles"] },
    fr: { word: "niveaux", forms: ["niveaux"] },
  },
  histogram: {
    en: ["histogram", "histograms"],
    where: "Review › Histogram, Enhance › Levels",
    es: { word: "histograma", forms: ["histograma", "histogramas"] },
    fr: { word: "histogramme", forms: ["histogramme", "histogrammes"] },
  },
  blur: {
    en: ["blur", "blurs", "blurred"],
    where: "Create › Blur Brush, Enhance › Adjustments",
    es: { word: "desenfoque, desenfocar", forms: ["desenfo*"] },
    fr: { word: "flou, flouter", forms: ["flou*"] },
  },
  sharpen: {
    en: ["sharpen", "sharpening"],
    where: "Enhance › Adjustments",
    es: { word: "enfoque, enfocar", forms: ["enfoque", "enfocar", "enfoca"] },
    fr: { word: "netteté", forms: ["netteté"] },
  },
  rotate: {
    en: ["rotate", "rotates", "rotated", "rotation"],
    where: "Edit › Transform",
    es: { word: "girar, giro", forms: ["gir*"] },
    fr: { word: "pivoter, rotation", forms: ["pivot*", "rotation*"] },
  },
  flip: {
    en: ["flip", "flips", "flipped"],
    not: ["does not flip"],
    where: "Edit › Transform",
    es: { word: "voltear", forms: ["volte*"] },
    fr: { word: "retourner", forms: ["retourn*"] },
  },
  perspective: {
    en: ["perspective"],
    where: "Edit › Perspective",
    es: { word: "perspectiva", forms: ["perspectiva"] },
    fr: { word: "perspective", forms: ["perspective"] },
  },
  guides: {
    en: ["guides"],
    where: "Edit › Guides, Settings › Rulers & Grids",
    es: { word: "guías", forms: ["guías"] },
    fr: { word: "repères", forms: ["repères"] },
  },
  grid: {
    en: ["grid", "grids"],
    not: ["grid paper"],
    where: "Edit › Guides, Settings › Rulers & Grids, the Gallery",
    es: { word: "cuadrícula", forms: ["cuadrícula", "cuadrículas"] },
    fr: { word: "grille", forms: ["grille", "grilles"] },
  },
  rulers: {
    en: ["ruler", "rulers"],
    where: "Edit › Rulers, Settings › Rulers & Grids",
    es: { word: "regla", forms: ["regla", "reglas"] },
    fr: { word: "règle", forms: ["règle", "règles"] },
  },

  // ── Batch ──
  batch: {
    en: ["batch"],
    not: ["{max} a batch"],
    where: "The Batch tab",
    es: { word: "lote", forms: ["lote", "lotes"] },
    fr: { word: "lot", forms: ["lot", "lots"] },
  },
  redact: {
    en: ["redact", "redacts", "redacted", "redaction"],
    where: "Batch › Redact",
    es: { word: "censurar", forms: ["censur*"] },
    fr: { word: "caviarder", forms: ["caviard*"] },
  },
  metadata: {
    en: ["metadata"],
    where: "Settings › Security, Batch › Strip info",
    es: { word: "metadatos", forms: ["metadatos"] },
    fr: { word: "métadonnées", forms: ["métadonnée", "métadonnées"] },
  },

  // ── Undo and history ──
  undo: {
    en: ["undo", "undoes", "undone", "undid"],
    // "This cannot be undone" is its own fixed sentence in French.
    not: ["cannot be undone", "can't be undone"],
    where: "The top bar, Review › History",
    es: { word: "deshacer", forms: ["deshac*", "deshic*", "deshecho", "deshaz"], also: ["paso"] },
    fr: { word: "annuler", forms: ["annul*"], also: ["étape"] },
  },
  redo: {
    en: ["redo", "redoes", "redone"],
    where: "The top bar",
    es: { word: "rehacer", forms: ["rehac*", "rehaz", "rehecho"] },
    fr: { word: "rétablir", forms: ["rétabli*"] },
  },
  history: {
    en: ["history"],
    where: "Review › History",
    es: { word: "historial", forms: ["historial"] },
    fr: { word: "historique", forms: ["historique"] },
  },
  branch: {
    en: ["branch", "branches"],
    where: "Review › History › Time Machine",
    es: { word: "rama", forms: ["rama", "ramas"] },
    fr: { word: "branche", forms: ["branche", "branches"] },
  },
  trash: {
    en: ["trash"],
    where: "Settings › Shared",
    es: { word: "papelera", forms: ["papelera"] },
    fr: { word: "corbeille", forms: ["corbeille"] },
  },

  // ── Files, the account and the app ──
  export: {
    en: ["export", "exports", "exported", "exporting"],
    not: ["default export", "export default"],
    where: "The top bar, Settings › Import / Export",
    es: { word: "exportar", forms: ["export*", "expórt*"], also: ["archivo"] },
    fr: { word: "exporter", forms: ["export*"] },
  },
  download: {
    en: ["download", "downloads", "downloaded", "downloading"],
    not: ["the download dialog"],
    where: "Export, the website's sample files",
    es: { word: "descargar", forms: ["descarg*"] },
    fr: { word: "télécharger", forms: ["télécharg*"] },
  },
  upload: {
    en: ["upload", "uploads", "uploaded", "uploading"],
    where: "Enhance › AI, Share, the website's promises",
    es: { word: "subir", forms: ["sub*"], also: ["original"] },
    // Two senses: most lines are about a file going to a server (envoyer).
    // GLOSSARY.md has the other, a photo coming into the editor (importer).
    fr: { word: "envoyer", forms: ["envo*"], also: ["original"] },
  },
  gallery: {
    en: ["gallery", "galleries"],
    where: "The top bar, the strip of photos",
    es: { word: "galería", forms: ["galería", "galerías"] },
    fr: { word: "galerie", forms: ["galerie", "galeries"] },
  },
  recipe: {
    en: ["recipe", "recipes"],
    where: "Export › ZIP",
    es: { word: "receta", forms: ["receta", "recetas"] },
    fr: { word: "recette", forms: ["recette", "recettes"] },
  },
  clipboard: {
    en: ["clipboard"],
    where: "New, Export",
    es: { word: "portapapeles", forms: ["portapapeles"] },
    fr: { word: "presse-papiers", forms: ["presse-papiers"] },
  },
  link: {
    en: ["link", "links"],
    where: "Export › Share link, Settings › Shared",
    es: { word: "enlace", forms: ["enlace", "enlaces"] },
    fr: { word: "lien", forms: ["lien", "liens"] },
  },
  "sign in": {
    en: ["sign in", "sign-in", "signs in", "signed in", "signed-in", "signing in"],
    where: "The top bar, Settings › Plan & Billing",
    es: { word: "iniciar sesión", forms: ["inici* sesión", "sesión iniciada", "inicio de sesión"], also: ["cuenta", "con sesión"] },
    fr: { word: "se connecter", forms: ["connect*", "connexion"], also: ["compte"] },
  },
  account: {
    en: ["account", "accounts"],
    where: "Settings, the pricing page",
    es: { word: "cuenta", forms: ["cuenta", "cuentas"] },
    fr: { word: "compte", forms: ["compte", "comptes"] },
  },
  Settings: {
    en: ["Settings"],
    exact: true,
    where: "The cog, and every “Settings › …” path",
    es: { word: "Configuración", forms: ["configuración"] },
    fr: { word: "Paramètres", forms: ["paramètres"] },
  },
  shortcut: {
    en: ["shortcut", "shortcuts"],
    where: "The ? sheet",
    es: { word: "atajo", forms: ["atajo", "atajos"] },
    fr: { word: "raccourci", forms: ["raccourci", "raccourcis"] },
  },
  plugin: {
    en: ["plugin", "plugins"],
    where: "Settings › Plugins",
    es: { word: "complemento", forms: ["complemento", "complementos"] },
    fr: { word: "plugin", forms: ["plugin", "plugins"] },
  },
  phone: {
    en: ["phone", "phones"],
    where: "Pair a phone, Settings › Sync",
    es: { word: "teléfono", forms: ["teléfono", "teléfonos"] },
    fr: { word: "téléphone", forms: ["téléphone", "téléphones"] },
  },
  browser: {
    en: ["browser", "browsers"],
    not: ["file browser"],
    where: "Everywhere, the website most",
    es: { word: "navegador", forms: ["navegador", "navegadores"] },
    fr: { word: "navigateur", forms: ["navigateur", "navigateurs"] },
  },
  Beta: {
    en: ["Beta"],
    exact: true,
    where: "The pill on a feature or a language",
    es: { word: "Beta", forms: ["beta"] },
    fr: { word: "Beta", forms: ["beta", "bêta"] },
  },
} as const satisfies Readonly<Record<string, Term>>;

export type TermName = keyof typeof GLOSSARY;
