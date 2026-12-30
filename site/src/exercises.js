/* Exercises come in packs: data in a fixed format (see exercises/README.md), checked here before use.
   The rest of the game only knows a pack's id and a level number. */
import { pick, range } from './puzzles/fields.js';
import { PUZZLES, makePuzzle } from './puzzles/index.js';

export const BASIC = 'basic-math';
/* A mix comes after the packs it is made of. */
export const BUILT_IN = [
  'basic-math',
  'puzzle-1a-count',
  'puzzle-1a-shapes',
  'puzzle-1a-compare',
  'puzzle-1b-add',
  'puzzle-1b-take',
  'puzzle-1b-sort',
  'puzzle-1c-add',
  'puzzle-1c-compare',
  'puzzle-1c-patterns',
  'puzzle-1d-numbers',
  'puzzle-1d-measure',
  'puzzle-1d-solve',
  'puzzle-2a-places',
  'puzzle-2a-compare',
  'puzzle-2a-add',
  'puzzle-2b-take',
  'puzzle-2b-expressions',
  'puzzle-2b-solve',
  'puzzle-1a-mix',
  'puzzle-1b-mix',
  'puzzle-1c-mix',
  'puzzle-1d-mix',
  'puzzle-2a-mix',
  'puzzle-2b-mix',
];
const TRAYS = [10, 20];

const packs = new Map();

const text = (value, max) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null);

const checkPlates = (list) => {
  if (!Array.isArray(list) || !list.length || list.length > 4) return null;
  const plates = list.map((p) => ({ count: p?.count, each: range(p?.each, 1, 6), weight: p?.weight }));
  const fine = plates.every((p) => [2, 3].includes(p.count) && p.each && p.weight > 0 && p.weight <= 1000);
  return fine ? plates : null;
};
/* Each type returns its own fields, or null when something is missing or out of bounds. */
const TYPES = {
  count(level, tray) {
    const answer = range(level.answer, 1, tray);
    if (!answer) return null;
    if (level.start === undefined) return { answer, start: null };
    const start = range(level.start, 0, answer[0] - 1);
    return start && { answer, start };
  },
  more(level, tray) {
    const answer = range(level.answer, 2, tray);
    const start = range(level.start, 0, tray - 1);
    return answer && start && start[0] < answer[0] ? { answer, start } : null;
  },
  less(level, tray) {
    const answer = range(level.answer, 0, tray - 1);
    const extra = range(level.extra, 1, tray);
    return answer && extra && answer[1] + extra[0] <= tray ? { answer, extra } : null;
  },
  share(level) {
    const plates = checkPlates(level.plates);
    return plates && { plates };
  },
};
export const isPuzzle = (level) => Object.hasOwn(PUZZLES, level.type);
const checkPuzzle = (name, level) => {
  const fields = PUZZLES[level.type].check(level);
  // Numbers can be fine one by one and still leave no puzzle to make.
  return fields && makePuzzle(level.type, fields) ? { name, type: level.type, ...fields } : null;
};
const checkLevel = (level) => {
  const name = text(level?.name, 30);
  if (name && isPuzzle(level)) return checkPuzzle(name, level);
  const tray = level?.tray ?? TRAYS[0];
  if (!name || !Object.hasOwn(TYPES, level.type) || !TRAYS.includes(tray)) return null;
  const fields = TYPES[level.type](level, tray);
  return fields && { name, type: level.type, tray, dots: level.dots === true, ...fields };
};

/* A mix has no levels of its own: it borrows all levels of the packs it names. */
const mixedLevels = (ids) =>
  Array.isArray(ids) &&
  ids.length &&
  ids.length <= 6 &&
  ids.every((id) => packs.has(id) && !packs.get(id).mix)
    ? ids.flatMap((id) => packs.get(id).levels)
    : [];

