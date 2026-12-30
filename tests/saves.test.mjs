/* Progress must survive every update. tests/saves/ holds real saves from each shape that has been on a phone. */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ITEMS, KINDS } from '../site/src/catalog.js';
import { BASIC } from '../site/src/exercises.js';
import { SAVE_VERSION, STEPS, fresh, read, upgrade } from '../site/src/state.js';
import { loadBuiltInPacks } from './packs.mjs';
import { KEY, createStorage, fromCode, toCode } from '../site/src/storage.js';

loadBuiltInPacks();
const folder = join(import.meta.dirname, 'saves');
const saves = readdirSync(folder).map((name) => [name, JSON.parse(readFileSync(join(folder, name), 'utf8'))]);

const memory = (start = {}, { full = false } = {}) => {
  const data = { ...start };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem(key, value) {
      if (full) throw new Error('QuotaExceededError');
      data[key] = value;
    },
  };
};

test('the place saves are kept never changes', () => assert.equal(KEY, 'moko2'));

for (const [name, save] of saves) {
  test(`${name} loads with nothing lost`, () => {
    const state = read(structuredClone(save));
    // Steps may restructure a save, so compare what she would notice, for every version.
    assert.equal(state.pts, save.pts, 'coins');
    assert.deepEqual([...state.pets].sort(), [...save.pets].sort(), 'pets');
    assert.deepEqual([...state.own].sort(), [...save.own].sort(), 'clothes and rooms');
    // Fields a later version moved elsewhere are checked in the step tests below.
    // `basics` was a parent's switch for free food and water, which are gone.
    // `bedtime` was a daily limit, which became turns.
    const moved = ['basics', ...(save.v < 3 ? ['v', 'bedtime'] : []), ...(save.v < 2 ? ['lv'] : [])];
    for (const key of Object.keys(save).filter((k) => !moved.includes(k)))
      assert.partialDeepStrictEqual({ [key]: state[key] }, { [key]: save[key] }, key);
  });
  test(`${name} survives a trip through a backup code`, () => {
    const state = read(structuredClone(save));
    assert.deepEqual(fromCode(toCode(state)).state, state);
  });
}

test('every version has a step to the next one', () => {
  for (let v = 1; v < SAVE_VERSION; v++) assert.equal(typeof STEPS[v], 'function', `STEPS[${v}]`);
});

test('version 1 lessons and her level move into the basic math pack', () => {
  const save = saves.find(([name]) => name === 'v1-prototype.json')[1];
  const state = read(structuredClone(save));
  assert.deepEqual(state.levels, { [BASIC]: save.lv });
  assert.deepEqual(
    state.tasks,
    save.tasks.map((t) => ({ ...t, pack: BASIC })),
  );
});

test('lessons from a pack this phone does not have are kept', () => {
  const lesson = {
    id: 9,
    pack: 'dino-subtraction',
    lv: 14,
    n: 5,
    pts: 8,
    rep: true,
    done: false,
    i: 0,
    stars: 0,
  };
  const save = { ...fresh(), tasks: [lesson], levels: { [BASIC]: 3, 'dino-subtraction': 7 } };
  const state = read(structuredClone(save));
  assert.deepEqual([state.tasks, state.levels], [save.tasks, save.levels]);
});

test('steps run in order from the version a save has', () => {
  const steps = { 1: (o) => ({ ...o, log: ['one'] }), 2: (o) => ({ ...o, log: [...(o.log || []), 'two'] }) };
  assert.deepEqual(upgrade({ v: 1 }, steps, 3), { v: 3, log: ['one', 'two'] });
  assert.deepEqual(upgrade({ v: 2 }, steps, 3), { v: 3, log: ['two'] });
  assert.deepEqual(upgrade({}, steps, 2), { v: 2, log: ['one'] });
});

test('a new item in the shop does not disturb an old save', () => {
  ITEMS.testhat = ['Test hat', 7, 'wear', 0, 'head'];
  try {
    const state = read(structuredClone(saves[0][1]));
    assert.equal(state.price.testhat, 7);
    assert.equal(state.pts, saves[0][1].pts);
  } finally {
    delete ITEMS.testhat;
  }
});

test('a phone whose pet is not Moko never gains Moko by itself', () => {
  for (const kind of KINDS) {
    const state = read({ ...fresh(), pets: [kind], cur: kind });
    assert.deepEqual([state.pets, state.cur], [[kind], kind]);
  }
});

test('a damaged save falls back to the last copy and keeps the damaged one', () => {
  const box = memory();
  createStorage(box).save({ ...fresh(), pts: 88 });
  createStorage(box).load(); // Opening the game keeps the day's copy.
  for (const damaged of ['{"v":1,"pts":88,"sto', '{}', 'null', '[]']) {
    box.data[KEY] = damaged;
    const { state, recovered } = createStorage(box).load();
    assert.deepEqual([state.pts, recovered, box.data['moko2.unreadable']], [88, true, damaged]);
  }
});

test('one copy a day, and no more than seven', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2027, 0, 1, 12) });
  const box = memory();
  for (let day = 0; day < 10; day++) {
    const storage = createStorage(box);
    storage.save({ ...fresh(), pts: day });
    storage.load();
    storage.load();
    t.mock.timers.tick(864e5);
  }
  assert.deepEqual(
    createStorage(box)
      .copies()
      .map((c) => c.state.pts),
    [9, 8, 7, 6, 5, 4, 3],
  );
});

test('putting a backup back keeps a copy of what it replaced', () => {
  const box = memory();
  const storage = createStorage(box);
  storage.save({ ...fresh(), pts: 20 });
  assert.equal(storage.replace({ ...fresh(), pts: 90 }), true);
  assert.equal(storage.load().state.pts, 90);
  assert.ok(storage.copies().some((c) => c.state.pts === 20));
});

test('a save from a newer version is kept as it was before anything is dropped', () => {
  const raw = JSON.stringify({ ...fresh(), v: SAVE_VERSION + 1, pts: 70, somethingNew: true });
  const box = memory({ [KEY]: raw });
  assert.equal(createStorage(box).load().state.pts, 70);
  assert.equal(JSON.parse(box.data['moko2.copies'])[0].raw, raw);
});

test('a phone that cannot save says so and does not crash', () => {
  const storage = createStorage(memory({}, { full: true }));
  storage.load();
  assert.equal(storage.save(fresh()), false);
  assert.equal(storage.working(), false);
});

test('bad backup codes are refused with a reason', () => {
  const code = toCode(fresh());
  for (const bad of [
    '',
    'hello',
    code.slice(0, -9),
    code.replace('MOKO', 'MOKI'),
    code.slice(0, 40) + code.slice(41),
  ])
    assert.ok(fromCode(bad).error, bad);
  assert.match(fromCode(toCode({ ...fresh(), v: SAVE_VERSION + 1 })).error, /newer/);
  assert.ok(fromCode(` ${code.slice(0, 50)}\n${code.slice(50)} `).state, 'spaces and line breaks are fine');
});
