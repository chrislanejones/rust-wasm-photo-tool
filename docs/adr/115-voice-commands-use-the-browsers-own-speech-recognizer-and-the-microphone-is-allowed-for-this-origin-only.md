# ADR-115: Voice commands use the browser's own speech recognizer; the microphone is allowed for this origin only
Date: 2026-12-04   Status: **Accepted** 2026-12-17, Chris (shipped v9.91; drafted on `feat/voice-adr-privacy`, stacked on `claude/sweet-mayer-e3d3i7`, ticket #248)   Relates to: ADR-048 (security headers), ADR-105 (pairing, the last header-adjacent online feature)

## Context

`claude/sweet-mayer-e3d3i7` (#248) adds voice commands: click the mic in the
top bar or master bar (or press Alt+M), say a command, and it runs. To work at
all it changes a security header that ADR-048 set on purpose:

```
Permissions-Policy: camera=(), microphone=(),     geolocation=(), interest-cohort=()   ← ADR-048, master
Permissions-Policy: camera=(), microphone=(self), geolocation=(), interest-cohort=()   ← #248
```

With `microphone=()` the browser refuses every microphone request before it
asks the user, so the feature cannot exist without this change. ADR-048 turned
the microphone off as part of "four headers that cannot break a working page".
Turning it back on is a decision, and it needs one on record.

The feature also sends something out of the tab that nothing else in the editor
sends: **audio**. Speech-to-text is done by the browser, and in Chrome and Edge
the browser does it by sending the audio to its maker's speech service. The
editor's privacy story so far is "your photos stay in the tab"; audio is new.

Facts about the branch as built (`f87891b`), checked in the code:

| | |
|---|---|
| Recognizer | `window.SpeechRecognition ?? window.webkitSpeechRecognition` (`features/voice/speech.ts`). One phrase, then stop (`continuous = false`), English only (`recognitionLang`) |
| Where the audio goes | Chrome: Google. Edge: Microsoft. Safari: Apple (on-device or Apple's servers, per the OS). **Firefox ships no recognizer**: the mic shows as unsupported and never asks for the microphone |
| What we receive | nothing. There is no server of ours in the path, no account, no credits, no AI model of ours. The browser hands back text |
| The level meter | a second `getUserMedia({ audio: true })` after the recognizer has started, read by a Web Audio `AnalyserNode` to move five bars. It stays in the tab and is dropped when listening stops |
| Matching | `matchVoiceCommand.ts`: lowercase, strip punctuation and filler, look the phrase up in a fixed starter table, then in the command palette's own registry (labels, the part after "›", keywords). **No AI** |
| Two matches | not a match. A word that names two different commands ("theme") does nothing and says "Didn't match a command" |
| What runs | the palette command's own `run()`, or a fixed action through the palette's action bridge or the UI store. **Immediately, no confirm** |
| Disclosure | a one-time toast on the first press: "Voice uses your browser's speech service … your photos never leave the tab" |
| Off switch | none |
| Network registry | `shared/networkPaths.ts` ("every path by which something of yours reaches a server") has **no voice entry**, so Settings › Security and the privacy policy do not list it |

## Decision

**Voice commands use the browser's own speech recognizer, and nothing else.
The microphone is allowed for this origin only: `microphone=(self)`. Camera
and geolocation stay `()`.**

1. **The header.** `Permissions-Policy: camera=(), microphone=(self),
   geolocation=(), interest-cohort=()`. `self` means the editor's own
   origin, and that includes a same-origin iframe. A cross-origin iframe or
   any other origin is not on the list and cannot use the microphone. A test
   pins all three values (`app/src/lib/permissionsPolicy.test.ts`), so
   widening camera or geolocation, or widening the microphone past `self`,
   fails CI.
2. **What leaves the tab.** Only the audio of the spoken command, from the
   moment the mic is pressed until the phrase ends, and only to the
   browser's maker (Google, Microsoft or Apple), because that is how the
   browser turns speech into text. **Photos never leave the tab** for voice.
   Nothing is sent to a server of ours, and no AI of ours is involved. The
   level meter's audio never leaves the tab.
3. **No AI, no server of ours.** Matching is word lookup against the command
   palette's registry plus a fixed starter table. If the recognizer, or the
   matcher, ever needs a model or a server, that is a new ADR, not an edit
   to this one.
4. **Only the palette, and never a guess.** Voice can run only what the
   command palette can run (plus zoom and showing a panel, which the palette
   reaches as toggles). Two candidate commands, or none, means nothing runs.
   **Amended 2026-12-24:** voice may run canvas edits as well as palette
   commands. "and" joins commands only when every part is a canvas edit;
   anything else that's joined matches nothing. A delete always asks first,
   and "again" never repeats one. What it answers to is in
   [19 Voice commands](../19-Voice-Commands.md).
   **Amended 2026-12-30 (Chris):** Export may be the last part of a joined
   command ("crop to a square and export as WebP"). It only opens the Export
   window; nothing downloads by voice.
   *As built on 12-24, one gap, open for Chris:* "delete everything", "delete
   all the …" and "delete this layer" ask; one shape or text ("delete it",
   "delete the circle") goes at once, and Undo brings it back.
   **Amended 2026-12-28** (Chris, ADR checklist 2026-12-28, `d24b-voicelang`:
   "Build it next, as Beta"): voice will hear Spanish and French as well as
   English, as a Beta (#249), following the interface language. English
   commands keep working in every language, and everything else here stays.
5. **A destructive command asks first.** `PaletteCommand.destructive` marks a
   command that deletes or replaces work without a normal undo. Said by
   voice, such a command does not run; the bubble asks "Say yes or press
   Enter", and "yes"/Enter runs it once, "no"/Escape (or anything else, or
   8 s of nothing) cancels. Everything else still runs at once. **Today no
   palette command is destructive** (the audit is below), so this changes
   nothing a user can see yet; it is there so the first destructive command
   cannot be voiced without a confirm. A registry test makes every palette
   command declare which side it is on.
6. **Off switch: Settings › Security › Voice commands, default On.** Off hides
   the mic in both bars, unbinds Alt+M, and never constructs the recognizer.
   The choice is per device (`localStorage` key `image-horse-voice-commands`,
   written only when switched off), like the online-features switch: agreeing
   to send audio to a browser's maker is something you do on each device. It
   is **not** a synced preference, so there is no prefs format bump and no
   saved-format change.
7. **The network registry lists it.** `shared/networkPaths.ts` gains
   `voice_commands`, gate `own-toggle`, toggle "Settings › Security › Voice
   commands". Security's "What it does not cover" list shows it, and the
   registry's disclosure test makes the privacy policy name it.
8. **Firefox is unsupported**, and says so: the mic is muted with a tooltip
   that explains why, and clicking it explains again. It never asks for the
   microphone.

### Why default On

Nothing is sent until the user presses the mic, which is an explicit act each
time, and the first press says where the audio goes before anything is heard.
An Off default would hide a feature behind a setting that a first-time user
has no reason to open, for no privacy gain over "press to talk". The
online-features switch is Off by default because the features behind it send
**photos**; voice never does. **Open for Chris** below.

### The destructive audit (12-04, every static palette id)

| Command | Destructive? | Why |
|---|---|---|
| `group.*`, `sub.*` (every tool) | no | opens a tool or panel; the tool's own controls do the work |
| `settings.*` (open, security, sync, shared, beta, plugins) | no | opens a Settings tab |
| `settings.toggle-rulers`, `settings.toggle-grid`, `settings.theme-*` | no | a view preference; say it again to undo |
| `action.new` | no | opens the New dialog |
| `action.export` | no | opens the Export dialog; nothing is written until you press its button |
| `action.undo`, `action.redo` | no | each is the other's undo |
| `action.toggle-tools/gallery/history` | no | a panel |
| `action.copy-link` | no | copies the current route to the clipboard; nothing is uploaded |
| `action.goto`, `action.shortcuts`, `action.current-image` | no | navigation / a dialog |

The plan asked to confirm "delete a layer, clear, revert, delete a photo".
**None of those is a palette command today**, so voice cannot reach them. When
one is added to the palette it must set `destructive: true`; the registry test
fails until it declares one way or the other.

## Alternatives considered

- **Keep `microphone=()` and drop the feature.** Rejected: it is the only way
  to keep the header and the feature cannot work without it.
- **`microphone=*` or a named third-party origin.** Rejected: nothing outside
  the editor's own pages needs the microphone. The recognizer runs inside the
  browser, not in an iframe.
- **A cloud speech API of ours (or an AI model) for better accuracy.**
  Rejected for this ADR: it would put our server and a vendor contract in the
  audio path, need a key, cost per request, and fall under the online-features
  switch. The browser's recognizer is free, needs no account, and is the only
  option that keeps "nothing of yours reaches our servers" true.
- **On-device recognition only** (Chrome's `processLocally`, a WASM model).
  Not available across Chrome, Edge and Safari today; a bundled model is tens
  of megabytes. Worth revisiting when the browsers ship it: it would remove
  the audio-leaves-the-tab cost entirely, and this ADR's header decision would
  not change.
- **Put voice behind the online-features switch.** Rejected for now (the
  switch's promise is about photos and our server, and voice sends neither),
  but it is the obvious stricter option. **Open for Chris.**
- **Confirm every voice command.** Rejected: "zoom in" with a confirm is two
  utterances for nothing. Confirm only what cannot be undone normally.
- **A synced preference** for the switch. Rejected: a prefs format bump, and
  consent to send audio should be per device.

## Pre-mortem (mandatory)

It is six months from now and this decision caused an incident.

1. **"I said 'delete' and it deleted."** Someone adds "Delete Layer" or
   "Delete Photo" to the palette and voice runs it on a mis-hearing.
   *Mitigation:* the palette registry test fails until the new command
   declares `destructive`; a destructive command asks before running. The
   matcher still never guesses between two commands.
2. **A privacy complaint: "it was listening."** The recognizer runs only
   between a press and the end of one phrase (`continuous = false`), the mic
   button shows the listening state, and the browser's own recording
   indicator is on. Off in Settings removes the button and never constructs
   the recognizer. *Warning sign:* a report of the browser's mic indicator
   while the bubble is not showing.
3. **The header gets widened by accident** (`camera=(self)` copied from a
   snippet). *Mitigation:* `permissionsPolicy.test.ts` pins all three values.
4. **A browser changes where the audio goes** (or starts keeping it). The
   privacy paragraph names the browser's maker, not a fixed list of
   guarantees about their service; the disclosure test keeps the paragraph
   present. Reversal is one header line plus the Off switch default.

**Pre-mortem warning sign:** a palette command whose `run()` deletes or
replaces work and is not marked `destructive`.

## Consequences

+ Voice commands can ship with the microphone limited to the editor's own
  pages, camera and geolocation still off, and a test holding all three.
+ The one new thing that leaves the tab, audio, is named in Settings ›
  Security, in the privacy policy and in the first-press note, and has an
  off switch.
+ The first destructive palette command cannot be voiced without a confirm.
− Audio goes to Google, Microsoft or Apple when the mic is used. We cannot
  control or audit what they do with it; the privacy paragraph says so.
− Firefox users get no voice commands.
− One more per-device `localStorage` key (`image-horse-voice-commands`).
− English only (the phrase tables are English).

**Open for Chris:**
1. Default On (as built and argued above), or Off?
2. Should voice also require the online-features switch?
3. The master-bar layout under this branch (two rows of four) is untouched
   here; that is a separate call.

## Addendum, 2026-12-07: on the device when the browser can

Status: **Accepted** 2026-12-17, Chris (shipped with voice; drafted on `feat/voice-on-device`, stacked on
`feat/voice-phase-2`). It changes where the audio goes, and only toward fewer
places. The header, the matcher, the off switch and the destructive confirm
above do not change.

### Decision

1. **On the device, as an opt-in.** Settings › Security › Voice commands
   has "Browser's choice" (default) and "This device only". Choosing This
   device only asks `SpeechRecognition.available({ langs: [lang],
   processLocally: true })` on that click, runs `install()` if the pack is
   missing (the user gesture it requires), shows the download, and turns on
   only if it worked. While it is on, every voice session sets
   `processLocally = true`: the audio never leaves the device, and voice
   works offline. It never falls back to the browser's service; if the
   recognizer can't do it, voice says why and offers to set it up again. Per
   device (`localStorage` `image-horse-voice-on-device-only`), like the off
   switch: not synced, no prefs format change. A browser without
   `available()` (Safari, Firefox, older Chrome) shows the choice as not
   possible and behaves exactly as before.
2. **Not automatic.** The plan was to ask `available()` on every load and use
   the device whenever it said so. In Playwright's Chromium 159 (headless,
   measured 12-07-2026) **calling `available()` crashes the tab**; with the
   call on load, every app spec failed with "Page crashed". So the editor
   never calls it on load or on a press, only on the opt-in click.
3. **Nothing is downloaded without a click.** `available()` and `install()`
   run only from Settings' button or the toast's Set up button.
4. **Say which one is in use.** The listening bubble, the Voice tooltip and
   Settings say "On this device" or "Browser's speech service".

### Alternatives considered

- **This device only by default.** Rejected for now: on most machines the
  pack is not installed, so voice would refuse until a download the user
  never asked for.
- **On the device automatically whenever `available()` says so.** The plan.
  Rejected for now: the call crashed the tab in Chromium 159. Revisit after
  a real-browser pass on Chrome and Edge.
- **Download the pack on first use.** Rejected: a download nobody clicked,
  and the API needs a user gesture anyway.
- **A WASM model of our own.** Rejected again (see above): tens of megabytes,
  and a model of ours in the path.

### Pre-mortem

1. **"It said on this device, but the audio went to Google."** A browser
   reports `"available"` and still uses its service. *Mitigation:* we can
   only set the flag the API gives us; the privacy line says "when the
   browser offers it", not a guarantee. *Warning sign:* a network request to
   the speech service while the bubble says On this device.
2. **Voice stops working after a browser update.** The pack is removed or the
   API changes shape; with This device only on, voice refuses. *Mitigation:*
   it says why and offers the download; Browser's choice restores the old
   behavior.
3. **The API is still moving.** Browsers can answer `"downloadable"` to hide
   what is installed, `language-not-supported` after install has been
   reported, Brave hangs in `"downloading"`. *Mitigation:* built and tested
   with a stubbed recognizer only; a real-browser pass on Chrome, Edge and a
   Chromium fork is owed before it ships (docs/19).

### Consequences

+ A user who chooses This device only sends no audio anywhere and gets
  voice offline, where the browser can do it.
− Everyone else still sends audio to the browser's maker, even where the
  device could do it, until the automatic default is safe.
− One more per-device `localStorage` key.
− A language pack download (the browser's own, from its maker) for This
  device only.
