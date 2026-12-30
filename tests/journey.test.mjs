import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getPack } from '../site/src/exercises.js';
import {
  LANDS,
  PUZZLES_IN_ROOM,
  SKILLS,
  STOPS,
  besideHer,
  canPlayRoom,
  doorsOf,
  doneIn,
  finishRoom,
  freshPath,
  isFinished,
  isGate,
  isOpen,
  mendPath,
  knows,
  move,
  nextRoom,
  oldPuzzles,
  practice,
  practiceOf,
  reached,
  roomsOf,
  startAt,
  suggest,
} from '../site/src/journey.js';
import { reviewed } from '../site/src/review.js';
import { loadBuiltInPacks } from './packs.mjs';

loadBuiltInPacks();
const [COUNT, SHAPES] = STOPS;
const [ADD, COMPARE, PATTERNS, GATE] = STOPS.slice(8);
const EARLY = 'puzzle-1b-mix';
const checked = (extra) => ({ ...freshPath(), check: null, ...extra });
const play = (path, stop, right = 4) => finishRoom(path, stop, nextRoom(path, stop), right);

test('every stop is a pack of its land, and only gates are mixes', () => {
  for (const land of LANDS)
    for (const stop of land.stops) {
      assert.equal(getPack(stop)?.stage, land.stage, stop);
      assert.equal(getPack(stop).mix, isGate(stop), stop);
    }
  for (const [, caves] of Object.values(SKILLS)) for (const stop of caves) assert.ok(STOPS.includes(stop));
});

test('one path from the first cave to the last gate, one door at a time', () => {
  const path = checked({ at: COUNT, from: COUNT });
  let rooms = 0;
  while (!isFinished(path)) {
    const stop = path.at;
    const after = STOPS[STOPS.indexOf(stop) + 1];
    if (after) assert.equal(isOpen(path, after), false, `${after} waits for ${stop}`);
    const room = nextRoom(path, stop);
    assert.ok(canPlayRoom(path, stop, room));
    if (room) assert.equal(canPlayRoom(path, stop, room + 1), false);
    finishRoom(path, stop, room, 3);
    assert.ok(++rooms < 250);
  }
  assert.equal(
    rooms,
    STOPS.reduce(
      (sum, stop) => sum + (isGate(stop) ? 1 : getPack(stop).levels.length + getPack(stop).practice.length),
      0,
    ),
  );
  assert.equal(path.at, STOPS.at(-1));
});

test('a new room pays 6 to 10, a replay 2, and stars never go down', () => {
  const path = checked();
  assert.deepEqual(finishRoom(path, ADD, 1, PUZZLES_IN_ROOM), { stars: 3, pay: 10, moved: '' });
  assert.deepEqual(finishRoom(path, ADD, 1, 0), { stars: 1, pay: 2, moved: '' });
  assert.equal(path.rooms[ADD][1], 3);
  assert.equal(finishRoom(path, ADD, 2, 3).pay, 8);
  assert.equal(finishRoom(path, ADD, 3, 0).pay, 6);
  assert.equal(path.today.rooms, 4);
});

test('a replay pays 2 more for each new star, and only once', () => {
  const path = checked();
  const pay = (right) => finishRoom(path, ADD, 1, right).pay;
  assert.deepEqual([pay(0), pay(3), pay(5), pay(5), pay(0), pay(5)], [6, 4, 4, 2, 2, 2]);
  const other = checked();
  finishRoom(other, ADD, 1, 0);
  assert.equal(finishRoom(other, ADD, 1, 5).pay, 6);
});

