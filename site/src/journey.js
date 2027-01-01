/* Her way through the math map: which cave is next, which doors are open, and what a room pays.
   No screens here (see map.js), and no lessons either: a cave is an exercise pack, a room is one of its levels.
   Rooms 1 to 20 teach. Rooms 21 to 40 practise rooms 1 to 20, and only wait in her way after a room with mistakes.
   Room 0 is a mix of the whole pack. It is the only room of a gate, and of a cave a parent marked as easy. */
import { MOST_LOCKS, getPack } from './exercises.js';
import {
  addOld,
  dueOn,
  isForgotten,
  isRemembered,
  isSkill,
  learned,
  mendReview,
  reviewed,
  skillOf,
} from './review.js';

/* From easy to hard. A land's last stop is its gate, a mix of its caves. */
export const LANDS = [
  {
    id: 'meadow',
    name: 'Sunny Meadow',
    stage: '1A',
    stops: ['puzzle-1a-count', 'puzzle-1a-shapes', 'puzzle-1a-compare', 'puzzle-1a-mix'],
  },
  {
    id: 'beach',
    name: 'Shell Beach',
    stage: '1B',
    stops: ['puzzle-1b-add', 'puzzle-1b-take', 'puzzle-1b-sort', 'puzzle-1b-mix'],
  },
  {
    id: 'woods',
    name: 'Berry Woods',
    stage: '1C',
    stops: ['puzzle-1c-add', 'puzzle-1c-compare', 'puzzle-1c-patterns', 'puzzle-1c-mix'],
  },
  {
    id: 'canyon',
    name: 'Clock Canyon',
    stage: '1D',
    stops: ['puzzle-1d-measure', 'puzzle-1d-numbers', 'puzzle-1d-solve', 'puzzle-1d-mix'],
  },
  {
    id: 'mines',
    name: 'Crystal Mines',
    stage: '2A',
    stops: [
      'puzzle-2a-add',
      'puzzle-2a-compare',
      'puzzle-2a-places',
      'puzzle-2a-cross',
      'puzzle-2a-story',
      'puzzle-2a-mix',
    ],
  },
  {
    id: 'castle',
    name: 'Star Castle',
    stage: '2B',
    stops: ['puzzle-2b-take', 'puzzle-2b-expressions', 'puzzle-2b-solve', 'puzzle-2b-mix'],
  },
];
export const STOPS = LANDS.flatMap((land) => land.stops);
/* Where she is until a parent answers the questions. The lands before it are for a child who is just starting. */
const START = 'puzzle-1c-add';
export const isBefore = (a, b) => STOPS.indexOf(a) < STOPS.indexOf(b);
export const landOf = (stop) => LANDS.find((land) => land.stops.includes(stop));
export const isGate = (stop) => landOf(stop).stops.at(-1) === stop;

/* What a parent can call easy or tricky, and the caves that practise it. */
export const SKILLS = {
  count: ['Counting', ['puzzle-1a-count']],
  shapes: ['Shapes', ['puzzle-1a-shapes']],
  add: ['Adding', ['puzzle-1b-add', 'puzzle-1c-add', 'puzzle-2a-add', 'puzzle-2a-cross']],
  take: ['Taking away', ['puzzle-1b-take', 'puzzle-1c-add', 'puzzle-2b-take']],
  compare: ['Comparing', ['puzzle-1a-compare', 'puzzle-1c-compare', 'puzzle-2a-compare']],
  patterns: ['Patterns', ['puzzle-1c-patterns']],
  measure: ['Clocks and rulers', ['puzzle-1d-measure']],
  numbers: ['Big numbers', ['puzzle-1d-numbers', 'puzzle-2a-places']],
  logic: [
    'Puzzles',
    ['puzzle-1b-sort', 'puzzle-1d-solve', 'puzzle-2a-story', 'puzzle-2b-expressions', 'puzzle-2b-solve'],
  ],
};

export const PUZZLES_IN_ROOM = 5;
export const REPLAY_PAY = 2;
export const STAR_PAY = 2;
const CHECK_ROOMS = 3;
const PRACTICE_FROM = 20; // a pack has at most 20 levels

