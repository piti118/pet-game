import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  endPlay,
  freshBedtime,
  giveMore,
  isAsleep,
  isHungry,
  isMorning,
  mendBedtime,
  minutesLeft,
  setDaily,
  spend,
  wakeUp,
} from '../site/src/bedtime.js';
import { advance, dayOf } from '../site/src/clock.js';
import { fresh, read } from '../site/src/state.js';

const HOUR = 36e5;
const MIN = 6e4;
const zone = process.env.TZ;
afterEach(() => {
  if (zone === undefined) delete process.env.TZ;
  else process.env.TZ = zone;
});
const at = (day, hour, minute = 0) => new Date(2027, 2, day, hour, minute).getTime();
/* A day of play that began at t and is used up. */
const usedUp = (t) => {
  const bed = freshBedtime();
  wakeUp(bed, t);
  spend(bed, 30 * MIN);
  assert.ok(isAsleep(bed));
  return bed;
};

test('playing uses up the day, and the pet then sleeps until morning, not until midnight', () => {
  const bed = freshBedtime();
  wakeUp(bed, at(1, 19));
  spend(bed, 29.5 * MIN);
  assert.deepEqual([minutesLeft(bed), isAsleep(bed)], [1, false]);
  spend(bed, 5 * MIN);
  assert.deepEqual([minutesLeft(bed), isAsleep(bed), bed.left], [0, true, 0]);
  for (const t of [at(1, 23, 59), at(2, 0, 1), at(2, 4, 59)]) {
    wakeUp(bed, t);
    assert.ok(isAsleep(bed), new Date(t).toString());
  }
  wakeUp(bed, at(2, 5));
  assert.equal(minutesLeft(bed), 30);
});

test('playing before five in the morning still belongs to the day before', () => {
  const bed = usedUp(at(1, 19));
  assert.equal(isMorning(bed, at(2, 4)), false);
  const early = usedUp(at(2, 1));
  assert.equal(isMorning(early, at(2, 5)), true);
});

test('flying to another time zone never costs more than one night', () => {
  process.env.TZ = 'Asia/Tokyo';
  const evening = at(10, 19);
  const west = usedUp(evening);
  process.env.TZ = 'America/Los_Angeles';
  assert.equal(isMorning(west, evening + HOUR), false); // still the middle of the night there
  assert.equal(isMorning(west, at(10, 8)), true); // the same date as in Tokyo, but a new morning
  const late = at(10, 11);
  const east = usedUp(late);
  process.env.TZ = 'Asia/Tokyo';
  assert.equal(isMorning(east, late + 2 * HOUR), true); // five o'clock has passed there while she flew
  assert.equal(isMorning(usedUp(late + 2 * HOUR), late + 3 * HOUR), false);
});

test('no zone or daylight saving change makes a night longer than 25 hours', () => {
  for (const name of ['Asia/Tokyo', 'America/New_York', 'Europe/London', 'Australia/Lord_Howe']) {
    process.env.TZ = name;
    for (let t = Date.UTC(2027, 0, 1); t < Date.UTC(2028, 0, 1); t += 7 * HOUR) {
      const bed = usedUp(t);
      assert.ok(isMorning(bed, t + 25 * HOUR), `${name} ${new Date(t)}`);
    }
  }
});

test('a clock that was a year ahead does not keep the pet asleep for a year', () => {
  const bed = usedUp(at(1, 12) + 365 * 24 * HOUR);
  wakeUp(bed, at(1, 13));
  assert.ok(isAsleep(bed), 'setting the clock back gives no extra time');
  wakeUp(bed, at(2, 5));
  assert.equal(minutesLeft(bed), 30);
});

test('a parent can give more time, end play and change the daily amount', () => {
  const bed = usedUp(at(1, 12));
  giveMore(bed, 10);
  assert.equal(minutesLeft(bed), 10);
  endPlay(bed);
  assert.ok(isAsleep(bed));
  setDaily(bed, 60);
  assert.ok(isAsleep(bed), 'a bigger amount does not undo an early end');
  giveMore(bed, 20);
  assert.equal(minutesLeft(bed), 20);

  const other = freshBedtime();
  spend(other, 10 * MIN);
  setDaily(other, 45);
  assert.equal(minutesLeft(other), 35);
  setDaily(other, 7);
  assert.equal(other.daily, 45, 'only amounts on the list');
  setDaily(other, 0);
  spend(other, 500 * MIN);
  assert.deepEqual([minutesLeft(other), isAsleep(other)], [Infinity, false]);
  endPlay(other);
  assert.ok(isAsleep(other), 'play can be ended without a limit too');
  giveMore(other, 0);
  assert.equal(isAsleep(other), false);
  setDaily(other, 20);
  assert.equal(minutesLeft(other), 20);
});

test('odd values in a save never lock her out for good', () => {
  for (const bad of [null, 7, {}, { daily: -5, left: NaN, from: 'x' }, { daily: 1e9, left: -1 }])
    assert.deepEqual(mendBedtime(bad), freshBedtime(), JSON.stringify(bad));
  assert.equal(minutesLeft(mendBedtime({ daily: 30, left: 1e15 })), 240);
  const stuck = mendBedtime({ daily: 30, left: 0, from: 9e15, ended: true });
  wakeUp(stuck, at(1, 12));
  wakeUp(stuck, at(2, 12));
  assert.equal(isAsleep(stuck), false);
});

test('a save from before bedtime starts with a full day', () => {
  const { bedtime, ...old } = fresh();
  const S = read(old);
  advance(S, at(1, 20));
  assert.equal(minutesLeft(S.bedtime), bedtime.daily);
});

test('the trail survives a day a parent ended early, but not other missed days', () => {
  const start = () => {
    const S = { ...fresh(), quilt: false };
    advance(S, at(1, 12));
    return Object.assign(S, { trail: 3, last: dayOf(at(1, 12)) });
  };
  const S = start();
  advance(S, at(2, 12));
  endPlay(S.bedtime);
  advance(S, at(3, 12));
  assert.deepEqual([S.trail, S.last, S.stampedDay], [3, dayOf(at(2, 12)), 0]);
  // The same when the game stays open over midnight.
  endPlay(S.bedtime);
  advance(S, at(4, 0, 1));
  advance(S, at(4, 12));
  assert.deepEqual([S.trail, isAsleep(S.bedtime)], [3, false]);

  const other = start();
  advance(other, at(2, 12));
  advance(other, at(3, 12));
  assert.equal(other.trail, 0);
});

test('hunger wakes the pet only after bedtime, and a fed pet sleeps through the night', () => {
  const S = fresh();
  advance(S, at(1, 19));
  S.need.eat = 20;
  assert.equal(isHungry(S.bedtime, S.need.eat), false, 'there is still time to play');
  spend(S.bedtime, 30 * MIN);
  assert.equal(isHungry(S.bedtime, S.need.eat), true);
  S.need.eat = 100;
  advance(S, at(2, 4, 59));
  assert.equal(isAsleep(S.bedtime), true);
  assert.equal(isHungry(S.bedtime, S.need.eat), false);
  S.need.eat = 20;
  endPlay(S.bedtime);
  assert.equal(isHungry(S.bedtime, S.need.eat), false, 'a parent said it is the end');
});