test('the first three rooms move her ahead or back, once', () => {
  const start = (at) => startAt(freshPath(), { at, easy: [] });
  const ahead = start(ADD);
  play(ahead, ADD, 5);
  play(ahead, ADD, 5);
  assert.equal(play(ahead, ADD, 5).moved, 'ahead');
  assert.deepEqual([ahead.at, ahead.check], [COMPARE, null]);
  assert.ok(canPlayRoom(ahead, ADD, 4), 'the rooms she skipped stay open');
  for (let i = 0; i < 3; i++) play(ahead, COMPARE, 5);
  assert.equal(ahead.at, COMPARE);

  const back = start(COMPARE);
  for (let i = 0; i < 3; i++) play(back, COMPARE, 0);
  assert.equal(back.at, ADD);
  assert.ok(isOpen(back, COMPARE), 'a cave she has been in never closes');
  while (back.at === ADD) play(back, ADD);
  assert.equal(back.at, COMPARE, 'and she goes on where she was');

  const first = start(ADD);
  for (let i = 0; i < 3; i++) play(first, ADD, 0);
  assert.equal(first.at, EARLY, 'a child who starts at 1C can go back to the lands before it');
  const fine = start(COMPARE);
  for (let i = 0; i < 3; i++) play(fine, COMPARE, 4);
  assert.deepEqual([fine.at, fine.check], [COMPARE, null]);
});

test('a child who was playing before the early lands came is not sent there, and they pay little', () => {
  // A save from before has no `from`.
  const { from, ...old } = { ...freshPath(), asked: true };
  const path = mendPath(old);
  assert.equal(from, ADD);
  for (let i = 0; i < 3; i++) play(path, ADD, 0);
  assert.deepEqual([path.at, path.check], [ADD, null]);
  assert.ok(isOpen(path, COUNT), 'she may play there');
  assert.equal(play(path, COUNT, 5).pay, 2);
  assert.equal(play(path, ADD, 5).pay, 10);
  assert.equal(path.at, ADD);
});

test('a child who is just starting gets full pay, also after moving back', () => {
  const path = startAt(freshPath(), { at: COUNT, easy: [] });
  assert.equal(play(path, COUNT, 5).pay, 10);
  const moved = checked();
  move(moved, -8);
  assert.deepEqual([moved.at, play(moved, COUNT, 5).pay], [COUNT, 10]);
  startAt(moved, { at: PATTERNS, easy: [] });
  assert.equal(play(moved, COUNT, 5).pay, 10, 'a cave that was hers stays hers');
});

test('an easy cave has one quick room, unless she has begun its rooms', () => {
  const path = checked({ easy: [ADD, COMPARE], rooms: { [COMPARE]: [0, 2] } });
  assert.deepEqual(roomsOf(path, ADD), [0]);
  assert.equal(roomsOf(path, COMPARE).length, getPack(COMPARE).levels.length);
  assert.equal(finishRoom(path, ADD, 0, 5).moved, 'passed');
  assert.equal(path.at, COMPARE);
});

test('answers turn into a start that makes sense', () => {
  const from = (stage, easy = [], hard = []) => suggest({ stage, easy, hard });
  assert.equal(from('1A').at, COUNT);
  assert.equal(from('1A', ['count']).at, SHAPES);
  assert.equal(from('1B').at, 'puzzle-1b-add');
  assert.equal(from('', [], ['shapes']).at, SHAPES, 'mixed, but only the first steps are tricky');
  assert.equal(from('1C').at, ADD);
  assert.equal(from('2B').at, 'puzzle-2b-take');
  assert.equal(from('').at, PATTERNS);
  assert.equal(from('', ['add'], ['take']).at, ADD, 'tricky wins over easy');
  assert.equal(from('', ['add'], ['numbers']).at, 'puzzle-1d-numbers');
  assert.equal(from('1C', ['add', 'compare', 'patterns']).at, 'puzzle-1d-measure', 'gates are no start');
  const all = Object.keys(SKILLS);
  for (const stage of ['', '1A', '1B', '1C', '1D', '2A', '2B'])
    assert.ok(STOPS.includes(from(stage, all).at));
});

