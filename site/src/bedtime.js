/* How long she can play in a day. Playing makes the pet sleepy; when its time is used up it goes to bed until morning.
   Only the morning or a parent wakes it for play, never coins. The needs in clock.js don't tire it: the bed at home is
   for naps, and electricity is something she buys. Hunger is the one need that counts here: a hungry pet wakes for math
   and a meal, and nothing else. */
const MINUTE = 6e4;
const MORNING = 5; // o'clock where the phone is. Staying up past midnight doesn't start a new day.
const MOST = 240; // minutes that can ever be left
export const DAILY = [15, 20, 30, 45, 60];
export const MORE = [10, 20, 30];
export const MATH_SHARE = 0.5; // a minute of math takes half a minute

export const freshBedtime = () => ({
  daily: 30, // minutes a day, or 0 for no limit
  left: 30 * MINUTE, // of play, today
  from: 0, // when this day of play began
  ended: false, // a parent sent the pet to bed
});
/** Take only what looks right from a save. */
export const mendBedtime = (saved) => {
  const bed = freshBedtime();
  if (!saved || typeof saved !== 'object') return bed;
  if (saved.daily === 0 || DAILY.includes(saved.daily)) bed.daily = saved.daily;
  bed.left = bed.daily * MINUTE;
  for (const key of ['left', 'from'])
    if (Number.isFinite(saved[key]) && saved[key] >= 0) bed[key] = Math.floor(saved[key]);
  bed.left = Math.min(bed.left, MOST * MINUTE);
  bed.ended = saved.ended === true;
  return bed;
};

const morningAfter = (t) => {
  const morning = new Date(t);
  morning.setHours(MORNING, 0, 0, 0);
  if (morning <= t) morning.setDate(morning.getDate() + 1);
  return morning.getTime();
};
/** Has a morning come since this day of play began? It is worked out from the moment it began, so that travelling to
    another time zone never makes her wait for a second night. */
export const isMorning = (bed, t) => t >= morningAfter(bed.from);
/** Start a new day of play if it is time for one. */
export const wakeUp = (bed, t) => {
  if (isMorning(bed, t)) Object.assign(bed, { left: bed.daily * MINUTE, from: t, ended: false });
  // A phone whose clock was ahead and is right again must not keep her waiting until that day.
  else bed.from = Math.min(bed.from, t);
};

export const isAsleep = (bed) => bed.ended || (bed.daily > 0 && bed.left <= 0);
const HUNGRY = 40; // of 100. A full pet gets here after about 20 hours, so a good meal keeps it asleep.
/** Has hunger woken the pet after bedtime? Not when a parent ended the day. */
export const isHungry = (bed, food) => isAsleep(bed) && !bed.ended && food < HUNGRY;
/** Minutes of play left, or Infinity without a limit. */
export const minutesLeft = (bed) => {
  if (isAsleep(bed)) return 0;
  return bed.daily ? Math.ceil(bed.left / MINUTE) : Infinity;
};
/** Take the time she just played off the day. */
export const spend = (bed, ms) => {
  if (bed.daily) bed.left = Math.max(0, bed.left - ms);
};

/* What a parent can do. */
export const giveMore = (bed, minutes) => {
  bed.left = Math.min(MOST, Math.max(0, bed.left / MINUTE) + minutes) * MINUTE;
  bed.ended = false;
};
export const endPlay = (bed) => Object.assign(bed, { left: 0, ended: true });
/** Change the daily amount. What she has played today still counts. */
export const setDaily = (bed, minutes) => {
  if (minutes !== 0 && !DAILY.includes(minutes)) return;
  const played = bed.daily ? bed.daily * MINUTE - bed.left : 0;
  bed.daily = minutes;
  bed.left = bed.ended ? 0 : Math.max(0, minutes * MINUTE - played);
};
