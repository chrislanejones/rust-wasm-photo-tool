// What a French speaker can say to Voice, beside the English it still hears
// (ADR-126). How to write a line: ../en-US/voiceWords.ts. Machine-made.
import type { voiceWords as source } from "../en-US/voiceWords";

export const voiceWords = {
  // Little words
  "voice.word.the": "le;la;les;l;un;une;ce;cet;cette;ces;mon;ma;mes",
  "voice.word.a": "un;une;un autre;une autre;un nouveau;une nouvelle",
  "voice.word.and": "et puis;et ensuite;et après;et;puis;ensuite;après",
  "voice.word.filler": "s'il te plaît;s'il vous plaît;hé;euh;merci;maintenant;moi;nous;me",
  "voice.word.opener": "peux tu;pourrais tu;pouvez vous;pourriez vous;tu peux;vous pouvez;je veux;je voudrais;j'aimerais;on va",
  "voice.word.want": "je veux;je voudrais;j'aimerais",
  "voice.word.lead": "ouvre;affiche;montre;va à;va dans;va sur;aller à;passe à;utilise;choisis;sélectionne;prends;donne;voir",
  "voice.word.trailer": "outil;panneau;pour moi",
  "voice.word.leadNoun": "outil de;outil;panneau de;panneau;page de;page",
  "voice.word.not": "ne;n;pas;jamais;non;surtout pas",
  "voice.word.yes": "oui;ouais;oui vas y;vas y;confirmer;d'accord;fais le;oui fais le;oui supprime;bien sûr",
  "voice.word.vague": "fais;mets;rends;change;une;les;des;dans;pour;avec;par;que;cette;plus;vers;très;est;sur",
  "voice.word.forms":
    "dessiner;dessinez;dessines>dessine;tracer;tracez>trace;supprimer;supprimez>supprime;effacer;effacez>efface;enlever;enlevez>enlève;retirer;retirez>retire;peindre;peignez>peins;colorier;coloriez>colorie;colorer>colore;remplir;remplissez>remplis;déplacer;déplacez>déplace;bouger;bougez>bouge;pousser;poussez>pousse;mettre;mettez>mets;placer;placez>place;centrer;centrez>centre;agrandir;agrandissez>agrandis;rétrécir;rétrécissez>rétrécis;réduire;réduisez>réduis;dupliquer;dupliquez>duplique;copier;copiez>copie;incliner;inclinez>incline;tourner;tournez>tourne;pivoter;pivotez>pivote;retourner;retournez>retourne;entourer;entourez>entoure;sélectionner;sélectionnez>sélectionne;désélectionner;désélectionnez>désélectionne;augmenter;augmentez>augmente;monter;montez>monte;baisser;baissez>baisse;diminuer;diminuez>diminue;éclaircir;éclaircissez>éclaircis;assombrir;assombrissez>assombris;récupérer;récupérez>récupère;flouter;floutez>floute;corriger;corrigez>corrige;améliorer;améliorez>améliore;appliquer;appliquez>applique;ajouter;ajoutez>ajoute;créer;créez>crée;insérer;insérez>insère;masquer;masquez>masque;cacher;cachez>cache;afficher;affichez>affiche;fusionner;fusionnez>fusionne;ouvrir;ouvrez>ouvre;utiliser;utilisez>utilise;changer;changez>change;faire;faites>fais;rendre;rendez>rends;laisser;laissez>laisse;activer;activez>active;désactiver;désactivez>désactive;annuler;annulez>annule;rétablir;rétablissez>rétablis;refaire;refaites>refais;répéter;répétez>répète;exporter;exportez>exporte;télécharger;téléchargez>télécharge;enregistrer;enregistrez>enregistre;importer;importez>importe;recadrer;recadrez>recadre;envoyer;envoyez>envoie;amener;amenez>amène;vider;videz>vide;épaissir;épaississez>épaissis;affiner;affinez>affine;zoomer;zoomez>zoome;écrire;écrivez>écris;taper;tapez>tape;passer;passez>passe;rogner;rognez>rogne;couper;coupez>coupe;redimensionner;redimensionnez>redimensionne;convertir;convertissez>convertis;sauvegarder;sauvegardez>sauvegarde;valider;validez>valide;terminer;terminez>termine;doubler;doublez>double",
  "voice.word.short": "au>à le;aux>à les;du>de le;des>de les",
  "voice.word.numbers":
    "et +;zéro 0;un 1;une 1;deux 2;trois 3;quatre 4;cinq 5;six 6;sept 7;huit 8;neuf 9;dix 10;onze 11;douze 12;treize 13;quatorze 14;quinze 15;seize 16;dix sept 17;dix huit 18;dix neuf 19;vingt 20;trente 30;quarante 40;cinquante 50;soixante 60;septante 70;quatre vingt 80;quatre vingts 80;huitante 80;octante 80;nonante 90;cent 100;cents 100;mille 1000",
  "voice.word.onPhoto": "de la photo;de l'image;du canevas;de l'écran",
  "voice.word.percent": "pour cent;pourcent;points",
  "voice.word.by": "sur;par",
  // What a canvas edit can mean. The first three are: one, the one, all of them.
  "voice.word.it": "la sélection;le;la;les;l;lui;leur;ça;cela;ceci",
  "voice.word.selection": "la sélection",
  "voice.word.everything": "tout;tous;toutes",
  "voice.word.all": "tous;toutes;tout;chaque",
  "voice.word.text": "un texte;le texte;tous les textes;légende",
  "voice.word.shape": "une forme;la forme;toutes les formes;figure;figures",
  "voice.word.shape.rect": "un carré;le carré;tous les carrés",
  "voice.word.shape.rectangle": "un rectangle;le rectangle;tous les rectangles;boîte",
  "voice.word.shape.circle": "un cercle;le cercle;tous les cercles;rond",
  "voice.word.shape.oval": "un ovale;l'ovale;tous les ovales;ellipse",
  "voice.word.shape.line": "une ligne;la ligne;toutes les lignes;ligne droite;trait",
  "voice.word.shape.doubleArrow":
    "une double flèche;la double flèche;toutes les doubles flèches;flèche double;flèche à deux pointes",
  "voice.word.shape.blockArrow": "une flèche pleine;la flèche pleine;toutes les flèches pleines;grosse flèche;flèche épaisse",
  "voice.word.shape.arrow": "une flèche;la flèche;toutes les flèches",
  "voice.word.shape.triangle": "un triangle;le triangle;tous les triangles",
  "voice.word.shape.diamond": "un losange;le losange;tous les losanges;diamant",
  "voice.word.shape.star": "une étoile;l'étoile;toutes les étoiles",
  "voice.word.shape.pentagon": "un pentagone;le pentagone;tous les pentagones",
  "voice.word.shape.preparation": "un hexagone;l'hexagone;tous les hexagones",
  "voice.word.shape.octagon": "un octogone;l'octogone;tous les octogones",
  "voice.word.shape.cloud": "un nuage;le nuage;tous les nuages",
  "voice.word.shape.callout": "une bulle;la bulle;toutes les bulles;bulle de texte;bulle de dialogue",
  "voice.word.shape.cross": "une croix;la croix;toutes les croix;signe plus",
  "voice.word.shape.cube": "un cube;le cube;tous les cubes",
  "voice.word.shape.note": "une note;la note;toutes les notes;note adhésive;note autocollante",
  "voice.word.shape.database": "un cylindre;le cylindre;tous les cylindres",
  "voice.word.shape.chevron": "un chevron;le chevron;tous les chevrons",
  // How it looks
  "voice.word.color.white": "blanc;blanche;blancs;blanches",
  "voice.word.color.black": "noir;noire;noirs;noires",
  "voice.word.color.red": "rouge;rouges",
  "voice.word.color.orange": "orange;oranges",
  "voice.word.color.yellow": "jaune;jaunes",
  "voice.word.color.green": "vert;verte;verts;vertes",
  "voice.word.color.teal": "bleu canard;turquoise;sarcelle",
  "voice.word.color.cyan": "cyan;cyans",
  "voice.word.color.blue": "bleu;bleue;bleus;bleues",
  "voice.word.color.violet": "violet;violette;violets;violettes",
  "voice.word.color.purple": "pourpre;pourpres;mauve",
  "voice.word.color.pink": "rose;roses",
  "voice.word.color.brown": "marron;marrons;brun;brune",
  "voice.word.color.gray": "gris;grise;grises",
  "voice.word.size.small": "en petit;petit;petite;minuscule;tout petit;toute petite",
  "voice.word.size.medium": "en moyen;moyen;moyenne",
  "voice.word.size.large": "en grand;grand;grande;gros;grosse;énorme;géant;géante",
  "voice.word.hollow": "sans remplissage;vide;creux;creuse;juste le contour;seulement le contour",
  "voice.word.inColor": "en;de couleur;en couleur",
  // Where, and which way
  "voice.word.cell.top-left": "en haut à gauche;(|dans) le coin supérieur gauche;en haut dans le coin gauche;à gauche en haut",
  "voice.word.cell.top-right": "en haut à droite;(|dans) le coin supérieur droit;à droite en haut",
  "voice.word.cell.bottom-left": "en bas à gauche;(|dans) le coin inférieur gauche;à gauche en bas",
  "voice.word.cell.bottom-right": "en bas à droite;(|dans) le coin inférieur droit;à droite en bas",
  "voice.word.cell.top-center": "en haut;en haut au centre;en haut au milieu",
  "voice.word.cell.bottom-center": "en bas;en bas au centre;en bas au milieu",
  "voice.word.cell.middle-left": "à gauche;sur la gauche;sur le côté gauche;du côté gauche",
  "voice.word.cell.middle-right": "à droite;sur la droite;sur le côté droit;du côté droit",
  "voice.word.cell.center": "au centre;au milieu;dans le centre",
  "voice.word.direction.left": "vers la gauche;à gauche;gauche",
  "voice.word.direction.right": "vers la droite;à droite;droite",
  "voice.word.direction.up": "vers le haut;plus haut",
  "voice.word.direction.down": "vers le bas;plus bas",
  "voice.word.heading.left": "vers la gauche;(pointant|qui pointe) (à|vers la) gauche",
  "voice.word.heading.right": "vers la droite;(pointant|qui pointe) (à|vers la) droite",
  "voice.word.heading.up": "vers le haut;(pointant|qui pointe) (vers le|en) haut",
  "voice.word.heading.down": "vers le bas;(pointant|qui pointe) (vers le|en) bas",
  // Which side a crop cuts from, and the files Export writes
  "voice.word.side.left": "à gauche;de la gauche;sur la gauche;(du|sur le) (côté|bord) gauche",
  "voice.word.side.right": "à droite;de la droite;sur la droite;(du|sur le) (côté|bord) droit",
  "voice.word.side.top": "en haut;du haut;sur le haut;du bord supérieur",
  "voice.word.side.bottom": "en bas;du bas;sur le bas;du bord inférieur",
  "voice.word.side.every": "de chaque côté;sur chaque côté;(de|sur) tous les côtés;des bords;tout autour",
  "voice.word.format.jpeg": "JPEG;JPG",
  "voice.word.format.png": "PNG",
  "voice.word.format.webp": "WebP;web p",
  "voice.word.format.avif": "AVIF",
  // The sliders and the presets
  "voice.word.adjust.brightness": "la luminosité;l'exposition;la clarté",
  "voice.word.adjust.contrast": "le contraste",
  "voice.word.adjust.saturation": "la saturation;la couleur;les couleurs",
  "voice.word.adjust.shadows": "les ombres",
  "voice.word.adjust.highlights": "les hautes lumières;les lumières",
  "voice.word.adjust.sharpen": "la netteté",
  "voice.word.adjust.blur": "le flou",
  "voice.word.preset.Enhance": "Améliorer;amélioré",
  "voice.word.preset.Vivid": "Vif;vive",
  "voice.word.preset.Fade": "Délavé;fané",
  "voice.word.preset.Dark": "Sombre",
  "voice.word.preset.Warm": "Chaud;chaude",
  "voice.word.preset.Cool": "Froid;froide",
  "voice.word.preset.Mono": "Mono;monochrome",
  "voice.word.preset.Noir": "Noir;film noir",
  "voice.word.preset.Airy": "Aérien;aérienne",
  "voice.word.preset.Moody": "Intense;dramatique",
  "voice.word.preset.Recover": "Récupérer",
  "voice.word.preset.Lift": "Déboucher",
  // Verbs that draw, and verbs that draw only with "a": "put THE circle" moves one
  "voice.word.draw": "dessine;trace;esquisse",
  "voice.word.put": "ajoute;mets;crée;insère;place;fais;pose",
  "voice.word.write":
    "écris;écris (|le|un) (texte|titre) (|qui dit|disant);écris (le mot|les mots);tape;(mets|ajoute|crée|insère|place|dessine|fais) (|un|le) (texte|titre) (qui dit|qui dise|disant|avec)",
  "voice.word.writeThe": "(ajoute|insère) le texte",
  // A size with no side: wide and tall are offered, and nothing runs
  "voice.word.exportIt": "(exporte|enregistre|télécharge|sauvegarde) (le|la)",
  "voice.word.sizeNoSide":
    "(redimensionne|réduis|agrandis) (|la photo |l'image )à {w} (|pixels);change la taille (|de la photo |de l'image )à {w} (|pixels)",
  "voice.word.sizeNoSideIt": "(redimensionne|réduis|agrandis) (le|la|ça|cela) à {w} (|pixels)",
  // What an "and" lets you leave out
  "voice.word.carry.draw": "dessine",
  "voice.word.carry.edit": "rends le",
  "voice.word.carry.move": "déplace le",
  // The fixed actions. The English is VOICE_ACTION_LABEL's.
  "voice.say.undo":
    "annule;annule (|ce|la|le) (ça|cela|dernière action|dernier changement);annule le;défais (|le) ça;défais;reviens en arrière;retour en arrière;annule ce que j'ai fait;annule (la dernière modification|la modification)",
  "voice.say.redo": "rétablis;rétablis (le|ça);refais;refais (le|ça);refais (la dernière action|la dernière modification)",
  "voice.say.zoomIn": "zoom avant;zoome;agrandis la vue;plus près;rapproche;rapproche (toi|la vue);plus de zoom;fais un zoom;zoome (un peu|encore);rapproche (toi |)un peu",
  "voice.say.zoomOut":
    "zoom arrière;dézoome;dézoomer;dézoomez;réduis la vue;plus loin;éloigne;éloigne (toi|la vue);moins de zoom;dézoome (un peu|encore);éloigne (toi |)un peu",
  "voice.say.tools": "Outils;les outils;panneau (d'|des |)outils",
  "voice.say.gallery": "Galerie;la galerie;les photos;photos;les images;images",
  "voice.say.review": "Vérifier;vérification;historique;l'historique",
  "voice.say.new":
    "Nouveau;nouvelle photo;nouvelle image;importe;importe (|une |des |les )(photo|photos|image|images);ajoute (|une |des )(photo|photos);ouvre une photo",
  "voice.say.export":
    "exporte;exporte (|la |ma |l')(photo|image);télécharge;télécharge (|la |ma |l')(photo|image);enregistre;enregistre (|la |ma |l')(photo|image);sauvegarde;sauvegarder;(télécharge|enregistre) (le|la)",
  "voice.say.settings": "Paramètres;les paramètres;préférences;les préférences;réglages de l'application",
  "voice.say.themeDark": "Mode sombre;le mode sombre;thème sombre;(mets|active|passe en|passe au) (le |)(mode|thème) sombre",
  "voice.say.themeLight": "Mode clair;le mode clair;thème clair;(mets|active|passe en|passe au) (le |)(mode|thème) clair",
  "voice.say.gridShow": "Affiche la grille;affiche grille;active (la |)grille;mets la grille;montre (la |)grille",
  "voice.say.gridHide": "Masque la grille;masque grille;(désactive|cache|enlève) (la |)grille",
  "voice.say.rulersShow": "Affiche les règles;affiche règles;active (les |)règles;mets les règles;montre (les |)règles",
  "voice.say.rulersHide": "Masque les règles;masque règles;(désactive|cache|enlève) (les |)règles",
  "voice.say.flipH": "Retourne horizontalement;retourne (la photo |l'image |le |la |)horizontalement;miroir horizontal",
  "voice.say.flipV": "Retourne verticalement;retourne (la photo |l'image |le |la |)verticalement;miroir vertical",
  "voice.say.brushBigger":
    "Pinceau plus gros;pinceau plus grand;(fais|rends) (le |)pinceau plus (gros|grand);agrandis le pinceau;augmente la taille du pinceau",
  "voice.say.brushSmaller": "Pinceau plus petit;(fais|rends) (le |)pinceau plus petit;réduis (la taille de |)le pinceau",
  "voice.say.eraserBigger":
    "Gomme plus grosse;gomme plus grande;(fais|rends) (la |)gomme plus (grosse|grande);agrandis la gomme;augmente la taille de la gomme",
  "voice.say.eraserSmaller": "Gomme plus petite;(fais|rends) (la |)gomme plus petite;réduis (la taille de |)la gomme",
  "voice.say.again": "Encore;encore une fois;à nouveau;de nouveau;une fois de plus;répète;répète (le|ça);fais le encore;recommence",
  "voice.say.help":
    "Ce que vous pouvez dire;que puis je dire;qu'est ce que je peux dire;aide;aide vocale;commandes vocales;liste des commandes",
  // Tools several groups share: said alone, the one-photo tool
  "voice.say.crop": "recadre;recadrage;outil de recadrage",
  "voice.say.eraser": "gomme",
  "voice.say.text": "texte;outil texte;outil de texte",
  "voice.say.compress": "redimensionner et compresser;redimensionne;compresse",
  // Numbers. {n} is digits or words
  "voice.say.zoom": "Zoom {n};zoom à {n};zoome à {n};(mets|règle|change) le zoom à {n}",
  "voice.say.rotateLeft":
    "Pivote à gauche;(pivote|tourne|fais pivoter|fais tourner) (la photo |l'image |le |la |)(à|vers la) gauche",
  "voice.say.rotateRight":
    "Pivote à droite;(pivote|tourne|fais pivoter|fais tourner) (la photo |l'image |le |la |)(à|vers la) droite",
  "voice.say.rotate":
    "Pivote de {n} degrés;(pivote|tourne|fais pivoter|fais tourner) (la photo |l'image |le |la |)(de |){n} (|degrés|degré)",
  "voice.say.brushSize":
    "Taille du pinceau {n};taille (du |de )pinceau (à |){n} (|pixels);(mets|règle|change) la taille du pinceau à {n} (|pixels);pinceau (de |à |){n} (|pixels)",
  "voice.say.eraserSize":
    "Taille de la gomme {n};taille de (la |)gomme (à |){n} (|pixels);(mets|règle|change) la taille de la gomme à {n} (|pixels)",
  "voice.say.size": "taille {n};taille (à|de) {n} (|pixels)",
  "voice.say.brushOpacity": "Opacité du pinceau {n};(|mets |règle |monte |baisse )(l'|)opacité du pinceau (à |){n}",
  "voice.say.eraserOpacity": "Opacité de la gomme {n};(|mets |règle |monte |baisse )(l'|)opacité de la gomme (à |){n}",
  "voice.say.layerOpacity": "Opacité du calque {n};(|mets |règle |monte |baisse )(l'|)opacité (du |de ce )calque (à |){n}",
  "voice.say.opacity": "Opacité {n};(|mets |règle |monte |baisse )(l'|)opacité (à |de |){n}",
  "voice.say.brushHardness": "Dureté du pinceau {n};(|mets |règle )(la |)dureté du pinceau (à |){n}",
  "voice.say.eraserHardness": "Dureté de la gomme {n};(|mets |règle )(la |)dureté de la gomme (à |){n}",
  "voice.say.hardness": "Dureté {n};(|mets |règle )(la |)dureté (à |){n}",
  "voice.say.brushColor":
    "Couleur du pinceau {color};couleur (du |de )pinceau (en |){color};(mets|change) la couleur du pinceau en {color};pinceau {color};(mets|rends) le pinceau (|en ){color}",
  // Layers. Before the canvas edits: "delete the layer" is not a shape
  "voice.say.layerAdd": "Ajoute un calque;(ajoute|crée|insère|mets) (un |un autre |)(nouveau |)calque (|vide);nouveau calque",
  "voice.say.layerDuplicate": "Duplique le calque;(duplique|copie) (le |ce |)calque",
  "voice.say.layerDelete": "Supprime le calque;(supprime|efface|enlève|retire) (le |ce |)calque",
  "voice.say.layerMerge":
    "Fusionne le calque vers le bas;fusionne (|le calque |ce calque )(vers le bas|avec celui du dessous|avec le calque du dessous)",
  "voice.say.layerHide": "Masque le calque;(masque|cache|désactive) (le |ce |)calque",
  "voice.say.layerShow": "Affiche le calque;(affiche|montre|active) (le |ce |)calque",
  "voice.say.layerShowAll": "Affiche tous les calques;(affiche|montre) (tous les|toutes les|les) calques",
  "voice.say.layerUp": "Monte le calque;monte (le |ce |)calque;(déplace|bouge) (le |ce |)calque vers le haut",
  "voice.say.layerDown":
    "Descends le calque;(descends|descendre|baisse) (le |ce |)calque;(déplace|bouge) (le |ce |)calque vers le bas",
  "voice.say.layerPickAbove":
    "Sélectionne le calque du dessus;(sélectionne|choisis|va à|passe à) (le |)calque (du dessus|supérieur|au dessus)",
  "voice.say.layerPickBelow":
    "Sélectionne le calque du dessous;(sélectionne|choisis|va à|passe à) (le |)calque (du dessous|inférieur|en dessous)",
  "voice.say.layerPickTop":
    "Sélectionne le premier calque;(sélectionne|choisis|va à|passe à) (le |)(premier calque|calque tout en haut|calque le plus haut)",
  "voice.say.layerPickBottom":
    "Sélectionne le dernier calque;(sélectionne|choisis|va à|passe à) (le |)(dernier calque|calque tout en bas|calque le plus bas)",
  // Crop, resize and export. Percent before two sides: "50 por cien" is not 50 by 100
  "voice.say.cropSquare":
    "Recadre en carré;(recadre|rogne|coupe) (|la photo |l'image |le |la |ça )(en|au format) carré;rends (la photo|l'image) carrée;recadrage carré",
  "voice.say.cropSquareFrom":
    "Recadre en carré {cell};(recadre|rogne|coupe) (|la photo |l'image |le |la |ça )(en|au format) carré (|depuis |en gardant ){cell}",
  "voice.say.cropWide":
    "Recadre en panoramique;(recadre|rogne|coupe) (|la photo |l'image |le |la |ça )(en|au format) (panoramique|écran large);rends (la photo|l'image) panoramique",
  "voice.say.cropWideFrom":
    "Recadre en panoramique {cell};(recadre|rogne|coupe) (|la photo |l'image |le |la |ça )(en|au format) panoramique (|depuis |en gardant ){cell}",
  "voice.say.cropPixels":
    "Recadre en {w} par {h} pixels;(recadre|rogne|coupe) (|la photo |l'image |le |la |ça )(en|à) {w} (par|sur) {h} pixels",
  "voice.say.cropPixelsFrom":
    "Recadre en {w} par {h} pixels {cell};(recadre|rogne|coupe) (|la photo |l'image |le |la |ça )(en|à) {w} (par|sur) {h} pixels (|depuis |en gardant ){cell}",
  "voice.say.cropTo":
    "Recadre en {w} sur {h};(recadre|rogne|coupe) (|la photo |l'image |le |la |ça )(en|à|au format) {w} (sur|par) {h}",
  "voice.say.cropToFrom":
    "Recadre en {w} sur {h} {cell};(recadre|rogne|coupe) (|la photo |l'image |le |la |ça )(en|à|au format) {w} (sur|par) {h} (|depuis |en gardant ){cell}",
  "voice.say.cropOff":
    "Rogne {w} pixels {side};(rogne|coupe|recadre|enlève|retire) {w} pixels {side};(rogne|coupe) {side} de {w} pixels",
  "voice.say.cropOffPercent":
    "Rogne {n} pour cent {side};(rogne|coupe|recadre|enlève|retire) {n} (pour cent|pourcent) {side};(rogne|coupe) {side} de {n} (pour cent|pourcent)",
  "voice.say.cropBox":
    "Applique le recadrage;(applique|valide|termine) le recadrage;recadre (la photo|l'image|le|la|ça|ici);recadre (à|sur) la sélection",
  "voice.say.resizePercent":
    "Redimensionne à {n} pour cent;(redimensionne|réduis|agrandis) (|la photo |l'image )à {n} (pour cent|pourcent)(| de sa taille| de la taille d'origine);change la taille (|de la photo |de l'image )à {n} (pour cent|pourcent)",
  "voice.say.resizeWide":
    "Redimensionne à {w} de large;(redimensionne|réduis|agrandis) (|la photo |l'image )à {w} (|pixels )de (large|largeur);change la taille (|de la photo |de l'image )à {w} (|pixels )de (large|largeur);(redimensionne|réduis|agrandis) (|la photo |l'image )à une largeur de {w} (|pixels)",
  "voice.say.resizeTall":
    "Redimensionne à {h} de haut;(redimensionne|réduis|agrandis) (|la photo |l'image )à {h} (|pixels )de (haut|hauteur);change la taille (|de la photo |de l'image )à {h} (|pixels )de (haut|hauteur);(redimensionne|réduis|agrandis) (|la photo |l'image )à une hauteur de {h} (|pixels)",
  "voice.say.resizeBoth":
    "Redimensionne en {w} par {h};(redimensionne|réduis|agrandis) (|la photo |l'image )(en|à) {w} (par|sur) {h} (|pixels);change la taille (|de la photo |de l'image )(en|à) {w} (par|sur) {h} (|pixels)",
  "voice.say.resizeItPercent":
    "Redimensionne ça à {n} pour cent;(redimensionne|réduis|agrandis) (le|la|ça|cela) à {n} (pour cent|pourcent)",
  "voice.say.resizeItWide":
    "Redimensionne ça à {w} de large;(redimensionne|réduis|agrandis) (le|la|ça|cela) à {w} (|pixels )de (large|largeur)",
  "voice.say.resizeItTall":
    "Redimensionne ça à {h} de haut;(redimensionne|réduis|agrandis) (le|la|ça|cela) à {h} (|pixels )de (haut|hauteur)",
  "voice.say.resizeItBoth":
    "Redimensionne ça en {w} par {h};(redimensionne|réduis|agrandis) (le|la|ça|cela) (en|à) {w} (par|sur) {h} (|pixels)",
  "voice.say.resizeHalf":
    "(réduis|redimensionne) (la photo|l'image) (de moitié|à la moitié);rends (la photo|l'image) deux fois plus petite",
  "voice.say.resizeDouble":
    "(agrandis|redimensionne) (la photo|l'image) au double;double (|la taille de )(la photo|l'image);rends (la photo|l'image) deux fois plus grande",
  "voice.say.shrinkBy": "(réduis|rétrécis) (la photo|l'image) de {n} (pour cent|pourcent)",
  "voice.say.enlargeBy": "agrandis (la photo|l'image) de {n} (pour cent|pourcent)",
  "voice.say.quality": "Qualité {n};(mets |règle |change |)(la |)qualité (d'exportation |de la photo |)(à |de |){n}",
  "voice.say.exportAs":
    "Exporte en {format};(exporte|enregistre|télécharge|sauvegarde|convertis) (|la photo |l'image |le |la )(en|au format|comme|sous) {format}",
  "voice.say.exportAsAt":
    "Exporte en {format} en qualité {n};(exporte|enregistre|télécharge|sauvegarde|convertis) (|la photo |l'image |le |la )(en|au format) {format} (en|avec|à) (une |la |)qualité (de |à |){n};(exporte|enregistre|télécharge|sauvegarde|convertis) (|la photo |l'image |le |la )(en|au format) {format} (à|avec) {n} pour cent(| de qualité)",
  "voice.say.exportAt":
    "Exporte en qualité {n};(exporte|enregistre|télécharge) (|la photo |l'image )(en|avec|à) (une |la |)qualité (de |à |){n};(exporte|enregistre|télécharge) (|la photo |l'image )(à|avec) {n} pour cent(| de qualité)",
  // The whole photo
  "voice.say.gray":
    "Mets la photo en noir et blanc;(|en )noir et blanc;(mets|passe|rends|convertis|change) (la photo|l'image|le|la) en noir et blanc;(|en )niveaux de gris;(la photo|l'image) en noir et blanc",
  "voice.say.auto": "Réglage automatique;(améliore|corrige) (la photo|l'image);amélioration automatique;réglages automatiques",
  "voice.say.preset":
    "Style {preset};(style|préréglage|filtre|effet|look) {preset};(applique|mets|utilise) (le |un |l'|)(style|préréglage|filtre|effet|look) {preset}",
  "voice.say.adjustUp": "Augmente {what} de {n};(augmente|monte) {what} (de |){n};(augmente|monte) de {n} {what}",
  "voice.say.adjustDown": "Réduis {what} de {n};(réduis|baisse|diminue) {what} (de |){n};(réduis|baisse|diminue) de {n} {what}",
  "voice.say.muchMore": "beaucoup plus de {what};augmente beaucoup {what};monte beaucoup {what}",
  "voice.say.littleMore": "un peu plus de {what};(augmente|monte) un peu {what};(augmente|monte) {what} un peu",
  "voice.say.more": "plus de {what};(augmente|monte) {what};ajoute (de |plus de ){what}",
  "voice.say.muchLess": "beaucoup moins de {what};réduis beaucoup {what};baisse beaucoup {what}",
  "voice.say.littleLess": "un peu moins de {what};(réduis|baisse|diminue) un peu {what};(réduis|baisse) {what} un peu",
  "voice.say.less": "moins de {what};(réduis|baisse|diminue) {what}",
  "voice.say.brighter":
    "plus clair;(|rends (la photo|l'image|le|la) )plus (clair|claire|lumineux|lumineuse);éclaircis (la photo|l'image|le|la)",
  "voice.say.muchBrighter":
    "beaucoup plus clair;(|rends (la photo|l'image|le|la) )beaucoup plus (clair|claire|lumineux|lumineuse)",
  "voice.say.littleBrighter":
    "un peu plus clair;(|rends (la photo|l'image|le|la) )un peu plus (clair|claire|lumineux|lumineuse);éclaircis un peu (la photo|l'image)",
  "voice.say.darker":
    "plus sombre;(|rends (la photo|l'image|le|la) )plus (sombre|foncé|foncée);assombris (la photo|l'image|le|la)",
  "voice.say.muchDarker": "beaucoup plus sombre;(|rends (la photo|l'image|le|la) )beaucoup plus (sombre|foncé|foncée)",
  "voice.say.littleDarker":
    "un peu plus sombre;(|rends (la photo|l'image|le|la) )un peu plus (sombre|foncé|foncée);assombris un peu (la photo|l'image)",
  "voice.say.sharper": "plus net;(|rends (la photo|l'image|le|la) )plus (net|nette);accentue la netteté",
  "voice.say.blurrier": "plus flou;(|rends (la photo|l'image|le|la) )plus (flou|floue);floute (la photo|l'image)",
  "voice.say.liftShadows": "éclaircis les ombres;débouche les ombres;déboucher les ombres",
  "voice.say.deepenShadows": "assombris les ombres",
  "voice.say.liftHighlights": "éclaircis les (|hautes )lumières",
  "voice.say.recoverHighlights": "récupère les (|hautes )lumières;assombris les (|hautes )lumières",
  // Shapes and text already there
  "voice.say.deleteAll": "Supprime tout;(supprime|efface|enlève|retire) tout;tout (supprime|efface|enlève|retire)",
  "voice.say.deselect": "Désélectionne;désélectionne (le|la|tout);(enlève|annule) la sélection",
  "voice.say.delete": "Supprime {target};(supprime|efface|enlève|retire) {target}",
  "voice.say.duplicate": "Duplique {target};(duplique|copie|clone) {target};fais (une |)copie de {target}",
  "voice.say.makeCopy": "fais une copie;fais en une copie",
  "voice.say.moveBy":
    "Déplace {target} {direction} de {n} pixels;(déplace|bouge|pousse) {target} (de |){n} pixels {direction};(déplace|bouge|pousse) {target} {direction} (de |){n} pixels",
  "voice.say.moveUpBy": "monte {target} de {n} pixels",
  "voice.say.moveDownBy": "(descends|baisse) {target} de {n} pixels",
  "voice.say.move": "Déplace {target} {direction};(déplace|bouge|pousse) {target} (un peu |){direction}",
  "voice.say.place": "Mets {target} {cell};(mets|place|pose|déplace|bouge) {target} (|dans ){cell}",
  "voice.say.center": "centre {target}",
  "voice.say.muchBigger":
    "Agrandis beaucoup {target};(rends|fais) {target} (beaucoup plus|deux fois plus) (grand|grande|grands|grandes|gros|grosse)",
  "voice.say.bigger": "Agrandis {target};(rends|fais) {target} (un peu |)plus (grand|grande|grands|grandes|gros|grosse);agrandis {target} un peu",
  "voice.say.muchSmaller":
    "Rétrécis beaucoup {target};(rends|fais) {target} (beaucoup plus|deux fois plus) (petit|petite|petits|petites)",
  "voice.say.smaller":
    "Rétrécis {target};(rends|fais) {target} (un peu |)plus (petit|petite|petits|petites);(rétrécis|réduis) {target};(rétrécis|réduis) {target} un peu",
  "voice.say.fill": "Remplis {target} de {color};remplis {target} (de |en |avec |avec du |){color}",
  "voice.say.recolor":
    "Mets {target} en {color};(mets|rends|peins|colorie|colore|passe|fais|change) {target} (|en |de ){color};change la couleur de {target} en {color};{target} en {color}",
  "voice.say.recolorIt": "change la couleur en {color};(change|mets) la couleur en {color}",
  "voice.say.muchThicker": "Épaissis beaucoup {target};rends {target} beaucoup plus (épais|épaisse)",
  "voice.say.thicker": "Épaissis {target};rends {target} plus (épais|épaisse|épaisses)",
  "voice.say.muchThinner": "Affine beaucoup {target};rends {target} beaucoup plus (fin|fine)",
  "voice.say.thinner": "Affine {target};rends {target} plus (fin|fine|fins|fines)",
  "voice.say.outlineColor":
    "Entoure {target} en {color};entoure {target} (de|en) {color};(mets|fais|ajoute) {target} un (contour|bord) {color};(mets|ajoute) un (contour|bord) {color} (à|sur|autour de) {target}",
  "voice.say.outline":
    "Entoure {target};(mets|fais|ajoute) {target} un (contour|bord);(mets|ajoute) un (contour|bord) (à|sur|autour de) {target}",
  "voice.say.outlineOff":
    "Laisse {target} sans contour;laisse {target} sans (contour|bord);(enlève|supprime|retire) le (contour|bord) de {target};enlève {target} le (contour|bord)",
  "voice.say.outlineIt": "(mets|ajoute) un (contour|bord)",
  "voice.say.outlineOffIt": "(enlève|supprime|retire) le (contour|bord);sans contour",
  "voice.say.hollow":
    "Vide {target};(rends|laisse|fais) {target} (creux|creuse|vide|sans remplissage);(enlève|supprime|retire) le remplissage de {target}",
  "voice.say.tiltLeft":
    "Incline {target} de {n} degrés à gauche;(incline|tourne|pivote|fais pivoter) {target} (de |){n} (|degrés )(à|vers la) gauche",
  "voice.say.tilt": "Incline {target} de {n} degrés;incline {target} (de |){n} (|degrés|degrés à droite)",
  "voice.say.turn":
    "tourne {target} de {n} degrés;(tourne|pivote|fais pivoter|fais tourner) {target} (de |){n} (|degrés|degrés à droite)",
  "voice.say.upsideDown": "mets {target} à l'envers;(mets|retourne|tourne) {target} (à l'envers|la tête en bas)",
  "voice.say.front":
    "Amène {target} au premier plan;(amène|mets|envoie|passe) {target} (au premier plan|tout devant|devant tout)",
  "voice.say.back":
    "Envoie {target} à l'arrière plan;(envoie|mets|passe) {target} (à l'arrière plan|tout derrière|derrière tout|au fond)",
  "voice.say.forward": "Avance {target};(avance|avancer|avancez) {target};(amène|mets) {target} (devant|vers l'avant)",
  "voice.say.backward": "Recule {target};(recule|reculer|reculez) {target};(envoie|mets) {target} (derrière|vers l'arrière)",
  "voice.say.select": "Sélectionne {target};(sélectionne|choisis) {target}",
  // The help sheet's examples, spelled as people write them. The English is the
  // tables' own (CANVAS_PATTERNS and the rest).
  "voice.help.draw": "dessine un cercle;dessine une forme",
  "voice.help.drawMore": "dessine une grande étoile rouge en haut à gauche",
  "voice.help.arrow": "dessine une flèche vers la droite",
  "voice.help.drawOutline": "dessine un cercle vide",
  "voice.help.write": "écris bonjour tout le monde",
  "voice.help.recolor": "mets-le en bleu;mets le cercle en bleu",
  "voice.help.outline": "mets-lui un contour bleu;rends-le plus épais",
  "voice.help.fill": "remplis-le de vert;laisse-le sans remplissage",
  "voice.help.scale": "rends-le plus grand;rends-le beaucoup plus petit",
  "voice.help.turn": "incline-le de 15 degrés;tourne la flèche de 45 degrés",
  "voice.help.move": "déplace-le vers la gauche;déplace-le de 50 pixels vers le haut",
  "voice.help.place": "mets-le en bas à droite;centre-le",
  "voice.help.order": "mets-le au premier plan;mets-le à l'arrière-plan",
  "voice.help.duplicate": "duplique-le",
  "voice.help.select": "sélectionne le cercle;désélectionne",
  "voice.help.all": "mets tous les cercles en rouge;supprime tout",
  "voice.help.join": "dessine un cercle et mets-le en rouge;rends-le rouge et plus grand",
  "voice.help.delete": "supprime-le;supprime la flèche",
  "voice.help.brighter": "plus clair;un peu plus sombre",
  "voice.help.more": "plus de contraste;moins de couleur",
  "voice.help.by": "augmente la luminosité de 20;monte le contraste de 10",
  "voice.help.tones": "éclaircis les ombres;récupère les hautes lumières",
  "voice.help.sharpen": "rends la photo plus nette;floute la photo",
  "voice.help.gray": "mets-la en noir et blanc",
  "voice.help.auto": "corrige la photo;réglage automatique",
  "voice.help.preset": "style vif;applique le préréglage noir",
  "voice.help.cropShape": "recadre en carré;recadre en 16 sur 9",
  "voice.help.cropFrom": "recadre en carré en haut",
  "voice.help.cropOff": "rogne 100 pixels à gauche;rogne 5 pour cent de chaque côté",
  "voice.help.cropBox": "applique le recadrage",
  "voice.help.resizeSide": "redimensionne à 1920 de large;redimensionne à 1080 de haut",
  "voice.help.resizeBy": "redimensionne à 50 pour cent;réduis la photo de moitié",
  "voice.help.sizeJoin": "recadre en carré et redimensionne à 1080 de large",
  "voice.help.exportAfter": "recadre en carré et exporte en WebP",
  "voice.help.quality": "qualité 80",
  "voice.help.exportAs": "exporte en WebP;exporte en JPEG à 80 pour cent de qualité",
  "voice.help.layerAdd": "ajoute un calque;duplique ce calque",
  "voice.help.layerHide": "masque ce calque;affiche tous les calques",
  "voice.help.layerOpacity": "opacité du calque 50 pour cent",
  "voice.help.layerPick": "sélectionne le calque du dessous;sélectionne le premier calque",
  "voice.help.layerMove": "monte ce calque;fusionne vers le bas",
  "voice.help.layerDelete": "supprime ce calque",
  "voice.help.zoom": "zoom à 150",
  "voice.help.zoomHome": "zoom à 100",
  "voice.help.rotateLeft": "pivote à gauche",
  "voice.help.rotate": "pivote de 90 degrés",
  "voice.help.brushSize": "taille du pinceau 20",
  "voice.help.opacity": "opacité 50 pour cent",
  "voice.help.hardness": "dureté 80",
  "voice.help.eraserSize": "taille de la gomme 30",
  "voice.help.eraserOpacity": "opacité de la gomme 50",
  "voice.help.eraserHardness": "dureté de la gomme 70",
  "voice.help.brushColor": "couleur du pinceau bleu",
} as const satisfies Record<keyof typeof source, string>;