test('a parent can move her, and choosing a new start keeps her stars', () => {
  const path = freshPath();
  finishRoom(path, ADD, 1, 5);
  move(path, -99);
  assert.equal(path.at, ADD);
  move(path, 3);
  assert.deepEqual([path.at, path.check], [GATE, null]);
  startAt(path, { at: PATTERNS, easy: [] });
  assert.deepEqual([path.at, path.asked, doneIn(path, ADD)], [PATTERNS, true, 1]);
});

test('a path from a save keeps what is right and drops what is not', () => {
  const path = checked({
    at: PATTERNS,
    asked: true,
    easy: [ADD],
    rooms: { [ADD]: [3], 'later-cave': [0, 2] },
    now: { stop: PATTERNS, room: 1, i: 2, stars: 1, old: 1 },
    owed: { [ADD]: [2, 4] },
    review: { [`${ADD}/1`]: { step: 2, due: 20800, misses: 0 } },
    today: { rooms: 1, puzzles: 7, first: 6 },
  });
  assert.deepEqual(mendPath(structuredClone(path)), path);
  for (const bad of [undefined, null, 7, 'x', []]) assert.deepEqual(mendPath(bad), freshPath());
  const odd = {
    at: 'nowhere',
    easy: 'all',
    rooms: { [ADD]: [9, -1, 'x', 2], '../x': [1], y: 3 },
    check: [0, 4, 2, 3, 3],
    now: { stop: ADD, room: 1, i: 5, stars: 9 },
    today: { rooms: -1, puzzles: 1.5 },
  };
  assert.deepEqual(mendPath(odd), { ...freshPath(), rooms: { [ADD]: [3, 0, 0, 2] }, check: [2, 3] });
});

test('practice comes from the land she is in, wherever she is, and moves along with her', () => {
  for (const at of STOPS) {
    const land = LANDS.find((l) => l.stops.includes(at));
    const hers = land.stops.flatMap((stop) => getPack(stop).levels);
    const levels = practice(checked({ at }));
    assert.ok(levels.length >= 3 && levels.length <= 6, at);
    assert.ok(
      levels.every((level) => hers.includes(level)),
      at,
    );
  }
  const path = checked({ at: ADD });
  assert.deepEqual(practice(path), getPack(ADD).levels.slice(0, 3));
  for (let i = 0; i < 4; i++) play(path, ADD, 5);
  assert.deepEqual(practice(path), getPack(ADD).levels.slice(0, 5).slice(-6));
  assert.deepEqual(practice({ ...path, at: COMPARE }).at(-1), getPack(COMPARE).levels[2]);
});

test('a topic starts at the hardest room she did well', () => {
  assert.equal(reached(freshPath(), ADD), 1);
  assert.equal(reached(checked({ rooms: { [ADD]: [3, 3, 2, 1] } }), ADD), 2);
});

test('a lesson is easier or harder than the land she is in', () => {
  const path = checked({ at: ADD });
  assert.deepEqual(
    ['', '1A', '1C', '2A'].map((stage) => besideHer(path, stage)),
    [-1, -1, 0, 1],
  );
  assert.equal(besideHer(checked({ at: COUNT }), ''), 0);
});

test('a room with mistakes is followed by its practice room, a perfect one is not', () => {
  const path = checked();
  play(path, ADD, 5);
  assert.equal(nextRoom(path, ADD), 2, 'she knows it: straight on');
  play(path, ADD, 4);
  assert.equal(nextRoom(path, ADD), practiceOf(2));
  assert.equal(canPlayRoom(path, ADD, 3), false);
  assert.ok(canPlayRoom(path, ADD, practiceOf(1)), 'but she may play it');
  assert.deepEqual(finishRoom(path, ADD, practiceOf(2), 0), { stars: 1, pay: 6, moved: '' });
  assert.equal(nextRoom(path, ADD), 3, 'practice never holds her up twice');
  play(path, ADD, 4);
  finishRoom(path, ADD, 3, 5);
  assert.equal(nextRoom(path, ADD), 4, 'going back and doing it perfectly counts too');
  assert.equal(mendPath(structuredClone(path)).rooms[ADD][practiceOf(2)], 1, 'and it is all saved');
});

