/* Puzzles with a board of their own: build with blocks, hop, set a clock, draw a path...
   Each one says how its state starts, when it can be checked, when it is right, and what one step of help does. */
import { add, choose, complete, different, oneOf, pick, range, shuffle, whole } from './fields.js';

/* ---------- Pick: tap the cards that add up to the total ---------- */
const flip = (list, i) => list.map((x, j) => (j === i ? !x : x));
const cardHelp = (q, on) => {
  const i = on.findIndex((x, j) => x !== q.answer[j]);
  return i < 0 ? on : flip(on, i);
};
const picked = (q, on) => add(q.cards.filter((_, i) => on[i]));
const basket = {
  check: (level) => {
    const fields = complete({
      numbers: range(level.numbers, 1, 99),
      cards: whole(level.cards, 4, 8, 5),
      take: whole(level.take, 2, 5, 3),
      step: oneOf(level.step, [1, 5, 10], 1),
      places: level.places === true,
    });
    return fields && fields.take < fields.cards ? fields : null;
  },
  make: (level, random) => {
    let cards;
    if (level.places) {
      // Cards such as 300, 40 and 7: two of each kind, and she needs one of each.
      const kinds = [100, 10, 1].slice(3 - level.take);
      const pairs = kinds.map((k) => different(2, level.numbers, random)?.map((n) => n * k));
      if (level.take > 3 || pairs.includes(undefined)) return null;
      cards = shuffle(pairs.flat(), random);
      const chosen = pairs.map((p) => p[0]);
      return { kind: 'basket', cards, total: add(chosen), answer: cards.map((c) => chosen.includes(c)) };
    }
    cards = different(level.cards, level.numbers, random)?.map((n) => n * level.step);
    if (!cards) return null;
    const answer = shuffle(
      cards.map((_, i) => i < level.take),
      random,
    );
    return { kind: 'basket', cards, total: add(cards.filter((_, i) => answer[i])), answer };
  },
  ask: (q) => `Pick cards that make ${q.total}`,
  how: (q) =>
    q.cards.some((c) => c >= 100)
      ? 'Find the hundreds, then the tens, then the ones'
      : 'Look for friendly pairs first',
  start: (q) => q.cards.map(() => false),
  ready: (q, on) => on.includes(true),
  right: (q, on) => picked(q, on) === q.total,
  help: cardHelp,
  tell: (q, on) => {
    const now = picked(q, on);
    return now < q.total
      ? `That is ${now}. ${q.total - now} more!`
      : `That is ${now}. ${now - q.total} too many!`;
  },
};

/* ---------- Mystery number: cross out what doesn't fit the clues ---------- */
const digits = (n) => Array.from(String(n), Number);
const CLUES = {
  more: { fits: (n, x) => n > x, from: (n, random) => n - pick([1, 12], random) },
  less: { fits: (n, x) => n < x, from: (n, random) => n + pick([1, 12], random) },
  hundreds: { fits: (n, x) => Math.floor(n / 100) === x, from: (n) => Math.floor(n / 100) },
  tens: { fits: (n, x) => Math.floor(n / 10) % 10 === x, from: (n) => Math.floor(n / 10) % 10 },
  ones: { fits: (n, x) => n % 10 === x, from: (n) => n % 10 },
  digits: { fits: (n, x) => add(digits(n)) === x, from: (n) => add(digits(n)) },
  up: { fits: (n) => digits(n).every((d, i, all) => !i || d > all[i - 1]), from: () => 0 },
  down: { fits: (n) => digits(n).every((d, i, all) => !i || d < all[i - 1]), from: () => 0 },
};
export const clueFits = (clue, n) => CLUES[clue.rule].fits(n, clue.x);
/** Words for a clue. Numbers stand out on their own, so she can go by those. */
export const clueText = ({ rule, x }) =>
  ({
    more: `More than ${x}`,
    less: `Less than ${x}`,
    hundreds: `${x} hundred${x === 1 ? '' : 's'}`,
    tens: `${x} ten${x === 1 ? '' : 's'}`,
    ones: `${x} one${x === 1 ? '' : 's'}`,
    digits: `Digits add up to ${x}`,
    up: 'Digits go up, like 257',
    down: 'Digits go down, like 752',
  })[rule];
