// Settings: the window itself, General, Appearance, Layers and Canvas,
// Rulers & Grids, Security, Sync.

export const settings = {
  "settings.general.history.title": "Undo history",
  "settings.general.history.body":
    "How many undo steps the editor keeps. Higher = more undo, but more memory. Applied to the WASM engine on Apply (trims immediately if lowered).",
  "settings.general.history.depth": "History depth",
  "settings.general.history.steps": " steps",
  "settings.general.review.title": "Review",
  "settings.general.review.body":
    "The sections the Review panel opens with, up to three. You can still add and close sections in the panel; this is only where it starts.",
  "settings.general.review.empty": "Drag a section here. Empty, Review opens with nothing.",
  // The badge field: pick some, put them in order (ui/badge-field).
  "badgeField.available": "Available",
  "badgeField.add": "Add {label}",
  "badgeField.added": "{label}, already added",
  "badgeField.remove": "Remove {label}",
  "badgeField.help": "Drag to reorder, or use the arrow keys. The first one is on top.",
  "badgeField.full": "{max} is the most: remove one to add another.",
  "badgeField.said.placed": "{label}, {place} of {total}",
  "badgeField.said.removed": "{label} removed",
  "settings.general.idle.title": "Idle screen",
  "settings.general.idle.body":
    "After this long with no activity, Image Horse dims to a “Continue” screen and pauses background work to save CPU. Your edits are kept.",
  "settings.general.idle.minutes": "{minutes} min",
  "settings.general.idle.never": "Never",
  "settings.general.return.title": "When you return",
  "settings.general.return.body":
    "After you close the tab and come back, reopen your last gallery right where you left off — or start with a clean upload. Either way your edits stay saved.",
  "settings.general.return.reopen": "Reopen last session",
  "settings.general.return.fresh": "Start fresh",
  "settings.general.language.title": "Language",
  "settings.general.language.body":
    "The language of the editor’s buttons and messages. Match browser follows this device’s own setting.",
  "settings.general.language.auto": "Match browser",
  "settings.general.language.beta":
    "Spanish and French are machine translations that no native speaker has checked yet. <contact>Send a correction</contact>",
  // The website's Contact page in this language.
  "settings.general.language.contactUrl": "https://imagehorse.app/contact",
  "settings.general.language.suggest": "Suggest a better word",
  "settings.general.install.title": "Install",
  "settings.general.install.body":
    "Put Image Horse on this computer as an app, with its own window and icon. It still needs a connection to start.",
  "settings.general.install.button": "Install Image Horse",

  // The Settings window. `tab.*` name the panes, in the rail and the page title.
  "settings.title": "Settings",
  "settings.sections": "Settings sections",
  "settings.tab.general": "General",
  "settings.tab.appearance": "Appearance",
  "settings.tab.canvas": "Layers and Canvas",
  "settings.tab.security": "Security",
  "settings.tab.sync": "Sync",
  "settings.tab.shared": "Shared",
  "settings.tab.export": "Import / Export",
  "settings.tab.plugins": "Plugins",
  "settings.tab.storage": "S3 / Image Hosting",
  "settings.tab.billing": "Plan & Billing",
  "settings.tab.aiusage": "AI Usage",
  "settings.tab.connections": "Connections",
  "settings.tab.beta": "Beta",
  "settings.tab.flags": "Feature Flags",
  "settings.tab.image": "Current Image",
  "settings.tab.superuser": "Super User",

  // The window's footer and its Restore question.
  "settings.restore.open": "Restore Settings",
  "settings.apply": "Apply",
  "settings.restore.title": "Restore settings?",
  "settings.restore.confirm": "Restore",
  "settings.cancel": "Cancel",
  "settings.restore.body":
    "This resets all your preferences to their defaults. Your images and edits aren't affected.",

  // The toast after Apply: a title, then one short line per change.
  "settings.applied": "Settings applied",
  "settings.changes.review": "Review → {sections}",
  "settings.changes.review.none": "Review → Nothing open",
  "settings.changes.language": "Language → {language}",
  "settings.changes.history": "Undo history → {steps}",
  "settings.changes.idle.never": "Idle screen → Never",
  "settings.changes.idle.minutes": "Idle screen → {minutes} min",
  "settings.changes.theme.system": "Theme → System",
  "settings.changes.theme.dark": "Theme → Dark mode",
  "settings.changes.theme.light": "Theme → Light mode",
  "settings.changes.rulers.on": "Rulers → On",
  "settings.changes.rulers.off": "Rulers → Off",
  "settings.changes.grid.on": "Grid → On",
  "settings.changes.grid.off": "Grid → Off",
  "settings.changes.gridLayout.square": "Grid layout → square",
  "settings.changes.gridLayout.golden": "Grid layout → golden",
  "settings.changes.gridLayout.grid": "Grid layout → grid",
  "settings.changes.motion.reduced": "Motion → Reduced",
  "settings.changes.motion.full": "Motion → Full",
  "settings.changes.import.canvas": "Canvas on import → Canvas + photo",
  "settings.changes.import.photo": "Canvas on import → Photo only",
  "settings.changes.canvasBorder": "Canvas border → {px} px",
  "settings.changes.backing.transparent": "Backing canvas → Transparent",
  "settings.changes.backing.solid": "Backing canvas → {hex}",

  // Plan & Billing.
  "settings.billing.loading": "Loading your plan…",
  "settings.billing.signIn": "Sign in to view and manage your plan.",
  "settings.billing.current": "Current plan",
  "settings.billing.price": "$10<unit>/mo</unit>",
  "settings.billing.pro.aiTools": "All AI tools — background removal, OCR, object removal",
  "settings.billing.pro.images": "100 images per session",
  "settings.billing.pro.layers": "Unlimited layers & projects",
  "settings.billing.pro.storage": "5 GB persistent storage",
  "settings.billing.pro.shareLinks": "Unlimited share links",
  "settings.billing.manage": "Manage subscription",
  "settings.billing.upgrade": "Upgrade to Pro",
  "settings.billing.cancels": "Your plan cancels at the end of the current period.",

  // Appearance. Also in the phone's Settings sheet.
  "settings.appearance.theme.title": "Theme",
  "settings.appearance.theme.body":
    "Match your system, or force dark / light. Applied on Apply & Save; “System” follows your OS setting and updates live.",
  "settings.appearance.theme.system": "System setting",
  "settings.appearance.theme.dark": "Dark mode",
  "settings.appearance.theme.light": "Light mode",
  "settings.appearance.motion.title": "Motion",
  "settings.appearance.motion.body":
    "Minimize animations — panel slides, fades and transitions — for a calmer, faster interface. Helpful if motion bothers you.",
  "settings.appearance.motion.full": "Animations",
  "settings.appearance.motion.reduced": "Reduce motion",

  // Layers and Canvas.
  "settings.canvas.import.title": "Importing: Canvas on every new image or background",
  "settings.canvas.import.body":
    "How a freshly-opened photo lands. “Canvas + photo” places the image on a slightly larger backing canvas as two layers (a Background and the Photo on top), Photoshop-style. “Photo only” keeps the classic single full-bleed layer at the exact photo size. Applies to new imports.",
  "settings.canvas.import.canvas": "Canvas + photo",
  "settings.canvas.photoOnly": "Photo only",
  "settings.canvas.border": "Canvas border",
  "settings.canvas.backing.title": "Backing canvas",
  "settings.canvas.backing.body":
    "The Background layer’s fill. “Transparent” shows the checkerboard through the border.",
  "settings.canvas.export.title": "Exporting: Export Canvas as a background (copy canvas to clipboard)",
  "settings.canvas.export.body":
    "The backing canvas above (“Canvas + photo”) is a compositional guide. “Photo only” — the default — leaves it out of downloads, shares, and copies, so an export is the photo at the photo’s own size. “Include canvas” bakes the full padded backing in instead. This applies to copying a selection as well as the whole canvas. JPEG has no transparency, so a transparent backing is left out of a JPEG either way — it would otherwise be written as a black border.",
  "settings.canvas.export.include": "Include canvas",

  // Rulers and Grid, in the Tools sidebar. `menu.*` are the same two switches in
  // the canvas right-click menu.
  "settings.rulers.title": "Rulers and Grid",
  "settings.rulers.info":
    "<b>Rulers</b> draws top and left rulers along the canvas; the tick labels track the zoom level. Inches and centimetres are derived at 96\u00a0DPI — a web image has no physical size of its own, so that is a fixed convention rather than a print measurement. <b>Grid</b> is a non-destructive overlay to guide composition and alignment. It is drawn over the canvas and never touches the image, so it is absent from every export.",
  "settings.rulers.rulers": "Rulers",
  "settings.rulers.grid": "Grid",
  "settings.rulers.menu.rulers.hide": "Hide rulers",
  "settings.rulers.menu.rulers.show": "Show rulers",
  "settings.rulers.menu.grid.hide": "Hide grid",
  "settings.rulers.menu.grid.show": "Show grid",
  "settings.rulers.units.title": "Units",
  "settings.rulers.units.px": "Pixels",
  "settings.rulers.units.in": "Inches",
  "settings.rulers.units.cm": "Cm",
  "settings.rulers.layout.title": "Layout",
  "settings.rulers.layout.info":
    "<b>Square</b> lays uniform squares at the spacing you set. <b>Golden</b> draws golden-ratio guides and takes no parameters. <b>Grid</b> divides the canvas into a fixed column × row split. Colour and opacity apply to all three.",
  "settings.rulers.layout.square": "Square",
  "settings.rulers.layout.golden": "Golden",
  "settings.rulers.layout.grid": "Grid",
  "settings.rulers.spacing": "Spacing",
  "settings.rulers.columns": "Columns",
  "settings.rulers.rows": "Rows",
  "settings.rulers.opacity": "Opacity",
  "settings.rulers.color": "Color",

  // Security: the online-features switch and what it covers.
  "settings.security.online.title": "Everything in your browser",
  "settings.security.online.body":
    "Off (the default): your photos stay in this tab. Editing and exporting run on your machine, and your photos and edits save in this browser. On adds the features that need a server. Settings sync and saved colors have their own rules, listed below. The New dialog has the same switch.",
  "settings.security.online.local": "In your browser",
  "settings.security.online.online": "Online features",
  "settings.security.online.locked":
    "Locked while the New dialog is writing an AI prompt — switching now would close that step and lose the prompt. Hit Back there first.",
  "settings.security.covers.title": 'What "on" turns on',
  "settings.security.covers.note":
    "Off, those are grayed out and nothing uploads. On-device tools like Magic Eraser work either way, and deleting something you already uploaded still works.",
  "settings.security.notCovered.title": "What it does not cover",

  // Security: voice commands.
  "settings.security.voice.title": "Voice commands",
  "settings.security.voice.body":
    "Press the mic, or Alt+M, and say a command. Commands are matched in this tab by fixed rules — no AI, whatever the switch above says. To turn speech into text, Chrome sends the audio of what you say to Google and Edge sends it to Microsoft; Safari can do it on your device or send it to Apple. Choose This device only below and, where the browser can do it, the audio goes nowhere. Your photos never leave the tab, and nothing goes to our server. Off hides the mic and turns Alt+M off, on this device.",
  "settings.security.voice.on": "On",
  "settings.security.voice.off": "Off",
  "settings.security.voice.where.title": "Use on this device only",
  "settings.security.voice.where.browser": "Browser's choice",
  "settings.security.voice.where.device": "This device only",
  "settings.security.voice.status.checking": "Asking your browser…",
  "settings.security.voice.status.downloading": "Downloading the English speech pack…",
  "settings.security.voice.status.failed":
    "Couldn't download the speech pack. Try again, or keep your browser's service.",
  "settings.security.voice.status.local": "In use: on this device. The audio goes nowhere.",
  "settings.security.voice.status.cannot": "This browser can't turn speech into text on the device.",
  "settings.security.voice.status.cloud":
    "In use: your browser's speech service. This device only asks your browser first, and downloads an English speech pack if it needs one.",

  // Security: export metadata.
  "settings.security.exif.title": "Export metadata (EXIF)",
  "settings.security.exif.body":
    "Keep your camera metadata — GPS, capture time, lens — embedded in exported JPEG / WebP files, or strip it for privacy before an image ever leaves the tab. Applies to Export, Export All, and Export Selected.",
  "settings.security.exif.keep": "Keep EXIF",
  "settings.security.exif.strip": "Strip EXIF",
  "settings.security.exif.scope.title": "Strip scope",
  "settings.security.exif.scope.body":
    '"All" removes EXIF, GPS, maker notes, and XMP/IPTC. "Location only" removes just GPS — camera, lens, and timestamp survive.',
  "settings.security.exif.scope.location": "Location only",
  "settings.security.exif.scope.all": "All metadata",

  // Sync. Also in the phone's Settings sheet.
  "settings.sync.title": "Sync",
  "settings.sync.body":
    "Settings, the panels you left open and the tool modes you were in, kept the same on every device you sign in on. Your photos are not included — they stay in this browser, on this device, as they always have.",
  "settings.sync.on": "Sync on",
  "settings.sync.off": "Sync off",
  "settings.sync.draft.on": "Press Apply to turn sync on.",
  "settings.sync.draft.off": "Press Apply to turn sync off.",
  "settings.sync.note":
    "Just this device — your other devices keep syncing. Off, nothing is fetched or sent, and tabs here still match each other. Turning it back on starts fresh: this device takes your account’s copy.",

  // Sync: the status line. `syncedAt` replaces `synced` once there is a time to show.
  "settings.sync.state.disabled.title": "Tabs only",
  "settings.sync.state.disabled.body":
    "This build has no cloud deployment configured, so your settings stay on this device. Every Image Horse tab here still shows the same thing.",
  "settings.sync.state.local.title": "This device only",
  "settings.sync.state.local.body":
    "Your settings are kept on this device and shared between its tabs. Sign in to have them follow you to your phone and your other computers.",
  "settings.sync.state.off.title": "Sync is off on this device",
  "settings.sync.state.off.body":
    "Nothing is fetched from your account or sent to it. Your settings stay here, and every Image Horse tab on this device still shows the same thing.",
  "settings.sync.state.connecting.title": "Connecting",
  "settings.sync.state.connecting.body": "Fetching what your other devices last saved.",
  "settings.sync.state.standby.title": "Syncing in another tab",
  "settings.sync.state.standby.body":
    "Image Horse is open in another tab here, and that tab sends and fetches for this device. This one follows along.",
  "settings.sync.state.syncing.title": "Syncing",
  "settings.sync.state.syncing.body": "Sending this device's changes.",
  "settings.sync.state.synced.title": "Up to date",
  "settings.sync.state.syncedAt.title": "Up to date · matched {time}",
  "settings.sync.state.synced.body":
    "Your settings, remembered panels and tool modes match on every device you are signed in on.",
  "settings.sync.state.error.title": "Could not reach the server",
  "settings.sync.state.error.body":
    "Nothing is lost. Your settings are saved on this device, and so is the list of changes still to send. It will keep trying.",
  "settings.sync.state.refused.title": "The server turned a change down",
  "settings.sync.state.refused.body":
    "Nothing is lost. Your settings are saved on this device. It will not keep retrying this one — it tries again the next time you change something.",
  "settings.sync.lastMatched.now": "Last matched just now.",
  "settings.sync.lastMatched.minutes": "Last matched {minutes}m ago.",
  "settings.sync.lastMatched.hours": "Last matched {hours}h ago.",
  "settings.sync.lastMatched.days": "Last matched {days}d ago.",

  // Sync: the buttons that send this device's settings, and forget the account's copy.
  "settings.sync.send.title": "Your account is empty",
  "settings.sync.send.body":
    "Nothing is sent until you change a setting. Send what this device has now, and your other signed-in devices take it.",
  "settings.sync.send.standby":
    "Another Image Horse tab on this device is the one that syncs, so a send from here would not be heard. Use here makes this tab the one that syncs, and the other tab pauses.",
  "settings.sync.send.action": "Send current settings",
  "settings.sync.send.busy": "Sending…",
  "settings.sync.send.here": "Use here",
  "settings.sync.forget.title": "Forget the synced copy",
  "settings.sync.forget.body":
    "Deletes the settings stored in your account. Every device keeps what it has, and nothing goes back up until you change something that syncs — a setting, the open panel, a tool mode or the command palette’s recent list — or press Send on a device where you are signed in.",
  "settings.sync.forget.busy": "Forgetting…",

  // The phone's Settings sheet.
  "settings.mobile.body":
    "Theme and motion, camera info on saved photos, and whether this device syncs with your account.",
  "settings.mobile.sync.on": "Sync is on for this device.",
  "settings.mobile.sync.off": "Sync is off for this device.",
  "settings.billing.signupOff": "Pro isn't open for signups yet.",
} as const;
