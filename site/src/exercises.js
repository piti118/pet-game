/* Exercises come in packs: data in a fixed format (see exercises/README.md), checked here before use.
   The rest of the game only knows a pack's id and a level number. */
export const BASIC = 'basic-math';
const BUILT_IN = ['basic-math.json'];
const TRAYS = [10, 20];

const packs = new Map();

const text = (value, max) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null);
/* A range must hold at least two numbers, or the same question would come up every time. */
const range = (value, low, high) =>
  Array.isArray(value) &&
  value.length === 2 &&
  value.every(Number.isInteger) &&
  value[0] >= low &&
  value[1] <= high &&
  value[0] < value[1]
    ? [value[0], value[1]]
    : null;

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
const checkLevel = (level) => {
  const name = text(level?.name, 30);
  const tray = level?.tray ?? TRAYS[0];
  if (!name || !Object.hasOwn(TYPES, level.type) || !TRAYS.includes(tray)) return null;
  const fields = TYPES[level.type](level, tray);
  return fields && { name, type: level.type, tray, dots: level.dots === true, ...fields };
};

/** A clean copy of a pack holding only what the game understands, or null if anything needed is wrong. */
export const checkPack = (raw) => {
  const title = text(raw?.title, 30);
  if (raw?.format !== 1 || !title || !/^[a-z0-9-]{1,60}$/.test(raw.id) || !Array.isArray(raw.levels))
    return null;
  const levels = raw.levels.map(checkLevel);
  if (!levels.length || levels.length > 20 || levels.includes(null)) return null;
  const tags = (Array.isArray(raw.tags) ? raw.tags : []).map((tag) => text(tag, 30)).filter(Boolean);
  return { id: raw.id, title, language: text(raw.language, 12) || 'en', tags: tags.slice(0, 20), levels };
};

/** Make a pack available. Returns false if it isn't a proper pack. */
export const addPack = (raw) => {
  const pack = checkPack(raw);
  if (pack) packs.set(pack.id, pack);
  return !!pack;
};
export const loadPacks = () =>
  Promise.all(
    BUILT_IN.map(async (file) => {
      const answer = await fetch(`exercises/${file}`);
      if (!answer.ok || !addPack(await answer.json())) throw new Error(`Exercise pack ${file} did not load`);
    }),
  );
export const allPacks = () => [...packs.values()];
export const getPack = (id) => packs.get(id);

/* A lesson is { pack, lv, ... }. Level 0 means the game picks the level that fits her. */
export const canPlay = (lesson) =>
  !!packs.get(lesson.pack) && lesson.lv <= packs.get(lesson.pack).levels.length;
export const levelName = (id, lv) => (lv ? packs.get(id)?.levels[lv - 1]?.name : 'Fits her level');

/* ---------- Questions ---------- */
const pick = ([low, high], random) => low + Math.floor(random() * (high - low + 1));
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