const mystery = {
  check: (level) => {
    const clues = Array.isArray(level.clues) ? level.clues : [];
    const known = clues.length >= 2 && clues.every((c) => Object.hasOwn(CLUES, c));
    const count = whole(level.count, 2, 4, 2);
    return complete({
      numbers: range(level.numbers, 1, 999),
      cards: oneOf(level.cards, [6, 8, 9, 12], 8),
      clues: known && count <= clues.length ? [...clues] : null,
      count,
    });
  },
  make: (level, random) => {
    const n = pick(level.numbers, random);
    const clues = shuffle(level.clues, random)
      .slice(0, level.count)
      .map((rule) => ({ rule, x: CLUES[rule].from(n, random) }));
    if (clues.some((c) => c.x < 0 || !clueFits(c, n))) return null;
    // Every clue is needed: for each, one card that only this clue rules out.
    const cards = [n];
    const find = (fine) => {
      for (let i = 0; i < 400; i++) {
        const m = pick(level.numbers, random);
        if (!cards.includes(m) && fine(clues.filter((c) => !clueFits(c, m)))) return cards.push(m);
      }
      return 0;
    };
    for (const clue of clues) if (!find((bad) => bad.length === 1 && bad[0] === clue)) return null;
    while (cards.length < level.cards) if (!find((bad) => bad.length)) return null;
    const mixed = shuffle(cards, random);
    return { kind: 'mystery', cards: mixed, clues, answer: mixed.map((m) => m !== n) };
  },
  ask: () => 'Cross out what does not fit',
  how: () => 'Take one clue at a time. One number stays',
  start: (q) => q.cards.map(() => false),
  ready: (q, on) => on.includes(true),
  right: (q, on) => on.every((x, i) => x === q.answer[i]),
  help: cardHelp,
  tell: (q, on) => {
    const gone = on.findIndex((x, i) => x && !q.answer[i]);
    if (gone >= 0) return `${q.cards[gone]} fits every clue. Bring it back`;
    const i = on.findIndex((x, j) => !x && q.answer[j]);
    return `${q.cards[i]} does not fit. Which clue says so?`;
  },
};

/* ---------- Path: draw a way through the squares ---------- */
export const neighbours = (size, a, b) =>
  Math.abs((a % size) - (b % size)) + Math.abs(Math.floor(a / size) - Math.floor(b / size)) === 1;
