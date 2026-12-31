# ADR-126: Voice listens in the interface language, and English always works

- **Status:** **Accepted 2026-12-28 (ADR checklist, d24b-voicelang)**. The locale rule (question 1) is the recommended answer of card d28-voicelang, not saved yet; its commit can be reverted alone.
- **Date:** 2026-12-28
- **Deciders:** Chris
- **Supersedes:** — (extends [ADR-115](115-voice-commands-use-the-browsers-own-speech-recognizer-and-the-microphone-is-allowed-for-this-origin-only.md); the language is [ADR-125](125-interface-language-is-a-synced-preference-and-marketing-language-is-the-url.md)'s)

## Context

The editor speaks Spanish and French (ADR-125, Beta), but Voice does not. Its
recognizer always listens for English, its rules know English words, and its
bubble and help sheet are English. A person who set the editor to Spanish has
to press a button that says "Voz" and then speak English to it.

What must hold: fixed rules and no AI (ADR-115), a phrase that isn't known
matches nothing, deletes ask first, and no new audio destination.

No saved format changes. There is no new preference and nothing new is stored.

## Decision

**Voice follows `Preferences.language`. Spanish and French words sit in the
dictionaries beside the English, and English commands work in every language.**

1. **What the recognizer listens for.**

   | Interface | Recognizer language |
   | --- | --- |
   | English (US or UK) | as before: the browser's own English, else `en-US` |
   | Spanish | the browser's first `es-` plus a country (`es-MX`), else `es-US` |
   | French | the browser's first `fr-` plus a country (`fr-CA`), else `fr-FR` |

   Only a two-letter country counts. `es-419` is a real browser language that
   speech services don't take, so it falls to `es-US`.
2. **Where the words are.** `shared/i18n/editor/{en-US,es,fr}/voiceWords.ts`. Each
   command is one key. Its English is the phrase the existing matcher knows;
   its Spanish or French is a list of ways to say it, with the same
   `{variables}`.
3. **How they match.** A Spanish or French phrase has to fit one of those lists
   whole, after accents and case are dropped. It is then said to the *existing*
   English matcher, which stays the only thing that makes a command. So the
   steps, limits, undo and ask-first rules are the same in all languages.
   If nothing fits, the phrase is tried as English.
4. **Joining** (ADR-115 §4) works the same: "y" and "et" join canvas edits.
   Anything else joined matches nothing.
5. **Deletes.** "Sí" and "oui" say yes, as "yes" does. Every other answer is a
   no. "Otra vez" and "encore" never repeat a delete.
6. **What it shows.** The bubble, the help sheet and the reasons why something
   didn't run are translated. The help sheet says that Spanish and French are
   machine-made, with a Beta badge and the corrections link.

## Alternatives considered

- **A second matcher per language**, producing commands itself. Rejected: three
  copies of the limits and the ask-first rule, which would drift apart.
- **A speech-language setting of its own.** Rejected: it is a new preference
  and a format bump for a choice the interface language already answers.
- **Follow the browser's language, not the interface's.** Rejected: a Mexican
  browser with the editor set to English would stop hearing English.
- **Translate the phrase with a model or a service.** Rejected: ADR-115 keeps
  Voice free of AI, and the words would leave the tab.
- **Listen for two languages at once.** Not possible: the browser's recognizer
  takes one `lang`.

## Pre-mortem (mandatory)

It is June. A Spanish speaker said something ordinary and lost work. How?

- **A phrase meant one thing and did another.** The lists are machine-made, so
  this is the likely one. A test says every phrase in every list and checks
  that it gives the command its English gives, and that no phrase fits two
  commands. That catches our mistakes, not a phrase that means something else
  to a native speaker. For that: the Beta badge, the corrections link, one undo
  step per edit, and "delete all" asking first.
- **"No" was lost.** "No borres eso" must never delete. A phrase with a Spanish
  or French refusal in it is refused whole, before anything is matched.
- **English stopped working.** An English speaker with a Spanish recognizer
  gets worse hearing, because the browser listens for Spanish. The matcher
  still takes the English words, and typing them works. Setting the editor
  back to English restores everything.

To undo it: revert the branch. Nothing was stored, so nothing needs migrating.

## Consequences

- A new voice command needs its Spanish and French words, or the parity test
  is red. A new tool is reached by its translated name with nothing to add.
- Nobody who speaks Spanish or French natively has read the words, and no real
  microphone has heard them. `reviewed` in each dictionary stays `false`.
- "This device only" needs the language's own speech pack. Changing the
  interface language can mean downloading one. Until then Voice says so, and
  never falls back to the browser's service.
- The phone surface is untouched: no mic there, as before.

## As built, week of 12-28-2026

| | As built |
| --- | --- |
| **Which Spanish, which French** | The table in point 1, as written: the browser's own `es-XX` or `fr-XX`, else `es-US` or `fr-FR` (#759) |
| **Command words** | Shapes, the photo, layers, every tool by name, crop, resize and export, in `voiceWords.ts` (#759, #769, #773) |
| **The list of 901 phrases** | What people say, each with the command it must run or nothing, in the four languages. One test says them all. It is a ratchet: 103 missed at first, none now, and a miss turns the test red (#766, #775) |
| **More than one guess** | The browser's other guesses are read too. Two that name different commands are both offered and neither runs. A "no" among them always cancels a delete (#766) |
| **The bubble** | What it heard, then what it will do (#766) |
| **Changing the language with the mic on** | The half-heard phrase is dropped and it listens again in the new language (#766, #775) |

**No real recognizer has heard the Spanish or French.** Every test hands the words over in writing. How often a browser
hears them right is not known.
