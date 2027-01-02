# Spanish and French, for whoever looks after them

No native speaker has read the Spanish or the French yet. Both wear a Beta badge until one has.

| File | For |
| --- | --- |
| [review-es.md](review-es.md), [review-fr.md](review-fr.md) | **A native reader. Start here.** The words to settle, the lines people see most, then links to the other parts. Send them these two |
| `review-es-2.md` … `review-fr-6.md` | Every other line, with its English and where it shows |
| `shots/` | A picture of each page and panel |
| [GLOSSARY.md](../../shared/i18n/GLOSSARY.md) | The tone, and one word for each thing |

The words themselves are in `shared/i18n/editor/` (the editor), `marketing/src/i18n/` (the site) and
`marketing/src/posts/{es,fr}/` (the blog).

## A correction becomes an edit

1. It arrives from the Contact page's Translation topic with the language, the page, the line's name, what it says now
   and what it should say. "Send a correction" fills in what it knows; from the editor that is sometimes only "Editor".
2. Find the line by its name: `editor/tools/tools.crop.title` is the key `tools.crop.title` in
   `shared/i18n/editor/es/tools.ts`, and `site/legal/…` is in `marketing/src/i18n/es/legal.ts`. Without a name, search for
   the words.
3. Change it. Keep every `{variable}` and `<tag>`.
4. Run the three checks below. If the correction changes a glossary word, change it in `shared/i18n/glossary.ts`, and the
   glossary check lists the other lines that say it the old way.
5. If the same person corrects a whole part, say so in the pull request. `reviewed` in the dictionary, and the Beta badge
   with it, changes only once a native speaker has read all of it.

## The checks

| Command | It says | Fails the gate? |
| --- | --- | --- |
| `pnpm i18n:glossary` | A line that says a glossary word another way. `node scripts/i18n/glossary.mjs --list` prints the ones waiting for a reader; a line allowed on purpose goes in `glossaryAllowed.ts` | Yes |
| `pnpm i18n:stale` | Translations whose English changed since | No, it warns |
| `pnpm exec playwright test e2e/i18n-fit.spec.ts` | A label cut off or too wide in the editor or on the phone, in Spanish and French. English is not measured | Yes |

- **Changed some English?** Read the lines `i18n:stale` names. Fix the translations, or leave them if they are still right,
  then `pnpm i18n:stamp <line>`.
- **Added a line?** Translate it, then `pnpm i18n:stamp`.
- **A label doesn't fit?** Give it room first. A shorter word is a native reader's choice.

## Making the reader's files again

`pnpm i18n:pack` writes the `review-*` files and the pictures again, in about three minutes. Do it before sending them to
somebody, if the words have moved since. Do not edit the review files to change a word: they are written from the
dictionaries. A reader may still send a pull request on them, and somebody carries it over by hand.
