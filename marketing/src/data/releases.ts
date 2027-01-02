// The release log — the source of truth for the Trail Log page.
//
// Hand-maintained: every release cut adds an entry at the TOP (newest first).
// The month segments, the per-month achievement cards and the release counts on
// /trail-log are all derived from this array at runtime, so they cannot drift
// out of sync with it.
//
// The commit squares beside each month come from commits.ts, which is
// GENERATED — see scripts/gen-trail-data.mjs. Do not hand-edit that one.

export type Tag = "feature" | "perf" | "fix" | "rust" | "ui" | "infra" | "mock";

interface Entry {
  tag: Tag;
  text: string;
}

/** How to reach a release's change in the editor, shown under its headline
 *  and above the detailed entries. Optional, and only written where the path
 *  can be checked against the released editor: an empty field is better than
 *  a guessed menu name. */
export interface TryIt {
  /** Where to go in the editor, menu names as the editor prints them. */
  path: string;
  /** What it does not do yet, or when it does not apply. */
  limit?: string;
}

export interface Release {
  version: string;
  date: string;
  headline: string;
  tryIt?: TryIt;
  entries: Entry[];
}

export const RELEASES: Release[] = [
  {
    version: "v10.18",
    date: "2027-01-02",
    headline: "Export shows you four qualities side by side and saves a photo at several sizes for a web page, and the status bar says which project file a photo is saved in.",
    tryIt: {
      path: "Press Alt+E, stay on Selected image, pick WebP, then press Compare qualities…",
      limit: "For JPEG, WebP and AVIF, with no recipe picked and Limit file size off.",
    },
    entries: [
      { tag: "feature", text: "Compare qualities: in Export, see the same detail at quality 50, 70, 80 and 90 side by side, each with its real file size. Download saves the very file you picked." },
      { tag: "feature", text: "Responsive set: save one photo at up to four widths, as WebP, AVIF and JPEG, in one ZIP for a web page. An HTML example is optional, and nothing is enlarged." },
      { tag: "feature", text: "Resize & Compress has a grid where there's room: one click sets scale and quality together. Nothing is saved until Apply." },
      { tag: "feature", text: "The status bar names the project file a photo is saved in, and says when your edits aren't in it yet." },
      { tag: "feature", text: "Ctrl+S asks before it writes over a project file that changed somewhere else, such as in another tab or a synced folder: replace it, save a copy, or cancel. Chrome and Edge." },
      { tag: "feature", text: "Recent projects lists the last 10 project files you saved or opened, on the start screen, in Settings and in the command palette. One click opens a file again, even after its photo is deleted. Chrome and Edge." },
      { tag: "fix", text: "A file you open keeps its own size: an icon or a logo with clear margins exports at the size it was saved at, not trimmed to what's drawn. A pasted picture is still trimmed. For a photo already in your gallery, open the original file again." },
      { tag: "fix", text: "An edit made just before you reload the page is kept, on photos with several layers too." },
      { tag: "fix", text: "Escape closes only the Compare window, not Export behind it." },
      { tag: "fix", text: "The gallery's Inbox button is as tall as its neighbors when the row shrinks to icons." },
      { tag: "ui", text: "Naji in the Snow, a 15-layer winter scene, replaces the Christmas nativity in the website's layered-file viewers. Explore a sample project in Settings opens it too, 4 MB instead of 12." },
      { tag: "fix", text: "The website says that Photoshop files open and save in the editor. They have since v10.3; the site still called it being built." },
    ],
  },
  {
    version: "v10.17",
    date: "2026-12-31",
    headline: "An edit made just before you switch photos is kept when you come back, and the gallery's Full screen button fits its row and is off when you are signed out.",
    entries: [
      { tag: "fix", text: "An edit made just before switching to another photo is no longer lost when you come back. It could happen to a photo you had edited and reopened earlier." },
      { tag: "fix", text: "The gallery's Full screen button is as tall as its neighbors, and is off when you are signed out instead of opening sign-in." },
      { tag: "infra", text: "A cloud save, a share link and Send to phone were tried signed in on the live editor, and all three work." },
    ],
  },
  {
    version: "v10.16",
    date: "2026-12-31",
    headline: "An opened project saves back into its own file, even after a reload; the online edit backup leaves your undo steps out; and the editor, the site and voice were checked in all four languages.",
    tryIt: {
      path: "Press Ctrl+O and open an .ihorse project, change something, then press Ctrl+S. It is saved in the file you opened.",
      limit: "Chrome and Edge only; other browsers download a copy. The browser asks for permission the first time, and again after a reload.",
    },
    entries: [
      { tag: "feature", text: "In Chrome and Edge, a project opened with Ctrl+O, or dropped on the window, saves back into its own file. A reload remembers which file it was." },
      { tag: "feature", text: "The online edit backup leaves your undo steps out, so the picture from before a blur or an erase stays in your browser. A backup made before this keeps its steps until you back that photo up again or delete it." },
      { tag: "feature", text: "Send a correction: in the editor and on every Spanish and French page, a link opens Contact with the page and its words filled in. Nothing is sent until you press Send." },
      { tag: "fix", text: "The Perspective panel's status line wraps instead of being cut off, in every language." },
      { tag: "fix", text: "The emoji picker's search box and group names are in Spanish and French, and a wrong address on the site gets its 404 page in the right language with scripts off too." },
      { tag: "infra", text: "The editor, all 160 pages and 901 voice phrases were checked in US and British English, Spanish and French. No native speaker has read the translations yet." },
    ],
  },
  {
    version: "v10.15",
    date: "2026-12-30",
    headline: "Voice hears more ways to say each command, in every language; sign-in and the last English corners are translated; the storage quota counts every byte again; and Settings says what the edit backup really holds.",
    tryIt: {
      path: "Click Voice or press Alt+M and say “draw a big red star in the top left”. The bubble shows what it heard, then what it will do.",
      limit: "The Spanish and French commands are machine-made and no native speaker has checked them yet. Tested with a stand-in recognizer, not a real one.",
    },
    entries: [
      { tag: "feature", text: "Voice checks itself against 901 phrases people say, in US and British English, Spanish and French, and misses none of them. When it hears two different commands, it offers both and runs neither." },
      { tag: "feature", text: "The voice bubble shows the words, then what they will do. Changing the app's language with the mic on listens again in the new language." },
      { tag: "feature", text: "Sign-in follows the app's language, and so do sizes, decimals and key names: Mayús, Maj, Intro, Entrée." },
      { tag: "feature", text: "The Design System page is in four languages, so every page on the site is, and each page's share picture has its title in its own language." },
      { tag: "fix", text: "The storage quota counts the bytes you really store again, and a file you already hold is never charged twice." },
      { tag: "fix", text: "A file is deleted only with the last edit, share or transfer that uses it." },
      { tag: "fix", text: "Settings and the privacy policy say what the edit backup holds. A save that waited for the upload limit reads “Everything in your browser” again before it uploads." },
      { tag: "ui", text: "The Spanish and French blog posts say the point plainly, and the British pages say Homesense, B&Q and sofa." },
      { tag: "ui", text: "The Create tile shows a palette, and the homepage has winter stickers." },
    ],
  },
  {
    version: "v10.14",
    date: "2026-12-30",
    headline: "Voice understands Spanish and French (Beta), and can crop, resize and open Export; Ctrl+S saves a project into its own file; the blog comes in four languages; and the top bar keeps its button groups at every width.",
    tryIt: {
      path: "Click Voice or press Alt+M and say “crop to a square and export as WebP”. For Spanish or French, pick it in Settings › General › Language first, then Apply.",
      limit: "Export opens with the format picked; you press Download. The Spanish and French commands are machine-made and no native speaker has checked them yet.",
    },
    entries: [
      { tag: "feature", text: "Voice commands (Beta) understand Spanish and French when the app is in that language. English commands work in every language." },
      { tag: "feature", text: "Voice can crop, resize and set the quality: “crop to 16 by 9”, “resize to 1920 wide”, “quality 80”. It asks when a size could mean wide or tall." },
      { tag: "feature", text: "Voice opens Export with a format picked, alone or after an edit: “make it brighter and export it”. Nothing downloads until you press the button." },
      { tag: "feature", text: "In Chrome and Edge, Ctrl+S saves an .ihorse project into the file you picked, and Save Project As… (Ctrl+Shift+S) asks for a new one. Other browsers download, as before." },
      { tag: "feature", text: "The installed app can open .ihorse files from the desktop, and Ctrl+S saves back into the file you opened." },
      { tag: "feature", text: "The six blog posts can be read in Spanish, French and British spelling. The recordings are still in English, and the Spanish and French pages say so." },
      { tag: "fix", text: "The Crop panel's ratios crop the photo, not the border around it. 1:1 on a 1200 × 800 photo is 800 × 800 now." },
      { tag: "fix", text: "Voice: when a delete asks first, a “no” in anything the browser heard cancels it, even if it also heard “yes”." },
      { tag: "fix", text: "Time Machine (Beta): when taking a branch would drop your oldest undo steps, it says how many and asks first." },
      { tag: "fix", text: "The canvas menu shrinks to fit when the page is pinch-zoomed." },
      { tag: "fix", text: "The website's Architecture page says what the server can store when you are signed in. It used to say no pixels ever." },
      { tag: "ui", text: "The top bar always keeps its button groups. Windows up to 1275 px wide use compact mode, where Alt+T, Alt+G and Alt+R pick its tab." },
      { tag: "ui", text: "Trail Log dates read Dec-26-2026 in US English and 26-12-2026 in the other languages." },
      { tag: "infra", text: "The nightly dependency audit goes red only for a real vulnerability." },
    ],
  },
  {
    version: "v10.13",
    date: "2026-12-28",
    headline: "Spanish and French (Beta), 33 site pages in four languages, edit the photo by voice, and Image Horse can be installed.",
    tryIt: {
      path: "Settings › General › Language, then Apply. For voice, click Voice or press Alt+M and say “draw a red circle”, then “make it bigger”.",
      limit: "Spanish and French are machine translations no native speaker has checked yet. Voice hears English only. The installed app still needs a connection to start.",
    },
    entries: [
      { tag: "feature", text: "The whole editor is in Spanish and French, marked Beta, and Match browser picks them up. Settings says how to send a correction." },
      { tag: "feature", text: "33 of the website's 34 pages come in US English, British English, Spanish and French, with a language picker. Release notes and blog posts stay in English." },
      { tag: "feature", text: "Voice commands (Beta) edit the photo: draw a shape, write text, then change its color, size or place, adjust the photo, and work the layers. Each edit is one undo step." },
      { tag: "feature", text: "Image Horse can be installed from Chrome or Edge as an app with its own window and icon. It offers once, quietly, and Settings › General has an Install row." },
      { tag: "fix", text: "A shape or text box still open when you change photo is kept on its own photo, instead of following you to the next one." },
      { tag: "fix", text: "Two AI edits in a row on one photo are both saved. The second used to wait until your next edit or until you changed photo." },
      { tag: "fix", text: "Compress in the gallery saves the photo as you edited it. It used to go back to the original upload." },
      { tag: "fix", text: "Image weight in Resize & Compress is the size Apply saves. The format you pick for export has its own line." },
      { tag: "fix", text: "An empty canvas exports at the size you gave it, without a border added." },
      { tag: "fix", text: "On the website, a page opened from the Ctrl K search stays in your language instead of coming up in English." },
      { tag: "fix", text: "Esc closes the voice bubble without throwing away the shape you're drawing." },
      { tag: "fix", text: "Time Machine (Beta): undo after a reload no longer lands one step off, and a restored branch keeps its older steps." },
      { tag: "ui", text: "Settings › Explore a sample project opens Gifts at the Manger, with 18 layers. It's a 12 MB download, fetched only when you ask for it." },
      { tag: "ui", text: "The website's tool pages show new screenshots of the editor." },
    ],
  },
  {
    version: "v10.12",
    date: "2026-12-24",
    headline: "Pick the app's language in Settings, step through the gallery with Previous and Next, and a photo added during start-up no longer wipes the saved gallery.",
    tryIt: {
      path: "Settings › General › Language, then Apply. For the arrows, open two photos or more on a desktop-sized window.",
      limit: "English (US) and English (UK) only so far, and the tool panels are still English.",
    },
    entries: [
      { tag: "feature", text: "Settings › General has a Language setting: Match browser, English (US) or English (UK). The top bar, Settings, the main dialogs and the messages follow it, and it syncs to your other devices when you're signed in." },
      { tag: "ui", text: "The desktop Gallery always shows Previous and Next photo buttons when you have two photos or more, in a spot that stays put as you step. The full-screen button moves to the far right." },
      { tag: "fix", text: "A photo imported while the app was still starting up could replace the saved gallery, so the last session's photos were gone after a reload. They stay now." },
    ],
  },
  {
    version: "v10.11",
    date: "2026-12-23",
    headline: "Review opens with the sections you choose in Settings, History, Reselect and Layers to start, and they fill the panel.",
    tryIt: {
      path: "Settings › General › Review: drag a badge into the field, drag to reorder, then Apply.",
      limit: "Three at most. Sections you add or close in the panel itself last for the session.",
    },
    entries: [
      { tag: "feature", text: "Review opens with History, Reselect and Layers instead of nothing, and Settings › General › Review lets you pick your own: drag up to three badges into a field, put them in order, and remove one with its ×. It works from the keyboard, and follows you to your other devices when you're signed in." },
      { tag: "ui", text: "Open sections fill the Review panel evenly, all of it, halves or thirds, with no empty band at the bottom. A long list scrolls inside its share." },
      { tag: "fix", text: "The messages in an empty Reselect or Combine section wrap instead of being cut off." },
    ],
  },
  {
    version: "v10.10",
    date: "2026-12-22",
    headline: "The Review panel is made of the sections you add, up to three, each closed with its own ×, and every tool has a new icon.",
    tryIt: {
      path: "Review › Add section, then pick Layers, History and Reselect. Add section stops at three until you close one with the × in its head.",
      limit: "The sections you open last for this session: a reload starts the panel empty.",
    },
    entries: [
      { tag: "feature", text: "Review starts empty. Add section opens a chooser of History, Reselect, Layers, Histogram and Combine that fits the room it has: labeled tiles, one row of icons when it's short, a list when it's narrow. Each section closes from its ×, and at most three are open, with nothing pushed out to make room." },
      { tag: "ui", text: "Every tool and sub-tool, all 48, has a new icon, and the Review chooser uses the same ones." },
      { tag: "ui", text: "History keeps its current step in view as the panel's sections change size." },
      { tag: "fix", text: "Enter and Escape inside the Review panel stay there: Escape in the chooser no longer drops a selection or closes Voice, and Enter or a click on a Review control no longer commits a shape, path or paste you were still placing." },
      { tag: "ui", text: "The Time Machine branch list works from the keyboard (arrows, Enter, Delete, Escape back to the canvas), and a screen reader names each branch and hears when one opens." },
      { tag: "fix", text: "The Layers, Guides and Recent Colors lists pass an accessibility check in light and dark: each row's buttons sit beside it rather than inside it, and inactive rows are no longer too faint to read. The layer rename box no longer runs under the row's buttons, and confirming a Japanese, Chinese or Korean word with Enter no longer ends the rename." },
    ],
  },
  {
    version: "v10.9",
    date: "2026-12-21",
    headline: "The home page's .ihorse tab opens the nativity as a project, and every tab there switches the scene to its own format.",
    entries: [
      { tag: "fix", text: "The .ihorse tab on the home page opens Gifts at the Manger as a project, with its 18 layers, instead of hiding the picture behind a note. The .ora and .psd tabs open the same scene in their formats." },
      { tag: "ui", text: "The home page's panel opens a .ihorse you drop on it, as well as a .psd or .ora. A file you opened yourself stays put when you change tabs." },
    ],
  },
  {
    version: "v10.8",
    date: "2026-12-21",
    headline: "Every layered-file viewer on the site opens Gifts at the Manger, the 15-layer nativity from the home page.",
    entries: [
      { tag: "ui", text: "The .ora pages and the PSD viewer open the nativity from the home page instead of a sunset drawn in the tab: the .psd itself on the PSD viewer, and a .ora the editor exported from it everywhere else." },
      { tag: "ui", text: "The .ihorse page's sample is the same scene saved as a project: its 15 layers, a warm tone masked over the stable's side, text, an arrow, two numbered pins and a hidden layer." },
      { tag: "perf", text: "The samples are 9 to 16 MB, so the viewers fetch them only after the page has finished loading: the page itself loads just as fast as with no sample at all." },
      { tag: "ui", text: "Whoever scrolls to a viewer sees its loading bar fill once, over 3 seconds, even when the sample arrived long before. A file you open yourself skips it." },
      { tag: "infra", text: "pnpm sample:ihorse nativity has the editor itself open the .psd, export the .ora and save the project, so every sample is exactly what Image Horse writes." },
    ],
  },
  {
    version: "v10.7",
    date: "2026-12-21",
    headline: "Time Machine branches come back after a reload (Beta), the full-screen Gallery is where you choose, inspect and export photos, and the Review panel gives each open section the room it needs.",
    tryIt: {
      path: "Settings › Beta › Keep the steps you undo. Undo a step, make a different edit, then reload: the branch is still in the Time Machine list under History.",
      limit: "Off by default. On large photos there is often no room in the undo budget to keep a branch, and a branch that can't be rebuilt is left out.",
    },
    entries: [
      { tag: "feature", text: "Time Machine branches are saved with the photo. With Keep the steps you undo on, a branch comes back after a reload or a switch to another photo, from the local save, the op log or the cloud copy alone, and clicking it still takes you back." },
      { tag: "feature", text: "The gallery's Full Screen is where photos are chosen, inspected and exported: tick them in a grid of small, medium or large previews, zoom to 100% and pan, browse just the ticked ones, and Export (N) them." },
      { tag: "fix", text: "A single-photo Export always exports the photo it names. After a load that failed it opens that photo first, and a switch while Export is open closes it instead of exporting the wrong one." },
      { tag: "ui", text: "The Review panel shares its height by what each open section needs: every section keeps room for a couple of rows, a long History no longer squeezes Layers, and when space runs out the panel scrolls." },
      { tag: "fix", text: "A Smart Brush stroke painted near text is never replayed over a fallback font: if the text's face hasn't loaded, the saved edit opens instead of the op log." },
      { tag: "rust", text: "Restoring a branch step costs about half the photo's size in memory, down from almost twice, and the op log is left exactly as it was while the saved steps are rebuilt over it." },
    ],
  },
  {
    version: "v10.6",
    date: "2026-12-20",
    headline: "The last of a quick run of edits is always saved, Export downloads the photos you ticked, and Resize & Compress sizes and weighs the picture, not the page behind it.",
    tryIt: {
      path: "Tick two or more photos in the Gallery, then Export (or Alt+E): it opens on Selected images and downloads them as a ZIP.",
      limit: "Under N KB is for one file: it isn't offered for a ZIP. While Batch is open a tick is an Exception, so Export ignores ticks there.",
    },
    entries: [
      { tag: "fix", text: "A quick run of edits after a save (a look, another look, Undo, Undo, a third look) could leave the first look saved: a reload or a switch to another photo brought it back instead of the last. The app now follows every edit, undo and redo, so the last one is what's kept, with History forks on or off." },
      { tag: "feature", text: "Export follows the Gallery's ticks: with two or more photos ticked it opens on Selected images (3) and downloads a ZIP of exactly those, in any format or recipe. One ticked photo is opened and exported; every photo ticked is All images." },
      { tag: "fix", text: "Resize & Compress sizes and weighs the picture itself. A picture pasted on a new clear canvas read as the empty page around it (520 × 520 for a 311 × 452 picture), and its weight was measured stretched to that size." },
      { tag: "fix", text: "While Resize & Compress is open, the status bar's file size is the panel's Image weight, so one photo no longer shows 96 KB and 15 KB at once. It waits for the new photo's number after a switch instead of showing the last one's." },
      { tag: "fix", text: "A new canvas has no upload, so Than upload shows a dash instead of 11879%, and a JPEG with its background cut away is saved as WebP, so it stays see-through." },
    ],
  },
  {
    version: "v10.5",
    date: "2026-12-20",
    headline: "A Smart Brush stroke comes back after a reload exactly as it was painted, iPhone photos (HEIC) open as a Beta, and the Gallery fits a short window.",
    tryIt: {
      path: "Settings › Beta › Open iPhone photos (HEIC), then drop a .heic on the window or pick it in Browse Files.",
      limit: "Off by default. It hasn't yet been tried on a real iPhone photo, so Live Photos, 48 MP shots and HDR photos are untested, and Batch's watermark logo picker doesn't take a HEIC.",
    },
    entries: [
      { tag: "fix", text: "A Smart Brush stroke comes back after a reload exactly as it was painted, still held inside the edges it found, through undo and redo too. Before, a reload redrew it without that containment, and one Smart stroke stopped the photo's edit log from being kept at the next save." },
      { tag: "feature", text: "iPhone photos (.heic, .heif) open like any other photo, with their camera info, as a Beta in Settings › Beta. They save as WebP. Safari opens them itself; other browsers download a 2 MB decoder the first time, and never otherwise." },
      { tag: "ui", text: "The Gallery fits the space it has. Docked beside a narrow window, its actions shrink to one row of icons as the column gets shorter, so short windows show whole photos again: four at 1000 × 640, where there were none." },
      { tag: "ui", text: "In a window 700 px tall or less, the Gallery strip uses 80 px tiles and keeps its header on one row, leaving more of the photo above it." },
      { tag: "ui", text: "The Gallery's actions are grouped by what they do: select and compare, then Export and full screen, then Delete last, behind a rule and in red." },
      { tag: "fix", text: "In the docked Gallery, the Select menu opened off the top of the window, out of reach. It now opens downward across the column and scrolls inside itself when the column is short." },
      { tag: "fix", text: "imagehorse.app/design-system: the dark theme card is drawn in the editor's own dark colours, and switching between The editor and This site no longer jumps the page." },
    ],
  },
  {
    version: "v10.4",
    date: "2026-12-19",
    headline: "Remove leaves no static: a selection fills from the photo around it, coarse to fine, and a selected background turns white. The design system's full reference is back on imagehorse.app, with a PDF and a Figma file.",
    tryIt: {
      path: "Select an object or a background, for example with Select › Magic Wand, then press Remove in the Select panel. Create › Magic Eraser paints the same fill.",
      limit: "A selection that covers most of the photo's edge counts as the background and turns white; Delete is the way to make it see-through.",
    },
    entries: [
      { tag: "fix", text: "Remove no longer fills a selection with static. The fill is built coarse to fine from the photo around it, so it carries on skies, gradients and textures, and in an opaque photo it is opaque instead of partly see-through." },
      { tag: "feature", text: "Removing a whole background, a selection that covers most of the photo's edge, turns it white in one undo step instead of copying the subject into it. Delete still makes it see-through, and Remove's tooltip says so." },
      { tag: "perf", text: "Remove is faster too: filling a 1000 × 1000 px hole in a 12 MP photo went from about 11 seconds to under 4." },
      { tag: "ui", text: "The Select panel's button reads Apply refine and shows only while something is selected. In its place it says that Delete, Cut and Remove happen right away, with no Apply." },
      { tag: "fix", text: "Batch › Resize & Compress's Size box, and Crop's Output width, hold a four-digit width and its unit instead of scrolling." },
      { tag: "feature", text: "imagehorse.app/design-system has its full reference again. The editor tab covers tokens, the type scale, the component catalog, states, panel anatomy, every panel family (Enhance, Select, Create, Edit and Batch), the top bar, accessibility, and the sources with their known gaps. The site tab covers its type scale, layout and corners, motion, and classes and access." },
      { tag: "feature", text: "The design system downloads as a PDF with both tabs, and a Figma file holds both as frames. Both are in the page's Take it with you box, next to the doc each tab comes from." },
      { tag: "ui", text: "The Architecture and Design System pages open the same way: their choices sit two across under the headline, with a Take it with you box beside them. On the Architecture page that box carries the .mermaid file, the PDF and the architecture doc." },
      { tag: "fix", text: "A link straight to a section of the design system's site tab, such as #m-motion, opens that tab and scrolls to the section." },
    ],
  },
  {
    version: "v10.3",
    date: "2026-12-18",
    headline: "Photoshop files open and save without a plugin, with their layer masks and Color Overlays. A .ora keeps them too, and a reload or a photo switch no longer loses them.",
    tryIt: {
      path: "Drop a .psd or .psb on the window, or pick it in Browse Files or New. To save one, Export (Alt+E) › PSD. Settings › Import / Export › Photoshop (.psd) has both.",
      limit: "32-bit and CMYK files are refused, with what to do instead; 16-bit opens as 8-bit. Blend modes, layer styles other than one Color Overlay, clipping and adjustments aren't kept: the toast names them and offers Photoshop's own picture instead.",
    },
    entries: [
      { tag: "feature", text: "Photoshop files are built in, no plugin needed: a .psd opens from a drop, Browse Files, the New dialog, Settings › Import / Export and the command palette, and the Export dialog's PSD tile saves one. The old PSD plugin's row says it can be removed." },
      { tag: "feature", text: "A PSD keeps each layer's mask and a Color Overlay, both when it opens and when you export it. 16-bit files open as 8-bit with a note, and .psb files open within the same limits: 16,384 px a side and 500 layers." },
      { tag: "feature", text: "When a PSD uses something the editor doesn't draw, such as a blend mode, a layer style, clipping or an adjustment, the toast names it and offers the file's own merged picture as a one-layer photo." },
      { tag: "perf", text: "Photoshop files are read and written in a background worker, so a large file no longer holds up the page while it opens or saves." },
      { tag: "feature", text: "A .ora keeps its masks and Color Overlays, other editors show its layers the way Image Horse does, and a .ora dropped on the window opens instead of being refused. Layers another editor saved off the canvas edge come in where they were." },
      { tag: "fix", text: "Saving a PSD or a .ora no longer flattens the text and shapes of the photo you have open: its undo and redo stay as they were." },
      { tag: "fix", text: "Layer masks and Color Overlays survive a reload, a switch to another photo and back, and every undo step. Before, they lasted only while the photo stayed open." },
      { tag: "fix", text: "A layered file (PSD, .ora, .ihorse or a plugin format) keeps its layers when you pick another photo while it is still opening." },
      { tag: "fix", text: "File sizes count KB and MB as 1,000 and 1,000,000 everywhere, as Export already did: Batch's Under (KB) box, File savings, the status bar, the gallery, Image info and Select by size now agree with it." },
      { tag: "ui", text: "When the top bar is too narrow for its labels but has room to spare, it keeps its button groups with icons only, instead of spreading its icons across the bar." },
      { tag: "ui", text: "Below 1040 px with both side panels docked, your account button moves into Settings instead of running past the edge of the top bar." },
      { tag: "infra", text: "The Image Horse MCP connection asks for your profile only, and no longer for your email address." },
      { tag: "feature", text: "imagehorse.app is rebuilt from a new design: a header with Tools and Learn menus and ⌘K search, and new pages for cropping, resizing, offline editing, a Photopea alternative and a site map." },
      { tag: "feature", text: "imagehorse.app/psd-viewer opens a Photoshop file in your browser, and the home page's layered-file panel opens a real 15-layer PSD. Nothing is uploaded." },
      { tag: "perf", text: "The site's images are WebP now, and about a quarter smaller in all: 3,335 KB down to about 2,490 KB." },
    ],
  },
  {
    version: "v10.2",
    date: "2026-12-15",
    headline: "A .ihorse project opens and saves from everywhere a photo goes, and imagehorse.app/ihorse opens one in your browser to look inside.",
    tryIt: {
      path: "Settings › Import / Export › Explore a sample project, then Export (Alt+E) › IHORSE › Save Project. Drop the file back on the window to open it.",
      limit: "Save Project is for the selected image; the IHORSE tile is left out under All images. There is no File menu: the Export dialog and the command palette stand in for it.",
    },
    entries: [
      { tag: "feature", text: "A .ihorse project opens from a drop on the window, Browse Files and the New dialog, as a new photo with its layers, masks, color overlays and editable text and shapes. Images in the same drop are added as before, and a toast names what the project holds." },
      { tag: "feature", text: "Save Project is in the Export dialog, as the IHORSE tile at the head of the layered formats (IHORSE, ORA, PSD), and the command palette has Save Project (.ihorse) and Open Project (.ihorse)…." },
      { tag: "feature", text: "Settings › Import / Export › Explore a sample project opens a project made by the app itself: a landscape, a masked warm-tone layer, a notes layer with text, an arrow and pins, and a hidden layer." },
      { tag: "feature", text: "imagehorse.app/ihorse explains the project file and opens the sample, or any .ihorse you drop on it, in the page: each layer with its visibility and opacity, each mask on its own, a chip per text, arrow and pin, and a list of what the file keeps that the picture doesn't show. Nothing is uploaded, and you can save the current view as a PNG." },
      { tag: "feature", text: "A new blog post, “Save the work, not just the picture.”, on what a .ihorse holds, why it has no undo history, and how the round trip is tested." },
      { tag: "fix", text: "A project opened into a full gallery is refused, and the photo on screen stays as it was instead of being overwritten." },
      { tag: "fix", text: "Seven releases on the Trail Log and in the changelog were a day off; every release is now dated by its tag's day in Eastern time." },
    ],
  },
  {
    version: "v10.1",
    date: "2026-12-15",
    headline: "Export can keep a photo under a file size you type, show you that file beside your edit, and save its settings as a recipe. A photo can be saved as a project with its text and shapes still editable.",
    tryIt: {
      path: "Export (Alt+E) › Selected image: switch on Limit file size, type a size under Under, then press Compare…. Pick a Recipe, or its pencil to edit one.",
      limit: "Limit file size is for one photo in JPEG, WebP, AVIF or PNG with no recipe picked. A recipe can't hold a size limit yet.",
    },
    entries: [
      { tag: "feature", text: "Limit file size in Export: type Under 150 KB and Export keeps the highest quality whose final file, camera info included, fits. It says what it measured, such as 147 KB · WebP · Quality 63, then the exact bytes, and Download writes that same file. A file that can't fit says so, keeps Download off and offers Resize…. Here 1 KB is 1,000 bytes, as an upload form counts it." },
      { tag: "feature", text: "Compare… puts the measured file next to the image it came from. Show switches between Split, Edited, Export and Difference, Zoom between Fit and 100%, and the divider moves by mouse, touch or the arrow keys. Difference amplifies the change ×8 for the part you can see and says how many pixels changed." },
      { tag: "feature", text: "The Recipe list opens with Article image, Product photo and Social card, plus Web 1600 and Email small. None of them crops: each keeps the photo's shape. Before anything is written it lists what the recipe changes, such as Format JPEG → WebP and Size 4000×3000 → 1200×900. The pencil edits a saved recipe in place or saves an example as your own copy. A recipe holds settings only, never a photo or a thumbnail, and for an exact size you save your own with Exact." },
      { tag: "feature", text: "Save project and Open project in Settings › Import / Export: a .ihorse file keeps every layer, mask and color overlay, and its text, shapes, arrows and pins open again still editable, on this device or another. It also keeps hidden layers and what is under a mask, and Settings says so before you share it. The undo history isn't saved." },
      { tag: "feature", text: "Batch › Resize & Compress ends with File savings: 12 images · 8.4 MiB → 2.1 MiB · 75% smaller, the sum of the rows it wrote, with failed and skipped photos counted apart. Stop after this photo ends a run between photos; what was done stays done and the summary says where it stopped." },
      { tag: "ui", text: "Batch sizes are labeled KiB and MiB (1,024 bytes), and Export's limit is labeled KB (1,000 bytes), each next to its own box." },
      { tag: "ui", text: "Every release on the Trail Log has its own link, such as /trail-log#v9.50, that opens its month and page and moves to it." },
      { tag: "fix", text: "The privacy policy says how long a phone pairing record can last: 5 minutes if no phone joins, 30 minutes after one joins, so 35 minutes at most, not 30." },
    ],
  },
  {
    version: "v10.0",
    date: "2026-12-13",
    headline: "On a laptop, every slider sits on one line with its name and its number, the way Adjustments and Levels always did.",
    tryIt: {
      path: "Open Tools and pick any tool with sliders, such as Resize & Compress, Magic Wand, Text or Shapes, in a window that isn't tall.",
      limit: "A tall window still puts each slider under its name, with its quick values over it.",
    },
    entries: [
      { tag: "ui", text: "In a window that isn't tall, like a laptop's, every slider in the Tools card is one line: its name, the changed-on-this-photo dot, the slider, the reset arrow and the drag-or-type number. Resize & Compress, the Magic Wand, the brushes, Text, Shapes, Emoji, Stamps, Canvas Size and the rest used to drop the slider onto a line of its own. Room is kept for the dot and the reset arrow, so the slider never moves when they appear. A tall window still puts each slider under its name with its quick values over it." },
      { tag: "ui", text: "Smart Brush's Edge strength and Shapes' Corner Radius follow the same rule. On one line Corner Radius keeps its short name, the corner you're editing is named under it, and the corner tiles open under the row." },
      { tag: "infra", text: "pnpm branches lists every branch on GitHub with whether its work is already on master, and suggests delete, keep or ask. It only reads." },
    ],
  },
  {
    version: "v9.99",
    date: "2026-12-12",
    headline: "Escape in a Scale box puts back the width and the height you had, even when they weren't in proportion.",
    tryIt: {
      path: "Edit › Canvas Size or Resize & Compress: change Scale, then press Escape.",
    },
    entries: [
      { tag: "fix", text: "Escape in Scale, in Edit › Canvas Size and in Resize & Compress, puts back both sides as they were. With the lock off, a photo set to 500 × 700 used to come back as 500 × 500. Escape in the middle of a drag on the box does the same now." },
    ],
  },
  {
    version: "v9.98",
    date: "2026-12-11",
    headline: "Presets sit right over their sliders when the window is tall and step aside on a laptop or anything shorter, and the Apply button waits at the bottom of the card.",
    tryIt: {
      path: "Open Tools in a tall window and pick a quick value right over its slider. Apply sits at the bottom of the card.",
      limit: "On a laptop or a shorter window the quick values step aside; drag the slider or type the number instead. The full-screen gallery needs you signed in.",
    },
    entries: [
      { tag: "ui", text: "One rule for every slider's quick values: in a tall window they sit directly over their own slider, the first at the start of the line and the last at its end, with the handle right under the one you pick. On a laptop or anything shorter they step aside, leaving the slider and its drag-or-type number, as in Adjustments. The separate “… presets” sections are gone." },
      { tag: "feature", text: "Controls that were only a row of choices are sliders now: Text's background Corner Radius (0 · 16 · 64 · Pill, or any radius), Batch Resize & Compress's Size and Batch Crop's Output width (Keep at the left end, then straight to 16 px, and any width up to 16,384 and 3,072 px)." },
      { tag: "ui", text: "Corner Radius's one-corner mode works at every panel size: hold Alt, or click One corner under the slider, and All plus each corner appear over the same slider." },
      { tag: "fix", text: "Every slider with quick values reaches its whole range by the arrow keys or typing, and by dragging when the quick values are out of the way. Only the real Pill is called a pill." },
      { tag: "ui", text: "Apply, Apply Crop and every Batch run button sit at the bottom of the Tools card when the window is tall, and right under the last control when it's short. It's the same button either way, so nothing you were doing is lost when the window changes." },
      { tag: "fix", text: "A click or a key press in the Tools panel settles its layout at once, so the panel never changes size under your hand right after you open a tool." },
      { tag: "fix", text: "Batch panels no longer get stuck at their most compact, and a leftover “more below” arrow no longer sits over the run button." },
      { tag: "feature", text: "Signed in, the gallery opens full screen on a grid of every photo, the one on the canvas marked. Click one to see it edge to edge, then step through with the arrows, the arrow keys, Home and End, swipes on a phone or the strip of thumbnails; All Photos goes back to the grid, and Open in Editor sends the one on screen to the canvas." },
      { tag: "ui", text: "Edit › Canvas Size's Scale is one row, a slider with its number beside it, like the rest of the Tools panels." },
      { tag: "ui", text: "Resize & Compress's “Method & presets” section is now Resampling, since Scale's and Quality's quick values moved onto their sliders." },
    ],
  },
  {
    version: "v9.97",
    date: "2026-12-10",
    headline: "The Tools panels are tidier and fit the window: every chapter shares one compact layout that opens up when the window is tall, and a narrow window gets Undo, Redo and zoom buttons.",
    tryIt: {
      path: "Open Tools › Resize & Compress to see the two size bars. Below 1000 px wide, Undo, Redo and zoom are on the dock's bar.",
    },
    entries: [
      { tag: "ui", text: "Every Tools panel, in all five chapters, uses the same compact parts: one row per number with its value box beside it, presets behind a named section, and sections that say their value while shut." },
      { tag: "ui", text: "Panels follow how tall they really are: compact in a short window, spaced out in a taller one, and from about 720 px the presets open by themselves. A section you open stays open." },
      { tag: "feature", text: "Resize & Compress shows two bars: weight against Google's PageSpeed limit, and against the file you uploaded. Resize Image and Compress Image are icon tiles; Apply is its own button." },
      { tag: "ui", text: "Select's Refine opens by itself when there's room. Batch says which photos a run takes, right above the button, whenever there are Exceptions." },
      { tag: "feature", text: "Below 1000 px wide, the dock's bar gets a third row: Undo, Redo, Zoom out and Zoom in. On the top bar, Zoom sits right after Undo and Redo." },
      { tag: "ui", text: "New blog post: “We counted every pixel of height. The window was too narrow.”" },
    ],
  },
  {
    version: "v9.96",
    date: "2026-12-07",
    headline: "Voice is harder to fool and does more: it sets the Brush and the Eraser apart, flips the photo, and picks a brush color.",
    tryIt: {
      path: "Press Voice in the top bar, or Alt+M, and say “make the brush bigger” or “flip horizontally”. “What can I say” lists every phrase.",
      limit: "Voice is Beta. Your browser turns the speech into text; in Firefox the Voice button opens a field to type the command.",
    },
    entries: [
      { tag: "fix", text: "Voice refuses what it shouldn't guess: “don't undo” runs nothing, and if it can't tell two commands apart it offers both and runs neither." },
      { tag: "fix", text: "If the microphone never starts, voice says so after 4 seconds and gives you a field to type the command." },
      { tag: "feature", text: "Voice understands everyday phrasing, like “show me the gallery”, “undo what I just did” and “change brush size to twenty”." },
      { tag: "feature", text: "Voice sets the Brush's or the Eraser's size, opacity and hardness, and “eraser size 30” never touches the Brush." },
      { tag: "feature", text: "Say “make the brush bigger”, “flip horizontally” or “brush color blue”. “What can I say” lists phrases by View, Edit, Brush and Eraser." },
      { tag: "ui", text: "The marketing site lists Voice (Beta) on every page that lists features." },
    ],
  },
  {
    version: "v9.95",
    date: "2026-12-07",
    headline: "Voice is now Beta: Esc closes it whatever it's doing, it shows the words as you say them, and it can zoom to any size.",
    entries: [
      { tag: "feature", text: "Voice is marked Beta everywhere it appears. Esc or the ✕ closes it whatever it's doing, and nothing runs." },
      { tag: "feature", text: "While voice listens it shows the words as you say them, a bar counting down to the end of the phrase, and a Stop button." },
      { tag: "feature", text: "Misheard? Fix the words and press Enter, or type a command instead. In Firefox, the Voice button opens that field." },
      { tag: "feature", text: "Say “again” to repeat the last command, hold the button to talk longer, say “zoom to 150” for any zoom, and “opacity 40” for Text too." },
      { tag: "feature", text: "“What can I say” lists every phrase you can use, and the last ten things voice heard, kept for this tab only." },
      { tag: "feature", text: "Settings › Security › This device only keeps your speech on the device, where the browser can do that." },
      { tag: "ui", text: "Settings › Backing canvas is a plain color pick, with a “+” for any other color." },
      { tag: "infra", text: "A security fix for a library used only by the benchmarks." },
    ],
  },
  {
    version: "v9.94",
    date: "2026-12-07",
    headline: "A 1280 px laptop with a side panel open keeps its labeled top bar, and the panels keep their close buttons.",
    entries: [
      { tag: "fix", text: "On a 1280 px window with Tools open, the top bar keeps its labels and the side panels keep their close buttons. v9.93 had made it one pixel too wide." },
      { tag: "infra", text: "Adding a keyboard shortcut no longer pushes a small UI change into the full half-hour test run." },
    ],
  },
  {
    version: "v9.93",
    date: "2026-12-07",
    headline: "The mic is now Voice, a button with the panels it works beside.",
    entries: [
      { tag: "ui", text: "In the top bar, Voice is the first button in the Tools / Gallery / Review group, labeled like the others, instead of its own pill off to the side." },
      { tag: "ui", text: "On a narrow window the bar on the left is back to two rows of four, with Voice first." },
      { tag: "fix", text: "The top bar switches to icons below 985 px wide, so the labeled row with Voice in it always fits." },
    ],
  },
  {
    version: "v9.92",
    date: "2026-12-06",
    headline: "The voice pop-up and Settings now say which browser sends your speech where.",
    entries: [
      { tag: "fix", text: "The voice pop-up and Settings › Security name each browser: Chrome sends your speech to Google, Edge to Microsoft, and Safari can turn it into text on your device or send it to Apple." },
    ],
  },
  {
    version: "v9.91",
    date: "2026-12-05",
    headline: "Voice commands, sketchy shapes that are hand-drawn all the way through, and saved undo history that reopens in less than half the memory.",
    entries: [
      { tag: "feature", text: "Voice commands: click the mic in the top bar or press Alt+M and say a command, like “zoom in” or “undo”. It only runs commands the editor already has, and anything that deletes asks first." },
      { tag: "feature", text: "Your browser turns the speech into text. Your photos stay in the tab, nothing goes to our server, and a switch in Settings turns voice off in every open tab." },
      { tag: "rust", text: "A sketchy shape’s fill follows the same hand-drawn outline as its stroke, so the whole shape looks drawn by hand. A big one redraws in 25 ms instead of 885." },
      { tag: "perf", text: "Reopening a saved photo keeps its old undo steps packed until you go back to them. A four-layer photo peaks at 232 MB of memory instead of 579." },
      { tag: "ui", text: "The long-standing right-click menu gets the top bar’s row: Undo and Redo on the left, Zoom on the right. Zoom in can be pressed three times without the menu closing." },
      { tag: "ui", text: "The top bar makes room for the mic, and switches to icons a little sooner to fit it." },
      { tag: "feature", text: "The “Warp a whole layer” blog post has a narration you can listen to, like the other posts." },
      { tag: "fix", text: "Tests that waited a fixed time now wait for what they check, so a busy machine doesn’t fail them." },
      { tag: "infra", text: "All 15 feature flags are written down with what each one turns off, and unused code came out of the app and the engine." },
    ],
  },
  {
    version: "v9.90",
    date: "2026-12-05",
    headline: "Faster work behind the scenes: one command tests a change, a full CI run takes about 22 minutes instead of 50, and new tools start from a workshop.",
    entries: [
      { tag: "infra", text: "One command, pnpm gate, tests a change. It runs only what that change could break, and skips anything that already passed on the same files." },
      { tag: "infra", text: "A full CI run takes about 22 minutes, down from 46 to 51. Browser tests run three at a time on each of four machines." },
      { tag: "infra", text: "The image engine and the app are rebuilt only when their own files change." },
      { tag: "infra", text: "A nine-test smoke suite checks the editor end to end in under 20 seconds: open a photo, paint, undo, export, save and reopen." },
      { tag: "fix", text: "Tests that could fail on a busy machine now wait for the photo to finish loading or switching." },
      { tag: "infra", text: "A developer playground shows the Brush, Shapes and Perspective panels and the tools' right-click menus on their own, in light or dark, with no photo loaded. It never ships with the editor." },
      { tag: "infra", text: "A tool's name, icon and shortcut are written once and shared by its panel, the right-click menus and the command palette. The Stroke Stabilizer and Undo and Redo go first." },
      { tag: "infra", text: "One command starts a new tool panel, with its settings and its test." },
      { tag: "infra", text: "The right-click menu check for 29 tool tiles takes under a second instead of ten." },
    ],
  },
  {
    version: "v9.89",
    date: "2026-12-04",
    headline: "Perspective that bends the whole layer, Blur and Pixelate that stop leaving brown smudges, and Undo and Zoom on opposite ends of the top bar.",
    entries: [
      { tag: "feature", text: "Perspective, Distort and Skew can bend a whole layer, photo, text and shapes together, in one undo step. The text stays editable." },
      { tag: "fix", text: "Blur and Pixelate stopped leaving brown smudges where a stroke touched the edge of a photo or paint on its own layer." },
      { tag: "rust", text: "The blur works in premultiplied alpha near see-through pixels, so empty pixels no longer count as black." },
      { tag: "ui", text: "Undo and Redo sit at the left end of the top bar and Zoom at the right, at every width, and the bar goes icon-only before anything overlaps." },
      { tag: "ui", text: "Pins and the Blur Brush pick from stacked tiles, and Enhance has the square-sparkles icon." },
    ],
  },
  {
    version: "v9.88",
    date: "2026-12-02",
    headline: "Mac shortcuts in Mac symbols, a cue when the tool panel has more below, and the top bar's buttons in every right-click menu.",
    entries: [
      { tag: "ui", text: "On a Mac, shortcut hints read ⌘Z and ⇧⌘C instead of Ctrl+Z." },
      { tag: "ui", text: "When the tool panel has more below the fold, that edge fades and a small arrow scrolls you down to it." },
      { tag: "ui", text: "Undo, Redo and Zoom in every right-click menu are the top bar's own buttons, with the zoom percent in between." },
      { tag: "ui", text: "Enhance has a new icon, and Select has the lasso." },
    ],
  },
  {
    version: "v9.87",
    date: "2026-12-02",
    headline: "A right-click menu on every tool, one color row everywhere, and see-through text that stays see-through.",
    entries: [
      { tag: "feature", text: "Every tool tile has its own right-click menu with that tool's settings, not just the five painting tools." },
      { tag: "feature", text: "Enhance, Select and Edit tiles put their panel's own buttons in the menu: preset looks, Deselect, Clear guides, Copy #HEX." },
      { tag: "ui", text: "Drag a number in the menu sideways to change it. Escape backs out of the edit before it closes the menu." },
      { tag: "ui", text: "Every color picker is the same row, the menu's too: hold Alt for opacity, tap Ctrl for Tints & Shades." },
      { tag: "ui", text: "The color you started on gets a dashed ring, so you can find your way back." },
      { tag: "rust", text: "Text, pen lines, arrows, shape outlines and pins keep their opacity once committed, in the export and after a reload." },
      { tag: "fix", text: "A see-through background on a new image, the backing canvas or a pasted SVG comes out see-through." },
      { tag: "fix", text: "Closing a menu with Escape while placing a paste no longer throws the paste away." },
      { tag: "feature", text: "Pins can count in Roman numerals." },
      { tag: "ui", text: "The online-features text in Settings is shorter." },
    ],
  },
  {
    version: "v9.86",
    date: "2026-12-01",
    headline: "Right-click menus, Tints & Shades, and presets you can read at a glance.",
    entries: [
      { tag: "feature", text: "Right-click the canvas with the Brush, Pen, Clone Stamp, Blur Brush or Eraser for a small menu with that tool's own settings." },
      { tag: "fix", text: "A right-click no longer paints a Clone Stamp stroke or drops a Pen point." },
      { tag: "feature", text: "Tap Ctrl over any swatch row for Tints & Shades: your color, lighter on top and darker below." },
      { tag: "ui", text: "Swatch rows are seven across and two rows tall, with gray and brown added." },
      { tag: "ui", text: "Size, hardness and opacity presets are little pictures of what they do, not bare numbers." },
      { tag: "ui", text: "Normal or Bold sits right beside the font." },
      { tag: "ui", text: "The gold key stays on paid buttons and comes off the tool tiles." },
    ],
  },
  {
    version: "v9.85",
    date: "2026-12-01",
    headline: "Undo that survives a reload, a bar for pasted images, and one-click resize.",
    entries: [
      { tag: "feature", text: "Undo survives a reload with everything intact: an undone shape comes back as a shape you can select, and layers stay layers." },
      { tag: "perf", text: "The undo history rebuilds while the editor sits idle, so the first save after reopening a photo stays quick." },
      { tag: "infra", text: "Photos saved now still open if the site ever rolls back to v9.84." },
      { tag: "feature", text: "A pasted image gets a row of buttons: Resize & Compress, Fill or Fit, New image, Delete and Place. No room under it? Tools › Layers opens with the same ones." },
      { tag: "feature", text: "Resize & Compress has two one-click buttons: Resize Image fits the photo within 2500 px, Compress Image gets it under Google's limit." },
      { tag: "ui", text: "Every lightning bolt is a Shrink icon now: the compress buttons, the savings badge and the Enhance group." },
      { tag: "ui", text: "OCR opens even with online features off, like the AI tools." },
      { tag: "ui", text: "Paid buttons wear a small gold key and stay pressable; without a plan, or offline, pressing one says why." },
      { tag: "fix", text: "Two test flakes on busy machines are gone: phone pairing and clicking a shape's outline." },
    ],
  },
  {
    version: "v9.84",
    date: "2026-11-28",
    headline: "Red shapes, one Export row, and photos that remember.",
    entries: [
      { tag: "ui", text: "New shapes fill red instead of white, so you can see them on a white canvas." },
      { tag: "ui", text: "Export puts every format in one row: JPEG, PNG, WebP, AVIF, then SVG, then ORA and PSD. What can't apply is left out." },
      { tag: "feature", text: "Find duplicates remembers each photo's fingerprint after a reload, and an edited photo still matches its original." },
      { tag: "fix", text: "A {date} in ZIP file names keeps the photo's own file date after a reload." },
      { tag: "infra", text: "A project saved in v9.73, before stamps became text, is now tested to open the same in today's build." },
    ],
  },
  {
    version: "v9.83",
    date: "2026-11-27",
    headline: "Black Friday.",
    entries: [
      { tag: "ui", text: "A Black Friday garland replaces the Thanksgiving one, from today through Sunday: black, red and gold flags, a shopping bag and a swinging SALE tag. The × closes it for the year." },
    ],
  },
  {
    version: "v9.82",
    date: "2026-11-26",
    headline: "Happy Thanksgiving, plus a full checkup.",
    entries: [
      { tag: "ui", text: "A Happy Thanksgiving garland hangs under the top bar and over the start screen this week. The × closes it for the year." },
      { tag: "fix", text: "With a recipe picked, Export's footer no longer shows a compression number that was about a different file." },
      { tag: "fix", text: "The color dialog's wheel and square say Color, not Colour, to a screen reader." },
      { tag: "infra", text: "A full QC pass on v9.70–v9.81: 345 end-to-end tests, 0 failures, 0 broken links." },
      { tag: "infra", text: "Dexie 4.4.7, Convex 1.51, Playwright 1.65.1 and tailwind-merge 3.7.1, in one bundle." },
    ],
  },
  {
    version: "v9.81",
    date: "2026-11-25",
    headline: "Edit your swatches in one place.",
    entries: [
      { tag: "feature", text: "The Fill Color + opens Edit swatches: your colors with an × on each, + to add, Reset, then OK." },
      { tag: "ui", text: "The Fill Color row is plain circles, with no pencils or ×s on hover." },
      { tag: "ui", text: "The color dialog's button says OK instead of Use color." },
      { tag: "fix", text: "Opening the color dialog on a see-through fill starts on your last solid color, not black." },
    ],
  },
  {
    version: "v9.80",
    date: "2026-11-25",
    headline: "Steady the Pen, and the editor opens faster.",
    entries: [
      { tag: "feature", text: "The Pen panel gets its own Stroke Stabilizer row." },
      { tag: "ui", text: "Stabilizer levels are four icon tiles: one pen, its trail going from jagged to a clean sweep." },
      { tag: "perf", text: "The emoji list loads when the picker opens, so the editor's main script drops from 868 KB to 759 KB." },
      { tag: "infra", text: "The editor's hashed files are cached for a year instead of checked on every visit." },
      { tag: "fix", text: "A paste into a text box on the New screen stays in the box instead of opening a clipboard image as a photo." },
      { tag: "ui", text: "The shortcut sheet lists the Layers keys and Copy Look / Paste Look." },
      { tag: "infra", text: "The marketing site gets an About entry in its command palette and joins the lint gate." },
    ],
  },
  {
    version: "v9.79",
    date: "2026-11-25",
    headline: "Hold Alt for the other half of a control.",
    entries: [
      { tag: "feature", text: "Hold Alt over Fill Color for opacity steps from 100% to 0%, or click the Opacity readout." },
      { tag: "feature", text: "Hold Alt over Corner Radius to round one corner at a time; the reset arrow squares them all." },
      { tag: "ui", text: "One tan mode ring marks Compare, a file drag and both Alt rows." },
      { tag: "rust", text: "The engine reads an 8-digit hex color's alpha, so a translucent fill stays translucent." },
      { tag: "fix", text: "Keyboard focus survives the Alt swap, and the Corner Radius hint reaches screen readers." },
    ],
  },
  {
    version: "v9.78",
    date: "2026-11-25",
    headline: "The website catches up with the editor.",
    entries: [
      { tag: "ui", text: "Every feature has a card again, including Text Border and re-editing a text's look." },
      { tag: "ui", text: "The Features page describes Export as one screen with Alt+E, recipes on one image, and the editable Fill Color palette." },
      { tag: "infra", text: "The Architecture page and chart PDF read v9.77: a 980 KB engine and op log v17." },
    ],
  },
  {
    version: "v9.77",
    date: "2026-11-24",
    headline: "Make the Fill Color palette your own.",
    entries: [
      { tag: "feature", text: "Fill Color's swatches are editable: replace one, remove one, add your own, or Reset to the site colors." },
      { tag: "ui", text: "Every fill and background palette ends with a checkerboard swatch for transparent." },
      { tag: "rust", text: "The engine reads the color \"transparent\" as see-through instead of black." },
      { tag: "fix", text: "Confirming the color picker on transparent no longer makes a New canvas black." },
    ],
  },
  {
    version: "v9.76",
    date: "2026-11-24",
    headline: "Recipes work on one image too.",
    entries: [
      { tag: "feature", text: "Export's Recipe picker works on the selected image too: its size, format, quality and camera info, with the name you typed." },
      { tag: "ui", text: "Export's footer says how much your download is compressed, or how many of your images are." },
      { tag: "fix", text: "Switching to All images after a plugin format no longer hides the recipe the ZIP is about to use." },
    ],
  },
  {
    version: "v9.75",
    date: "2026-11-24",
    headline: "Export shows only what applies.",
    entries: [
      { tag: "ui", text: "Export leaves out what doesn't apply instead of graying it out: File Name on one image, Recipe and Batch settings on all of them." },
      { tag: "ui", text: "Format tiles say JPEG, PNG, WebP and AVIF, with a line about the one you picked." },
      { tag: "ui", text: "Camera info sits in a Privacy & metadata drop-down that shows its setting while closed." },
      { tag: "ui", text: "Export's footer says what you'll get, and Download is the one solid button." },
      { tag: "fix", text: "Screen readers no longer hear each export format twice." },
      { tag: "infra", text: "The Annotate page and the architecture diagram catch up with v9.74's editable stamps and engine size." },
    ],
  },
  {
    version: "v9.74",
    date: "2026-11-23",
    headline: "Stamps you can edit, color first in the tool panels, and V for Select Objects.",
    entries: [
      { tag: "feature", text: "A stamp is now an editable text in a bordered box: move, rotate, retype, recolor or resize it after you place it, with any word." },
      { tag: "feature", text: "Text › Background has a Border: width, color and opacity." },
      { tag: "ui", text: "Brush, Pen, Text and Arrows & Diagram Shapes show their colors first. Text's are labeled Text Color." },
      { tag: "ui", text: "Select Objects moved off the Create tiles: press V, use Review › Reselect, or right-click the canvas." },
      { tag: "rust", text: "The engine draws a border around a text's box, and the edit history format goes to version 17." },
    ],
  },
  {
    version: "v9.73",
    date: "2026-11-23",
    headline: "Two new chapters: the engine worker, and accessibility.",
    entries: [
      { tag: "infra", text: "Docs chapter 15 explains why the image engine runs in a web worker, with its three notes in order." },
      { tag: "infra", text: "Docs chapter 16, Accessibility: keyboard, focus, screen readers and reduced motion, and how it's tested." },
    ],
  },
  {
    version: "v9.72",
    date: "2026-11-23",
    headline: "Export is one screen, Alt+E opens it, and the docs read like a book.",
    entries: [
      { tag: "ui", text: "Export is one screen: Download Selected or All, then Raster, Vector or With Layers, then the format. What doesn't apply is grayed out." },
      { tag: "ui", text: "Alt+E opens Export, the way the top bar's hint always said." },
      { tag: "fix", text: "Paste SVG no longer pulls your cursor out of the width box on a slow machine." },
      { tag: "infra", text: "The docs are numbered chapters with a Contents page, each linking to the next." },
    ],
  },
  {
    version: "v9.71",
    date: "2026-11-23",
    headline: "Paste SVG code and get a canvas, and the architecture chart comes as a PDF.",
    entries: [
      { tag: "feature", text: "New › Paste SVG: paste SVG code, pick the size and a background, and Create Canvas makes the image. It can still go back out as an SVG." },
      { tag: "feature", text: "With SVG code on the clipboard, the Paste tile opens Paste SVG for you." },
      { tag: "ui", text: "The New menu is two rows of three. Create AI Image is always there, grayed out until Online features is on." },
      { tag: "ui", text: "The architecture chart downloads as a PDF, checked so no box, line or label lands on another." },
    ],
  },
  {
    version: "v9.70",
    date: "2026-11-23",
    headline: "Find duplicates spots a turned or mirrored copy, and PNG Compress shows the real size.",
    entries: [
      { tag: "feature", text: "Find duplicates groups a photo turned a quarter turn, or flipped left to right, with its original." },
      { tag: "fix", text: "Find duplicates groups stop chaining: a photo joins only if it looks like the group's first photo." },
      { tag: "fix", text: "PNG Compress waits for the real size below Quality 100, instead of showing the full-color size first." },
      { tag: "fix", text: "Undo right after moving a callout pin no longer loses the redo steps." },
      { tag: "rust", text: "One pass over the pixels hashes a thumbnail in all 8 orientations: 200 photos in under 0.1 s." },
      { tag: "ui", text: "The website catches up: Pair a phone, Batch Redact and Strip info on every page they belong on, and a redrawn architecture chart." },
    ],
  },
  {
    version: "v9.69",
    date: "2026-11-22",
    headline: "Hide the same spot on every screenshot, and location leaves only when you say so.",
    entries: [
      { tag: "feature", text: "Batch › Redact: draw up to 10 boxes once and every photo gets them, Pixelate, Blur or Solid. A 1x and a 2x screenshot of the same screen line up, or pin a box to a corner." },
      { tag: "feature", text: "Camera info in the Download dialog, recipes and the phone's Save: Keep all, Remove location or Remove all. It's the same setting as Settings › Security." },
      { tag: "feature", text: "Batch › Strip info takes the location, or all camera info, out of every stored photo. It asks first and never changes a pixel." },
      { tag: "fix", text: "Keeping camera info no longer exports a portrait phone photo sideways." },
      { tag: "rust", text: "The Rust camera-info path (Beta) does the same, byte for byte: 373 checks against the JavaScript one, up from 281." },
      { tag: "infra", text: "QC pass on everything since v9.66." },
    ],
  },
  {
    version: "v9.68",
    date: "2026-11-21",
    headline: "Pick a Fill Color and press Enter, and the shape keeps it.",
    entries: [
      { tag: "fix", text: "Pick a new Fill Color for a shape and press Enter straight away, and the shape keeps the new color. It could commit with the old one." },
      { tag: "infra", text: "Three tests that failed now and then for test reasons are fixed, and a failing CI run keeps its screenshots for a week." },
    ],
  },
  {
    version: "v9.67",
    date: "2026-11-20",
    headline: "The deploy check tells the truth again.",
    entries: [
      { tag: "infra", text: "The check that runs after each backend deploy reads which files really hold functions, so it stopped going red while the deploy worked. Master's checks are all green again." },
    ],
  },
  {
    version: "v9.66",
    date: "2026-11-19",
    headline: "Shapes start filled, with no outline.",
    entries: [
      { tag: "ui", text: "Shapes start filled with the palette's first color and no outline. Fill Color leads the Shapes panel, and Stroke is a closed section that starts at None." },
      { tag: "ui", text: "Sloppiness only bends the outline, so on a shape with no stroke its lightbulb says to add one." },
      { tag: "rust", text: "A shape with no stroke draws no outline at all, and resizing the image doesn't give it a hairline." },
      { tag: "fix", text: "Compare mode on a tablet-width screen has one Stop comparing button, not two, and AI Rename's tips use US spelling." },
      { tag: "infra", text: "QC pass on everything since v9.64: no regressions." },
    ],
  },
  {
    version: "v9.65",
    date: "2026-11-19",
    headline: "Pair a phone with a QR code, and the text you type is the text you get.",
    entries: [
      { tag: "feature", text: "Pair a phone (Beta): scan a QR code and send photos either way, straight from one device to the other. The side receiving says yes first." },
      { tag: "fix", text: "The text you type shows at the size it lands at. It used to shrink about 10% on commit, and lines in a box could break somewhere else." },
      { tag: "ui", text: "Resize & Compress: the ⚡ button picks a size and quality that pass Google's image check, and Scale has number presets." },
      { tag: "fix", text: "In Batch's Masonry view the open photo fills its tile." },
      { tag: "rust", text: "The engine tells the editor each font's size ratio, so the preview can match it." },
      { tag: "infra", text: "Dependencies updated, the docs tidied, and the marketing pages caught up with what ships." },
    ],
  },
  {
    version: "v9.64",
    date: "2026-11-15",
    headline: "Find the duplicates, and let Auto give a photo a starting point.",
    entries: [
      { tag: "feature", text: "Find duplicates in Select ▾ groups burst shots and re-saves, keeps the best one in each group and ticks the rest. Nothing is deleted until you say so." },
      { tag: "feature", text: "Auto in the Adjustments panel sets Brightness, Contrast, Shadows and Highlights from the histogram. One undo step." },
      { tag: "feature", text: "Rename and export recipes understand {date}, {width}, {height}, {ext} and {original}." },
      { tag: "ui", text: "Start Compare from the Gallery tab on a tablet-width screen." },
      { tag: "fix", text: "Esc leaves Compare while you're still picking, and the top bar's Gallery button no longer ends it." },
      { tag: "fix", text: "Centered or right-aligned text with no box lands where the preview showed it." },
      { tag: "rust", text: "The engine fingerprints thumbnails for Find duplicates and works out the Auto tone values." },
      { tag: "infra", text: "QC pass on v9.63, and the CodeQL action updated." },
    ],
  },
  {
    version: "v9.63",
    date: "2026-11-13",
    headline: "Text lines up inside its box, top to bottom and side to side.",
    entries: [
      { tag: "feature", text: "Text in Box: a grid in the Text panel that puts your text left, center or right, and top, middle or bottom, inside the box you dragged." },
      { tag: "feature", text: "Your choice carries to the next text and follows you to your other devices when signed in. Re-aligning an old caption doesn't change it." },
      { tag: "ui", text: "A new callout label starts centered over its pin." },
      { tag: "fix", text: "A new text with a shadow and an outline is one undo step, not three." },
      { tag: "ui", text: "Compare tells you what to do right in the gallery bar, with an X to leave. Clicking anywhere else leaves too." },
      { tag: "ui", text: "Batch's layout buttons say Grid and Masonry." },
      { tag: "rust", text: "The op log goes to version 16 to carry the alignment. Older saves open exactly as before." },
      { tag: "infra", text: "vitest, vite, lucide-react, globals and jsdom updated." },
    ],
  },
  {
    version: "v9.62",
    date: "2026-11-12",
    headline: "The Design System page covers the marketing site too.",
    entries: [
      { tag: "feature", text: "The Design System page has a second tab, Image Horse Marketing: this site's own colors, type, spacing, six components, motion and accessibility rules, read from its stylesheet." },
      { tag: "feature", text: "Each tab ends with a button that opens its Figma file." },
      { tag: "ui", text: "The page looks like the Trail Log and Architecture pages now, and the component cards line up across each row." },
      { tag: "ui", text: "On the Trail Log, the month tiles fill the row evenly and run through December." },
      { tag: "fix", text: "Small gray text on the Design System cards was a hair under the contrast rule. It's darker now." },
    ],
  },
  {
    version: "v9.61",
    date: "2026-11-11",
    headline: "The editor's design system has its own page.",
    entries: [
      { tag: "feature", text: "A new Design System page, under Learn, shows how the editor is put together: its principles, colors, type, spacing, 17 components, loading states and accessibility rules." },
      { tag: "feature", text: "Every specimen on it can be viewed in light, dark or both side by side. The colors are copied straight from the editor's stylesheet, and a test fails if the two ever drift apart." },
      { tag: "fix", text: "The page lines up with the rest of the site. On wide screens it used to sit further in from the edge than every other page." },
    ],
  },
  {
    version: "v9.60",
    date: "2026-11-11",
    headline: "A text box you drag to size keeps that size, however the editor brings it back.",
    entries: [
      { tag: "fix", text: "Drag a text box wider or taller, reload, and it's still that box. On some reloads, and after the first undo once it was back, the text used to come back on one long line." },
      { tag: "fix", text: "Committing a text whose box you dragged is one undo step, not three." },
    ],
  },
  {
    version: "v9.59",
    date: "2026-11-08",
    headline: "Batch gets a Masonry view, and Compare picks its two photos right in the gallery.",
    entries: [
      { tag: "feature", text: "Masonry in Batch shows every photo at its own shape in scrolling columns. Zooming changes how many columns you get, and Batch remembers the layout you left it on." },
      { tag: "feature", text: "Compare mode lets you tick two photos in the gallery. If neither is open, the second one opens and the compare starts once it's loaded." },
      { tag: "ui", text: "\"Compare with another photo\" no longer opens a separate picker. You pick right in the gallery, and the right-click \"Compare with this\" still works." },
    ],
  },
  {
    version: "v9.58",
    date: "2026-11-07",
    headline: "Three more ways the editor could get your photo wrong, closed.",
    entries: [
      { tag: "fix", text: "A save that an edit landed in the middle of could write a mix of old and new edits to disk. It now stops and saves again." },
      { tag: "fix", text: "The editor won't run an edit after it has already told you that edit failed." },
      { tag: "rust", text: "A blur brushed wholly past the edge of the photo can't crash the editor, and sizes too big to handle are refused." },
    ],
  },
  {
    version: "v9.57",
    date: "2026-11-06",
    headline: "Switching photos can't save one photo's edits under another anymore.",
    entries: [
      { tag: "fix", text: "A save still waiting when you switched photos could write the new photo's edits under the old photo's name. A switch now finishes that save first." },
      { tag: "fix", text: "A save refuses to run when the editor is holding a different photo." },
    ],
  },
  {
    version: "v9.56",
    date: "2026-11-06",
    headline: "Fill and Background stay out of the way until you need them.",
    entries: [
      { tag: "ui", text: "Fill on the shape panels and Background on the Pen are closed dropdowns now, like Placement. The shut header says what's on, so a fill that's on is never hidden." },
    ],
  },
  {
    version: "v9.55",
    date: "2026-11-05",
    headline: "A refresh can't quietly undo a redaction anymore.",
    entries: [
      { tag: "fix", text: "A solid redaction could disappear after a refresh when it landed in the wrong spot among other edits. The photo now comes back with the redaction." },
      { tag: "rust", text: "The engine compares the saved edit history to the photo you have at every save, and drops the history if an edit is missing from it." },
    ],
  },
  {
    version: "v9.54",
    date: "2026-11-05",
    headline: "Send photos from your phone to your computer.",
    entries: [
      { tag: "feature", text: "Beta: on your phone, Settings has Send to computer. Photos you pick wait in an Inbox in the editor's gallery for 7 days, ready to add. Turn on \"Send photos from your phone\" in Settings › Beta on both devices and sign in." },
      { tag: "infra", text: "Photos waiting in the Inbox count toward your storage, and nothing that tidies up the server can remove one until you add it or delete it." },
      { tag: "ui", text: "The phone sends each photo exactly as it has it, with a status line per photo and a Cancel button. It still never downloads the editing engine." },
    ],
  },
  {
    version: "v9.53",
    date: "2026-11-04",
    headline: "Storage that cleans up after itself, and a trash for share links.",
    entries: [
      { tag: "feature", text: "Beta: deleting a share link can move it to a Trash in Settings › Shared, where you can restore it for 7 days (30 on Pro). Turn on \"Trash for share links\" in Settings › Beta." },
      { tag: "infra", text: "The files an AI tool worked from can be cleared off the server a week after the job is done. It stays switched off until it has been checked against real data." },
      { tag: "infra", text: "The server now keeps an exact running count of what each account stores. The old count stopped looking after 2,000 files; the storage limit moves over to the new one in a later release." },
      { tag: "fix", text: "The Brush card is back on the Features page after its rename." },
    ],
  },
  {
    version: "v9.52",
    date: "2026-11-03",
    headline: "Copy a photo's look and paste it onto others.",
    entries: [
      { tag: "feature", text: "Copy look (Ctrl+Alt+C) takes a photo's Adjustments, Preset and Levels. Paste look (Ctrl+Alt+V) puts any of the three on the photos you ticked, and on the open photo it comes off again with one undo." },
      { tag: "rust", text: "The engine reads the look straight out of a photo's edit history, so what gets pasted is exactly what you did, not a guess from the sliders." },
      { tag: "fix", text: "Clicking from photo A to B and back to A quickly no longer leaves A in the gallery with B's picture on the canvas." },
      { tag: "ui", text: "Every tool panel is headed with the same name as its tile: Brush, Blur Brush, Magic Wand, Clone Stamp, Emoji, Resize & Compress, Layers, Guides and Canvas Size." },
      { tag: "fix", text: "Storage in Settings no longer flashes the Pro sign-in box for a moment while your plan loads." },
      { tag: "infra", text: "Five dependency updates in one go: Vite, React Router, framer-motion, lucide icons and typescript-eslint." },
    ],
  },
  {
    version: "v9.51",
    date: "2026-11-02",
    headline: "The Fall Back garland comes down.",
    entries: [
      { tag: "ui", text: "The start screen and editor top bar return to their regular layout after the clock change. The seasonal flags, clocks and pumpkin have been removed." },
    ],
  },
  {
    version: "v9.50",
    date: "2026-11-01",
    headline: "October takes over the front page.",
    entries: [
      { tag: "ui", text: "The picture at the top of the home page ends on October now: a green Cayenne under the palms going Warm, with markers on the Presets, the histogram under them, and Select ▾." },
      { tag: "ui", text: "September's frame points at Original ⟷ Edited, Compress All and the −92% badge a photo earns when it shrinks." },
    ],
  },
  {
    version: "v9.49",
    date: "2026-11-01",
    headline: "Fall back, and the narrow-window gallery lines up.",
    entries: [
      { tag: "ui", text: "The Halloween garland came down and a \"Fall Back\" one went up for the clock change, with a pumpkin between the words and two clocks winding backward. It shows the week of the change and takes itself down after." },
      { tag: "fix", text: "In the compact layout, Select ▾ in the gallery no longer spills over Delete All, and with photos selected the four buttons sit two by two." },
    ],
  },
  {
    version: "v9.48",
    date: "2026-10-31",
    headline: "The gallery's buttons line up again.",
    entries: [
      { tag: "fix", text: "\"Delete All\" and \"Export or Share Image\" no longer fold onto two or more lines, so every button in the gallery bar is the same height." },
      { tag: "ui", text: "When the gallery bar is too narrow for one row, as on a laptop with History open, the Compress buttons move to a second row instead of squashing together." },
    ],
  },
  {
    version: "v9.47",
    date: "2026-10-31",
    headline: "The Halloween flags got a lot bigger.",
    entries: [
      { tag: "ui", text: "The \"Happy Halloween\" letter flags are about two and a half times bigger, and the pumpkin and bat grew to match." },
      { tag: "ui", text: "On a narrow window every flag shrinks to fit instead of letters falling off the ends, and on the start screen the garland sits above the horse." },
      { tag: "infra", text: "A Text panel test that failed on any computer with cloud keys set now runs in demo mode." },
    ],
  },
  {
    version: "v9.46",
    date: "2026-10-31",
    headline: "Text gets an outline, and the editor dresses up for Halloween.",
    entries: [
      { tag: "feature", text: "Text has a Stroke: an outline around the letters, 0 to 20 px, with its own color and opacity. It's drawn outside the letters, so thin type stays thin." },
      { tag: "ui", text: "The Text panel's Background, Stroke and Drop Shadow controls each fold into a dropdown that shows what's on when it's shut." },
      { tag: "rust", text: "The engine draws the outline itself, and the saved edit log moves to version 15. Older saves open with no outline." },
      { tag: "ui", text: "A \"Happy Halloween\" garland with a pumpkin and a bat hangs from the top bar October 24–31. Close it once and it stays closed until next year." },
    ],
  },
  {
    version: "v9.45",
    date: "2026-10-31",
    headline: "Undo after a callout label move does what it says.",
    entries: [
      { tag: "fix", text: "Undo then a quick redo on a callout label no longer saves an empty extra step, so the next Ctrl+Z after a reload actually undoes something." },
      { tag: "fix", text: "A moved label's leader line follows the engine's copy of the label, not the Text tool's copy that runs a moment behind." },
      { tag: "infra", text: "The text-placement-undo test stopped flaking: 4 bad runs in 10 with the browser slowed 8×, 0 in 20 after." },
    ],
  },
  {
    version: "v9.44",
    date: "2026-10-30",
    headline: "Batch Crop keeps full size, paid plans stop looking free, and downloads get more time.",
    entries: [
      { tag: "fix", text: "Batch › Crop crops photos you don't have open from their full-size original, so 1:1 Keep on a 4000×3000 photo gives 3000×3000 instead of 1536×1536, and the gallery shows the real size." },
      { tag: "fix", text: "Re-applying a Batch crop after undo and a new edit keeps that edit. The crop is tracked by its history step, not by counting undos." },
      { tag: "rust", text: "The engine names its live history step (history_node), read-only. +283 B, no change to the saved edit format." },
      { tag: "fix", text: "Paid users no longer see free-plan limits while their plan loads after sign-in: no \"24 max\", no OCR Paid-plan note, no \"Layer limit reached\"." },
      { tag: "fix", text: "Downloads keep their file link for 40 seconds after the click, so Safari and Firefox can't miss one." },
    ],
  },
  {
    version: "v9.43",
    date: "2026-10-30",
    headline: "Housekeeping: the lint check now covers the Trail Log scripts.",
    entries: [
      { tag: "infra", text: "pnpm lint now checks the scripts that build the Trail Log and the share images. It found 47 errors there: 46 Node globals the config didn't know about and one loose-spaces regex in the Trail Log generator. All fixed, and the generator's output is byte-identical." },
      { tag: "infra", text: "GitHub's code scanning action is bumped from 4.39.0 to 4.39.1." },
    ],
  },
  {
    version: "v9.42",
    date: "2026-10-29",
    headline: "A first look at connecting AI apps to your account.",
    entries: [
      { tag: "feature", text: "Settings › Beta › MCP Connections preview adds a Connections page: a checklist of what has to be true before Claude or Cursor can use your account, what that access would cover, and three example prompts to copy. Nothing connects yet, and the account-access switch stays grayed out until sign-in checks are built." },
      { tag: "infra", text: "The MCP plan is written down: what an AI app could reach (shares, palette, text styles, export recipes, a backup summary) and what it never would (gallery photos, AI jobs, billing)." },
    ],
  },
  {
    version: "v9.41",
    date: "2026-10-28",
    headline: "Resize a whole gallery in one pass.",
    entries: [
      { tag: "feature", text: "Batch › Resize & Compress resizes every photo from its full-size original and shows each one's size before and after. A photo that would get bigger is left alone." },
      { tag: "feature", text: "Select ▾ in the gallery ticks photos by rule: portrait, landscape, square, larger than a size, edited, unedited, or the opposite of what's ticked." },
      { tag: "feature", text: "Download All has recipes: Instagram 1080×1350, Web 1600, Email small, or one you save. A recipe shapes the ZIP and leaves the gallery alone, and saved ones sync when you're signed in." },
      { tag: "fix", text: "Create showed two Arrows & Diagram Shapes tiles. The second was Select objects, and it has its own panel now." },
    ],
  },
  {
    version: "v9.40",
    date: "2026-10-27",
    headline: "Shrinking a PNG makes it smaller now.",
    entries: [
      { tag: "fix", text: "A PNG is saved in the smallest form that loses nothing. A 66-color logo that exported bigger than its upload now saves at half the size." },
      { tag: "feature", text: "Compress works on PNG: Quality below 100 trims a PNG to 256 colors or fewer, the way TinyPNG does. A logo shrunk and compressed went from 46% bigger than the upload to 64% smaller." },
      { tag: "fix", text: "The Google PageSpeed box measures what the button will actually write, so the size before Apply is the size after." },
    ],
  },
  {
    version: "v9.39",
    date: "2026-10-26",
    headline: "Five library updates, and the notes catch up.",
    entries: [
      { tag: "infra", text: "framer-motion, the Radix tooltip and right-click menu, Playwright and the lucide icons all moved up in one update. Tooltips and the gallery's right-click menu were tested on the new versions." },
      { tag: "infra", text: "The backend notes list all nine Convex tables and say plainly that no cleanup job runs on a schedule yet." },
      { tag: "infra", text: "Four finished items in the parking lot are marked fixed, each with the PR that fixed it." },
    ],
  },
  {
    version: "v9.38",
    date: "2026-10-25",
    headline: "Undo stops losing your shapes.",
    entries: [
      { tag: "fix", text: "Undo or redo with a text open in its editor closes the text first, the way Esc does. Before, it broke the fast undo history, and after a reload a callout could come back without its pin and leader." },
      { tag: "fix", text: "Leaving the Text tool without changing anything no longer adds an undo step that does nothing." },
      { tag: "fix", text: "Compare no longer reports changes in a JPEG re-save of bright colored text, and Mark changes puts each pin just outside its box instead of over the first letter." },
      { tag: "fix", text: "Alt+0 resets the pan as well as the zoom." },
      { tag: "infra", text: "The Trail Log counts a squash-merged PR on the days its commits were written, from a cache checked into the repo." },
      { tag: "rust", text: "Compare checks brightness and color separately. Engine 935,825 to 936,626 B (+801)." },
    ],
  },
  {
    version: "v9.37",
    date: "2026-10-24",
    headline: "Compare two screenshots and pin every change.",
    entries: [
      { tag: "feature", text: "Screenshot compare: right-click a gallery photo and pick Compare with this. Every changed pixel is tinted, with Overlay, Side by side, Blink and Slider views and a list that zooms to each change." },
      { tag: "feature", text: "Mark changes puts a box and a numbered pin on every change, and one Ctrl+Z takes them all back, even after a reload." },
      { tag: "feature", text: "Ctrl+Y (Cmd+Y on a Mac) redoes, next to Ctrl+Shift+Z." },
      { tag: "feature", text: "A callout's leader can be a plain line or an arrow, and it follows the callout through Align, Placement and arrow-key nudges." },
      { tag: "fix", text: "Shift-click in the Shapes tool adds to the pick, an unfilled shape is picked by its outline, and deleting any part of a callout deletes all of it." },
      { tag: "infra", text: "Two flaky tests now wait on state instead of timing." },
      { tag: "infra", text: "The Trail Log credits Friday's night work to Friday instead of the day it was merged." },
      { tag: "rust", text: "Two new engine calls for the screenshot diff, 15.3 ms at 2880 × 1800. Engine 923,141 to 935,825 B (+12,684)." },
    ],
  },
  {
    version: "v9.36",
    date: "2026-10-22",
    headline: "Pick several annotations and move them as one.",
    entries: [
      { tag: "feature", text: "Multi-select: Shift-click annotations or drag a box with Create › Select objects, then move, nudge, align, distribute, duplicate or delete them together. Each is one Ctrl+Z, even after a reload." },
      { tag: "feature", text: "A callout's pin, leader and label move as one, a connector between picked boxes follows them, and the Reselect list takes Shift-click." },
      { tag: "fix", text: "A shape's edit box no longer draws over the side panels; dragging a shape into a panel closes it, as a pasted image does." },
      { tag: "infra", text: "Five dependency bumps in one lockfile change, plus the CodeQL action." },
      { tag: "rust", text: "Five new engine calls, no format change. Engine 904,742 to 923,141 B (+18,399)." },
    ],
  },
  {
    version: "v9.35",
    date: "2026-10-21",
    headline: "Shape drags keep up, pins renumber themselves, and Smart Callouts.",
    entries: [
      { tag: "perf", text: "Dragging a shape's edit box takes about 6 ms from pointer to screen, down from 21. The editor no longer re-renders on every move." },
      { tag: "feature", text: "Numbered pins close the gap when one is deleted. The Pins panel's Next field inserts a step anywhere, and Renumber tidies the sequence. Each is one undo step." },
      { tag: "feature", text: "Smart Callout: a pin, a label and a leader in one click and one Ctrl+Z. The leader follows the pin or the label and survives a reload." },
      { tag: "rust", text: "Four new engine calls, no format change. Engine 901,943 to 904,742 B (+2,799)." },
    ],
  },
  {
    version: "v9.34",
    date: "2026-10-20",
    headline: "Annotation benchmarks and an opt-in rendering prototype.",
    entries: [
      { tag: "infra", text: "Repeatable benchmarks cover 10, 100 and 500 annotations, including browser drag timing, rasterization, recomposition and memory." },
      { tag: "rust", text: "An experimental dirty-region renderer is compared with full-frame and tiled paths, with pixel-parity tests and recorded scratch-buffer costs. It is disabled in the production editor." },
    ],
  },
  {
    version: "v9.33",
    date: "2026-10-19",
    headline: "Adjustments undo survives a reload. The status bar trims itself near compact.",
    entries: [
      { tag: "feature", text: "Adjustments sessions are recorded in the operation log. All seven controls and their exact resets come back through undo, redo and reload." },
      { tag: "ui", text: "The status bar drops hints in steps as the window narrows, tool hints first, so it never reaches compact overfull. The two pinned shortcuts stay put." },
      { tag: "rust", text: "Operation log format v14. Engine 901,221 to 901,943 B (+722); no pixel kernel change." },
    ],
  },
  {
    version: "v9.32",
    date: "2026-10-18",
    headline: "Saves keep their files. AI reference uploads get cleaned up.",
    entries: [
      { tag: "fix", text: "Retrying a cloud save keeps its archive. Cleanup checks references through indexes, so files stay protected beyond the first 2,000 rows." },
      { tag: "fix", text: "Create AI Image keeps reference uploads while a job runs and cleans them up when it finishes. Files used by another record stay put." },
      { tag: "infra", text: "Backend regression tests run in CI without deployment credentials. Eight additive indexes; deployment checks distinguish test files from live functions. The orphan-sweep cron stays off." },
    ],
  },
  {
    version: "v9.31",
    date: "2026-10-16",
    headline: "Preset sliders respond to every arrow press.",
    entries: [
      { tag: "fix", text: "In Shapes, one Right or Up arrow moves Points from 5 to 6; Left or Down moves it back to 5. Preset sliders now change the setting by one, within their allowed range." },
      { tag: "fix", text: "Sliders that commit changes on release now commit the final value when you release an arrow key, once after a held key finishes repeating." },
    ],
  },
  {
    version: "v9.30",
    date: "2026-10-15",
    headline: "The freezes are gone.",
    entries: [
      { tag: "perf", text: "Autosave no longer re-encodes your whole undo history after every edit. The fifth paste into a big photo went from a 4.1 second freeze to 0.6 seconds, and the editor no longer slows down the longer you work." },
      { tag: "rust", text: "Autosave re-encodes only the layers whose pixels changed. With five big screenshots stacked, a save went from 909 ms to 284 ms." },
      { tag: "perf", text: "Dragging a layer's opacity on big screenshots draws once per burst instead of once per tick. The screen catches up about 1 second after you let go, down from 9." },
      { tag: "fix", text: "A shape stays on screen when you press Apply, Cancel or Duplicate, instead of vanishing until the engine catches up." },
      { tag: "ui", text: "The Diagnostics window is gone. Feature flags and current image info moved to Settings, and telemetry prints to the browser console." },
    ],
  },
  {
    version: "v9.29",
    date: "2026-10-14",
    headline: "Paste stays out of your way, and undo takes back one thing at a time.",
    entries: [
      { tag: "feature", text: "Pasting an image asks one question: stack it as a layer, or make a new gallery image. The pasted box sits under the Tools, Gallery and Review panels, and pushing it into a panel closes that panel." },
      { tag: "feature", text: "A Resize & Compress bar under a pasted image shows its pixel size and shrinks a huge screenshot before you place it." },
      { tag: "fix", text: "One Ctrl+Z undoes one thing you did. A rounded rectangle or a star no longer needs several presses, and the first one isn't a dud." },
      { tag: "rust", text: "Presets are recorded in the op log, so undo after a preset steps back exactly, even after a reload, instead of falling back to whole-image snapshots." },
      { tag: "fix", text: "Picking an object from Review's list while Perspective, Skew or Distort is open points the tool at that object, instead of opening the Shapes editor." },
      { tag: "fix", text: "Switching photos keeps your unsaved edits and waits until the next photo is ready." },
      { tag: "fix", text: "A cloud backup, AI upload or share that times out is cancelled, so it no longer leaves a file behind in storage." },
      { tag: "ui", text: "The import preview, the EXIF readout and the menu bar on a narrow window hold their place while they load." },
      { tag: "ui", text: "Screen readers pick up 15 things they missed before, including the histogram and placement-grid choices and whether Move and the menu-bar tabs are on." },
      { tag: "infra", text: "Seven dependency updates, including three.js 0.186 on this site." },
    ],
  },
  {
    version: "v9.28",
    date: "2026-10-12",
    headline: "Things that load now hold their place instead of popping in.",
    entries: [
      { tag: "ui", text: "The sign-in button and Settings › AI Usage keep their space while you sign in. Signed-in users no longer see \"Sign in\" first." },
      { tag: "ui", text: "Plan & Billing shows the shape of your plan while it loads, instead of a spinner." },
      { tag: "fix", text: "Compare shows the original only once it's ready, and says \"Original unavailable\" if it can't load." },
      { tag: "fix", text: "On a phone, a photo you open shows a gray box its own shape until it arrives. A missing photo says so instead of spinning forever." },
    ],
  },
  {
    version: "v9.27",
    date: "2026-10-11",
    headline: "The gallery loads steadily, Settings works from the keyboard, and a pen stroke selects on its ink.",
    entries: [
      { tag: "feature", text: "Settings has named tabs you can move through with Up, Down, Home and End. Its help text is readable in both themes. If a section disappears while Settings is open, its pane and keyboard entry point return to General." },
      { tag: "ui", text: "Gallery rows scroll without overlapping. Hover one photo and only its controls appear. The count shows your loaded photos and the 12-photo demo limit." },
      { tag: "fix", text: "Welcome Back, Shared and Batch wait for previews to decode, keep the last good picture during an update, and show when an image fails. A shared image can be retried." },
      { tag: "fix", text: "Enter and Space work on a gallery photo's Remove and Select buttons. Remove asks before deleting; Select keeps the photo you're editing open." },
      { tag: "fix", text: "A freehand pen stroke selects where the ink is. Clicking empty space inside its bounds no longer picks it up." },
      { tag: "infra", text: "Every browser test that can run in CI now runs on each pull request, split across two jobs." },
    ],
  },
  {
    version: "v9.26",
    date: "2026-10-08",
    headline: "A generated picture actually arrives.",
    entries: [
      { tag: "fix", text: "Create AI Image made the picture and then dropped it, because it came back from a storage address the server didn't recognize. It now lands in your gallery as a new image." },
    ],
  },
  {
    version: "v9.25",
    date: "2026-10-08",
    headline: "Create AI Image makes pictures now.",
    entries: [
      { tag: "feature", text: "Create AI Image works. Write a prompt, pick one of six models from the dropdown, and the picture lands in your gallery like an upload. It needs online features on and a Paid plan, and it tells you so before anything is sent." },
    ],
  },
  {
    version: "v9.24",
    date: "2026-10-08",
    headline: "The histogram is the size you'd expect, the phone menu lines up, and the site says what the app does.",
    entries: [
      { tag: "ui", text: "The histogram under Adjustments, Levels and Presets takes a third of the panel — the same height as Review's. It used to be a short strip." },
      { tag: "ui", text: "On a phone, every card in the site menu is the same size." },
      { tag: "fix", text: "Every page on the site was checked against the app. The compressor page no longer promises a feature it doesn't have, and the Architecture page is current." },
    ],
  },
  {
    version: "v9.23",
    date: "2026-10-08",
    headline: "Adjustments works again, every reset is exact, and the AI buttons are there for everyone.",
    entries: [
      { tag: "fix", text: "Brightness was far too strong — +65 turned most of a photo white — and its reset left a flat gray mess. It's a gentle lift now, and the reset puts back exactly what was there." },
      { tag: "feature", text: "Adjustments update the photo as you drag. Letting go is one undo step, and each slider's reset is exact, however many changes came before." },
      { tag: "ui", text: "Levels has a reset beside each of Black point, Midtones and White point." },
      { tag: "ui", text: "Enhance › AI opens even with online features off, so everyone can see Remove Background and Remove Object. Pressing one tells you what it needs." },
      { tag: "rust", text: "The engine works every adjustment out from the photo as it was when you opened the panel, so nothing piles up or clips along the way." },
    ],
  },
  {
    version: "v9.22",
    date: "2026-10-08",
    headline: "The histogram stays in view while you adjust, and Resize & Compress loses its box.",
    entries: [
      { tag: "feature", text: "Adjustments, Levels and Presets have the histogram pinned to the bottom of the panel. Drag any slider and watch it change, without scrolling." },
      { tag: "perf", text: "Levels no longer draws a curve chart of its own, so it opens faster." },
      { tag: "ui", text: "Google PageSpeed in Resize & Compress is an ordinary section now, not a box." },
      { tag: "ui", text: "Method is a dropdown — the same one Font Family uses. Every dropdown in the app is that one." },
      { tag: "fix", text: "Switching photos no longer shrinks the tool panel by a hair for a moment." },
    ],
  },
  {
    version: "v9.21",
    date: "2026-10-08",
    headline: "Resize & Compress reads top to bottom, WebP first, and the AI buttons show for everyone.",
    entries: [
      { tag: "ui", text: "Resize & Compress goes Resize, then Compress, then a Google PageSpeed box. Resize is Method, width and height, then Scale." },
      { tag: "ui", text: "Quality has the same reset light as Scale, and dragging it no longer adds a step to History. Apply does." },
      { tag: "feature", text: "The Google PageSpeed box shows what your photo would weigh as WebP, JPEG, PNG or AVIF — WebP lit first. It's a preview: Apply keeps your photo's format, and the Export dialog opens on the one you picked." },
      { tag: "ui", text: "Enhance › AI shows Remove Background and Remove Object to every account, with a key in the corner. Without a Paid plan, pressing one tells you so." },
      { tag: "fix", text: "The Download button says WebP, the way everything else does, instead of WEBP." },
    ],
  },
  {
    version: "v9.20",
    date: "2026-10-07",
    headline: "Resize & Compress tells the truth, and the status bar shows when something is loading.",
    entries: [
      { tag: "fix", text: "Resize lands on the size you type. Typing 128 used to give you 118, because the canvas border got shrunk into it." },
      { tag: "fix", text: "The Quality slider saves the number it shows. Let go on 80 and you get 80, not 67." },
      { tag: "fix", text: "Picking a resize method no longer turns a PNG into a JPEG, and picking PNG on its own lights up Apply." },
      { tag: "feature", text: "Image weight replaces the PageSpeed score, which Google doesn't give single images. It's the real size of the file Apply would write — measured, not guessed — next to the limit Google's image check uses for that many pixels." },
      { tag: "fix", text: "If a re-save would come out bigger than the file you have, Apply says so instead of quietly doing nothing." },
      { tag: "ui", text: "No paragraphs on the Resize & Compress panel. Every explanation sits behind its lightbulb, and the button just says Apply until there's something to apply." },
      { tag: "ui", text: "An hourglass and a small bar sit left of Undo in the status bar while anything is loading. They hold still if you've asked for less motion." },
      { tag: "rust", text: "The engine gained one small resample function so the size readout can use the exact same resize Apply does. 355 bytes." },
    ],
  },
  {
    version: "v9.19",
    date: "2026-10-07",
    headline: "The brush keeps up again.",
    entries: [
      { tag: "perf", text: "Painting and Select had got slow. The app was redrawing itself about fifty times a second while you did nothing. It doesn't now — sitting still costs nothing, and a brush stroke causes about 8 redraws instead of 250." },
      { tag: "perf", text: "Saving your work waits until the pen has been still for 2.5 seconds. It used to start right as your next stroke did, and on a big photo a save keeps the engine busy for a second or more." },
      { tag: "perf", text: "The brush circle follows the mouse without redrawing the whole editor every time it moves." },
      { tag: "infra", text: "Tested hard before shipping: twelve big photos, eight layers each, masks, forty shapes, twenty-five pins, undo and redo, switching photos and reloading — in real Chrome too." },
    ],
  },
  {
    version: "v9.18",
    date: "2026-10-06",
    headline: "Connectors stay joined, circles stretch into ovals, and the gallery loads like the rest of the app.",
    entries: [
      { tag: "feature", text: "An arrow you join to a shape with Connect stays on the same point of the shape when you move it, resize it or turn it. One undo puts both back." },
      { tag: "feature", text: "Disconnect puts a ✕ on every joined end. Press one and that connector is gone." },
      { tag: "feature", text: "Drag the handle on the left of a circle and it stretches into an oval. It fills, turns and goes hand-drawn like any other shape." },
      { tag: "ui", text: "When photos are still loading, the gallery goes to placeholders as one piece — header, arrows and tiles — and comes back without anything moving. The same way the Tools card does during a slow switch." },
      { tag: "ui", text: "Every tool panel uses the same layout now: the same header, the same gaps, the same label spacing. Twenty-odd one-off buttons became the shared one." },
      { tag: "ui", text: "Levels, Resize and Canvas Size show the same small dot as Adjustments when this photo has been changed, with a reset beside it." },
      { tag: "fix", text: "Saved colors in the color picker now tell a screen reader which one is picked." },
      { tag: "feature", text: "New in Settings › Beta: history forks. Undo a few steps, make an edit, and the steps you undid are kept as a branch you can go back to." },
      { tag: "infra", text: "6.3 GB of backup files that nothing pointed at any more were cleaned out of cloud storage. Every file still in use was kept." },
      { tag: "ui", text: "Every blog post has a narrated version now, in a player under the title. Nothing downloads until you press Play." },
      { tag: "ui", text: "The OpenRaster sample file has a horse trotting across the field." },
    ],
  },
  {
    version: "v9.17",
    date: "2026-10-06",
    headline: "Thirty diagram shapes, a bar that duplicates and connects them, and fast drags that always land.",
    entries: [
      { tag: "feature", text: "Create → Arrows & Shapes has thirty new shapes: the flowchart set from Lucidchart and draw.io — terminator, data, document, database, delay, display, merge, off-page connector and the rest — plus cloud, callout, cube, note, pentagon, octagon and five block arrows." },
      { tag: "feature", text: "Every one of them fills, turns by its handle and goes hand-drawn with the Sloppiness slider, the same as a rectangle." },
      { tag: "feature", text: "Select a shape and a bar hangs under it: Apply, Cancel, Duplicate and Connect." },
      { tag: "feature", text: "Duplicate puts eight arrows around the shape. Each press lays another copy that way, and each arrow counts from the original — press right twice for two marching right, then down for one below." },
      { tag: "feature", text: "Connect turns the arrows into pigtails. Drag from one onto another shape and an arrow joins them, snapped to the nearest of its eight points. A flowchart, by hand, in a photo editor." },
      { tag: "rust", text: "The diagram shapes are drawn by the engine from one table of tiny programs, so stroke, fill, rotation and the hand-drawn wobble all work without new code per shape. The saved edit format didn't change." },
      { tag: "fix", text: "Drawing thirty shapes as fast as you can used to land about twenty — the rest were dropped while the engine caught up. Every press is held now and replayed in order. Thirty in, thirty out." },
      { tag: "fix", text: "Plugin formats are back in the Download dialog. Since v9.14 every plugin format that wasn't a layered file had quietly lost its tile." },
      { tag: "ui", text: "The folded section at the bottom of Shapes and Text says Placement, because that's what's in it. The word Advanced is gone." },
      { tag: "ui", text: "Every dialog with a second step — New Canvas, Create AI Image, Selected Image, All Images — has the same header: back on the left, the title in the middle, close on the right." },
      { tag: "ui", text: "Settings has a real Sign in button on the right of its footer, not just a small person icon." },
      { tag: "infra", text: "Five browser tests that had gone red without anyone seeing are green again, and they run on every pull request now." },
    ],
  },
  {
    version: "v9.16",
    date: "2026-10-05",
    headline: "Share links obey the online switch, cloud storage has a real limit, and everything underneath is up to date.",
    entries: [
      { tag: "fix", text: "With “Everything in your browser” on, the Share link button now says why it can't make a link, and nothing is uploaded. Before, a share link was the one upload that ignored the switch." },
      { tag: "fix", text: "Escape closes the Restore Settings question instead of doing nothing." },
      { tag: "fix", text: "An admin is never shown AI tools as unlocked and then refused by the server." },
      { tag: "feature", text: "Cloud storage has a limit the server enforces: 100 MB signed in, 5 GB on Pro." },
      { tag: "infra", text: "A tool that finds stored files nobody's edits point at any more. It only reports for now; nothing is deleted until I've read what it found." },
      { tag: "infra", text: "Five old database tables from before the Rust engine are gone. Nothing used them." },
      { tag: "rust", text: "45 Rust crates updated, and the PNG decoder moves to png 0.18." },
      { tag: "infra", text: "Package night: React 19.3, Convex 1.46, framer-motion 14, react-router 8 on this site, and the service-worker plugin 2.0." },
    ],
  },
  {
    version: "v9.15",
    date: "2026-10-05",
    headline: "The contact form sends your message itself now.",
    entries: [
      { tag: "fix", text: "The contact form used to hand your message to your own mail app — and if you didn't have one set up, it went nowhere. It now goes straight to my inbox, and says so if it can't." },
      { tag: "ui", text: "The footer says where it's made: Made with ♥ from Florida." },
      { tag: "infra", text: "Every npx in the docs and configs is pnpm exec now." },
    ],
  },
  {
    version: "v9.14",
    date: "2026-10-05",
    headline: "Round corners on any shape, two new things to try in Beta, and Auto Compress stops making files bigger.",
    entries: [
      { tag: "feature", text: "Rectangles, diamonds, triangles and stars can have rounded corners. Drag the Corner radius slider to round them all, or drag a corner dot on the shape — hold Shift to round just that one." },
      { tag: "rust", text: "Rounding is done in the engine and saved in the edit history, so it survives a reload, a duplicate and a resize. Sketchy shapes keep their wobble around the curve." },
      { tag: "feature", text: "New in Settings › Beta: Photo info, handled by the engine. Your photos' camera info is read, stripped and kept by the Rust engine and checked against the old way on every photo — if they ever disagree, you get the old result." },
      { tag: "feature", text: "New in Settings › Beta: PageSpeed budget. Each photo is measured against the size Google actually allows for it, bytes per pixel, instead of a made-up score." },
      { tag: "fix", text: "Auto Compress no longer writes a “compressed” file back over your original when it came out bigger. It happened to a q60 JPEG, quietly, 11% heavier." },
      { tag: "fix", text: "The Quality slider moves both ways again, and Quality and Method say when they can't change anything instead of pretending to." },
      { tag: "ui", text: "The In the Works page's “try it” links open the editor with that Beta feature already switched on, and the ⌘K button in the site's nav finally looks like a button." },
      { tag: "infra", text: "vite, Tailwind and zustand are up to date, and a few dozen dead exports are gone." },
    ],
  },
  {
    version: "v9.13",
    date: "2026-10-05",
    headline: "Switching photos says it's loading, a big import shows its tiles arriving, the app opens on a splash instead of a blank page, and nothing waits for ever.",
    entries: [
      { tag: "ui", text: "A slow photo switch dims the canvas under “Loading IMG_0427,” and the Tools footer says the same, so the numbers on screen never belong to the photo you just left." },
      { tag: "feature", text: "Change Brightness, Contrast or Saturation and a dot sits beside it with a reset button, so you can see what this photo has had done to it." },
      { tag: "ui", text: "Import a pile of photos and each one gets a placeholder tile in the gallery until it's ready — on the phone too." },
      { tag: "perf", text: "On a slow connection the editor sat on a blank page for six seconds. The splash is up in about one and a half now." },
      { tag: "fix", text: "Every flow that waits now finishes, fails with a reason and a Try again, or times out — the AI tools, Download, Download All, .ora import and the Batch tools. Nothing spins for ever." },
      { tag: "fix", text: "Download All shows its progress, skips a photo it can't read instead of failing the whole ZIP, and says how many it skipped." },
      { tag: "fix", text: "A failed cloud backup says so in the status bar until the next one lands, and a build with no keys can open Settings › Sync and Shared without crashing." },
      { tag: "infra", text: "Fourteen end-to-end tests that only ever ran on a laptop now run on every PR, and the repo lost 17.6 MB of screenshots nothing pointed at." },
    ],
  },
  {
    version: "v9.12",
    date: "2026-10-05",
    headline: "Every photo in Batch's grid gets its own Exception checkbox, and one floating bar serves the canvas.",
    entries: [
      {
        tag: "feature",
        text: "Every photo in the Batch grid has its own Exception checkbox now, not just the open one. Tick the fourth and sixth right where you're looking — it's the same mark as the gallery checkbox.",
      },
      {
        tag: "ui",
        text: "A bar under the grid counts the photos and the exceptions, and a gallery bigger than the grid pages through with ‹ ›, eleven at a time. The “+N more” badge is gone.",
      },
      {
        tag: "ui",
        text: "That bar and Perspective's Apply · Reset · Cancel are the same component now, so every floating bar on the canvas looks and behaves the same.",
      },
    ],
  },
  {
    version: "v9.11",
    date: "2026-10-04",
    headline: "Batch gets Exceptions on every tool, Crop is called Crop again, and the shape menu stops opening on a line.",
    entries: [
      {
        tag: "feature",
        text: "Tick photos in the gallery and they're Exceptions — the checkbox says so while Batch is open, and there's a matching Exception checkbox on the canvas. Every Batch tool, Logo, Text, Crop, Rename and AI Rename, has a Main | Exceptions switch, the same toggle as Tools | Gallery | Review.",
      },
      {
        tag: "feature",
        text: "Crop keeps a crop for each group and one button does both: “Crop 8 to 1:1 · 2 to 4:5.” Photos 4 and 6 can be 4:5 while the rest of the carousel is square.",
      },
      {
        tag: "ui",
        text: "Bulk is gone. The tile is called Crop again, its hover says what it does, and the second grid of thumbnails in the Tools panel is deleted — the gallery you already have is where you pick.",
      },
      {
        tag: "ui",
        text: "Logo and Text count the group they're about to change — “Apply Logo to 8 Images” — instead of claiming All.",
      },
      {
        tag: "fix",
        text: "Rename matched new names by position across the whole gallery, which would have renamed the wrong photos on a subset. It matches by photo now.",
      },
      {
        tag: "fix",
        text: "Right-clicking a shape opened the canvas menu on a bare separator line. It opens on Bring to Front now.",
      },
      {
        tag: "infra",
        text: "The marketing pages catch up with Batch: Crop and Exceptions are named, and AI Rename is described as what it is — colors, tone and a rough subject, not a model.",
      },
    ],
  },
  {
    version: "v9.10",
    date: "2026-10-03",
    headline: "Batch's crop tile is now Bulk: hold a photo out of the pass, and the Command Palette moves down the right-click menu.",
    entries: [
      {
        tag: "feature",
        text: "Batch's crop tile is now called Bulk, and its panel opens with a picker of your own thumbnails, numbered in gallery order. Click one and it's held out of the pass — not cropped, not resized, not touched — while the rest of the gallery still gets the same crop.",
      },
      {
        tag: "ui",
        text: "The crop button and the progress count stop claiming “All” the moment anything is held out. “Crop All Images to 1:1” becomes “Crop 4 of 6 to 1:1,” and a held photo shows no crop frame and no shading, because a frame you can't apply is a broken control.",
      },
      {
        tag: "ui",
        text: "The right-click menu's Command Palette entry moved from the top of the menu down to just above Delete image.",
      },
      {
        tag: "fix",
        text: "A shape-stacking menu was drawing either a doubled separator line or none at all next to a right-clicked shape. It now draws exactly one.",
      },
      {
        tag: "infra",
        text: "Both new test suites were mutation-killed before they shipped — written to fail if the hold-out logic silently did nothing, not just to pass it.",
      },
    ],
  },
  {
    version: "v9.9",
    date: "2026-10-02",
    headline: "A phone stops downloading the engine, and a build with no keys boots.",
    entries: [
      {
        tag: "perf",
        text: "On a screen under 600px wide, the Rust engine is no longer downloaded at all. A phone can open the app, pick photos, add and delete them, see thumbnails and download one without ever fetching 829,721 bytes of WebAssembly it has nothing to do with. The one value a phone actually needed from Rust — how many photos it may hold — now comes from the tier table instead.",
      },
      {
        tag: "perf",
        text: "Widen the window past 600px and the engine loads, then the photo you had open goes into the editor through exactly the path a gallery click has always taken. The decision is made once when the page loads and only ever goes one way: narrowing a desktop window later never throws away an engine that is already there.",
      },
      {
        tag: "fix",
        text: "A build with no cloud keys crashed on load and showed a blank screen. Six hooks asked for Convex with nothing to answer them, and that throws rather than returning empty. Working logged-out is a supported path, not a degraded one, so this was the whole app missing for anyone running it without an account set up. The hooks now read as signed-out with nothing to fetch when there are no keys.",
      },
      {
        tag: "fix",
        text: "A photo downloaded on a phone now gets the file extension its format actually says — .jpg, .png, .webp — instead of whatever it had before.",
      },
      {
        tag: "infra",
        text: "There is a test harness that builds the app with no keys at all and boots it at phone and desktop width, which is what was missing: every other harness filled in placeholder keys, and that is precisely what hid the crash above.",
      },
      {
        tag: "fix",
        text: "The build stopped printing an \u201CUnexpected token\u201D warning. Three code comments happened to quote a class name, and the stylesheet scanner cannot tell a comment from the real thing.",
      },
    ],
  },
  {
    version: "v9.8",
    date: "2026-10-01",
    headline: "The star fills in, and the photo’s name is the footer of the whole Tools card.",
    entries: [
      {
        tag: "feature",
        text: "Fill was a rectangle-and-circle feature. The diamond, the triangle and the star drew their outlines and stopped, so a star was always hollow and the Fill section hid itself when you picked one. All five shapes with an inside take all four fills now — None, Solid, Gradient, Pixelate. The line is the one shape without the section, because it has no inside.",
      },
      {
        tag: "rust",
        text: "A polygon’s fill is clipped by its own outline rather than its box, using the same vertex list the engine strokes — so the corners a star’s points miss stay empty, and the fill and the outline cannot disagree. A 7-point star fills seven points.",
      },
      {
        tag: "rust",
        text: "Turn a filled shape and the fill turns with it, gradient direction and pixelate grid included. It rides the same warp route the filled rectangle already used instead of getting rotation code of its own.",
      },
      {
        tag: "ui",
        text: "The photo’s name moved again, and further. Last release it sat under the controls, but only on the five panels that belong to a photo, and it scrolled away with them. It is the Tools card’s own footer now — one 20px line on the bottom edge, on every tool, outside the scroller. It cannot scroll out of sight, and it stays readable while a photo is switching.",
      },
      {
        tag: "ui",
        text: "The Layers summary next to it dropped its bold, so two footers that are the same kind of thing finally read like it. Both are one shared 20px strip now instead of two copies of the same rules.",
      },
      {
        tag: "ui",
        text: "Buttons have two settings instead of one crowded one: what they look like, and how big they are. Seventy places that use a button could not say “ghost” without also saying how big — now they can.",
      },
      {
        tag: "ui",
        text: "Guides’ H, V, Clear and Lock sit two-by-two instead of in a row, which buys each one real width — 51px to 109px.",
      },
      {
        tag: "fix",
        text: "The features page never documented shape fill at all — not even the rectangle-and-circle version that shipped long ago. It does now.",
      },
      {
        tag: "fix",
        text: "What’s coming said the Photoshop plugin had nowhere to download it from. That stopped being true when it went public, so the page says where it is.",
      },
    ],
  },
  {
    version: "v9.7",
    date: "2026-10-01",
    headline: "The photo\u2019s name sits under its controls, History can be closed, and the Stroke Stabilizer is out where you can see it.",
    entries: [
      {
        tag: "ui",
        text: "Every per-photo panel used to shout its photo across the top \u2014 \u201c1 of 12 \u00b7 ZRG0M\u201d, in bold. It moved underneath the controls as a quiet footer, the same one Layers has had all along.",
      },
      {
        tag: "ui",
        text: "History was the only section in Review you could not close. It has the same \u2715 as Reselect, Layers, Histogram and Combine now.",
      },
      {
        tag: "ui",
        text: "The Stroke Stabilizer was hidden inside Advanced, which is no place for something you want to reach while you paint. It is out in the open. Advanced holds Placement instead, at the foot of Shapes and Text.",
      },
      {
        tag: "ui",
        text: "Seven buttons in the gallery bar were a size that existed nowhere else in the app. They are the standard size now. The narrow three-up tile grid keeps its tighter padding, because a narrow column is a real constraint.",
      },
      {
        tag: "fix",
        text: "The website had fallen behind the app. Batch Crop, plugins and SVG-to-SVG sat on the features page as raw documentation lines filed under the internals, the architecture page still said saved work was at format v8, and the annotate page listed arrows, boxes, circles and lines \u2014 no diamonds, no triangles, no stars, and no word that any shape turns.",
      },
    ],
  },
  {
    version: "v9.6",
    date: "2026-09-30",
    headline: "A triangle, a star with as many points as you want, a handle to turn any shape, and a door for plugins.",
    entries: [
      {
        tag: "feature",
        text: "Shapes gained a triangle, and a star whose point count you pick \u2014 anywhere from 3 to 12.",
      },
      {
        tag: "feature",
        text: "Every shape now has a hook under its box. Drag it to turn the shape, and hold Shift to snap to 15\u00b0. A line turns by its endpoints instead. A turned shape stays crisp and keeps its fill, because the angle is kept beside the upright box rather than baked into the pixels.",
      },
      {
        tag: "feature",
        text: "A pasted region turns too, before it lands. Move it, resize it, turn it, then commit \u2014 and it comes out smooth, not jagged.",
      },
      {
        tag: "feature",
        text: "Settings \u203a Plugins. A plugin is one file from outside Image Horse that you add yourself, from a file or a link. It stays in that browser on that device, nothing is fetched on its own, and everything is off until you switch it on. A plugin that adds a file format puts its format in the Download dialog and in Import / Export; opening a file always makes a new photo, never replacing the one you have open.",
      },
      {
        tag: "feature",
        text: "The first plugin is Photoshop PSD, in and out, and it lives in its own repository. It is built and working, with nowhere to download it from yet.",
      },
      {
        tag: "ui",
        text: "The Batch and Edit panels use one button, one field and one tile grid throughout, instead of each panel having its own.",
      },
      {
        tag: "ui",
        text: "The Dev Tests tab is gone from Settings. It opened dialogs in isolation for development and had no reason to be there.",
      },
      {
        tag: "fix",
        text: "With a plugin added, its tile in the Download dialog lit up but clicking it did nothing. Nobody could have hit this \u2014 no plugin had been released \u2014 but it would have been the first thing anyone tried.",
      },
      {
        tag: "rust",
        text: "The engine turns a shape by rotating its outline points rather than its pixels, so a turned shape has the same crisp edges as an upright one. Rotated pastes resample properly on commit. The engine is 828,248 bytes, 31,752 under its ceiling.",
      },
      {
        tag: "infra",
        text: "Saved work moved to op-log v9. Documents saved by older builds still open; a build older than this one cannot read what this one saves.",
      },
    ],
  },
  {
    version: "v9.5",
    date: "2026-09-30",
    headline: "Switching photos fast no longer loses or mixes up your edits, SVGs come back out as SVGs, and AVIF is a real AVIF.",
    entries: [
      {
        tag: "fix",
        text: "Edit a photo, then page through the gallery fast, and the gallery could light one photo while the canvas showed another. Worse, the saved copy of the first photo could end up with the second one\u2019s pixels. That\u2019s fixed. An edit you let go of an instant before a switch is kept too; it was lost 6 times in 12 before.",
      },
      {
        tag: "fix",
        text: "A crop box, a selection or an object-removal stroke from the last photo no longer follows you to the next one. Apply Crop used to stay armed with the old photo\u2019s coordinates.",
      },
      {
        tag: "ui",
        text: "The panels that belong to one photo now say which photo: \u201c1 of 2 \u00b7 checker\u201d. The line lights up on every switch. The controls lock while the next photo loads, and on a slow switch they turn into skeletons in place.",
      },
      {
        tag: "feature",
        text: "Upload an SVG, crop it, and download it as an SVG, alone or zipped with the others. Only the frame changes, so the drawing stays a vector. The SVG is kept for the session; reload and the SVG tile turns off until you upload it again.",
      },
      {
        tag: "feature",
        text: "AVIF export writes a real AVIF. Asking for one used to hand you a PNG. The encoder is about 3.5 MB and loads the first time you export an AVIF, not before.",
      },
      {
        tag: "feature",
        text: "Batch \u203a Crop: let go of the frame and the other photos shade what they will lose. Hold Shift while you drag to break the ratio. Enter crops all of them.",
      },
      {
        tag: "ui",
        text: "Combine (New, Add, Subtract, Intersect) moved from Select to Review. Click a text box or a shape in the list and its outline becomes the selection.",
      },
      {
        tag: "ui",
        text: "Download, Copy or Share is called Export now. The formats sit under \u201cImage format\u201d, ORA and PSD under \u201cLayered file\u201d, and Download, Share link and Clipboard have icons. The PSD tile says \u201cActivate with plugin\u201d.",
      },
      {
        tag: "fix",
        text: "Dropping several photos on the New dialog imported each one twice. Once now.",
      },
      {
        tag: "rust",
        text: "The engine no longer panics when the panels read annotations while a saved photo is being rebuilt. The wasm is 250 bytes smaller: 820,341.",
      },
      {
        tag: "infra",
        text: "Spacing, corner radius and raw <button> counts are CI ratchets now, so they can only go down. Counted from the code\u2019s syntax tree, so a comment can\u2019t trip them. No pixels changed.",
      },
    ],
  },
  {
    version: "v9.4",
    date: "2026-09-29",
    headline: "Batch \u203a Crop: every photo the same shape for a carousel, and you pick what each one keeps.",
    entries: [
      {
        tag: "feature",
        text: "Batch \u203a Crop cuts every loaded photo to one ratio at once \u2014 1:1, 4:5, 3:4, 4:3, 3:2, 16:9 or 9:16 \u2014 and to one width if you want it: 1080px, 1440px, or each photo\u2019s own size. Pick 4:5 at 1080 and every slide comes out 1080\u00d71350, so a carousel lines up.",
      },
      {
        tag: "feature",
        text: "The preview shows the crop. Drag the frame to move it, drag a corner to make it smaller (the ratio stays locked), or use the arrow keys and + / \u2212. Each photo keeps its own frame, so you can click through the gallery and frame every slide before you crop. Photos you don\u2019t touch use the nine-cell grid.",
      },
      {
        tag: "fix",
        text: "Cropping again starts from each photo\u2019s original framing, not from the last crop, so switching from 1:1 to 4:5 and cropping again gets the whole photo back. The open photo\u2019s crop is one undo.",
      },
      {
        tag: "ui",
        text: "New Canvas, Create AI Image and Download share one panel design. Download, Copy or Share now starts with a choice: this image, or all of them.",
      },
      {
        tag: "fix",
        text: "Download All wrote a photo you hadn\u2019t edited in whatever format you uploaded it in, whatever you picked. Every photo comes out in the format you choose now, and the button says which: \u201cDownload 3 as WEBP\u201d. A photo already in that format is copied as it is.",
      },
      {
        tag: "infra",
        text: "The old Netlify address sends you to edit.imagehorse.app, and Netlify no longer builds anything. One host, one build.",
      },
    ],
  },
  {
    version: "v9.3",
    date: "2026-09-28",
    headline: "A resize no longer makes a photo heavier, and a “Photo only” ZIP has no white line.",
    entries: [
      {
        tag: "fix",
        text: "A \u201cPhoto only\u201d ZIP came out with every photo framed in a thin white line. Saving a photo after a resize or a compression was writing the Canvas border into the stored file, and the ZIP copies that file as it is. The stored file is just the photo now; the border is added when you ask for it and not before. Reopening a photo no longer nests one border inside another, either.",
      },
      {
        tag: "fix",
        text: "Apply Resize made photos heavier. It re-encoded at full quality, so a 33 KB JPEG cut to half its width came back at 154 KB and its PageSpeed score fell from 99 to 88. It keeps the quality the file was last saved at now, and a resize that removes pixels never hands back a bigger file: the same photo comes back at 32 KB.",
      },
      {
        tag: "fix",
        text: "The PageSpeed score and the gallery\u2019s size badges read the file you actually have, including after several edits in a row, instead of an estimate made before the save landed.",
      },
      {
        tag: "ui",
        text: "Everything that can reach a server is one list now. Settings \u203a Security, the online switch, the home page\u2019s table and the privacy policy all read it, so they can\u2019t disagree \u2014 and a test fails if the privacy policy stops naming one of them.",
      },
      {
        tag: "ui",
        text: "Sync says what it\u2019s doing in the status line: up to date and since when, an empty account with a button to send your settings, or syncing in another tab. A failure shows there too, with a Retry, instead of in a toast that disappears.",
      },
      {
        tag: "fix",
        text: "On a phone, the desktop editor waiting under the phone layout stayed in the tab order \u2014 27 invisible controls a keyboard could land on once you added a photo. It\u2019s zero now.",
      },
      {
        tag: "feature",
        text: "A third blog post: \u201cWe spent a month taking the file apart. It got 556 lines longer.\u201d What code entropy looks like in a file you\u2019re actively refactoring, what a line count that only goes down did and didn\u2019t fix, and why the file is still bigger than when we started. Its figures move.",
      },
      {
        tag: "ui",
        text: "The blog reads on a 320px phone. Figure labels that piled on top of each other are hidden there \u2014 the caption under each figure says the same thing \u2014 and the menu bar\u2019s \u201cImage Horse\u201d no longer gets cut to \u201cImage Ho\u201d below 350px.",
      },
    ],
  },
  {
    version: "v9.2",
    date: "2026-09-27",
    headline: "The Select panel's Refine section is readable, and Pro signups are closed.",
    entries: [
      {
        tag: "ui",
        text: "Refine was one button and five sliders stacked two across. It is six tiles now \u2014 Clean Up, Islands, Holes, Smooth, Feather, Expand \u2014 and a single slider that edits whichever tile is open. Same five operations, same ranges.",
      },
      {
        tag: "ui",
        text: "Remove Object moves into the Selection grid as its sixth tile, filling a cell that had been empty since September 11th and taking a whole section with it.",
      },
      {
        tag: "fix",
        text: "Pro signups are closed. Nobody can start a subscription \u2014 the button is gone and the server refuses the call behind it. Anyone who already has one can still open the billing portal and cancel.",
      },
      {
        tag: "infra",
        text: "Every push used to build both halves of the site, so a marketing typo ran the editor's three-minute Rust build. Each now skips what it cannot affect: a third fewer builds, measured across September.",
      },
      {
        tag: "ui",
        text: "AppShell lost another 152 lines \u2014 the blur brush, the download dialog's format logic, and the rule that sizes the brush ring each moved into a piece of their own.",
      },
      {
        tag: "infra",
        text: "The marketing site's tokens, class names and components are now a design system, so a mockup of a page comes back written in the same names the site already uses.",
      },
    ],
  },
  {
    version: "v9.1",
    date: "2026-09-26",
    headline: "The app tells you when a stroke will change a mask.",
    entries: [
      {
        tag: "ui",
        text: "Painting a mask says so in three places now \u2014 the tile you pressed, a line in the status bar, and the brush ring itself, which turns the colour it is about to paint. Black hides, white reveals.",
      },
      {
        tag: "ui",
        text: "Every tool panel is laid out the same way: the same header, the same rows, and the settings most strokes never need folded into one Advanced section at the foot.",
      },
      {
        tag: "infra",
        text: "Eleven engine exports nothing called are gone, and the drawing, cursor and preview code came out of two very large files into their own. The engine is 5,255 bytes smaller and nothing on screen changed.",
      },
    ],
  },
  {
    version: "v9.0",
    date: "2026-09-26",
    headline: "The cards at the foot of every page sit right.",
    entries: [
      {
        tag: "ui",
        text: "The four cards that close every page no longer touch the footer. They sat flush against it on the Trail Log, the blog, the .ora pages and the Learn pages \u2014 a gap of zero. It is 96px now, the same figure the rest of the site uses.",
      },
      {
        tag: "ui",
        text: "No card runs past four lines. The blog cards were falling back to the post\u2019s search-result description and running six lines beside neighbours running two; they use the post\u2019s headline instead, which is shorter and was already written.",
      },
    ],
  },
  {
    version: "v8.99",
    date: "2026-09-26",
    headline: "Every page says where to go next, and the .ora viewer saves.",
    entries: [
      {
        tag: "feature",
        text: "The .ora viewer on the OpenRaster page saves what you opened: a flat PNG, a layered PSD, or a fresh .ora. Hide and reorder layers first. It all happens in the tab \u2014 nothing is uploaded.",
      },
      {
        tag: "feature",
        text: "Three new pages answer what people actually type: what a .ora file is, how to turn one into a PNG, and how to turn one into a PSD.",
      },
      {
        tag: "feature",
        text: "Every learn page, every .ora page and every blog post now ends with four cards pointing somewhere useful. Which four depends on the page, and they stay the same between visits.",
      },
      {
        tag: "ui",
        text: "The Trail Log shows fifteen releases a page instead of all 246 at once. Picking a month starts you back at page one.",
      },
      {
        tag: "ui",
        text: "Every either/or control is a named radio group now: one Tab stop, arrow keys between the options, and the choice is read out.",
      },
      {
        tag: "fix",
        text: "Settings \u203a Shared looks like the rest of Settings, and its delete confirmation opens above the panel instead of behind it.",
      },
      {
        tag: "feature",
        text: "The Download dialog offers ORA. Alt+C toggles A/B Compare.",
      },
      {
        tag: "feature",
        text: "Every page in the sitemap carries a date, /coming-soon is now /in-the-works, and there is a horse on the 404 page.",
      },
      {
        tag: "infra",
        text: "Gates run one way and are tested against a failure they have to catch. The wasm size ceiling and the lib.rs line ratchet are gone \u2014 they measured the wrong thing.",
      },
    ],
  },
  {
    version: "v8.98",
    date: "2026-09-24",
    headline: "Refine a selection, then turn it into a mask.",
    entries: [
      {
        tag: "feature",
        text: "Clean Up on the Select panel drops specks, fills pinholes, smooths the edge and pulls it in a pixel, in one step you can undo.",
      },
      {
        tag: "feature",
        text: "The Refine sliders do the same things one at a time. Move one and you see the result first, with the Selected readout showing what it cost. Apply is one undo step.",
      },
      {
        tag: "feature",
        text: "Add mask asks what to start from: show the layer, hide it, reveal the selection or hide it. Feather softens the edge, and the mask brush opens straight after.",
      },
      {
        tag: "feature",
        text: "Name the file in the export dialog before it downloads. The name is cleaned up for every operating system, and the extension always matches the format.",
      },
      {
        tag: "rust",
        text: "The refine operations are integer and run in the engine, so every machine selects exactly the same pixels.",
      },
      {
        tag: "fix",
        text: "The Combine button called New shared its name with the New image button for screen readers. It is New selection now.",
      },
    ],
  },
  {
    version: "v8.97",
    date: "2026-09-24",
    headline: "Open a .ora file in your browser, and see every layer.",
    entries: [
      {
        tag: "feature",
        text: "/openraster: drop any .ora on the page and every layer is unzipped and drawn in the tab. Nothing is uploaded, and it keeps working with the network off. Toggle layers, look at the file's own flattened copy, save any layer as a PNG.",
      },
      {
        tag: "feature",
        text: "The page opens on a five-layer sample, so there is something to look at before you have a file. Download it and open it in Krita or GIMP.",
      },
      {
        tag: "perf",
        text: "The viewer uses the browser's own PNG decoder, every layer at once: 60 MB of layers in 0.4 seconds. The engine's decoder measured five times slower and would have cost 354 KB to download, so the page ships without it. Its own code is 8.5 KB.",
      },
      {
        tag: "ui",
        text: "Every file gets an archive check, and a note before you import when a layer is offset, undersized, grouped or blended, because the editor's importer handles none of those yet.",
      },
      {
        tag: "ui",
        text: "The guide under the viewer: what a .ora is, what is inside, how to export one from Image Horse and import it back, what survives the round trip, and where else it opens.",
      },
      {
        tag: "infra",
        text: "OpenRaster (.ora) is in the Learn menu, the phone menu, ⌘K, the footer and the sitemap, with its own share card. Five questions are on the page and in its structured data, from one list.",
      },
      {
        tag: "feature",
        text: "Select: drag Tolerance and the selection re-runs live from the same click, one undo step for the whole drag. A \"Selected 18.4% · 2.1 MP\" readout under the sliders and in the status bar. Intersect joins New, Add and Subtract.",
      },
      {
        tag: "rust",
        text: "Engine 816,594 bytes, up 2,162 for the selection retune record and the coverage query.",
      },
    ],
  },
  {
    version: "v8.96",
    date: "2026-09-24",
    headline:
      "Home is in the menu, the WEBGPU cubes are real 3D, and a horse trots in the footer.",
    entries: [
      {
        tag: "feature",
        text: "The WEBGPU word on the home page is 103 lit cubes now. Hover to ripple them, drag to scatter them, press any key to knock them loose. The line under it says what your machine actually drew them with: WebGPU, WebGL 2, or nothing.",
      },
      {
        tag: "feature",
        text: "A low-poly horse trots beside \"Your pictures, your computer.\" at the foot of the home page, on computers with a mouse. A phone never downloads it.",
      },
      {
        tag: "perf",
        text: "Neither graphic costs the first page load. three.js arrives only when the cubes or the horse come near the screen.",
      },
      {
        tag: "ui",
        text: "\"Being built now\" sits between the cubes and the blog: the five things in progress, with a Beta badge on the two you can already switch on.",
      },
      {
        tag: "ui",
        text: "Home is in the menu bar. On a phone the menu opens with Home, Contact and Pricing as a group of their own, instead of a tall card that pushed Contact off the screen.",
      },
      {
        tag: "ui",
        text: "\"More coming\" in the Tools menu is a real card instead of faint text in an empty box, and the ⌘K button lost its stray white ring.",
      },
      {
        tag: "infra",
        text: "The contact form can send straight to the inbox once a form key is set. Until then it opens your mail app, as it always has.",
      },
    ],
  },
  {
    version: "v8.95",
    date: "2026-09-24",
    headline:
      "The whole marketing site is redrawn — every page, in the new design, with the cream boards and the numbered callouts on the screenshots.",
    entries: [
      {
        tag: "ui",
        text: "Every page is rebuilt to the new design: Home, Pricing, Features, Trail Log, Blog and its posts, About, Contact, Architecture, Privacy, Terms, the footer, and the ten tool pages.",
      },
      {
        tag: "ui",
        text: "The light boards arrive — the register-like blocks that sit on the dark page: the feature grid, the pricing matrix, what runs where, and what's coming.",
      },
      {
        tag: "feature",
        text: "The screenshots on the home page carry their callouts again: numbered pins on Presets, the Original/Edited split, Compress All, the magic wand, the Stroke Stabilizer and History. On a phone the pins stay on the picture and the notes read as a list underneath.",
      },
      {
        tag: "ui",
        text: "The Tools and Learn menus now draw their tall card at exactly the same size, so the menu stops resizing as you move between them.",
      },
      {
        tag: "feature",
        text: "Every page has its own share card now — 21 of them, the horse on each, set in the same typeface as the site. Before, only five pages had one.",
      },
      {
        tag: "fix",
        text: "The architecture page was describing 8 of the 14 tables that actually exist, and had the op-log format a version behind. It now lists all 14, field for field, and says plainly which five nothing uses any more.",
      },
      {
        tag: "fix",
        text: "Dates read as US formats throughout, and the machine-readable ones stay in the markup for crawlers.",
      },
      {
        tag: "infra",
        text: "Each page owns its own stylesheet instead of one shared file, so a change to one page cannot reach another.",
      },
    ],
  },
  {
    version: "v8.94",
    date: "2026-09-24",
    headline:
      "The ten tools in the new menu have pages now. Every one of those links was a dead end, and a dead end on this host is a blank white page.",
    entries: [
      {
        tag: "fix",
        text: "The Tools menu linked to ten paths that had no page behind them — /photo-editor, /blur-image and eight more all returned a hard 404. They are real pages now.",
      },
      {
        tag: "fix",
        text: "Menu links were plain anchors, so every click was a full page load that went to the host instead of the router. They are router links now, which is also why the site's own 404 never got a chance to show.",
      },
      {
        tag: "feature",
        text: "Ten tool pages: what each one does, whether it runs on your machine or needs a server, and where to go next.",
      },
      {
        tag: "feature",
        text: "What's coming — sixteen entries in three states, being built, decided, or thinking about it. No dates.",
      },
      {
        tag: "ui",
        text: "The menu panel keeps its height whether a column holds one tool or two, so it stops resizing as you move across it.",
      },
      {
        tag: "infra",
        text: "The menu and the tool pages read one list, so a blurb cannot say one thing in the menu and another on the page.",
      },
    ],
  },
  {
    version: "v8.93",
    date: "2026-09-24",
    headline: "Layer mask brush stays on the Layers panel — Photoshop X key, adjustable size and feather. Marketing nav becomes a mega-menu.",
    entries: [
      {
        tag: "feature",
        text: "Layer mask painting now happens on the Layers panel itself, not on the Paint brush. A brush section appears inside the mask row with size, feather and hide/reveal controls. Hit X to swap black and white while painting, same as Photoshop. The Layers panel stays mounted the whole time.",
      },
      {
        tag: "fix",
        text: "The Toggle Mask Edit button morphs to read 'Painting mask' once you're in edit mode, making the active state obvious without a second button. The async toggle no longer got stuck in an always-on state by comparing a Promise to a number.",
      },
      {
        tag: "ui",
        text: "Marketing site nav replaced with a mega-menu: Tools and Learn dropdowns, feature cards that preview descriptions on hover, and a full-screen mobile sheet with card grids. All tool and learn pages are linked for crawlability.",
      },
    ],
  },
  {
    version: "v8.92",
    date: "2026-09-23",
    headline: "A console snippet that hides everything but the photo and the A/B Compare divider, for screenshots at any zoom",
    entries: [
      {
        tag: "infra",
        text: "scripts/compare-clean-view.js: paste it into Chrome DevTools, run it, and the page is just the photo with the Compare divider three quarters across. Alt + = and Alt + - zoom, Esc puts everything back. Nothing in the app changed.",
      },
    ],
  },
  {
    version: "v8.91",
    date: "2026-09-23",
    headline: "A/B Compare lives in the top bar now, between New and Export, and works over every tool",
    entries: [
      {
        tag: "ui",
        text: "Compare used to be a button at the bottom of Enhance › Compress and nowhere else. It sits with New and Export now and stays put, so you can paint, crop or adjust and then drag the divider to see what changed against the photo you uploaded.",
      },
      {
        tag: "fix",
        text: "It grays out when there is nothing to compare: no photo, no stored upload to compare against, or the Batch editor, where one edit goes to every photo. Opening Batch closes the overlay instead of leaving it stuck on screen.",
      },
    ],
  },
  {
    version: "v8.90",
    date: "2026-09-22",
    headline: "Being an admin is a role now, not a higher price tier, and previewing another kind of account can only ever show you less",
    entries: [
      {
        tag: "infra",
        text: "There are three kinds of account — not signed in, signed in, paid — and running the place was quietly becoming a fourth. It is a role instead: an admin gets everything paid gets, server included, without granting themselves a plan or paying for one.",
      },
      {
        tag: "fix",
        text: "The app used to work out who the admin was by comparing your email inside the browser, against an address written into the code. The server decides now, from a list kept with the deployment — and if that list is missing, nobody is an admin.",
      },
      {
        tag: "ui",
        text: "Super User is now a way to look at the app as another kind of account, and it can only show you less than you are entitled to. It used to be able to show “paid” to an account that wasn’t, so the buttons appeared and the server then turned them down.",
      },
    ],
  },
  {
    version: "v8.89",
    date: "2026-09-22",
    headline: "“Everything in your browser” now stops photo uploads too, which is what that page always said it did",
    entries: [
      {
        tag: "fix",
        text: "Settings › Security promised that with the switch off your photos never leave this tab. Signed in, that wasn’t true: a flattened copy of every photo you edited was sent to your account, because that backup only checked whether you were signed in. It checks the switch now.",
      },
      {
        tag: "fix",
        text: "With the switch off — how it ships — nothing about a photo is uploaded, and a photo with no copy on this machine no longer reaches for one on the server. Turning the switch on brings both back.",
      },
      {
        tag: "ui",
        text: "Deleting a copy you already uploaded works either way: it sends nothing, and refusing it would strand your photos on a server you just asked the app to stop using. Security lists the backup, and the privacy policy says the same.",
      },
    ],
  },
  {
    version: "v8.88",
    date: "2026-09-22",
    headline: "Settings › Beta lets you switch on unfinished features for your own browser, and hand someone else a link that does the same for theirs",
    entries: [
      {
        tag: "feature",
        text: "Settings › Beta lists the unfinished things you can try early — today the Smart Brush, whose strokes stop at an edge, and blur on the graphics card. Both existed already; the only way in was typing a key into developer tools, so the only people who could were people who already knew the key.",
      },
      {
        tag: "feature",
        text: "Copy invite link hands someone a link that turns one feature on for the device they open it with. They can switch it off in the same place, or open the app with ?beta=none to clear them all.",
      },
      {
        tag: "infra",
        text: "These choices live in your browser and are never sent anywhere — no account, no id, no request. There is no way to know who is in a beta, which is the point, and also why feedback has to be asked for.",
      },
    ],
  },
  {
    version: "v8.87",
    date: "2026-09-22",
    headline: "Settings › Shared shows every share link you’ve made and how often it was opened, a link can switch itself off after a number of views or on a date, and the blog has a second post",
    entries: [
      {
        tag: "feature",
        text: "Settings › Shared lists every share link you’ve made: the image, how many times it was opened, when it was last opened, and a row of bars for the last 30 days. A link you copied used to be gone for good the moment you shared it.",
      },
      {
        tag: "feature",
        text: "Each link can stop after a number of views, on a date, or both. Hitting a limit pauses it and keeps the image, so raising the limit turns it back on. You can also pause, resume or delete a link by hand.",
      },
      {
        tag: "ui",
        text: "Opening a stopped link says why — turned off, expired, or reached its view limit — instead of “no longer available”. The image isn’t sent, and the visit isn’t counted.",
      },
      {
        tag: "infra",
        text: "Each opening is stored as a time and nothing else: no address, no browser, no account. The privacy policy says so.",
      },
      {
        tag: "feature",
        text: "A second blog post: “The hotel Wi-Fi died. The editor kept running.” Why editing keeps working with no network, and what that buys a ward, an operating room, or anyone whose work can’t wait for a signal. Its figures move.",
      },
    ],
  },
  {
    version: "v8.86",
    date: "2026-09-22",
    headline: "On the phone, Sync on and Sync off wait for Apply, and the worker post’s message-size chart fits a phone screen",
    entries: [
      {
        tag: "fix",
        text: "On a phone, tapping Sync on or Sync off switched straight away while everything else in Settings waits for Apply, so Apply stayed gray and the tap looked dead. Now a tap lights Apply, Apply saves it, and Cancel throws it away — the same as theme and motion.",
      },
      {
        tag: "ui",
        text: "The worker post’s message-size chart (FIG 3) cut off its own numbers on a phone — “10 KiB” vanished and “810× over” read “81”. Each row now wraps onto two lines on a narrow screen, and every bar still shares one scale.",
      },
    ],
  },
  {
    version: "v8.85",
    date: "2026-09-22",
    headline: "Sync gets its own page in Settings, on your phone too, with an off switch and a button that sends this device’s settings",
    entries: [
      {
        tag: "feature",
        text: "Settings › Sync is its own page, and the phone’s Settings sheet has it too. It says what sync is doing on that device, instead of a line at the bottom of General that the phone never showed.",
      },
      {
        tag: "feature",
        text: "Sync only sends a setting after you change one, so two devices signing in for the first time had nothing to trade — my phone showed nothing. While your account has no synced settings, a “Send this device’s settings” button now lets you pick the device that’s right, and the others take it.",
      },
      {
        tag: "feature",
        text: "Sync on / Sync off, per device. Off, this device fetches and sends nothing while your other devices keep syncing. Back on, it takes your account’s copy instead of pushing its own, so it doubles as a reset. The switch itself never syncs.",
      },
      {
        tag: "infra",
        text: "The privacy policy names the new page, the switch and the button.",
      },
    ],
  },
  {
    version: "v8.84",
    date: "2026-09-22",
    headline: "Your settings follow you between devices, and “Everything in your browser” now turns off every tool that uploads",
    entries: [
      {
        tag: "feature",
        text: "Sign in on two devices and your settings travel with you: preferences, which panels and tabs you last had open, the palette’s recent list, and which mode each tool was left in. Two tabs on one machine update each other instantly. Photos, edits and your gallery don’t sync — they stay in this browser. Settings › General shows what sync is doing and can delete the synced copy.",
      },
      {
        tag: "fix",
        text: "The privacy policy said the AI tools aren’t offered while online features are off, and only Create AI Image actually was. Background removal, object removal and OCR are now off with the switch too: grayed out with a note, and a link or the palette can’t open them. Settings › Security has the same switch and lists what it turns on.",
      },
      {
        tag: "fix",
        text: "Switching tools in the middle of Remove Object ends its mask, instead of leaving it on the canvas to swallow every click. Apply Crop waits until you’ve drawn a rectangle.",
      },
      {
        tag: "ui",
        text: "Canvas Size’s Remove and Resize fit side by side on one line instead of wrapping into a staircase.",
      },
      {
        tag: "ui",
        text: "Alt + ← takes you back to the last tool you used, and Alt + → forward again — the browser’s own Back and Forward, which always worked. The shortcut list says so now.",
      },
      {
        tag: "infra",
        text: "13 unused files and 53 unused exports are gone, and the dialogs, dropdowns and headings that were written out by hand in several places are one component each. The Batch text font picker now matches the Text tool’s, and the Diagnostics tabs line up.",
      },
    ],
  },
  {
    version: "v8.83",
    date: "2026-09-22",
    headline: "Mono and Serif survive a reload for real this time, and the site paints in half the time",
    entries: [
      {
        tag: "fix",
        text: "v8.82 said a text keeps its typeface through a reload. It didn't: pick Liberation Mono, commit, reload, press Resume, and it came back in Sans. The text still knew it was Mono \u2014 the fonts only loaded when you opened the Text panel, and a reload opens on Enhance, so the text was redrawn before Mono existed. Exporting a batch as a ZIP had the same problem. The fonts now load first, on every path that redraws saved text.",
      },
      {
        tag: "fix",
        text: "Waiting for the fonts is capped at four seconds, so a slow font can never stop a photo from opening, and a font that fails to download is tried again instead of being written off for the session. A browser test fails on v8.81 and v8.82 and passes on this build.",
      },
      {
        tag: "perf",
        text: "The site's first paint is about twice as fast. On a phone, Lighthouse went from 64 to 97 and the largest paint from 6.4 s to 2.3 s. The fonts come from the site itself instead of from Google, every page loads only its own code, the hero image has phone-sized copies, and the animated letters stop drawing once you scroll past them.",
      },
      {
        tag: "feature",
        text: "There's a Contact page: email, bug reports, a private route for security issues, and how to delete your account. No form \u2014 there is nothing on the other end to receive one. The footer has three columns now, with a copyright line.",
      },
      {
        tag: "ui",
        text: "The tab icon is the horse on a rounded black square, on both sites, and the home-screen icons finally match it. They were still a placeholder orange square.",
      },
    ],
  },
  {
    version: "v8.82",
    date: "2026-09-21",
    headline:
      "Text keeps its typeface and its box through a reload, and the pricing page stops selling two things that don't exist",
    entries: [
      {
        tag: "fix",
        text: "A committed text box lost its typeface and its size on reload, and only on reload. Pick Liberation Mono, commit, reload, and the words came back proportional; Serif came back without its serifs, and the box you dragged came back at the default. It had been live since v8.80.",
      },
      {
        tag: "rust",
        text: "There were two losses, and either one was enough on its own. Replaying the undo history treated a text edit as a replacement, so the typeface and the box fell back to their defaults whenever an edit replayed. And the copy saved to this browser had never kept the box at all \u2014 the wrap width, box height and perspective have existed since v8.40 and none of them had ever reached disk. Both are fixed, along with the same hidden bug in shape edits, and work already on your disk comes back closer to what you left.",
      },
      {
        tag: "fix",
        text: "The pricing page stops selling two things that don't exist. Pro said \u201ccloud originals\u201d and every tier said \u201cprojects\u201d. No tier uploads your originals \u2014 they stay on your device \u2014 and there is no Projects screen. Both are gone, and Pro's AI allowance now says 50 a day and 300 a month, which is what the server actually enforces.",
      },
      {
        tag: "ui",
        text: "The rest of the site caught up. The features page lists all twelve presets, the three real typefaces, 38 sub-tools, H for pan and the Magic Eraser as shipped. The two architecture diagrams agree with each other again, and the blog post's eight source links, which all pointed at a branch this repo has never had, work now.",
      },
      {
        tag: "infra",
        text: "The marketing site's TypeScript config is ready for TypeScript 7 \u2014 it was the only thing in the repo that wasn't. The upgrade itself waits on the linter, which does not support TypeScript 7 yet.",
      },
      {
        tag: "fix",
        text: "Correction, added in v8.83: the typeface half of this was not fixed here. The text still knew it was Mono, but the font had not loaded when a reload redrew it, so it came back in Sans. v8.83 is the real fix. The box half was fixed.",
      },
    ],
  },
  {
    version: "v8.81",
    date: "2026-09-21",
    headline:
      "Twelve presets instead of six, H is the hand key, and the legal pages Google kept asking for are live",
    entries: [
      {
        tag: "feature",
        text: "Enhance \u203a Presets has twelve looks instead of six. Mono and Noir are the two black-and-whites \u2014 one that leaves the tones where they were, one with hard contrast and heavy blacks. Airy opens a picture up bright and light, Moody closes the shadows down, and Recover and Lift pull detail back out of a blown-out sky or a backlit subject. Hover any of them to see it on your photo before you commit. Clicking is still one undo step.",
      },
      {
        tag: "feature",
        text: "There is no hue or temperature knob in the engine, and that is why the twelve look the way they do. Shadows and highlights add the same amount to red, green and blue, so every preset moves brightness, contrast or how much color is there \u2014 never the color itself. Warm and Cool have always been saturation, not temperature. A sepia cannot be written as a row in that table at all.",
      },
      {
        tag: "fix",
        text: "A preset is five numbers, and two of them are absolute 8-bit values where a tenth of a level does nothing at all. A new test hovers all twelve and compares pixels, to the untouched photo and to every preset before it, so a preset that quietly does less than it says \u2014 or one that duplicates another \u2014 fails instead of shipping.",
      },
      {
        tag: "feature",
        text: "H is the hand key. Hold it to pan and it stops when you let go; tap it and panning stays on until you tap again or press Esc. Space still pans. But Space can never be the reliable pan key, because a keyboard-focused button takes it \u2014 that is how Tab-then-Space presses things. H is not an activation key, so nothing on the page can steal it.",
      },
      {
        tag: "infra",
        text: "The site has a privacy policy and terms of service. Google's consent screen will not pass the sign-in client without both on an authorized domain, and both were 404. The privacy page names each thing that leaves the device one at a time, and says what stays: the gallery in your browser, with no backup and no copy anyone here can read. The paragraph a template would have got wrong is analytics \u2014 Google Analytics runs on both sites, ungated, and sets cookies. Once there is a privacy policy, saying so is the only honest option.",
      },
      {
        tag: "ui",
        text: "Create AI Image speaks the sidebar's language. The panel moved into its own component and picked up the shared form controls on the way, so it looks like the rest of the app instead of hand-rolled, and it scrolls on a short screen. It picks its own model now \u2014 six of them, differing in speed, cost and whether they can take a reference image at all. Your references are kept when you switch models but only counted in the consent sentence when the model can use them. Generate is still disabled: there is no text-to-image job on the server yet.",
      },
    ],
  },
  {
    version: "v8.80",
    date: "2026-09-20",
    headline:
      "The font menu picks real fonts, object removal is a brush on the canvas, and an undo no longer comes back after a reload",
    entries: [
      {
        tag: "feature",
        text: "The Text tool's font menu picks real fonts. It used to be decoration — the engine took no font at all, so every choice drew the same face and three surfaces disagreed about the result by as much as 26%. Liberation Sans, Serif and Mono ship as real files now and load when you pick one. None of them went into the engine: they are handed to it at runtime, so the menu can grow later without the download growing with it.",
      },
      {
        tag: "rust",
        text: "Three new font families made the engine smaller. The faces carry TrueType hinting instructions and the rasterizer has never run them, so stripping the dead hinting gave back more than the families cost: 845,156 to 814,202 bytes, 30,954 smaller than v8.79 and 45,798 under the ceiling. A test fails on any face that arrives with hinting still in it, so a routine font update cannot quietly spend those bytes again.",
      },
      {
        tag: "feature",
        text: "Remove Object is a brush on the real image, not a popup. Paint over the thing you want gone at whatever zoom you are on, with the app still visible behind the mask. The old popup painted on a private copy of the frame capped at 640 pixels wide — about a third of actual size — and you could not zoom or pan while you worked. Undo Stroke takes back the last stroke and Clear Mask starts over. What gets sent to the server is byte-for-byte what it was.",
      },
      {
        tag: "fix",
        text: "An undo no longer comes back after a reload. Apply an edit, press Ctrl+Z, reload, and the change you had just discarded was there again — the autosave never wrote the undo, so the copy on disk still held the old edit. That was silent data loss and it was live.",
      },
      {
        tag: "ui",
        text: "The status bar says Undo NN% — how far undo can actually reach right now, as a share of your History depth setting. It replaces the toast that appeared once per photo to say undo was getting shallower. It is always there and it is never red. The wordmark slides away after five minutes and leaves the horse as the link.",
      },
      {
        tag: "fix",
        text: "Shape sloppiness is a ramp instead of a switch. It went from computer-drawn to hand-drawn with nothing in between because three things jumped the moment the slider left zero, and one was a real bug: the firm path drew a circle and the sketchy path drew the bounding-box ellipse, so any non-square drag changed shape and size at sloppiness 1. The fill had been sitting inside a wider outline the whole time.",
      },
      {
        tag: "feature",
        text: "Phones can reach settings. A gear in the header opens a sheet with Theme and Motion, so a phone is no longer stuck on whatever theme it booted with.",
      },
      {
        tag: "infra",
        text: "Signing in works against the production Clerk instance. A Convex deploy that deployed nothing used to report success — it ran green three times with the secret unset. The check now fails when it cannot verify and says what to do about it.",
      },
      {
        tag: "ui",
        text: "The site has a blog. The first post is about moving the engine into a worker and its figures move. There is an About page with real photos, the home page tiles have names and a press you can feel, and the hero has a slider that runs the edit backwards.",
      },
    ],
  },
  {
    version: "v8.79",
    date: "2026-09-16",
    headline: "Perspective reaches everything you drew, Enhance gets Presets, and every dialog shares one backdrop",
    entries: [
      {
        tag: "feature",
        text: "Perspective, Distort and Skew work on the things you drew. Point the tool at a square, a circle, a line, an arrow, a pin, a pen path or a piece of text and the warp happens to that object, not to the photo underneath it. Text was the only thing that worked that way before. The warped object stays an object: recolour it, move it, drag it to a new size, undo it, or re-select it and adjust the same corners. Apply, Reset and Cancel sit on the canvas under the box, and Esc takes the whole frame away.",
      },
      {
        tag: "feature",
        text: "Enhance has a Presets tile. One click applies a whole look, and hovering one previews it on your own photo before you commit. A preset is a named stack of adjustments the app already had, so applying it is a single undo step. The Quick Adjust grid it grew out of is gone, and Adjustments is sliders only.",
      },
      {
        tag: "ui",
        text: "Every dialog has the same backdrop. Export, Settings, the Command Palette, Diagnostics and Shortcuts had none at all while the New dialog had one, and the rest had drifted to four different shades. The New dialog also opens without its stutter, because the backdrop no longer re-blurs the whole screen on every frame of the animation.",
      },
      {
        tag: "ui",
        text: "The buttons at the bottom of Crop, Canvas Size, Layers, Levels, Color Picker and Remove Object are one shape instead of four. In Rulers & Grid, clicking a lit toggle now turns it off, where before clicking it again did nothing.",
      },
      {
        tag: "ui",
        text: "The Levels histogram is tall enough to read, and the New dialog has a switch. Off, which is the default, everything stays in your browser. On adds Create AI Image, which sends your prompt to a server.",
      },
      {
        tag: "infra",
        text: "The site and the editor both run Google Analytics, and the editor also reports to Vercel Web Analytics. The tab icon on imagehorse.app is the horse.",
      },
    ],
  },
  {
    version: "v8.78",
    date: "2026-09-15",
    headline: "The Stroke Stabilizer steadies your line again, and a pasted picture saves as pasted-revised",
    entries: [
      {
        tag: "fix",
        text: "The Stroke Stabilizer works again. Since v8.75 it did worse than nothing: a stroke drew your raw line, then closed itself with a straight line back to where you started, so an L came out as a triangle and a U as a box. It happened on every setting and on the Paint brush, the Eraser, mask painting and the Magic Eraser brush. One line in the engine had the leash stuck at zero.",
      },
      {
        tag: "ui",
        text: "A picture you paste in, like a screenshot or \"Copy image\" from a web page, exports as pasted-revised instead of image-revised. Paste an actual file from File Explorer and it keeps its own name.",
      },
      {
        tag: "ui",
        text: "Create AI Image is hidden until it works. It opened a dialog you could fill in and then couldn't generate from.",
      },
      {
        tag: "infra",
        text: "The old Netlify address shows a notice that the editor moved to edit.imagehorse.app and starts forwarding there on September 29. Photos saved there without signing in stay with that address, so the notice says to download them first.",
      },
    ],
  },
  {
    version: "v8.77",
    date: "2026-09-14",
    headline: "Other sites can't frame the editor, and A/B compare lines up",
    entries: [
      {
        tag: "fix",
        text: "Other websites can no longer load the editor or the front page inside a frame of their own. A rule meant to stop that has been there since v8.70, but it sat in the half of the security policy that only reports, so it never blocked anything. Both sites now send a header the browser enforces by itself, checked in a real browser before and after.",
      },
      {
        tag: "ui",
        text: "A/B compare lines up. With the default canvas border, the original half was stretched across the border while the edited half showed it, so the two sides differed in something that isn't your picture. The original now sits exactly over the photo, the border looks the same on both sides, and turning compare off leaves your document exactly as it was.",
      },
      {
        tag: "rust",
        text: "The engine the editor downloads is now byte-for-byte the one the test builds produce: 823,503 bytes. Vercel keeps its Rust packages somewhere the build wasn't told to tidy up, so real file paths ended up inside the binary and production ran 24 bytes different from every other build of the same code. One line fixed it.",
      },
    ],
  },
  {
    version: "v8.76",
    date: "2026-09-12",
    headline: "The editor has its own address, and the front page is the front page again",
    entries: [
      {
        tag: "infra",
        text: "Image Horse runs on its own domain. The site is at imagehorse.app, the editor opens at edit.imagehorse.app, and www redirects to the apex. The old Netlify address still works and stays up for now, so nothing you have bookmarked breaks.",
      },
      {
        tag: "fix",
        text: "For a few hours the front page served the editor instead of the site. Two projects share this repo and a Root Directory setting decides which one builds which site; the marketing project was still pointed at the repo root, where the config had just been changed to build the editor. It points at marketing/ now.",
      },
      {
        tag: "infra",
        text: "Underneath that sat a config file that had never once worked. Vercel rejects any key it does not recognize, and marketing/vercel.json carried eight comment keys, so every deploy that read it was refused before a build started. Nothing noticed, because nothing had ever read it.",
      },
      {
        tag: "fix",
        text: "Junk URLs give a real 404 again instead of quietly answering with the home page, and the site carries its own security headers and content-security policy rather than borrowing the editor's — it loads no wasm, no auth and no database, so it allows none of them.",
      },
      {
        tag: "ui",
        text: "Ten entries on the Features page were drawing a plain square where an icon should be. The feature list is generated from the repo's own list; the icon map beside it is written by hand. Eight features had shipped without an icon, and two more had been renamed, which drops the icon just as quietly. Every feature has one now, and anything unmapped falls back to a dot, so the next gap looks like a gap rather than a broken tile.",
      },
      {
        tag: "fix",
        text: "The sitemap stops stamping every URL with the deploy date — a shallow clone has no history to read a real date from, so it was inventing one. The editor's canonical link and share card name edit.imagehorse.app rather than a build host.",
      },
      {
        tag: "rust",
        text: "The engine builds on the new host unchanged: 823,479 bytes, tiles and patchmatch present, and the served copy matches its own build record. Which features go into a build now has one home in the build script instead of being repeated in a host config, which is the trap that once shipped ten releases of a featureless engine.",
      },
    ],
  },
  {
    version: "v8.75",
    date: "2026-09-11",
    headline: "Shapes duplicate in any direction, the Stroke Stabilizer steadies every brush, and the lists stop disagreeing with each other",
    entries: [
      {
        tag: "feature",
        text: "Pick a rectangle or a circle out of Reselect and press the d-pad on its row: four plus buttons appear around the shape on the canvas. Press one and you get another copy of the same size, clear of the original, in that direction. Press the left one twice and you get two marching left. Each side counts on its own, so a press upward afterwards goes above the original rather than above the last copy — which is what you want when you are building a diagram out of repeated boxes.",
      },
      {
        tag: "feature",
        text: "Any placed text or shape can be duplicated straight from its row in Reselect. The copy is made by cloning the object inside the engine rather than rebuilding it from a list of properties, so a shadow, a rotation, a background or a perspective warp cannot be quietly left behind.",
      },
      {
        tag: "feature",
        text: "The Stroke Stabilizer used to reach only the Paint brush. It now steadies the Eraser, the blur brush, pixelate, redact and the clone stamp, from the one setting — turn it on because your hand shakes and it is on everywhere. The Eraser had been honouring it all along; there was simply no control in the panel to switch it on.",
      },
      {
        tag: "rust",
        text: "On the clone stamp the source offset is kept exactly: a lagging tip samples a source lagging by the same vector, so the smoothing changes the path and nothing else. The stabilizer is now its own engine module with its leash table exported to the browser, so no second copy of the numbers can drift.",
      },
      {
        tag: "ui",
        text: "History, Reselect and the Layers list are one component instead of three that had drifted apart. Row buttons sit together in one cluster and the colored dots are gone in favour of the numbers already beside them. History and Reselect keep their buttons out of sight until you hover or tab into a row; Layers keeps its visible, because those get used constantly and the eye is reporting a state rather than only offering an action.",
      },
      {
        tag: "ui",
        text: "The gallery bar's header is three columns — the count on the left, the compress buttons centered, the actions on the right — and the compress pair is centered on the bar rather than on the space left over, so it stops shifting when a selection appears.",
      },
      {
        tag: "fix",
        text: "Dropping an image with nothing open goes straight to the gallery instead of opening a dialog whose other two choices both need an image already open. The status bar's second number is labeled. The Eraser panel says Eraser rather than Brush above a field called Brush Size.",
      },
      {
        tag: "feature",
        text: "The \"+\" on any color swatch opens a real color picker — a hue wheel or a saturation/brightness rectangle, with hex, RGB and HSL fields that all track each other and a before/after split over a checkerboard. Colors you keep land in a palette that follows you: saved on your device when you are logged out, synced to your account when you are signed in.",
      },
      {
        tag: "feature",
        text: "The mobile version can save a photo to your device, which the notice now says — it previously claimed only uploading and browsing.",
      },
    ],
  },
  {
    version: "v8.74",
    date: "2026-09-10",
    headline: "Photos develop as they land, the gallery bar says what it will act on, and phone widths get a real mobile version",
    entries: [
      {
        tag: "feature",
        text: "A pasted or dropped photo used to sit as a gray block until its thumbnail was ready. It comes up like a Polaroid now — white paper that sweeps open from the top — and every tile takes at least a quarter of a second even when the pixels are instant, because a thirty-millisecond flash reads as a glitch. Several at once come up left to right. A slow photo slows the develop rather than freezing it.",
      },
      {
        tag: "feature",
        text: "Below 600 pixels wide Image Horse is a real mobile version: add photos from your library or camera, browse the gallery, and pick the editing up on a bigger screen. It replaces the notice that used to say the window was too small.",
      },
      {
        tag: "ui",
        text: "The gallery bar has three arrangements — nothing, one, many selected — and the scope is always in the button text. Auto Compress & Resize moved out of the Enhance panel and into the bar, beside the photos it acts on. The confirm for one photo says one photo. Compact thumbnails have room between them.",
      },
      {
        tag: "feature",
        text: "Create AI Image opens a real dialog — prompt, reference images, and a plain sentence about what leaves your tab. Generate is off and says why: no model is chosen yet, and a button that does nothing is worse than one that tells you.",
      },
      {
        tag: "fix",
        text: "The font selector stops promising faces the engine cannot draw. It lists the one it has, and the text you type previews in that face, so nothing snaps on commit.",
      },
      {
        tag: "fix",
        text: "Four resize controls that read as \"spin button\" to a screen reader have names, and clicking the word focuses the field.",
      },
      {
        tag: "infra",
        text: "A third matched-pair guardrail ties the engine blur to the GPU shader — the edge that nearly shipped a one-bit difference in production. All four CodeQL alerts closed: one pattern, a literal reaching a name containing salt in a deterministic random generator.",
      },
    ],
  },
  {
    version: "v8.73",
    date: "2026-09-09",
    headline: "The GPU blur matches the engine exactly, and A/B compare stops locking itself",
    entries: [
      {
        tag: "fix",
        text: "Compare after a compress or resize used to go dark when you switched tools and came back. It was asking whether you had edited, using state that a tool switch or a page reload wipes. It asks whether there is an original to compare against now, which is what it actually needs, so it stays available.",
      },
      {
        tag: "feature",
        text: "The GPU blur is wired up behind a flag that is still off. On a real GPU it produces the same bytes as the engine, at every size tested, and falls back to the processor on every failure — no adapter, a software one, a lost device. Turning it on is a separate decision.",
      },
      {
        tag: "fix",
        text: "The reference implementation the shader was checked against had never actually matched the engine: it added numbers at double precision where the engine uses single, and the disagreement only appears above 64×64 — which was the largest size the check ever ran. It passed for its whole life by never looking where the problem was.",
      },
      {
        tag: "fix",
        text: "Rotated text is anchored at its top-left corner now. It was pivoting around the middle of its own box, and the box grows as you type, so the words drifted. Unrotated text was always correct and still is.",
      },
      {
        tag: "fix",
        text: "Two loads landing at once no longer cancel each other. Opening a photo while another was still loading made both fail.",
      },
      {
        tag: "perf",
        text: "The Diagnostics window was being fed on every single frame whether or not it was open — about fourteen round trips to the engine each time, one of them a full-image scan. It is fed when you are looking at it.",
      },
      {
        tag: "feature",
        text: "Fonts are served from the app itself rather than fetched from Google, so the logged-out editor really does make no network calls.",
      },
      {
        tag: "fix",
        text: "Several text fields asked for colors that were never defined — thirteen places requesting a color that did not exist.",
      },
      {
        tag: "ui",
        text: "The toaster moved up, out of the way of a dialog's header.",
      },
    ],
  },
  {
    version: "v8.72",
    date: "2026-09-09",
    headline: "The panels close from their corner, and the workspace makes room on three sides",
    entries: [
      {
        tag: "feature",
        text: "Hover Tools, Gallery or Review and a small close appears on the panel's top corner, half outside it — on the edge rather than over the first button. It shows for forty seconds after you enter the panel and then stops offering, and comes back when you do. The top bar's own toggle brings a closed panel back. Below tablet width the panels keep their tabs and this does not appear.",
      },
      {
        tag: "ui",
        text: "When the window is narrow enough for the top bar to drop its labels, that bar and the compact master bar are both one flat row — no button groups, the controls spread evenly across.",
      },
      {
        tag: "ui",
        text: "The checkerboard behind the canvas already moved aside for Tools and Review. It moves for the Gallery now too, and its edges feather instead of ending on a hard rectangle.",
      },
      {
        tag: "fix",
        text: "Text fields had a black outline in light mode. They were never given a color at all, so they fell back to the text color — near-white in dark, which looked deliberate, and black in light, which did not. They wear the app's warm accent now, in both themes.",
      },
      {
        tag: "fix",
        text: "In compact mode the tool panel no longer sits beside the welcome screen offering Compress and Resize for an image that does not exist yet.",
      },
      {
        tag: "infra",
        text: "The service worker had five tests covering registration, its precache, an offline reload and both build-skew cases — and nothing ever ran them. They run in CI now, on both a default build and a service-worker build, because either half alone is misleading. Nothing is activated; the worker still ships dark.",
      },
      {
        tag: "mock",
        text: "Two decisions are written down rather than built. The text box moving as you type turns out to be two separate defects, and only the rotated one is a bug — unrotated text has always been correct. And custom fonts need engine work rather than a settings page: the font picker that ships today changes the preview and not the result.",
      },
    ],
  },
  {
    version: "v8.71",
    date: "2026-09-08",
    headline: "Resize and Compress are one tile, and the panels close from their corner again",
    entries: [
      {
        tag: "ui",
        text: "Enhance → Resize & Compress is one panel now, ordered the way the pixels go: the two scores on top, then Resize, then Compress. Both halves move the same two numbers — Web Performance Gain and PageSpeed Insights Score read the dimensions and the format and quality together — so splitting them had put the readout under one tile and half of its inputs under the other. Squoosh keeps the whole pipeline on one panel for the same reason.",
      },
      {
        tag: "ui",
        text: "There is one Apply button, and it says what it will do: Apply Resize when only the dimensions changed, Apply Compression when only the quality, format or method did, Apply Compression & Resize when both did. Undo puts the quality slider back as well as the pixels.",
      },
      {
        tag: "feature",
        text: "Hover Tools, Gallery or Review and a small close appears on the panel's top corner, half outside it — the same X the Layers list uses, on the edge rather than over the first button. It shows for forty seconds after you enter the panel and then stops offering, and comes back when you do. The top bar's toggle brings a closed panel back. Below tablet width the panels keep their tabs and this does not appear.",
      },
      {
        tag: "ui",
        text: "When the window is narrow enough for the top bar to drop its labels, the bar is one flat row — no button groups, the controls spread evenly across it.",
      },
      {
        tag: "fix",
        text: "The icons pop when you hover a tool tile. That was already true; it now lives in one place, and the gallery thumbnails and the Review panel's toggles do it too. It also respects Reduce Motion, which the old version quietly did not.",
      },
      {
        tag: "ui",
        text: "The Enhance panel's spacing was measured against Select → Magic Wand → Tolerance and made to match: sixteen pixels from each heading to its first control, a rule between the scores, Resize and Compress, and the Scale slider as close to width and height as the Method dropdown sits to Quality.",
      },
    ],
  },
  {
    version: "v8.70",
    date: "2026-09-08",
    headline: "Security headers ship, and the policy watches before it blocks",
    entries: [
      {
        tag: "infra",
        text: "Three security headers now go out with every response. X-Content-Type-Options stops the browser guessing at a file's type, a Referrer-Policy keeps full URLs from leaking to other sites, and a Permissions-Policy turns off camera, microphone, geolocation and ad-topic sharing \u2014 none of which this app has ever asked for. Nothing about the editor changes.",
      },
      {
        tag: "infra",
        text: "The content security policy only reports for now. A wrong policy is invisible to every gate here, because nothing local serves headers, and then it breaks the editor in production and nowhere else \u2014 so it watches first. That paid off immediately: the first real page load turned up three things reading the bundle had missed, the best of them Clerk quietly building its own workers from blob URLs at runtime.",
      },
      {
        tag: "fix",
        text: "One address came back out of the policy. cdn.jsdelivr.net was allowed because the emoji picker looked like it fetched its data from there. Opening the picker settles it \u2014 Create, then Stamp, then Emoji \u2014 and the whole set renders without a single request leaving the page, because the data is compiled in.",
      },
      {
        tag: "infra",
        text: "The deploy check that guards the engine now fails closed. It compares the WebAssembly the site serves against a record the build writes about itself, and a missing record used to count as a pass so the first deploy would not be blocked. One is live now, so absence is a failure.",
      },
      {
        tag: "perf",
        text: "The GPU blur was measured against the engine's own, which had never been done. On this laptop the GPU wins at every size tried: 93 ms against 8 at 1024 pixels, and 645 ms against 12 at the widest blur radius. Almost none of that is the shader \u2014 it is the cost of moving pixels to the card and back. Nothing uses it yet; the numbers exist so the decision can be made on numbers.",
      },
    ],
  },
  {
    version: "v8.69",
    date: "2026-09-07",
    headline: "A panel that fits, and a status bar that stays put",
    entries: [
      {
        tag: "ui",
        text: "Edit \u2192 Rulers is now Rulers and Grid, which is what it has always done. The half-built Measure entry beside it is gone \u2014 it was a placeholder from before the overlay shipped, and two things called Ruler and Rulers sitting next to each other was never going to help anyone.",
      },
      {
        tag: "fix",
        text: "That panel was too wide for the sidebar it lives in: the third grid layout button hung off the right edge, and a paragraph of explanation above each control pushed everything down. The paragraphs now live behind the lightbulb icons, where the rest of the app keeps its explanations, and the controls use the same button groups the paint tools do. It fits.",
      },
      {
        tag: "ui",
        text: "The status bar has a fixed shape now. On a desktop it shows six hints: two for the tool you are holding, two that rotate through the rest, and the last two \u2014 Alt+/ for the shortcut list and Alt+, for the command palette \u2014 always in the same place. On a tablet-width window it drops to two, and Alt+/ keeps the last slot. The point is that the two ways into everything else stop moving around.",
      },
      {
        tag: "fix",
        text: "Layer rows got their annotation counts back out. They arrived last release as small numbers on every row, and a row that already carries a name, an eye, five buttons, a mask badge and an opacity slider has no room for two more. The counts now sit in one line under the list, describing the layer you actually have selected.",
      },
    ],
  },
  {
    version: "v8.68",
    date: "2026-09-06",
    headline: "Layer rows say what they hold",
    entries: [
      {
        tag: "feature",
        text: "Every layer row now shows how many shapes and text boxes it carries, beside the mask badge it already had. The numbers only appear when there is something to count, so an ordinary photo layer stays as quiet as before.",
      },
      {
        tag: "ui",
        text: "The Color Overlay tints a layer clipped to its own pixels, which means on a layer with nothing on it the swatches were offering an effect that could not happen \u2014 you picked a color and nothing changed. They are disabled there now, with a line saying why rather than just going gray. Paint something on the layer and they come back; undo that paint and they go away again.",
      },
      {
        tag: "rust",
        text: "The engine binary now comes out byte-for-byte identical whether it is compiled on a laptop, in CI, or on the deploy server. That sounds like housekeeping and is not: until now nobody could say for certain that the engine running on the site was the engine that had been tested, because three machines produced three slightly different binaries from the same source. They differed only in the build machine's own directory paths, baked into the file by the compiler. Those are gone, the tool that optimizes the binary is pinned to one version, and the deploy now publishes a fingerprint of what it built so the site can be checked against it.",
      },
      {
        tag: "infra",
        text: "That new check caught something on its first real run: the build server and the laptop agreed, and CI did not. One path had been missed when the fix went in. The check was right, the correction was one line, and the whole point is that it was noticed at all \u2014 the previous check could not see a difference of this size, and a separate audit this week found three checks that had been passing because they were incapable of failing.",
      },
    ],
  },
  {
    version: "v8.67",
    date: "2026-09-05",
    headline: "Shapes stack the way you tell them to",
    entries: [
      {
        tag: "feature",
        text: "Shapes now have a front-to-back order you control. Right-click any shape for Bring to Front, Bring Forward, Send Backward and Send to Back, or use Ctrl+Shift+\u2191 and Ctrl+Shift+\u2193 \u2014 every bracket chord was already taken. The menu only offers the moves that can actually happen: the topmost shape gets no forward options, the bottom one no backward ones.",
      },
      {
        tag: "fix",
        text: "The first version of that shipped a bug worth describing. Reorder a shape, press undo, and the newest shape was gone \u2014 not moved back, gone, with the reorder still applied. Undo tracks edits by pairing each one with a snapshot, and a reorder was taking a snapshot without registering an edit, so one press rewound the wrong step. It never reached a release; it was caught the same day it was written. The safety check that was supposed to catch it could not: it compares what the canvas looks like before and after, and two shapes of the same color swapping places look identical.",
      },
      {
        tag: "fix",
        text: "A layer file with a damaged opacity value could empty the entire layers panel. Importing an OpenRaster file reads opacity out of the document, and a non-numeric value became NaN. Clamping does not fix NaN \u2014 it hands it straight back \u2014 and the panel reads its layers as JSON, which has no way to write that number. One bad character in one attribute and every layer disappeared from the list. The engine now cleans the value where it comes in.",
      },
      {
        tag: "rust",
        text: "The engine stopped depending on which machine compiled it. Rust embeds the build machine's own directory paths in the binary, so the same source produced different bytes here and on the build server \u2014 139 of them, which made it impossible to say whether a shipped engine was the one that had been tested. Those paths are now rewritten to a fixed name, and local and production builds come out byte-for-byte identical.",
      },
    ],
  },
  {
    version: "v8.66",
    date: "2026-09-04",
    headline: "The hole you erased stops coming back black",
    entries: [
      {
        tag: "fix",
        text: "Erase something \u2014 the Magic Eraser, the eraser brush, a layer mask \u2014 then export as JPEG, and the hole came out as a black patch. JPEG has no transparency, so every see-through pixel has to be painted onto a color before the file is written, and nothing on the export path was doing that. The browser encoder does not ask what you wanted; it writes black. Holes now become white, and PNG, WebP and AVIF keep their transparency untouched. Black was never a wrong color choice, incidentally \u2014 it is what you get when nothing chooses at all.",
      },
      {
        tag: "ui",
        text: "Rulers and the grid overlay have moved out of Settings and into Edit \u2192 Rulers, where you reach for them mid-edit instead of going to configure the app. The tick labels can now read in pixels, inches or centimetres. Inches and centimetres are worked out at 96 DPI \u2014 a web image has no real-world size of its own, so that is a stated convention rather than a promise about print, and the panel says so where you choose.",
      },
      {
        tag: "fix",
        text: "Undo and Redo were grayed out so far they disappeared. Measured against the bar behind them, the disabled icons came to 1.33:1 in light mode \u2014 invisible rather than dimmed. Fading them was never going to work: the enabled color was itself only 3:1, so every step down from it landed below the floor. Both states move up together instead, and a disabled button now reads as quiet rather than absent.",
      },
      {
        tag: "infra",
        text: "Three backlog items were opened this week expecting a small afternoon of TypeScript, and all three turned out to need the Rust engine instead: a per-layer annotation badge, shape z-order, and a layer-emptiness check. Rather than half-start any of them, each was measured and written up with the exact function it needs and why the TypeScript route is closed. They will ship together, sharing one engine rebuild, because spending a whole verification cycle on two integers is the wrong trade and spending it on three primitives is the right one.",
      },
      {
        tag: "infra",
        text: "Five dependency updates landed, and the Netlify build settings turned out to hold a stale copy of the build command \u2014 one that would compile the engine without its features, exactly the fault that shipped for ten releases in July. The file in the repository wins today, so nothing is broken; it is written down as a loaded gun rather than quietly left.",
      },
    ],
  },
  {
    version: "v8.65",
    date: "2026-09-03",
    headline: "Skewed is the rare case",
    entries: [
      {
        tag: "feature",
        text: "Dragging a corner of a selected image or layer now keeps its proportions, and holding Shift frees it. That is the opposite of what it used to do, and the reason is that stretching a photo out of shape is the rare thing to want and the one that visibly damages the picture \u2014 so it is the one that costs a modifier. You cannot do it by accident any more, and the common case needs no keyboard at all. Crop and the shapes are deliberately unchanged: choosing a rectangle is not the same as scaling a photograph, so an arbitrary shape stays the no-modifier case there. Edge handles are still free everywhere, because a single-axis drag has no second axis to reconcile.",
      },
      {
        tag: "fix",
        text: "The two thumbnails on the \"Welcome back\" screen showed the browser's broken-image icon instead of your photos. The screen built its preview images and then threw them away a moment later, before the page had drawn them \u2014 so every return visit greeted you with two gray placeholders. They are built and released together now, and the same fault is fixed in the resume dialog.",
      },
      {
        tag: "ui",
        text: "The New Image panel is laid out as tiles \u2014 three across, icon above the label, matching the tool panels rather than looking like a different app. There is a fifth tile for Create AI Image, deliberately visible and disabled, so the shape of what is coming is honest rather than hidden. The row underneath is four plain icon buttons at one size: sign in, the website, GitHub and Codeberg. The sign-in button that used to float in the corner is gone \u2014 it lives in that row now, where the other buttons are.",
      },
      {
        tag: "infra",
        text: "Two investigations that produced no code are written down in the repository instead of being lost. Neither site sends a Content-Security-Policy \u2014 filed rather than patched, because a policy here has to allow the WebAssembly engine and its workers and would break image loading in production if guessed at. And the long-running report that painting hit every layer was driven and measured at last: after cutting a selection to a new layer, a brush stroke changed exactly one layer's pixels, and the other two were byte-identical. Cutting produces a full-size layer that sits on top, so a stroke on it covers everything below and reads as if it went everywhere. The pixels were always going to the right place.",
      },
    ],
  },
  {
    version: "v8.64",
    date: "2026-09-02",
    headline: "The status bar stops whispering, and undo stops moving your layer in silence",
    entries: [
      {
        tag: "ui",
        text: "Half the status bar was one gray and half was another, on the same row at the same 10px \u2014 the file size, dimensions and zoom looked right while the brand, the shortcut labels and their key chips looked washed out beside them. That was not a taste problem. Measured against the bar's own background, the dim half came to 3.65:1 in light mode, under the 4.5:1 that WCAG AA asks for at this size, and the shortcut hints were dimmed TWICE because a 70% opacity sat on top of the faint color. Everything in the bar now uses the same value the readouts already used: 6.99:1 in light, 8.56:1 in dark.",
      },
      {
        tag: "fix",
        text: "Undo could move which layer you had selected, without saying so. It is not restoring \"the layer that operation belonged to\" \u2014 no such link exists in the engine, where exactly one of sixteen operation types records a layer at all. What it restores is whichever layer was active when the snapshot was taken. So if you run an operation, pick a different layer, then undo, your choice is quietly discarded. The row you land on now flashes for a moment, so the jump is something you see rather than something you discover later. Selecting a layer yourself stays silent \u2014 only a change you did not ask for flashes.",
      },
      {
        tag: "infra",
        text: "The swap itself is deliberately still there. Making undo remember which layer an operation belonged to means teaching the engine an ownership it has never had, which is a much larger change than a flash; the honest version of this release is that the behavior is unchanged and only its visibility is fixed.",
      },
      {
        tag: "infra",
        text: "AppShell.tsx lost another 96 lines \u2014 the internal save that re-encodes your canvas over its stored copy moved into a file of its own. Nothing about the app behaves differently. Worth recording alongside it: the whole file was inventoried while picking what to move, and the numbers say this approach cannot finish the job. Of 247 blocks in it, only 34 are big enough to be worth relocating, and moving every one of them would still leave roughly 2,560 lines. The remaining work is two different changes, and they are written up rather than started.",
      },
    ],
  },
  {
    version: "v8.63",
    date: "2026-09-02",
    headline: "The bar buttons line up, and the active layer says which one it is",
    entries: [
      {
        tag: "ui",
        text: "The five buttons across the top bar \u2014 New, Tools, Gallery, Review, Export \u2014 each sized themselves to their own text, so \"New\" came out 71.6px against Gallery's 100.4. Twenty-eight pixels of difference between two things that are meant to read as peers. They are all one width now, the width of the widest label. The group costs 57.6px more and grows symmetrically, so the centered cluster does not move.",
      },
      {
        tag: "fix",
        text: "In the Review panel's layer list, which layer was active lived in a CSS class and nowhere else. It looked right and announced nothing \u2014 a screen reader heard four identical \"Select <name>, button\" rows with no way to tell them apart. The active row now carries aria-current. Not aria-pressed: a layer cannot be un-selected, so \"pressed\" would advertise a state you cannot reach.",
      },
      {
        tag: "fix",
        text: "New and Export in the mobile bar announced themselves as unpressed toggle buttons. They are actions, not toggles \u2014 there is no \"export mode\" to be in \u2014 and a comment two lines away in the same file said exactly that. The bar was passing aria-pressed=false explicitly, overriding the button component's own rule of leaving the attribute off when it means nothing.",
      },
      {
        tag: "infra",
        text: "CI installed whatever wasm-pack \"latest\" happened to resolve to. On September 2nd that was v0.15.0 at 03:04 UTC and v0.9.1 at 03:22 \u2014 same workflow, same commit, eighteen minutes apart, one green and one red. The old one ships a 2020-era wasm-opt that cannot parse the engine's WebAssembly, so the build died with nothing wrong in the repository, and a plain re-run went green again. That is the worst shape this kind of bug takes: it reads as flake and it is an unpinned dependency. The Netlify build had been pinned to 0.15.0 for months, with a comment predicting this exact failure. GitHub CI never got the same pin. It has one now.",
      },
      {
        tag: "infra",
        text: "The marketing site's architecture page promised \"a service worker that precaches the shell and the WASM binary\" in visible copy, fifty lines below a source comment correctly stating that no service worker ships in a build. It credited the codec worker with the OffscreenCanvas the engine worker owns, listed a rayon worker pool as planned when it had been measured and rejected, and never mentioned the engine worker at all \u2014 which has been the default since v8.32 and is the largest structural fact about the app.",
      },
    ],
  },
  {
    version: "v8.62",
    date: "2026-09-01",
    headline: "The architecture doc caught up to the architecture",
    entries: [
      {
        tag: "infra",
        text: "Nothing in the app changed this release. What changed is that the documentation stopped describing a version of this project that stopped existing around v7.8. The architecture doc's status line said v7.8 and its diagram showed the Rust engine running on the main thread — it has not run there since v8.32, when it moved into a Web Worker that draws straight onto a transferred canvas and took the main thread's blocking time per heavy operation from 129-137 ms to zero. That was the single most wrong thing in the docs. The diagram is redrawn around it.",
      },
      {
        tag: "infra",
        text: "Rather than bump version numbers, every claim in the doc was re-read against the code, and seven were wrong. The tool registry existed when the doc said it did not, and was unwired when a working note said it was finished. The service worker was written up as \"investigated only, nothing wired, no ADR\" — it has been in the tree since July under an accepted decision record, shipping switched off, which is a third state the doc had no room for and now has a section for. Undo was still written as a plan plus its correction rather than as the one system it has been since v7.36. AppShell was cited at 2,930 lines; it is 3,813.",
      },
      {
        tag: "infra",
        text: "The README's changelog went on a diet. It carried 88 release sections against its own \"latest release below\" rule — every release added one, none ever removed one — and it carries one now, which took it from 1,874 lines to 118. All 87 that were cut were confirmed present in the full dated history first.",
      },
      {
        tag: "fix",
        text: "Every relative link in all 80 tracked Markdown files was checked against the path it actually resolves to. Two were broken, both pointing at docs that moved into the archive in August. Both fixed, and the count is now zero.",
      },
    ],
  },
  {
    version: "v8.61",
    date: "2026-08-31",
    headline: "Export moved to the bar, and the Tools panel got a row back",
    entries: [
      {
        tag: "ui",
        text: "The way to save your work was a full-width \"Download & Share JPEGs\" button pinned to the bottom of the Tools panel — a large button under its own top border, so a 252-pixel sidebar spent a whole row plus padding on one action, under every tool, whether or not you were anywhere near finishing. It is now the fifth item in the bar you already use to move around the app: New, Tools, Gallery, Review, Export, in the wide top bar and the compact one alike. Same dialog, same Alt + E, no footer.",
      },
      {
        tag: "ui",
        text: "Two things had to give for five buttons to fit the compact bar's fixed 252 pixels. The divider after New is gone — with Export added, New and Export are both actions while the middle three are tabs, so a rule after New fenced one action in with the tabs and left the other outside it. And the gaps went from four pixels to two, which is what they were the last time this row ran out of room. Measured in a browser rather than assumed: the row comes to exactly its container, nothing clipped.",
      },
      {
        tag: "fix",
        text: "Export is the only button in that group that is not a toggle. It fires an action rather than turning a panel on, so it never lights up, and it grays out when there is no image instead of pretending to be available. Its tooltip says Alt + E because that shortcut was checked in the code before it was written down — the first draft said Ctrl + S, which is not bound to anything.",
      },
    ],
  },
  {
    version: "v8.60",
    date: "2026-08-31",
    headline: "The celebration's highlights caught up, and its comment stopped quoting numbers",
    entries: [
      {
        tag: "ui",
        text: "Ctrl + \\ counts the month's shipping. The counts have been generated since v8.58, but the short list of highlights beside them is hand-written on purpose — a headline is a judgment about what mattered, and the log's feature tag does not carry that; August's biggest change shipped tagged infra. The list now includes the two things from v8.59 a user can actually notice: the mask tile saying it picks up the brush, and the upload dialog no longer drawing a progress bar out of thin air. The lockfile repair and the nav change are deliberately left off — a highlight in the editor for something you cannot find there reads as a missing feature.",
      },
      {
        tag: "fix",
        text: "The note above that list had been making its case with the month's totals typed inline, and they were two releases out of date — the same hand-typed-number problem the generated counts were built to end, sitting in a comment directly beside them. The live figures are gone from the prose rather than refreshed, because refreshing them would have restored the trap. July's stay, since July cannot change.",
      },
      {
        tag: "ui",
        text: "The highlights render two to a row, so an odd number leaves the last one alone in a half-empty row. The list is kept even and the comment now says so out loud, which is cheaper than the next person rediscovering it.",
      },
    ],
  },
  {
    version: "v8.59",
    date: "2026-08-31",
    headline: "Every build broke on a lockfile nobody had edited",
    entries: [
      {
        tag: "fix",
        text: "Two dependency updates landed back to back, and each rewrote the lockfile. The second had been branched before the first, so it carried its own copy — and because the two edits sat in different parts of the file, git merged them without reporting a conflict. What came out listed acorn, brace-expansion and minimatch twice each, which is not valid YAML. pnpm refused it outright, and with it went the frontend build, the Convex checks, the marketing build, the dependency audit and the Vercel deploy. The site stayed up the whole time on its last good deploy, but nothing new could ship until the duplicates came out.",
      },
      {
        tag: "infra",
        text: "GitHub calling a pull request mergeable means it found no textual conflict. It says nothing about whether the file it produced still parses, and a lockfile is exactly the file where that distinction bites. The repair is 23 deleted lines and no additions: every duplicate block was byte-identical to the one kept, so nothing about which versions resolve changed. Regenerating the lockfile instead would also have cleared the error, and would have quietly carried two packages to versions nobody had reviewed — an upgrade smuggled inside a repair.",
      },
      {
        tag: "infra",
        text: "The config gap that caused it is closed too. Dependabot had been filing every package on its own, so it raised react to 19.2.8 and left react-dom at 19.2.7. React checks those two match at runtime and throws when they don't, so the tests died the moment one mounted a component. The four React packages are grouped now — they move together or not at all.",
      },
      {
        tag: "ui",
        text: "\"Add mask\" says what it is about to do. The tile creates the mask and then switches you to the Paint brush, which is correct, since a mask is something you paint. But it did that silently, and the switch closes the Layers panel, so you ended up somewhere else with no explanation of how you got there. It now says so, the same way the \"Paint mask\" tile beside it always has. Nothing about the behavior changed — only the silence.",
      },
      {
        tag: "fix",
        text: "The upload dialog's progress bar was not measuring anything. It filled by a random amount every tenth of a second, stopped at ninety percent, and jumped to full when the load finished. Whether you saw it at all came down to whether the photo decoded faster than the timer, which is why it seemed to appear only sometimes. The gallery already shows the real thing — a thumbnail per photo, as each one decodes — so the bar is gone, and the dialog stops re-rendering ten times a second while it loads.",
      },
      {
        tag: "ui",
        text: "The button in this site's nav reads \"Beta\" instead of \"Demo\". The long form still lives on the hero, the pricing page and the ⌘K palette, where there is room for it. Its accessible name stays \"Open the demo (Beta)\", because a screen reader reading the button on its own needs a destination, not a status.",
      },
    ],
  },
  {
    version: "v8.58",
    date: "2026-08-30",
    headline: "Apply Resize was showing up while you were compressing",
    entries: [
      {
        tag: "fix",
        text: "The Resize tool's two tiles — Compress and Resize — share one row of buttons underneath them, and that row sat outside the control that switches tiles. So the resize-only button rendered under Compress too, offering itself in the middle of a job it explicitly does not do; its own tooltip says it leaves the quality slider alone. It hid for months because it is grayed out unless you have changed the width or height, and those fields live in the other tile, so a grayed button read as \"not for me right now\" rather than \"wrong panel\". The percent slider under Compress changes dimensions too, though, so it was reachable and live from the wrong place. Apply Compression & Resize stays under both tiles on purpose: it is the button that commits everything and the one that unlocks A/B Compare.",
      },
      {
        tag: "fix",
        text: "The shipping celebration had been stuck on July since July. Ctrl + \\ pops a confetti burst counting what shipped this month, and those numbers were typed in by hand. The note above them said to re-derive rather than guess, but nothing ever did — so on the last day of August it was still reporting July's 205 entries across 61 releases while August had quietly shipped 281 across 96. The comment had predicted the exact failure it then had.",
      },
      {
        tag: "infra",
        text: "Those numbers now come out of the release log itself, generated by the same script that already redraws the trail-log squares and the feature list every release, so they cannot drift again. It throws rather than writing zeros if it parses no releases, so a change to the log's shape fails loudly instead of shipping an empty popper. Deriving it beat adding a step to the release routine: a routine step is a rule that depends on someone following it, and the comment that went stale already was that rule.",
      },
      {
        tag: "ui",
        text: "The celebration also stops leading with the feature count. A month can ship more than the one before it and carry fewer things tagged as features — August did exactly that, because the work went into moving the engine into a worker and the fixes around it. Counting only features would have rendered the busiest month in the log as the quietest, so it leads with everything that shipped and keeps features as a secondary line.",
      },
    ],
  },
  {
    version: "v8.57",
    date: "2026-08-30",
    headline: "Ctrl+Z had been bound twice for the app's entire life",
    entries: [
      {
        tag: "fix",
        text: "Two separate places listened for Ctrl+Z on the window, so every press undid two things. It had been that way since the shortcut existed. Nobody caught it because the only end-to-end test covering undo built a one-entry history — the second undo found nothing to do and returned quietly, so the test passed on a broken binding. One press is now one step.",
      },
      {
        tag: "fix",
        text: "Undo was dead after you touched any slider. The duplicate listener that got removed was the one with no guard on it; the one that survived treats a focused input as the user typing and steps aside — and a range slider is an input. So dragging Opacity or a brush size stopped undo answering until you clicked elsewhere. Sliders, checkboxes and radios now let undo and redo through and nothing else, so a focused slider's arrow keys still belong to the slider.",
      },
      {
        tag: "fix",
        text: "Committing a line of text wrote two history entries instead of one. The text tool compared its drop-shadow settings before and after and counted a change even when the shadow was off on both sides, because a new annotation starts at all zeros while the panel's idea of off carries a default color and offset. Off to off is a no-op now. Text with the shadow actually on is still two steps — that one needs the engine to group operations.",
      },
      {
        tag: "feature",
        text: "Color Overlay — Photoshop's layer style, under Layer Mask in the Layers tool. Pick a color to turn it on, drag Strength to blend it back toward the real colors, Apply to bake it in or Remove to drop it. It tints what the layer actually contains, so transparent stays transparent with no colored fringe at the edges, and it sits under the mask, so masking a tinted layer hides the tint with it. One undo removes the whole thing however long you spent dragging the slider. It survives merging, flattening, exports and the thumbnail; it does not survive a reload yet — it is session-lived, exactly like the layer mask it sits under.",
      },
      {
        tag: "fix",
        text: "Delete and Backspace remove the selected shape. There was no handler for either key anywhere except the reselect list, so the obvious way to get rid of a shape did nothing at all.",
      },
      {
        tag: "fix",
        text: "Drawing inside an unfilled rectangle now draws inside it. The empty middle of an outlined shape used to count as part of it, so starting a drag there re-selected the outer shape instead of drawing a new one. The hit area for an unfilled rectangle, circle or hand-drawn circle is the outline itself now. Filled shapes, pins and curves are unchanged — clicking the middle of a filled shape still picks it up.",
      },
      {
        tag: "fix",
        text: "Ctrl+Z on a shape you have drawn but not committed discards that shape. It used to undo the previous action instead and leave the new shape sitting there, which read as undo skipping a step.",
      },
      {
        tag: "rust",
        text: "The engine grew 3,533 bytes to 816,185 — overlay 3,149, the ring hit-test 349, the shadow comparison 35 — and stays inside the size band the build watches. The static guardrails caught 166 lines of engine tests that had been written into lib.rs while every documented local gate was green; they moved into the layer module and one helper collapsed two hand-built snapshot initializers, taking lib.rs from 5,213 lines to 5,183.",
      },
    ],
  },
  {
    version: "v8.56",
    date: "2026-08-28",
    headline: "The ring marking the current photo was painted underneath it",
    entries: [
      {
        tag: "fix",
        text: "A gallery thumbnail lights one ring for the photo open on the canvas and another for photos ticked for a batch job. The inner one was drawn on the tile's background layer, which sits below everything inside the tile, so the photo covered it. What survived were four corner slivers where the rounded corners pull apart — which is why the current photo read as brackets — and in the vertical grid, where the image fills the tile, nothing at all. The check that passed it read the style property, and the property was set correctly the whole time.",
      },
      {
        tag: "feature",
        text: "Ctrl+Shift+] and Ctrl+Shift+[ send the active layer to the front or the back. The shifted pair was already taken by accident: the handler never tested for Shift, so all four bracket chords changed brush size while the shortcuts table documented only the unshifted two. The engine already knew how to move a layer and already clamps the ends, so a layer still cannot be sent underneath the canvas.",
      },
      {
        tag: "ui",
        text: "Magic Eraser stops borrowing Magic Wand's icon. Two different tools in two different groups drew the same glyph, which reads as one feature appearing twice. Magic Eraser gets a broom; Select's Magic Wand is unchanged.",
      },
      {
        tag: "ui",
        text: "Both bars now use one button size. The top bar ran three corner radii and two button heights across four clusters, and two of its controls sat in no container at all. Everything is now the 30px button in a 38px group that the Review panel's toggles already used.",
      },
      {
        tag: "fix",
        text: "AI Rename lists every token it actually accepts. The panel offered nine; the renamer honours eleven — {palette} and {contrast} worked and appeared in no help text anywhere. The list is generated from the same table the renamer substitutes from, and a test fails if the two ever disagree.",
      },
      {
        tag: "rust",
        text: "The engine lost 755 bytes of code nothing called: five Rust functions, two WASM exports, a React component that was never imported, and six dead TypeScript exports. Three new checks keep the next batch from settling in quietly — a file-length ratchet pinned to today's sizes, a dead-export scan, and a line cap on the engine's largest file. Each was tested by breaking it on purpose first.",
      },
    ],
  },
  {
    version: "v8.55",
    date: "2026-08-19",
    headline: "Clicking a layer you weren't on used to make a new one",
    entries: [
      {
        tag: "fix",
        text: "Text and shapes belong to a layer, but the canvas shows every layer at once — so you could see a caption perfectly well, click it, and have the editor decide there was nothing there and start a fresh empty one on top of it. It looked like the app was duplicating your work at random. It was answering a different question: is there anything here on the layer you have selected? A miss now stays a miss.",
      },
      {
        tag: "fix",
        text: "Three places had the same fault, not one: text, the pin tool, and the shape and arrow tools — the last of which would start dragging a new box across whatever you were pointing at.",
      },
      {
        tag: "fix",
        text: "Hiding a layer used to survive until you reloaded. Visibility, opacity, name and which layer is selected were never written down, so a layer you hid came back visible and the selection had quietly moved to whichever layer was on top. The app only schedules a save when something it watches changes, and it was watching a yes/no flag that was already yes — so only the first such edit in a session would ever have saved. It counts edits now.",
      },
      {
        tag: "ui",
        text: "Selected and current are two different things, and a thumbnail can be both. The photo open on the canvas is marked inside its own edge; photos ticked for a batch job are marked outside it. Before, whichever the browser drew last erased the other, so a photo that was both looked like it was only one. Keyboard focus keeps its own dashed outline and no longer competes with either.",
      },
      {
        tag: "fix",
        text: "A failed import blames the right thing. Opening the app over plain http from something that isn't localhost — a phone testing against a laptop — makes the browser withhold the crypto needed to store originals, and every import failed with \"Couldn't open your-file.png\". That sends you to inspect a file that was never the problem. It now says the page isn't a secure context, and names the address.",
      },
      {
        tag: "infra",
        text: "The deploy installed whatever Rust shipped that day and whatever wasm-pack was newest. Both are written down now, so the engine binary is a function of the repository and a compiler upgrade is a commit you can see and undo. Pinning the packer pins the optimiser with it.",
      },
    ],
  },
  {
    version: "v8.54",
    date: "2026-08-18",
    headline: "The black border was going into the saved file too, and the canvas goes back to opt-in",
    entries: [
      {
        tag: "fix",
        text: "Last release stopped the black border on the way out. It was also going in. Three export surfaces learned to leave a transparent backing canvas out of a JPEG; saving was a fourth surface, and it was the one that got away. Applying compression with JPEG selected wrote the padded canvas into the stored working file, border and all — and from that moment the border was real pixels, so every later export carried it whatever the export setting said.",
      },
      {
        tag: "fix",
        text: "Saving now refuses on the same terms, and it does not consult your export preference first. Writing invented black into a file you are keeping is not a setting.",
      },
      {
        tag: "feature",
        text: "The backing canvas is left out of exports again by default. It had been included since July; the argument then was that what you see on screen is what you get on export. The canvas is padding you never asked for, it arrives on every import, and it quietly changes the dimensions of every file you save — a 240×160 photo was exporting at 260×180, so the numbers in the resize panel were not the numbers you got. If you already changed that setting, you keep what you chose.",
      },
      {
        tag: "feature",
        text: "Apply Resize does only that. The panel had one button for two decisions — how many pixels the image has, and how hard it is compressed — so wanting the first meant accepting wherever the quality slider happened to sit. Apply Resize resamples and stops, re-encoding in the photo's own format at full quality. Resizing is not the moment to change a file's type.",
      },
      {
        tag: "ui",
        text: "The gallery badge tells you when a file got bigger. It only ever counted savings, so anything that grew — an upscale, or quality raised past the original — showed no badge and looked untouched. Growth now shows in amber with a plus, and it is not capped: a file two and a half times the upload reads +150%.",
      },
      {
        tag: "ui",
        text: "The status bar shows the size you uploaded next to the size the canvas is now, so you can see what a resize actually did.",
      },
      {
        tag: "feature",
        text: "Layers go from three to eight for everyone, and paid gets sixteen. Three was a limit people hit doing ordinary work, which made it feel like a paywall rather than a ceiling — layers are local editing and stay off the paywall. Paid moves from unlimited to sixteen, which is a reduction on paper and an honest one: an .ora export holds every layer's pixels at once and the engine's memory never shrinks, so the far end of unlimited arrived as a tab that ran out of memory.",
      },
      {
        tag: "ui",
        text: "The brush-size shortcuts were filed under Stamps (Clone) and read as clone-only. They work for every brush that draws a size ring, and now say so. The ring itself no longer appears on tools that do not have a brush.",
      },
    ],
  },
  {
    version: "v8.53",
    date: "2026-08-18",
    headline: "A black border on every JPEG, and the compiler that kept changing the engine's size",
    entries: [
      {
        tag: "fix",
        text: "Every JPEG export came out with a black border. A photo opens on a slightly larger backing canvas, that canvas ships with the export, and its default fill is transparent — which PNG stores perfectly well, so nothing looked wrong there. JPEG cannot store transparency, and rather than say so it fills those pixels with black. A transparent canvas is now left out of a JPEG; an opaque canvas color still exports, because that border is something you can actually see.",
      },
      {
        tag: "fix",
        text: "The setting behind it had been describing the wrong default in Settings for about a year — the text said the padding was off while the code had it on. Both looked correct on their own, which is why nobody read either twice. The text now says what the app does.",
      },
      {
        tag: "ui",
        text: "A/B compare says which side is which. The two labels used to sit centered on the divider, one top and one bottom, so each hung half over each picture and named neither. They now sit fully on their own side and point outwards, as two tabs attached to the divider. Compare also switches itself off when you leave the Enhance tools instead of staying stuck on the canvas.",
      },
      {
        tag: "infra",
        text: "Nothing pinned the compiler before this. The build servers fetched whatever version was current the day they ran, so the shipped file could change size with no commit from anyone — and it did. That is what a 6,579-byte discrepancy in the records turned out to be: two numbers for the same engine, both correct, five compiler releases apart.",
      },
      {
        tag: "rust",
        text: "The version is now written down in the repository, so upgrading becomes a change you can see, review and undo. Yesterday's release put a size limit around that number; a limit around a number that moves by itself is a limit around nothing.",
      },
      {
        tag: "fix",
        text: "One trap worth recording: the deploy server also set an environment variable naming the version, and an environment variable overrides the file. The pin would have quietly done nothing on the one machine that actually publishes the site — which is worse than the original problem, because everything else would have looked fixed.",
      },
    ],
  },
  {
    version: "v8.52",
    date: "2026-08-18",
    headline: "The build tool jumps two majors, and swaps its bundler",
    entries: [
      {
        tag: "infra",
        text: "Vite 6 to Vite 8, which quietly means a different bundler underneath — Rolldown in place of Rollup. That is the piece that takes several hundred source files and produces the handful a browser downloads. Nothing about the app changes; everything about how it is assembled does.",
      },
      {
        tag: "perf",
        text: "It costs 126 KB on the main bundle, about 19 KB after compression. That is not defended as a win. It is the price of not drifting further from a fast-moving ecosystem, and the gap only grows with waiting.",
      },
      {
        tag: "fix",
        text: "The React plugin moves with it. The old version said it supported Vite 4 through 7, so running it under 8 worked but was outside what its author promised — and a build that works while ignoring a stated incompatibility is a bug waiting for a reason. With that, the dependency queue is empty: eight updates, six of which were fine the whole time.",
      },
    ],
  },
  {
    version: "v8.51",
    date: "2026-08-18",
    headline: "The last two updates, and why they looked broken",
    entries: [
      {
        tag: "infra",
        text: "CodeQL's action goes to version 4 and the pnpm setup step to version 6. Both are build-pipeline pieces; nothing in the app changes.",
      },
      {
        tag: "fix",
        text: "They had sat since 3 August marked as failing, but that verdict was stale — the check they failed was one that was failing for every branch at the time, including the main one. It was fixed two releases ago; their branches were never rebuilt, so the red mark stayed on screen describing a world that no longer existed.",
      },
    ],
  },
  {
    version: "v8.50",
    date: "2026-08-18",
    headline: "Five dependency updates land, one is held back",
    entries: [
      {
        tag: "infra",
        text: "Five updates that had been sitting unmerged since July: Serde, Clerk, two Radix UI packages, and the Node setup step CI uses. Nothing changes on screen — the point is that a queue of pending updates stops being a queue.",
      },
      {
        tag: "infra",
        text: "A sixth was held back on purpose. Vite 6 to 8 reads like a version bump but replaces the bundler underneath. It passes everything — typecheck, 591 unit tests, 11 end-to-end tests, both builds — and it also grows the app bundle by 126 KB and resolves outside what the React plugin says it supports. That lands on its own, where a problem has one possible cause instead of six.",
      },
    ],
  },
  {
    version: "v8.49",
    date: "2026-08-18",
    headline: "The last failing build check goes green",
    entries: [
      {
        tag: "infra",
        text: "A check refuses to publish the engine if its size falls outside a band — too small means a build shipped missing half its features, too large means something unexpected got in. It had failed on every release since the perspective tools landed.",
      },
      {
        tag: "infra",
        text: "Two sizes were on record for the same engine, 6,579 bytes apart, and the gap was not code. The copy built here used Rust 1.92; the copy that actually ships is built by whatever Rust is current on the day, now 1.97. Five compiler releases are worth about 6 KB. Both binaries carry the identical feature set.",
      },
      {
        tag: "fix",
        text: "The floor moved UP, not down. It sat at 700,000 bytes while a stripped-down build had quietly grown to 723,755 — so the check written to catch a broken build would have waved one straight through. Nothing about the app changes.",
      },
    ],
  },
  {
    version: "v8.48",
    date: "2026-08-18",
    headline: "A build check that was failing on tests, and one failing on English",
    entries: [
      {
        tag: "infra",
        text: "The engine has a guard that counts every place it can crash. It had been over its limit since 7 August — and not one of the new ones could reach you. They were checks inside tests, where crashing is how a test reports a failure. The guard could not tell a test from the engine, so writing tests was setting off the alarm.",
      },
      {
        tag: "infra",
        text: "61 test lines are now marked as deliberate and the limit comes DOWN, from 67 to 47 — lowered, not raised. What is left is 45 real engine sites, most of them low-level image routines that predate all of this. The number means what it says again.",
      },
      {
        tag: "fix",
        text: "A second check was failing on English. It looked for a particular unsafe cast and found the words inside an ordinary code comment. There was no such cast anywhere in the app. Comments are no longer counted as code.",
      },
    ],
  },
  {
    version: "v8.47",
    date: "2026-08-18",
    headline: "The icon library moves to 1.0",
    entries: [
      {
        tag: "infra",
        text: "The icon library the app draws its icons from went to version 1.0, and that release drops every brand icon. The app used one of them — the GitHub mark on the start screen.",
      },
      {
        tag: "fix",
        text: "The GitHub mark is now drawn by the app itself, the same way the Codeberg mountain beside it already was. The two render identically, nothing new was installed to replace it, and nothing moves on screen.",
      },
    ],
  },
  {
    version: "v8.46",
    date: "2026-08-17",
    headline: "Three perspective tools again — and each one lights up",
    entries: [
      {
        tag: "ui",
        text: "Distort, Perspective and Skew are three separate tools in Edit again, and each highlights when you pick it. They shipped as three tools that never highlighted, so you could not tell which you were in; the next release read that as a layout problem and merged them into one tool with buttons in the panel.",
      },
      {
        tag: "fix",
        text: "It was not a layout problem. The code that works out which tool is lit kept its own private copy of the list of tool modes, and that copy had never heard of Perspective — so it lit the first of the three no matter which you clicked. That copy is gone, three tools work as intended, and the rest of the toolbar keeps one consistent rule for where a tool's options live.",
      },
    ],
  },
  {
    version: "v8.45",
    date: "2026-08-17",
    headline: "Writing down why the toolbar is shaped the way it is",
    entries: [
      {
        tag: "infra",
        text: "Nothing changes on screen. The last release moved Perspective's three rules into its panel, which was right for Perspective but left the app with two different places a tool's modes can live and no stated rule for which to use. The rule now: modes that are separate things you pick up — the six ways to select, the four brushes — keep their own icons in the sidebar; modes that are three ways of doing one thing to one object get a single icon and a row of buttons in the panel.",
      },
    ],
  },
  {
    version: "v8.44",
    date: "2026-08-17",
    headline: "Perspective is one tool again, and its icon lights up",
    entries: [
      {
        tag: "ui",
        text: "Yesterday's release put Distort, Perspective and Skew in Edit as three separate tools. Edit now has a single Perspective tool, and the three rules are buttons inside its panel: Edit → Perspective → perspective | distort | skew.",
      },
      {
        tag: "fix",
        text: "None of the three tiles ever highlighted when you picked one, so there was no way to tell which you were in. The code that works out which tool is lit kept its own private copy of the list of tool modes — a fourth copy — and that copy had never heard of perspective, so it lit the first one in the group no matter which you clicked. The copy is gone; there is one list now.",
      },
    ],
  },
  {
    version: "v8.43",
    date: "2026-08-17",
    headline: "Perspective — put a photo, or your words, onto a surface that recedes",
    entries: [
      {
        tag: "feature",
        text: "Drag the four corners and the image follows. Three tools in Edit share one box and differ only in what the other corners do when you drag one: Distort moves each corner on its own, Perspective mirrors the opposite edge so the shape stays a proper vanishing-point view, and Skew slides the edge keeping opposite sides parallel.",
      },
      {
        tag: "feature",
        text: "It works on text the way it works in Photoshop. Lay type down a car door and it recedes with the door — and it is still text. Click it again and the box comes back where you left it, because the four corners are stored against the words rather than baked into the picture. Change the wording or the size afterwards and the same perspective is reapplied to the new text instead of being stretched a second time.",
      },
      {
        tag: "rust",
        text: "The engine solves the projection and resamples the pixels; only the drag rules stay in the browser. That split is deliberate — the rules run on every mouse movement, up to 420 times a second, and sending each one to the engine is exactly the lag the brushes spent five releases getting rid of.",
      },
      {
        tag: "fix",
        text: "Two bugs got through every automated check and were found only by using the thing: the drag was being reset to a rectangle by an unrelated redraw, so applying it did nothing at all; and re-applying to already-warped text measured against the warped copy, compounding the distortion with no way back.",
      },
    ],
  },
  {
    version: "v8.42",
    date: "2026-08-17",
    headline: "One brush engine instead of three",
    entries: [
      {
        tag: "infra",
        text: "Nothing you can see, which is the point. All three brushes that draw a stroke — paint, the clone stamp and blur — now run the same code for keeping up with your cursor. Paint had its own copy, written first and left in place when the other two were fixed. One copy is now the only copy, so the three cannot drift apart and get fixed one at a time again.",
      },
      {
        tag: "perf",
        text: "Measured before and after at 420 pointer events a second: no change to how fast a stroke settles. That was the point of measuring — a tidy-up that quietly costs speed is not a tidy-up.",
      },
    ],
  },
  {
    version: "v8.41",
    date: "2026-08-17",
    headline: "The brushes keep up",
    entries: [
      {
        tag: "perf",
        text: "Clone stamp and blur used to fall behind the cursor and then catch up in a rush after you let go — worst at the big brush sizes, where a single clone-stamp stroke could bank almost eleven seconds of backlog. A stroke now keeps one request in flight and drops the positions it has already been overtaken by. Clone stamp at a 200 px brush went from 10,754 ms to 142 ms; blur at its default size from 2,509 ms to 492 ms. Pixelate and redact run through the same path as blur, so they got the same fix.",
      },
      {
        tag: "feature",
        text: "Text boxes resize up and down. v8.40 gave the box a width; the four corner handles now set a height as well. Text sits at the top of the box, and the box never shrinks below the words inside it.",
      },
      {
        tag: "fix",
        text: "Pick another shape and the one you just drew stays put. Drawing a circle and then clicking Rectangle used to retype the circle you had already placed. The shape is fixed at the moment you finish drawing it.",
      },
      {
        tag: "ui",
        text: "Guides have a color — cyan by default, ten to pick from, and the choice is remembered between sessions.",
      },
      {
        tag: "infra",
        text: "The save format moved again, for the second time in a week. As before, files written by every previous version still load. A guard that would have silently dropped last week's saves the moment this one landed was caught by a test before it shipped.",
      },
      {
        tag: "fix",
        text: "Two checks were repaired, both the same shape: a check that only ever ran one way reports on that one way, not on the code. The regression test guarding an old save-data bug had looked for a button that got renamed — it found nothing and timed out instead of checking anything, dark for about eighteen releases. And a new engine test was never registered as a build target, so it would not compile in the configuration the push check uses. Both fixed, and the release checks are now a script rather than a list somebody has to remember.",
      },
    ],
  },
  {
    version: "v8.40",
    date: "2026-08-14",
    headline: "Text boxes resize, and the words rearrange to fit",
    entries: [
      {
        tag: "feature",
        text: "Six handles — four corners and two sides — make a text box wider or narrower, and the text re-wraps inside it at the same size. For anyone who writes more than a few words: set the column you want and keep typing. The font-size handle is still there on its own stem, and still the only thing that changes the size.",
      },
      {
        tag: "rust",
        text: "Widen a box you narrowed earlier and the text flows back out. That works because the app stores what you typed, not where the lines happened to break — the breaks are recomputed by the engine every time, never baked in.",
      },
      {
        tag: "infra",
        text: "Adding this changed the format the app saves edits in. The change was built so files written by every previous version still load, so nobody loses the undo history attached to their photos — proven by tests that fail if that promise is ever broken.",
      },
    ],
  },
  {
    version: "v8.39",
    date: "2026-08-14",
    headline: "The Layers panel matches every other panel",
    entries: [
      {
        tag: "ui",
        text: "The mask actions were built as toggle-style buttons that could never light up, so they read as disabled. They are the same one-shot tiles the rest of the app uses now, the section divider matches, and the layer dropdown gets the label its neighbours have.",
      },
      {
        tag: "fix",
        text: "That pass turned up something worse: two mask controls moved into the Layers tool yesterday belong to the brush, and the app switches mask painting off the moment you leave the brush — so on that panel they could never appear at all. Hide/Reveal and Done now live on the Paint panel, where the strokes actually happen; Layers keeps Paint mask, Invert, Apply and Remove.",
      },
    ],
  },
  {
    version: "v8.38",
    date: "2026-08-14",
    headline: "Layers become a targeted thing",
    entries: [
      {
        tag: "feature",
        text: "The move/resize tab is now the Layers tool: pick a layer from a dropdown and everything below — Move, Resize, the mask controls — acts on that one layer. Verified at the engine level: the dropdown's value is the engine's active layer, both directions.",
      },
      {
        tag: "ui",
        text: "The mask buttons used to repeat on every row of the Review panel's layer list. They now exist once, in the tool, acting on the selected layer; rows show a small badge when a layer carries a mask, and a gear next to the layer count routes to the tool.",
      },
      {
        tag: "infra",
        text: "Before building any of it: does painting actually land on the layer you selected? Proven with a hidden layer — a stroke vanishes with its layer and returns with it, and the engine's per-layer pixel counts agree. Already true; now the UI shows the selection.",
      },
    ],
  },
  {
    version: "v8.37",
    date: "2026-08-14",
    headline: "Two handles that do what they look like they do",
    entries: [
      {
        tag: "ui",
        text: "The text box had eight handles and every one changed the font size. Now one does — a square on a stem, left of the box. Corners are reserved for resizing the box itself, which needs text reflow the model can't store yet; that work is scoped and filed rather than faked.",
      },
      {
        tag: "fix",
        text: "The layer resize box drew itself 26 pixels inside the canvas while the engine believed it was the full canvas — a 2-pixel nudge snapped the whole layer 26 pixels inward. The engine now decides the rectangle: the tightest box around the layer's actual pixels, and the overlay draws exactly that. Dragging scales your content, not the invisible padding around it.",
      },
      {
        tag: "ui",
        text: "The move/resize tab wears the layers icon.",
      },
    ],
  },
  {
    version: "v8.36",
    date: "2026-08-13",
    headline: "The refresh fix, finished",
    entries: [
      {
        tag: "fix",
        text: "v8.35 fixed the save; the loss survived on the restore side. On reload the app preferred replaying its edit log over the saved pixels — and clone stamp, emoji and Magic Eraser were never in the log. The app now counts: every edit deepens undo, only recorded edits grow the log, and a mismatch means the saved pixels carry the reload.",
      },
      {
        tag: "fix",
        text: "The detection could lose a race to a save already mid-write, which then marked the discredited log clean behind its back. Closed on both sides of the write and mutation-tested — six of six deliberately broken variants caught.",
      },
      {
        tag: "rust",
        text: "Reopening a photo showed undo as unavailable even when history was right there: the depth counter still counted the artboard as a disqualifying layer, a rule the recorder itself dropped back in the artboard rework. Undo depth now survives the reload.",
      },
      {
        tag: "infra",
        text: "Verified the way it failed: paint, stamp, refresh inside one second — both strokes present, undo live, on both engine modes. The bug predates the background engine; it just finally got tested this hard.",
      },
    ],
  },
  {
    version: "v8.35",
    date: "2026-08-13",
    headline: "Clone stamp, emoji and Magic Eraser survive a quick refresh",
    entries: [
      {
        tag: "fix",
        text: "Paint and pens replay from the edit log on reload; clone stamp, emoji and Magic Eraser exist only as pixels, saved by an autosave that waited 2.5 seconds. Refresh before it fired and the work was gone — the old last-chance save at page close silently stopped working on the background thread. Reproduced: stamp, refresh, stroke gone.",
      },
      {
        tag: "fix",
        text: "The app now notices when a document holds edits the log does not cover and saves 300 milliseconds after the stroke instead. Demanding coverage matters: the first attempt checked whether the log was recording, and a log can be recording and still not contain the stamp.",
      },
      {
        tag: "infra",
        text: "The real fix — recording these tools in the log so they replay like paint — is filed with a number.",
      },
    ],
  },
  {
    version: "v8.34",
    date: "2026-08-13",
    headline: "The brush follows the cursor. Actually, this time",
    entries: [
      {
        tag: "fix",
        text: "The morning's fix helped the wrong bottleneck. The real one: the old blocking brush had accidental flow control — the browser delivered pointer positions only as fast as the engine could absorb them. The background engine never blocks, so a real mouse's hundreds of positions per second became queued work: a 1.4-second stroke measured 17 seconds of ink lag.",
      },
      {
        tag: "fix",
        text: "Flow control is now explicit: one paint operation in flight, the newest position replaces any waiting one, one screen refresh per frame. Same stroke after: 0.26 seconds behind at release, level with the cursor during. No detail lost — the engine draws the segment between landed points, the same input the blocking version always fed it. Clone stamp had the same flaw, same fix.",
      },
      {
        tag: "infra",
        text: "Why every gate missed it: test automation moves a polite 25 times a second; a hand does not. Hot-path checks here now drive events at hardware rates.",
      },
    ],
  },
  {
    version: "v8.33",
    date: "2026-08-13",
    headline: "The brush follows the cursor again when signed in",
    entries: [
      {
        tag: "fix",
        text: "Signed-in accounts autosave to the cloud 2.5 seconds after each edit, and that autosave reads the entire document — 29.5 MB with strokes on it. On the background thread that answer blocked the queue brush strokes travel through, right as the next stroke began: a call that takes a third of a millisecond measured at 407 ms stuck behind it. Autosave now waits until the pointer is up. The data is no fresher mid-stroke, so waiting costs nothing.",
      },
      {
        tag: "perf",
        text: "Measured while chasing it: the background-thread brush is smoother than the old one ever was — a clean 60 fps logged out, against about 27 before.",
      },
      {
        tag: "infra",
        text: "Also: three places still described the background engine as switched off and waiting. Accurate for eighteen releases, wrong the morning the default flipped. They now say what is true.",
      },
    ],
  },
  {
    version: "v8.32",
    date: "2026-08-13",
    headline: "Heavy operations no longer freeze the interface",
    entries: [
      {
        tag: "perf",
        text: "The engine now runs on a background thread by default, and draws the photo from there. Sharpening a large photo used to lock the page for about 130 milliseconds; it now blocks the interface for zero. The work takes as long as it ever did — the app just stays responsive while it happens.",
      },
      {
        tag: "rust",
        text: "Eighteen releases of groundwork shipped dark before this switch was thrown: every engine read made safe to wait for, related answers bundled so they cannot describe two different moments, and the canvas moved to the background thread so drawing never crosses back.",
      },
      {
        tag: "infra",
        text: "The escape hatch: set ih_engine_worker to 0 and reload to put the engine back on the main thread. Takes effect on the next load, like every kill switch here.",
      },
    ],
  },
  {
    version: "v8.31",
    date: "2026-08-13",
    headline: "The ledger, closed out",
    entries: [
      {
        tag: "infra",
        text: "No app code changed. The background-engine project's decision record still described finished work as mid-flight; its table now says what happened, with the numbers that mattered — about 130 ms of interface blocking down to zero.",
      },
      {
        tag: "perf",
        text: "One number had never been measured: the first heavy operation of a fresh session, on the theory a background thread starts cold. It does not — 231 ms against 206, inside each other's ordinary variation. Loading the photo warms it as a side effect.",
      },
      {
        tag: "infra",
        text: "The one remaining decision — on by default — now has its full pre-flight written down, so making it is a twenty-minute job. It stays off today.",
      },
    ],
  },
  {
    version: "v8.30",
    date: "2026-08-13",
    headline: "The off switch took the app with it",
    entries: [
      {
        tag: "fix",
        text: "The switch that turns the background engine off was documented as working immediately. It did not: flipping it while a photo was open closed the whole editor — not a blank canvas, an empty page.",
      },
      {
        tag: "fix",
        text: "The drawing code asked the setting where to draw instead of asking where the photo actually was. It now asks where the photo is, which is a question that cannot be answered wrongly.",
      },
      {
        tag: "infra",
        text: "The switch takes effect the next time the app loads, like every other switch here. Flipping it mid-session is now harmless. Three comments that promised more have been corrected, and a test fails if that promise creeps back.",
      },
      {
        tag: "infra",
        text: "Nine internal checks resolved file paths relative to wherever the test runner was started, so from the wrong place they read no files and passed while checking nothing. Fixed and verified by planting a real violation.",
      },
    ],
  },
  {
    version: "v8.29",
    date: "2026-08-13",
    headline: "Everything the background thread had never been asked to do",
    entries: [
      {
        tag: "infra",
        text: "The engine can run on a background thread, switched off by default. Last release was the first time it had ever been driven end to end, and it found two faults in one sitting — so this release drove the rest of the app that way too.",
      },
      {
        tag: "fix",
        text: "Every export format, saving and reloading, undo and redo twenty-two deep, layers added and duplicated and deleted and reordered and hidden, rotate, text, the pen, the Magic Eraser and the batch editor — all with the background thread doing the work. Nothing broke.",
      },
      {
        tag: "infra",
        text: "Partway through, reloading appeared to lose two edits. The test itself caused it by reaching past the app to the engine underneath, and the app had already said so in the console. A clean re-run restored correctly.",
      },
    ],
  },
  {
    version: "v8.28",
    date: "2026-08-13",
    headline: "The background thread was drawing to a canvas nobody could see",
    entries: [
      {
        tag: "fix",
        text: "Opening a second photo left the canvas blank. A canvas can be handed to a background thread exactly once, and the app was building a new thread for every photo — destroying the one that held the canvas. The thread is now kept and the photo swapped inside it.",
      },
      {
        tag: "fix",
        text: "The undo counter, image dimensions and layer list stopped updating. The engine answers those in one bundle so they cannot disagree, and a bundle is a handle into the engine's memory, which means nothing on the other side of a thread. Bundles are now unpacked before they cross.",
      },
      {
        tag: "perf",
        text: "Measured: sharpening a 4.3-megapixel photo blocks the main thread for 119 ms today and 0 ms on the background thread. Longest gap between frames drops from 191 ms to 25 ms — one dropped frame instead of eleven.",
      },
      {
        tag: "infra",
        text: "The background engine still ships switched off. Two faults this size, found the first time it was driven end to end in a browser, are a reason to let it sit before turning it on.",
      },
    ],
  },
  {
    version: "v8.27",
    date: "2026-08-12",
    headline: "A bug that was never a bug",
    entries: [
      {
        tag: "fix",
        text: "For a week the app appeared to hang on “Loading your workspace…” whenever it was opened for testing, and it was blamed in turn on signing in, on the cloud sync, and on how many photos were stored. All three were wrong. A browser gives an inactive tab no animation frames at all — none, not merely fewer; measured here as zero in nearly four seconds. Every animation runs on those frames, so in a tab nobody is looking at they all stop partway through.",
      },
      {
        tag: "fix",
        text: "The startup screen begins fading out and stops fading, so it sits there forever. The tool sidebar begins sliding in and stops off the left edge of the screen, which is why clicking a tool appeared to do nothing — the button was not where it looked. Instrumenting every step of startup showed it finishing in about two seconds. Nothing was hanging; a picture had frozen over the top of a working editor.",
      },
      {
        tag: "infra",
        text: "Also: when the background thread declines to draw — because the canvas it was given has been replaced — it now says so instead of quietly doing nothing. A silent refusal and a refusal that never happens look identical, which is exactly the confusion above, one layer down.",
      },
    ],
  },
  {
    version: "v8.26",
    date: "2026-08-12",
    headline: "The test that could have said no said yes",
    entries: [
      {
        tag: "infra",
        text: "No code changed; this is the missing proof from the last release. Moving the engine to a background thread rests on one assumption: that when the app fires off a batch of edits, they arrive in the order they were sent. If they do not, your undo history stops matching what you did — not with an error, just quietly wrong. That assumption had never been tested, only read off the source and believed. It now holds: sixteen edits fired at once, with no waiting in between, produced a recorded history byte-for-byte identical to the same sixteen run the ordinary way.",
      },
      {
        tag: "fix",
        text: "The last release could not run this test at all. The history only records an edit when the picture is next redrawn, and the test never redrew it — so it was comparing an empty history against an empty history and calling that a match. The fix was one line; noticing was the work.",
      },
      {
        tag: "infra",
        text: "And the test was tested first. Running the same eight edits in reverse order produces a completely different fingerprint, which is what makes “identical” mean anything — a measurement that cannot tell two orders apart cannot prove the order was kept. One check is still outstanding before the switch can be turned on: what happens when the canvas is replaced mid-session.",
      },
    ],
  },
  {
    version: "v8.25",
    date: "2026-08-12",
    headline: "The engine ran on a background thread, and drew the photo from there",
    entries: [
      {
        tag: "perf",
        text: "Off by default, but it ran: the engine worked on a background thread and painted the picture from there. The proof is structural rather than a claim — once the canvas is handed over, the main thread physically cannot draw to it, the browser refuses. So a photo appearing on screen can only have been painted by the other thread. It appears.",
      },
      {
        tag: "fix",
        text: "Turning it on immediately found two bugs, both of the kind that show nothing. The canvas is created when the editor opens, but the background thread is not started until you open a photo — so handing the canvas over at the moment it appeared never happened, and the other thread drew into nowhere. It now waits until there is somewhere to send it.",
      },
      {
        tag: "fix",
        text: "The second is worse and older. When the canvas is replaced — which happens crossing into Batch — the background thread kept a handle to the old one as well, and would have carried on painting into a canvas that no longer exists. Nothing thrown, nothing logged, just a blank picture from an ordinary action. That is the exact failure an earlier release built a safety net for, and the net had a hole: its check was satisfied by the file merely mentioning the rule. Both are fixed.",
      },
      {
        tag: "infra",
        text: "What is not yet proven, stated plainly: the most important test — that the undo history comes out byte-for-byte identical on both threads — did not run. The operations reachable from a console are not the ones the history records, so the comparison would have been empty against empty, which proves nothing. The picture comparison did pass, on an eighteen-step sequence of drawing, undoing and redoing. The switch stays off until the missing test has actually run.",
      },
    ],
  },
  {
    version: "v8.24",
    date: "2026-08-12",
    headline: "The engine is created in one place now, not five",
    entries: [
      {
        tag: "infra",
        text: "Nothing you can see. Opening a photo, pasting one, getting one back from an AI tool, restoring one from its edit history — each of those built the engine itself, and each would have needed its own answer for “what if the engine lives on another thread”. They now all go through one function that makes that decision once. The switch is still off and the local path does exactly what it did before, verified by drawing on a photo and watching the stroke land.",
      },
      {
        tag: "fix",
        text: "The code for talking to a background thread had never actually been part of the app — written, tested against a stand-in, then removed by the bundler because nothing imported it. The moment something did, the build failed outright: the app packages background workers in a format that cannot handle a worker which loads code on demand, and the engine worker does exactly that. It had never been able to build. Now it can.",
      },
      {
        tag: "fix",
        text: "Found a guard with no test behind it. Moving the engine somewhere else means shutting down the previous one, because the memory it holds is never given back — a forgotten instance makes the tab permanently heavier for the rest of the session. The shutdown was written correctly and nothing checked it, which turned up by deliberately breaking it and watching every test still pass. There are tests now.",
      },
    ],
  },
  {
    version: "v8.23",
    date: "2026-08-12",
    headline: "Three reasons the next step could not work the way it was planned",
    entries: [
      {
        tag: "infra",
        text: "Nothing you can see. The next step of moving the engine to a background thread was written up as a small one — swap the body of a single function, change nothing else. Checking it against the code first found three reasons that cannot work.",
      },
      {
        tag: "fix",
        text: "The engine gets built in the wrong place. The function meant to be the swap point receives an engine already created and loaded with your photo on the main thread, and a background thread cannot adopt that — it would have to build a second one, which means two copies of your undo history, the exact thing this change exists to avoid.",
      },
      {
        tag: "fix",
        text: "A stand-in that forwards everything says yes to everything. Four features check whether the engine can do something by asking whether the method exists, and a forwarding stand-in answers yes on every build, including ones that genuinely cannot. Fixed, and the fix is better than the original: the background thread now reports what it can actually do, so the list can never drift out of date — the same drift that caused the wrong numbers two releases ago.",
      },
      {
        tag: "perf",
        text: "And the fast path for drawing cannot cross a thread boundary at all. Drawing works by pointing directly at the engine's memory rather than copying it, and a pointer into one thread's memory means nothing on another. So moving the canvas across has to happen at the same time as everything else rather than afterwards.",
      },
    ],
  },
  {
    version: "v8.22",
    date: "2026-08-12",
    headline: "Every read from the engine now waits for the answer",
    entries: [
      {
        tag: "fix",
        text: "Thirty-six more places converted — the undo log's save and restore paths, the tile flush, the Magic Eraser's removal, the Remove Object action. Nothing you can click behaves differently. What changes is that when the engine moves to a background thread none of these will quietly start lying, and a surprising number of them would have: un-awaited, a check like “is this log still describing the document?” stops being able to answer no, because the unfinished answer itself counts as a yes.",
      },
      {
        tag: "fix",
        text: "One of them caught me out, which is the useful part. The log's trustworthiness check has two callers and I updated one. The type checker was happy — asking about an unfinished answer is legal code — and the migration's own counter was happy too, because it counts calls into the engine and this was a call into a helper. An ordinary persistence test caught it instead, asserting that a broken log never gets written to disk. The dangerous conversions are the ones where nothing complains.",
      },
      {
        tag: "perf",
        text: "The last of the mouse-move handlers are converted, so that tally is at zero for the first time. Verified the way it has to be: a paint drag leaves one continuous stroke, which is only true if every dab landed and none was discarded for arriving late.",
      },
    ],
  },
  {
    version: "v8.21",
    date: "2026-08-12",
    headline: "The measuring tape could not see 31 of the engine's own methods",
    entries: [
      {
        tag: "fix",
        text: "Nothing about the app changed; the number everyone has been steering by did. The tool that counts how much of the engine migration is left reads the engine's method list out of a hand-maintained file sitting next to the real generated one — and that file had drifted, listing 249 methods where the engine has 280. A method missing from it is not counted wrong, it is invisible. Thirty-six call sites had never been counted in any release. The real figure is 29, not 5.",
      },
      {
        tag: "infra",
        text: "Fourth time in this project a number has turned out to be a statement about the instrument rather than the code, and the fix is the same each time: read from the source of truth instead of a copy, and say so loudly when the two disagree.",
      },
      {
        tag: "perf",
        text: "Eleven of the mouse-move sites are converted — the lasso's live wire, the paintbrush, the blur brush, the eyedropper magnifier, the text hover, the Magic Eraser overlay, the selection preview and the histogram. Each needed a decision rather than a keystroke, because two mouse-moves can now be in flight at once: a preview that arrives late should be thrown away, and a paint dab that arrives late absolutely should not.",
      },
      {
        tag: "ui",
        text: "The Trail Log's August card was rendering empty. It ranks a month's highlights by how many features each release carried, and August carried none — fifty-nine releases of engine work, not one of them a feature. A busy month looked like a dead one. It now counts everything a release shipped when a month has no features at all.",
      },
    ],
  },
  {
    version: "v8.20",
    date: "2026-08-12",
    headline: "The counter said done, and it was not counting everything",
    entries: [
      {
        tag: "infra",
        text: "Nothing changed in the app. The engine has been moving to a background thread in stages since June, and the next stage was recorded as ready to start. It is not — this release is the correction and the evidence for it.",
      },
      {
        tag: "fix",
        text: "The migration tracks how many places still read from the engine in a way that would break on a background thread, and that counter hit its floor last release. It was never counting one category: the calls that run on every mouse-move, deliberately left until last. Fifteen of those eighteen still read the old way, and all fifteen would fail quietly — the lasso's “am I drawing?” check unable to say no, the eyedropper reading color out of nothing, the brush thinking every mouse-move changed the picture.",
      },
      {
        tag: "perf",
        text: "The obvious worry — that waiting on a background thread every mouse-move would make drawing laggy — was measured back at the start and is not true. The round trip is a tenth of a millisecond, about half a percent of one frame. So this is work, not a redesign. The real catch is different: a mouse-move handler that waits can be handed the next mouse-move before it has finished the last one, which is the same trap the pen tool hit two releases ago.",
      },
    ],
  },
  {
    version: "v8.19",
    date: "2026-08-12",
    headline: "The pen waits for the answer, and still draws on the first frame",
    entries: [
      {
        tag: "fix",
        text: "Finishing a pen path now waits for the engine to confirm it before keeping that path selected. It is the last of ninety-one changes of this kind, and the one left until the end, because the answer here is the whole point rather than a formality — the id that comes back is what keeps the color and Background controls pointing at the thing you just drew.",
      },
      {
        tag: "fix",
        text: "Clicking the canvas does not wait. It drops the anchor immediately, and if it turns out you clicked a path that already existed, the anchor is thrown away and the path opens instead. Nothing is committed until you finish, so there is nothing to undo. Click-drag on that first anchor still pulls the curve handles out of it on the same frame, which is what doing this the obvious way would have cost.",
      },
      {
        tag: "fix",
        text: "Holding Enter now finishes a path once. Because finishing waits, it could be asked to finish twice before it had finished once — two identical paths stacked exactly on top of each other, one undo step each, looking like one path until you delete it and the other is still there.",
      },
      {
        tag: "infra",
        text: "That closes the stage: every engine read that hands a value back now waits for it, except five that stop crossing the boundary at all when the canvas moves into the worker. A type on the way in had been quietly declaring it returned nothing, which would have let the whole change pass its checks while paths stopped staying selected.",
      },
      {
        tag: "infra",
        text: "One thing this does not settle, written down rather than quietly counted as passed: leaving the pen mid-path commits it on the way out, and that still works — but the engine answers instantly today, so the gap this is supposed to be risky in does not exist yet. It appears when the engine moves to a background thread. The reasoning for why it stays safe is recorded; running it is the next step's job.",
      },
    ],
  },
  {
    version: "v8.18",
    date: "2026-08-12",
    headline: "Four things the code said about itself that were no longer true",
    entries: [
      {
        tag: "fix",
        text: "Four places in the codebase described how far the engine-in-a-worker migration had got, and all four had drifted. One had been wrong for ten releases while the number it quoted fell by 89. The one that matters is the description under the “Engine in a Worker” switch in Features, because that is the one a person actually reads. They now all say the same thing, and it is the true one.",
      },
      {
        tag: "fix",
        text: "A fifth called itself “the last truthy trap in the codebase” when it shipped — and was disproved the next day by another one hiding a line below its own call. It now records that instead: “none left” is a statement about the tool doing the looking, not about the code.",
      },
      {
        tag: "infra",
        text: "The pen tool's last two engine calls are now designed rather than just deferred. They are the only thing standing between this migration and the end of its current stage, and they are not the “make it wait for the answer” job the other 89 were — so the design, the eight gestures that have to be tested, and the four ways to prove those tests actually work are written down before anyone starts.",
      },
    ],
  },
  {
    version: "v8.17",
    date: "2026-08-12",
    headline: "The readout that waits for the answer",
    entries: [
      {
        tag: "infra",
        text: "The readout that mirrors the open document — image size, zoom, the undo and redo counts, the layer list — now waits for the engine's answer. It runs after almost every edit you make, which makes it the most-traveled call of the lot, and the last one of these that was a straightforward conversion.",
      },
      {
        tag: "fix",
        text: "It needed a guard. Switching photos puts the old document down, but the old engine is still alive underneath, so a reply already on its way still arrives — carrying the previous photo's size and undo history, landing on top of the photo you just opened. Nothing would break and nothing would be logged; the numbers beside your new photo would simply be the old photo's until your next edit corrected them. Every reply is now checked against the document that asked for it, and dropped if you have moved on.",
      },
      {
        tag: "infra",
        text: "The remaining two are not this kind of work. Both belong to the pen tool: one hands back the id of the path you just finished so it stays selected, the other decides on mousedown whether you are re-opening an existing path or starting a new one. Neither can simply wait — the overlay has to learn a waiting state first, and one of them runs while the overlay is being torn down, where waiting is not available at all.",
      },
    ],
  },
  {
    version: "v8.16",
    date: "2026-08-11",
    headline: "The check that was hiding one line up",
    entries: [
      {
        tag: "infra",
        text: "Four more of the app shell's engine calls now wait for the answer: placing an object into a grid cell, saving the working copy of a photo, the canvas checksum in the info panel, and the “photo only” share export.",
      },
      {
        tag: "fix",
        text: "The placement one had a check that would have quietly stopped checking. It asks the engine “did that actually move anything?” and skips the redraw when the answer is no — but the question sits a line above the answer, which is enough to hide it from the tool that finds this class of bug. Found by hand and fixed; the tool's report of “none left” turns out to describe the tool, not the code.",
      },
      {
        tag: "infra",
        text: "Two calls in this file are deliberately not done yet. Both belong to the pen tool, and converting them means reworking how the pen overlay finishes a path — including what happens when you switch away mid-draw, which cannot wait for an answer at all. That is its own piece of work rather than the tail of this one.",
      },
    ],
  },
  {
    version: "v8.15",
    date: "2026-08-11",
    headline: "The last check that could stop checking",
    entries: [
      {
        tag: "infra",
        text: "Exporting a layered .ora file now waits for the engine's answer — the last six of these conversions, and the last of a particular kind of bug with them.",
      },
      {
        tag: "fix",
        text: "That kind: a check written as “if the engine says yes”. Left half-converted it stops being a check at all and always says yes. This one decided whether your live text and shapes had been baked into pixels for the export — and baking them clears your redo history, so the app tells you when it happens. Broken, it would have told you that on every .ora export, including ones where nothing was baked. There are now none of these left anywhere in the app.",
      },
      {
        tag: "infra",
        text: "What this release does not do is make the export atomic. The file is still assembled across several moments, and this change slightly widens that window rather than closing it — closing it needs the export to notice the picture changed underneath it and refuse, which was decided four releases ago and is not built yet. Checked by exporting a real two-layer file and taking the archive apart: both layers present, and the dimensions recorded inside it match the picture.",
      },
    ],
  },
  {
    version: "v8.14",
    date: "2026-08-11",
    headline: "The measurement arrives before the drawing does",
    entries: [
      {
        tag: "infra",
        text: "The last piece of the text-measuring work, and the one that was written down as the plan two weeks ago and never built. Laying out the text box needs to know how wide your text is and where its ink starts — and that happens while the screen is being drawn, which is the one place that cannot wait for an answer. So it now asks just before, off to the side, and the drawing reads what was already worked out.",
      },
      {
        tag: "fix",
        text: "It was built last on purpose. Four other places also asked for those measurements and could not cope with “don't know” — the batch stamp in particular refuses and skips a photo rather than guess. Removing the old path before those four had moved would have broken them silently, so they moved first, in the two releases before this one.",
      },
    ],
  },
  {
    version: "v8.13",
    date: "2026-08-11",
    headline: "The batch stamp refuses properly now",
    entries: [
      {
        tag: "infra",
        text: "The batch stamp — logo and text, applied across a whole gallery in one pass — now waits for the engine's answer.",
      },
      {
        tag: "fix",
        text: "This was the riskiest piece left. The text stamp measures your text in the engine so it can corner-align it, and it is written to refuse and skip a photo rather than guess, because guessing would put the text in the wrong corner of every image at once. That refusal was about to stop working: the check it used to spot a missing measurement would have started passing in exactly the situation it was written for, and the whole batch would have been stamped at a nonsense position instead of being skipped and reported. Rather than teach it to handle that, the measurement now simply waits — so there is nothing to miss.",
      },
      {
        tag: "perf",
        text: "Checked by running a real four-photo batch and reading back every coordinate the engine was handed: all finite, none nonsense — and five stamps of the same text cost a single measurement, because the result is remembered.",
      },
    ],
  },
  {
    version: "v8.12",
    date: "2026-08-11",
    headline: "Text waits for the answer, and doesn't drift",
    entries: [
      {
        tag: "infra",
        text: "The text tool now waits for the engine's answer — adding text, re-opening it to edit, clicking an existing text, and refreshing the list after an undo.",
      },
      {
        tag: "fix",
        text: "Two of those calls measure where a letter's ink actually starts inside its tile, which is what stops committed text landing a few pixels off from the preview you typed against. They now wait properly rather than accepting “don't know” for an answer — they never needed to guess, because unlike the drawing code they aren't running while the screen is being painted.",
      },
      {
        tag: "fix",
        text: "Checked by round-trip rather than by eye: place a text, click it to re-open it, then commit it again unchanged. It must not move by a single pixel, and it doesn't — placing and re-opening are exact inverses of each other, so either one being wrong would show up immediately.",
      },
    ],
  },
  {
    version: "v8.11",
    date: "2026-08-11",
    headline: "The layered-export decision, measured",
    entries: [
      {
        tag: "infra",
        text: "A decision open since the background-thread work started: whether exporting a layered .ora file should ask the engine for everything in one go, so the file can't be assembled from two different moments. Measured, the answer is no — reading the layers one at a time peaks at about 5 MB however many layers there are, while asking for them all at once holds 11 MB for two layers and 27 MB for five, climbing with no ceiling. The browser never gives that memory back, and unlimited layers is a paid feature, so the worst case lands on someone paying.",
      },
      {
        tag: "fix",
        text: "Instead the export will check whether the document changed underneath it and refuse to write a file it can no longer vouch for. A failed export you can retry beats a corrupt one you keep. Two problems were also separated that had been filed as one: baking annotations into pixels before an export cannot tear the file, because it finishes first — but it does clear your redo history as a side effect of exporting, which is worth fixing on its own.",
      },
    ],
  },
  {
    version: "v8.10",
    date: "2026-08-11",
    headline: "A safety claim nobody had checked",
    entries: [
      {
        tag: "infra",
        text: "One of the remaining pieces of the background-thread migration was documented as safe on the strength of a claim nobody had tested: that every place asking for text measurements already copes with not getting an answer. Two of the six do not — the batch text stamp is written to refuse rather than guess, on purpose, because guessing would corner-align a whole gallery of photos to the wrong place.",
      },
      {
        tag: "fix",
        text: "Worse, it would not actually refuse. The check it uses to spot a missing answer stops working in exactly the situation it was written for, and a whole batch would be stamped at a nonsense position instead of being skipped and reported. Nothing changed in the app: the claim is corrected where it was written, and the corrected plan recorded — the two places that genuinely cannot wait keep their fallback, and the four that can wait should simply wait.",
      },
    ],
  },
  {
    version: "v8.9",
    date: "2026-08-11",
    headline: "Shapes, arrows and pins wait for the answer",
    entries: [
      {
        tag: "infra",
        text: "Seven more engine calls converted — but the work was the wiring between them rather than the calls themselves. Committing a shape and reloading the shape list are each triggered from four or five places (Enter, clicking away, switching tools, undo), and two of those had to keep their order: clicking an existing shape re-selects it only because the pending edit is committed first, and the check for “what did I click” reads the list that commit writes.",
      },
      {
        tag: "fix",
        text: "The clearest proof it still works is the pins: drop two and they come out numbered 1 and 2. The second one only knows it is the second because it reads the first back from the engine — so that sequence is the conversion working, observed rather than argued.",
      },
    ],
  },
  {
    version: "v8.8",
    date: "2026-08-11",
    headline: "The whole Select tool waits for the answer",
    entries: [
      {
        tag: "infra",
        text: "Wand, edge-aware, color range, magnetic lasso and both marquees — thirteen engine calls in one file, the largest batch of this run, and five of them were checks written as “if the engine says yes”.",
      },
      {
        tag: "fix",
        text: "Every mode was then driven in a real browser, and each left the right entry in the history: Magic Wand, Edge Select, Color Range, Magnetic Lasso, Marquee, Ellipse Marquee, Select All, Delete Selection, Selection to Layer.",
      },
      {
        tag: "perf",
        text: "The live wire that follows your cursor while a lasso is open was deliberately left alone. It runs on every mouse-move, and it is the one place in this file where waiting for an answer would cost a frame.",
      },
    ],
  },
  {
    version: "v8.7",
    date: "2026-08-11",
    headline: "The check that runs on every tool switch",
    entries: [
      {
        tag: "infra",
        text: "The two AI buttons and the layer-resize box now wait for the engine's answer — four more calls converted for the background-thread move.",
      },
      {
        tag: "fix",
        text: "Both AI buttons were then checked on a real signed-in account, with the upload step blocked so no credit was spent: each hands the model a full-size PNG of the current picture, and Remove Object opens its window with the image already loaded — which is the part that breaks first if the wait is left out.",
      },
      {
        tag: "fix",
        text: "Dropping a resize box and pressing Enter is a “commit”, and the same commit runs quietly every time you switch tools, on the understanding that it does nothing when no box is open. That “does nothing” is a check, and the check is the call converted here — left half-done it would have stopped saying no, and every tool switch would have added a step to your undo history for a box that was never there. Checked in the browser: six tool switches with nothing pending reached the engine zero times, and a real box still commits on the first Enter.",
      },
    ],
  },
  {
    version: "v8.6",
    date: "2026-08-11",
    headline: "The check that would have stopped checking",
    entries: [
      {
        tag: "infra",
        text: "The last three files with a single engine call left in them — the export dialog's size label, the eyedropper and the clone stamp — now wait for the engine's answer. All three needed the surrounding code rearranged rather than one keyword added.",
      },
      {
        tag: "fix",
        text: "The clone stamp's call is the check for whether a source point has been set yet, and that check sits inside an `if`. Converted carelessly it would have stopped rejecting anything and the stamp would have painted from wherever the engine happened to be, with nothing thrown and nothing logged. Verified in the browser both ways round: a click with no source still does nothing, and a source-then-stamp still leaves a stroke.",
      },
    ],
  },
  {
    version: "v8.5",
    date: "2026-08-11",
    headline: "Four more calls wait for the answer",
    entries: [
      {
        tag: "infra",
        text: "Copying a selection to the clipboard, both of the paths that save an edited photo, and the OCR button that pulls text out of an image now wait for the engine's answer before using it.",
      },
      {
        tag: "infra",
        text: "This batch was picked for being dull. Each of the four already sat inside code that waits for something else, so each was a single keyword. The three remaining files with one call left in them are not like that — every one needs the surrounding code rearranged first — so they are queued as their own batch instead.",
      },
    ],
  },
  {
    version: "v8.4",
    date: "2026-08-11",
    headline: "The histogram was doing a full pass every frame",
    entries: [
      {
        tag: "infra",
        text: "Copy-to-clipboard and the single-photo download now wait for the engine's answer before using it.",
      },
      {
        tag: "perf",
        text: "The fourth call in that file turned out not to be ordinary work at all: the histogram under the image is redrawn from a full pass over the whole picture \u2014 eleven million samples \u2014 and the code that asks for it runs once per animation frame until the bars settle. It is now filed with the other frame-rate work rather than queued for a change that would have made it wait for a round trip each time.",
      },
    ],
  },
  {
    version: "v8.3",
    date: "2026-08-10",
    headline: "The export paths wait for the answer",
    entries: [
      {
        tag: "infra",
        text: "Saving a photo, sharing a link and building the .zip of a whole gallery now wait for the engine's answer before using it \u2014 six more calls converted for the background-thread move.",
      },
      {
        tag: "fix",
        text: "One of them could not simply wait: the thumbnail helper checked its result for emptiness inside a hand-rolled promise, and once the thing it was checking became a promise itself, that check would have quietly stopped working. Rewritten so the check still fires. Verified against the real thing rather than only by tests \u2014 PNG, JPEG and WebP each came back as genuinely that format, and a twelve-photo .zip built correctly with an edited photo among them.",
      },
    ],
  },
  {
    version: "v8.2",
    date: "2026-08-10",
    headline: "Four calls that were on the redraw path all along",
    entries: [
      {
        tag: "infra",
        text: "Four more engine calls turned out to sit on the path that repaints the canvas \u2014 not because of anything in the functions themselves, but because the redraw reaches into two other files to call them. Their names give nothing away, and the check that finds this class of problem only ever looks at a function's own name, never at who calls it from somewhere else. Left in the ordinary queue, the next batch would have made the redraw wait for a round trip on every frame.",
      },
    ],
  },
  {
    version: "v8.1",
    date: "2026-08-10",
    headline: "A source file that no search could see",
    entries: [
      {
        tag: "fix",
        text: "One source file contained two invisible NUL characters, used as a separator inside a cache key. That is enough to make every search tool classify the file as binary and skip it silently \u2014 so searching the project for anything defined in it returned a confident zero. It surfaced by contradiction: the history said an identifier had been added and never removed, while the search said it did not exist. The characters are now written as an escape: identical behavior, and the file is searchable again.",
      },
      {
        tag: "infra",
        text: "Also three more engine calls converted for the background-thread move \u2014 flip-horizontal, flip-vertical and copy-region now wait for the engine's answer before using it. Checked in a browser: flip both ways, then three undos, landing back on a pixel-for-pixel identical image.",
      },
    ],
  },
  {
    version: "v8.0",
    date: "2026-08-10",
    headline: "The bookkeeping, corrected the other way",
    entries: [
      {
        tag: "infra",
        text: "Yesterday's release fixed a rule that was filing live drawing code as ordinary work. This one retires that rule entirely, because it was wrong far more often in the opposite direction: of the 21 calls it alone marked as “drawing hot path”, 19 were ordinary once-per-click actions — commit, cancel, apply-crop, drop-a-pin, mouse-down, mouse-up. They had been set aside to be done last, which meant nobody was looking at them.",
      },
      {
        tag: "fix",
        text: "So the list of remaining work goes up, not down. That is the honest number, and the first one the rest of this migration can actually be planned against. Two calls really do belong on the fast path despite ordinary-sounding names, and they are now listed individually with the reason, rather than caught by a pattern that happened to match.",
      },
    ],
  },
  {
    version: "v7.99",
    date: "2026-08-10",
    headline: "A checklist that could never reach zero",
    entries: [
      {
        tag: "infra",
        text: "The checklist tracking the background-thread migration had a target it could never reach: five of the calls it was counting are ones the plan says must not be changed, because a later stage removes that code path entirely. The checklist wanted them at zero; the plan forbade touching them.",
      },
      {
        tag: "fix",
        text: "Left alone that doesn't just stall, it pushes the wrong way — sooner or later someone grinds the number down, meets those five, and “finishes the job” by changing the one piece of code that repaints the canvas on every frame. They are now named with the reason, and changing them makes the test suite fail loudly instead of looking like progress.",
      },
    ],
  },
  {
    version: "v7.98",
    date: "2026-08-10",
    headline: "Undo waits for the answer before it repaints",
    entries: [
      {
        tag: "infra",
        text: "Undo, redo, jump-to-step and delete-step now wait for the engine's answer before repainting. Four of the five were the same shape — “if the engine says it undid something, repaint” — and once the engine answers from a background thread that question stops being answerable on the spot. Left alone, every Ctrl+Z would have repainted and re-synced whether or not anything was actually undone.",
      },
      {
        tag: "fix",
        text: "Checked in a browser rather than only by tests, because a broken undo button is not something a type checker can see. Undo and redo work from both the toolbar and the keyboard, and pressing Ctrl+Z with nothing left to undo correctly does nothing at all.",
      },
    ],
  },
  {
    version: "v7.97",
    date: "2026-08-10",
    headline: "Correcting the instrument, not the app",
    entries: [
      {
        tag: "infra",
        text: "The tool that decides which engine calls sit on a drawing hot path had six of them filed as ordinary work — including the blur brush's drag, the eyedropper's magnifier and the text tool's hover highlight. The next batch of background-thread work would have made those wait for a round trip on every mouse movement, which is a dropped frame in exactly the places you would notice one. Nothing in the app changed; the list it was working from did.",
      },
      {
        tag: "fix",
        text: "The old check looked for keywords in the six lines around a call, which meant it could not see which handler the call was inside. It had split a single mouse-move handler across two categories — twice — and in one case the only thing marking a line as hot was the word “preview” appearing inside a nearby variable name. It now reads the enclosing function's name instead.",
      },
    ],
  },
  {
    version: "v7.96",
    date: "2026-08-10",
    headline: "The editor stopped answering a question nobody asked",
    entries: [
      {
        tag: "perf",
        text: "Every time the editor refreshed itself — after a brush stroke, an undo, a layer change — it rebuilt the entire image from scratch and checked every single pixel, to work out whether the picture had any transparency in it. On a 1385x2068 photo that was about 30 ms, and it was the whole cost of the refresh: the other ten things it collects took no measurable time at all. Nothing was using the answer. The canvas checkerboard used to ask and stopped in June when it became always-on; the question kept being asked anyway. Refreshing now costs nothing measurable.",
      },
      {
        tag: "rust",
        text: "The engine can still answer the question — it was taken off the path that runs after every edit, not deleted. If something needs it cheaply one day, that is the point to design it properly, with a real user of the answer to say what correct means.",
      },
    ],
  },
  {
    version: "v7.95",
    date: "2026-08-10",
    headline: "Saving a layered project describes one document, not several",
    entries: [
      {
        tag: "rust",
        text: "Exporting a layered .ora project asked the engine for the canvas size and the layer list as four separate questions, and the routine that flattens each layer first asked three more. Both sets describe one document and get written into one file, so once the engine moves to a background thread, a resize arriving mid-question could put a canvas size from before it next to a layer list from after — a broken .ora saved to disk with no error at the time. Each set is one question now.",
      },
      {
        tag: "perf",
        text: "The new engine call deliberately does not reuse the one the editor already had, which would have needed no new code: that one works out whether the image has transparency by rebuilding the entire picture and checking every pixel. Fine when the editor needs it, pure waste for a caller that wants a canvas size and a list of layer names.",
      },
    ],
  },
  {
    version: "v7.94",
    date: "2026-08-10",
    headline: "One question instead of two, where the gap would have mattered",
    entries: [
      {
        tag: "rust",
        text: "Clicking a pen path to re-edit it used to ask the engine two questions: which path is under this point, then give me every path so I can look that one up. Two questions with a gap between them. The gap is empty today; once the engine moves to a background thread it stops being, and a path deleted in that gap would make the click do nothing at all — no error, no message, just a click that does not work. It is one question now, and the engine keeps the rule the app used to apply itself: a rectangle drawn over a pen path still means “no pen path here” rather than reaching through it.",
      },
      {
        tag: "infra",
        text: "A second place that looked like exactly the same problem turned out not to be, and was deliberately left alone: clicking a text annotation commits whatever you were typing in between its two reads, so the gap there is intentional rather than accidental. Converting it would have changed what happens when you empty a text box and click where it was.",
      },
    ],
  },
  {
    version: "v7.93",
    date: "2026-08-10",
    headline: "The one number the background-thread plan assumed, measured",
    entries: [
      {
        tag: "perf",
        text: "The plan to move the engine onto a background thread rested on a number nobody had measured: what it costs to get finished pixels onto the screen from over there. It is 22 ms on a 3.1 megapixel photo, against 23 ms for the main thread doing the same work — no penalty, so the reason for picking this approach over the alternative holds up. Getting the number needed a real engine running inside a background thread that owns the canvas; two earlier experiments had each done one half of that and never both at once.",
      },
      {
        tag: "infra",
        text: "Two more things fell out of the run. The first operation after switching costs about 1.8x the ones after it, so the switch has to warm the thread up before handing it work. And the old thread has to be shut down rather than left idle, because the memory it holds is never given back. Nothing changes for you — the mode is still off.",
      },
    ],
  },
  {
    version: "v7.92",
    date: "2026-08-09",
    headline: "An off switch that works while you are using it",
    entries: [
      {
        tag: "infra",
        text: "More groundwork for moving the engine onto a background thread. The switch that turns that mode off now takes effect mid-session instead of only on reload: it swaps in a fresh drawing surface rather than trying to reclaim one it can no longer draw to. Nothing changes for you \u2014 the mode is still off.",
      },
    ],
  },
  {
    version: "v7.91",
    date: "2026-08-09",
    headline: "Knowing which canvas is the real one",
    entries: [
      {
        tag: "infra",
        text: "Groundwork for moving the engine onto a background thread. The app now tracks which drawing surface is live and gives each one a number, so a later change can refuse work aimed at a surface that has already been replaced. It matters because switching in and out of Batch replaces the canvas underneath \u2014 and a background thread that kept painting into the old one would show a blank screen with no error at all.",
      },
    ],
  },
  {
    version: "v7.90",
    date: "2026-08-09",
    headline: "One question, one answer",
    entries: [
      {
        tag: "perf",
        text: "Creating a share link with \u201cPhoto only\u201d set was building the whole image twice to work out two numbers. It builds it once now, and skips a step it never needed \u2014 40 ms down to 17 ms on a 1385\u00d72068 photo.",
      },
      {
        tag: "infra",
        text: "The eleven values the editor reads to redraw itself \u2014 size, zoom, layers, undo history, export quality \u2014 now come back in a single call instead of eleven, so they can never describe two different moments. More groundwork for moving the engine onto a background thread.",
      },
    ],
  },
  {
    version: "v7.89",
    date: "2026-08-09",
    headline: "Cover for the Download All fix",
    entries: [
      {
        tag: "infra",
        text: "The v7.81 fix \u2014 Download All shipping your original files instead of your edits \u2014 now has a regression test. That bug only appeared after a page reload, which is why it lasted two months and why the fix went out without one. Nothing changes for you; the fix is simply harder to lose now.",
      },
    ],
  },
  {
    version: "v7.88",
    date: "2026-08-09",
    headline: "Photo-only exports stop doing the work three times",
    entries: [
      {
        tag: "perf",
        text: "Exporting with the canvas background left out was rebuilding the whole image three times to answer one question \u2014 once for the pixels, once for the width, once for the height. It does it once now: 69 ms down to 20 ms on a 1385\u00d72068 photo, with the same bytes coming out. Copying to the clipboard, saving a single photo and batch export all took the slow path.",
      },
      {
        tag: "infra",
        text: "Nine places that read an image and the dimensions describing it now read both in one call, so nothing can change in between. More of the groundwork for moving the engine onto a background thread.",
      },
    ],
  },
  {
    version: "v7.87",
    date: "2026-08-09",
    headline: "Notes for the next hands on the migration",
    entries: [
      {
        tag: "infra",
        text: "The background-thread migration's design record now lists which files have been checked and what turned up, so the next session starts from findings rather than re-deriving them. Two more places were caught where several reads have to describe the same moment. Documentation only.",
      },
    ],
  },
  {
    version: "v7.86",
    date: "2026-08-09",
    headline: "A mis-filed hot path in the migration tracker",
    entries: [
      {
        tag: "infra",
        text: "The tool tracking the background-thread migration was treating the lasso's live preview as ordinary work. It recomputes on every mouse move, where waiting on a background thread would cost a frame, so it belongs with the cases handled last and separately. Nothing in the app changed.",
      },
    ],
  },
  {
    version: "v7.85",
    date: "2026-08-09",
    headline: "Layer operations get ready for the background thread",
    entries: [
      {
        tag: "infra",
        text: "Add, remove, rename, reorder, merge, show and hide, opacity and masks are all ready for an engine that answers over a message queue instead of instantly. Behavior is unchanged — every one of them was driven and the layer stack checked afterwards.",
      },
    ],
  },
  {
    version: "v7.84",
    date: "2026-08-09",
    headline: "Saving a photo now happens in one read, not eighteen",
    entries: [
      {
        tag: "rust",
        text: "Saving used to ask the engine eighteen separate questions about your photo — its canvas, its history, its layers. It now asks once. The bytes on disk are identical, verified through a save, reload and restore, but the read can no longer be interrupted halfway, which is what would have let switching photos mid-save mix one photo's canvas with another's history once the engine moves to a background thread.",
      },
    ],
  },
  {
    version: "v7.83",
    date: "2026-08-09",
    headline: "A tidier button set and a sharper nav underline",
    entries: [
      {
        tag: "ui",
        text: "The button-set image on the home page dropped its caption strip and got 34% smaller, and the two tiles that had no name — Undo and Layers — now say what they are.",
      },
      {
        tag: "fix",
        text: "The underline that follows your cursor across the nav looked smeared while it moved. It was a one-pixel line stretched by the graphics card; it is now drawn at its real width, so every frame is sharp.",
      },
    ],
  },
  {
    version: "v7.82",
    date: "2026-08-09",
    headline: "The engine can hand over a whole save in one go",
    entries: [
      {
        tag: "rust",
        text: "Saving a photo reads its canvas, its history and its layers as a set. The engine can now hand all of that over in a single call instead of eighteen — so once the engine moves onto a background thread, switching photos mid-save can't mix half of one photo with half of another. Nothing uses it yet; nothing visible changes.",
      },
    ],
  },
  {
    version: "v7.81",
    date: "2026-08-09",
    headline: "Download All stops throwing your edits away",
    entries: [
      {
        tag: "fix",
        text: "Edit a photo, reload the page, pick \"Resume editing\" — your work is there on the canvas, but downloading everything as a ZIP shipped the untouched originals instead. Every stroke and annotation, missing from the archive with nothing to show it. Downloading a single photo was always correct, and the ZIP only did this after a reload, which is why it looked random.",
      },
    ],
  },
  {
    version: "v7.80",
    date: "2026-08-09",
    headline: "Text layout stops re-asking the engine the same question",
    entries: [
      {
        tag: "perf",
        text: "Measuring where text sits used to go to the engine on every redraw. Those measurements depend only on the words, the size and the weight — nothing else — so the answer is now remembered and reused. Identical results, less work, and one more piece of groundwork for moving the engine off the main thread.",
      },
    ],
  },
  {
    version: "v7.79",
    date: "2026-08-08",
    headline: "Groundwork for moving the engine off the main thread",
    entries: [
      {
        tag: "infra",
        text: "The tool that tracks the engine-in-a-worker migration now measures how much of it has actually been done, not just how big it is — and a test pins that number so it can only go down. Nothing in the app changed.",
      },
    ],
  },
  {
    version: "v7.78",
    date: "2026-08-08",
    headline: "A correction to the last release's own notes",
    entries: [
      {
        tag: "infra",
        text: "The v7.77 write-up said the export slowdown got several times worse on large photos. It doesn't — every image is scaled to 2048px on its long edge when it opens, so the editor never holds a photo big enough for that to be true. Documentation only; nothing in the app changed.",
      },
    ],
  },
  {
    version: "v7.77",
    date: "2026-08-08",
    headline: "Exporting stops doing work it doesn't need to",
    entries: [
      {
        tag: "perf",
        text: "With exports set to \"Photo only\", the app was compositing the whole image twice on every redraw just to work out how big the export would be — even with the download dialog shut. It now works that out once, when you open the dialog.",
      },
      {
        tag: "perf",
        text: "JPEG, WebP and AVIF exports read the image from the engine instead of scraping it back off the canvas, and the encoding moves off the main thread where the browser allows it.",
      },
    ],
  },
  {
    version: "v7.76",
    date: "2026-08-08",
    headline: "Dragging a shape no longer redraws your photo",
    entries: [
      {
        tag: "perf",
        text: "The rubber band you drag out for a shape, arrow or crop box used to be painted onto the image itself — the whole canvas copied on mouse-down, copied back on every mouse-move to erase the last frame, and copied back again on release. On a 12-megapixel photo that is a lot of pixels moved to draw a rectangle. It now draws on its own transparent layer and the image underneath is never touched.",
      },
      {
        tag: "fix",
        text: "Copying to the clipboard stops rewriting the document. It was flattening the live image first; the copy never needed it, because text and shapes are already drawn into what gets copied.",
      },
    ],
  },
  {
    version: "v7.75",
    date: "2026-08-08",
    headline: "The gallery grid stops reserving space it doesn't use",
    entries: [
      {
        tag: "ui",
        text: "v7.74 stopped the gallery tiles stretching, which cleared a slab of bare checkerboard under every thumbnail. The row heights were untouched, so the slab came back as empty background — about 117px per row, worst at tablet width. Both halves are fixed.",
      },
      {
        tag: "infra",
        text: "The parking lot — the running list of known-but-deferred problems — is now part of the repo instead of one machine's disk.",
      },
    ],
  },
  {
    version: "v7.74",
    date: "2026-08-08",
    headline: "Emptying the gallery gets your storage back",
    entries: [
      {
        tag: "fix",
        text: "Delete All removed the photos and left every original file behind — 108.6 MiB stranded in one click. Deleting photos one at a time was always correct; only the bulk path skipped the cleanup.",
      },
      {
        tag: "ui",
        text: "Gallery tiles stopped stretching to fill their row. A short photo could sit above 188px of bare checkerboard. It still shows through genuinely transparent pixels, which is what it is for.",
      },
      {
        tag: "rust",
        text: "Two decisions moved out of JavaScript and into the engine: flattening text and shapes now reports whether it did anything, and a whole-image blur works out its own geometry.",
      },
      {
        tag: "infra",
        text: "Groundwork for running the image engine off the main thread — the message protocol, the queue that keeps edits in order, and a test that fails if anything reaches the engine outside it. Off by default, nothing user-visible yet.",
      },
    ],
  },
  {
    version: "v7.73",
    date: "2026-08-07",
    headline: "Downloading a whole gallery respects the setting the rest of the app already did",
    entries: [
      { tag: "fix", text: "Settings has a switch for whether the backing canvas is baked into what you export. Share, Copy and the single Download all obeyed it. Downloading the whole gallery as a zip did not, so a batch export always carried the padded border." },
      { tag: "fix", text: "It could not have obeyed it, either. The zip rebuilt each photo from a flattened image with no layers — and with no layers there is no canvas to leave out. It restores the real layer stack now." },
      { tag: "infra", text: "That restore is one piece of code shared with the editor rather than a second copy of it. The last time this codebase kept two copies of a save routine, they drifted, and the cloud one quietly stopped saving drop shadows." },
    ],
  },
  {
    version: "v7.72",
    date: "2026-08-06",
    headline: "The gallery shows transparency on every thumbnail, not just the PNGs",
    entries: [
      { tag: "fix", text: "The checkerboard behind a gallery thumbnail was switched on by the format of the file you opened. PNG got it, JPEG never did — which had nothing to do with the picture, because every thumbnail is re-encoded to WebP on import. A photo that picked up transparency from the canvas or the eraser showed none of it." },
      { tag: "ui", text: "It is unconditional now. Nothing is needed to hide it either: the image paints over the checkerboard, so a thumbnail that fills its tile covers it completely and only the letterbox bars of a portrait or landscape shot show through." },
    ],
  },
  {
    version: "v7.71",
    date: "2026-08-06",
    headline: "The architecture page stops claiming something the app cannot do",
    entries: [
      { tag: "fix", text: "The system map described the browser as \"fully functional offline\". It is not — there is no service worker in a shipped build, so opening the app with no connection fails. It now says what is actually true: no server in the edit path." },
      { tag: "fix", text: "The architecture doc made the same claim about the engine. Working without an account is true; working with no network from cold was not." },
    ],
  },
  {
    version: "v7.70",
    date: "2026-08-06",
    headline: "The homepage shows the buttons, not a screenshot you cannot read",
    entries: [
      { tag: "ui", text: "New image on the homepage: nine of the app's controls, each one rendered from the app's own stylesheet rather than redrawn. It replaces a screenshot of the command palette that was unreadable at the size it actually displayed." },
      { tag: "ui", text: "The closing section is two columns now — the no-wifi mark on the left, everything you can read or click on the right." },
      { tag: "ui", text: "A line about what the network is actually for: once the app has loaded, dropping your connection mid-edit stops nothing, because none of the work was leaving your machine." },
      { tag: "fix", text: "A stray gap above that paragraph. The headline was stretching to 488px tall for a single line of text — a leftover flex rule from when the section was laid out sideways." },
      { tag: "ui", text: "Clone Stamp's icon was a pair of sheets, which says duplicate rather than clone from a point. It takes the stamp mark now, and the red marker presets take a badge — matching what the feature list on the site already showed." },
    ],
  },
  {
    version: "v7.69",
    date: "2026-08-06",
    headline: "Export names the file after what is in it",
    entries: [
      { tag: "fix", text: "Exporting as AVIF wrote a PNG and called it .avif. Chrome cannot encode AVIF and the browser substitutes PNG without saying so — no error, no warning — so the file you got did not match its own name. The name now comes from the bytes." },
      { tag: "fix", text: "The format picker said the file would be saved as PNG while the performance figures beside it still promised AVIF's savings. Both numbers now describe the format that actually lands." },
      { tag: "fix", text: "The download dialog is a second format picker, and it was still advertising AVIF as \"Smallest, modern\" with a button that handed over a PNG." },
      { tag: "ui", text: "Picking PNG now says it is lossless and will be larger than the source, rather than leaving you to discover that on disk. For an app about compression, a silent surprise was the wrong default." },
      { tag: "fix", text: "Resize Layer opened its box flush against the edge of the picture, so every handle sat on the border and nothing appeared to happen when you clicked it. The tool always worked; it just gave you nothing to grab. It opens inset now." },
      { tag: "ui", text: "On a large display the site pinned everything to the left edge with a wide empty strip down the right. The content column is centered, on every page rather than just the homepage." },
      { tag: "ui", text: "New screenshot on the homepage and the README. The old one was taken in June and still showed a menu two revisions out of date — the site was advertising an app that no longer existed." },
      { tag: "infra", text: "The contribution squares counted whichever branch the generator happened to run in, so work could show up before it shipped or vanish until it merged. It reads the merged history now, and says so when it is running ahead of it." },
    ],
  },
  {
    version: "v7.68",
    date: "2026-08-06",
    headline: "Every edit shows up as an edit",
    entries: [
      { tag: "fix", text: "Adding text, dragging a slider, or selecting the whole photo all changed it — and the gallery still showed it as untouched. The dot and the save had drifted apart, so the app could write a photo to disk while telling you nothing had happened to it. They ask the same question now." },
      { tag: "fix", text: "Changing export quality recorded an undo step that put nothing back: the pixels were identical, so undo consumed the step and left the slider where it was. Quality now travels with the step, and it is undoable whether or not you press Apply." },
      { tag: "fix", text: "While you are drawing a pen path, Ctrl+Z takes back one point instead of deleting the whole path. It used to reach past the path you were drawing and undo the last one you finished." },
      { tag: "fix", text: "A photo that fails to reach the cloud no longer leaves anything behind. The upload happened before the record that points at it, so any failure in between stranded a file that nothing would ever reference and nothing would ever clean up. It is collected the moment it happens now." },
      { tag: "perf", text: "An upload that gets rate-limited is retried rather than dropped. Your edits are always written to this browser first, so nothing was ever at risk — but the copy in the cloud could quietly fall behind." },
      { tag: "rust", text: "Export quality moved into the engine so it can ride the undo history properly. The engine grew by 625 bytes and is pinned by 207 tests." },
    ],
  },
  {
    version: "v7.67",
    date: "2026-08-05",
    headline: "Photos no longer overwrite each other's edits",
    entries: [
      { tag: "fix", text: "Switching away from a photo saved whatever was on the canvas at that moment, without checking the canvas still held that photo. If a switch stalled partway, the next one wrote the old photo's picture into a different photo's saved edits. Four photos ended up holding the same painted canvas, and three of them had never been touched. Saving now refuses when the canvas is holding someone else." },
      { tag: "fix", text: "It refuses only when it is certain. If it cannot tell which photo the canvas is holding, it saves anyway — a refused save loses work you actually did, and that is worse than the problem it prevents." },
      { tag: "perf", text: "Switching photos no longer waits for the upload. It used to sit through the whole round trip, about thirteen seconds on a slow connection, and that wait is what made switches stall to begin with. Your edits go to this browser first and the upload follows on its own time." },
      { tag: "perf", text: "Photos that have not changed are no longer re-uploaded, and there is now a ceiling on how often the app can upload at all, so a future bug cannot run away with it. One brush stroke used to cost twenty-eight uploads. It now costs five." },
      { tag: "infra", text: "Reproduced under test fixtures before it was fixed, then the same tests inverted to pin the fix. Measured again in a real browser afterwards: nineteen photo switches, not one landing on another photo's edits, and none stalling." },
    ],
  },
  {
    version: "v7.66",
    date: "2026-08-04",
    headline: "Deleting a photo actually frees its space",
    entries: [
      { tag: "fix", text: "Removing a photo used to delete its edit history and take it off the screen — and quietly keep its full-size original in your browser's storage, forever. Up to two copies per deleted photo, and originals are the biggest thing the app stores. They are now cleaned up the moment you delete." },
      { tag: "fix", text: "Carefully, though. Duplicates share their bytes with the photo they were copied from, so the cleanup first checks that nothing else still needs them. Deleting a copy never touches the photo it came from. When in doubt, it keeps — extra bytes are recoverable, a deleted photo is not." },
      { tag: "fix", text: "If storage cleanup fails for any reason, the delete still succeeds and the leftover bytes wait for next time. A full disk never turns into a broken gallery." },
      { tag: "infra", text: "The leak was reproduced under test fixtures before it was fixed, and the fix is pinned by twelve tests — including the one where two photos share bytes and one of them is deleted." },
    ],
  },
  {
    version: "v7.65",
    date: "2026-08-04",
    headline: "The Paste button tells you when it can't paste",
    entries: [
      { tag: "fix", text: "Clicking \"Paste (Ctrl+V)\" on the start screen could do nothing at all, with no message, in three different situations: the browser blocked the clipboard, there was no image on the clipboard, or the read never came back because the window was not focused. All three now say what happened." },
      { tag: "fix", text: "The third one is why this went unnoticed for so long. The read never failed — it just never finished, so there was nothing to report and nothing even to log. It now gives up after four seconds and tells you." },
      { tag: "ui", text: "Every message points at Ctrl+V, which takes a different route to your clipboard and still works when the button cannot." },
    ],
  },
  {
    version: "v7.64",
    date: "2026-08-04",
    headline: "Recoloring a shape works from the panel it actually shows",
    entries: [
      { tag: "fix", text: "The last release made a placed shape recolourable, but only if the color you clicked was different from the one the panel happened to be showing. Click a shape you drew in orange while the panel still reads purple from earlier, click purple because purple is what you want, and nothing happened — the panel had not changed, so the app thought you had not asked for anything." },
      { tag: "ui", text: "The panel now loads the shape's own settings when you click it, so it shows you what the selected shape is instead of whatever you last used. A click on any color is a real change." },
      { tag: "fix", text: "Changing only the stroke width no longer quietly drags an old panel color along with it." },
      { tag: "fix", text: "Stroke width, the arrow style and the fill controls were stuck for the same reason and are fixed alongside the color. Reselect a pin and recolour it and it stays a pin, instead of turning into a plain circle." },
      { tag: "ui", text: "A run of changes to one shape is a single undo step, not one per click — pick a color, nudge the width, change the fill, and Ctrl+Z takes all of it back at once." },
      { tag: "infra", text: "Two regression tests named for the symptom that was reported, so this exact case cannot come back quietly." },
    ],
  },
  {
    version: "v7.63",
    date: "2026-08-04",
    headline: "Change the color of a shape you already placed",
    entries: [
      { tag: "fix", text: "Click a square or a circle you drew earlier, pick a different color, and it changes. Until now it did nothing at all — the shape kept whatever color it was drawn with, and the only way to change your mind was to delete it and draw it again. The bug was seven weeks old." },
      { tag: "fix", text: "Stroke width, the arrow style and the fill controls were stuck in exactly the same way, for exactly the same reason, and they are fixed with it." },
      { tag: "fix", text: "The parts you would check next were checked rather than assumed. Recoloring is one undo step, so Ctrl+Z puts the old color back. The new color survives closing the picture and opening it again. And it is the new color that comes out in the file you export, not just the one on screen." },
      { tag: "ui", text: "Dialogs keep the keyboard inside them. With a dialog open, Tab used to walk straight out of it and carry on through the page behind, and closing one left you back at the top of the page instead of on the button you opened it from. Every dialog now holds the keyboard while it is open and hands it back where you left it." },
      { tag: "ui", text: "Screen readers are told the rest of the app is inactive while a dialog is up, which they were not before. That covers every dialog at once — the delete confirmations, Settings, the shortcut list and the update prompt all share one piece of code, and the fix went there." },
      { tag: "infra", text: "Seventeen new tests, and both fixes were measured in a real browser rather than reasoned about — including a control run against the old code to confirm the keyboard really did escape before, and really does not now." },
    ],
  },
  {
    version: "v7.62",
    date: "2026-08-01",
    headline: "Shapes and text stay where you put them when you resize",
    entries: [
      { tag: "fix", text: "Add a shape or some text, then resize the picture, and they used to slide off to one side. They were never moving — the picture was moving out from under them. Shapes, text, pen paths and their outlines now shrink and grow with the picture, so they stay exactly where you put them." },
      { tag: "fix", text: "Text scales with the picture too, instead of staying the same size and swallowing a photo you have just made smaller." },
      { tag: "fix", text: "A layer mask used to stop working altogether after a resize. The mask is stored at the picture's size, and resizing left it at the old one, at which point the app quietly ignored it and the layer went back to fully visible. Same cause as the first one, found while fixing it." },
      { tag: "fix", text: "Cropping had the same blind spot in a different place. It moved things to the right position but never told the screen to redraw them, so they looked wrong until you undid something or switched tools. Crop, resize, canvas size and the canvas border all say so now." },
      { tag: "infra", text: "Nine tests pin it down, including the exact case that was reported: a shape centered on a picture is still centered after the picture is halved." },
    ],
  },
  {
    version: "v7.61",
    date: "2026-07-31",
    headline: "Name a whole gallery from what's in the pictures",
    entries: [
      { tag: "feature", text: "Batch has a fourth tool: AI Rename. It reads every loaded photo and names it from what it sees — the dominant color, whether it is bright or dark, whether it is a photograph, a graphic or a screenshot, and a rough read on the subject. Scan once, then edit the naming pattern and the whole list re-previews as you type. It runs on your own machine, so it works signed out and costs nothing per picture." },
      { tag: "feature", text: "It describes a picture rather than recognizing what is in it. You get dark-blue-portrait, not golden-retriever. That is a real limit, and the panel says so instead of pretending otherwise." },
      { tag: "ui", text: "Drop or paste a stack of images and they go straight to the gallery. The three-way \"where should this go\" question only makes sense for a single picture, so now it only shows up for a single picture." },
      { tag: "fix", text: "Dropping several images at once used to keep the first one and throw the rest away — no message, nothing to tell you they had gone. Pasting several did the same. Both now take every image you hand them, as many as your plan has room for, and say so when the batch had to be trimmed." },
      { tag: "rust", text: "The reading is done in the engine rather than the browser. It samples a fixed grid whatever the picture's size, so a 24-megapixel photo costs the same to look at as a thumbnail." },
      { tag: "fix", text: "Two colors came out wrong and the tests caught it before release: pure blue was being called \"sky\" and green foliage \"lime\", because the color wheel was labeled one notch off." },
      { tag: "infra", text: "Thirty-three new tests cover the naming, including the case that matters most — twenty photos that honestly describe the same still have to end up with twenty different filenames." },
    ],
  },
  {
    version: "v7.60",
    date: "2026-07-29",
    headline: "Edits made just before switching photos could be lost",
    entries: [
      { tag: "fix", text: "Your drawing is saved on a short delay, and if you switched photos while one of those saves was still writing, the next save was dropped instead of queued — silently, with nothing left to retry it. The strokes since the last completed save never reached disk. Saves now queue behind each other, so switching photos waits for the write instead of racing it." },
      { tag: "fix", text: "That was worse than it sounds: when reopening a photo the app trusts that record over its other copy, so it would hand back an older version that looked perfectly intact. Nothing about the saved format changed — only whether the save runs." },
      { tag: "infra", text: "Reproduced under test fixtures before being fixed: four tests that failed first, and the twenty-three existing save-and-restore tests still pass untouched." },
      { tag: "infra", text: "Four architecture decision records written for calls already made — how the toolbar is organized, how the focus ring works, how non-React code talks to the UI, and how shared image data is cleaned up. They record decisions rather than making them." },
      { tag: "infra", text: "Audited all fifteen documentation pages. Four were saying things that are no longer true — the keyboard-shortcut table still listed the old tool keys, and the file-format page still called a shipped feature a plan — and the security page was missing its most urgent open item. Nothing was deleted; everything listed still earns its place." },
      { tag: "infra", text: "Chased down whether the paid-tier mix-up had a billing record tangled in it. It does not: nobody has ever subscribed, so there is nothing attached to the wrong account and nothing to migrate. Read-only investigation — no account, subscription or backend setting was touched." },
      { tag: "infra", text: "A structural health report on ten releases of drift, measured rather than guessed. The good news: a big refactor from ten releases ago held, and the file it produced is exactly the size it was left at. The less good news: the file it was split out of grew anyway while being actively dismantled, and a second oversized file has been quietly getting bigger. Nothing was changed off the back of it — the numbers are the point." },
      { tag: "fix", text: "Four smaller ways storage could quietly stop working, all closed. A single failed connection to browser storage used to be remembered for the rest of the session, so one bad moment wedged that store until you reloaded. Browsers also close idle connections on their own and the app kept using the closed one, after which every save failed. A failed upload was read as if it had succeeded. And an unreadable cloud archive was treated as an old-format image, hiding the real problem behind a confusing one." },
      { tag: "fix", text: "Drop shadows on text vanished when a photo came back from the cloud. Saving locally and saving to the cloud each had their own copy of the same list of things to keep, and the cloud copy was missing all nine shadow settings — so the same photo kept its shadows on the machine you drew it on and came back flat anywhere else. There is one copy of that list now, and a test that fails if the two ever disagree again." },
      { tag: "ui", text: "The keyboard shortcuts list is a real dialog now. Escape closes it — it used to ignore the key entirely. Tab cycles inside it instead of wandering off into the page behind it, and when it closes you land back on whatever you were on before you opened it. Screen readers are told it is a dialog and read its title. Alt+/ still opens and closes it, and the × and clicking outside still work." },
      { tag: "infra", text: "It got there by being rebuilt on the same dialog the delete confirmations use, rather than by bolting accessibility onto a one-off overlay — one less thing that can drift. Everything it lists is unchanged, and still generated from the tool list rather than typed out." },
      { tag: "infra", text: "Three tools were each carrying their own copy of the same canvas maths. The duplicate-code report called it the biggest repeated block in the project at eighty-nine lines; reading it, twelve were actually identical and the rest only looked alike. The twelve are now written once, the block is gone from the report, and the parts that merely resembled each other were left alone — three honest copies beat one function with a switch for every difference." },
    ],
  },
  {
    version: "v7.59",
    date: "2026-07-29",
    headline: "Compressing one photo could delete another photo's original",
    entries: [
      { tag: "fix", text: "Originals are stored once and shared — that is what makes duplicating a photo instant, since the copy points at the same bytes. But the cleanup that ran after compressing only checked whether that photo still needed the old bytes, never whether anything else did. Compress a photo, duplicate it, compress the duplicate, and the first photo's original was deleted out from under it while it still pointed there. There is no backup to fall back on." },
      { tag: "fix", text: "Cleanup now asks whether anything at all still needs the bytes, and keeps them if anything does. It leans toward keeping: leftover bytes are something we can measure and clean up later, while a deleted photo is gone." },
      { tag: "infra", text: "Reproduced under test fixtures before it was fixed, including a test that performs the old delete on purpose — so the reproduction is known to be real rather than a story about the code." },
      { tag: "infra", text: "The July shipping popper (Ctrl+\\) had drifted two releases behind its own changelog — it was still counting through v7.57. Its numbers are counted from this trail log rather than typed in, so they are caught up, and the two that were hard-coded in the markup now read from the same place as the rest." },
      { tag: "ui", text: "Your export format and quality stick now. They were held in component state, so every reload quietly put them back to JPEG at 75 — a choice you had to re-make every visit. They live with the rest of the remembered preferences now." },
      { tag: "fix", text: "Signing in on the live site works again: the backend now trusts both sign-in providers, which is what was refusing share links. A paid account still reads as free there, and that turned out not to be an auth problem at all — signing in through two different providers creates two separate accounts on the backend, and the live site signs you into the one without the subscription. Diagnosed and written up; the fix is a decision about which provider to keep." },
      { tag: "fix", text: "A future update can no longer wedge the app on an old tab. Browsers refuse to upgrade a database while an older tab still has it open, and nothing was listening for that — so the next schema change would have left the new tab waiting forever, with every save waiting behind it. Old tabs now step aside when an upgrade arrives, and if something still holds on, it says so instead of hanging in silence." },
    ],
  },
  {
    version: "v7.58",
    date: "2026-07-28",
    headline: "The ring stops lying about which tool is live",
    entries: [
      { tag: "ui", text: "Two tiles could claim to be the current tool. Click a tool with the mouse, then switch with a keyboard shortcut, and the one you left kept a ring while the new one grew one too — because the keyboard-focus ring was the same warm accent, at the same width, as \"this is selected\". Focus is now neutral ink and dashed: it reads as the keyboard being somewhere, not as the live tool." },
      { tag: "ui", text: "In the gallery the two states were painting identical CSS, so a keyboard-focused thumbnail and a multi-selected one could not be told apart at all. Selection now also marks its own edge, so it stays visible when the keyboard lands on it." },
      { tag: "fix", text: "The fix was not to remove the ring. That ring is what makes the app usable without a mouse, and it got easier to see rather than harder — the contrast of the focus outline went from 2.67:1 to 14.3:1 on the light theme." },
      { tag: "fix", text: "The status bar was naming a key that did nothing. On Adjustments it said \"8\", on Shapes \"7\", on Batch \"0\" — digits left over from before the toolbar became five groups, bound to nothing. On Crop it said \"2\", which was worse: 2 is Select, so the hint meant to tell you where your tool lives took you out of it." },
      { tag: "ui", text: "It also named the group instead of the tool, so Resize called itself \"compress\" and Pen called itself \"brush\". The bar now reads both the key and the name off the toolbar itself, which is how the Select tools got their hint back too." },
      { tag: "feature", text: "A new version asks before it takes over: \"Update to the latest version?\" — Yes or No, in the same kind of dialog as \"Delete this image?\", instead of a toast in the corner with a Reload link. It says what Yes does, too: the tab reloads, and your photos and edits stay where they are. No means no, and the offer comes back later rather than never." },
      { tag: "ui", text: "The confirm buttons say what they are. \"Delete image\" was red text on a red tint, which measured 3.99:1 — under what small text needs to be readable. It is a white label on solid red now, and the update dialog's Yes is white on deep warm brown." },
      { tag: "infra", text: "There is now a number for how much dead weight sits in browser storage. A read-only audit walks every local store and reports what a cleanup pass would find, deleting nothing: on a real twelve-photo gallery, nothing was stranded. It also confirmed two suspected leaks — Auto Compress, and deleting a photo — and found a worse one pointing the other way, where tidying up after a duplicated photo can remove bytes the original still needs. Written up rather than patched at three in the morning." },
    ],
  },
  {
    version: "v7.57",
    date: "2026-07-27",
    headline: "One tab at a time, and a save that can't wedge the gallery",
    entries: [
      { tag: "fix", text: "Changing photos could stop working entirely, until you deleted the photo you were on. Saving an edited photo to the cloud waits on the server, and a Convex request that never answers — neither succeeding nor failing — left that wait running forever with the gallery behind it. Every cloud step now gives up after eight seconds." },
      { tag: "fix", text: "Nothing was lost when that happened, and nothing is lost now: your edit is written to the browser's own storage before the upload is even attempted. Giving up on the upload costs freshness, not work." },
      { tag: "feature", text: "Image Horse open in two tabs now asks which one you mean, the way Google Messages does. The others park behind a \"Use here\" button instead of quietly writing over each other — every tab shares one local database, so two at once could overwrite work with no warning." },
      { tag: "ui", text: "Clicking a photo says so immediately. Saving an edited photo can take a few seconds, and for that whole time nothing moved — no highlight, no progress — which read as a broken gallery rather than a busy one." },
    ],
  },
  {
    version: "v7.56",
    date: "2026-07-27",
    headline: "Signed in, and told to sign in",
    entries: [
      { tag: "fix", text: "Share links told signed-in people to sign in. The live site signs you in with one Clerk instance and asks a Convex backend that only trusted a different one, so the token was refused every time — while Clerk went on reporting you as signed in. Both instances are trusted now." },
      { tag: "fix", text: "The button no longer guesses. \"Sign in to create share links\" was shown for three different situations, including to people already signed in; it now tells them apart — still connecting, actually signed out, or signed in but refused by the backend." },
      { tag: "infra", text: "The same silence covered every account-backed feature, not just sharing: cloud edit persistence, preference sync, recent texts, and the user record the paid tier is read from. Whether paid accounts are being served free limits on the live site is written up as the first thing to check." },
    ],
  },
  {
    version: "v7.55",
    date: "2026-07-27",
    headline: "A pen path stays put while you style it",
    entries: [
      { tag: "fix", text: "Reaching for the Pen panel deselected the path you had just drawn. The \"click away to finish\" rule read raw coordinates, so every click on the panel counted as away — including the click on the color swatch you opened it to reach. The path was gone before the picker appeared." },
      { tag: "ui", text: "Finishing a pen path now leaves it selected, so Stroke and Background restyle the thing you just drew. Changing a path's color used to mean finding it in the Reselect list first, which is a lot to ask of anyone who hasn't found that list." },
      { tag: "ui", text: "The ring on your first point says whether the ends are joined: dashed while the path is open, solid blue when clicking there would connect them, and solid once they are. An open path that happened to finish near its start used to look exactly like a closed one." },
      { tag: "ui", text: "Esc is the way out — it bakes the path and deselects. Undo still steps back through the restyle and then the path itself, one at a time." },
    ],
  },
  {
    version: "v7.54",
    date: "2026-07-27",
    headline: "The headline says what it is, and every page gets air at the top",
    entries: [
      { tag: "ui", text: "The homepage headline led with \"That's Rust, compiled to WASM\" — an engine note aimed at people who already know what those words mean. It now reads \"Crop it, compress it, annotate it, gallop. Free in your browser. No account.\" Price, place and friction, which is what someone decides on." },
      { tag: "ui", text: "Every page starts lower. Home cleared the floating nav by 56px and the sub-pages by 66px; both are 80px now, and Pricing — which had its own third header style — was the worst at 18px." },
      { tag: "fix", text: "On a phone the heading sat 18px under the nav bar, because the mobile rule assumed the bar shrinks on a small screen. It doesn't: it's 62px tall at 390px wide exactly as it is at 1440." },
      { tag: "ui", text: "The bar says \"Image Horse\" on a phone again, instead of leaving the logo to do it alone. The wordmark had been pulled out because at 20px it shoved the menu button off the edge of a 375px screen; at 16px, next to a shorter button, it fits with room to spare." },
      { tag: "ui", text: "The bar's button is \"Demo\" rather than \"Open the demo\". It sits beside a horse and the words Image Horse, on a page about the demo — the verb wasn't carrying anything. The full phrase stays on the hero and Pricing buttons, where there's room for it to work." },
      { tag: "fix", text: "The underline under the current menu item was measured in whole pixels while the links sit on fractions — Pricing is 41.25px wide — so the rule landed up to a quarter-pixel off, by a different amount on each link. It now measures the real geometry and sits exactly under the word." },
      { tag: "fix", text: "The Ctrl+\\ shipping celebration was still counting July at the 22nd: 42 releases and 109 entries. July actually ran to 53 releases and 151 entries, a third of everything ever shipped, and the popper's feature chips missed the whole five-group toolbar." },
      { tag: "ui", text: "Ctrl+\\ is listed in the keyboard shortcuts now. It was bound but undocumented — a key combination nothing in the app admitted existed." },
      { tag: "infra", text: "The contribution squares are regenerated after the release commit rather than before it, so the day you shipped on isn't blank. Monday the 27th started a fresh week column and had nothing in it, because the generator reads git log and had run a commit too early." },
    ],
  },
  {
    version: "v7.53",
    date: "2026-07-26",
    headline: "The tab, the search, and the feature list catch up",
    entries: [
      { tag: "fix", text: "Object Removal had become unreachable: the AI panel's mode picker moved into the sub-tool header, and the restructure then filled that header with the group's sub-tools. Background and Object Removal now sit together." },
      { tag: "ui", text: "The browser title leads with the line the homepage opens on, instead of 'local-first image editing in the browser'." },
      { tag: "feature", text: "Command-K searches all 45 features, each jumping to its own anchor. Derived from the same generated list the Features page renders, so the two can't disagree." },
      { tag: "fix", text: "Eight feature entries still described the eleven-tool layout — 'Effects > Color Picker tab', 'the Arrows sub-tab inside the Shapes tool'. They now name the sub-tool you'd actually click." },
      { tag: "ui", text: "Top bar buttons match the tool rail: same border, hover ring and icon proportion. The panel and Review toggles are one component and now look it." },
    ],
  },
  {
    version: "v7.52",
    date: "2026-07-26",
    headline: "Links name the tool you're actually looking at",
    entries: [
      { tag: "feature", text: "Routes are now #/create/brush and #/edit/color-picker. Crop, Transform and the Eyedropper are one tool underneath, so they used to share a single URL that couldn't say which it meant." },
      { tag: "fix", text: "Thirty-five legacy URL shapes redirect to the sub-tool they meant, each pinned by its own test. Old bookmarks keep working." },
      { tag: "fix", text: "#/tool/select/edge was landing on Magic Wand — 'select' is both a group and a legacy tool slug, and the group reading won. The legacy reading now wins under that prefix." },
      { tag: "fix", text: "The command palette listed rows like 'Paint > Paint'. Entries now read 'Create > Brush', built from the same registry as the toolbar and the keyboard." },
      { tag: "ui", text: "Ruler sits on the rail beside Guides as a disabled placeholder, like Perspective — the slot is held, the measuring isn't built." },
    ],
  },
  {
    version: "v7.51",
    date: "2026-07-26",
    headline: "Eleven tools became five groups",
    entries: [
      { tag: "ui", text: "The toolbar is now five groups — Enhance, Select, Create, Edit, Batch — with everything you had one level down as a sub-tool. Nothing dropped, no tool id renamed, so old links still resolve." },
      { tag: "fix", text: "The sub-tool decides what the canvas does. Anything without its own case used to inherit the clone stamp's handlers, which is how a selection drag could nearly clone-stamp the image." },
      { tag: "ui", text: "Crop, Transform and the Eyedropper each get their own panel instead of sharing one. Same for Resize Layer, Canvas Size and Guides." },
      { tag: "feature", text: "The eyedropper remembers: picked colors land in a Recent Colors list you can click to re-apply." },
      { tag: "ui", text: "OCR moved out of the Text panel and onto the rail; Text's background and bubble controls moved up beside the color swatch." },
      { tag: "ui", text: "Digits 1-5 select the five groups, derived from the registry so the keys, the tooltips and the shortcut sheet can't disagree." },
    ],
  },
  {
    version: "v0.9.93",
    date: "2026-07-26",
    headline: "Paid accounts were getting free limits",
    entries: [
      { tag: "fix", text: "If you pay for Image Horse, the app was giving you the free tier. Signing in resolved every account to free, so a paid subscription got a 24-photo gallery instead of 100, 100 MB of storage instead of 5 GB, three layers per image instead of unlimited — and the AI tools, the thing you're actually paying for, stayed switched off. The server knew your real tier the whole time; only the interface was wrong. It now reads that tier and unlocks live, with no reload." },
      { tag: "ui", text: "The toolbar has a second row. Sub-tools used to live inside each tool's settings panel as wide word-tiles, below a column of square icon tiles — two shapes of button in one narrow strip, and the row scrolled away with the panel. They now sit directly under the tool rail in tiles of the same shape, so the header grows by exactly one row when a tool has sub-tools." },
      { tag: "ui", text: "Every tool is on the number row now: 1 through 9, then 0 for the tenth and - for the eleventh, running in reading order across the rail. Select takes 3 — it lost its S key two releases ago, and this is the renumbering that was promised." },
    ],
  },
  {
    version: "v0.9.92",
    date: "2026-07-25",
    headline: "The clone stamp is finally just the clone stamp",
    entries: [
      { tag: "infra", text: "Nothing user-visible changes in this one. For most of this app's life, a single 1,467-line file owned everything the image engine does — because the app started as a clone stamp tool, and every feature since moved into the file that held the engine. It's now six files with honest names: the engine core, history, layers, export, transforms, and the clone stamp itself at 229 lines." },
      { tag: "infra", text: "Nothing moved but code, and that claim was tested against the built app from a fresh profile: paint, undo and redo byte-exact in both directions, layer add and visibility toggles exact, flips exact, export produced a real file on disk, and a reload restored the session pixel-for-pixel." },
    ],
  },
  {
    version: "v0.9.91",
    date: "2026-07-25",
    headline: "Nothing changes — less can go wrong",
    entries: [
      { tag: "fix", text: "Undo and redo can no longer take the editor down. Six places in the image engine assumed the edit history was present rather than checking. None of them could actually fire today, but they sat far enough from the check that one careless edit would have turned a dead assumption into a crash mid-edit. They check now, and fall back to ordinary undo if the history isn't there." },
      { tag: "infra", text: "The build can no longer lie about what shipped. For five weeks the live site served an image engine missing half its machinery and nothing caught it — the app quietly worked around the gap instead of failing, so every build looked fine. There's now a check that fetches the running site's engine, looks inside it, and fails if it's the wrong one." },
      { tag: "infra", text: "The project's own code checks went from advisory to blocking. They used to print complaints and pass anyway. They can fail the build now, and the count of existing problems can only go down — a new one stops the build immediately." },
    ],
  },
  {
    version: "v0.9.90",
    date: "2026-07-25",
    headline: "The Select tool is one list of six",
    entries: [
      { tag: "ui", text: "Wand, Edge-aware, Magnetic Lasso, Color Range, Rectangle and Ellipse now sit in a single group with one of them on at a time. Rectangle and Ellipse used to be a separate \"drag shape\" setting running alongside whichever mode you had picked, so dragging swept a rectangle no matter what the panel said was selected — and nothing on screen told you the two halves were different things. Now the mode decides both what gets selected and how you ask for it." },
      { tag: "feature", text: "Click for the first four, drag for Rectangle and Ellipse. A click in Rectangle does nothing and a drag in Wand does nothing, so a slip of the hand can't hand you a selection you didn't ask for. The trade is a mode switch before you can drag a box, where before you could always just drag — that's the cost of being able to read the panel." },
      { tag: "ui", text: "Rect is now Rectangle and Magnetic is now Magnetic Lasso. Each mode has its own address, so a link can point at one. Select has no keyboard shortcut for the moment — it gets a number in a UI change that's coming." },
    ],
  },
  {
    version: "v0.9.89",
    date: "2026-07-24",
    headline: "The Magic Eraser is live",
    entries: [
      { tag: "feature", text: "Brush over something you want gone and release — it's removed and filled in from the surrounding image, entirely on your device. No upload, no sign-in. You can also select the object first and hit Remove Object. One rule: cover the whole object — a partial stroke lets the fill rebuild it from its own leftovers. Large areas can come out soft for now; undo brings everything back, selection included." },
      { tag: "fix", text: "A deploy bug meant some of the engine's newer machinery never actually reached the live site — the app's own safety checks quietly worked around the gap instead of crashing, which is why nobody noticed. Fixed: the full engine now ships, so features like the editing history that survives a reload finally work on the live site the way they always did in development." },
      { tag: "rust", text: "The removal runs a PatchMatch kernel compiled into the WebAssembly engine. Undoing a removal restores the pixels and what you had selected, and the whole path is pinned by tests from two directions." },
    ],
  },
  {
    version: "v0.9.88",
    date: "2026-07-24",
    headline: "See a selection before you make it",
    entries: [
      { tag: "feature", text: "With the Select tool, hover over the image and hold a modifier: the region a click would select lights up as a filled zone — green while you hold Shift (what you'd add), red while you hold Alt (what you'd subtract). It re-floods live from the pixel under your cursor. Click and it commits; the zone becomes the real selection. Purely there to help you aim — it changes nothing on its own." },
      { tag: "feature", text: "Works for the wand, the edge-aware wand, and color range (the magnetic lasso is anchor-based, so it has no hover preview). The preview runs the exact same flood the real click runs, so what you see is what you get." },
      { tag: "rust", text: "The preview is a new read-only engine call that shares one mask core with the committing selection, so the two can never disagree about what a click grabs. It touches neither your selection nor your undo history, and the recompute is throttled to one flood per frame." },
    ],
  },
  {
    version: "v0.9.87",
    date: "2026-07-23",
    headline: "Select gets its own button — and stops lying about its size",
    entries: [
      { tag: "feature", text: "Select is a real tool now, with its own button (press S). It used to hide inside Adjust & Select behind a Click-to-select toggle you had to arm first; now you pick the tool and the canvas just works — click to select, drag to sweep a rectangle or ellipse marquee. Hold Shift to add to a selection, Alt to cut away, and the cursor shows a little + or − so you know which one you're about to do." },
      { tag: "fix", text: "On photos bigger than the window, the marching-ants outline drew two to three times larger than the actual selection — the overlay was sized to the image's raw pixels while the canvas was scaled to fit. The selection underneath was always right; only the outline was wrong. Fixed, along with the magnetic lasso's wire, which had the same bug." },
      { tag: "feature", text: "Every selection is now a step in History: each select, add, subtract, Select All and Deselect shows up by name and undoes with Ctrl+Z. Undoing a Delete Selection or a Cut-to-layer brings back what you had selected, not just the pixels. A click that changes nothing records nothing." },
      { tag: "ui", text: "The Select panel got tidier: one Selection header with the explanations behind its lightbulb, five actions in two neat rows (All, Deselect, Delete, then Copy and Cut), and the drag shape — rectangle or ellipse — is a two-button choice. Old links to the combined tool still land in the right place." },
      { tag: "rust", text: "The rectangle and ellipse marquees are new engine producers riding the same combine pipeline as every other selection kind, and undo snapshots now carry the selection mask — selection-only steps never touch the op log, pinned by tests." },
    ],
  },
  {
    version: "v0.9.86",
    date: "2026-07-23",
    headline: "The Selection tool grows up — magnetic lasso and layers",
    entries: [
      { tag: "feature", text: "The magnetic lasso is live. Click your way around an object and the line snaps to the edge between each click, so you stop tracing outlines by hand. It sits alongside the wand, the edge-aware wand, and color-range select in one panel that now looks like the Paint tool — four tiles, each with its own explanation behind the lightbulb." },
      { tag: "feature", text: "You can now lift a selection onto its own layer: Copy it to a new one with Ctrl+J, or Cut it out onto one with Ctrl+Shift+J — the move Photoshop has had forever. The pixel work runs in the Rust engine on a new SIMD path, so it stays instant even on a large photo." },
      { tag: "fix", text: "Copying a selection now copies what you actually see. It used to grab only the active layer, so a selection over a caption pasted a blank rectangle; it now takes the whole visible image — text, shapes, every layer." },
      { tag: "fix", text: "Guides and rulers no longer flash across the whole screen when you open the Batch editor, and a text drop-shadow set to “Box” with nothing behind it now casts from the letters instead of doing nothing." },
    ],
  },
  {
    version: "v0.9.85",
    date: "2026-07-22",
    headline: "A check that was never running, now runs",
    entries: [
      { tag: "infra", text: "Nothing you can see changed in this one. The project's checklist has required a code linter to pass before anything ships, and it turned out the linter had never actually run — it was never installed, and there was no configuration for it to read, so every attempt quietly failed and got treated as a pass. That is worse than not having the check at all, because everyone assumed it was working." },
      { tag: "fix", text: "It runs now, and the first real pass over 207 files found 26 things worth fixing — all of them fixed here. Mostly harmless leftovers: values computed and then thrown away before anything read them, a few places where the code had stopped describing what type it was really handling. The test files turned out to have had no automated checking of any kind until now." },
    ],
  },
  {
    version: "v0.9.84",
    date: "2026-07-19",
    headline: "The app learns to cache itself — switch still off",
    entries: [
      { tag: "infra", text: "Every visit re-downloads about 3.6 MB of the app, the Rust engine included, and losing your connection mid-session means the next boot fails outright — odd behavior for an editor whose photos and edits already live on your own machine. A service worker fixes both. This one only caches the app's own files: signing in, cloud sync and share links always go straight to the network, so nothing about your account or your documents can be served stale." },
      { tag: "infra", text: "It ships turned off, and a default build contains none of it — nothing registered, no bytes. Switching it on is a separate decision, because a misbehaving service worker is the worst thing this app could ship: it leaves people on an old version without ever saying so. Once on, a new build waits for you to click Reload rather than swapping code out from under an open edit." },
    ],
  },
  {
    version: "v0.9.83",
    date: "2026-07-18",
    headline: "Preferences stop trusting storage blindly",
    entries: [
      { tag: "infra", text: "The three stores that remember your preferences across a reload — which tool sub-mode you were on, your command-palette habits, the savings badge — used to trust whatever came back out of browser storage as-is. They now check it against what the app actually understands before using it, and fall back to a sane default for anything they don't recognize." },
    ],
  },
  {
    version: "v0.9.82",
    date: "2026-07-18",
    headline: "The AI tool becomes the Eraser tool",
    entries: [
      { tag: "ui", text: "The AI tool is now the Eraser tool — same spot on the toolbar, new icon, one panel. Brush Eraser moved here from Paint. Magic Eraser is a new slot for the local PatchMatch removal that just landed, marked Coming Soon until it's wired in. Background Removal and Object Removal are unchanged. Two placeholder cards that never did anything, Smart Crop and Auto-Enhance, are gone." },
    ],
  },
  {
    version: "v0.9.81",
    date: "2026-07-18",
    headline: "Object removal lands — local, free, still dark",
    entries: [
      { tag: "rust", text: "A local object-removal kernel merged in: select a region and hit Remove Object, and it reconstructs the hole from the rest of the image — no sign-in, no network, runs entirely on your device. It's PatchMatch (Barnes et al.), single-resolution for now, so a real photo will look a little smeary; that's day one of a few. Ships behind a flag that's off by default — dogfooding before it becomes anyone's default." },
    ],
  },
  {
    version: "v0.9.80",
    date: "2026-07-18",
    headline: "The Features page gets a sidebar worth using",
    entries: [
      { tag: "ui", text: "The Features page's sidebar is rebuilt: an icon on every group and every one of the 40 features, a count badge instead of a bare number, and a filled row marking whatever you're reading instead of a thin underline. It sits as an inset panel in the page's own margin now, not a flush column of text." },
      { tag: "fix", text: "Its two groups used to force themselves open no matter the screen size, so a phone opened onto all 40 items stacked above the content before you saw a word of the page. They now open closed on mobile and open on desktop, and switch live if you resize across that line." },
    ],
  },
  {
    version: "v0.9.79",
    date: "2026-07-17",
    headline: "The new undo history is on for everyone",
    entries: [
      { tag: "feature", text: "The undo-history feature that's been building for weeks is now on by default. Every edit is recorded as a small operation instead of a full snapshot, your work is saved a couple of seconds after you stop, and a reload brings back exactly what you left — canvas, border, and all. Anything the recorder can't handle yet quietly falls back to the old undo, so there's no way to get stranded." },
      { tag: "rust", text: "Before flipping the switch it had to pass a four-part test on the real app: same build with the feature off and on must produce identical documents, then a paint stroke and an AI background-removal each have to survive a full save-and-reload. All four passed, checked down to the byte." },
      { tag: "fix", text: "The test nearly failed on a ghost: after a reload the canvas looked gone. The data was fine — the checkerboard pattern behind the image was drawn by a separate element that didn't shrink when the image did, so on big photos it drifted out from under the picture. It's now painted by the image element itself and physically can't misalign. The same bug explains the stray checkerboard strip some sessions showed beside the photo." },
    ],
  },
  {
    version: "v0.9.78",
    date: "2026-07-16",
    headline: "A new site — and this page now counts its own commits",
    entries: [
      { tag: "ui", text: "The whole marketing site is new: five pages instead of one, including this release log, a full feature list, and an architecture map you can filter down to whichever kind of user you are. The old site's headline claimed your pixels never leave the tab. That's true in the demo and not true once you sign in, so it now says what it can actually back up — and the table proving it sits right underneath." },
      { tag: "infra", text: "The squares above are generated straight from the project's commit history every time a release goes out, rather than typed in by hand. A number nobody re-counts is a number that quietly goes stale — the first run already found a day that had been missed." },
      { tag: "fix", text: "Three things that were broken and invisible until measured: the search box (⌘K) opened underneath the navigation bar instead of on top of it; the features page highlighted the wrong entry in its sidebar as you scrolled, always running one ahead of what you were reading; and searching then hitting Enter reloaded the whole site instead of just moving to the page." },
    ],
  },
  {
    version: "v0.9.77",
    date: "2026-07-14",
    headline: "Caught a second data-loss bug before anyone saw it",
    entries: [
      { tag: "rust", text: "Behind the scenes: before turning on the new undo-history feature by default, it got tested one more time — same build, feature off vs. on, nothing else changed. Import a photo, don't touch it, reload. Off, you get the photo back exactly as imported. On, you got it back cropped, with the border and background gone. That's a real bug, caught before it ever reached a real user." },
      { tag: "fix", text: "The cause: the history feature takes its first snapshot a moment too early — before the app finishes setting up a new import — so a photo you hadn't edited yet got remembered in an unfinished state. Fixed so the snapshot always matches what you're actually looking at, and as a second layer of protection, an empty history entry is never saved or restored at all — there's nothing in it a normal reload can't already recover the ordinary way." },
      { tag: "infra", text: "The undo-history feature is still off by default while this gets one more real-world check. Nothing changes for anyone today." },
    ],
  },
  {
    version: "v0.9.76",
    date: "2026-07-13",
    headline: "Your edits are now actually saved",
    entries: [
      { tag: "fix", text: "This is the big one: if you edited a photo and reloaded the page without switching to a different photo first, your work was gone — the app quietly gave you back the original. Strokes, layers, all of it. That's fixed. Your edits are now saved a couple of seconds after you stop working, and again when you close or reload the tab." },
      { tag: "fix", text: "A second, meaner version of the same problem: when you were signed in, the app tried to save to the cloud first and only saved to your own machine afterwards. If the cloud call stalled — no error, just silence — the local save never happened either. It now always saves to your machine first, and treats the cloud as a bonus." },
      { tag: "rust", text: "Behind the scenes: this was found by testing something else entirely. The undo-history feature was blamed, and it turned out to be innocent — it had correctly stepped aside and handed off to a backup copy that nobody was writing." },
    ],
  },
  {
    version: "v0.9.75",
    date: "2026-07-13",
    headline: "The diagnostics panel stopped being cryptic",
    entries: [
      { tag: "rust", text: "Behind the scenes: the Alt+Delete diagnostics window now explains itself. Where it used to show a bare counter sitting at zero — which could mean anything from \"nothing's happened yet\" to \"this is completely broken\" — it now says which, in plain words." },
      { tag: "rust", text: "It also shows the shape of the document you're working on, and which layer an edit would actually land on. Two bugs this month were invisible for exactly that reason: everything looked normal, and the thing that mattered wasn't on screen anywhere." },
    ],
  },
  {
    version: "v0.9.74",
    date: "2026-07-13",
    headline: "A stroke that was saved, and nobody said so",
    entries: [
      { tag: "rust", text: "Behind the scenes: while testing the new undo-that-survives-a-reload, the counter that shows how much has been recorded kept reading zero — even though the edits were being recorded. The recording worked; the part that announces \"a stroke just finished\" only ran in one specific case." },
      { tag: "fix", text: "That had a real consequence, not just a wrong number: the save for your most recent brush stroke wasn't being scheduled, so reloading immediately after painting could quietly lose it. It saves at the end of every stroke now." },
      { tag: "rust", text: "Behind the scenes: the tests never caught it because they built their test image a different way than the app does. There are now tests that go through the exact path the app takes when you open a photo." },
    ],
  },
  {
    version: "v0.9.73",
    date: "2026-07-13",
    headline: "The pen tool's closed shapes actually close now",
    entries: [
      { tag: "fix", text: "Draw a shape with the pen, click back on the first point to close it, and… nothing happened. No outline, no fill. It turns out the little dot you click to close the path was swallowing the click, so the path never finished. It closes now — and a closed shape fills, the way it always should have." },
      { tag: "fix", text: "Picking a pen path back out of the Reselect list used to make it disappear. It now comes back with its curve and its handles, ready to edit." },
      { tag: "fix", text: "Tooltips were hiding behind the gallery strip at the bottom of the screen. They sit on top now — everywhere in the app, not just the one you noticed." },
      { tag: "fix", text: "\"Auto Compress\" is now called \"Auto Compress & Resize\", because that's what it does: big photos get scaled down as well as compressed. There's a lightbulb next to it explaining what it aims for and how small it's willing to go." },
      { tag: "fix", text: "The web address no longer claims you're using a tool when you haven't opened a photo yet." },
    ],
  },
  {
    version: "v0.9.72",
    date: "2026-07-13",
    headline: "The engine was missing a piece we thought we'd shipped",
    entries: [
      { tag: "rust", text: "Behind the scenes: the work-in-progress undo history — the one meant to survive a reload — turned out not to be inside the engine the app actually downloads. It had been built and tested for months, but a single line in the build recipe left it out of the final file. It's in there now, and we watched it record an edit, save it, and bring it back after a reload." },
      { tag: "rust", text: "The engine file is bigger as a result — about 70 KB more — because the code that saves your edit history now genuinely ships with it. Worth being upfront about: that's a real cost on first load, and it buys undo history that survives closing the tab." },
      { tag: "fix", text: "It's still switched off by default while it gets a few days of real use. Nothing changes for you yet." },
    ],
  },
  {
    version: "v0.9.71",
    date: "2026-07-13",
    headline: "Undo history finally works on an ordinary photo",
    entries: [
      { tag: "rust", text: "Behind the scenes: the undo history that's meant to survive a reload had a quiet problem — it only ever worked on photos with a single layer, and since every photo you open gets a canvas behind it, that meant it worked on almost nothing. The engine now understands the canvas as part of the document rather than as an extra layer, so the history records properly on a normal photo for the first time." },
      { tag: "rust", text: "Behind the scenes: the engine used to work out which layer was the canvas by checking whether it was named \"Background\" — a name that unhelpfully meant two different things depending on how the photo was opened. It's now tracked explicitly, which closes off a way you could have renamed a layer and had the app restore the wrong picture." },
      { tag: "fix", text: "Two safeguards came with it: if you paint directly on the canvas layer, or add a second real layer, the app quietly steps back to ordinary undo rather than recording something it can't faithfully replay. It would rather be slower than wrong." },
    ],
  },
  {
    version: "v0.9.70",
    date: "2026-07-13",
    headline: "What you see is what you download",
    entries: [
      { tag: "feature", text: "Exports now include the canvas behind your photo — the padding and background color you can see on screen come with the download. Before, exports quietly cropped to just the photo. If you preferred it that way, there's a switch: Settings → \"Canvas background on export\", or just hide the canvas layer in the Layers panel." },
      { tag: "fix", text: "\"Blank Canvas\" is now called \"New Canvas\" when you start a document. Small thing — it just means the word \"canvas\" refers to one thing throughout the app instead of two." },
      { tag: "rust", text: "Behind the scenes: the canvas is now properly understood as part of the document rather than as a stray layer, which clears the road for undo history that survives a reload. That feature was quietly unreachable on any photo with a canvas — which, on the default settings, is every photo." },
      { tag: "rust", text: "Behind the scenes: a long-standing question about running the engine on multiple CPU cores in the browser is finally settled — it works, and signing in still works alongside it. That opens the door to making the new Magnetic Lasso and Smart Brush faster on large photos." },
    ],
  },
  {
    version: "v0.9.69",
    date: "2026-07-13",
    headline: "A lasso that finds the edge for you — and a link to every view",
    entries: [
      { tag: "feature", text: "The Magnetic Lasso is here. Click a few anchors loosely around an object and the line snaps to its edge between them, following the outline you meant rather than the one you drew. Double-click to close it and you have a selection like any other. It's switched off by default while it gets a few days of real use." },
      { tag: "feature", text: "New Smart Brush: paint right up to the edge of something and the stroke stays where you put it instead of bleeding across the outline. Same edges the lasso uses — built once, used twice." },
      { tag: "feature", text: "Every view now has a web address. Pick a tool, open a settings pane, and the URL updates; paste that link and you land exactly there. Back and forward work the way you'd expect. There's a new \"Copy link to this view\" in the command palette (Alt+,) for sharing exactly what you're looking at." },
      { tag: "rust", text: "Behind the scenes: the lasso finds the cheapest path along a map of the image's edges, searched within a bounded window so it keeps up with your cursor — about 1 to 6 milliseconds per move on a large photo. No AI, no server: it runs in your tab." },
    ],
  },
  {
    version: "v0.9.68",
    date: "2026-07-13",
    headline: "Undo that survives a reload — and the two bugs standing in its way",
    entries: [
      { tag: "rust", text: "Behind the scenes: work continues on undo history that survives closing the tab. It's still switched off by default, and this release is about earning the right to switch it on — two bugs were found that could quietly hand you back the wrong picture after a reload." },
      { tag: "fix", text: "The first: after an AI edit (like Remove Background), a reload could restore the photo as it was BEFORE the AI ran, or as a blend of two different edit histories. The saved history couldn't tell an old recording from a new one, so it wrote the new edits on top of the old ones." },
      { tag: "fix", text: "The second: a photo with saved history that you'd since added a layer to would come back with its layers gone. The history replayed without complaint — it just replayed a picture that only had one layer. It now recognizes it's out of date and steps aside for the real file." },
      { tag: "rust", text: "The Diagnostics window (Alt+Delete) now shows what's actually stored for the current photo, and says plainly when a saved history has been stood down." },
    ],
  },
  {
    version: "v0.9.67",
    date: "2026-07-13",
    headline: "Smarter selections — and a wand that knows where objects end",
    entries: [
      { tag: "feature", text: "\"Edit and Transform\" is now \"Adjust & Select\", split in two: Adjust for cropping, flipping and rotating, and Select for choosing what you're working on. The magic wand moved in here (it used to live under Layer Settings, oddly), and it brought company." },
      { tag: "feature", text: "New Edge-aware wand: it selects like the normal wand but stops at an object's outline instead of bleeding out into the background through a soft gradient — the exact spot the old wand always let you down." },
      { tag: "feature", text: "New Color Range: click a color and take every pixel of it anywhere in the photo, not just the connected patch under your cursor. One click gets all the sky, including the bits peeking between buildings." },
      { tag: "rust", text: "Behind the scenes: a proper edge-detection engine now ships, and it notices color boundaries a brightness-only detector would miss entirely (a red shape on a green background of the same brightness, say). It's built to be shared — the magnetic lasso and a future smart brush will use exactly the same edges." },
      { tag: "fix", text: "The little green savings badge on a compressed photo (\"-95%\") used to vanish the moment you reloaded the page. It stays put now — it was only ever held in memory, even though the photo it belonged to was being restored properly." },
    ],
  },
  {
    version: "v0.9.66",
    date: "2026-07-13",
    headline: "Real compression targets, working alignment, and shadows you can actually see",
    entries: [
      { tag: "feature", text: "Compress Image(s) now works toward an actual size target — about 200 KB — stepping quality down first, then dimensions if it has to, instead of doing one pass and hoping. Images over 2500px get resized as part of the job (the progress toast tells you when that's happening). In testing, a 9.9 MB photo came out at exactly 200 KB." },
      { tag: "fix", text: "The nine Align buttons now work no matter how you picked the thing you're aligning. Before, they only woke up if you'd selected the object from the Reselect list — pick it on the canvas and they sat there grayed out. Placing text also used to look like it did nothing; it was moving, you just couldn't see it." },
      { tag: "fix", text: "Shadows are visible in dark mode. Menus, tooltips, toasts and dialogs were rendering flat against the dark background — they now lift off the page properly, with a subtle edge. (Two panels turned out to have had no shadow at all, in either theme.)" },
      { tag: "fix", text: "Text in a background box or speech bubble now lands exactly where you place it. Plain text was fixed last release; the bubble was still drifting — by quite a lot, as it turns out — because of the space its tail reserves." },
      { tag: "ui", text: "Selecting a batch of photos got quicker: tick one checkbox, hold Shift, click another — everything between them selects in one go, just like a file manager." },
      { tag: "ui", text: "The command palette (Alt+,) got a proper home: it now looks like the Settings and Diagnostics windows — a real search bar up top, tabs for All / Tools / Settings / Actions, and a Most Used grid of the ten commands you actually reach for most (it starts with sensible picks and learns from there). You can now open it from the right-click menu too, and it's listed in the keyboard-shortcuts sheet and the status bar, so you can actually find it." },
      { tag: "ui", text: "The Resize tool's Compress/Resize switcher now matches Paint's — the same icon-and-title toggle every multi-mode tool is moving to." },
    ],
  },
  {
    version: "v0.9.65",
    date: "2026-07-12",
    headline: "Text lands exactly where you typed it",
    entries: [
      { tag: "fix", text: "Committing a text bubble used to drop it slightly below and to the right of where you'd typed — barely noticeable with small text, but the bigger the font, the bigger the jump. The editor and its typing box now agree, to the pixel, on where your text goes. Re-editing a bubble and committing it again no longer nudges it either." },
      { tag: "rust", text: "Behind the scenes: the engine now reports exactly where a line of text's ink begins, straight from the font's real measurements — that's what makes the typing box and the final result line up at any size." },
    ],
  },
  {
    version: "v0.9.64",
    date: "2026-07-12",
    headline: "A command palette — press Alt+, and just type",
    entries: [
      { tag: "feature", text: "Press Alt+, anywhere and start typing: jump to any tool or straight into a sub-mode (type \"arrow\" and land in Shapes with Arrows selected), flip rulers, grid, or the theme live, open the exact Settings tab you want, undo, redo, export. Your recent picks surface first, labels update with state (\"Show Grid\" becomes \"Hide Grid\"), and it's fully keyboard-driven." },
      { tag: "ui", text: "The palette knows about every tool today and gets smarter over time — as tools move onto the new registry, their sub-modes and settings show up automatically." },
    ],
  },
  {
    version: "v0.9.63",
    date: "2026-07-12",
    headline: "Quiet groundwork for smarter tool panels",
    entries: [
      { tag: "infra", text: "Behind the scenes: the pattern Paint uses for its sub-modes — icons on top, panel below — is now a shared building block, and the first piece of a proper tool registry landed with it. Nothing looks different today; it's the foundation that lets every multi-mode tool get the same clean switcher, one release at a time." },
      { tag: "ui", text: "This site's home page got a truth pass — the AI section now says object removal and text extraction are live (they have been for a while), and a few stale numbers and confusing lines were corrected." },
    ],
  },
  {
    version: "v0.9.62",
    date: "2026-07-12",
    headline: "Copy any selection, and the stamp tool learns to let go",
    entries: [
      { tag: "feature", text: "Ctrl+C now copies whatever selection you have active — a crop box, a shape's bounds, a magic-wand selection — and Ctrl+V pastes it back through the same movable placement box you already know. There's a \"Copy Selection\" option in the right-click menu too. Before this, copy only worked on the whole canvas at once." },
      { tag: "fix", text: "Leaving the stamp tool — or switching between its Clone, Stamps, and Emoji modes — now actually puts the stamp down. Before, the last stamp you'd picked kept firing on every click, even after you'd moved on to a different mode." },
      { tag: "ui", text: "The toolbar button formerly called \"Clone Stamp\" is now just \"Stamps.\" It's done clone, emoji, and batch stamping for a long while — the name finally caught up. Same button, same shortcut." },
    ],
  },
  {
    version: "v0.9.61",
    date: "2026-07-11",
    headline: "Groundwork for edits that survive a reload — and a sturdier photo list",
    entries: [
      { tag: "fix", text: "Your photo list can no longer vanish on its own. It used to be possible — rare, but real — for the \"Welcome back\" list to get cleared by a bad reload. Now it only ever clears when you actually delete your photos." },
      { tag: "infra", text: "Behind the scenes: the editor can now record every brush stroke, blur, crop, and text change into a compact log, rebuild your exact image from it, and keep undo working across a page reload. A single brush stroke saves as about 75 bytes instead of rewriting megabytes. It's not switched on yet — it's being tested against real galleries first — but the pixel-for-pixel proof is done." },
    ],
  },
  {
    version: "v0.9.60",
    date: "2026-07-11",
    headline: "The performance monitor gets smarter about when to check",
    entries: [
      { tag: "infra", text: "Behind the scenes: the performance monitor (Alt+Delete → Resources) used to poll everything on one flat timer. Now it only reads the expensive stuff (tab memory) when you hit Refresh, checks memory every 1.5 seconds while the panel's open, and tracks frame rate only while you're actually drawing — freezing on your last stroke instead of measuring nothing. It's also the tab you land on first now." },
    ],
  },
  {
    version: "v0.9.59",
    date: "2026-07-10",
    headline: "Laying the groundwork for multi-core editing",
    entries: [
      { tag: "rust", text: "Behind the scenes: blur can now split its work across every core on your machine instead of just one, roughly 7.8x faster in testing. It's not switched on for anyone yet — turning it on for real needs a few more pieces in place first — but the hard part (proving the parallel version produces the exact same result, pixel for pixel, as the original) is done." },
    ],
  },
  {
    version: "v0.9.58",
    date: "2026-07-10",
    headline: "Strip just your photo's location, and a freeze fixed",
    entries: [
      { tag: "feature", text: "When you strip metadata on export, you can now choose \"Location only\" instead of everything — keeps your camera and lens info, drops just the GPS coordinates. Handy when you want the technical details but not your home address baked into the file." },
      { tag: "fix", text: "Opening the diagnostics window (Alt+Delete) before loading a photo could freeze the whole app solid with no way to close it. Fixed." },
      { tag: "infra", text: "Behind the scenes: a new test suite proves the editor's operation log replays pixel-for-pixel identical to the original edit, every time — the safety net future undo work builds on." },
    ],
  },
  {
    version: "v0.9.57",
    date: "2026-07-09",
    headline: "A setting moved to where it belongs, and cleaner canvas removal",
    entries: [
      { tag: "ui", text: "The \"include the canvas backdrop in exports\" setting moved from General settings to the Layers and Canvas tab, right next to the other canvas-backdrop controls. Same setting, just where you'd actually go looking for it." },
      { tag: "fix", text: "Removing the canvas backdrop now also trims the document back down to your actual photo. Before this, a removed backdrop could leave invisible extra space around your image that showed up again in exports." },
    ],
  },
  {
    version: "v0.9.56",
    date: "2026-07-09",
    headline: "A cleaner way to drop the canvas, and clearer paid buttons",
    entries: [
      { tag: "feature", text: "Next to Resize Canvas, there's now a Remove Canvas button. It deletes the background layer outright, so you can keep everything you've drawn or pasted above it without a blank backdrop underneath." },
      { tag: "ui", text: "The AI tool buttons (background removal, text extraction, object removal) now show a small padlock when you're not signed in or not on the paid plan, instead of just going faintly gray for no visible reason." },
    ],
  },
  {
    version: "v0.9.55",
    date: "2026-07-09",
    headline: "Save and open real projects — full layer stacks, no flattening",
    entries: [
      { tag: "feature", text: "You can now export your whole project — every layer — as an OpenRaster (.ora) file, the same format Krita and GIMP use. Open it back up here, or in one of those, and every layer comes back intact. Importing an .ora adds it as a new photo, so it never touches whatever you're already working on." },
      { tag: "fix", text: "A few toolbar icons in the Review panel (History, Layers, Reselect, Histogram) had lost their hover tooltips somewhere along the way — you'd see a bare icon with no label. Fixed, and while I was in there, made sure those buttons work properly with a keyboard or screen reader too, not just a mouse." },
    ],
  },
  {
    version: "v0.9.54",
    date: "2026-07-09",
    headline: "Four new editing tools, plus two real bugs fixed",
    entries: [
      { tag: "feature", text: "Four new ways to adjust a photo, right next to Brightness, Contrast, and Blur: Saturation dials color intensity up or down without shifting hue. Shadows and Highlights let you brighten just the dark parts of a photo or pull back just the bright parts, instead of moving the whole image at once. Sharpen adds crispness back to a soft or slightly blurry photo." },
      { tag: "fix", text: "If you're on a paid plan, the app now recognizes that the moment you sign in. Some paid accounts were staying locked out of their own features because the app was only checking whether you were signed in, not what plan you were actually on." },
      { tag: "fix", text: "If you ran an AI tool — background removal, text extraction, object removal — and got back a blank or broken image, that's fixed. A browser quirk was reporting the result as zero pixels wide right after processing finished, and that zero was making it onto your canvas." },
      { tag: "infra", text: "Corrected some inaccurate claims on the public Architecture page — it was describing API routes and storage that never actually existed." },
    ],
  },
  {
    version: "v0.9.53",
    date: "2026-07-09",
    headline: "A green light for faster processing",
    entries: [
      { tag: "rust", text: "The next building block for undo landed in the codebase — a tile-based way of tracking edits instead of full-image snapshots. It's off by default and not connected to anything yet, so nothing changes for you today." },
      { tag: "infra", text: "Tested whether a browser security setting I need for faster multi-core image processing would break signing in. It doesn't — so that's clear to build on next. Also gave the internal docs that explain how the app is built a full pass to match what's actually shipped." },
    ],
  },
  {
    version: "v0.9.52",
    date: "2026-07-08",
    headline: "Pasting big images finally behaves — and SVGs just work",
    entries: [
      { tag: "feature", text: "Paste an image as a new layer and you now get a movable, resizable placement box — an image bigger than your canvas arrives scaled to fit instead of getting cropped with no way back. Press Enter to place it, or Esc to cancel — and canceling cleans up the layer it would have landed on, too." },
      { tag: "feature", text: "Resizing or moving a pasted image now shows up in History as its own step. Undo peels back just the resize first, then the paste — instead of nuking the whole thing in one go. The image is re-rendered from the original every time, so there's no quality loss from resizing twice." },
      { tag: "feature", text: "You can drop, paste, or open SVG files now. They're converted to regular pixels the moment they come in — safely, so nothing inside the file can run — and from there they edit like any other image." },
      { tag: "ui", text: "The Compress panel's buttons are regrouped: Apply Compression & Resize and A/B Compare sit together at the top, with the one-click Auto Compress actions below." },
    ],
  },
  {
    version: "v0.9.51",
    date: "2026-07-02",
    headline: "Exports and imports stay smooth",
    entries: [
      { tag: "perf", text: "Encoding images for export and making gallery thumbnails now happen on a background thread, so the app doesn't freeze up when you export a large image or drop a big batch of photos in at once. If that background worker ever can't run, the app just does the work the normal way instead — nothing breaks." },
    ],
  },
  {
    version: "v0.9.50",
    date: "2026-07-02",
    headline: "Pipeline housekeeping",
    entries: [
      { tag: "infra", text: "Maintenance on the build pipeline — updated the CI Node version and fixed a permissions hiccup in the Rust dependency audit. Nothing changes in the app." },
    ],
  },
  {
    version: "v0.9.49",
    date: "2026-07-02",
    headline: "Sturdier photo storage, invisibly",
    entries: [
      { tag: "infra", text: "Started moving where your original photos are stored onto a more robust database layer. It happens quietly as you open photos — nothing changes for you, and your existing photos keep working. The old storage stays untouched as a safety net, and the whole thing can be switched back with one flag if anything ever looks off." },
    ],
  },
  {
    version: "v0.9.48",
    date: "2026-07-02",
    headline: "The loading spinner spins again",
    entries: [
      { tag: "fix", text: "The loading spinner no longer sits frozen when you have Reduced Motion turned on (in your OS or in the app). A spinner that doesn't spin looks like the app is stuck, so it keeps turning now — it's essential feedback, not decoration. Other, decorative animations still respect your Reduced Motion setting." },
      { tag: "infra", text: "Tidied up a panel animation that had been copy-pasted into nine places down to one shared definition. No visible change." },
    ],
  },
  {
    version: "v0.9.47",
    date: "2026-07-02",
    headline: "Housekeeping under the hood",
    entries: [
      { tag: "infra", text: "Internal cleanup with no change to how the app works. The big central component that wires the editor together was split into smaller, focused pieces, and the last of the app's global browser events moved into its shared state stores. Nothing looks or behaves differently — it just makes the code easier to work on." },
    ],
  },
  {
    version: "v0.9.46",
    date: "2026-07-02",
    headline: "Layers are free, and the pen fills what you drew",
    entries: [
      { tag: "feature", text: "Layers no longer require an account. They run entirely on your device, so they shouldn't sit behind a login — the free no-login tier now gets 3 layers per image, same as a logged-in account. Signing in and going Pro is about the cloud stuff (saved projects, storage, sharing, AI), not the editing itself. Crop, blur, resize, paint, and the histogram were already free." },
      { tag: "fix", text: "The pen tool's Background fill can now be applied to a path you already drew — reselect the path and change the Background and it fills, instead of only working if you set it before drawing." },
    ],
  },
  {
    version: "v0.9.45",
    date: "2026-07-02",
    headline: "Crop keeps your annotations put",
    entries: [
      { tag: "fix", text: "Fixed a bug where cropping a photo made text and shapes slide off their spots — the pixels moved but the annotations didn't. They now travel together, wherever you crop." },
      { tag: "ui", text: "Under-the-hood consistency pass: every dialog in the app now shares one system (same focus handling, same animation), and the button zoo was consolidated into a single primitive — fixing a few font-size mismatches along the way." },
    ],
  },
  {
    version: "v0.9.44",
    date: "2026-07-02",
    headline: "Resize a layer in place, and a cleaner, friendlier settings panel",
    entries: [
      { tag: "feature", text: "New “Resize Layer” tool — drag a bounding box around any layer's content (a pasted photo, a sticker, a speech bubble) to scale and reposition it in place, non-destructively, before committing. Lives in the Layers tab next to Move." },
      { tag: "ui", text: "Every tool's settings panel got a pass: section titles now sit next to a small lightbulb you can hover for an explanation and any keyboard shortcuts, instead of paragraphs of instructions taking up space. The Paint tool is now a 2×2 icon grid — Paint, Blur, Pen, and Eraser (moved here from Edit & Transform, where the Color Picker now lives instead)." },
      { tag: "ui", text: "The status bar now cycles through more useful shortcut hints — two tied to whatever tool you're using, one general tip, and Alt+/ (open the full shortcut list) always pinned last." },
      { tag: "fix", text: "Fixed a visual bug where the app's background checkerboard and the photo's own transparency checkerboard were two subtly different patterns fighting each other — they're unified now, along with the thumbnail checkerboards." },
      { tag: "ui", text: "Holding Shift while dragging an arrow, shape, or pasted image now locks the angle or direction to a clean 90° — handy for perfectly straight connector arrows." },
      { tag: "ui", text: "Renamed the confusing three-button “Add this image” dialog to Stack as layer / Merge into layer / New gallery image, each with a plain-language explanation of what it does." },
    ],
  },
  {
    version: "v0.9.43",
    date: "2026-06-30",
    headline: "A canvas that stays the right size",
    entries: [
      { tag: "fix", text: "Fixed a bug where opening a photo could blow the canvas up to a giant size. The canvas border is now exact and repeatable — your document is always the photo plus the border you chose, it never balloons, and a too-big canvas snaps right back. The live border updates cleanly no matter how a photo was opened." },
      { tag: "ui", text: "Spinner polish — loading spinners now scale to the size we ask for, the Settings spinner sits neatly above the panel, and the spinning comet keeps a faint trail so it stays visible on the light theme." },
    ],
  },
  {
    version: "v0.9.42",
    date: "2026-06-30",
    headline: "Guides, and a canvas that resizes",
    entries: [
      { tag: "feature", text: "Image guides, like a desktop editor. From Layer Settings you can drop horizontal and vertical guide lines onto the canvas, drag them anywhere, lock them so they don't move, and select or delete them from a list. Add a few and they space themselves out evenly. They show whether or not the rulers are on." },
      { tag: "fix", text: "“Resize canvas” now actually resizes the canvas behind your photo instead of scaling the whole image — your photo keeps its native size and the backing canvas grows or crops around it. Changing the canvas border updates a loaded photo live." },
      { tag: "feature", text: "A new “Layers and Canvas” settings section. Photos now open on a canvas + photo by default with a 10px border, and you can pick the backing color from a palette — defaulting to the familiar transparent checkerboard. Canvas Size lives here now." },
      { tag: "ui", text: "Cleaner loading states throughout — placeholder “skeletons” while content loads, and a refreshed spinner with a bright leading edge that respects reduced-motion settings." },
    ],
  },
  {
    version: "v0.9.41",
    date: "2026-06-29",
    headline: "Start a canvas your way",
    entries: [
      { tag: "ui", text: "The Blank Canvas / “New Document” screen is now organized by what you're making — Social, Web, Video, and Paper tabs each offer ready-made sizes. Instagram, LinkedIn, Facebook, YouTube thumbnails and banners, FHD and 4K, A4 and Letter, photo prints, and more. Pick a tab, pick a size, start designing." },
      { tag: "feature", text: "New “Canvas on import” setting (Settings → General) can open each photo Photoshop-style — on a slightly larger backing canvas, split into a Background and a Photo layer, so you have room to work around the image. It's optional and off by default, which keeps the classic exact-size load." },
    ],
  },
  {
    version: "v0.9.40",
    date: "2026-06-29",
    headline: "Snappier photo switching, privacy + safer share links",
    entries: [
      { tag: "perf", text: "Switching between photos is now near-instant. The app used to re-read each photo from local storage and fully re-decode it every time you clicked it; it now keeps recently-viewed photos decoded in memory, so jumping around the gallery feels immediate." },
      { tag: "feature", text: "Privacy by default: exported images now strip camera metadata (EXIF — GPS location, capture time, device) unless you turn it back on in Settings → Security." },
      { tag: "fix", text: "Share links are harder to guess — view tokens now come from a cryptographically-secure generator instead of a basic random function. Existing links keep working." },
      { tag: "infra", text: "Added an image-upload safety check (validates real file bytes, caps absurd sizes, rejects scriptable SVGs) plus more behind-the-scenes state and storage groundwork." },
    ],
  },
  {
    version: "v0.9.39",
    date: "2026-06-29",
    headline: "Behind the scenes — state-management foundation + storage groundwork",
    entries: [
      { tag: "infra", text: "Began lifting the editor's UI, tool, and gallery state into dedicated Zustand stores, untangling a single 3,000-line component. This is plumbing — nothing changes in how the app looks or behaves yet — but it's the groundwork that makes future features quicker and safer to build." },
      { tag: "infra", text: "Added a tidy IndexedDB layer (via Dexie) for the heavy data — your original images, edited versions, and gallery list — alongside a small adapter that remembers UI preferences locally. Your photos still never leave your device." },
      { tag: "infra", text: "Wrote up three engineering notes — on state management, on why we use IndexedDB, and on a future service-worker that would cache the app for instant repeat loads and offline editing." },
    ],
  },
  {
    version: "v0.9.38",
    date: "2026-06-28",
    headline: "Gallery selection + PgUp/PgDn fixes",
    entries: [
      { tag: "fix", text: "Switching photos quickly — rapid thumbnail clicks, or holding PgUp/PgDn — could leave the canvas showing one photo while the gallery highlighted another. The displayed image now always matches the selected thumbnail (a latest-wins guard makes the most recent selection win)." },
      { tag: "fix", text: "PgUp/PgDn now step through every photo reliably and wrap around — they advance from the truly-current photo instead of a value that lagged behind the image load, so repeated presses no longer get stuck on one." },
    ],
  },
  {
    version: "v0.9.37",
    date: "2026-06-28",
    headline: "Behind the scenes — docs, CI safety nets, faster checks",
    entries: [
      { tag: "infra", text: "Reorganized the project documentation into a docs/ folder (Architecture, File Map, Features, Getting Started, Keyboard Shortcuts, CI, and one dated Change Summary) and slimmed the README down to the essentials." },
      { tag: "infra", text: "Added a CI pipeline — build, security, and dependency-audit jobs — plus an advisory “guardrails” pass that flags design-token drift (raw colors, off-scale type, stray z-index) without blocking the build." },
      { tag: "infra", text: "Added native git hooks that run formatting, lint, and type checks before every push, so a change can’t quietly break the build." },
    ],
  },
  {
    version: "v0.9.36",
    date: "2026-06-28",
    headline: "WASM SIMD128 — the heavy pixel ops got faster",
    entries: [
      { tag: "perf", text: "The image engine's hottest pixel loops now use explicit WebAssembly SIMD128 (processing four channels at once): Gaussian blur, brightness, contrast, pixelate, and image resize (bilinear / Lanczos / Catmull-Rom). Measured in-browser, resize runs ~1.6× faster (bilinear) up to ~3.9× (Lanczos) — and the output is bit-for-bit identical, so nothing about your edits changes; they just land quicker." },
      { tag: "rust", text: "Every kernel keeps a matching scalar fallback (used where SIMD isn't available) and shares one set of load/store helpers, all consolidated under a new src/simd/ module." },
      { tag: "infra", text: "Fixed the marketing deploy: a root vercel.json now pins Vercel to build only the marketing site — previously it ran the app build, which needs a WebAssembly step Vercel doesn’t perform, so the deploy kept failing." },
    ],
  },
  {
    version: "v0.9.35",
    date: "2026-06-28",
    headline: "Tidier notice dialogs and a calmer cursor",
    entries: [
      { tag: "ui", text: "The idle “paused to save power” screen, the small-window notice, and the resume prompt now share one compact card — a mid-size icon, a line of copy, and a single button — for a consistent look across the app’s lightweight notices." },
      { tag: "fix", text: "The brush-size ring now appears only for the brush tools (Paint / Blur / Eraser and the Effects blur). Tools that don’t paint — Resize, Layer Settings, AI — and the side panels now keep the normal arrow cursor instead of a stray paint ring." },
    ],
  },
  {
    version: "v0.9.34",
    date: "2026-06-28",
    headline: "A big engine cleanup so features ship faster",
    entries: [
      { tag: "rust", text: "The WASM image engine had grown into one ~4,800-line file — a single object with ~150 methods piled together. It's now split into focused modules (layers, annotations, paint, effects, selection, and shared helpers), shrinking the main file by about 60%. Not a single pixel changes — same tools, same speed — but the code is far easier to work in, which means new features land faster and with fewer bugs." },
      { tag: "perf", text: "Smaller, focused modules let the Rust compiler and editor tooling keep up, so each change is quicker to build and check." },
    ],
  },
  {
    version: "v0.9.33",
    date: "2026-06-28",
    headline: "A compact master bar for narrow & split-screen windows",
    entries: [
      { tag: "feature", text: "Snap the window narrow (≤1000px) — or open Image Horse on a tablet — and the whole interface folds into one left “master bar”: a New button plus Tools / Gallery / Review tabs that swap its contents, with settings and your account in the top row. The horizontal top bar disappears and the canvas takes the rest of the screen." },
      { tag: "ui", text: "The Gallery tab is the full gallery turned vertical — two square thumbnails per row, scrolled with up/down arrows instead of a scrollbar, with all the same select / export / duplicate / delete controls and the photo count pinned to the bottom." },
      { tag: "ui", text: "A one-time “Use compact version” notice greets the narrow layout so it’s clear the app intentionally reshaped for the smaller window." },
      { tag: "perf", text: "The master bar is code-split — desktop sessions never download it; its bundle only loads the first time you go narrow." },
      { tag: "ui", text: "Settings → Import / Export (renamed from Export) now lists Import .ora and Export .ora next to the existing options (both coming soon), and Resize shares its Scale / W×H / aspect-lock control with a new Layer-Settings “Canvas Size”." },
      { tag: "fix", text: "The Selection-marker cursor no longer shows the move icon, and the canvas backdrop checkerboard now extends exactly 10px past the image and follows the light/dark theme." },
      { tag: "rust", text: "Added a WASM panic hook (console_error_panic_hook) so a Rust panic surfaces a real message in the console instead of an opaque “unreachable”." },
    ],
  },
  {
    version: "v0.9.32",
    date: "2026-06-27",
    headline: "Tool shelf reshuffle, drag-and-drop import, and a snappier histogram",
    entries: [
      { tag: "feature", text: "Drag an image anywhere onto the app — or paste it (Ctrl+V) — and a full-window glow frames the window, then a dialog asks where it should go: its own new layer, on top of the image you're editing, or as a new image in the gallery." },
      { tag: "ui", text: "Tool shelf reshuffle: “Edit and Move” is now “Edit and Transform”, and the Eraser moved out of Paint to the bottom of it. “Move” became “Layer Settings” — a Move-layer toggle (Ctrl+M) plus the magic-wand Selection marker, together in one place." },
      { tag: "fix", text: "The histogram now drops cleanly when you switch photos and rises only once the new image is actually ready — no more flashing or stale graphs mid-load." },
      { tag: "ui", text: "The download dialog’s main button now says exactly what it’ll do — “Download & Share JPEG/PNG/WEBP” — tracking your chosen format." },
      { tag: "feature", text: "A little confetti: press Ctrl+\\ for a popper celebrating the month’s shipped features (67 in June, 90 all-time). 🐎" },
    ],
  },
  {
    version: "v0.9.31",
    date: "2026-06-27",
    headline: "Non-destructive layer masks",
    entries: [
      { tag: "feature", text: "Layer masks — hide or reveal parts of a layer without erasing anything. Add a mask from the Layers panel, then paint it: black hides, white brings it back. Fully reversible until you Apply it." },
      { tag: "rust", text: "Masks live in Rust and reuse the existing brush engine (soft dabs, hardness, stroke stabilizer), so painting a mask feels exactly like the paint brush — and every composite, export, and thumbnail honours the mask." },
      { tag: "feature", text: "Mask actions in the layer row: Invert (swap hidden/shown), Apply (bake it in permanently), and Remove. Merging and flattening bake masks in correctly." },
      { tag: "ui", text: "Where a mask hides pixels you now see the transparency checkerboard through them, matching the eraser." },
    ],
  },
  {
    version: "v0.9.30",
    date: "2026-06-27",
    headline: "An eraser, a softer brush, and a selection marker that finally stays put",
    entries: [
      { tag: "feature", text: "New Eraser in the Paint tool — the sub-modes are now Paint · Blur · Pen · Eraser. The eraser scrubs the active layer back to transparent (revealing whatever is beneath it), with its own size, strength, and hardness; lower strength erases gradually." },
      { tag: "feature", text: "The paint brush has a real Hardness control now (0–100%) — a crisp edge at the top, a soft skirt lower down — shared by the eraser." },
      { tag: "rust", text: "Both the eraser and the brush-edge hardness live in Rust, reusing the same stroke engine the paint brush already used: soft dabs, true per-stroke opacity, and the lazy-mouse stabilizer." },
      { tag: "ui", text: "The histogram now drops its bars to the floor when you switch photos and holds them down until the new photo is ready, then they rise into its shape — instead of flashing “no image”. Editing the same photo still morphs smoothly." },
      { tag: "fix", text: "The magic-wand selection marker no longer drifts away when you zoom or pan — it now rides the exact same transform as the image. The marker is also a crisp marching-ants outline (drawn in Rust) instead of a flat blue wash that hid your pixels." },
      { tag: "ui", text: "A transparency checkerboard now sits behind every image, so erased areas and transparent PNGs read as an empty grid right away instead of going black." },
    ],
  },
  {
    version: "v0.9.29",
    date: "2026-06-26",
    headline: "Unified button system, share links, and a snappier, smarter placement grid",
    entries: [
      { tag: "feature", text: "Share a read-only link to your image — Download → “Share link” uploads a snapshot and copies a public URL anyone can open (sign-in required)." },
      { tag: "ui", text: "One unified button system across the settings: Shapes, Pins, Arrows, Crop ratios, the Effects Quick-Adjust, the Edit & Move Transform actions, and the Download options are all icon-on-top tiles now, with a warm hover ring — all from one shared component." },
      { tag: "feature", text: "The placement grid now drops a text or shape into the CENTER of the chosen ninth of the canvas (not jammed into a corner), computed in Rust as a single undo step. Numpad 1-9 maps to the nine cells." },
      { tag: "perf", text: "Cold start no longer blocks on the sign-in service before showing anything — it boots and reveals the New / Welcome-back screen fast, with a capped fallback so a slow sign-in can’t hang the splash." },
      { tag: "ui", text: "Download dialog is now “Download, Copy, or Share” with a checkbox-style format picker; the AI tools panel was trimmed of its walls of text, and Object Removal opens above the gallery." },
    ],
  },
  {
    version: "v0.9.28",
    date: "2026-06-26",
    headline: "A full-page start experience and a 3×3 placement grid",
    entries: [
      { tag: "ui", text: "Cold start is now one branded screen: the logo and a spinner settle in while the app checks for a saved session, then the logo eases upward and reveals either the New panel or “Welcome back” — decided before anything paints, so there’s no flash. The spinner always completes a turn, even on instant loads." },
      { tag: "feature", text: "“Welcome back” is full-page too now, sharing that same logo-eases-up entrance: two thumbnails plus a “+N” tile and Resume / Start fresh." },
      { tag: "ui", text: "The idle “paused to save power” screen got the same treatment, and the brand logo on all three screens is larger." },
      { tag: "feature", text: "New 3×3 placement grid — nine buttons for the nine spots on the canvas (corners, edge-centers, center). It replaces the old alignment row and now lives in Text, Shapes, and the Batch editor; pick a text or shape and drop it into any anchor. Numpad 1-9 maps to the grid spatially." },
      { tag: "fix", text: "Bézier pen: turning on a Background fill now previews live as you draw, instead of only appearing once the path is committed." },
    ],
  },
  {
    version: "v0.9.27",
    date: "2026-06-25",
    headline: "Security tab, snapped-window layout, reduce-motion fixes, and a keyboard-accessibility pass",
    entries: [
      { tag: "feature", text: "EXIF keep/strip moved out of the Compress panel into a new Settings → Security tab — and it’s now a saved preference, not a per-session toggle, applied to every export." },
      { tag: "feature", text: "The “Welcome back” resume dialog was rebuilt on the shared modal (title in the header, the two actions in the footer), shows five thumbnails plus a “+N” tile, and its close ✕ now shakes instead of dismissing — you pick Resume or Start fresh." },
      { tag: "feature", text: "Snapped / narrow windows: below ~900px the side panels stop crushing the canvas and float as overlay drawers (with a scrim, one open at a time); below ~600px a friendly “needs a wider window” notice appears. One shared breakpoint hook drives it all." },
      { tag: "fix", text: "Reduce Motion now also stops the panel / canvas / gallery slide animations — those animate layout (margin/width), which had been slipping past the motion-reduction wrapper." },
      { tag: "feature", text: "Keyboard-accessibility pass: a “Skip to canvas” link, landmark roles + labels on the toolbar / panels / canvas, real accessible names on the tool buttons, and Escape-to-close + dialog semantics on the modals." },
    ],
  },
  {
    version: "v0.9.26",
    date: "2026-06-24",
    headline: "Text drop shadows, a magic-wand selection tool, and pen fixes",
    entries: [
      { tag: "feature", text: "Text can now cast a soft drop shadow — on the letters, the background box, or both (Text → Background → Drop Shadow), with color, opacity, offset and blur. It’s saved with your edit and survives photo switches and reloads." },
      { tag: "rust", text: "The shadow is rendered in Rust: the chosen silhouette is offset and Gaussian-ish blurred, painted behind everything, and the text tile grows to fit — so the Align tool’s bounding box includes the shadow too." },
      { tag: "feature", text: "New Selection Marker (magic-wand) in the Edit & Move tool, just above Align: click a region to flood-select similar colors, then delete it. Alt+A selects everything, Alt+D deselects." },
      { tag: "rust", text: "The selection flood-fill, the mask, and the delete all run in Rust; a translucent overlay shows exactly what’s selected." },
      { tag: "feature", text: "The Batch Image Editor’s text overlay gained Bold (applied for real to every image) and a font-family picker." },
      { tag: "fix", text: "Bézier pen: a Background color now fills any path — an open curve or a full circle — not just explicitly-closed ones. And committed pen paths now show up as “Pen Path” in the Reselect list." },
    ],
  },
  {
    version: "v0.9.25",
    date: "2026-06-24",
    headline: "Faster engine, an Edit & Move tool, and safer deletes",
    entries: [
      { tag: "perf", text: "Histograms now compute in Rust straight from the image buffer instead of re-sampling the canvas every time the picture changes — smoother, lighter, and much easier on your battery." },
      { tag: "perf", text: "All the pixel blending — shapes, text, and layers — was rewritten to use fast integer math instead of slower floating-point. Same result, far less work per pixel." },
      { tag: "feature", text: "“Crop & Transform” is now “Edit and Move”. Crop comes first, then Transform (flip / rotate), and a brand-new Align section with six buttons to snap a selected text or shape to any edge or the center of the canvas." },
      { tag: "rust", text: "Aligning is computed in Rust (a new `align_annotation` export): it measures the object’s bounding box and moves it precisely, as a single undo step." },
      { tag: "ui", text: "Cleaner panels — the Tools, Review, and Gallery headers dropped their titles and close buttons; the buttons themselves are the header now (close panels from the top bar). The Gallery keeps its photo count and all delete / select actions." },
      { tag: "ui", text: "The Review panel gained a live Histogram section and switched its section switcher to compact icons." },
      { tag: "feature", text: "Deleting a photo now asks first — the trash icons, the right-click “Delete image”, “Delete Selected”, and “Delete All” all confirm before anything is removed." },
      { tag: "feature", text: "New Reduce Motion toggle (Settings → Appearance → Motion) minimizes panel slides and transitions for a calmer, faster interface — saved with your account." },
      { tag: "fix", text: "The emoji picker now sits flush with the tools-panel edges." },
    ],
  },
  {
    version: "v0.9.24",
    date: "2026-06-24",
    headline: "Rulers & grids — line up your edits with on-canvas guides",
    entries: [
      { tag: "feature", text: "New Rulers & Grids settings (Settings → Rulers & Grids). Turn on top + left pixel rulers, and overlay a grid to line things up — choose a square pixel grid, golden-ratio guides, or split the image into any number of columns and rows. Pick the grid’s color and opacity too." },
      { tag: "ui", text: "The guides sit over your photo without touching a single pixel — they track zoom and pan, and the ruler labels update as you zoom. Your settings are saved with your account." },
      { tag: "rust", text: "The grid layout itself is computed in Rust (a new `grid_lines` WASM export) as the single source of truth, then drawn as a crisp SVG overlay — so every grid type lines up exactly with the image." },
      { tag: "ui", text: "Alt+S now opens Settings (it used to rotate). Rotate is still a click away in the tools." },
      { tag: "ui", text: "The Settings window has a consistent footer everywhere — your account button on the left, Restore / Apply on the right — across General, Appearance, Rulers & Grids, and Super User." },
    ],
  },
  {
    version: "v0.9.23",
    date: "2026-06-24",
    headline: "Light mode — pick light, dark, or follow your system",
    entries: [
      { tag: "feature", text: "Image Horse now has a full light theme alongside the original dark one. Choose Light, Dark, or System in Settings → Appearance — “System” follows your operating system and switches live the moment your OS does. Your choice is saved and synced to your account." },
      { tag: "ui", text: "The whole app follows the theme — every panel, dialog, toast, the sign-in window, even the emoji picker — warm earth-tone in the dark, warm paper in the light. No flash of the wrong colors when the page loads." },
      { tag: "ui", text: "Under the hood the entire UI moved onto one set of design tokens (color, elevation, radius, motion, and a z-index ladder), so the two themes stay perfectly in step and the interface can’t drift out of sync." },
    ],
  },
  {
    version: "v0.9.22",
    date: "2026-06-24",
    headline: "A real Bézier pen — draw, fill, and re-edit vector paths",
    entries: [
      { tag: "feature", text: "New Pen tool (Paint → Pen) — a Photoshop-style Bézier pen. Click to drop corner points, click-drag to pull smooth curve handles, and grab any point or handle to reshape the path as you go. Enter closes it, Esc leaves it open." },
      { tag: "feature", text: "Give a path a background — flip the Pen panel’s background to Solid and a closed path fills its interior, under the stroke, curves and all." },
      { tag: "feature", text: "Pen paths stay editable — click a finished path to re-open it with all its anchors and handles, drag to reshape, and it re-commits as a single undo step. Paths survive switching photos, reloads, and cloud sync." },
      { tag: "ui", text: "Compress panel wording — the buttons now read “Compress Image” and “Compress All Images”, and “Compress All Images” hides when your gallery holds a single image." },
      { tag: "ui", text: "Download dialog — the clipboard button reads “Clipboard Copy”, and the “All” button only shows when you have more than one image." },
      { tag: "fix", text: "With the Pen active, the gallery and side panels stay clickable on tall images (the pen’s drawing layer no longer sits on top of the toolbar)." },
      { tag: "rust", text: "Under the hood: Bézier paths are a new Rust annotation kind — flattened with de Casteljau and filled with a scanline polygon fill — so they inherit history, re-edit, and persistence for free." },
    ],
  },
  {
    version: "v0.9.21",
    date: "2026-06-24",
    headline: "Settings menu, pick-your-format downloads, and a hardening pass",
    entries: [
      { tag: "feature", text: "New Settings menu — the gear by your avatar opens a tidy window with General (set your undo-history depth, and an idle screen) and Plan & Billing, all in one place." },
      { tag: "feature", text: "Pick your format right in the Download dialog — a JPEG / PNG / WebP / AVIF card picker now lives in the box, so you can switch formats without hunting for the Compress dropdown. It stays in sync with the panel." },
      { tag: "feature", text: "Tunable undo history — crank undo up to 1000 steps (or keep it lean) from Settings → General. More undo is yours for a little more memory." },
      { tag: "feature", text: "Idle power-saver — leave a tab open a while and it dims to a “Continue with Image Horse” screen so your browser can throttle the tab and save battery. Your edits are kept; click to come right back." },
      { tag: "ui", text: "Download dialog polish — a proper header and footer, and the “All” button only appears when you actually have more than one image. Export Selected now opens the same dialog so you can choose a format first." },
      { tag: "fix", text: "Quieter, clearer errors — cloud-sync failures now surface in the Diagnostics window instead of vanishing, plus a stray image-reload fix and some debug-log cleanup under the hood." },
    ],
  },
  {
    version: "v0.9.20",
    date: "2026-06-24",
    headline: "Stroke stabilizer, lettered pins, and a big UI consistency pass",
    entries: [
      { tag: "feature", text: "Paint stroke stabilizer — turn on Low / Med / High smoothing and the brush tip trails the cursor on a leash, so quick jitters never reach the canvas (great for steady freehand lines). Off by default." },
      { tag: "feature", text: "Pins can now be lettered — the Pins tool drops auto-sequenced callouts as numbers (1, 2, 3…) or letters (A, B, C…), each centered in its disc, sized by the stroke-width slider. Freehand pen was retired in favor of cleaner callouts." },
      { tag: "feature", text: "Download chooser — one Download button now opens a tidy Selected / All / Cancel dialog when you have more than one image, and multi-image exports come down as a .zip." },
      { tag: "ui", text: "The top-bar Upload button is now New (it also makes blank canvases), and its shortcut moved to Alt+N." },
      { tag: "ui", text: "Toolbar refresh — the tool grid is calmer and more even: neutral tiles with only the active tool colored, a soft accent ring on hover, and sizes that scale cleanly at any width." },
      { tag: "ui", text: "Across every settings panel: tighter, consistent spacing, unified slider and button controls, and pickers whose buttons all match size even when a label is long (so other languages won't break the grid)." },
      { tag: "ui", text: "Dialogs now match the rest of the app — same surface, the same little close button, and no stray focus ring." },
      { tag: "fix", text: "Fixed a Firefox-only glitch where the canvas could turn to garbage after several brush strokes, and fixed the canvas/gallery drifting out of alignment when the toolbar was open." },
      { tag: "fix", text: "Exported edits can keep or strip EXIF — a padlock in Compress lets photographers keep GPS/time/camera metadata or scrub it for privacy (was shipped just before this; now exposed everywhere export happens)." },
      { tag: "infra", text: "This Trail Log got a sticky month filter at the top so you can jump straight to a month." },
    ],
  },
  {
    version: "v0.9.19",
    date: "2026-06-23",
    headline: "EXIF privacy control + a Current Image Meta panel",
    entries: [
      { tag: "feature", text: "EXIF padlock on export — a lock toggle in the Compress panel decides what leaves your machine. Locked keeps your photo's metadata intact (GPS, capture time, camera and lens) — great for photographers — while unlocked strips it for privacy. It applies to Export, Export All, and Export Selected, and it closes a gap where an untouched original used to carry its GPS location into the exported ZIP." },
      { tag: "feature", text: "Current Image Meta — a new tab in the Diagnostics Window (Alt+Delete) shows the live SHA-256 fingerprint of the current canvas (it changes with every edit), the original's SHA-256 content key, the image's dimensions and byte sizes, and its EXIF: camera, lens, capture time, exposure, and GPS as a one-click map link, with a heads-up when location is embedded." },
      { tag: "ui", text: "The EXIF lock reuses the familiar padlock and badge styling from elsewhere in the app, with a two-line label that spells out exactly what's kept or removed on export." },
    ],
  },
  {
    version: "v0.9.18",
    date: "2026-06-23",
    headline: "Diagnostics Window polish + a tidier shortcut menu",
    entries: [
      { tag: "ui", text: "The Diagnostics Window (Alt+Delete) is now centered and taller, with a soft blur behind it, and both tabs — System Telemetry and Resources — are the same height. The event log scrolls on its own, and the count next to the tab is easier to read." },
      { tag: "feature", text: "Alt+Delete now opens the Diagnostics Window for everyone, every time — no secret unlock required." },
      { tag: "ui", text: "The keyboard-shortcut menu lists the Diagnostics Window under an always-visible Dev Tools section. The User / Tier Selector moved into a hidden Secret Menu that only appears — and only works — after you triple-click the status-bar button." },
    ],
  },
  {
    version: "v0.9.17",
    date: "2026-06-19",
    headline: "Blur, pixelate & redaction tools + a Diagnostics Window",
    entries: [
      { tag: "feature", text: "The blur brush now has three modes — Soften (Gaussian), Pixelate (a mosaic of big squares, adjustable block size), and Solid (paint an opaque color over something). Perfect for hiding faces, license plates, or sensitive text before you share an image." },
      { tag: "feature", text: "Redaction boxes — drag a rectangle to cover an area with a solid color or a pixel mosaic. Because it's a real shape, you can reselect, move, resize, undo, and put it on its own layer, just like any other box." },
      { tag: "rust", text: "Pixelate and redaction run entirely in Rust over the brushed (or boxed) region — grid-aligned mosaic averaging and opaque fill — so they stay fast and edit the active layer in place." },
      { tag: "ui", text: "The Review panel header now shows the magnifying-glass icon, matching the Review button in the top bar (it used to show the history clock)." },
      { tag: "feature", text: "Diagnostics Window (Alt+Delete) — renamed, and now split into two tabs: System Telemetry (the event log) and Resources, a small htop-style view of FPS / main-thread load, JS memory, the WASM engine's memory, and what each subsystem is doing. Its backdrop is lighter now so your image stays visible behind it." },
      { tag: "infra", text: "Security hardening — the AI (Replicate) webhook now verifies its signature and only pulls results from trusted hosts, upload URLs require sign-in, and subscription records can only be written by the verified billing webhook." },
    ],
  },
  {
    version: "v0.9.16",
    date: "2026-06-18",
    headline: "Shape fill & gradients, sharper thumbnails, configurable stamps",
    entries: [
      { tag: "feature", text: "Shapes can now be filled — give any rectangle or circle a solid background color or a two-color linear gradient, with From/To swatches and a direction picker (→ ↓ ↘ ↙). The outline draws on top, and the fill follows the shape when you reselect, move, or resize it." },
      { tag: "rust", text: "Fill rendering lives entirely in Rust — a new fill_shape routine paints the solid color or per-pixel gradient under the stroke, threaded through the shape add/update/restore paths and the saved-edit format so fills round-trip through save and undo/redo." },
      { tag: "ui", text: "The live drag preview shows the fill and gradient as you draw (via an SVG gradient), and the Fill controls reuse the app's existing swatch grid and button groups so they match the rest of the Shapes panel." },
      { tag: "fix", text: "Reselecting a filled shape no longer swaps its fill — moving or resizing it keeps the color or gradient it was drawn with instead of picking up the panel's current setting." },
      { tag: "ui", text: "The Review button now uses a magnifying-glass icon instead of the history clock, so it no longer looks identical to the History section." },
      { tag: "rust", text: "Thumbnails are sharper and cleaner — downscaling now samples in linear light with premultiplied alpha, so midtones no longer darken and transparent edges no longer fringe with stray color." },
      { tag: "rust", text: "The red rubber-stamp tilt is now a parameter (still −5° by default) instead of a hard-coded constant, ready to be made adjustable." },
      { tag: "fix", text: "The crop-ratio helpers return a clear empty result on bad input instead of a silently-empty array, so a malformed call can't quietly produce a zero-size crop." },
    ],
  },
  {
    version: "v0.9.15",
    date: "2026-06-18",
    headline: "AI tools go live (Replicate) + Stripe billing",
    entries: [
      { tag: "feature", text: "Background Removal is live — one click runs rembg on Replicate and drops the cut-out straight back onto the canvas (paid tier)." },
      { tag: "feature", text: "Text Extract (OCR) — pull the text out of any image via Replicate OCR, shown in a copy-to-clipboard panel." },
      { tag: "feature", text: "Object Removal — brush over an object in a mask painter and LaMa inpainting erases it and fills the gap; your image and mask are uploaded together." },
      { tag: "infra", text: "AI pipeline: a Convex action dispatches each job to Replicate with a signed source frame and a completion webhook, pulls the result into Convex storage, and streams it back to the canvas. Text models persist their output as text." },
      { tag: "feature", text: "Stripe billing — a Settings gear next to your avatar opens a Plan & Billing popup with the $10/mo Pro plan. Upgrade runs Stripe Checkout; subscribers get the Stripe Customer Portal to manage or cancel." },
      { tag: "infra", text: "Billing backend: Checkout and Portal run through Convex actions, and a signature-verified Stripe webhook flips your account tier and records the subscription." },
      { tag: "fix", text: "Signing in now creates your account record — a new hook upserts the Convex user row once you are authenticated, so tier, subscription, and AI access finally have something to read." },
      { tag: "fix", text: "Oversized uploads can no longer crash the tab — images past ~100 MP are rejected with a toast before the full-resolution decode can blow past the WASM memory limit." },
      { tag: "perf", text: "The anonymous-edit cleanup job now uses an indexed range scan instead of a full table scan, so it keeps reclaiming abandoned storage as data grows." },
    ],
  },
  {
    version: "v0.9.14",
    date: "2026-06-18",
    headline: "Blank Canvas, gallery duplicate, hidden dev tools, faster uploads",
    entries: [
      { tag: "feature", text: "Blank Canvas — start from scratch with a Photoshop-style New Document panel that slides in over the upload actions. Set width × height (default 1500 × 1000), pick a page-size preset (FHD, Square, Story, 4×6, 5×7, 8×10), and choose a background: white, black, any hex color, or fully transparent." },
      { tag: "rust", text: "The blank canvas is generated entirely in Rust — a new blank_png fill-and-encode path produces the solid (or transparent) PNG with no browser <canvas> or toBlob round-trip, and the background color is parsed in Rust too." },
      { tag: "feature", text: "Duplicate photos — select one or more in the gallery and hit Duplicate; each copy lands right after its original and carries over its edits. Because originals are content-addressed, duplicating copies zero pixels." },
      { tag: "perf", text: "Uploads now decode once instead of twice — the gallery thumbnail is built from the already-decoded working image (downscaled in Rust) rather than decoding the source file a second time." },
      { tag: "feature", text: "Hidden Dev Tools — three clicks on a tiny unlabeled spot in the status bar unlock the diagnostics log and the tier/user selector (and list them in the shortcuts sheet), now reachable in production builds, not just dev." },
      { tag: "ui", text: "Shortcuts reshuffled — Tools is now Alt+T, the Review panel is Alt+R, and Rotate 90° is Alt+S. The Alt+/ reference and the top-bar tooltips were updated to match." },
      { tag: "fix", text: "Spacebar pan works again after clicking a tool — last release's keyboard-activation change let a mouse-focused button swallow Space; it now only defers Space to keyboard-focused (Tab) controls, so hold-Space-to-pan is back." },
      { tag: "ui", text: "Gallery counter reads cleaner — \"3 of 3 — 12 max\" normally and \"Selected: 2 of 3\" while selecting, with an (i) that explains the per-tier photo limits (logged out 12, logged in 24, paid 100)." },
      { tag: "fix", text: "Delete All dialog — the buttons now match the rest of the app, and the Cancel button's text no longer disappears on hover (a duplicated theme token was painting dark-on-dark for every outline button)." },
      { tag: "ui", text: "Upload dialog refresh — actions reordered (Browse / Paste, then Sample Images / Blank Canvas), the sign-in icon moved to the top-left corner, and the drag-and-drop area is now a dotted drop zone that highlights and nudges when you drag an image over it. \"Test Images\" is now \"Sample Images\", and the footer links out to the live site, GitHub, and Codeberg." },
      { tag: "ui", text: "The Auto-Compress progress toast finally spans the full width — its text and progress bar now fill the toast edge-to-edge instead of bunching up in the left third." },
      { tag: "ui", text: "The four panel toggles in the top bar are now properly centered on the bar, and the Review panel header matches the Toolbar and Gallery headers (icon + same type)." },
    ],
  },
  {
    version: "v0.9.13",
    date: "2026-06-17",
    headline: "Photoshop-style layers — per-layer tools, compositing, clipboard paste",
    entries: [
      { tag: "feature", text: "Layers are live. Add, duplicate, reorder, show/hide, set per-layer opacity, merge down, and flatten — every canvas tool (paint, clone stamp, blur, brightness/contrast, text, shapes, emoji, paste) now edits the active layer, and the canvas shows all visible layers composited bottom-to-top. v1 ships opacity + visibility (normal blending). Gated to logged-in / paid tiers." },
      { tag: "rust", text: "The WASM core is no longer a single pixel buffer — ImageHorseTool holds a Vec<Layer> stack plus an active-layer index, and each layer owns its own pixels and its own text/shape overlays. New layer API (add / duplicate / remove / set_active / move / merge_down / flatten_all / visibility / opacity / get_layers) plus a source-over compositor with a reused cache and a single-opaque-layer fast path. Export and thumbnails composite the whole stack, so the saved image always matches the screen." },
      { tag: "rust", text: "Undo/redo now snapshots the entire layer stack, so adding, deleting, reordering, and merging layers are all undoable alongside ordinary pixel edits. Jump-to-history became an undo/redo loop and the clone-stamp engine takes a pre-built snapshot." },
      { tag: "feature", text: "Paste an image straight from the clipboard (Ctrl/Cmd+V) into the active layer, centered, as one undoable step — guarded so it doesn't collide with the upload dialog's paste-as-new-photo." },
      { tag: "infra", text: "Persistence v5 — the IndexedDB save and the Convex binary archive now serialize the full layer stack (per layer: pixels, name, visibility, opacity, and its own text/shape overlays) plus the active layer id. Reopening a photo rebuilds the stack; v1–v4 archives still load and collapse to a single layer. (Undo history past a reload still restores as the flattened image — a follow-up.)" },
      { tag: "ui", text: "Layers panel in the Review sidebar — the old Coming Soon placeholder is now a working stack list (top→bottom) with a visibility eye, inline rename, reorder, duplicate, merge-down, delete, and a per-layer opacity slider. Tier-gated, with a lock state for the demo tier." },
      { tag: "ui", text: "New extra-small icon-button variant powers the dense layer-row controls — always-visible background, hover ring, light icon — while the eye keeps its own open/closed swap. Less variant sprawl, consistent feel." },
      { tag: "fix", text: "The layer-count badge showed the tier limit instead of the actual number of layers; it now shows the real count, with the limit in the tooltip." },
      { tag: "fix", text: "Keyboard accessibility — Tab to a button and press Space or Enter and it now activates. The global spacebar-pan handler was swallowing Space for any focused control; it now defers to buttons, links, and ARIA widgets." },
      { tag: "fix", text: "Editing a text box no longer shows a ghosted second copy underneath the editor — the baked tile is suppressed while the textarea overlay is open, mirroring how shapes already behave." },
      { tag: "fix", text: "Text rotation lands true. The editing overlay now rotates around the same pivot the Rust tile bakes to, and the baked tile's rotation direction was flipped to match the clockwise preview — a +90° rotate was previously coming out as −90°." },
      { tag: "ui", text: "The keyboard-shortcuts reference (Alt+/) now lays each section out in two columns, and lists Alt+Delete to toggle the Diagnostics Log." },
    ],
  },
  {
    version: "v0.9.12",
    date: "2026-06-16",
    headline: "Review panel, 360° bubble tails, dev tier switcher",
    entries: [
      { tag: "feature", text: "AI Tools: Background Removal is live. One click hands the canvas PNG to a real Convex → Replicate pipeline (rembg model), with a phase-state button (Uploading… / Removing background…) and a reactive Convex subscription on the job row. When the webhook completes, the result image streams back, decodes to RGBA, and replaces the working image — the photo is marked modified so the change persists. Gated to the Paid tier; non-Paid users see an inline Lock notice. Other AI models (OCR, 4× Upscale, Object Removal, Alt Text) remain Coming Soon placeholders awaiting the same plumbing." },
      { tag: "ui", text: "Auto Compress split into explicit Selected / All buttons. A centered ⚡ Auto Compress label sits over a two-button row — Selected Image (or Selected Images when more than one is checkbox-selected) and All Images — followed by an HR separator and then Apply Compression & Resize and Show A/B Compare. Selected scope compresses the checkbox multi-selection when one exists, otherwise just the active photo in the ring, so the button is always meaningful." },
      { tag: "feature", text: "New Pens tab in the Shapes tool — sits between Shapes and Arrows. Pins mode drops auto-numbered callout discs (1, 2, 3…) on click with a Pin Size slider; click an existing pin to move it. Freehand mode draws a thick, round-capped polyline pen stroke on drag with its own Stroke Width slider. Both share the color swatch." },
      { tag: "rust", text: "Pens are real Rust shapes — two new kinds (5 = pin, 6 = polyline) added to ShapeAnnotation, with add_pin_annotation / add_polyline_annotation APIs, render_pin (filled AA disc + centered ab_glyph number), drawing::draw_polyline (round-capped segment loop), and drawing::fill_circle. ShapeAnnotation gained number (pin label) and points (polyline vertices); get_shape_annotations JSON, PersistedShape, and the restore path round-trip both. Polyline hit-testing uses per-segment distance; pins reuse the padded-bbox path. The live freehand preview is drawn in JS during the drag and committed to Rust on mouseup." },
      { tag: "feature", text: "History panel rebuilt as a Review panel — one collapsible panel hosting three independent sections: History (undo timeline), Reselect (live text and shape annotations), and Layers (placeholder). Open any combination; the body splits evenly between open sections — 1 full, 2 halves, 3 thirds — each with its own scroll area and header." },
      { tag: "ui", text: "Shared ToggleButtonGroup component drives the top bar's Upload / Tools / Gallery / Review cluster and the Review panel's History / Reselect / Layers cluster. Multi-select (each button independent), compact icon mode, label-only mode for narrow panels, evenly-spread fill option." },
      { tag: "rust", text: "Speech-bubble tail is now a 360° angle, not five discrete directions. Drag the Tail Direction slider and the tail sweeps continuously around the bubble. Rust builds the tile with a uniform margin on all sides and projects a ray from the bubble center onto the rect edge to place the tail base; live preview uses identical math." },
      { tag: "ui", text: "Compress is the first tab in the Resize tool — the panel now opens on Compress (the more common starting point), and the toolbar tooltip reads Compress & Resize." },
      { tag: "ui", text: "Text panel's second tab renamed Background (was Text Background); the Background Color / Padding / etc. labels carry the rest of the context. Corner Radius simplified to three presets — Square / Rounded / Circle — so the bubble tail stays flush at any radius." },
      { tag: "infra", text: "Centralized tier config — new lib/tiers.ts is the one place per-tier capabilities live (gallery cap, storage quota, layers per image, AI runs per day), keyed by tier. Components read from TIERS[mode] instead of hardcoding numbers. Mirrors the public Pricing matrix." },
      { tag: "feature", text: "Dev tier switcher — Alt+L opens a small dialog to flip between No Login / Free / Paid tier modes for testing, shown only in dev builds." },
      { tag: "feature", text: "Gallery Unselect button — when one or more photos are selected, a new Unselect button appears in the gallery header alongside Export Selected, Delete Selected, and Delete All. One click clears every checkbox." },
      { tag: "fix", text: "Modified-dot race — clicking an unedited photo no longer briefly flashes the white modified-edit dot on it. The dot effect was attributing the outgoing photo's lingering undo count to the incoming selection; now it gates on the loading flag, which is set before any await." },
      { tag: "ui", text: "Crop tool spacing — the Transform heading sits tighter against the Flip H / Flip V / Rotate buttons, matching the rhythm Ratio uses for its ratio buttons in the same panel." },
      { tag: "rust", text: "drawing::rounded_rect_coverage, triangle_coverage, and blend_coverage — three public coverage helpers in src/drawing.rs that produce per-pixel α for AA rounded rects and triangles, with Porter-Duff source-over compositing. Foundation for further shape-edge AA work and the bubble-tail flushness fix." },
      { tag: "ui", text: "Trail page renamed Trail Log — the URL is /trail-log, the nav and footer labels and the page eyebrow all read Trail Log." },
    ],
  },
  {
    version: "v0.9.11",
    date: "2026-06-13",
    headline: "Shapes & arrows go live — reselect, move, resize, delete",
    entries: [
      { tag: "feature", text: "Every shape (rect, circle, hand-drawn circle, line) and both arrow styles now commit as a live ShapeAnnotation instead of rasterizing immediately — same non-destructive overlay treatment text already had. Click a committed shape to re-select it on the canvas; drag the body to move; drag corner squares to resize; drag endpoint circles to re-angle lines and arrows." },
      { tag: "feature", text: "Reselect panel — the right-side History panel grew a Reselect list of every live text and shape annotation. Click a row to jump the canvas selection to it; trash icon removes it. The old TextSettings Recent texts list moved here so all live overlays share one home." },
      { tag: "rust", text: "Eight new wasm-bindgen exports drive the shape system: add / update / remove / restore / hit-test / count / set_editing_shape / get_shape_annotations — the same shape as the text annotation surface." },
      { tag: "rust", text: "History snapshots now carry shape annotations alongside text annotations — undo/redo swap both lists in lockstep so reselect-and-edit is a normal undo entry." },
      { tag: "infra", text: "Persistence v4 — the IDB SavedEdit and the Convex binary archive both serialize the shape annotation vec; reopening a photo restores every live overlay. v1–v3 still decode for back-compat." },
      { tag: "fix", text: "Text rotate handle — the drag math used a stale center reference when the box was already rotated, drifting the angle on each adjustment. Smooth rotation now holds." },
      { tag: "rust", text: "Stamp dab f32 polish — extends the June hot-loop pass to the dab kernel's edge case, removing a residual f64 cast in the inner loop." },
    ],
  },
  {
    version: "v0.9.10",
    date: "2026-06-12",
    headline: "June optimization pass — faster Rust, smaller WASM, Squoosh-style resize, shape edit boxes",
    entries: [
      { tag: "perf", text: "WASM binary down 60% — 1.10 MB to 443 KB — by subsetting the embedded Liberation Sans fonts to Latin-1 + Extended-A, plus a sweep of Rust hot-loop optimizations (f32 math, opaque-source fast paths, cached blur kernels, VecDeque undo stack)." },
      { tag: "perf", text: "Zero-copy canvas painting — the display blit reads WASM linear memory directly instead of cloning the full pixel buffer every frame, eliminating ~1 GB/s of allocator churn during brush strokes." },
      { tag: "rust", text: "Three resampling filters join bilinear: Lanczos3 (default), Catmull-Rom, and Nearest — separable two-pass with minification-aware kernels, selectable from the new Method dropdown." },
      { tag: "feature", text: "Squoosh-style Resize panel — Scale % slider, Dimensions with aspect lock, then a Compress section grouping Method, Format (moved out of the top bar), and Quality." },
      { tag: "feature", text: "Apply Compression & Resize re-encodes at the chosen format and quality, swaps the stored file, and updates the status-bar size, dimensions, and gallery tooltip in place." },
      { tag: "feature", text: "PageSpeed Insights score (renamed from Lighthouse) now models Google's real image audits: next-gen format ratios (WebP/AVIF score higher) and an oversize penalty past 1920px." },
      { tag: "feature", text: "Shape & Arrow edit boxes — all four shapes and both arrow styles drop into a Figma-style overlay with resize squares, a move handle, and per-endpoint circles for lines/arrows. Commit still rasterizes in Rust, one history snapshot per shape." },
      { tag: "feature", text: "Export gating — single Export disabled until the active photo has edits; Export All needs two or more photos with at least one edited, each with a tooltip explaining why." },
      { tag: "fix", text: "A/B Compare overhauled — unlocks on any pending panel change, always compares against the immutable upload original, and the overlay now tracks zoom and pan transforms instead of drifting." },
      { tag: "fix", text: "Levels blur slider — JS was sending a 0–1 fraction into Rust's u32 intensity (truncated to 0 → invisible blur); now mapped to the 1–30 kernel range." },
      { tag: "fix", text: "Many small fixes — eyedropper added to the right-click menu, Delete-All canvas ghost cleared, sidebar tooltip copy refreshed, upload-dialog link styled as a LargeButton." },
      { tag: "ui", text: "Keyboard accessibility pass — focus-visible accent ring (was globally suppressed), tabbable gallery thumbs and history entries, upload dialog focuses Browse Files on open and closes on Escape." },
      { tag: "ui", text: "Architecture page returns — the full backend diagram (client → WASM → auth → API → storage/Convex/AI) rebuilt and re-linked in the nav and footer; pricing details stay on the Pricing section." },
      { tag: "ui", text: "GitHub and Codeberg buttons in the nav beside Beta Version — the source lives on both forges." },
      { tag: "infra", text: "UploadThing now also hosts the demo's Test Images set — the royalty-free photos behind the upload dialog's Test Images button." },
      { tag: "infra", text: "Dead code removed per fallow: five unused modules, stale exports, and the unused autoprefixer dependency." },
    ],
  },
  {
    version: "v0.9.9",
    date: "2026-06-12",
    headline: "Non-destructive text + speech bubbles + AI panel",
    entries: [
      { tag: "feature", text: "Live text annotations — text never commits to canvas pixels until export. Click an existing text on the canvas to re-open the input box with its content, font, color, and rotation; submit updates in place." },
      { tag: "feature", text: "Text Background tab — add a rounded rectangle behind any text, or wrap it in a speech bubble with a tail (5 directions). Background color, padding, corner radius, and opacity sliders." },
      { tag: "rust", text: "Eight new wasm-bindgen exports drive the annotation system: add / update / remove / hit-test / count / get-json / render-with / flatten — display always blits through render_with_annotations when count > 0." },
      { tag: "rust", text: "drawing::fill_rounded_rect — anti-aliased rounded fill via per-pixel distance test; drawing::fill_triangle_public renders speech-bubble tails. The whole bubble rotates together (not just the text)." },
      { tag: "ui", text: "Line-and-dot handles — stem + filled circle for both move (native cursor) and rotate (custom data-URI SVG cursor with stacked black-outer + white-inner strokes for visibility on any background)." },
      { tag: "ui", text: "Sticky text input — the editing box no longer closes when you click a color swatch or font dropdown. Document-level pointerdown listener only commits on clicks truly outside the editing surface." },
      { tag: "feature", text: "Text Extract removed and repositioned — Tesseract.js dependency dropped, Rust extract_region_png removed. The feature now lives in a new AI tool panel as a Coming Soon card alongside Background Removal, 4× Upscale, and Object Removal." },
      { tag: "ui", text: "Unified ColorSwatchGrid — Paint, Shapes, Arrows, and Text Background tabs all share the same palette and custom-colors list (localStorage-persisted via useUserColors, parsed by Rust parse_color)." },
      { tag: "infra", text: "Annotation persistence v2 — IDB SavedEdit gained an annotations field, and the Convex binary archive bumped to v2 with trailing JSON (v1 still decodes for back-compat)." },
      { tag: "feature", text: "Gallery multi-select — checkboxes appear on hover and stay visible once at least one is selected; a Delete N selected action surfaces in the gallery header." },
    ],
  },
  {
    version: "v0.9.8",
    date: "2026-06-12",
    headline: "Smart export, batch text, and a unified button system",
    entries: [
      { tag: "feature", text: "Smart Export All — each photo exports its processed result (edits, compression, or resize re-encoded at the chosen format + quality), or the untouched original when nothing changed." },
      { tag: "feature", text: "Batch Text is live — type once and stamp text onto every photo in the gallery; rendered in Rust with the embedded font, and the active photo stays undoable." },
      { tag: "feature", text: "Logo replace, not stack — re-applying the batch logo swaps the previous one instead of layering a second logo on top." },
      { tag: "feature", text: "Test Free Images — load a set of 12 royalty-free sample photos straight into the editor to try things out." },
      { tag: "feature", text: "Per-photo file size now shown in the status bar, beside the dimensions, and updates after Auto Compress." },
      { tag: "rust", text: "Byte-aware Lighthouse score — a Rust web-performance model (log-normal curve) powers the Resize panel's Web Performance Gain and Lighthouse readouts." },
      { tag: "rust", text: "Batch text and Export All compositing run through Rust (measure_text / commit_text and encode_png_pixels on a throwaway ImageHorseTool)." },
      { tag: "ui", text: "Unified button system — new LargeButton and TinyButton primitives give every action and icon button one consistent look (export, apply, compress, delete, close, user)." },
      { tag: "ui", text: "Status bar refresh — rotating shortcut hints with the active tool swapped in and Alt+/ pinned." },
      { tag: "ui", text: "Auto Compress progress now appears as a toast with a progress bar instead of an inline toolbar bar." },
      { tag: "ui", text: "Gallery polish — Delete All in the header, trash-can remove buttons, and a hover tooltip showing each photo's name, size, and dimensions." },
      { tag: "ui", text: "Responsive layout under 1000px — the top bar collapses to icons and the toolbar slims down with smaller tool icons." },
      { tag: "ui", text: "Clerk sign-in now uses a dark theme that matches the editor." },
    ],
  },
  {
    version: "v0.9.7",
    date: "2026-05-27",
    headline: "Batch Image Editor + grid mosaic",
    entries: [
      { tag: "feature", text: "Batch Image Editor — tool renamed from \"Images\"; real panel with Logo / Text tab toggle and a grid mosaic of the gallery." },
      { tag: "feature", text: "Bulk logo stamp — pick a PNG/JPG/WebP/SVG, choose corner + size + opacity + margin, apply to every photo in one pass. Active photo gets an undo entry; others persist directly to IDB." },
      { tag: "feature", text: "SVG logo support — rasterized via <img> + OffscreenCanvas with a 512×512 fallback when the SVG omits intrinsic dimensions." },
      { tag: "mock", text: "Batch Text overlay — mock UI in place (textarea, font, color, position, opacity); apply button shows a Coming Soon badge." },
      { tag: "feature", text: "Grid canvas mode — when Batch Image Editor is active, the canvas becomes a 5×3 mosaic; selected photo is a 2×2 hero tile, surrounded by up to 11 clickable thumbnails. Caps at 12 visible with a +N more badge." },
      { tag: "ui", text: "Selected indicator — orange ring + pill badge on the hero tile; placeholder overlay shows when no photo is loaded." },
      { tag: "fix", text: "Auto-select first photo — keeps the hero populated after session restore or photo deletion." },
      { tag: "fix", text: "Canvas survives container resize — flushToCanvas re-blits the WASM buffer via a ResizeObserver. Fixes the blank-hero bug when switching tools." },
      { tag: "rust", text: "composite_pixels — stateless RGBA alpha-compositing exposed as a free wasm-bindgen function." },
      { tag: "rust", text: "resize_pixels — stateless bilinear resize. Batch logo scaling moves from OffscreenCanvas to Rust." },
      { tag: "rust", text: "encode_png_pixels — stateless PNG encoding. Batched photo outputs skip canvas.convertToBlob entirely." },
      { tag: "ui", text: "Marketing link in upload dialog footer; darker .checkerboard-dark variant for the grid surround." },
    ],
  },
  {
    version: "v0.9.6",
    date: "2026-05-15",
    headline: "Image Horse rename + originals store",
    entries: [
      { tag: "feature", text: "App renamed Image Horse — was Clone Stamp App; WASM struct renamed CloneStampTool → ImageHorseTool." },
      { tag: "feature", text: "Content-addressed originals — SHA-256-keyed IndexedDB store; originals survive photo switching and page reload at full resolution." },
      { tag: "perf", text: "Working copies — uploads downscaled to ≤2048px long edge via createImageBitmap; 256px WebP thumbnails generated in parallel." },
      { tag: "fix", text: "CompareSlider alignment — overlay tracks the canvas bounding box via ResizeObserver; before/after layers share one coordinate space through zoom and pan." },
      { tag: "perf", text: "Compare URL on demand — originalUrl populated only when compare activates; revoked on cleanup." },
      { tag: "ui", text: "Apply Resize and Quality — button renamed; disabled until width, height, or quality actually changes." },
    ],
  },
  {
    version: "v0.9.5",
    date: "2026-05-14",
    headline: "Text rotation + Convex archive format",
    entries: [
      { tag: "feature", text: "Text rotate handle — SVG rotate circle above the text box; drag to rotate before committing." },
      { tag: "ui", text: "ColorSwatchGrid — shared color swatch grid used across brush, text, arrow, and shape settings." },
      { tag: "ui", text: "StatusBar auth mode — shows Demo or Signed In badge based on Clerk state." },
      { tag: "perf", text: "Binary archive format for Convex edit history — canvas + undo/redo stack serialized as a compact binary archive instead of per-snapshot file uploads." },
      { tag: "infra", text: "session_edits Convex table — 3-day expiry cron cleans up stale edits automatically." },
    ],
  },
  {
    version: "v0.9.4",
    date: "2026-05-13",
    headline: "Tabbed tool panels",
    entries: [
      { tag: "ui", text: "Stamp tool — 3-tab panel (Clone / Stamps / Emojis); emojis tab houses the full @emoji-mart picker." },
      { tag: "feature", text: "Emoji tool → Images — toolbar tool renamed (now Batch Image Editor in v0.9.7)." },
      { tag: "ui", text: "Shapes tool — Shapes / Arrows tab switcher; Arrows tab now shows full arrow settings." },
      { tag: "infra", text: "Dual persistence — useEditPersistence routes canvas saves to Convex file storage (signed in) or IndexedDB (anonymous); useRecentTexts mirrors the same pattern." },
    ],
  },
  {
    version: "v0.9.3",
    date: "2026-04-23",
    headline: "Color picker + font family",
    entries: [
      { tag: "feature", text: "Brush tool split into Paint / Blur Brush tabs; canvas mouse routing controlled by sub-mode." },
      { tag: "feature", text: "Effects tool — Levels (brightness/contrast) and Color Picker tabs." },
      { tag: "feature", text: "Color picker pixel magnifier — WASM get_pixel_region returns 11×11 RGBA grid; floating canvas magnifier follows the cursor." },
      { tag: "feature", text: "Font family selector — 12 browser-safe fonts; applied to the canvas text overlay, persisted in TextMemory so re-editing restores it." },
      { tag: "feature", text: "Export All shortcut — Alt + Shift + E triggers ZIP export of all photos." },
    ],
  },
  {
    version: "v0.9.2",
    date: "2026-04-22",
    headline: "Per-photo persistence + Netlify fix",
    entries: [
      { tag: "feature", text: "Per-photo edit persistence — full WASM canvas + undo/redo stack saved to IndexedDB (PNG-encoded per snapshot) when switching photos. Switching back restores the exact session." },
      { tag: "fix", text: "Clone stamp alpha compositing — Porter-Duff source-over; stroke_src_data frozen buffer prevents feedback artifacts." },
      { tag: "perf", text: "Paint dab compositing — squared-distance circle rejection replaces sqrt in the hot loop." },
      { tag: "fix", text: "Crop OOB clamp — boundary guard prevents out-of-bounds read on zero-area crops." },
      { tag: "fix", text: "Netlify build fix — removed --out-dir from wasm-pack; app/pkg is a symlink." },
      { tag: "fix", text: "Modified-photo dot — race condition fixed; dot only appears after actual brush/tool edits." },
    ],
  },
  {
    version: "v0.9.1",
    date: "2026-04-11",
    headline: "Convex schema + pan/zoom polish",
    entries: [
      { tag: "infra", text: "Convex DB + auth schema — userProfiles, projects, images, layers, annotations, history, ai_jobs, subscriptions tables defined." },
      { tag: "feature", text: "Spacebar pan — Photoshop-style hand tool; all tool handlers bypassed during pan." },
      { tag: "feature", text: "Alt+Scroll zoom — composes with pan offset; listener moved to window for reliable mounting." },
      { tag: "feature", text: "PgUp / PgDn — cycle through gallery photos." },
      { tag: "ui", text: "Blur Brush moved into the Effects panel alongside brightness + contrast." },
      { tag: "feature", text: "Crop SVG overlay — rule-of-thirds guides and 8 draggable resize handles." },
    ],
  },
  {
    version: "v0.5.0",
    date: "2026-03-20",
    headline: "Image Horse identity + Convex foundation + brightness in Rust",
    entries: [
      { tag: "ui", text: "App branded Image Horse — new horse logo SVG and product name across the editor and the README." },
      { tag: "infra", text: "Convex database integration begins — initial schema and auth wiring for projects, images, and user profiles." },
      { tag: "rust", text: "Brightness and contrast moved into Rust for instant, allocation-free adjustments." },
      { tag: "feature", text: "Red stamp tool — REJECTED / APPROVED / DRAFT / CONFIDENTIAL presets rendered as bordered, slightly-rotated labels." },
      { tag: "ui", text: "Gallery polish — photo strip with smooth loading effects and tighter thumbnail layout." },
    ],
  },
  {
    version: "v0.4.0",
    date: "2026-03-18",
    headline: "Rust migration of drawing tools",
    entries: [
      { tag: "rust", text: "Blur moved to Rust — Gaussian separable two-pass with brush-radius region masking." },
      { tag: "rust", text: "Arrows and shapes drawn entirely in WASM — anti-aliased lines, rendered arrowheads, rectangles and circles in pixel space." },
      { tag: "rust", text: "Paint and emoji tools composite through Rust pixel pipelines instead of canvas drawImage." },
      { tag: "rust", text: "Text rendering in Rust with the embedded Liberation Sans font — no browser font round-trip." },
      { tag: "rust", text: "Resize migrated to a Rust bilinear pass, replacing canvas-based scaling." },
      { tag: "infra", text: "Architecture.md added — documents the WASM + React + Convex layers and why one binary shares one pixel buffer." },
    ],
  },
  {
    version: "v0.3.0",
    date: "2026-03-16",
    headline: "Crop, resize, A/B compare arrive",
    entries: [
      { tag: "feature", text: "Crop tool with an interactive selection rectangle." },
      { tag: "feature", text: "Resize & Compress controls — first version of the panel with width / height / quality." },
      { tag: "feature", text: "A/B Resize Bar — Squoosh-style before/after divider lets you eyeball compression damage." },
      { tag: "ui", text: "Animations layered over panel transitions via Framer Motion springs." },
      { tag: "ui", text: "Styling polish across the editor — consistent spacing, hover states, and dark surface palette." },
    ],
  },
  {
    version: "v0.2.0",
    date: "2026-03-15",
    headline: "Layout merge + foundation cleanup",
    entries: [
      { tag: "infra", text: "Repo merge brings in the Yet Another Photo App layout — proper top bar, sidebar, status bar, and gallery placeholder." },
      { tag: "infra", text: ".gitignore added for node_modules and dist; package resolution errors resolved." },
      { tag: "ui", text: "First real multi-panel layout — the structure all later tools dock into." },
    ],
  },
  {
    version: "v0.1.0",
    date: "2026-02-25",
    headline: "Initial React conversion",
    entries: [
      { tag: "feature", text: "HTML / JS prototype converted to a React + Vite + TypeScript project — the scaffold the rest of the app grows on." },
      { tag: "ui", text: "Status bar added at the bottom of the editor — first version, before it learned to rotate shortcut hints." },
      { tag: "fix", text: "Zoom controls fixed and working through the new React layout." },
    ],
  },
];
