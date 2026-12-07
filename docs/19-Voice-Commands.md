# 19. Voice commands: how the mic works, and the plan to make it work better

[← Contents](README.md)

> **Voice is Beta** (12-07-2026). The Voice button wears a Beta pill and is
> named "Voice (Beta)"; the bubble, Settings › Security, the help sheet and
> Settings › Beta say so too. It stays **on by default**, as shipped in v9.91.
> Nobody has tried it with a real recognizer yet: headless Chromium has no
> speech service behind it, so every test here drives a fake one. The
> by-hand check at the end of this page is the first real one.

## What works, and what doesn't yet (`feat/voice-beta`)

| | Works | Doesn't yet |
|---|---|---|
| Speaking | patient listening (1.2 s silence, 8 s max), hold to talk, "again", numbers, every palette command by name | never tried with a real recognizer (see the checklist) |
| Fixing what it heard | a miss, an error or the pencil opens a text field: fix the words or type a command, Enter runs it through the same matcher | — |
| Firefox (no recognizer) | the Voice button opens the text field | speaking, of course |
| Closing | Esc and the ✕ ("Close voice", with an Esc keycap) in every state: nothing runs, the mic goes off, focus returns to Voice | — |
| Zoom | "zoom to N" for 10–1000 % (the engine's limits), "zoom to 100" is Alt+0 | Batch (its view keeps its own zoom: "isn't available right now") |
| Opacity | Brush, Pen, and Text (the text color's alpha, the box being typed too) | Shapes, layers |
| Destructive commands | ask first; Esc / ✕ is a no; "again" never repeats one | no palette command is marked destructive today, so this path is proven only with a test's mocked "Delete Layer" |
| On this device | opt-in: Settings › Security › "This device only" | `available()` crashed headless Chromium 159's tab: it is asked **only** on that click. Real Chrome / Edge untested |
| History | the help sheet lists the last 10 things heard and what came of each, with Copy; memory only | — |

> See also: [ADR-115](adr/115-voice-commands-use-the-browsers-own-speech-recognizer-and-the-microphone-is-allowed-for-this-origin-only.md)
> (what leaves the tab, the header, the off switch) · `app/src/features/voice/`.

Written 12-05-2026, after #248 (`claude/sweet-mayer-e3d3i7`) and its safety pass
(`feat/voice-adr-privacy`). The rules ADR-115 sets do not move here: the
browser's own recognizer, no AI, no server of ours, palette-only matching,
never a guess, destructive commands ask first.

## How it works now (after phase 2)

| Step | Where | What it does |
|---|---|---|
| Press | `MicButton.tsx` (both bars), Alt+M (`useKeyboardShortcuts.ts`) | calls `press` / `release`, which `VoiceHost` registers in `voiceStore`. A tap listens patiently; held past 300 ms it listens until you let go |
| Listen | `speech.ts` `listenForCommand` | one `SpeechRecognition`, `continuous = true`, `interimResults = true`, `maxAlternatives = 3`, English |
| Level | `VoiceHost.tsx` `showLevel` | moves the five bars from the recognizer's own sound, speech and result events. No second microphone: nothing calls `getUserMedia` |
| End | the app | 1.2 s after the last word, at 8 s, when a final result names one command, or when the user presses again |
| Match | `matchVoiceCommand.ts` | normalize, a number pattern (`voiceNumbers.ts`), the fixed starter table, a few exact palette phrases, then the palette's labels and keywords; exactly one hit or nothing |
| Run | `VoiceHost.tsx` `run` | the palette command's `run()`, a fixed action, or a number through the owning panel's road; destructive ones ask first, and `speech.ts` `listenOnce` (`continuous = false`) hears the yes or no |
| Again | `VoiceHost.tsx` `repeatLast` | the last command that ran, once more. Never a destructive one |
| Help | `VoiceHelpSheet.tsx` | "help" or "what can I say" opens a sheet built from the same tables the matcher reads, with the last 10 things heard |
| Bubble | `VoiceBubble.tsx` | "Voice · Beta" header with Esc and ✕; the words as they arrive, a countdown bar for the 1.2 s end, Stop, the pencil; the text field on a miss or an error |
| Close | `VoiceHost.tsx` `closeVoice` | Esc (only while the tool is open, capture phase) and the ✕: aborts the recognizer, cancels a hold or a confirm, hides the bubble, focus back to Voice |

## How it worked before phase 1

The problems below were read from this version.

| Step | Where | What it did |
|---|---|---|
| Listen | `speech.ts` `listenOnce` | one `SpeechRecognition`, `continuous = false`, `interimResults = true`, `maxAlternatives = 3`, English |
| Meter | `VoiceHost.tsx` `startMeter` | a **second** `getUserMedia({ audio: true })` + `AnalyserNode` to move five bars |
| End | the browser | the recognizer stopped itself at the first pause |

## Where it falls short (read from the code; no field reports yet)

| # | Problem | Why it happens | Cost to the user |
|---|---|---|---|
| P1 | **Cut off mid-sentence.** "Um… zoom in" or "open… the gallery" ends after "um" | `continuous = false`: the recognizer ends at the first pause, and the phrase so far is all we get | the most common "it didn't work" |
| P2 | **Two microphones.** The meter opens its own capture next to the recognizer's | `startMeter` calls `getUserMedia` again once audio starts | Safari's recognizer can lose the mic to a second capture; Windows and macOS show the mic indicator twice; on a slow device the meter's capture competes with the one that matters |
| P3 | **Mis-heard tool names.** "Liquify", "Perspective", "Levels", "Redo" are rare words to a general recognizer | the recognizer knows nothing about this app's vocabulary | "Didn't match a command" for a command that exists |
| P4 | **Common mis-hearings aren't mapped.** "undue", "read oh", "zoom inn", "room in" | only the recognizer's own alternatives are tried | the same |
| P5 | **No help on a miss.** "Didn't match a command" and nothing else | the matcher returns null and stops | the user has to guess what to say |
| P6 | **Online only (Chrome, Edge).** Offline = "Voice needs an internet connection"; the audio goes to Google/Microsoft | the default recognizer is the vendor's cloud | no voice on a plane; the one privacy cost ADR-115 lists |
| P7 | **One shot per press.** Three zooms = three presses | by design ("speak and go") | slower than the keyboard for repeats |

## The plan

Three phases. Each is its own PR, each red-first with the fake recognizer
(`VoiceHost.test.tsx` already drives one), and none changes what leaves the
tab except phase 3, which makes it **less**.

### Phase 1 (this PR, `feat/voice-mic-better`): hear the whole phrase, once

| Fix | For | How | Test (red first) |
|---|---|---|---|
| **1a. Patient listening** | P1 | `continuous = true`; the app decides when the phrase is over: **1.2 s** after the last word (any result, interim or final), **8 s** at most, or the user presses again. A final result that names exactly one command ends at once (no wait after "zoom in") | "um" … pause … "zoom in" → zoom in runs; silence after "um" → ends at 1.2 s with "Didn't match"; a matching final ends without waiting |
| **1b. One microphone** | P2 | the meter stops opening its own stream. The bars follow the recognizer's own `onsoundstart` / `onspeechstart` / `onspeechend` and each result (a bump per new word) | no `getUserMedia` call during a session |
| **1c. The app's words, boosted** | P3 | where `SpeechRecognitionPhrase` exists (Chrome 142+), set `recognition.phrases` from the starter table and the palette's tool names, boost 3. If the recognizer refuses (`phrases-not-supported` or any error on start with phrases), retry the same press once **without** them and remember that for the session | phrases set when supported; a refusal retries without them and still runs the command; never set when unsupported |
| **1d. Known mis-hearings** | P4 | a small alias table in the matcher (`undue`/`undo it` → undo, `read oh`/`redo it` → redo, `zoom inn`/`room in` → zoom in, …), each one a phrase in `VOICE_PHRASES` so the "claimed by two actions" check still guards it | each alias matches; the uniqueness check still throws on a clash |
| **1e. Suggest on a miss** | P5 | on no match, the bubble lists up to three commands that share a word with what was heard ("Try: Zoom in · Zoom out"). **Display only; nothing runs** | "zoom" alone → suggestions include Zoom in and Zoom out; nothing runs |

### Phase 2 (`feat/voice-phase-2`, `bbeff0fd`): repeat without pressing again

| Fix | For | Status | How |
|---|---|---|---|
| 2a. "Again" | P7 | done | "again", "one more", "do that again", "repeat" re-run the last voice command. Nothing before it: "Nothing to repeat". A destructive one (even confirmed): "Won't repeat Delete layer", and nothing runs |
| 2b. Hold to talk | P7 | done | Alt+M, the Voice button (both bars) or Space on it, held past **300 ms**, listens until you let go: no 1.2 s silence end. Let go with nothing said: "Didn't hear anything". A tap is still patient listening. The pointer is captured, so letting go off the button still ends it |
| 2c. Numbers | — | done, two left out | by pattern only, 0–1000 in words or digits. Out of range is clamped and the bubble says so ("Brush size 50 (the most)"). See the table below |
| 2d. Every palette command reachable | P5 | done | a test says every palette label to the matcher (`voicePaletteAudit.test.ts`). Five failed: the group names **Enhance, Select, Create, Edit, Batch** are also keywords of every tool in the group. Each got exact phrases (`VOICE_PALETTE_PHRASES`); the matcher did not change |
| 2e. Help sheet | P5 | done | "help" or "what can I say" opens it. The Voice tooltip says so. Rows come from the phrase tables, so it can't list a phrase that doesn't work |

#### Numbers (2c)

| Say | Sets | Road | Range |
|---|---|---|---|
| "brush size 20", "size 20" | Brush size (Blur brush too) | the Brush panel's slider (`setToolSettings`) | the slider's, `paintLimits.ts` |
| "opacity 50", "opacity 50 percent" | Brush opacity | the Brush panel's slider | 1–100 |
| "opacity 50" with the Pen | the alpha in the Pen's color | the Pen's color row (`withAlpha`) | 0–100 |
| "opacity 50" with Text | the alpha in the Text Color, and the box being typed | `useTextBoxStore.setLiveTextColor`, the setter AppShell's settings change uses (registered by `useTextTool` while a box is open) | 0–100 |
| "zoom to 100" | 100 %, pan home | Alt+0 | — |
| "zoom to 150", "zoom fifty percent" | that zoom, pan kept | `useViewStore.zoomTo`, registered by `app/session/useCanvasActions` (the engine's `set_zoom`) | 10–1000 % |
| "rotate right", "rotate 90", "rotate left", "rotate 180" | quarter turns | the Transform panel's Rotate 90° (left is three, as its −90° is) | steps of 90 |

Both rows phase 2 left out (any zoom, Text opacity) were added on
`feat/voice-beta` (`7e7db185`) through roads outside `AppShell.tsx`. The plan
named a Zoom % field to share the zoom road; the app has none today.

### Phase 3 (`feat/voice-on-device`, stacked on phase 2): on this device

Built to be reverted. The code, the ADR-115 addendum and the privacy line are
three commits, so Chris can keep the code without the privacy wording, or drop
all three.

| Fix | For | Status | How |
|---|---|---|---|
| 3a. On-device by default when it's there | P6 | **not built** | the plan asked `available()` on load and used the device whenever it said so. In Playwright's Chromium 159 (headless, 12-07), **calling `available()` crashes the tab**: every app spec failed with "Page crashed" until the call came out. So nothing is asked on load or on a press |
| 3b. This device only | P6 | built | Settings › Security › Voice commands › "This device only". That click asks `SpeechRecognition.available({ langs: [lang], processLocally: true })`, runs `install()` if the pack is missing (with "Downloading…" and a result), and turns it on. While it's on, every session sets `processLocally = true`: the audio never leaves the device and voice works offline. It never falls back to the browser's service: if the recognizer can't do it, the bubble says why and a toast offers to set it up again |
| Indicator | | built | while listening, the bubble says "On this device" or "Browser's speech service"; the Voice tooltip says the same, and Settings says which is in use |
| Privacy | | built | one sentence in the privacy policy's Voice commands section |
| Real browsers | | **not done** | the API is new and still moving: `available()` crashes headless Chromium 159's tab (measured), browsers can report `"downloadable"` to hide what is installed, `language-not-supported` after install has been reported, Brave hangs in `"downloading"`. Tested here only with a stubbed recognizer. Before it ships: does the click crash real Chrome and Edge? A Chromium fork? |

### Beta (`feat/voice-beta`, 12-07-2026): one branch, working better

Folds the five voice branches into one. Where two did the same thing
differently, the stricter one stayed: typed commands are exciting-fermi's
field (same matcher, never a guess), and on-device is `feat/voice-on-device`'s
opt-in (never `available()` on load or on a press).

| Fix | Commit | Test (red first) |
|---|---|---|
| Beta badge, shared (`components/ui/beta-badge.tsx`), on every Voice surface | `f4b88539`, `da415c38` | `beta-badge.test.tsx`, `voiceBeta.test.tsx`, `beta-badge-contrast.spec.ts` (6.31:1 light, 11.11:1 dark) |
| Esc and ✕ in every state | `287cbc87`, `4aa4514d` | `voiceClose.test.tsx` (each state × Esc and ✕), `voice-command.spec.ts` |
| Countdown bar, Stop, first-use tip, "Didn't catch that, still listening" | `287cbc87` | `voiceListeningBubble.test.tsx` |
| Zoom to any N; Text opacity | `7e7db185` | `useCanvasActions.zoomTo.test.tsx`, `voicePhase2.test.tsx` |
| Recently heard, with Copy | `5f3447ae` | `voiceHistory.test.tsx` |
| Every palette command reachable, on the merge | — | `voicePaletteAudit.test.ts` passes with #579–#581 in |
| Voice lab in the playground | `350d211c` | `playground.test.tsx` |

### Day 1 (`claude/gracious-keller-paw8il`, 12-07-2026): safer, more forgiving, no dangling sessions

The AI-off path is the only path: voice never uses AI, an account or our
server, whatever the online-features switch says. "No AI" is **not** "on this
device": unless "This device only" is on, the browser's own speech service
still hears the audio (ADR-115). The bubble now says both, apart: "Commands, no
AI · Browser's speech service" (or "On this device"), in every state.

#### What was wrong, and how it was found

| # | Problem | Evidence | Fix |
|---|---|---|---|
| D1 | A recognizer that never answers left "Listening…" over a dead mic for 8 s, then closed with no reason | the 12-07 day log: headless Chromium, no `start`, no event at all until our abort | `START_TIMEOUT_MS` (4 s): no sign of life (start, audio, result, error) → abort, "The microphone didn't start — check the mic permission…, or type it", the field. Armed only when the Permissions API says the mic is already **granted**, so an open "Allow microphone?" prompt is never cut off; otherwise the 8 s cap ends it and the same message says why, instead of closing silently |
| D2 | A session the app aborted (the pencil, a confirm handover) waited for the recognizer's `end`; one that never sent it kept the mic "listening" until the next press | read from `speech.ts`: `abort()` had no grace timer, `stop()` did | `abort()` arms the same `END_GRACE_MS` end as `stop()` |
| D3 | Words the recognizer never confirmed could run a number: "zoom to fifty" with "…five" still coming | `deliver()` included the interim tail | the phrase says it was `unconfirmed`; a number on unconfirmed words is offered ("Check the number, then press Enter", a chip), never run. Other commands still run, as an incomplete one matches nothing |
| D4 | The recognizer's alternatives were tried in order and the first match ran, even when another alternative named a different command | read from `matchVoiceCommand` | guesses must agree; two different commands (or two numbers) are offered as chips, none run (`resolveVoicePhrase`) |
| D5 | "don't undo", "not zoom in" matched nothing only by luck of the tables | — | a negation is refused whole, before any lookup, and offers nothing |
| D6 | Everyday wrappers missed: "show me the gallery", "open up", "change to dark mode", "go to the crop tool", "undo what I just did", "zoom in for me", "turn opacity down to fifty", "rotate the picture left" | 24 red in `voiceMatchSafety.test.ts` against master | more lead verbs, trailing "for me" / "tool" / "panel" off only when the rest is a whole command, set-verbs and "up to / down to" before a number, "the picture / it" after rotate |
| D7 | Bare "crop" and "text" matched nothing: two tools each (Edit › Crop and Batch › Crop) | the real palette, said to the matcher | exact phrases: bare "crop" / "text" / "resize and compress" mean the one-photo tool; "batch crop" still reaches Batch |
| D8 | A blocked microphone only toasted: no field to type the command | read from `VoiceHost.tsx` | the error bubble with its field, and the toast |
| D9 | Stop and ✕ did the same thing | the brief: Stop finishes, ✕/Esc abort | **Stop now finishes the phrase** (what was heard runs, through the same gates); ✕ and Esc still drop it |
| D10 | "Listening…" showed before the recognizer answered | — | "Starting the microphone…" until `start` / `audiostart` / a result |

Not changed: the 1.2 s silence, the 8 s cap, 300 ms hold, phrase boosting and
its one retry, the single recognizer (no `getUserMedia`), on-device opt-in
(`available()` / `install()` only from the Settings click), "again" never
repeating a destructive command, the palette audit.

#### The session, now

`idle → starting → listening → (silence | Stop | release | 8 s | a finished command) → matched / offered / error → idle`

| Timer | When it runs | Ends with |
|---|---|---|
| start, 4 s | from `start()` until any sign of life; **only with the mic already granted** | "The microphone didn't start", field |
| (no start, not granted) | the 8 s cap and the end grace | the same message, at the end |
| silence, 1.2 s | only after words arrive (never before the first word) | the phrase |
| total, 8 s | from the press | the phrase |
| end grace, 1.5 s | after `stop()` **or `abort()`** | the session, even with no `end` from the recognizer |

One phrase runs at most once: `delivered` in `speech.ts` and the session id in
`VoiceHost.tsx` drop repeated finals, a late `end`, and anything after ✕ / Esc
(`voiceLifecycle.test.tsx`).

#### Phrases

| Said | Now | Before |
|---|---|---|
| "could you zoom in please", "zoom in for me" | Zoom in | Zoom in / nothing |
| "open up the gallery", "show me the gallery" | shows Gallery (never toggles it shut) | nothing |
| "undo what I just did" | Undo | nothing |
| "change to dark mode" | Dark mode | nothing |
| "go to the crop tool", "crop" | Edit › Crop | nothing |
| "change brush size to twenty" | Brush size 20 (with Brush on) | nothing |
| "turn opacity down to fifty" | Opacity 50 % (Brush, Pen or Text) — sets 50, it doesn't step | nothing |
| "rotate the picture left" | Rotate left | nothing |
| "show me my layers" | Edit › Layers | nothing |
| "make the brush bigger" | suggestions only. **Deferred**: no bounded brush step exists to reach | suggestions |
| "make it black and white" | suggestions (Presets first among them). **Deferred**: "black and white" opens Presets, which applies nothing; a real one-step grayscale is Day 2 | suggestions |
| "make that bigger", "zoom" | suggestions, nothing runs | same |
| "don't undo", "not zoom in" | "Heard “don't” or “not” — nothing ran" | nothing (by luck) |
| "undo" / "redo" as two guesses | both offered, neither runs | Undo ran |

#### Diagnostics (opt-in, memory only)

Open the editor with `?voice-diagnostics` in the address. Every press is
logged in memory — the recognizer's events, the decision, what ran, with
timings — and the help sheet ("what can I say") gets **Copy diagnostics**. The
copy counts the words instead of including them. Nothing is saved or sent;
reload and it's gone. The Voice Lab (`pnpm dev:playground`) shows the same log
live, labeled **simulated**.

#### Real recognizer, headless (not a microphone pass)

Chromium 158 (Playwright's, headless), the built editor, **no stub**, the real
`webkitSpeechRecognition`, `?voice-diagnostics`:

| Setup | What the recognizer did | What the user sees now |
|---|---|---|
| fake media device | `phrases-not-supported` (×2) → retry without phrases → `start` → `audio-capture` in 45 ms | "No microphone found — …", field; typed "what can I say" ran |
| no media flags | `phrases-not-supported` (×2) → retry → `not-allowed` in 51 ms | "Microphone blocked — allow it from the lock icon…, or type it", field; typed command ran |

No crash. **Real speech: NOT VERIFIED.** There is no microphone or speech
service in this container; no stubbed or headless run here heard a voice.

## Check it by hand in real Chrome (10 minutes)

No test here has heard a real voice. Please run these in Chrome (then Edge,
and Safari if handy) on the preview build, with a microphone:

Open the preview with `?voice-diagnostics` and press **Copy diagnostics** in
the help sheet after each odd result; paste it into the report.

| # | Do | Expect |
|---|---|---|
| 1 | Press **Voice**, say "zoom in" | zooms; bubble says "Zoom in" |
| 2 | Say "um… open the gallery" (pause in the middle) | the gallery opens (patient listening) |
| 3 | Pick Brush, hold Alt+M, say "brush size twenty", release | the brush size is 20 |
| 4 | Say "zoom in", then press Voice and say "again" | zooms again |
| 5 | Say "zoom to 150" | 150 %; then "zoom to 100" puts it back home |
| 6 | Press Voice, then **Escape**; press Voice, then click **✕**; say "what can I say", then Escape | each closes, nothing runs, the mic light goes off, focus is on Voice |
| 7 | Say something that isn't a command | "Didn't match a command", "Try: …" and a text field with what it heard; fix it and press Enter |
| 8 | Settings › Security › Voice commands › **This device only** | either it sets up on-device, or it says it isn't available. **Tell us if the tab crashes** (the Chromium 159 crash) |
| 9 | Say "what can I say" | the help sheet, with the last few things heard; Copy works |
| 10 | The first press in a fresh profile | the tip "Try “zoom in”, “brush”, “undo”…", and never again |
| 11 | Day 1 phrases: "could you zoom in please", "show me the gallery", "change to dark mode", "go to the crop tool", "rotate the picture left" | each runs once, and the editor changes (not just the bubble) |
| 12 | Say "don't undo" | "nothing ran"; nothing changed |
| 13 | Press Voice, say "zoom in", press **Stop** before the pause | it zooms once (Stop finishes); ✕ instead runs nothing |
| 14 | Block the mic (lock icon), press Voice; then allow it again | "Microphone blocked … or type it" with a field; after allowing, Voice listens again |
| 15 | Count, over the phrases above: right / attempted, no match, wrong action, ran twice, didn't start | Day 1 target: no wrong and no doubled action. 95 % right is the Day 2 target, not claimed |

The plan's "say delete layer, it asks first" can't be checked by hand: no
palette command is destructive today, so "delete layer" is a miss. The
ask-first path is covered by tests with a mocked command.

## Open for Chris

1. Phase 1's timings: 1.2 s of silence ends a phrase, 8 s at most. Longer is
   more forgiving and slower to run. A hold (phase 2) also stops at 8 s.
2. "help" used to reach Keyboard Shortcuts by voice (its keyword); it now
   opens the voice help sheet. "keyboard shortcuts" still opens the dialog.
   Likewise "again" used to reach Redo (its keyword) and now repeats the last
   voice command. "redo" and "do again" still redo.
3. Phase 3 is built (`feat/voice-on-device`) as an opt-in only: keep it?
   "This device only" asks the browser and downloads a language pack on its
   click, and takes the audio cost in ADR-115 to zero where it works. The
   automatic default is out because `available()` crashed the tab in
   Chromium 159; it can come back once a real-browser pass says it's safe.
