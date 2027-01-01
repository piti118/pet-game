/* Every kind of puzzle a pack can ask for (see exercises/README.md). Rules only, nothing about the screen:
   the boards she touches are drawn in world/board.js. */
import { BOARDS } from './boards.js';
import { CROSS } from './cross.js';
import { PICTURES } from './pictures.js';
import { TILES, broken, tellTiles } from './tiles.js';

/* All tile puzzles share one way to play: `state[slot]` is the tile lying there, or null. */
const TILE_PLAY = {
  start: (q) => q.answer.map(() => null),
  ready: (q, at) => !at.includes(null),
  right: (q, at) => !at.includes(null) && !broken(q, at).length,
  help: (q, at) => {
    const slot = at.findIndex((t, i) => t !== q.answer[i]);
    if (slot < 0) return at;
    return at.map((t, i) => (i === slot ? q.answer[i] : t === q.answer[slot] ? null : t));
  },
  tell: tellTiles,
};
export const PUZZLES = {
  ...Object.fromEntries(Object.entries(TILES).map(([kind, rules]) => [kind, { ...TILE_PLAY, ...rules }])),
  ...BOARDS,
  ...CROSS,
  ...PICTURES,
};
export const usesTiles = (kind) => Object.hasOwn(TILES, kind);

const TRIES = 20000;
/** A new question for a checked level, or null if its numbers leave no puzzle to make. */
export const makePuzzle = (type, level, random = Math.random) => {
  for (let i = 0; i < TRIES; i++) {
    const q = PUZZLES[type].make(level, random);
    if (q) return q;
  }
  return null;
};
/** Puzzles that look or work alike share a name, so she sees how each one goes only once. */
export const lookOf = (q) =>
  [
    q.kind,
    q.rule,
    q.op,
    q.style,
    q.look,
    q.flips && 'flips',
    q.count && 'count',
    q.later && 'later',
    q.other && 'than',
    q.between && 'half',
    q.back && 'back',
  ]
    .concat(q.to !== undefined && q.to !== null ? 'near' : [])
    .concat(q.tokens && !q.tokens.some((t) => t.op === '=') ? 'true' : [])
    .filter((x) => typeof x === 'string')
    .join('-');
export const play = {
  ask: (q) => PUZZLES[q.kind].ask(q),
  how: (q) => PUZZLES[q.kind].how(q),
  start: (q) => PUZZLES[q.kind].start(q),
  ready: (q, state) => PUZZLES[q.kind].ready(q, state),
  right: (q, state) => PUZZLES[q.kind].right(q, state),
  help: (q, state) => PUZZLES[q.kind].help(q, state),
  tell: (q, state) => PUZZLES[q.kind].tell(q, state),
};
