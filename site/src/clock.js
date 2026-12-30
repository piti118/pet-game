/* What time does to a save: needs fade, and a new day resets extra lessons and moves the 7-day trail. */
import { wakeUp } from './bedtime.js';
import { freshPath } from './journey.js';

const DAY = 864e5;
const HOUR = 36e5;
/* After a day away she is asked for a meal and a game. Bath, sleep and scratching come up every second day.
   Dropping faster would not cost her more, because one visit fills everything up. It would only look sadder. */
export const FADE_PER_HOUR = { eat: 3, wash: 1.7, play: 2.3, sleep: 2, brush: 1.2 };
const LOWEST = 10;
const LONGEST_WAIT = 24; // hours: a phone she didn't have for days finds the pet as after one day

/** Now, plus any days a parent skipped while testing. */
export const now = (S) => Date.now() + S.shift * DAY;
/** The local calendar day as a number, so a new day starts at midnight where the phone is. */
export const dayOf = (t) => Math.floor((t - new Date(t).getTimezoneOffset() * 6e4) / DAY);

const moveTrail = (S, day) => {
  const missed = day - S.last - 1;
  if (missed <= 0) {
    S.last = Math.max(S.last, day - 1);
    return '';
  }
  if (missed === 1 && S.quilt) {
    S.quilt = false;
    S.last = day - 1;
    return 'One day missed. The trail is safe this time';
  }
  S.lost = S.trail;
  S.trail = 0;
  S.quilt = true;
  return 'A new trail starts today';
};

/** Bring a save up to time t. Returns something to tell her, or ''. */
export const advance = (S, t) => {
  const day = dayOf(t);
  const { ended } = S.bedtime;
  wakeUp(S.bedtime, t);
  const hours = S.seen ? Math.max(0, (t - S.seen) / HOUR) : 0;
  S.seen = t;
  const waited = Math.min(LONGEST_WAIT, hours);
  for (const k in FADE_PER_HOUR) S.need[k] = Math.max(LOWEST, S.need[k] - FADE_PER_HOUR[k] * waited);
  if (!S.day) S.day = S.last = day;
  if (day <= S.day) return '';
  // A day a parent ended early is not a missed one.
  if (ended) S.last = Math.max(S.last, S.day);
  S.day = day;
  S.stock.power = Math.max(0, S.stock.power - 1);
  const news = S.trail ? moveTrail(S, day) : '';
  S.tasks = S.tasks
    .filter((task) => task.rep || !task.done)
    .map((task) => (task.rep ? { ...task, done: false, i: 0, stars: 0 } : task));
  S.path.today = freshPath().today;
  for (const habit of S.habits) habit.n = 0;
  return news || 'A new day';
};
