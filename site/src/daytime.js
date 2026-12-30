/* The real time where the phone is: how to say it, how to show it on a clock, and which sky belongs to it.
   Nothing here is saved, and what a day of play is has its own rules in clock.js and bedtime.js. */

/** Hours since midnight, such as 13.5 at half past one in the afternoon. */
export const hoursOf = (date) => date.getHours() + date.getMinutes() / 60;

/** How far around the clock each hand is, from 0 to 1. The hour hand creeps on between the numbers. */
export const handsOf = (date) => ({ hour: (hoursOf(date) % 12) / 12, minute: date.getMinutes() / 60 });

/** The number the hour hand has passed. */
export const hourName = (date) => date.getHours() % 12 || 12;

/* Always counted on from the hour, because that is how she reads it off the clock. */
export const timeInWords = (date) => {
  const minute = date.getMinutes();
  if (!minute) return `${hourName(date)} o'clock`;
  if (minute === 30) return `Half past ${hourName(date)}`;
  return `${minute} minute${minute === 1 ? '' : 's'} past ${hourName(date)}`;
};

export const partOfDay = (date) => {
  const hour = date.getHours();
  if (hour < 5 || hour >= 20) return 'at night';
  return hour < 12 ? 'in the morning' : hour < 17 ? 'in the afternoon' : 'in the evening';
};

/* When each sky is at its fullest. Between two of them it slowly turns from one into the other. */
const SKIES = [
  [0, 'night'],
  [5, 'night'],
  [6.25, 'dawn'],
  [8, 'day'],
  [16, 'day'],
  [17.75, 'sunset'],
  [19.25, 'night'],
  [24, 'night'],
];
/** The two skies around this hour, and how far the first has turned into the second, from 0 to 1. */
export const skiesAt = (hours) => {
  const next = SKIES.findIndex(([at]) => hours < at);
  const [from, a] = SKIES[next - 1];
  const [to, b] = SKIES[next];
  return { a, b, part: (hours - from) / (to - from) };
};

const RISE = 5.5; // the sun comes up and the moon goes down
const SET = 18.5;
/** How far the sun is on its way across the sky, or the moon at night, from 0 to 1. */
export const pathAt = (hours) => {
  const isDay = hours >= RISE && hours < SET;
  const long = isDay ? SET - RISE : 24 - (SET - RISE);
  return { isDay, along: ((hours - (isDay ? RISE : SET) + 24) % 24) / long };
};
