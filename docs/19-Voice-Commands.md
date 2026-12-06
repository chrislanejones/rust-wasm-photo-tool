# 19. Voice commands: how the mic works, and the plan to make it work better

[← Contents](README.md)

> See also: [ADR-115](adr/115-voice-commands-use-the-browsers-own-speech-recognizer-and-the-microphone-is-allowed-for-this-origin-only.md)
> (what leaves the tab, the header, the off switch) · `app/src/features/voice/`.

Written 12-05-2026, after #248 (`claude/sweet-mayer-e3d3i7`) and its safety pass
(`feat/voice-adr-privacy`). The rules ADR-115 sets do not move here: the
browser's own recognizer, no AI, no server of ours, palette-only matching,
never a guess, destructive commands ask first.

## How it works today

| Step | Where | What it does |
|---|---|---|
| Press | `MicButton.tsx`, Alt+M (`useKeyboardShortcuts.ts`) | calls the toggle `VoiceHost` registered in `voiceStore` |
| Listen | `speech.ts` `listenOnce` | one `SpeechRecognition`, `continuous = false`, `interimResults = true`, `maxAlternatives = 3`, English |
| Meter | `VoiceHost.tsx` `startMeter` | a **second** `getUserMedia({ audio: true })` + `AnalyserNode` to move five bars |
| End | the browser | the recognizer stops itself at the first pause |
| Match | `matchVoiceCommand.ts` | normalize, fixed starter table, then the palette's labels and keywords; exactly one hit or nothing |
| Run | `VoiceHost.tsx` `run` | the palette command's `run()` or a fixed action; destructive ones ask first |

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

### Phase 2 (next PR): repeat without pressing again

| Fix | For | How |
|---|---|---|
| 2a. "Again" | P7 | "again" / "one more" re-runs the last voice command if it is not destructive |
| 2b. Hold to talk | P7 | holding Alt+M (or the mic) listens until release, then matches what was said. A tap keeps today's behavior |
| 2c. Numbers | — | "zoom to 100", "brush size 20": only where a palette command takes a number, matched by pattern, never fuzzy |

### Phase 3 (needs Chris + an ADR-115 addendum): on this device

| Fix | For | How |
|---|---|---|
| 3a. On-device when it's there | P6 | `SpeechRecognition.available({ langs: [lang], processLocally: true })`; when `"available"`, set `processLocally = true`: the audio never leaves the device, and voice works offline. The bubble and Settings say which one is in use |
| 3b. Download for offline | P6 | Settings › Security › Voice commands › "Use on this device only": calls `SpeechRecognition.install()` on that click (a user gesture), shows progress, then 3a applies |
| Why not now | | the API is new and still moving: browsers report `"downloadable"` by default to hide what is installed, a `language-not-supported` error after install has been reported, Brave hangs in `"downloading"`, and ChromeOS was switched off. It needs a real-browser pass on Chrome, Edge and a Chromium fork before it ships, and the privacy page changes with it |

## Open for Chris

1. Phase 1's timings: 1.2 s of silence ends a phrase, 8 s at most. Longer is
   more forgiving and slower to run.
2. Phase 3: offer "on this device only" at all? It is the one change that takes
   the audio cost in ADR-115 to zero, at the price of a language-pack download.

## Phase II as built (12-06-2026, `claude/voice-phase-2`)

Phases 2c and 3 above, plus a settings rework. The rules are in the
[ADR-115 addendum](adr/115-voice-commands-use-the-browsers-own-speech-recognizer-and-the-microphone-is-allowed-for-this-origin-only.md);
this section is the map. Phase 2a ("again") and 2b (hold to talk) are still
not built.

### Who decides whether voice may listen

| File | Job |
|---|---|
| `voicePolicy.ts` | `resolveVoiceCapability({preference, online, ai, recognizer, localPack})` → `{mode, canListen, reason, processLocally, aiCommands, canDownloadPack}`. Pure. The table in the ADR, row for row in `voicePolicy.test.ts` |
| `voiceRuntime.ts` | reads the stores and the browser, calls the resolver (`readVoiceCapability`, `useVoiceCapability`) |
| `speech.ts` | `ListenPolicy.mayStart()` is asked before **every** `new SpeechRecognition()`; sets `processLocally`; `queryLocalSpeech` / `installLocalSpeech` wrap the on-device statics, feature-detected |
| `localPack.ts` | the language pack's state: unknown, unsupported, downloadable, downloading, available, failed |
| `VoiceHost.tsx` | the doors (mic, Alt+M, start, retry, confirm, run), the session token, abort on a policy change, Escape, tab hidden, unmount |

### What can be said

