import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handsOf, hourName, partOfDay, pathAt, skiesAt, timeInWords } from '../site/src/daytime.js';

const at = (hours, minutes = 0) => new Date(2026, 11, 30, hours, minutes);

test('the hands stand where they do on a real clock', () => {
  assert.deepEqual(handsOf(at(0)), { hour: 0, minute: 0 });
  assert.deepEqual(handsOf(at(15)), { hour: 0.25, minute: 0 });
  assert.deepEqual(handsOf(at(18, 30)), { hour: 6.5 / 12, minute: 0.5 });
  assert.ok(handsOf(at(10, 59)).hour < 11 / 12, 'the hour hand is not at 11 yet');
});

test('the time is said the way she reads it', () => {
  assert.equal(timeInWords(at(0)), "12 o'clock");
  assert.equal(timeInWords(at(12, 1)), '1 minute past 12');
  assert.equal(timeInWords(at(15, 30)), 'Half past 3');
  assert.equal(timeInWords(at(10, 45)), '45 minutes past 10');
  assert.equal(hourName(at(23, 59)), 11);
  assert.deepEqual(
    [4, 5, 12, 17, 20].map((h) => partOfDay(at(h))),
    ['at night', 'in the morning', 'in the afternoon', 'in the evening', 'at night'],
  );
});

test('the sky never jumps, all day long', () => {
  const NAMES = ['night', 'dawn', 'day', 'sunset'];
  const shares = (hours) => {
    const { a, b, part } = skiesAt(hours);
    return NAMES.map((name) => (name === a ? 1 - part : 0) + (name === b ? part : 0));
  };
  let before = shares(0);
  for (let minute = 1; minute < 24 * 60; minute++) {
    const now = shares(minute / 60);
    assert.ok(Math.abs(now.reduce((a, b) => a + b) - 1) < 1e-9);
    now.forEach((share, i) => assert.ok(Math.abs(share - before[i]) < 0.02, `minute ${minute}`));
    before = now;
  }
  assert.deepEqual(shares(12), [0, 0, 1, 0]);
  assert.deepEqual(shares(23), [1, 0, 0, 0]);
});

test('the sun crosses the sky by day and the moon by night', () => {
  assert.equal(pathAt(12).isDay, true);
  assert.equal(pathAt(12).along, 0.5);
  assert.deepEqual(pathAt(0), { isDay: false, along: 0.5 });
  assert.deepEqual([pathAt(5.5).along, pathAt(18.5).along], [0, 0]);
  for (let hours = 0; hours < 24; hours += 0.25) {
    const { along } = pathAt(hours);
    assert.ok(along >= 0 && along < 1);
  }
});
