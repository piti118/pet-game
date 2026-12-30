/* How much help she gets with one torch. Rules only, the board acts on them (world/board.js).
   Help makes her think and never fills in an answer. Nobody fails: after three misses an easier puzzle comes.
   Pressing Help or guessing must never be quicker than working it out. */
import { lookOf, usesTiles } from './index.js';

const EXAMPLE_AFTER = 2;
const EASIER_AFTER = 3;
const FEW = 4;
const TRIES = 40;

/** She has this until a torch is lit, also when the question changes on the way. */
export const freshTurn = () => ({
  misses: 0,
  missed: false, // was any answer wrong? Then this torch brings no star
  helps: 0, // how often she pressed Help since the last easier puzzle
  tryFirst: false, // Help waits until she has tried something
});

/** Could she find the answer by trying them all? Then a wrong answer brings another question. */
export const isGuessable = (q) => {
  if (q.options) return true;
  if (!usesTiles(q.kind)) return false;
  let ways = 1;
  for (let i = 0; i < q.answer.length; i++) ways *= q.tiles.length - i;
  return ways <= FEW;
};

const answerOf = (q) => {
  const said = q.options
    ? q.options[q.answer]
    : usesTiles(q.kind)
      ? q.answer.map((i) => q.tiles[i])
      : q.answer;
  return JSON.stringify(said);
};
/** One that works like `q` but has another answer, so that an example never gives hers away. */
export const anotherLike = (q, make) => {
  let found = make();
  for (let i = 0; i < TRIES && (answerOf(found) === answerOf(q) || lookOf(found) !== lookOf(q)); i++)
    found = make();
  return found;
};

/** She pressed Help: first a clue in words, later an example. A clue is no use to a child who can't read or hear it. */
export const askHelp = (turn, understandsWords = true) => {
  turn.tryFirst = true;
  return turn.helps++ || !understandsWords ? 'example' : 'clue';
};

/** A wrong answer. `next` is the question she goes on with, `example` whether one like it is shown first. */
export const miss = (turn, q) => {
  turn.missed = true;
  turn.tryFirst = false;
  if (++turn.misses >= EASIER_AFTER) {
    turn.misses = turn.helps = 0;
    return { next: 'easier', example: false };
  }
  return { next: isGuessable(q) ? 'another' : 'same', example: turn.misses === EXAMPLE_AFTER };
};
