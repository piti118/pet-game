/* Help must make her think. It never gives an answer away, and pressing or guessing never beats working it out. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allPacks, isPuzzle, nextPuzzle } from '../site/src/exercises.js';
import { anotherLike, askHelp, freshTurn, isGuessable, miss } from '../site/src/puzzles/help.js';
import { lookOf, usesTiles } from '../site/src/puzzles/index.js';
import { loadBuiltInPacks } from './packs.mjs';

loadBuiltInPacks();
const LEVELS = allPacks()
  .filter((pack) => !pack.mix)
  .flatMap((pack) =>
    [...pack.levels, ...pack.practice].filter(isPuzzle).map((level) => [`${pack.id}: ${level.name}`, level]),
  );
const PICK = { kind: 'howmany', options: [1, 2, 3], answer: 0 };
const BUILD = { kind: 'basket', cards: [1, 2, 3], answer: [true, true, false] };

test('help gives a clue first, then an example, and waits for a try in between', () => {
  const turn = freshTurn();
  assert.equal(turn.tryFirst, false);
  assert.equal(askHelp(turn), 'clue');
  assert.equal(turn.tryFirst, true);
  miss(turn, BUILD);
  assert.equal(turn.tryFirst, false);
  assert.equal(askHelp(turn), 'example');
});

test('a child who cannot read or hear the clue sees an example at once', () => {
  assert.equal(askHelp(freshTurn(), false), 'example');
});

test('help alone costs no star, a wrong answer does', () => {
  const turn = freshTurn();
  askHelp(turn);
  assert.equal(turn.missed, false);
  miss(turn, BUILD);
  assert.equal(turn.missed, true);
});

test('stuck: an example after two misses, an easier puzzle after three, however long it goes on', () => {
  const turn = freshTurn();
  for (let round = 0; round < 5; round++) {
    assert.deepEqual(miss(turn, BUILD), { next: 'same', example: false });
    assert.deepEqual(miss(turn, BUILD), { next: 'same', example: true });
    assert.deepEqual(miss(turn, BUILD), { next: 'easier', example: false });
    assert.equal(turn.missed, true, 'an easier puzzle does not bring the star back');
  }
});

test('trying every answer in turn does not work', () => {
  assert.ok(isGuessable(PICK));
  assert.ok(!isGuessable(BUILD));
  assert.equal(miss(freshTurn(), PICK).next, 'another');
});

const answerOnScreen = (q) =>
  JSON.stringify(
    q.options ? q.options[q.answer] : usesTiles(q.kind) ? q.answer.map((i) => q.tiles[i].t) : q.answer,
  );
test('an example works like her puzzle but never has the same answer', () => {
  for (const [name, level] of LEVELS)
    for (let i = 0; i < 40; i++) {
      const q = nextPuzzle(level);
      const other = anotherLike(q, () => nextPuzzle(level));
      assert.notEqual(answerOnScreen(other), answerOnScreen(q), `${name}: ${JSON.stringify(q)}`);
      assert.equal(lookOf(other), lookOf(q), `${name}: ${JSON.stringify(q)}`);
    }
});
