/* A land can have a super boss: a friend behind locks, there for whoever wants something hard. It never stands in her
   way. The rooms of one cave give the keys, each lock asks one big puzzle, and the friend behind them moves in.
   No screens here (see adventure.js). The puzzles are the `boss` levels of the cave's pack, one for each lock. */
import { getPack } from './exercises.js';
import { REPLAY_PAY, doneIn, isDone, isOpen, starsOf } from './journey.js';

/* To change the reward, change `prize`: a thing in decor.js with `prize: true`, a toy in world/toys.js and a picture,
   all with that same name. Who has won already gets the new one too. */
export const BOSSES = {
  mines: { stop: 'puzzle-2a-story', prize: 'bigunicorn' },
};
export const LOCK_PAY = 10;

const locksOf = (id) => getPack(BOSSES[id].stop).boss;
/** How many rooms give one key. */
const roomsForKey = (id) => getPack(BOSSES[id].stop).levels.length / locksOf(id).length;
/* A key for each group of rooms, or all of them when the whole cave is done in one quick room. */
const keysOf = (path, id) => {
  const { stop } = BOSSES[id];
  const count = locksOf(id).length;
  if (isDone(path, stop)) return count;
  const size = roomsForKey(id);
  const has = (key) =>
    Array.from({ length: size }, (_, i) => key * size + i + 1).every((room) => starsOf(path, stop, room));
  return Array.from({ length: count }, (_, key) => key).filter(has).length;
};

/** What she sees of a super boss, or null when the land has none. Open locks stay open, whatever happens to the keys. */
export const bossOf = (path, id) => {
  if (!Object.hasOwn(BOSSES, id)) return null;
  const locks = locksOf(id).length;
  const open = Math.min(locks, path.boss[id] || 0);
  const keys = Math.max(open, keysOf(path, id));
  const { stop, prize } = BOSSES[id];
  return {
    ...{ id, stop, prize, locks, open, keys },
    rooms: roomsForKey(id),
    isNear: isOpen(path, stop),
    started: doneIn(path, stop) > 0,
    won: open === locks,
    canPlay: open === locks || keys > open,
  };
};
/** The land whose boss gets its keys from this cave, if any. */
export const bossBehind = (stop) => Object.keys(BOSSES).find((id) => BOSSES[id].stop === stop);
/** The puzzle of the lock that is next. Once all are open, any of them for fun. */
export const lockLevel = (path, id, random = Math.random) => {
  const levels = locksOf(id);
  const { open, won } = bossOf(path, id);
  return levels[won ? Math.floor(random() * levels.length) : open];
};
/** Write down an opened lock. It counts as a room of today. Returns what it pays and whether it was the last one. */
export const openLock = (path, id) => {
  const { open, won } = bossOf(path, id);
  path.today.rooms++;
  if (won) return { pay: REPLAY_PAY, won: false };
  path.boss[id] = open + 1;
  return { pay: LOCK_PAY, won: bossOf(path, id).won };
};
/** Everything she has won. */
export const prizesOf = (path) =>
  Object.keys(BOSSES)
    .filter((id) => bossOf(path, id).won)
    .map((id) => BOSSES[id].prize);
