import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STEPS, createPace } from '../site/src/world/pace.js';

/* Plays `frames` frames on a phone that needs `cost(step)` milliseconds for one. Returns the steps it went through. */
const play = (cost, frames = 2000) => {
  const seen = [0];
  let step = STEPS[0];
  const pace = createPace((next) => {
    step = next;
    seen.push(STEPS.indexOf(next));
  });
  for (let i = 0; i < frames; i++) pace.frame(cost(STEPS.indexOf(step)));
  return seen;
};

test('a fast phone keeps the full picture', () => {
  assert.deepEqual(
    play(() => 16.7),
    [0],
  );
});

test('a slow phone gets a lighter picture, and no lighter than it needs', () => {
  assert.deepEqual(
    play((step) => [40, 30, 17, 17][step]),
    [0, 1, 2],
  );
  assert.deepEqual(
    play((step) => [90, 70, 50, 30][step]),
    [0, 1, 2, 3],
  );
});

test('a phone that holds its own speed down keeps the full picture', () => {
  assert.deepEqual(
    play(() => 33.3),
    [0, 1, 2, 3, 0],
  );
});

test('one slow moment changes nothing', () => {
  let i = 0;
  assert.deepEqual(
    play(() => (i++ % 10 ? 16.7 : 120)),
    [0],
  );
});
