import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { finishRoom, freshPath, mendPath, nextRoom } from '../site/src/journey.js';
import { QUEST_PAY, finishQuest, isReady, pick, questOn, unpick } from '../site/src/quest.js';
import { read } from '../site/src/state.js';
import { loadBuiltInPacks } from './packs.mjs';

loadBuiltInPacks();
const ADD = 'puzzle-1c-add';
const TAKE = 'puzzle-2b-take';
const DAY = 20000;
const path = (extra) => ({ ...freshPath(), asked: true, check: null, ...extra });
const seen = (due, step = 1, misses = 0) => ({ step, due, misses });
const where = (quest) => [quest.stop, quest.room, quest.why];

test('with nothing to look back at, the quest is the next room, and stays so all day', () => {
  const p = path();
  assert.deepEqual(where(questOn(p, DAY)), [ADD, 1, 'new']);
  finishRoom(p, ADD, 1, 5, { day: DAY });
  assert.equal(finishQuest(p, ADD, 1), QUEST_PAY);
  assert.equal(finishQuest(p, ADD, 1), 0, 'it pays once');
  assert.equal(nextRoom(p, ADD), 2);
  assert.equal(questOn(p, DAY).done, true, 'no second quest today');
  assert.deepEqual(where(questOn(p, DAY + 1)), [ADD, 2, 'new']);
});

test('only the room of the quest pays extra', () => {
  const p = path({ rooms: { [ADD]: [0, 3] } });
  questOn(p, DAY);
  assert.equal(finishQuest(p, ADD, 1), 0);
  assert.equal(p.quest.done, false);
});

test('what she keeps missing comes first, then what she has not seen for a while, then a new room', () => {
  const rooms = { [ADD]: [0, 3, 3, 3] };
  const review = {
    [`${ADD}/1`]: seen(DAY - 5),
    [`${ADD}/2`]: seen(DAY + 1, 0, 2),
    [`${ADD}/3`]: seen(DAY - 1),
  };
  const p = path({ rooms, review });
  assert.deepEqual(where(questOn(p, DAY)), [ADD, 2, 'help'], 'the room that teaches it');
  p.quest.done = true;
  assert.deepEqual(where(questOn(p, DAY + 1)), [ADD, 21, 'old'], 'not the same two days in a row');
  delete review[`${ADD}/1`];
  delete review[`${ADD}/2`];
  p.quest = null;
  assert.deepEqual(where(questOn(p, DAY)), [ADD, 4, 'new'], 'one that is only just due waits');
});

test('while her start is being checked there are only new rooms', () => {
  const p = path({ check: [3], rooms: { [ADD]: [0, 3] }, review: { [`${ADD}/1`]: seen(DAY - 9, 0, 3) } });
  assert.deepEqual(where(questOn(p, DAY)), [ADD, 2, 'new']);
});

test('a missed quest costs nothing, and the next day has its own', () => {
  const p = path();
  questOn(p, DAY);
  const before = structuredClone({ ...p, quest: null });
  questOn(p, DAY + 4);
  assert.deepEqual({ ...p, quest: null }, before);
  assert.deepEqual([p.quest.day, p.quest.done], [DAY + 4, false]);
  assert.equal(questOn(p, DAY + 1).day, DAY + 4, 'a clock that goes back brings no second one');
});

test('a parent picks the quest, it waits until it is done, and can be taken off', () => {
  const p = path({ rooms: { [ADD]: [0, 3, 3] } });
  questOn(p, DAY);
  pick(p, `${ADD}/1`);
  assert.deepEqual(where(questOn(p, DAY)), [ADD, 21, 'pick']);
  assert.deepEqual(where(questOn(p, DAY + 3)), [ADD, 21, 'pick']);
  finishRoom(p, ADD, 21, 3, { day: DAY + 3 });
  finishQuest(p, ADD, 21);
  assert.deepEqual(p.picks, []);
  pick(p, `${ADD}/2`);
  assert.equal(questOn(p, DAY + 3).done, true, 'after the quest a pick is for tomorrow');
  assert.deepEqual(where(questOn(p, DAY + 4)), [ADD, 22, 'pick']);
  unpick(p, `${ADD}/2`);
  assert.deepEqual(where(questOn(p, DAY + 4)), [ADD, 3, 'new']);
});

test('a pick from further on waits until her map gets there', () => {
  const p = path();
  pick(p, `${TAKE}/4`);
  assert.equal(isReady(p, `${TAKE}/4`), false);
  assert.equal(questOn(p, DAY).why, 'new');
  assert.deepEqual(p.picks, [`${TAKE}/4`]);
  Object.assign(p, { at: TAKE, rooms: { [TAKE]: [0, 3, 3, 3] }, quest: null });
  assert.deepEqual(where(questOn(p, DAY)), [TAKE, 4, 'pick']);
});

test('a quest in a cave that is closed again makes room for one she can play', () => {
  const p = path({ at: TAKE });
  assert.equal(questOn(p, DAY).stop, TAKE);
  p.at = ADD;
  assert.equal(questOn(p, DAY).stop, ADD);
});

test('doing well in an old room counts as remembering it, also when she kept missing it', () => {
  const p = path({ rooms: { [ADD]: [0, 3] }, review: { [`${ADD}/1`]: seen(DAY + 1, 0, 2) } });
  finishRoom(p, ADD, 1, 5, { day: DAY });
  assert.deepEqual(p.review[`${ADD}/1`], { step: 1, due: DAY + 3, misses: 0 });
  finishRoom(p, ADD, 1, 5, { day: DAY });
  assert.equal(p.review[`${ADD}/1`].step, 1, 'only when it was time for it');
});

test('there is a quest even when the whole map is done', () => {
  const p = path({ at: 'puzzle-2b-mix' });
  for (let i = 0; i < 9 && nextRoom(p, p.at) !== undefined; i++) finishRoom(p, p.at, nextRoom(p, p.at), 5);
  assert.equal(questOn(p, DAY), null, 'nothing to look back at');
  Object.assign(p, { rooms: { ...p.rooms, [ADD]: [0, 3, 3] }, review: { [`${ADD}/2`]: seen(DAY + 40, 5) } });
  assert.deepEqual(where(questOn(p, DAY)), [ADD, 22, 'old']);
});

test('extra lessons from before become picks once, and stay in the save until a parent has read it', () => {
  const save = JSON.parse(readFileSync(new URL('saves/v3-turn.json', import.meta.url)));
  const state = read(structuredClone(save));
  assert.deepEqual(state.path.picks, [`${ADD}/0`, 'puzzle-2a-mix/0', `${TAKE}/4`]);
  assert.equal(state.tasks.length, save.tasks.length);
  assert.equal(state.pts, save.pts);
  state.path.picks = [];
  assert.deepEqual(read(structuredClone(state)).path.picks, [], 'only the first time');
});

test('odd quests and picks in a save are left out', () => {
  const odd = { picks: ['x', 3, `${ADD}/2`, `${ADD}/2`, 'gone-pack/4'], quest: { stop: 'nowhere', room: 1 } };
  const p = mendPath(odd);
  assert.deepEqual([p.picks, p.quest], [[`${ADD}/2`, 'gone-pack/4'], null]);
  assert.equal(questOn(p, DAY).why, 'new');
});