test('a slip in an old puzzle brings no practice', () => {
  const path = checked();
  finishRoom(path, ADD, 1, 4, { old: 1 });
  assert.equal(nextRoom(path, ADD), 2);
});

test('doors that were open before practice rooms came stay open, and a finished cave stays finished', () => {
  const rooms = { [ADD]: [0, 2, 1, 3, 2, 2, 2, 1], [COMPARE]: [0, 1, 2] };
  const path = mendPath({ at: COMPARE, from: ADD, asked: true, check: null, rooms });
  assert.equal(nextRoom(path, ADD), undefined);
  assert.equal(nextRoom(path, COMPARE), 3);
  assert.equal(doorsOf(path, ADD).length, 14, 'with practice for whoever wants it');
  assert.deepEqual(finishRoom(path, ADD, practiceOf(1), 5), { stars: 3, pay: 10, moved: '' });
  assert.equal(path.at, COMPARE);
});

test('old puzzles come back in new rooms, wait longer each time, and return soon after a miss', () => {
  const path = checked();
  let day = 100;
  finishRoom(path, ADD, 1, 5, { day });
  assert.deepEqual(oldPuzzles(path, ADD, 2, day), [], 'not on the same day');
  const skill = `${ADD}/1`;
  for (const wait of [1, 3, 7, 21, 60]) {
    assert.deepEqual(oldPuzzles(path, ADD, 2, day + wait - 1), []);
    day += wait;
    assert.deepEqual(
      oldPuzzles(path, ADD, 2, day).map(({ i, skill: s }) => [i, s]),
      [[0, skill]],
    );
    assert.deepEqual(oldPuzzles(path, ADD, 2, day, 1), [], 'answered before she left the room');
    reviewed(path.review, skill, true, day);
  }
  assert.deepEqual(oldPuzzles(path, ADD, 2, day + 999), [], 'after two months it stays away');
  reviewed(path.review, skill, false, day);
  assert.equal(oldPuzzles(path, ADD, 2, day + 1).length, 1);
  assert.deepEqual(oldPuzzles(path, ADD, 1, day + 1), [], 'not when she plays a room again');
  assert.deepEqual(oldPuzzles({ ...path, check: [] }, ADD, 2, day + 1), [], 'not while her start is checked');
});

test('rooms finished before there was review come back a couple a day, only from caves that are hers', () => {
  const path = checked({ at: COMPARE, rooms: { [COUNT]: [0, 3, 3], [ADD]: [0, 3, 3, 3, 3, 3] } });
  assert.deepEqual(
    oldPuzzles(path, COMPARE, practiceOf(1), 50).map(({ i, skill }) => [i, skill]),
    [
      [0, `${ADD}/1`],
      [2, `${ADD}/2`],
    ],
  );
  assert.deepEqual(
    Object.values(path.review).map(({ due }) => due),
    [50, 50, 51, 51, 52],
  );
  assert.deepEqual(mendPath(structuredClone(path)), path);
});

test('a parent sees what she knows', () => {
  const path = checked({ rooms: { [ADD]: [0, 3, 2, 1] } });
  const all = () => [1, 2, 3, 4].map((room) => knows(path, ADD, room));
  assert.deepEqual(all(), ['knows', 'learning', 'learning', 'new']);
  finishRoom(path, ADD, practiceOf(2), 4);
  finishRoom(path, ADD, practiceOf(3), 0);
  for (const day of [1, 4, 11]) reviewed(path.review, `${ADD}/1`, true, day);
  assert.deepEqual(all(), ['remembers', 'knows', 'help', 'new']);
  for (const day of [32, 33]) reviewed(path.review, `${ADD}/1`, false, day);
  assert.equal(all()[0], 'help');
});