const wander = (size, start, length, random, end = null) => {
  const path = [start];
  while (path.length < length) {
    const next = Array.from({ length: size * size }, (_, i) => i).filter(
      (i) => neighbours(size, path.at(-1), i) && !path.includes(i),
    );
    if (!next.length) return null;
    path.push(choose(next, random));
    if (path.at(-1) === end && path.length < length) return null;
  }
  return end === null || path.at(-1) === end ? path : null;
};
const path = {
  check: (level) => {
    const rule = oneOf(level.rule, ['sum', 'skip', 'visit']);
    const size = whole(level.size, 3, 5, 4);
    return complete({
      rule,
      size,
      steps: range(level.steps, 3, 16),
      numbers: rule === 'visit' ? [0, 0] : range(level.numbers, 0, 200),
      by: rule === 'skip' ? range(level.by, 1, 100) : [0, 0],
      times: oneOf(level.times, [1, 5, 10], 1),
      down: level.down === true,
    });
  },
  /* Sum and visit go from the top left to the bottom right. Skip starts anywhere and ends anywhere. */
  make: (level, random) => {
    const { rule, size } = level;
    const count = size * size;
    const steps = pick(level.steps, random);
    const start = rule === 'skip' ? Math.floor(random() * count) : 0;
    if (steps + 1 > count) return null;
    const answer = wander(size, start, steps + 1, random, rule === 'skip' ? null : count - 1);
    if (!answer) return null;
    const q = { kind: 'path', rule, size, start, end: answer.at(-1), answer };
    if (rule === 'visit') {
      const inner = shuffle(answer.slice(1, -1), random);
      const berries = inner.slice(0, Math.min(3, inner.length - 1));
      const off = Array.from({ length: count }, (_, i) => i).filter((i) => !answer.includes(i));
      return { ...q, steps, berries, puddles: shuffle(off, random).slice(0, Math.ceil(off.length / 2)) };
    }
    if (rule === 'sum') {
      const cells = Array.from({ length: count }, () => pick(level.numbers, random) * level.times);
      return { ...q, cells, total: add(answer.map((i) => cells[i])) };
    }
    const by = pick(level.by, random) * level.times * (level.down ? -1 : 1);
    const first = pick(level.numbers, random) * level.times;
    const line = answer.map((_, i) => first + i * by);
    if (line.at(-1) < 0 || line.at(-1) > 999) return null;
    // The other squares hold numbers she would land on with a wrong jump, never the right next one twice.
    const cells = Array.from({ length: count }, (_, i) => {
      const at = answer.indexOf(i);
      if (at >= 0) return line[at];
      const near = choose(line, random) + choose([-2, -1, 1, 2], random) * level.times;
      return near < 0 || line.includes(near) ? line.at(-1) + (by < 0 ? -1 : 1) * level.times : near;
    });
    if (cells.some((n, i) => n < 0 || (line.includes(n) && !answer.includes(i)))) return null;
    return { ...q, cells, by };
  },
  ask: (q) =>
    ({
      sum: `Walk home. Squares add up to ${q.total}`,
      skip: `Count by ${Math.abs(q.by)}${q.by < 0 ? ', going down' : ''}. Draw the way`,
      visit: `Get every berry. Be home in ${q.steps} steps`,
    })[q.rule],
  how: (q) =>
    ({
      sum: 'Drag from the paw to the house. Add as you go',
      skip: 'Drag from the paw. Every jump is the same',
      visit: 'Drag from the paw. Keep out of the water',
    })[q.rule],
  start: (q) => [q.start],
  ready: (q, way) => way.length > 1,
  right: (q, way) => {
    const joined = way.every((c, i) => !i || (neighbours(q.size, way[i - 1], c) && way.indexOf(c) === i));
    if (!joined || way[0] !== q.start || way.at(-1) !== q.end) return false;
    if (q.rule === 'sum') return add(way.map((c) => q.cells[c])) === q.total;
    if (q.rule === 'skip') return way.every((c, i) => !i || q.cells[c] - q.cells[way[i - 1]] === q.by);
    return (
      way.length - 1 === q.steps &&
      q.berries.every((b) => way.includes(b)) &&
      !way.some((c) => q.puddles.includes(c))
    );
  },
  help: (q, way) => {
    let same = 0;
    while (same < way.length && way[same] === q.answer[same]) same++;
    return q.answer.slice(0, same + 1);
  },
  tell: (q, way) => {
    if (q.rule === 'skip') {
      const i = way.findIndex((c, j) => j && q.cells[c] - q.cells[way[j - 1]] !== q.by);
      return i < 0
        ? 'Keep going, there is more'
        : `From ${q.cells[way[i - 1]]} to ${q.cells[way[i]]} is a different jump`;
    }
    if (way.at(-1) !== q.end) return 'Go all the way home';
    if (q.rule === 'sum') return `That way makes ${add(way.map((c) => q.cells[c]))}, not ${q.total}`;
    if (!q.berries.every((b) => way.includes(b))) return 'You missed a berry';
    return `That was ${way.length - 1} steps. Try ${q.steps}`;
  },
};

/* ---------- Blocks: hundreds, tens and ones ---------- */
const PLACES = [100, 10, 1];
export const MOST_BLOCKS = [9, 19, 19];
const worth = (have) => add(have.map((n, i) => n * PLACES[i]));
const blocks = {
  check: (level) =>
    complete({
      numbers: range(level.numbers, 1, 999),
      // How many blocks are swapped for ten smaller ones. Left out: any way to build it is fine.
      swaps: level.swaps === undefined ? [0, 0] : range(level.swaps, 0, 3),
      exact: level.swaps !== undefined,
    }),
  make: (level, random) => {
    const total = pick(level.numbers, random);
    const answer = [Math.floor(total / 100), Math.floor(total / 10) % 10, total % 10];
    for (let left = pick(level.swaps, random); left > 0; left--) {
      const from = choose(
        [0, 1].filter((i) => answer[i] > 0 && answer[i + 1] + 10 <= MOST_BLOCKS[i + 1]),
        random,
      );
      if (from === undefined) return null;
      answer[from]--;
      answer[from + 1] += 10;
    }
    return {
      kind: 'blocks',
      total,
      answer,
      count: level.exact ? add(answer) : null,
      places: total > 99 ? 3 : 2,
    };
  },
  ask: (q) => (q.count ? `Make ${q.total} with ${q.count} blocks` : `Make ${q.total} with blocks`),
  how: (q) =>
    q.count ? 'One ten is the same as 10 ones. Swap to change how many' : 'Tens are sticks. Ones are dots',
  start: () => [0, 0, 0],
  ready: (q, have) => add(have) > 0,
  right: (q, have) => worth(have) === q.total && (q.count === null || add(have) === q.count),
  help: (q, have) => {
    const i = have.findIndex((n, j) => n !== q.answer[j]);
    return have.map((n, j) => (j === i ? q.answer[j] : n));
  },
  tell: (q, have) =>
    worth(have) !== q.total
      ? `That is ${worth(have)}. We want ${q.total}`
      : `${q.total}, yes! But with ${add(have)} blocks, not ${q.count}`,
};

