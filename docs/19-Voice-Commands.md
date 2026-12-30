# 19. Voice commands: how the mic works, and the plan to make it work better

[← Contents](README.md)

> **Voice is Beta** (12-07-2026; Day 2, 12-08: the common Brush, Eraser,
> flip and export commands, still not tried with a real microphone). The
> Voice button wears a Beta pill and is named "Voice (Beta)"; the bubble,
> Settings › Security, the help sheet and Settings › Beta say so too. It
> stays **on by default**, as shipped in v9.91. Nobody has tried it with a
> real recognizer yet: headless Chromium has no speech service behind it, so
> every test here drives a fake one. The by-hand check at the end of this
> page is the first real one.

## What works, and what doesn't yet (`feat/voice-beta`)

| | Works | Doesn't yet |
|---|---|---|
| Speaking | patient listening (1.2 s silence, 8 s max), hold to talk, "again", numbers, every palette command by name | never tried with a real recognizer (see the checklist) |
| Fixing what it heard | a miss, an error or the pencil opens a text field: fix the words or type a command, Enter runs it through the same matcher | — |
| Firefox (no recognizer) | the Voice button opens the text field | speaking, of course |
| Closing | Esc and the ✕ ("Close voice", with an Esc keycap) in every state: nothing runs, the mic goes off, focus returns to Voice | — |
| Zoom | "zoom to N" for 10–1000 % (the engine's limits), "zoom to 100" is Alt+0 | Batch (its view keeps its own zoom: "isn't available right now") |
| Opacity | Brush, Pen, Text (the text color's alpha, the box being typed too), and the Eraser (Day 2) | Shapes, layers |
| Brush and Eraser (Day 2) | size, opacity, hardness for each, "make the brush bigger" (Ctrl+]'s step), "brush color blue"; a command naming one tool never sets the other's field | "fit image", adjustments, layers, Resize & Compress drafts, export format (see Day 2 › Deferred) |
| Drawing and editing (Day 3) | draw a shape or arrow, write text, then recolor, resize, move, place, copy or delete it: see [Day 3](#day-3-claudeamazing-noether-laehem-12-24-2026-voice-edits-the-picture) | "fit to screen", joining two shapes (the plan there) |
| Photo, layers, "and" (Day 4) | adjust the photo, apply a preset, work the layers, join edits with "and" | — |
| Crop, resize, export (Day 5) | crop to a shape, a size or off a side; resize to a size or percent; quality; open Export with a format picked | download without a press |
| Flip (Day 2) | "flip horizontally", "flip vertically": Alt+F / Alt+V's road, once | — |
| Destructive commands | ask first, "delete this layer" and "delete everything" among them; Esc / ✕ is a no; "again" never repeats one | no palette command is marked destructive today; that half is proven with a test's mocked "Revert Photo" |
| Spanish and French (12-29) | with the interface in Español or Français, commands in that language and in English, numbers, colors, "y" / "et", a "sí" / "oui" to a question; the bubble and the help sheet are translated ([ADR-126](adr/126-voice-listens-in-the-interface-language-and-english-always-works.md)) | **machine-translated: no native speaker has read them, and no real recognizer has heard them** |
| On this device | opt-in: Settings › Security › "This device only" | `available()` crashed headless Chromium 159's tab: it is asked **only** on that click. Real Chrome / Edge untested |
| History | the help sheet lists the last 10 things heard and what came of each, with Copy; memory only | — |

> See also: [ADR-115](adr/115-voice-commands-use-the-browsers-own-speech-recognizer-and-the-microphone-is-allowed-for-this-origin-only.md)
> (what leaves the tab, the header, the off switch) · `app/src/features/voice/`.

Written 12-05-2026, after #248 (`claude/sweet-mayer-e3d3i7`) and its safety pass
(`feat/voice-adr-privacy`). The rules ADR-115 sets do not move here: the
browser's own recognizer, no AI, no server of ours, matching against
the palette (and, since §4's 12-24 amendment, canvas edits),
never a guess, destructive commands ask first.

## How it works now (after phase 2)

| Step | Where | What it does |
|---|---|---|
| Press | `MicButton.tsx` (both bars), Alt+M (`useKeyboardShortcuts.ts`) | calls `press` / `release`, which `VoiceHost` registers in `voiceStore`. A tap listens patiently; held past 300 ms it listens until you let go |
| Listen | `speech.ts` `listenForCommand` | one `SpeechRecognition`, `continuous = true`, `interimResults = true`, `maxAlternatives = 3`, in the interface's language (`recognitionLang`) |
| Level | `VoiceHost.tsx` `showLevel` | moves the five bars from the recognizer's own sound, speech and result events. No second microphone: nothing calls `getUserMedia` |
| End | the app | 1.2 s after the last word, at 8 s, when a final result names one command, or when the user presses again |
| Spanish and French | `voiceSpoken.ts`, words in `shared/i18n/editor/{es,fr}/voiceWords.ts` | finds the line of the dictionary the phrase fits whole, and says that line's English to the matcher below. Nothing fits: the phrase is tried as English |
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
| "hardness 80" (Day 2) | the active tool's Hardness: Brush, or Eraser | the panel's slider (`setToolSettings`) | 0–100 |
| "eraser size 30", "eraser opacity 50", "eraser hardness 70" (Day 2) | the Eraser's own field, only with the Eraser on | the Eraser panel's sliders | `PAINT_LIMITS.eraser*` |
| "brush size 20", "brush opacity 50", "brush hardness 80" (Day 2) | the Brush's field, only with the Brush on | as above | as above |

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
| "make it black and white" | the photo loses its color, one undo step (since Day 4) | suggestions |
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

### Day 2 (`claude/adoring-dirac-8o46cy`, 12-08-2026): the common commands, Brush and Eraser apart

Base: master `2f699430` (Day 1, #591, merged). Day 1's matcher, lifecycle,
typed field and popup are unchanged; this adds commands through roads that
already existed, and nothing that guesses.

#### Supported now (P0)

Every row goes through the road its own control uses, read at run time
(`voiceRun.ts`, moved out of `VoiceHost.tsx`, which is 818 lines now, down from 892).

| Say | Does | Road | Guard |
|---|---|---|---|
| "open gallery / review / tools", "show me the gallery" | shows the panel; never closes it | UI store (master-bar tab when compact) | — |
| "go to crop", "select brush", "select eraser", "open layers", any tool name | the tool, as its rail tile | palette entry → `navigateTo` | Batch needs 2+ photos; online-only tools off when the switch is |
| "undo", "redo", "undo what I just did" | once | palette's undo/redo | — |
| "again" | the last voice command once more | — | never a destructive one |
| "zoom in / out", "zoom to 150 percent" | the view | Alt+= / Alt+−, the view store's set-zoom | 10–1000 % |
| "rotate left / right" | quarter turns | Transform's Rotate 90° | a photo, not still opening (**new**: Alt+F's `isPhotoSwitching` guard) |
| "flip horizontally / vertically" (**new**) | one flip | Alt+F / Alt+V (`flipH` / `flipV` on the palette bridge) | the same |
| "brush size 20", "size 20", "hardness 80", "opacity 50 percent" | the active tool's field | `setToolSettings`, as the sliders | the slider's range, clamped and said |
| "eraser size 30", "eraser opacity 50", "eraser hardness 70" (**new**) | the Eraser's field | the Eraser panel's sliders | Eraser on, else "That's the Eraser's — say “select eraser” first" |
| "brush opacity 50", "brush hardness 80" (**new**) | the Brush's field | the Brush panel's sliders | Brush on, else "…say “select brush” first" |
| "make the brush bigger / smaller", "make the eraser bigger" (**new**) | one step (5), clamped | Ctrl+] / Ctrl+[ (`adjustBrushSize`, AppShell) | the named tool on; not while a layer mask is painted; at the end it says "(the most)" instead of claiming a change |
| "brush color blue", typed "brush color #3b82f6" (**new**) | the Brush's paint color | the swatch row's `brushColor` | Brush (paint) on. Names: `PALETTE` (lib/colors.ts) + "grey". Never the Pen's, Text's or a shape's |
| "dark mode", "light mode", "show grid", "hide rulers" | the preference | palette / preferences | — |
| "open export", "export image" | opens the Export dialog | palette `action.export` | a photo open; nothing downloads until its own button |
| "help", "what can I say" | the help sheet | — | — |

Words that name no tool ("size 20", "opacity 50") set the tool that is on:
with the Eraser on, "opacity 50" is the Eraser's opacity. Words that name one
set only that one. Magic Eraser shares the Eraser's size and hardness and has
no opacity, as its panel.

The help sheet is now four sections — Find your way, The canvas, Brush,
Eraser — read from `VOICE_HELP_GROUPS`, `NUMBER_PATTERNS` and `COLOR_EXAMPLE`,
with the tool that is on first ("Eraser (on now)"). A test fails if an action
is missing from it or an example doesn't match.

#### Safety

| Rule | Where |
|---|---|
| No substring, no fuzzy run, no chains (canvas edits chain since Day 4) | unchanged; "flip horizontally and undo", "brush size up 5", "brush color light blue" match nothing |
| Negations refused whole | "don't flip horizontally", "do not make the brush bigger" |
| Vague words run nothing | "make that bigger", "make it bigger", "make it better", "flip" alone (opens Edit › Transform, as "mirror" still does — never a flip) |
| Disagreeing guesses are offered | "eraser size thirty" / "…thirteen" → both chips, neither runs |
| A value on unconfirmed words is offered | numbers (Day 1), and now colors |
| Destructive commands | the palette still marks **none** destructive (ADR-115's audit holds: every palette entry navigates, opens a dialog or toggles a view). The ask-first path is still proven only with a test's mocked "Delete Layer". Voice's own edits (flip, rotate) are one ordinary undo step each; the setting changes make none, as the sliders make none |
| A pending confirm follows its photo | **new**: switching photos is a no, as Esc is (`voiceDay2.test.tsx`). Tab-claim loss, voice off and leaving the editor already unmount the controller, which drops it |
| Suggestions | display only; "make", "set", "change", "put" no longer count as a shared word ("make it pop" suggests nothing) |

#### Deferred, and why

| Asked | Why not today | Smallest next step |
|---|---|---|
| "fit image" / "fit to screen" | no fit-to-view action exists to reach (Alt+0 is 100 %, pan home) | add a fit action to the view store, then one phrase |
| "rotate left" as **one** undo step | the Transform panel's own −90° is three quarter turns, three undo steps ("undo steps back one quarter-turn at a time"); voice uses the same road. Joining them (`continue_step`) is an undo change (L3) | owner's call: one engine step for −90° in the panel and voice together |
| **Built on [Day 4](#the-plan).** brightness / contrast / saturation, "black and white" | the Adjustments sliders are panel-local drafts with no shared action; "black and white" still opens Presets (navigation) | a published draft action from the Adjustments panel |
| **Partly built on [Day 4](#the-plan)** (the layer that is on, above, below, top, bottom). layers by name (select / hide / add) | no action resolves a layer by name; duplicates and locks need a picker | a layer-by-name lookup in the layers store with a "which one?" chip |
| **Built on [Day 5](#the-plan).** Resize & Compress drafts, "quality 80", "export as WebP" | no safe shared draft action; dimensions past 1000 also need a wider number grammar | publish the panel's draft setters; then extend `wordsToNumber` for that command only |
| Favorites, custom aliases, recent command ids (IndexedDB) | not needed for reliability; alias validation is its own risk | see "Local preferences" below |

#### What leaves the tab, by setting

Three separate things, none changed today except one sentence of copy:

| Setting | What it decides | Where |
|---|---|---|
| Voice commands On / Off | whether the controller exists. Off unmounts it: listening and a pending confirm end | Settings › Security, localStorage `image-horse-voice-commands` |
| Command interpretation | **always the fixed rules in this tab**. There is no AI interpreter in the code, and none was added. No key, account, subscription or request of ours | `matchVoiceCommand.ts` |
| Speech recognition: Browser's choice / This device only | Browser's choice: Chrome sends the audio to Google, Edge to Microsoft. This device only: `processLocally`, never a fallback to the service | Settings › Security, localStorage `image-horse-voice-on-device-only` |

The online-features switch ("Everything in your browser") governs photos and
our server; ADR-115 keeps the browser's speech service outside it (its "Open
for Chris" 2 still stands), and the bubble, the first-use toast and Settings
disclose where the audio goes. Typed commands need no microphone or network.

Fixed: Settings › Security said "Where the browser can do it on this device,
it does, and the audio goes nowhere." That was the unbuilt phase 3a (automatic
on-device). It now says commands are matched by fixed rules, no AI, and that
the audio stays on the device only once **This device only** is chosen.

#### Local preferences

Nothing new is stored. Voice keeps its four per-device localStorage flags
(on/off, this device only, the first-use tip, the one-time note), read
synchronously so consent never waits on IndexedDB. Recently heard and the
diagnostics stay in memory. Favorites, custom aliases and recent command ids
were deferred: they would not make a phrase more reliable, and aliases need
validation against negations, collisions and confirm-bypass first. When they
come, they belong in the existing preferences adapter, ids only, never words.

#### Tests

| Test | Result |
|---|---|
| `voiceDay2.test.tsx` (new): the brief's 20 phrases and the P0 set against the real palette (online features off); 26 phrases that must run nothing; negations; disagreeing values; help-sheet coverage; Brush vs Eraser fields; one call per edit; the photo-opening guard; a confirm cancelled by a photo switch; the help sheet's tool-first order | 99 pass |
| `voiceMatchSafety.test.ts` | "make the brush bigger" left the must-run-nothing list (it has a road now); "make that bigger" and "make it bigger" joined it |
| the rest of `features/voice` and `commandPalette` (Day 1 suite, palette audit) | pass, unchanged |
| `e2e/voice-command.spec.ts`: new "Brush, then Eraser, by voice" — the real Ctrl+] step, the Eraser's slider, the Eraser-named command refused with the Brush on, two flips that each change the canvas | 7/7 pass (stubbed recognizer: mock speech, real app) |

**Real speech recognition: NOT VERIFIED.** This container has no microphone,
no speech service and no headed Chrome. The checklist below is the first real
measurement; until it reaches 19/20 with zero wrong or doubled actions, voice
stays Beta.

### Day 3 (`claude/amazing-noether-laehem`, 12-24-2026): voice edits the picture

Until now voice could open things and set brush numbers, but "draw a circle"
had no road at all: nothing let a spoken command reach the canvas. Day 3 adds
that road and the first set of things to say on it. The rules do not change:
fixed rules in the tab, no AI, every word known or nothing runs.

#### The plan

| Step | What you can say | Status |
|---|---|---|
| **3a. Draw** | "draw a shape", "draw a big red star in the top left", "draw an arrow pointing right", "draw a circle outline" | built |
| **3b. Write** | "write hello world", "add a caption that says my first photo" | built |
| **3c. Edit what is there** | "make it blue / bigger / half the size", "move it left", "move it up 50 pixels", "put it in the bottom right", "center it", "duplicate it", "delete the arrow" | built |
| **3d. Adjust** | "make it brighter", "more contrast", "increase brightness by 20", "sharpen the photo", "black and white", "fix the photo", "vivid look" | built (Day 4) |
| **3e. Layers** | "add a layer", "hide this layer", "layer opacity 50 percent", "select the layer below", "merge down", "delete this layer" | built (Day 4) |
| **3f. More for shapes** | "tilt it 15 degrees", "bring it to the front", "give it a blue outline", "make it thicker", "fill it with green", "make it hollow", "select the circle", "make all the circles red" | built (Day 4) |
| **3g. Several in one breath** | "draw a circle and make it red", "draw a circle and a square", "make it red and bigger" | built (Day 4) |
| **3h. Crop, resize, export settings** | "crop to a square", "crop 100 pixels off the left", "resize to 1920 wide", "quality 80", "export as WebP" | built (Day 5) |
| 3i. Smaller | "connect the circle to the square", "write hello in red at the top", "fit to screen" | after this has been used for real |

#### How it runs

| Piece | Where |
|---|---|
| The grammar: one phrase to one `CanvasCommand` | `features/voice/voiceCanvas.ts` |
| The command's shape, sizes and places (pure) | `lib/canvasCommands.ts` |
| Running it on the engine | `app/session/useCanvasCommands.ts`, mounted by `AnnotationSelectionLayer`, published on the palette bridge as `canvas` |

- It ends in the engine calls the pointer ends in, so each edit is **one undo
  step** and a circle drawn by voice is an ordinary shape: click it to edit it.
- New things take the Shapes or Text panel's current style. A color, size,
  place or "outline" that was said wins.
- **"It"** is the selected object, or the last one drawn or clicked. What a
  command makes or changes is selected, so "draw a circle", "make it blue",
  "move it left" works as three presses.
- **"The circle"** is the selected circle, or the only one on the layer. With
  two and none selected it asks you to click one, and changes nothing.
- The bubble waits for the engine and says what happened, or why nothing did.
- A canvas phrase always waits for the 1.2 s pause, so "draw a circle ... in
  the top left" is heard whole.

"Make it bigger" and "make that bigger" were on Day 2's must-run-nothing list
because no road existed. They now resize the selected object; with nothing
selected they say so.

Deleting one thing by voice does not ask first: it is one normal undo step, which is
ADR-115's line for what counts as destructive.

### Day 4 (`claude/amazing-noether-laehem`, 12-24-2026): the photo, layers, and "and"

| Piece | Where |
|---|---|
| Photo and layer phrases | `features/voice/voicePhoto.ts` |
| Running them | `app/session/photoCommands.ts` |
| The presets' numbers, shared with the Presets panel | `lib/colorPresets.ts` |

- **A word is a step, a number is exact.** "Brighter" is 15 on the Brightness
  slider, "a little" half that, "a lot" twice; "brightness up 20" is 20. It
  always starts from what is on screen, so saying it twice does it twice, with
  the Adjustments panel open or closed. Each is one undo step.
- **"And" joins canvas edits only.** Every part has to be a canvas edit by
  itself, or none of it runs: "undo and zoom in" and "draw a circle and undo"
  still match nothing. Five parts at most. Each part is its own undo step; one
  that can't be done stops the rest, and the bubble says how many ran. Words
  after "write" are never cut at an "and".
- **Sweeps ask first.** "Delete everything", "delete all the …" and "delete
  this layer" wait for a yes. "Again" never repeats a delete. Esc answers the
  bubble before it lets go of the selection.
- Hiding a layer and its opacity make no undo step, as in the Review panel.
- "Rotate it left" still turns the photo; "tilt it" and "rotate the circle"
  turn a shape. "Select the rectangle" and "select the ellipse" are still the
  Select tools.
- The words sent to the recognizer are now ordered: before, a hundred
  "take me to …" variants filled its 200 and no tool name fit.

**For Chris:** two rules moved. ADR-115 §4 says voice runs "only the palette";
drawing and editing go past that, still with fixed rules and no guess. And
Days 1 and 2 refused every "and"; canvas edits now chain. If you keep them,
the ADR needs an amendment.

Tests: `voiceCanvas.test.ts` (grammar, and that every label reads back as the
same command), `voicePhoto.test.ts`, `voiceCanvasRun.test.tsx`, `useCanvasCommands.test.ts`, and
`e2e/voice-canvas.spec.ts` on the real engine. The recognizer is a stub there,
so a real microphone is still a hand check: draw, write, "make it bigger",
"make the photo brighter", "draw a circle and make it red", undo.

### Day 5 (`claude/amazing-noether-laehem`, 12-29-2026): crop, resize and export

| Piece | Where |
|---|---|
| The phrases, and sizes past 1000 ("nineteen twenty") | `features/voice/voiceSize.ts` |
| Which part a crop keeps, what a resize comes to | `app/session/sizingCommands.ts` |
| The drawn crop box, and Apply Resize, lent to voice | `lib/photoGeometry.ts` |

- **Crop runs at once**, one undo step. A shape ("square", "16 by 9") keeps the
  middle unless a side is said ("from the top"). Both numbers up to 32 are a
  shape, both 100 or more are pixels; in between it needs "pixels".
- **"Crop it"** and "apply the crop" use the box drawn with the Crop tool. Any
  other spoken crop or resize takes that box away.
- **Resize is the panel's Apply Resize**: it re-saves the photo's file too, in
  its own format. One side brings the other. Two sides that would stretch the
  photo are refused, with what to say instead. 12,000 px a side is the most.
- **"Resize to 1920"** names no side: the bubble offers wide and tall.
- **"Resize it"** with a shape selected asks for "resize the photo".
- **Export opens the window with the format and quality picked.** Nothing
  downloads until its button, and a recipe picked earlier is let go, because it
  would write its own format. The quality is the photo's own setting, one undo
  step. PNG has none, and says so.
- Crop, resize and quality join with "and". So does Export since 12-30-2026,
  as the last part only: "crop to a square and export as WebP", "make it
  brighter and export it". An export that can't be done is refused before any
  edit; an edit that can't be done leaves Export shut. "Undo and export it" and
  anything after an export still match nothing.
- **Spanish and French have all of it** ([ADR-126](adr/126-voice-listens-in-the-interface-language-and-english-always-works.md)),
  machine-made like the rest: "recorta a 16 por 9", "redimensionne à 1920 de large",
  "recorta en cuadrado y exporta como WebP".

Tests: `voiceSize.test.ts`, `sizingCommands.test.ts`, the Day 5 cases in
`voiceCanvasRun.test.tsx` and `e2e/voice-canvas.spec.ts`. By hand: "crop to a
square and resize to 1080 wide", "resize to 1920", "export as JPEG at 80
percent quality".

### Hearing better (`feat/voice-better`, 12-29-2026): a phrase corpus per language

| Piece | Where |
|---|---|
| What people say, 928 phrases, each with its command or `nothing` | `features/voice/corpus/{en-US,en-GB,es,fr}.ts` |
| The test that says them all, and its two ratchets | `features/voice/corpus/corpus.test.ts` |
| The bubble, a language change, the diagnostics' phrases | `voiceBetter.test.tsx` |

| | Phrases | Missed before | Missed now |
|---|---|---|---|
| English (US) | 212 | 18 | 0 |
| English (UK) | 211 | 25 | 0 |
| Spanish | 254 | 34 | 0 |
| French | 251 | 26 | 0 |

- **The corpus is written by us, not recorded.** It holds the matcher to what
  we think people say. The Spanish and French are machine-made.
- **Two ratchets.** The number of phrases only goes up, and the `NOT_YET` list
  (ordinary phrases nothing hears) only gets shorter. Each phrase on that list
  must still run nothing. It is empty since `fix/voice-seven`.
- **The last seven, Spanish and French** (`fix/voice-seven`): "quiero un
  círculo" / "je voudrais un cercle" draw one, with "un", never "el"; the
  corner may come before the verb ("arriba a la izquierda dibuja una
  estrella"); "cuadradito" and three more like it are a small one, word by word
  in the dictionary, not by their ending; and "agrega el texto hola" writes
  "hola". That last one is tried after everything else, and "agrega el texto
  rojo" still runs nothing: it could mean the text that is there.
- **English gained phrases, and lost none**: "zoom in a bit", "make it a bit
  bigger", "copy it", "change the color to red", "make the brush blue",
  "rotate the photo to the left", "turn on dark mode", "take that back",
  and British "bin it", "rub it out", "rubber", "anticlockwise".
- **The recognizer's three guesses** were already all read. When only one names
  a command, it runs. When two name *different* commands both are offered and
  neither runs (Day 1's rule); that has not changed.
- **The bubble** shows the words, then → what they will do, while you speak and
  after.
- **Changing the app's language with the mic on** drops the half-heard phrase
  and listens again in the new one.
- **Diagnostics** (`?voice-diagnostics`) also list the last 20 phrases with
  every guess. In this tab's memory only, like the rest; the copy still counts
  words instead of showing them.
- **The Voice Lab** has a language and a phrase from the corpus to pick, and
  takes several guesses with `|` between them.
- No phrase may take over 50 ms.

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

Since Day 4 "say delete layer, it asks first" can be checked by hand: add a
layer, say "delete this layer", then try Esc, "no" and "yes".

### Day 2: the 20-phrase pass (about 15 minutes)

Headed Google Chrome, a real microphone, a disposable photo, the preview
origin with `?voice-diagnostics`. Write down: OS and Chrome version, the
build commit, the mic permission, the online-features switch, and the source
the bubble shows (Browser's speech service / On this device). One press per
phrase, at a normal pace; count the **first** attempt. Reset between rows as
needed (row 13 needs Brush on first, row 14 the Eraser).

| # | Say | Expect |
|---|---|---|
| 1 | Zoom in | zoom goes up once |
| 2 | Zoom out | down once |
| 3 | Zoom to one hundred fifty percent | 150 % |
| 4 | Could you open the gallery? | Gallery shows |
| 5 | Open the review panel | Review shows |
| 6 | Open tools | Tools shows |
| 7 | Go to the crop tool | Crop selected; nothing cropped |
| 8 | Select brush | Brush selected |
| 9 | Change brush size to twenty | Brush Size 20 |
| 10 | Set opacity to fifty percent | Brush Opacity 50 % |
| 11 | Hardness eighty | Brush Hardness 80 % |
| 12 | Make the brush bigger | Brush Size 25 (one step of 5) |
| 13 | Select eraser | Eraser selected |
| 14 | Eraser size thirty | Eraser Size 30; Brush Size still 25 |
| 15 | Dark mode | dark theme |
| 16 | Light mode | light theme |
| 17 | Show grid | grid on |
| 18 | Hide grid | grid off |
| 19 | **Rotate the picture right** (substituted for "left") | one quarter turn |
| 20 | Undo what I just did | that turn undone, once |

Rows 19–20: "rotate the picture left" works, but it is three quarter turns
(as the Transform panel's −90°), so one "undo" leaves the photo at 180°. Run
"left" once as well and note it, but count the "right" row. Report the
original phrases' coverage (19/20 as written) apart from the accuracy.

Then the negative and lifecycle set — each must change **nothing** unless it
says otherwise:

| Do | Expect |
|---|---|
| "make that bigger" | suggestions only |
| "don't undo" | "nothing ran" |
| "brush size" (stop there) | no match; the field to finish it |
| press Voice, wait 3 s, then speak | still runs (silence before the first word doesn't end it) |
| "zoom … in" with a pause in the middle | zooms once |
| hold Alt+M, say "zoom in", release | zooms once on release |
| Stop mid-phrase vs Escape mid-phrase | Stop runs what was heard; Escape runs nothing |
| mic blocked, press Voice, type "zoom in" | zooms (the field works without the mic) |
| Wi-Fi off, Browser's choice | "Voice needs an internet connection…" with the field |
| This device only, then a press | runs on the device, or says it isn't ready — never the service |
| "flip horizontally" then quickly again | two flips, never three |

Target: 19 of 20 right on the first attempt, **zero** wrong or doubled
actions. Below that, or untested, voice stays Beta. A second microphone or
speaker is worth a second column; one run is not a general accuracy figure.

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

[Next: Modern Chrome & Web Platform Features →](20-Modern-Chrome-Web-Platform.md)
