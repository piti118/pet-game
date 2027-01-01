/* The super boss: keys come from rooms, open locks stay open, and it never stands in her way. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ICON } from '../site/src/art.js';
import { BOSSES, LOCK_PAY, bossBehind, bossOf, lockLevel, openLock, prizesOf } from '../site/src/boss.js';
import { DECOR, isForSale, isToy } from '../site/src/decor.js';
import {
  REPLAY_PAY,
  finishRoom,
  freshPath,
  isFinished,
  landOf,
  mendPath,
  STOPS,
} from '../site/src/journey.js';
import { fresh, read } from '../site/src/state.js';
import { loadBuiltInPacks } from './packs.mjs';

loadBuiltInPacks();
const ID = 'mines';
const { stop: CAVE } = BOSSES[ID];
const at = (extra) => ({ ...freshPath(), at: CAVE, check: null, ...extra });

test('every boss sits in its own land, has locks, and its prize can be shown but not bought', () => {
  for (const [id, { stop, prize }] of Object.entries(BOSSES)) {
    assert.equal(landOf(stop).id, id);
    assert.equal(bossBehind(stop), id);
    assert.ok(bossOf(freshPath(), id).locks > 0);
    assert.ok(Number.isInteger(bossOf(freshPath(), id).rooms));
    assert.ok(DECOR[prize] && isToy(prize) && !isForSale(prize) && ICON[prize], prize);
  }
  assert.equal(bossOf(freshPath(), 'constructor'), null);
});

test('two rooms give a key, and a lock needs one', () => {
  const path = at();
  const seen = [];
  for (let room = 1; room <= 6; room++) {
    finishRoom(path, CAVE, room, 5);
    const { keys, canPlay } = bossOf(path, ID);
    seen.push([keys, canPlay]);
  }
  assert.deepEqual(seen, [
    [0, false],
    [1, true],
    [1, true],
    [2, true],
    [2, true],
    [3, true],
  ]);
});

test('one quick room of an easy cave gives every key', () => {
  const path = at({ easy: [CAVE] });
  assert.equal(bossOf(path, ID).keys, 0);
  finishRoom(path, CAVE, 0, 3);
  assert.equal(bossOf(path, ID).keys, 3);
});

test('each lock asks its own puzzle, pays once, and the last one brings the prize', () => {
  const path = at({ rooms: { [CAVE]: [0, 1, 1, 1, 1, 1, 1] } });
  const asked = [];
  for (let i = 0; i < 3; i++) {
    assert.deepEqual(prizesOf(path), []);
    asked.push(lockLevel(path, ID));
    assert.deepEqual(openLock(path, ID), { pay: LOCK_PAY, won: i === 2 });
  }
  assert.equal(new Set(asked).size, 3);
  assert.ok(asked.every((level) => level.size === 5));
  assert.deepEqual(prizesOf(path), [BOSSES[ID].prize]);
  assert.ok(lockLevel(path, ID), 'she can go on for fun');
  assert.deepEqual(openLock(path, ID), { pay: REPLAY_PAY, won: false });
  assert.equal(path.boss[ID], 3);
  assert.equal(path.today.rooms, 4, 'each counts as math done today');
});

test('a boss nobody fights closes nothing', () => {
  const rooms = Object.fromEntries(STOPS.map((stop) => [stop, Array(10).fill(3)]));
  assert.ok(isFinished(at({ at: STOPS.at(-1), rooms })));
});

test('open locks survive a save, and nonsense does not', () => {
  const path = at({ boss: { [ID]: 2 } });
  assert.deepEqual(read(JSON.parse(JSON.stringify({ ...fresh(), path }))).path.boss, { [ID]: 2 });
  assert.equal(bossOf(path, ID).open, 2, 'also when the keys are gone');
  assert.deepEqual(mendPath({ boss: { [ID]: 99, other: 1, '<b>': 1, castle: -1, x: 'a' } }).boss, {
    [ID]: 6,
    other: 1,
  });
  assert.equal(bossOf(mendPath({ boss: { [ID]: 99 } }), ID).open, 3);
  assert.deepEqual(mendPath({ boss: 'no' }).boss, {});
  assert.deepEqual(mendPath({}).boss, {});
});