export const freshPath = () => ({
  at: START, // the cave she is at
  from: START, // the first cave that is new to her: rooms before it are too easy to pay in full
  asked: false, // has a parent chosen her level?
  easy: [], // caves with only one quick room
  rooms: {}, // best stars for each cave: [mix, room 1, room 2, ..., and from 21 on the practice rooms]
  owed: {}, // rooms of each cave she made mistakes in, so their practice room comes next
  review: {}, // when an old room comes back, see review.js
  picks: [], // skills a parent chose for the daily quest, the first one comes first
  quest: null, // the daily quest, see quest.js
  check: [], // stars of her first new rooms, or null once the check is over
  now: null, // a room she left halfway
  boss: {}, // how many locks of each land's super boss are open, see boss.js
  today: { rooms: 0, puzzles: 0, first: 0 },
});

const isCount = (n) => Number.isInteger(n) && n >= 0;
/** Take only what looks right from a save. Stars of a cave this version doesn't know are kept. */
export const mendPath = (saved) => {
  const path = freshPath();
  if (!saved || typeof saved !== 'object') return path;
  if (STOPS.includes(saved.at)) path.at = saved.at;
  if (STOPS.includes(saved.from)) path.from = saved.from;
  path.asked = saved.asked === true;
  if (Array.isArray(saved.easy)) path.easy = STOPS.filter((stop) => saved.easy.includes(stop));
  for (const [id, stars] of Object.entries(saved.rooms || {}).slice(0, 200))
    if (/^[a-z0-9-]{1,60}$/.test(id) && Array.isArray(stars))
      path.rooms[id] = stars.slice(0, PRACTICE_FROM * 2 + 1).map((n) => (isCount(n) ? Math.min(3, n) : 0));
  for (const [id, rooms] of Object.entries(saved.owed || {}).slice(0, 200))
    if (/^[a-z0-9-]{1,60}$/.test(id) && Array.isArray(rooms))
      path.owed[id] = [...new Set(rooms.filter((n) => isCount(n) && n >= 1 && n <= PRACTICE_FROM))];
  path.review = mendReview(saved.review);
  if (Array.isArray(saved.picks)) path.picks = [...new Set(saved.picks.filter(isSkill))].slice(0, 50);
  const { quest } = saved;
  if (quest && STOPS.includes(quest.stop) && isSkill(quest.skill) && [quest.day, quest.room].every(isCount))
    path.quest = {
      day: quest.day,
      stop: quest.stop,
      room: quest.room,
      skill: quest.skill,
      why: ['pick', 'help', 'old', 'new'].includes(quest.why) ? quest.why : 'new',
      done: quest.done === true,
    };
  if (saved.check === null) path.check = null;
  else if (Array.isArray(saved.check))
    path.check = saved.check.filter((n) => isCount(n) && n >= 1 && n <= 3).slice(0, CHECK_ROOMS - 1);
  const { now, today } = saved;
  if (now && STOPS.includes(now.stop) && [now.room, now.i, now.stars].every(isCount))
    if (now.i < PUZZLES_IN_ROOM && now.stars <= now.i)
      path.now = {
        stop: now.stop,
        room: now.room,
        i: now.i,
        stars: now.stars,
        // Old puzzles in this room that needed another try.
        old: isCount(now.old) ? Math.min(now.old, now.i) : 0,
      };
  for (const [id, open] of Object.entries(saved.boss || {}).slice(0, 50))
    if (/^[a-z0-9-]{1,60}$/.test(id) && isCount(open)) path.boss[id] = Math.min(open, MOST_LOCKS);
  for (const key in path.today) if (isCount(today?.[key])) path.today[key] = today[key];
  return path;
};

const starsIn = (path, stop) => path.rooms[stop] || [];
export const starsOf = (path, stop, room) => starsIn(path, stop)[room] || 0;
const allRooms = (stop) => getPack(stop).levels.map((_, i) => i + 1);
/** The practice room of a room, and the room a practice room belongs to. */
export const practiceOf = (room) => PRACTICE_FROM + room;
export const isPractice = (room) => room > PRACTICE_FROM;
export const taughtIn = (room) => (isPractice(room) ? room - PRACTICE_FROM : room);
/* Every room right the first time lets her pass its practice, also when she does that later. */
const mustPractise = (path, stop, room) =>
  !!(path.owed[stop]?.includes(room) && getPack(stop).practice[room - 1]) &&
  (starsOf(path, stop, room) < 3 || starsOf(path, stop, practiceOf(room)) > 0);
