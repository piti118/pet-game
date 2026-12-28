# Working on this repo

- **Never lose progress.** Saves live on phones, under the key `moko2`. Read the rules at the top of
  `site/src/state.js` before touching anything that is saved, and never edit files already in `tests/saves/`.
- No dependencies and no bundler: plain ES modules, and everything the game loads is in `site/`. It must work offline,
  so never load anything from another address.
- The repo and the site are public. Keep names and personal details out of code, commits and pages.
- Lessons are data in `site/exercises/`. The pet, coins and saves only know a pack's id and a level number.
- Run `npm test`, and `node tests/browser/run.mjs` for anything she can see or tap.
- Format with Prettier (settings in `.prettierrc.json`).
- Pushing to the default branch releases to real phones.
