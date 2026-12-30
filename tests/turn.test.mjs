import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advance, dayOf } from '../site/src/clock.js';
import { fresh, read } from '../site/src/state.js';
import {
  canAdd,
  endTurn,
  freshTurn,
  isMathOpen,
  isOver,
  lookIn,
  mendTurn,
  minutesLeft,
  spend,
  startTurn,
} from '../site/src/turn.js';

const MIN = 6e4;
const at = (day, hour) => new Date(2027, 2, day, hour).getTime();
const usedUp = () => {
  const turn = freshTurn();
  spend(turn, 30 * MIN);
  return turn;
};

test('playing uses up a turn', () => {
  const turn = freshTurn();
  spend(turn, 29.5 * MIN);
  assert.deepEqual([minutesLeft(turn), isOver(turn)], [1, false]);
  spend(turn, 5 * MIN);
  assert.deepEqual([minutesLeft(turn), isOver(turn), turn.left], [0, true, 0]);
});

test('only a parent starts the next turn, however many days pass', () => {
  const S = { ...fresh(), turn: usedUp() };
  for (const day of [1, 2, 9]) {
    advance(S, at(day, 12));
    assert.ok(isOver(S.turn), `day ${day}`);
  }
  startTurn(S.turn, 10);
  assert.equal(minutesLeft(S.turn), 10);
  advance(S, at(10, 12));
  assert.equal(minutesLeft(S.turn), 10, 'minutes she did not use are kept');
});

test('a new turn keeps the choice about math', () => {
  const turn = { ...usedUp(), math: false };
  startTurn(turn, 20);
  assert.deepEqual([minutesLeft(turn), turn.math], [20, false]);
  startTurn(turn, 7);
  assert.equal(minutesLeft(turn), 20, 'only amounts on the buttons');
  startTurn(turn, 0);
  spend(turn, 500 * MIN);
  assert.deepEqual([minutesLeft(turn), isOver(turn)], [Infinity, false]);
  endTurn(turn);
  assert.ok(isOver(turn), 'a turn without a limit can be ended too');
});

test('math outlives the minutes, but not a parent who ends the turn', () => {
  const turn = usedUp();
  assert.ok(isMathOpen(turn));
  endTurn(turn);
  assert.equal(isMathOpen(turn), false);
  assert.equal(isMathOpen(mendTurn({ ...turn })), false, 'also after opening the game again');
  startTurn(turn, 10);
  spend(turn, 10 * MIN);
  assert.ok(isMathOpen(turn), 'the choice about math is kept for the next turn');
});

test('a turn ends once the phone was put away for an hour', () => {
  for (const minutes of [20, 0]) {
    const turn = freshTurn();
    startTurn(turn, minutes);
    lookIn(turn, at(1, 12));
    lookIn(turn, at(1, 12) + 59 * MIN);
    assert.equal(isOver(turn), false, 'a call or an errand');
    lookIn(turn, at(1, 11));
    assert.equal(isOver(turn), false, 'a clock that was set back');
    const later = mendTurn({ ...turn });
    lookIn(later, at(1, 13));
    assert.deepEqual([isOver(later), isMathOpen(later)], [true, true], `${minutes} minutes`);
  }
  const old = mendTurn({ given: 30, left: 5 * MIN, math: true });
  lookIn(old, at(9, 12));
  assert.equal(minutesLeft(old), 5, 'a save from before this rule');
});

test('during a turn a parent adds minutes, up to an hour', () => {
  const turn = usedUp();
  startTurn(turn, 10);
  spend(turn, 2 * MIN);
  assert.ok(canAdd(turn));
  startTurn(turn, 10);
  assert.deepEqual([minutesLeft(turn), turn.given], [18, 18]);
  assert.deepEqual(mendTurn({ ...turn }), turn, 'an amount that is on no button is kept');
  for (let i = 0; i < 4; i++) startTurn(turn, 30);
  assert.equal(minutesLeft(turn), 60);
  startTurn(turn, 0);
  startTurn(turn, 10);
  assert.equal(minutesLeft(turn), 10, 'after no limit there is nothing to add to');
});

test('odd values in a save become a normal turn', () => {
  for (const bad of [null, 7, {}, { given: -5, left: NaN, math: 'x' }, { given: 1e9, left: -1 }])
    assert.deepEqual(mendTurn(bad), freshTurn(), JSON.stringify(bad));
  assert.equal(minutesLeft(mendTurn({ given: 10, left: 1e15 })), 10);
  const over = { ...freshTurn(), given: 20, left: 0, math: false };
  assert.deepEqual(mendTurn(over), over);
});

test('the daily limit of version 2 becomes one turn, or no limit if there was none', () => {
  const { turn: _, ...old } = { ...fresh(), v: 2 };
  assert.deepEqual(read(old).turn, freshTurn(), 'a save from before the limit');
  const slept = { ...old, bedtime: { daily: 45, left: 0, from: at(1, 12), ended: true } };
  assert.deepEqual(read(slept).turn, freshTurn());
  const free = { ...old, bedtime: { daily: 0, left: 0, from: at(1, 12), ended: false } };
  assert.equal(minutesLeft(read(free).turn), Infinity);
});

test('the trail does not depend on turns', () => {
  const S = { ...fresh(), quilt: false, turn: usedUp() };
  advance(S, at(1, 12));
  Object.assign(S, { trail: 3, last: dayOf(at(1, 12)) });
  advance(S, at(2, 12));
  assert.equal(S.trail, 3);
  advance(S, at(3, 12));
  assert.equal(S.trail, 0);
});