const teaching = (path, stop) => {
  const quick = path.easy.includes(stop) && !starsIn(path, stop).slice(1).some(Boolean);
  return isGate(stop) || quick ? [0] : allRooms(stop);
};
/** The rooms she has to finish in a cave, in order. An easy cave she has already started on keeps all of them. */
export const roomsOf = (path, stop) =>
  teaching(path, stop).flatMap((room) =>
    mustPractise(path, stop, room) ? [room, practiceOf(room)] : [room],
  );
/** Every door she sees. Once a room is done its practice room is there too, for whoever wants more. */
export const doorsOf = (path, stop) =>
  teaching(path, stop).flatMap((room) =>
    room && starsOf(path, stop, room) && getPack(stop).practice[room - 1] ? [room, practiceOf(room)] : [room],
  );
export const isDone = (path, stop) => roomsOf(path, stop).every((room) => starsOf(path, stop, room));
export const doneIn = (path, stop) => roomsOf(path, stop).filter((room) => starsOf(path, stop, room)).length;
/** The door that is next for her, or undefined when every room of the cave is done. */
export const nextRoom = (path, stop) => roomsOf(path, stop).find((room) => !starsOf(path, stop, room));
/** One path: everything up to where she is, and any cave she has been in before. */
export const isOpen = (path, stop) =>
  STOPS.indexOf(stop) <= STOPS.indexOf(path.at) || starsIn(path, stop).some(Boolean);
export const canPlayRoom = (path, stop, room) =>
  isOpen(path, stop) &&
  doorsOf(path, stop).includes(room) &&
  (isPractice(room) || starsOf(path, stop, room) > 0 || room === nextRoom(path, stop));

const nextStop = (path) =>
  STOPS.slice(STOPS.indexOf(path.at) + 1).find((stop) => !isDone(path, stop)) || path.at;
/** All caves and gates done, right to the end of the map. */
export const isFinished = (path) => isDone(path, path.at) && nextStop(path) === path.at;

/* Her first new rooms show if she started in the right place: all perfect skips the rest of this cave,
   all hard goes one cave back. */
const checkStart = (path, stop, stars) => {
  if (!path.check) return '';
  path.check.push(stars);
  if (path.check.length < CHECK_ROOMS) return '';
  const total = path.check.reduce((sum, n) => sum + n, 0);
  path.check = null;
  if (isDone(path, stop) || path.at !== stop) return '';
  if (total === CHECK_ROOMS * 3) {
    path.at = nextStop(path);
    return 'ahead';
  }
  const before = STOPS[STOPS.indexOf(stop) - 1];
  if (total > CHECK_ROOMS || !before || isBefore(before, path.from)) return '';
  path.at = before;
  return 'back';
};

export const starsFor = (right, asked) => (right >= asked ? 3 : right * 2 > asked ? 2 : 1);
/** Write down a finished room. `day` is today, `old` how many old puzzles in it needed another try.
    Returns her stars, what it pays, and where that takes her. */
export const finishRoom = (path, stop, room, right, { day = 0, old = 0 } = {}) => {
  const wasDone = isDone(path, stop);
  const before = starsOf(path, stop, room);
  const stars = starsFor(right, PUZZLES_IN_ROOM);
  const row = Array.from(starsIn(path, stop), (n) => n || 0);
  while (row.length < room) row.push(0);
  row[room] = Math.max(before, stars);
  path.rooms[stop] = row;
  path.now = null;
  path.today.rooms++;
  const skill = skillOf(stop, taughtIn(room));
  const waiting = path.review[skill];
  // Going back to something when it is time for it is as good as meeting it among new puzzles.
  if (room && day && waiting && (waiting.due <= day || isForgotten(waiting)))
    reviewed(path.review, skill, stars > 1, day);
  else if (room && day) learned(path.review, stop, taughtIn(room), day);
  // Going back to do better pays for each star she didn't have yet.
  if (before) return { stars, pay: REPLAY_PAY + Math.max(0, stars - before) * STAR_PAY, moved: '' };
  // Not during the check of where she starts, and a slip in an old puzzle says nothing about this room.
  const slipped = right + old < PUZZLES_IN_ROOM;
  if (slipped && !path.check && getPack(stop).practice[room - 1])
    path.owed[stop] = [...new Set([...(path.owed[stop] || []), room])];
  const moved = isPractice(room) ? '' : checkStart(path, stop, stars);
  const passed = !wasDone && isDone(path, stop);
  if (passed && path.at === stop) path.at = nextStop(path);
  const pay = isBefore(stop, path.from) ? REPLAY_PAY : 4 + stars * STAR_PAY;
  return { stars, pay, moved: moved || (passed ? 'passed' : '') };
};