/** A clean copy of a pack holding only what the game understands, or null if anything needed is wrong. */
export const checkPack = (raw) => {
  const title = text(raw?.title, 30);
  const mix = raw?.mix !== undefined;
  if (raw?.format !== 1 || !title || !/^[a-z0-9-]{1,60}$/.test(raw.id) || !(mix || Array.isArray(raw.levels)))
    return null;
  const levels = mix ? mixedLevels(raw.mix) : raw.levels.map(checkLevel);
  if (!levels.length || (!mix && levels.length > 20) || levels.includes(null)) return null;
  // One more level beside each, for whoever needs another go. A pack may leave them out.
  const practice = mix || !Array.isArray(raw.practice) ? [] : raw.practice.map(checkLevel);
  if (practice.length && (practice.length !== levels.length || practice.includes(null))) return null;
  const tags = (Array.isArray(raw.tags) ? raw.tags : []).map((tag) => text(tag, 30)).filter(Boolean);
  return {
    id: raw.id,
    title,
    language: text(raw.language, 12) || 'en',
    tags: tags.slice(0, 20),
    stage: text(raw.stage, 12) || '',
    about: text(raw.about, 120) || '',
    mix,
    aloud: raw.aloud === true,
    levels,
    practice,
  };
};

/** Make a pack available. Returns false if it isn't a proper pack. */
export const addPack = (raw) => {
  const pack = checkPack(raw);
  if (pack) packs.set(pack.id, pack);
  return !!pack;
};
export const loadPacks = async () => {
  const files = await Promise.all(
    BUILT_IN.map(async (name) => {
      const answer = await fetch(`exercises/${name}.json`);
      return answer.ok ? answer.json() : null;
    }),
  );
  // Files arrive in any order, but a mix needs its packs to be there first.
  files.forEach((raw, i) => {
    if (!addPack(raw)) throw new Error(`Exercise pack ${BUILT_IN[i]} did not load`);
  });
};
export const allPacks = () => [...packs.values()];
export const getPack = (id) => packs.get(id);
/** The packs without a stage are the first steps. */
export const stages = () => [...new Set(allPacks().map((pack) => pack.stage))];

/* A lesson is { pack, lv, ... }. Level 0 means the game picks the level that fits her. */
export const canPlay = (lesson) =>
  !!packs.get(lesson.pack) && lesson.lv <= packs.get(lesson.pack).levels.length;
export const levelName = (id, lv) => {
  if (!lv) return packs.get(id)?.mix ? 'All kinds, mixed' : 'Fits her level';
  return packs.get(id)?.levels[lv - 1]?.name;
};

/* ---------- Questions ---------- */
const pickPlates = (plates, random) => {
  let left = random() * plates.reduce((sum, p) => sum + p.weight, 0);
  return plates.find((p) => (left -= p.weight) < 0) || plates[0];
};
const MAKE = {
  count: (level, random) => ({
    n: pick(level.answer, random),
    given: level.start ? pick(level.start, random) : 0,
  }),
  more: (level, random) => {
    const n = pick(level.answer, random);
    return { n, given: pick([level.start[0], Math.min(level.start[1], n - 1)], random) };
  },
  less: (level, random) => {
    const n = pick(level.answer, random);
    return { n, given: pick([n + level.extra[0], Math.min(level.tray, n + level.extra[1])], random) };
  },
  share: (level, random) => {
    const plates = pickPlates(level.plates, random);
    const n = pick(plates.each, random);
    return { n, given: 0, plates: plates.count, pile: n * plates.count };
  },
};
/** One question: n is the answer, given is what is already on the tray. Avoids asking for the last n again. */
export const makeQuestion = (level, lastN = null, random = Math.random) => {
  let question;
  let tries = 0;
  do question = MAKE[level.type](level, random);
  while (question.n === lastN && ++tries < 20);
  return { kind: level.type, cap: level.tray, plates: 0, pile: 0, ...question };
};

/* Puzzles she just had don't come back soon, not even in the next lesson. */
const recent = [];
export const nextPuzzle = (level, random = Math.random) => {
  let q;
  let tries = 0;
  let key;
  do {
    q = makePuzzle(level.type, level, random) || q;
    key = JSON.stringify(q);
  } while (recent.includes(key) && ++tries < 20);
  recent.push(key);
  if (recent.length > 40) recent.shift();
  return q;
};