/* ---------- Hops: get there in just a few jumps ---------- */
const reach = (q, hops) => q.start + add(hops);
/* The shortest way from one number to another, one ring of landing places at a time. */
const shortest = (start, target, hops, most) => {
  let ring = new Map([[start, []]]);
  const seen = new Set([start]);
  for (let n = 0; n <= most; n++) {
    if (ring.has(target)) return ring.get(target);
    const next = new Map();
    for (const [at, way] of ring)
      for (const hop of hops)
        if (at + hop >= 0 && !seen.has(at + hop)) {
          seen.add(at + hop);
          next.set(at + hop, [...way, hop]);
        }
    ring = next;
  }
  return null;
};
const hops = {
  check: (level) => {
    const sizes =
      Array.isArray(level.hops) && level.hops.length >= 2 && level.hops.length <= 3 ? level.hops : null;
    return complete({
      start: range(level.start, 0, 900),
      hops: sizes?.every((h) => [1, 2, 5, 10, 20, 100].includes(h)) ? [...sizes] : null,
      moves: range(level.moves, 1, 6),
      way: oneOf(level.way, ['up', 'down', 'any'], 'any'),
      // Going too far and coming back is the short way.
      back: level.back === true,
    });
  },
  make: (level, random) => {
    const start = pick(level.start, random);
    const sizes = [...new Set(level.hops)].sort((a, b) => b - a);
    const all = sizes.flatMap((h) => [h, -h]);
    const moves = pick(level.moves, random);
    const target = start + add(Array.from({ length: moves }, () => choose(all, random)));
    if (target < 0 || target > 999 || target === start) return null;
    if ((level.way === 'up' && target < start) || (level.way === 'down' && target > start)) return null;
    const answer = shortest(start, target, all, moves)?.sort((a, b) => Math.abs(b) - Math.abs(a));
    if (answer?.length !== moves || new Set(answer).size < 2) return null;
    if (level.back && !(answer.some((h) => h > 0) && answer.some((h) => h < 0))) return null;
    // Sorted hops could dip below zero on the way, where there is no line to land on.
    let at = start;
    if (answer.some((h) => (at += h) < 0)) return null;
    return { kind: 'hops', start, target, sizes, answer, most: moves };
  },
  ask: (q) => `Hop from ${q.start} to ${q.target}`,
  how: (q) =>
    q.answer.some((h) => h > 0) && q.answer.some((h) => h < 0)
      ? 'You can go too far and hop back'
      : 'Big hops first, then small ones',
  start: () => [],
  ready: (q, way) => way.length > 0,
  right: (q, way) => way.length <= q.most && reach(q, way) === q.target,
  help: (q, way) => {
    let same = 0;
    while (same < way.length && way[same] === q.answer[same]) same++;
    return q.answer.slice(0, same + 1);
  },
  tell: (q, way) => {
    const far = q.target - reach(q, way);
    return far > 0
      ? `You are at ${reach(q, way)}. ${far} more to go`
      : `You are at ${reach(q, way)}. ${-far} too far`;
  },
};

/* ---------- Clock ---------- */
const HALF_DAY = 720;
export const clockText = (minutes) =>
  `${Math.floor(minutes / 60) || 12}:${String(minutes % 60).padStart(2, '0')}`;