const PER_ROOM = { teaching: [0], practice: [0, 2] };
/** Old puzzles that come back in this room, as { i: which puzzle, skill, level, easier }. `done` were answered before.
    Only for skills from the caves that are hers: nothing from long before her start. */
export const oldPuzzles = (path, stop, room, day, done = 0) => {
  const isNew = !starsOf(path, stop, room);
  if (!room || !isNew || path.check) return [];
  const hers = STOPS.filter((s) => !isGate(s) && !isBefore(s, path.from));
  const finished = hers.flatMap((s) =>
    allRooms(s)
      .filter((r) => starsOf(path, s, r))
      .map((r) => skillOf(s, r)),
  );
  addOld(path.review, finished, day);
  const due = dueOn(path.review, day).filter(
    (skill) => finished.includes(skill) && skill !== skillOf(stop, taughtIn(room)),
  );
  return PER_ROOM[isPractice(room) ? 'practice' : 'teaching']
    .filter((i) => i >= done)
    .slice(0, due.length)
    .map((i) => {
      const skill = due.shift();
      const [cave, lv] = skill.split('/');
      const { levels, practice: harder } = getPack(cave);
      return { i, skill, level: harder[lv - 1] || levels[lv - 1], easier: levels[lv - 1] };
    });
};
/** How well she knows what a room teaches, for her parent. */
export const knows = (path, stop, room) => {
  const stars = starsOf(path, stop, room);
  const again = starsOf(path, stop, practiceOf(room));
  const review = path.review[skillOf(stop, room)];
  if (!stars) return 'new';
  if (isForgotten(review)) return 'help';
  if (isRemembered(review)) return 'remembers';
  if (again === 1 && stars < 3) return 'help';
  return stars === 3 || again > 1 ? 'knows' : 'learning';
};

/** Which cave to start in, from a parent's answers. A stage of '' means she is mixed. */
export const suggest = ({ stage, easy, hard }) => {
  const caves = (keys) => keys.flatMap((key) => SKILLS[key][1]);
  const tricky = STOPS.filter((stop) => caves(hard).includes(stop));
  const simple = STOPS.filter((stop) => caves(easy).includes(stop) && !tricky.includes(stop));
  // Mixed means somewhere from 1C on, unless only the first steps are tricky.
  const start = tricky.find((stop) => !isBefore(stop, START)) || tricky[0];
  if (!stage && start) return { at: start, easy: simple, tricky };
  const from = STOPS.indexOf(
    stage ? LANDS.find((land) => land.stage === stage).stops[0] : 'puzzle-1c-patterns',
  );
  const at = STOPS.slice(from).find((stop) => !isGate(stop) && !simple.includes(stop));
  return { at: at || STOPS[from], easy: simple, tricky };
};
const reachBack = (path, stop) => {
  if (stop && isBefore(stop, path.from)) path.from = stop;
};
/** Start her in a cave. Stars she already has stay. The cave before it is hers too, in case this one is too hard. */
export const startAt = (path, { at, easy }) => {
  reachBack(path, STOPS[Math.max(0, STOPS.indexOf(at) - 1)]);
  return Object.assign(path, { at, easy, asked: true, check: [] });
};
/** A parent moves her along the path. */
export const move = (path, by) => {
  const i = STOPS.indexOf(path.at) + by;
  if (!STOPS[i]) return;
  reachBack(path, STOPS[i]);
  Object.assign(path, { at: STOPS[i], asked: true, check: null });
};