Everything from Phase 1, plus commands that take a number. The parser is a
fixed pattern per phrase (`matchVoiceCommand.ts`): digits or spoken numbers
("forty", "one hundred"), an optional unit, the whole sentence or nothing.
Out of range is refused with the range, never clamped.

| Say | Does | Needs |
|---|---|---|
| "brush size 40", "set brush size to forty pixels" | Brush size, 1 to 50 px | the Brush open |
| "opacity 60 percent" | Brush opacity, 1 to 100 % | the Brush open |
| "hardness 80" | Brush hardness, 0 to 100 % | the Brush open |
| "undo 3", "go back three" / "redo 2" | up to that many steps | something to undo or redo |
| "reset zoom", "actual size", "zoom to fit" | zoom back to 100 % | |
| "next photo", "previous photo" | moves through the gallery | more than one photo |
| "compare", "show original" | toggles compare | a photo |
| "go offline", "disable AI" | Online features off | |
| "what can I say", "help" | lists examples in the bubble | |
| a tool's name ("brush", "crop") | opens it, as before. A tool's own name now beats another tool's search keyword, so "brush" is the Brush and not ambiguous with Blur Brush | |

A command is declared next to its feature: `defineFeature({ voice: { aliases,
param, requires, confirm } })`. The registry stays metadata; the handlers are
in `voiceActions.ts`. `registry.test.ts` fails on a phrase claimed twice, a
phrase that collides with the starter table, a `{n}` without a `param`, and a
voice feature with no handler. A command with `confirm` re-checks its
`requires` when "yes" is heard, not only when it was first said.

**Your own phrases.** Settings › Security › Voice commands › "Your phrases":
up to 30, this device only (`localStorage` `image-horse-voice-phrases`). A
phrase cannot shadow a built-in or a tool name, and built-ins always win.

**Macros** (the plan's stretch item) were not built.

### Storage

| Key | Holds | Synced |
|---|---|---|
| `image-horse-voice-mode` | `off`, `local` or `browser` | no |
| `image-horse-voice-commands` | the old on/off key; read once, see the ADR | no |
| `image-horse-voice-phrases` | the user's own phrases and the command each runs | no |

No audio and no transcript is stored, logged, or sent to analytics. What was
heard lives in the bubble until it closes.

### Trying it without a microphone

`pnpm dev:playground` → **Voice** lab ([18-Testing](18-Testing.md)): a fake
recognizer, the real `VoiceHost`, switches for the setting, Online features
and the pack state, and fixture phrases. It is excluded from the production
build like the rest of the playground.

### Manual checklist: NOT RUN

None of these was run for this branch: it was built in a container with no
microphone. The automated tests use a fake recognizer, which proves the
wiring and the policy, and nothing about a real browser's on-device support.

| # | Check | Chrome | Edge | Safari | Firefox | Android Chrome | iOS Safari |
|---|---|---|---|---|---|---|---|
| 1 | Fresh profile: mic visible, press says how to turn voice on, no permission prompt | not run | not run | not run | not run | not run | not run |
| 2 | On-device only: status line reports the pack state truthfully | not run | not run | not run | not run | not run | not run |
| 3 | Download language pack, with Online features on; state reaches "available" | not run | not run | n/a? | n/a | not run | n/a? |
| 4 | On-device, Online features off, network cable out: "zoom in" runs | not run | not run | not run | n/a | not run | not run |
| 5 | On-device: DevTools Network shows no request while speaking | not run | not run | not run | n/a | not run | not run |
| 6 | Browser recognition with Online features off: blocked, no permission prompt | not run | not run | not run | n/a | not run | not run |
| 7 | Browser recognition + Online on: "brush size forty" with the Brush open | not run | not run | not run | n/a | not run | not run |
| 8 | Turn Online features off while listening: session ends at once | not run | not run | not run | n/a | not run | not run |
| 9 | Escape, tab switch, and a second fast press each end the session cleanly | not run | not run | not run | n/a | not run | not run |
| 10 | One microphone indicator only, gone when the bubble closes | not run | not run | not run | n/a | not run | not run |
| 11 | Screen reader: one announcement per state, not per word | not run | not run | not run | n/a | not run | not run |

Known unknowns for that pass: whether `available()` takes
`{ langs, processLocally }` exactly as written, whether `install()` needs a
user gesture on every browser, and the Phase 3 "why not now" list above
(Brave, ChromeOS, `language-not-supported` after install).

### Deferred

"zoom to 150 percent" (needs a set-zoom action), color by name, brightness
and the other adjustments, layers, feather, export format and quality (each
needs an action the app does not expose yet), "again", hold to talk, macros.
"undo 5" with three steps left undoes three and says "up to 5 steps".
