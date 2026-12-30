import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FADE_PER_HOUR, advance, dayOf } from '../site/src/clock.js';
import { BASIC, addPack, canPlay, checkPack, getPack, makeQuestion } from '../site/src/exercises.js';
import { REST_MS, newPuzzle, restLeft } from '../site/src/puzzle.js';
import { fresh } from '../site/src/state.js';
import { versionName } from '../site/src/version.js';
import { loadBuiltInPacks } from './packs.mjs';

loadBuiltInPacks();

const noon = (day) => new Date(2027, 0, day, 12).getTime();
const start = (extra) => {
  const S = { ...fresh(), ...extra };
  advance(S, noon(1));
  return S;
};

test('needs fade with time but never to nothing', () => {
  const S = start();
  const eat = S.need.eat;
  advance(S, noon(1) + 2 * 36e5);
  assert.equal(S.need.eat, eat - 2 * FADE_PER_HOUR.eat);
  for (let day = 2; day < 12; day++) advance(S, noon(day));
  assert.deepEqual([...new Set(Object.values(S.need))], [10]);
});

test('a cared-for pet is fine after a night, asks for a meal and a game after a day, and waits for her after that', () => {
  const full = { eat: 100, wash: 100, play: 100, sleep: 100, brush: 100 };
  const low = (hours) => {
    const S = start();
    S.need = { ...full };
    advance(S, noon(1) + hours * 36e5);
    return Object.keys(full).filter((k) => S.need[k] < 50);
  };
  assert.deepEqual(low(12), []);
  assert.deepEqual(low(24), ['eat', 'play']);
  assert.deepEqual(low(24 * 6), ['eat', 'play']);
});

test('a new day resets daily lessons and habits, and leaves coins and belongings alone', () => {
  const lesson = { id: 1, pack: BASIC, lv: 0, n: 3, pts: 10, rep: true, done: false, i: 0, stars: 0 };
  const S = start({ pts: 44, own: ['bow'], tasks: [lesson] });
  S.path.rooms['puzzle-1c-add'] = [0, 3];
  S.path.today.rooms = 1;
  S.tasks[0].done = true;
  S.habits[0].n = 2;
  assert.equal(advance(S, noon(2)), 'A new day');
  assert.deepEqual([S.tasks[0].done, S.habits[0].n, S.pts, S.own], [false, 0, 44, ['bow']]);
  assert.deepEqual([S.path.today.rooms, S.path.rooms['puzzle-1c-add']], [0, [0, 3]]);
});

test('the trail forgives one missed day, then starts again but can be brought back', () => {
  const S = start();
  Object.assign(S, { trail: 3, last: dayOf(noon(1)) });
  advance(S, noon(3));
  assert.deepEqual([S.trail, S.quilt], [3, false]);
  advance(S, noon(6));
  assert.deepEqual([S.trail, S.lost, S.quilt], [0, 3, true]);
});

test('a phone clock set back does not take anything away', () => {
  const S = start();
  const before = structuredClone(S.need);
  assert.equal(advance(S, noon(1) - 5 * 864e5), '');
  assert.deepEqual(S.need, before);
});

test('PIN puzzles have whole answers of two or three digits and change kind each time', () => {
  let last = -1;
  for (let i = 0; i < 5000; i++) {
    const { kind, q, a } = newPuzzle(last);
    assert.ok(Number.isInteger(a) && a >= 12 && a <= 999, `${q} = ${a}`);
    assert.notEqual(kind, last);
    last = kind;
  }
});

test('the wait after wrong answers ends, whatever the phone clock does', () => {
  const t = noon(1);
  assert.equal(restLeft(t + REST_MS, t), REST_MS);
  assert.equal(restLeft(t + REST_MS, t + REST_MS), 0);
  assert.equal(restLeft(t + 1e12, t), 0);
  assert.equal(restLeft(0, t), 0);
});

test('every built-in level makes questions she can answer, never the same twice in a row', () => {
  for (const level of getPack(BASIC).levels) {
    let last = null;
    for (let i = 0; i < 2000; i++) {
      const q = makeQuestion(level, last);
      assert.notEqual(q.n, last);
      last = q.n;
      if (q.kind === 'share') assert.equal(q.pile, q.n * q.plates);
      else
        assert.ok(
          q.n >= 1 && q.n <= q.cap && q.given >= 0 && q.given <= q.cap && q.given !== q.n,
          level.name,
        );
    }
  }
});

test('a pack is checked before use: only known fields get through, and bad ones are refused', () => {
  const good = {
    format: 1,
    id: 'dino-subtraction',
    title: 'Dinosaurs',
    levels: [{ name: 'Easy', type: 'less', answer: [1, 4], extra: [1, 3], script: 'alert(1)' }],
    owner: 'someone',
  };
  const pack = checkPack(good);
  assert.deepEqual(Object.keys(pack), [
    'id',
    'title',
    'language',
    'tags',
    'stage',
    'about',
    'mix',
    'aloud',
    'levels',
    'practice',
  ]);
  assert.deepEqual(checkPack({ ...good, practice: good.levels }).practice, pack.levels);
  assert.equal(
    checkPack({ ...good, practice: [...good.levels, ...good.levels] }),
    null,
    'one for each level',
  );
  assert.equal(checkPack({ ...good, practice: [{ name: 'Bad' }] }), null);
  assert.equal(pack.levels[0].script, undefined);
  const level = (change) => ({ ...good, levels: [{ ...good.levels[0], ...change }] });
  const bad = [
    null,
    { ...good, format: 2 },
    { ...good, id: '../save' },
    { ...good, levels: [] },
    level({ type: 'constructor' }),
    level({ answer: [3, 3] }),
    level({ answer: [1, 9999] }),
    level({ extra: undefined }),
    level({ tray: 1e9 }),
    level({ name: 7 }),
  ];
  for (const raw of bad) assert.equal(checkPack(raw), null, JSON.stringify(raw));
  assert.equal(addPack(good), true);
  assert.equal(canPlay({ pack: good.id, lv: 1 }), true);
  assert.equal(canPlay({ pack: good.id, lv: 2 }), false);
});

test('a version reads as a date and a commit, whatever the build was called', () => {
  assert.match(versionName('2026-12-29T0055-0d8977c'), /\d.*\(0d8977c\)$/);
  assert.equal(versionName('dev'), 'dev');
  assert.equal(versionName('test-1'), 'test-1');
});
