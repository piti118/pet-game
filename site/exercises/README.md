# Exercise packs

A pack is one JSON file: data only, never code. The pet, the coins and the saves know a pack only by its `id`.

| Field      | What it is                                                                                    |
| ---------- | --------------------------------------------------------------------------------------------- |
| `format`   | `1`                                                                                           |
| `id`       | Lowercase letters, digits and dashes. Saves point at it, so never change it once released.    |
| `title`    | What the child sees on the desk                                                               |
| `language` | Such as `en` or `ja`                                                                          |
| `tags`     | Words a parent might look for                                                                 |
| `levels`   | 1 to 20 levels, easiest first. Saves store the position, so only add new ones at the end.     |
| `practice` | Optional. One more level for each of `levels`, in the same order: the same idea, a bit harder |
| `boss`     | Optional. One big puzzle for each lock of a super boss, see `site/src/boss.js`                |
| `stage`    | Optional. How far along: grade and quarter, such as `1C`. Parents choose this first           |
| `about`    | Optional. One line for parents                                                                |
| `aloud`    | Optional. `true` says every question out loud by itself, for children who can't read yet      |
| `mix`      | Instead of `levels`: ids of other packs. Every question is a surprise from one of them        |

## Counting

Each level has a `name`, a `type` and number ranges written as `[lowest, highest]`:

| `type`  | She has to                                | Fields                                                                       |
| ------- | ----------------------------------------- | ---------------------------------------------------------------------------- |
| `count` | Put `answer` berries on the tray          | `answer`, optional `start` already there                                     |
| `more`  | Add until there are `answer`              | `answer`, `start`                                                            |
| `less`  | Take some off until `answer` are left     | `answer`, `extra` (how many too many)                                        |
| `share` | Share cookies so every plate has the same | `plates`: a list of `count` (2 or 3 plates), `each` and `weight` (how often) |

Optional on any level: `tray` (10 or 20 places) and `dots` (shows the answer as dots, for beginners).

## Puzzles

`numbers` is the range the game picks from. `extra` is how many tiles don't belong (0 to 3). `shown` is how many places
are filled in already. Fields in brackets can be left out.

| `type`     | She has to                                      | Fields                                                                                     |
| ---------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `grid`     | Make every row and column add up                | `numbers`, [`size` 2 or 3], [`shown`], [`extra`]                                           |
| `tower`    | Make each box from the two below                | `numbers`, [`rows` 3 or 4], [`op` `add` or `take`], [`shown`], [`extra`]                   |
| `cross`    | Type the numbers that make every line a sum     | `numbers`, [`big`: a range for two of the four], [`step`], [`carry`], [`back`]             |
| `story`    | Read a word problem and type its answer         | `about`: a list of ideas, `size` 1 to 5                                                    |
| `corners`  | Find corners that make the numbers between them | `numbers`, [`corners` 3 or 4], [`op`], [`shown`], [`extra`]                                |
| `equation` | Fill the gaps so it is true                     | `template`, `numbers`, `shown` (a range, for `?`), [`step`], [`extra`]                     |
| `pattern`  | Find what is missing                            | `rule`, `start`, `step`, [`length`], [`blanks`], [`times`], [`down`], [`extra`]            |
| `order`    | Line up cards                                   | `numbers`, [`form`], [`cards`], [`down`], [`by`], `to` (for `near`)                        |
| `secret`   | Work out which number each picture stands for   | `numbers`, [`pictures` 2 or 3], [`style` `chain` or `pairs`], [`extra`]                    |
| `lineup`   | Put friends in a row by the clues               | [`friends` 3 to 5]                                                                         |
| `basket`   | Pick cards that make the total                  | `numbers`, [`cards`], [`take`], [`step`], [`places` for cards such as 300, 40 and 7]       |
| `mystery`  | Cross out numbers until one fits every clue     | `numbers`, `clues` (which kinds), [`count`], [`cards` 6, 8, 9 or 12]                       |
| `path`     | Draw a way through squares                      | `rule` `sum`, `skip` or `visit`, `steps`, `numbers`, `by` (for `skip`), [`size`], [`down`] |
| `blocks`   | Build a number from hundreds, tens and ones     | `numbers`, [`swaps`: blocks traded for ten smaller ones, so the count matters]             |
| `hops`     | Get from one number to another in a few hops    | `start`, `hops` (sizes), `moves`, [`way` `up` or `down`], [`back`: too far, then back]     |
| `clock`    | Set the hands                                   | [`step` in minutes], [`later`: a range of steps]                                           |
| `ribbon`   | Cut a ribbon to a length                        | `length`, [`from`: where it starts], [`than`: longer or shorter than another], [`way`]     |
| `howmany`  | Count, find a group, or add and take away       | `rule` `see`, `find`, `ten`, `both` or `away`, `numbers`, [`look` `frame` or `sticks`]     |
| `most`     | Tap the group with more, or fewer               | `rule` `more` or `less`, `numbers`, [`groups` 2 or 3], [`sizes`: big and small ones]       |
| `long`     | Tap the longest or shortest ribbon              | `rule` `longest` or `shortest`, `lengths`, [`lined`: all start at the same place]          |
| `shape`    | Find a shape                                    | `rule` `name` or `corners`                                                                 |
| `turn`     | Find a turned piece, or fill a hole             | `rule` `same` or `hole`, [`flips`: wrong ones are flipped over]                            |
| `odd`      | Tap the one that doesn't belong                 | [`mixed` 0 to 2: how many other things differ too]                                         |
| `gather`   | Tap all that match                              | [`traits` 1 or 2], [`not`]                                                                 |
| `spot`     | Find a number, or the middle of two, on a line  | `start` (in tens of a unit), [`unit` 1, 5 or 10], [`half`]                                 |

- `back`: how many boxes (0 to 4) she can only find by taking away. `carry`: `false` keeps every sum without carrying.
- `about` of a story: `boxes` (pairs with equal sums), `share` (two equal halves), `match` (many small bags are two big
  ones), `train` (a long sum with friendly pairs), `ends` and `last` (last digits), `ways` (count every way), `small` (the
  smallest sum from digit cards). Sizes 1 to 4 are for rooms, 5 is for a boss. She only ever gets help with a smaller one.
- `template`: words with a space between. `_` is a gap for a tile, `__` a two-digit number made of digit cards, `?` a
  number the game picks, `!` the result (last, after `=`). Also `+ - ( ) = < >`. Example: `? - ( _ + _ ) = !`
- `rule` of a pattern: `shapes`, `step` (same jump), `grow` (each jump one more), `two` (add the last two), `double`
- `form` of an order: `number`, `sum`, `take`, `mixed`, or `near` (closest to a number first)
- `clues`: `more`, `less`, `hundreds`, `tens`, `ones`, `digits` (what they add up to), `up`, `down`

Any answer that is true counts, not only the one the game had in mind. `tests/puzzles.test.mjs` asks every built-in level
hundreds of times and judges the answers a second way. Write your own puzzles: don't copy them from books.

## Adding a pack

`src/exercises.js` checks every pack before it is used and ignores fields it doesn't know. To add one, put the
file here and its name in `BUILT_IN` in that file.