const span = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const hours = h && `${h} ${h === 1 ? 'hour' : 'hours'}`;
  return [hours, m && `${m} minutes`].filter(Boolean).join(' and ');
};
const clock = {
  check: (level) =>
    complete({
      step: oneOf(level.step, [5, 15, 30, 60], 30),
      // How many steps later. Left out: just set the time.
      later: level.later === undefined ? [0, 0] : range(level.later, 1, 24),
    }),
  make: (level, random) => {
    const from = pick([0, HALF_DAY / level.step - 1], random) * level.step;
    const later = pick(level.later, random) * level.step;
    // 12:00 is where the hands wait, so that one would be no work.
    if (!later && !from) return null;
    if (later >= HALF_DAY) return null;
    return {
      kind: 'clock',
      from: later ? from : null,
      later,
      answer: (from + later) % HALF_DAY,
      snap: level.step === 5 ? 5 : 15,
    };
  },
  ask: (q) =>
    q.later
      ? `It is ${clockText(q.from)}. Show ${span(q.later)} later`
      : `Set the clock to ${clockText(q.answer)}`,
  how: (q) =>
    q.later
      ? 'Move the hands on, a bit at a time'
      : 'The short hand shows the hour. The long hand shows minutes',
  start: (q) => q.from ?? 0,
  ready: () => true,
  right: (q, now) => now === q.answer,
  help: (q, now) => {
    const hour = Math.floor(q.answer / 60) * 60;
    return Math.floor(now / 60) * 60 === hour ? q.answer : hour + (now % 60);
  },
  tell: (q, now) => `Your clock says ${clockText(now)}`,
};

/* ---------- Ribbon: cut it to the right length ---------- */
export const RULER = 15;
const ribbon = {
  check: (level) =>
    complete({
      length: range(level.length, 1, RULER),
      from: level.from === undefined ? [0, 0] : range(level.from, 0, 8),
      than: level.than === undefined ? [0, 0] : range(level.than, 1, 9),
      way: oneOf(level.way, ['longer', 'shorter', 'any'], 'any'),
    }),
  make: (level, random) => {
    const length = pick(level.length, random);
    const from = pick(level.from, random);
    const by = pick(level.than, random);
    if (from + length > RULER) return null;
    const q = { kind: 'ribbon', from, length, answer: from + length, other: null };
    if (!by) return q;
    const way = level.way === 'any' ? choose(['longer', 'shorter'], random) : level.way;
    const size = way === 'longer' ? length - by : length + by;
    const at = size > 0 && size <= RULER ? pick([0, Math.min(3, RULER - size)], random) : -1;
    // Lined up ends would let her count from the pink one without measuring it.
    return at < 0 || at === from ? null : { ...q, other: { from: at, length: size }, by, way };
  },
  ask: (q) =>
    q.other ? `Make yours ${q.by} ${q.way} than the pink one` : `Make the ribbon ${q.length} long`,
  how: (q) =>
    q.other ? 'First see how long the pink one is' : 'Count the spaces, not the numbers at the end',
  start: (q) => q.from,
  ready: (q, end) => end !== q.from,
  right: (q, end) => end === q.answer,
  help: (q) => q.answer,
  tell: (q, end) => `Yours is ${end - q.from} long. ${end < q.answer ? 'Longer!' : 'Shorter!'}`,
};

/* ---------- Spot: find a number's place on the line ---------- */
export const TICKS = 20;
const spot = {
  check: (level) =>
    complete({
      start: range(level.start, 0, 90),
      unit: oneOf(level.unit, [1, 5, 10], 1),
      half: level.half === true,
    }),
  make: (level, random) => {
    const { unit } = level;
    const start = pick(level.start, random) * unit * 10;
    if (start + TICKS * unit > 999) return null;
    const value = (tick) => start + tick * unit;
    const q = { kind: 'spot', start, unit, between: null };
    if (!level.half) {
      const answer = pick([1, TICKS - 1], random);
      return answer === TICKS / 2 ? null : { ...q, answer, target: value(answer) };
    }
    const ends = different(2, [0, TICKS], random)?.sort((a, b) => a - b);
    if (!ends || (ends[0] + ends[1]) % 2 || ends[1] - ends[0] < 4) return null;
    const answer = (ends[0] + ends[1]) / 2;
    return { ...q, answer, target: value(answer), between: ends.map(value) };
  },
  ask: (q) =>
    q.between
      ? `What is halfway between ${q.between[0]} and ${q.between[1]}?`
      : `Where does ${q.target} live on the line?`,
  how: (q) =>
    q.between ? 'Take the same number of steps from both ends' : `Every small line is ${q.unit} more`,
  start: () => 0,
  ready: () => true,
  right: (q, tick) => tick === q.answer,
  help: (q) => q.answer,
  tell: (q, tick) => `You are at ${q.start + tick * q.unit}`,
};

export const BOARDS = { basket, mystery, path, blocks, hops, clock, ribbon, spot };
export { worth as blocksWorth, reach as hopsReach, picked as basketTotal };
