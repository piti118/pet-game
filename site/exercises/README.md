# Exercise packs

A pack is one JSON file: data only, never code. The pet, the coins and the saves know a pack only by its `id`.

| Field      | What it is                                                                                 |
| ---------- | ------------------------------------------------------------------------------------------ |
| `format`   | `1`                                                                                        |
| `id`       | Lowercase letters, digits and dashes. Saves point at it, so never change it once released. |
| `title`    | What the child sees on the desk                                                            |
| `language` | Such as `en` or `ja`                                                                       |
| `tags`     | Words a parent might look for                                                              |
| `levels`   | 1 to 20 levels, easiest first. Saves store the position, so only add new ones at the end.  |

Each level has a `name`, a `type` and number ranges written as `[lowest, highest]`:

| `type`  | She has to                                | Fields                                                                       |
| ------- | ----------------------------------------- | ---------------------------------------------------------------------------- |
| `count` | Put `answer` berries on the tray          | `answer`, optional `start` already there                                     |
| `more`  | Add until there are `answer`              | `answer`, `start`                                                            |
| `less`  | Take some off until `answer` are left     | `answer`, `extra` (how many too many)                                        |
| `share` | Share cookies so every plate has the same | `plates`: a list of `count` (2 or 3 plates), `each` and `weight` (how often) |

Optional on any level: `tray` (10 or 20 places) and `dots` (shows the answer as dots, for beginners).

`src/exercises.js` checks every pack before it is used and ignores fields it doesn't know. To add one, put the
file here and its name in `BUILT_IN` in that file.
