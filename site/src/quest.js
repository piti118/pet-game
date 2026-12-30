/* The daily quest: one room a day that the game recommends. No screens here.
   What a parent picked comes first, then something she keeps missing, then something she hasn't seen for a while, then
   the next room on her map. A missed quest costs nothing, and any other room still counts for the 7-day trail. */
import { getPack } from './exercises.js';
import {
  STOPS,
  canPlayRoom,
  doorsOf,
  isBefore,
  isGate,
  isPractice,
  knows,
  nextRoom,
  practiceOf,
  roomsOf,
  taughtIn,
} from './journey.js';
import { dueOn, skillOf } from './review.js';

/* Going back to an old room pays 2, so with this a quest is worth about as much as a new room. */
export const QUEST_PAY = 5;
/* Old puzzles come back inside new rooms. Only what still waits after this many days gets a quest of its own. */
const OVERDUE = 3;

const roomsToTeach = (stop) => getPack(stop).levels.map((_, i) => i + 1);
/* The room for a skill such as 'puzzle-1c-add/3', or null while it is still ahead of her.
   Number 0 is a whole cave: its next room. */
const roomFor = (path, skill) => {
  const [stop, number] = skill.split('/');
  if (!STOPS.includes(stop)) return null;
  const doors = doorsOf(path, stop);
  const wanted = +number || (nextRoom(path, stop) ?? roomsOf(path, stop).at(-1));
  let room = doors.includes(wanted) ? wanted : 0; // a gate or an easy cave has one room
  const harder = practiceOf(room);
  if (room && !isPractice(room) && doors.includes(harder) && knows(path, stop, room) !== 'help')
    room = harder;
  return canPlayRoom(path, stop, room) ? { stop, room } : null;
};

const choose = (path, day, yesterday) => {
  const quest = (why, skill) => {
    const found = skill && roomFor(path, skill);
    return found ? { day, ...found, skill, why, done: false } : null;
  };
  const first = (why, skills) => {
    for (const skill of skills) {
      const found = quest(why, skill);
      if (found) return found;
    }
    return null;
  };
  // The same thing two days in a row is no fun, unless a parent wants it.
  const others = (skills) => skills.filter((skill) => skill !== yesterday);
  const picked = first('pick', path.picks);
  if (picked) return picked;
  if (!path.check) {
    const missed = STOPS.filter((stop) => !isGate(stop)).flatMap((stop) =>
      roomsToTeach(stop)
        .filter((room) => knows(path, stop, room) === 'help')
        .map((room) => skillOf(stop, room)),
    );
    const waiting = dueOn(path.review, day - OVERDUE).filter(
      (skill) => !isBefore(skill.split('/')[0], path.from),
    );
    const old = first('help', others(missed)) || first('old', others(waiting));
    if (old) return old;
  }
  const next = nextRoom(path, path.at);
  if (next !== undefined)
    return {
      day,
      stop: path.at,
      room: next,
      skill: skillOf(path.at, taughtIn(next)),
      why: 'new',
      done: false,
    };
  // The whole map is done: what she saw longest ago.
  const longest = Object.keys(path.review).sort((a, b) => path.review[a].due - path.review[b].due);
  return first('old', others(longest));
};

/** Today's quest. It stays the same all day, unless it can't be played any more. */
export const questOn = (path, day) => {
  const { quest } = path;
  const isToday = quest && day <= quest.day;
  if (!isToday || !(quest.done || canPlayRoom(path, quest.stop, quest.room)))
    path.quest = choose(path, day, isToday ? '' : quest?.skill);
  return path.quest;
};
/** She finished a room. Returns what the quest pays on top, or 0. */
export const finishQuest = (path, stop, room) => {
  const { quest } = path;
  if (!quest || quest.done || quest.stop !== stop || quest.room !== room) return 0;
  quest.done = true;
  path.picks = path.picks.filter((skill) => skill !== quest.skill);
  return QUEST_PAY;
};
/** A parent picks a skill for the next quest. It waits until it can be played. */
export const pick = (path, skill) => {
  path.picks = [skill, ...path.picks.filter((other) => other !== skill)];
  if (!path.quest?.done) path.quest = null;
};
export const unpick = (path, skill) => {
  path.picks = path.picks.filter((other) => other !== skill);
  if (!path.quest?.done && path.quest?.skill === skill) path.quest = null;
};
/** Can a pick be a quest now, or is her map not there yet? */
export const isReady = (path, skill) => !!roomFor(path, skill);

/** Lessons a parent added before there were quests become picks, if her map has them. */
export const picksFrom = (lessons) => [
  ...new Set(
    lessons
      .filter(({ pack, rep, done }) => STOPS.includes(pack) && (rep || !done))
      .map(({ pack, lv }) => skillOf(pack, isGate(pack) ? 0 : lv)),
  ),
];
