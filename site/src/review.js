/* What she learned comes back after a day, three days, a week, three weeks and two months, hidden among new puzzles.
   Right the first time: it waits longer. Not yet: it is back tomorrow. Days are numbers, see clock.js. */
const WAIT = [1, 3, 7, 21, 60];
/* Right on this many later days counts as remembered. */
const REMEMBERED = 3;
const AGAIN = 2;
const PER_DAY = 2;

export const skillOf = (stop, room) => `${stop}/${room}`;
export const isSkill = (text) => typeof text === 'string' && /^[a-z0-9-]{1,60}\/\d{1,2}$/.test(text);
const isCount = (n) => Number.isInteger(n) && n >= 0;
/** Each skill is { step: how often it was right in a row, due: the day it comes back, misses: in a row }. */
export const mendReview = (saved) => {
  const review = {};
  for (const [skill, one] of Object.entries(saved || {}).slice(0, 1000))
    if (isSkill(skill) && one && [one.step, one.due, one.misses].every(isCount))
      review[skill] = { step: Math.min(one.step, WAIT.length), due: one.due, misses: one.misses };
  return review;
};
/** She finished a room about this for the first time. */
export const learned = (review, stop, room, day) => {
  review[skillOf(stop, room)] ??= { step: 0, due: day + WAIT[0], misses: 0 };
};
/** She answered an old puzzle. */
export const reviewed = (review, skill, right, day) => {
  const { step, misses } = review[skill] || { step: 0, misses: 0 };
  const next = right ? Math.min(step + 1, WAIT.length) : 0;
  review[skill] = { step: next, due: day + (WAIT[next] ?? 0), misses: right ? 0 : misses + 1 };
};
/** Rooms she finished before there was any review start coming back too, a couple a day. */
export const addOld = (review, skills, day) => {
  skills
    .filter((skill) => !review[skill])
    .forEach((skill, i) => (review[skill] = { step: 0, due: day + Math.floor(i / PER_DAY), misses: 0 }));
};
/** What should come back by now, the longest waiting first. After the last step it stays away for good. */
export const dueOn = (review, day) =>
  Object.keys(review)
    .filter((skill) => review[skill].step < WAIT.length && review[skill].due <= day)
    .sort((a, b) => review[a].due - review[b].due);
export const isRemembered = (one) => (one?.step ?? 0) >= REMEMBERED;
/** Missed again and again: time to look at it together. */
export const isForgotten = (one) => (one?.misses ?? 0) >= AGAIN;
