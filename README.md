# Moko

A small virtual pet game for a child of about 6. Feed, bathe, play with and sing to a 3D pet, earn coins on a math
adventure and for good habits, and run a little market stall. A parent side behind a PIN sets where she starts and
what things cost, and gives her minutes to play.

It is a web app that works without internet once opened: <https://piti118.github.io/pet-game/>. Everything is saved on
the phone it is played on. Nothing is sent anywhere.

## Put it on a phone

Open the link, then add it to the Home Screen (iPhone: Safari, Share, Add to Home Screen) **before** playing. On an
iPhone the browser and the Home Screen app keep separate progress. Open it once with internet on so it can store itself.

## Work on it

Node 22 or newer. There is nothing to install.

```sh
npm start        # play the source at http://localhost:8000 (no offline copy)
npm test         # saves, time, PIN puzzle, exercise packs and every puzzle's answers
npm run preview  # the built game, with the offline copy
```

`tests/browser/run.mjs` plays the built game in a phone-sized Chromium. It needs Playwright on your machine.

| Where                    | What                                                                                                            |
| ------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `site/src/app.js`        | Every screen, and what each tap does                                                                            |
| `site/src/world/`        | The 3D pets, their clothes and the care games                                                                   |
| `site/src/world/look.js` | What surfaces feel like: mochi, velvet, cloth. Ask for a `look` instead of writing a new shader                 |
| `site/pictures/`         | Every icon. Taken from the models in `scripts/pictures/`, never drawn by hand                                   |
| `site/src/puzzles/`      | The rules of every puzzle: making one, checking it, giving help. The boards are in `world/board.js`             |
| `site/src/journey.js`    | The math map: which cave comes next, what opens, stars and coins. Drawn by `adventure.js`, set up in `setup.js` |
| `site/src/state.js`      | What a save looks like, and how old ones are upgraded                                                           |
| `site/src/storage.js`    | Keeping the save on the phone, spare copies and backup codes                                                    |
| `site/src/turn.js`       | The minutes of play a parent gives her when handing over the phone, and what happens after                      |
| `site/src/tickets.js`    | What a finished math room gives for the play market, and what a ticket pays for                                 |
| `site/src/daytime.js`    | The real time: the clock's hands and words, and which sky it is. Drawn by `world/sky.js`, `world/clockface.js`  |
| `site/src/catalog.js`    | Pets, items, prices and recipes                                                                                 |
| `site/src/decor.js`      | What stands in the playroom, and what it costs in rooms of math. The toys are in `world/toys.js`                |
| `site/exercises/`        | Lessons, as [exercise packs](site/exercises/README.md): data, separate from the game                            |
| `site/sw.js`             | The offline copy. `scripts/build.mjs` gives it the list of files                                                |

## Release

Push to `main`. GitHub Actions runs the tests, builds the site and publishes it to GitHub Pages. Phones pick
up the new version the next time the game is opened with internet on. Progress is kept: see the rules at the top of
`site/src/state.js` before changing anything that is saved.

To undo a release, revert the commit and push. Don't go back past a change of `SAVE_VERSION`.

## Made with

[three.js](https://threejs.org) r128 (MIT) and [Zen Maru Gothic](https://github.com/googlefonts/zen-marugothic) (OFL),
both included so the game works offline.
