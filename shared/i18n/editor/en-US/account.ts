// Settings, the account and data panes: Shared, Export, Plugins, Connections, Beta, Feature flags, Current Image, Storage, AI Usage, Super User.

export const account = {
  // Plugins and Beta: the same pair of buttons.
  "account.switch.on": "On",
  "account.switch.off": "Off",

  // Shared: the pane.
  "account.shared.title": "Shared",
  "account.shared.body":
    "Every share link you have made, and how often each has been opened. A link can stop by itself after a number of views or on a date. Stopping keeps the image, so you can turn the link back on. Deleting does not.",
  "account.shared.connecting": "Connecting to your account…",
  "account.shared.signIn": "Sign in to see your share links.",
  "account.shared.loading": "Loading your share links",
  "account.shared.empty": "No share links yet. Export › Share link makes one and copies it.",
  "account.shared.total.links": { one: "{shown} link", other: "{shown} links" },
  "account.shared.total.views": { one: "{shown} view in all", other: "{shown} views in all" },
  "account.shared.total.mostOpened": "most opened: {name}",
  "account.shared.untitled": "Untitled",

  // Shared: one link.
  "account.shared.status.live": "Live",
  "account.shared.status.paused": "Paused",
  "account.shared.status.views": "Hit its view limit",
  "account.shared.status.expired": "Expired",
  "account.shared.link.noPreview": "Preview unavailable",
  "account.shared.link.noPreviewHint": "Preview unavailable. Open the shared link to try the image.",
  "account.shared.link.views": { one: "<b>{shown}</b> view", other: "<b>{shown}</b> views" },
  "account.shared.link.viewsOfMax": "<b>{shown}</b> of {max} views",
  "account.shared.link.openedNow": "last opened just now",
  "account.shared.link.openedMinutes": "last opened {minutes}m ago",
  "account.shared.link.openedHours": "last opened {hours}h ago",
  "account.shared.link.openedDays": "last opened {days}d ago",
  "account.shared.link.expired": "expired {date}",
  "account.shared.link.stops": "stops {date}",
  "account.shared.link.made": "made {date}",
  "account.shared.link.copy": "Copy link to {name}",
  "account.shared.link.resume": "Resume {name}",
  "account.shared.link.pause": "Pause {name}",
  "account.shared.link.limits": "Limits for {name}",
  "account.shared.link.delete": "Delete {name}",
  "account.shared.toast.copied": "Share link copied to clipboard",
  "account.shared.toast.resumed": "Link is live again",
  "account.shared.toast.paused": "Link paused",
  "account.shared.toast.limitsSaved": "Limits saved",
  "account.shared.toast.trashed": "Moved to the trash",
  "account.shared.toast.deleted": "Share link deleted",

  // Shared: a link's limits.
  "account.shared.limits.views": "Stop after views",
  "account.shared.limits.none": "No limit",
  "account.shared.limits.date": "Stop on",
  "account.shared.limits.save": "Save limits",
  "account.shared.limits.saving": "Saving…",
  "account.shared.limits.invalid": "The view limit has to be a whole number, 1 or more.",
  "account.shared.limits.hint": "Reaching either limit pauses the link. Raise it and the link works again.",

  // Shared: deleting a link.
  "account.shared.confirm.cancel": "Cancel",
  "account.shared.confirm.trashTitle": "Move this share link to the trash?",
  "account.shared.confirm.trashBody":
    "The link stops working for everyone right away. You can restore it from the Trash below until it is removed for good; until then it still counts toward your storage. Your own copy in the editor is not touched.",
  "account.shared.confirm.trash": "Move to trash",
  "account.shared.confirm.deleteTitle": "Delete this share link?",
  "account.shared.confirm.deleteBody":
    "The link stops working for everyone and the shared image is deleted. Your own copy in the editor is not touched. This cannot be undone.",
  "account.shared.confirm.delete": "Delete",

  // Shared: the trash under the list.
  "account.shared.trash.restored": "Share link restored",
  "account.shared.trash.emptied": "Trash emptied",

  // Import / Export: words several formats share.
  "account.export.importing": "Importing…",
  "account.export.exporting": "Exporting…",
  "account.export.importFormat": "Import {extension}",
  "account.export.exportFormat": "Export as {extension}",
  "account.export.retry": "Try again",

  // Import / Export: the .ihorse project.
  "account.export.project.title": "Image Horse Project (.ihorse)",
  "account.export.project.body":
    "Save your layers, masks, text and shapes so you can continue editing on another device. Hidden layers and anything a mask hides are saved too, so anyone you send the file to can see them.",
  "account.export.project.save": "Save project",
  "account.export.project.saving": "Saving…",
  "account.export.project.open": "Open project",
  "account.export.project.opening": "Opening…",
  "account.export.project.sample": "Explore a sample project",
  "account.export.project.sampleLoading": "Loading…",
  "account.export.project.sampleFailed": "Couldn't load the sample project.",
  "account.export.project.opened": {
    one: "Opened as a new photo · {count} layer",
    other: "Opened as a new photo · {count} layers",
  },
  "account.export.project.failed": "Couldn't open that project. {reason}",
  "account.export.project.failedBusy":
    "Couldn't open that project. Another photo was loading at the same time.",
  "account.export.project.timedOut": "Opening timed out. A pending open may still finish.",

  // Import / Export: OpenRaster.
  "account.export.import.title": "Import",
  "account.export.import.body":
    "Open an OpenRaster (.ora) project as a new photo, with its full layer stack restored. Your currently open photo is untouched.",
  "account.export.import.done": {
    one: "Imported as a new photo · {count} layer",
    other: "Imported as a new photo · {count} layers",
  },
  "account.export.import.failed": "Couldn't import that .ora file. {reason}",
  "account.export.import.failedBusy":
    "Couldn't import that .ora file. Another photo was loading at the same time.",
  "account.export.import.timedOut": "Importing timed out. A pending import may still finish.",
  "account.export.export.title": "Export",
  "account.export.export.body":
    "Export the full project — every layer, with its mask and Color Overlay — to OpenRaster (.ora), an open, layered format that opens in Krita, GIMP, and other editors. Text and shapes become pixels in the file and stay editable here.",

  // Import / Export: Photoshop.
  "account.export.psd.body":
    "Open a PSD as a new photo with its layers, or export every layer as a PSD. Groups, masks and blend modes come in flattened to plain layers, and live text and shapes are exported as pixels.",
  "account.export.psd.file": "Import .psd file",

  // Import / Export: formats that plugins add.
  "account.export.more.title": "More formats",
  "account.export.more.body":
    "Other layered formats come as plugins. Add one in Settings → Plugins and its Import and Export buttons appear here.",
  "account.export.more.open": "Open Plugins",
  "account.export.plugin.title": "{format} ({plugin} plugin)",
  "account.export.plugin.body":
    "{description} Open one as a new photo with its layers, or export the full project — every layer — as {extension}.",
  "account.export.plugin.imported": "Imported {extension} as a new photo",
  "account.export.plugin.restored": { one: "Restored {count} layer.", other: "Restored {count} layers." },
  "account.export.plugin.failed": "Couldn't import that {extension} file.",

  // Plugins: the pane.
  "account.plugins.title": "Plugins",
  "account.plugins.body":
    "Extra features that come from outside Image Horse and stay off until you turn them on. A plugin is kept on this device only, is never sent anywhere, and is never fetched unless you add it. Your pixels still never leave the browser.",
  "account.plugins.allow.title": "Allow plugins",
  "account.plugins.allow.body":
    "The master switch. While it is off, no plugin is active whatever its own switch says, and nothing a plugin adds shows up anywhere.",

  // Plugins: adding one.
  "account.plugins.add.title": "Add a plugin",
  "account.plugins.add.body":
    "A plugin is one JavaScript file from its own project — the Photoshop PSD plugin, for one. Download the file from that project and add it here, or paste the link to it. It is kept in this browser and runs with the same access as the app, so add only plugins you trust.",
  "account.plugins.add.file": "Add from file",
  "account.plugins.add.adding": "Adding…",
  "account.plugins.add.fileInput": "Plugin file",
  "account.plugins.add.linkLabel": "Or add from a link",
  "account.plugins.add.link": "Add from link",
  "account.plugins.add.done": "Added {name} v{version}",
  "account.plugins.add.doneBody": "It adds {formats}. Turn on Allow plugins above if it is off.",
  "account.plugins.add.tooLarge": "That file is too large to be a plugin (over 4 MB).",
  "account.plugins.add.failed": "Couldn't add that plugin.",

  // Plugins: the ones on this device.
  "account.plugins.yours.title": "Your plugins",
  "account.plugins.yours.empty": "Nothing added yet. A plugin you add appears here with its own switch.",
  "account.plugins.yours.allowed":
    "A format plugin adds its file type to the Download dialog and to Settings → Import / Export.",
  "account.plugins.yours.blocked": "Turn on Allow plugins above to use any of these.",
  "account.plugins.row.format": "Import and export {extension}",
  "account.plugins.row.adds": "Adds: {formats}",
  "account.plugins.row.fromLink": "added from <url>{url}</url>",
  "account.plugins.row.fromFile": "added from a file",
  "account.plugins.row.homepage": "homepage",
  "account.plugins.row.remove": "Remove",
  "account.plugins.row.removeNamed": "Remove {name}",
  "account.plugins.row.removed": "Removed {name}",
  "account.plugins.row.removeFailed": "Couldn't remove that plugin.",
  "account.plugins.note":
    "Removing a plugin deletes its file from this browser. Adding a newer file with the same plugin id replaces the old one. See docs/08-Plugins.md for how a plugin is written.",

  // Connections: signing in.
  "account.connections.checking": "Checking sign-in…",
  "account.connections.signIn": "Sign in to connect an AI app",

  // Connections: the switch.
  "account.connections.title": "Connect an AI app · Beta",
  "account.connections.body": "Let Claude, Cursor and other AI apps work with your Image Horse account.",
  "account.connections.switch.label": "Let AI apps use my account",
  "account.connections.switch.offline":
    "This browser is on Everything in your browser. Turn on online features in Security first.",
  "account.connections.switch.wentOff": "This went off when a device switched to Everything in your browser.",
  "account.connections.switch.hint":
    "Turning this off cuts access right away, even if an app still holds a token.",
  "account.connections.switch.otherDevices":
    "Switching a device to Everything in your browser also turns this off, as long as that device has a connection when you do it.",
  "account.connections.switch.failed": "Couldn't change that. Please try again.",

  // Connections: the address and what it allows.
  "account.connections.url.title": "Connection URL",
  "account.connections.url.copy": "Copy URL",
  "account.connections.url.copied": "URL copied",
  "account.connections.url.none": "Not switched on yet.",
  "account.connections.url.claude": "Claude: add a custom connector with this URL, then sign in.",
  "account.connections.url.cursor":
    "Cursor: add a remote MCP server with this URL in Tools & MCP, then sign in.",
  "account.connections.copyFailed": "Couldn't copy. Select and copy the text.",
  "account.connections.can.title": "What an AI app can do",
  "account.connections.can.body":
    "See your usage, shares, palette, recent text styles, export recipes, backup totals and Transfer inbox. Manage your shares and palette, save recipes, and send an image to your inbox. Deleting a share moves it to the trash.",
  "account.connections.can.limits":
    "Your gallery photos stay in your browser. AI apps can't open them, run AI jobs, change billing or delete backups, and can't reach anyone else's account.",
  "account.connections.prompts.title": "Try after connecting",
  "account.connections.prompts.account": "What's in my Image Horse account?",
  "account.connections.prompts.palette": "Add #1f6feb to my palette",
  "account.connections.prompts.send": "Send this picture to Image Horse",
  "account.connections.prompts.copy": "Copy prompt",
  "account.connections.prompts.copied": "Prompt copied",

  // Connections: recent activity.
  "account.connections.activity.title": "Recent activity",
  "account.connections.activity.loading": "Loading activity…",
  "account.connections.activity.empty": "No AI app has used your account yet.",
  "account.connections.activity.app": "App",
  "account.connections.activity.tool": "Tool",
  "account.connections.activity.time": "Time",
  "account.connections.activity.result": "Result",
  "account.connections.activity.ok": "OK",
  "account.connections.activity.error": "Error",

  // Beta.
  "account.beta.title": "Beta features",
  "account.beta.body":
    "Unfinished work you can switch on for this device, before it is on for everyone. Each one is off until you turn it on, and turning one on changes nothing for anybody else — these choices are kept in this browser and are never sent anywhere. Expect rough edges: a beta feature can change or disappear between releases.",
  "account.beta.empty": "Nothing in beta right now. When something is, it shows up here.",
  "account.beta.reload": "Reload the page after changing this — it is read when the app starts.",
  "account.beta.invite.copy": "Copy invite link",
  "account.beta.invite.copied": "Invite link copied",
  "account.beta.invite.toast": "Invite link copied — it turns on {feature}",
  "account.beta.voice.title": "Voice commands",
  "account.beta.voice.body":
    "Say a command, or type it. On by default; its switch, and where your speech is turned into text, are in Security.",
  "account.beta.voice.open": "Open Voice settings",
  "account.beta.note":
    "An invite link turns one feature on for whoever opens it, on the device they open it with. Someone who wants out can use Off above, or open the app with <code>?beta=none</code>, which clears all of them.",

  // Feature flags.
  "account.flags.column.flag": "Feature flag",
  "account.flags.column.change": "Change",
  "account.flags.on": "ON",
  "account.flags.off": "OFF",
  "account.flags.overridden": "OVERRIDDEN",
  "account.flags.defaultOn": 'default ON, "0" kills',
  "account.flags.defaultOff": 'default OFF, "1" enables',
  "account.flags.unset": "unset",
  "account.flags.stored": 'stored "{value}"',
  "account.flags.reset": "Reset to default",
  "account.flags.disable": "Disable",
  "account.flags.enable": "Enable",
  "account.flags.gpu.probing": "<b>WebGPU on this machine: </b>probing…",
  "account.flags.gpu.available":
    "<b>WebGPU on this machine: </b>available — {adapter} · max texture {texture} · max workgroup X {workgroup}",
  "account.flags.gpu.unavailable": "<b>WebGPU on this machine: </b>unavailable — {reason}",
  "account.flags.gpu.note":
    "This is hardware, not a setting. The flag above only decides whether the app uses it.",
  "account.flags.someOverridden":
    "One or more flags are overridden for this browser profile — reload to apply, and remember they persist until reset.",
  "account.flags.allDefault": "All flags at their shipped defaults.",
  "account.flags.reload": "Changes need a reload: these are read at module init, not per frame.",

  // Current Image: the hashes.
  "account.image.none": "No image selected.",
  "account.image.copy": "Copy",
  "account.image.recompute": "Recompute",
  "account.image.computing": "computing…",
  "account.image.canvasHash.title": "Current canvas SHA-256",
  "account.image.canvasHash.body": "hash of the live pixels — changes with every edit",
  "account.image.originalHash.title": "Original SHA-256",
  "account.image.originalHash.body": "content key of the untouched upload (IndexedDB)",

  // Current Image: the file.
  "account.image.name": "Name",
  "account.image.mimeType": "MIME type",
  "account.image.photoKey": "Photo key",
  "account.image.originalSize": "Original size",
  "account.image.currentSize": "Current size",
  "account.image.originalBytes": "Original bytes",
  "account.image.currentBytes": "Current bytes",
  "account.image.canvasBytes": "Canvas PNG bytes",

  // Current Image: what the camera wrote.
  "account.image.exif.title": "Capture metadata (EXIF)",
  "account.image.exif.none": "No EXIF metadata in the original.",
  "account.image.exif.noneInFormat": "No EXIF metadata in the original ({mimeType} carries none).",
  "account.image.exif.camera": "Camera",
  "account.image.exif.lens": "Lens",
  "account.image.exif.taken": "Taken",
  "account.image.exif.exposure": "Exposure",
  "account.image.exif.orientation": "Orientation",
  "account.image.exif.software": "Software",
  "account.image.exif.noGps": "none",
  "account.image.exif.gpsWarning":
    "Location is embedded. Strip it (or just the GPS) on export via Settings → Security.",

  // Current Image: the edits.
  "account.image.undoSteps": "Undo steps",
  "account.image.redoSteps": "Redo steps",
  "account.image.modified": "Modified",
  "account.image.modifiedYes": "yes — pending sync",
  "account.image.modifiedNo": "no",
  "account.image.archive":
    "The full edit archive (canvas + undo/redo + layers + overlays) is uploaded to Convex storage keyed by the photo key; originals are content-addressed by SHA-256. The canvas hash above fingerprints the current pixels inside that archive.",

  // Storage.
  "account.storage.title": "S3 / Image Hosting",
  "account.storage.body":
    "Connect where your original full-res uploads are stored. Pro only — Free and demo keep originals on-device.",
  "account.storage.loading": "Loading your plan…",
  "account.storage.signIn":
    "Sign in with a Pro account to connect cloud storage for your original uploads.",
  "account.storage.pro.title": "Pro feature",
  "account.storage.pro.body":
    "Connecting cloud storage for original, full-res uploads is part of Pro. On the Free plan your edits sync, but originals stay on your device. Upgrade from <b>Plan & Billing</b> to connect a provider.",
  "account.storage.provider.s3": "Your AWS bucket — your bytes never touch our infra.",
  "account.storage.provider.uploadthing": "Managed hosting — zero setup, 5 GB included.",
  "account.storage.provider.r2": "S3-compatible storage with zero egress fees.",
  "account.storage.connect": "Connect",
  "account.storage.comingSoon": "Coming soon",
  "account.storage.note":
    "Connections are coming soon — once the upload pipeline lands, connecting a provider here will store every original you upload to your chosen host.",

  // AI Usage.
  "account.usage.title": "AI Usage",
  "account.usage.body":
    "Replicate-backed jobs — background removal, object removal and reading text out of an image. Everything else in the editor runs on your machine and is never counted here.",
  "account.usage.loading": "Loading your usage…",
  "account.usage.signIn":
    "Sign in to see your usage. The AI passes need an account because they run on someone else's hardware and cost money per run; every other tool works signed out.",
  "account.usage.notIncluded":
    "Your plan does not include AI passes. Upgrading adds background removal, object removal and text extraction.",
  "account.usage.limits.title": "Usage limits",
  "account.usage.limits.info":
    "Two windows: a daily cap so one day cannot empty the month, and a monthly cap that bounds what the plan costs to run.",
  "account.usage.limits.note": "Whichever limit you reach first is the one that applies.",
  "account.usage.today": "Today",
  "account.usage.month": "This month",
  // {time} is one of the four under it.
  "account.usage.resets": "resets in {time}",
  "account.usage.spent": "Spent. New passes resume in {time}.",
  "account.usage.time.underMinute": "under a minute",
  "account.usage.time.minutes": "{minutes}m",
  "account.usage.time.hours": "{hours}h {minutes}m",
  "account.usage.time.days": "{days}d {hours}h",

  // Super User.
  "account.superUser.title": "Super User",
  "account.superUser.body":
    "Look at the app as another kind of account. This changes what YOU see, on this device, and nothing else: your account, your files and what the server allows are untouched. Use <b>Apply</b> in the footer to change the real tier on your account, or <b>Restore Settings</b> to stop previewing.",
  "account.superUser.tier.demo": "No Login",
  "account.superUser.tier.loggedIn": "Logged In",
  "account.superUser.tier.paid": "Paid",
  "account.superUser.why":
    "You can look down the ladder, never up — a preview you are not entitled to would show buttons the server refuses.",
  "account.superUser.gets.gallery": "Gallery / session",
  "account.superUser.gets.images": { one: "{count} image", other: "{count} images" },
  "account.superUser.gets.storage": "File storage",
  "account.superUser.gets.layers": "Layers / image",
  "account.superUser.gets.ai": "Replicate AI",
  "account.superUser.gets.yes": "yes",
  "account.superUser.testUsername": "Test username",
  "account.superUser.testPassword": "Test password",

  // Shared: the trash view itself.
  "account.trash.title": "Trash",
  "account.trash.empty": "Empty trash",
  "account.trash.none": "Trash is empty.",
  "account.trash.list": "Items in the trash",
  "account.trash.restore": "Restore",
  "account.trash.restoreItem": "Restore {name}",
  "account.trash.delete": "Delete now",
  "account.trash.deleteItem": "Delete {name} now",
  "account.trash.confirm.title": "Empty the trash?",
  "account.trash.confirm.body": {
    one: "{count} item, {size}, removed for good. This cannot be undone.",
    other: "{count} items, {size}, removed for good. This cannot be undone.",
  },
} as const;
