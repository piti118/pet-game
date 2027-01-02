/* The playroom: what things cost in math, and that nothing she owns ever gets lost while she arranges it. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { GIFTS, ITEMS } from '../site/src/catalog.js';
import {
  COSTS,
  DECOR,
  PLACES,
  ROOM_COINS,
  SHELVES,
  SLOTS,
  costOfDecor,
  freshDecor,
  inBag,
  isForSale,
  isToy,
  mendDecor,
  placeAnywhere,
  placeAt,
  shelfOf,
  stow,
  whereIs,
} from '../site/src/decor.js';
import { freshPath, finishRoom } from '../site/src/journey.js';
import { fresh, read } from '../site/src/state.js';
import { loadBuiltInPacks } from './packs.mjs';

loadBuiltInPacks();
const everything = () => ({ ...freshDecor(), own: Object.keys(DECOR) });
const spots = (decor) => Object.values(decor.at).flatMap((slots) => Object.values(slots));

test('a room of the map pays what prices are based on', () => {
  const pays = [2, 3, 5].map((right) => finishRoom(freshPath(), 'puzzle-1c-add', 1, right).pay);
  assert.equal(pays.reduce((a, b) => a + b) / pays.length, ROOM_COINS);
});

test('every shelf costs clearly more math than the one before it', () => {
  const average = SHELVES.map(({ id }) => {
    const rooms = Object.keys(DECOR)
      .filter((key) => shelfOf(key) === id && isForSale(key))
      .map((key) => DECOR[key].rooms);
    return rooms.reduce((a, b) => a + b) / rooms.length;
  });
  for (let i = 1; i < average.length; i++)
    assert.ok(average[i] > average[i - 1] * 2, `${SHELVES[i].id}: ${average}`);
});

test('a parent can make it all cheaper or dearer, but never free', () => {
  for (const key in DECOR) {
    const [low, normal, high] = Object.keys(COSTS).map((cost) => costOfDecor(key, cost));
    assert.ok(low >= 1 && low <= normal && normal <= high, key);
  }
});

test('no two things share a name in the save', () => {
  for (const key in DECOR) assert.ok(!ITEMS[key] && !GIFTS[key], key);
});

test('every toy looks different and knows how to play', () => {
  const source = readFileSync(new URL('../site/src/world/toys.js', import.meta.url), 'utf8');
  for (const key of Object.keys(DECOR).filter(isToy))
    assert.match(source, new RegExp(`^  ${key}: \\{`, 'm'), key);
});

test('a save from before the playroom gets it, and keeps the rest', () => {
  const { decor, ...old } = fresh();
  const state = read({
    ...old,
    pts: 77,
    own: ['crown'],
    wear: { head: 'crown' },
    price: { ...old.price, crown: 9 },
  });
  assert.deepEqual(state.decor, decor);
  assert.deepEqual(
    [state.pts, state.own, state.wear, state.price.crown],
    [77, ['crown'], { head: 'crown' }, 9],
  );
});

test('a playroom survives being saved and read', () => {
  const decor = { ...everything(), paper: 'hearts', carpet: 'wood', cost: 'high' };
  placeAt(decor, 'castle', 'sky', 'f1');
  placeAt(decor, 'clock', 'garden', 'w2');
  const state = read(JSON.parse(JSON.stringify({ ...fresh(), decor, goal: 'rocket' })));
  assert.deepEqual([state.decor, state.goal], [decor, 'rocket']);
});

test('things a newer version added stay owned', () => {
  const decor = mendDecor({ ...freshDecor(), own: ['ball', 'dragon-egg'] }, []);
  assert.deepEqual(decor.own, ['ball', 'dragon-egg']);
  assert.deepEqual(
    inBag(stow(decor, 'ball') ?? decor),
    ['ball'],
    'and stay out of sight until this version knows them',
  );
});

test('odd saves never show a thing twice, on the wrong spot, or in a place she does not have', () => {
  const decor = mendDecor(
    {
      own: ['swing', 'clock', 7, '<b>'],
      at: {
        play: { f0: 'swing', f1: 'swing', w0: 'swing', f2: 'clock', f9: 'swing', f3: 'castle' },
        sky: { w0: 'clock' },
      },
      paper: 'hearts',
      carpet: '__proto__',
      cost: 'free',
    },
    [],
  );
  assert.deepEqual(decor, {
    own: ['ball', 'swing', 'clock'],
    at: { play: { f0: 'swing' }, garden: {}, sky: {} },
    paper: 'plain',
    carpet: 'plain',
    cost: 'normal',
  });
});

test('her starry and unicorn rooms work as wallpaper once she owns them', () => {
  const saved = { ...freshDecor(), paper: 'unicorn' };
  assert.equal(mendDecor(saved, []).paper, 'plain');
  assert.equal(mendDecor(saved, ['unicorn']).paper, 'unicorn');
});

test('a toy put where another stands swaps with it', () => {
  const decor = everything();
  placeAt(decor, 'swing', 'play', 'f0');
  assert.ok(placeAt(decor, 'swing', 'play', 'f3'));
  assert.deepEqual(decor.at.play, { f0: 'ball', f3: 'swing' });
  assert.equal(placeAt(decor, 'swing', 'play', 'w0'), false, 'floor toys stay off the wall');
});

test('no arranging ever loses a toy', () => {
  const decor = everything();
  const toys = Object.keys(DECOR).filter(isToy);
  let seed = 7;
  const pick = (list) => list[(seed = (seed * 48271) % 2147483647) % list.length];
  for (let i = 0; i < 3000; i++) {
    const key = pick(toys);
    const place = pick(Object.keys(PLACES));
    if (i % 3 === 0) stow(decor, key);
    else if (i % 3 === 1) placeAnywhere(decor, key, place);
    else placeAt(decor, key, place, pick(Object.values(SLOTS).flat()));
    const shown = spots(decor);
    assert.equal(new Set(shown).size, shown.length, 'nothing twice');
    assert.deepEqual([...shown, ...inBag(decor)].sort(), [...toys].sort());
  }
  assert.ok(toys.some((key) => whereIs(decor, key)));
});
