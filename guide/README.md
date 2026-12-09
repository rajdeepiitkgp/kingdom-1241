# The code guide

A study guide to the Kingdom 1241 website, written for someone who can write "hello world": what every part does, why it was built that way, and how to explain it in a job interview. It is a [Starlight](https://starlight.astro.build) site (Astro), kept in this folder with its own `package.json` so the website's dependencies stay untouched, and published to GitHub Pages by `.github/workflows/guide.yml` whenever `guide/` changes on `main`.

## Run it

```sh
cd guide
npm install
npm run dev        # http://localhost:4321/kingdom-1241/en/, reloads on save
npm run build      # what CI runs: fails on a broken link between chapters
npm run preview    # serves the built site
```

## Where things are

| Path | What |
| --- | --- |
| `src/content/docs/` | One folder per language: `en/` (the English chapters, the source) and `tr/` (Turkish). In each, one folder per part (`start-here/`, `big-picture/`, …), one `.mdx` file per chapter, and `index.mdx`, the home page with the map of parts. |
| `astro.config.mjs` | Title, languages, sidebar (one group per part), diagrams, link check, fonts, and the redirects from the English addresses before the move to `/en/` (made from the file list). A new part gets a sidebar group here and a row on the home page's map. |
| `src/components/` | `OneMinute`, `TryIt`, `QA` and `CodeLink`, used by every chapter; `Footer` adds the copyright line. |
| `src/styles/guide.css` | Colours (the site's gold), the three typefaces, the chapter boxes, diagram sizing. |

## A chapter

Every chapter has the same shape, in this order:

1. Front matter: `title`, a one-line `description`, `sidebar.order`.
2. `<OneMinute>`: the chapter in one paragraph.
3. At least one Mermaid diagram (a ```` ```mermaid ```` block). Keep it at most 600 px wide on desktop: prefer `flowchart TB`, short labels, and stack unconnected boxes with `~~~`. Diagrams keep their natural size, so a wide one scrolls sideways on a phone rather than shrinking.
4. The explanation: short sections, plain words, one idea per paragraph. Starlight's asides (`<Aside>`), cards, tabs, steps and tables for variety.
5. **Where to look in the code**: `<CodeLink path="src/…" />`, path from the repository root, a trailing `/` for a folder.
6. `<TryIt>`: something safe to do locally. Never a script from `scripts/` (they use the production keys in `.env.local`) and never anything that writes to the live site.
7. **Interview questions**: two to four `<QA q="…">` with a good answer each.
8. **Read more** (when a topic is too big for the chapter): `<LinkCard>`s to good references, naming the section to read.

## Languages

The guide is written in English, under `src/content/docs/en/` and the address `/kingdom-1241/en/`. Turkish is a translation under `src/content/docs/tr/` (`/kingdom-1241/tr/`), with the same folders and file names; the reader picks the language from the menu at the top. A chapter without a Turkish file opens in English with Starlight's own "not translated yet" notice, so a new English chapter can wait for its translation. English sat at the root until Dec 2026; its old addresses lead to the new ones, so links shared before still work. A test keeps the folder to one folder per language.

- **A translated chapter keeps the English one's shape**: the same sections, tables, diagrams, questions and `CodeLink`s. Code, file names, commands and quoted test names stay English; textbook names of algorithms stay English too, since that is what an interviewer says.
- **Its imports are the English ones** (`../../../../components/…`), and its links go to the Turkish chapters: `/kingdom-1241/tr/big-picture/the-pieces/`. Slugs stay English. A link to a chapter that isn't translated yet is fine: it opens the English text under the Turkish address.
- **Its stamp names the English text it was made from**: one line `{/* en: 0123456789ab */}` after the imports. When you change an English chapter that has a translation, bring the Turkish one in line and renew the stamp; `tests/architecture/guide-translations.test.ts` (in the website's own test run) fails until then and prints the stamp to paste. It also compares the shape and the links.
- The labels of the chapter boxes ("In one minute", "Try it yourself"), the footer line and the sidebar's part names are translated in `src/components/` and `astro.config.mjs`.
- Another language is a `locales` entry in `astro.config.mjs`, its sidebar names, the labels in the components, a folder next to `en/` and `tr/` and its code in the test's `LANGUAGES`.

## Rules

- **Every fact is checked against the code** before it goes in: names, numbers, times, who may do what. Write what the code does, not what it probably does.
- **Updated with the code.** A pull request that changes something a chapter explains updates that chapter, and a new feature or page gets its own chapter (or a section of its part) in the same pull request, like its tests and its tour. A new named algorithm or technique also gets a row on `en/big-picture/algorithms.mdx`, and counts the guide states (tables, migrations, tests, pages; `en/start-here/the-project.mdx` and the glossary) are corrected when they change. `tests/architecture/guide-code-links.test.ts` (in the website's own test run) fails when a `CodeLink` points at a file that no longer exists.
- **Links between chapters start with the base path and the language**: `/kingdom-1241/en/big-picture/the-pieces/`. The link check refuses relative links and fails the build on a broken one; the translations test fails on a link that leaves its language.
- **Nothing secret**: no keys, passwords, battle-plan content, player data or production addresses beyond what the repository already shows.
- **The kingdom's website never links to the guide.** The guide may link to the repository and describe the site.
- The guide is not indexed by search engines (`robots` meta tag) and, like the code, is not open source.
