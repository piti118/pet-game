/* What she watches has to be true: every example ends solved, by moves she could make, and its sums are right. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allPacks, isPuzzle, nextPuzzle } from '../site/src/exercises.js';
import { play, usesTiles } from '../site/src/puzzles/index.js';
import { showSteps } from '../site/src/puzzles/show.js';
import { loadBuiltInPacks } from './packs.mjs';

loadBuiltInPacks();
const LEVELS = allPacks()
  .filter((pack) => !pack.mix)
  .flatMap((pack) =>
    [...pack.levels, ...pack.practice, ...pack.boss]
      .filter(isPuzzle)
      .map((level) => [`${pack.id}: ${level.name}`, level]),
  );
const ROUNDS = 25;
const worked = (side) => {
  let total = 0;
  for (const [, sign, n] of side.matchAll(/([+-]?) ?(\d+)/g)) total += sign === '-' ? -n : +n;
  return total;
};

for (const [name, level] of LEVELS)
  test(`the example of ${name} is right`, () => {
    for (let round = 0; round < ROUNDS; round++) {
      const q = nextPuzzle(level);
      const steps = showSteps(q);
      const context = JSON.stringify({ q, steps });
      let state = play.start(q);
      for (const step of steps) {
        assert.ok(!/undefined|NaN|null/.test(step.say), context);
        if (step.touch?.tile !== undefined) {
          assert.equal(state[step.touch.slot], null, context);
          assert.ok(!state.includes(step.touch.tile), context);
        }
        if (step.state !== undefined) state = step.state;
        if (/^[\d ()+-]+ = [\d ()+-]+$/.test(step.say) && !step.say.includes('(')) {
          const [left, right] = step.say.split(' = ');
          assert.equal(worked(left), worked(right), context);
        }
      }
      assert.ok(play.right(q, state), context);
      if (usesTiles(q.kind)) assert.ok(steps.length >= q.answer.length, context);
    }
  });
