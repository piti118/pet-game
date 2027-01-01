/* How a puzzle is solved, one thought at a time, so she can watch instead of reading how it works.
   Rules only: world/board.js plays the steps with a hand, some light and a short line of words.
   A step has `say`, and whatever else it needs:
     state   the board after this step
     touch   what the hand does to get there: { tile, slot } or one of { card, cell, block, hop, turn, slide, clock, box,
             digit }
     cells, parts, card, clue, tile   what to light up
     box     the box she would be typing in
     notes   what each tile turned out to be worth
     quick   one of many small steps in a row */
import { clueFits, clueText, clockText } from './boards.js';
import { nextLine, typed } from './cross.js';
import { play } from './index.js';
import { storySteps } from './stories.js';
import { evaluate, fits, valuesOf } from './tiles.js';

const signed = (by) => (by < 0 ? `- ${-by}` : `+ ${by}`);
const sum = (from, by) => `${from} ${signed(by)} = ${from + by}`;

/* ---------- Tiles ---------- */
const orAsk = (v) => (v === null ? '?' : v);
const lineText = (tokens, vals) =>
  tokens
    .map((t) => t.op ?? (t.cells ? t.cells.map((c) => orAsk(vals[c])).join('') : t.n))
    .join(' ')
    .replaceAll('( ', '(')
    .replaceAll(' )', ')');
const apart = (a, b, by) =>
  a === null || b === null
    ? `${orAsk(a)} and ${orAsk(b)} are ${orAsk(by)} apart`
    : `${Math.max(a, b)} - ${Math.min(a, b)} = ${orAsk(by)}`;
/* A part in numbers, with ? for what she doesn't know yet. */
const PART_TEXT = {
  total: (p, v) =>
    `${p.cells.map((c, i) => `${i ? (p.signs?.[i] < 0 ? ' - ' : ' + ') : ''}${orAsk(v[c])}`).join('')} = ${p.total}`,
  gap: (p, v) => apart(v[p.cells[0]], v[p.cells[1]], p.total),
  stack: (p, v) => `${orAsk(v[p.cells[1]])} + ${orAsk(v[p.cells[2]])} = ${orAsk(v[p.cells[0]])}`,
  apartBy: (p, v) => apart(v[p.cells[1]], v[p.cells[2]], v[p.cells[0]]),
  compare: (p, v) => {
    const whole = `${lineText(p.left, v)} ${p.op} ${lineText(p.right, v)}`;
    const known = p.cells.every((c) => v[c] !== null);
    const worked = [p.left, p.right].some((side) => side.length > 1);
    if (p.op === '=' || !known || !worked) return whole;
    return `${whole}, because ${evaluate(p.left, v)} ${p.op} ${evaluate(p.right, v)}`;
  },
};
const unknownIn = (part, vals) => [...new Set(part.cells)].filter((c) => vals[c] === null);
const put = (at, slot, tile) => at.map((t, i) => (i === slot ? tile : t));

/* Always go where only one number is missing. When there is no such place, try a number and see. */
const byParts = (q) => {
  const steps = [];
  const checked = new Set();
  let at = play.start(q);
  let tried = false;
  while (at.includes(null)) {
    const vals = valuesOf(q, at);
    const open = q.parts
      .map((part) => ({ part, unknown: unknownIn(part, vals) }))
      .filter(({ unknown }) => unknown.length)
      .sort((a, b) => a.unknown.length - b.unknown.length);
    const { part, unknown } = open[0];
    const { slot } = q.cells[unknown[0]];
    const tile = q.answer[slot];
    const sure = unknown.length === 1;
    if (sure) steps.push({ say: PART_TEXT[part.rule](part, vals), cells: part.cells, parts: [part] });
    else tried = true;
    at = put(at, slot, tile);
    const say = sure ? PART_TEXT[part.rule](part, valuesOf(q, at)) : `Try ${q.tiles[tile].t}`;
    if (sure) checked.add(part);
    steps.push({
      say,
      state: at,
      touch: { tile, slot },
      cells: sure ? part.cells : [unknown[0]],
      parts: sure ? [part] : [],
    });
  }
  if (tried) {
    const vals = valuesOf(q, at);
    for (const part of q.parts)
      if (!checked.has(part))
        steps.push({ say: PART_TEXT[part.rule](part, vals), cells: part.cells, parts: [part] });
  }
  return steps;
};

const fill = (q, at, cell, before, after, cells) => {
  const { slot } = q.cells[cell];
  const state = put(at, slot, q.answer[slot]);
  return [
    { say: before, cells },
    { say: after, state, touch: { tile: q.answer[slot], slot }, cells },
  ];
};
/* The smallest group of shapes that comes again and again. */
const unitOf = (list) => {
  let size = 1;
  while (list.some((v, i) => i >= size && v !== list[i - size])) size++;
  return size;
};
const shapes = (q) => {
  const list = valuesOf(q, q.answer);
  const size = unitOf(list);
  const group = (from) => list.map((_, i) => i).filter((i) => i >= from && i < from + size);
  const steps = [
    { say: 'This comes first', cells: group(0) },
    { say: 'Then the same again', cells: group(size) },
  ];
  let at = play.start(q);
  q.cells.forEach(({ slot }, cell) => {
    if (slot === undefined) return;
    const vals = valuesOf(q, at);
    const like = list.findIndex((_, i) => vals[i] !== null && (i - cell) % size === 0);
    steps.push(...fill(q, at, cell, 'Which one is in the same place?', 'The same as this one', [like, cell]));
    at = steps.at(-1).state;
  });
  return steps;
};
const jumps = (q) => {
  const list = valuesOf(q, q.answer);
  const jumpTo = (i) => list[i] - list[i - 1];
  // How she gets to number i from the ones before it.
  const ways = {
    two: (i) => [`${list[i - 2]} + ${list[i - 1]} = `, [i - 2, i - 1, i]],
    double: (i) => [`${list[i - 1]} + ${list[i - 1]} = `, [i - 1, i]],
  };
  const way = ways[q.rule] || ((i) => [`${list[i - 1]} ${signed(jumpTo(i))} = `, [i - 1, i]]);
  let at = play.start(q);
  const steps = [];
  const seen = (i) => i > 0 && q.cells[i].slot === undefined && q.cells[i - 1].slot === undefined;
  const shown = q.rule === 'step' ? [list.findIndex((_, i) => seen(i))] : q.rule === 'grow' ? [1, 2] : [2];
  for (const i of shown) steps.push({ say: way(i)[0] + list[i], cells: way(i)[1] });
  const holes = q.cells.map((_, i) => i).filter((i) => q.cells[i].slot !== undefined);
  while (holes.length) {
    const vals = valuesOf(q, at);
    // From the left when she can, or back from the number after it.
    const next = Math.max(
      0,
      holes.findIndex((i) => (i > 0 && vals[i - 1] !== null) || (vals[i + 1] ?? null) !== null),
    );
    const [i] = holes.splice(next, 1);
    if (i > 0 && vals[i - 1] !== null) {
      const [text, cells] = way(i);
      steps.push(...fill(q, at, i, `${text}?`, text + list[i], cells));
    } else {
      const jump = signed(jumpTo(i + 1));
      const text = (n) => `${n} ${jump} = ${list[i + 1]}`;
      steps.push(...fill(q, at, i, text('?'), text(list[i]), [i, i + 1]));
    }
    at = steps.at(-1).state;
  }
  return steps;
};
const inOrder = (q) => {
  const steps = [];
  let notes = {};
  q.tiles.forEach(({ t, v }, tile) => {
    const near = q.to !== null;
    if (!near && !/[+-]/.test(t)) return;
    notes = { ...notes, [tile]: v };
    steps.push({ say: near ? `${apart(+t, q.to, v)} away` : `${t} = ${v}`, tile, notes });
  });
  const best = q.to !== null ? 'Closest' : q.down ? 'Biggest' : 'Smallest';
  let at = play.start(q);
  q.answer.forEach((tile, slot) => {
    at = put(at, slot, tile);
    const word = slot ? 'Then' : `${best}:`;
    steps.push({ say: `${word} ${q.tiles[tile].t}`, state: at, touch: { tile, slot }, cells: [slot], notes });
  });
  return steps;
};
const friends = (q) => {
  const steps = [];
  let at = play.start(q);
  const stand = (slot, say, parts) => {
    at = put(at, slot, q.answer[slot]);
    steps.push({ say, state: at, touch: { tile: q.answer[slot], slot }, cells: [slot], parts });
  };
  for (const part of q.parts)
    if (part.rule === 'first' || part.rule === 'last') {
      steps.push({ say: `Who is ${part.rule}?`, parts: [part] });
      stand(part.rule === 'first' ? 0 : at.length - 1, 'This clue says it', [part]);
    }
  at.forEach((tile, slot) => tile === null && stand(slot, 'Try a friend here', []));
  for (const part of q.parts) steps.push({ say: 'Is this clue true? Yes!', parts: [part] });
  return steps;
};

/* ---------- Boards of their own ---------- */
const pickCards = (q) => {
  let state = play.start(q);
  let total = 0;
  return q.cards
    .map((n, card) => ({ n, card }))
    .filter(({ card }) => q.answer[card])
    .sort((a, b) => b.n - a.n)
    .map(({ n, card }) => {
      const say = total ? sum(total, n) : `Start with ${n}`;
      total += n;
      state = put(state, card, true);
      return { say, state, touch: { card } };
    });
};
const crossOut = (q) => {
  const steps = [];
  let state = play.start(q);
  for (const clue of q.clues) {
    steps.push({ say: clueText(clue), clue });
    q.cards.forEach((n, card) => {
      if (state[card] || clueFits(clue, n)) return;
      state = put(state, card, true);
      steps.push({ say: `Not ${n}`, state, touch: { card }, clue, quick: true });
    });
  }
  const last = state.indexOf(false);
  return [...steps, { say: `${q.cards[last]} fits every clue`, card: last }];
};
const walk = (q) => {
  let total = q.cells?.[q.start];
  return q.answer.slice(1).map((cell, i) => {
    const n = q.cells?.[cell];
    const by = q.rule === 'skip' ? q.by : n;
    const say = q.rule === 'visit' ? `${i + 1} of ${q.steps} steps` : sum(total, by);
    total += by;
    return { say, state: q.answer.slice(0, i + 2), touch: { cell } };
  });
};
const PIECES = ['hundred', 'ten', 'one'];
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const build = (q) => {
  const steps = [];
  const plain = [Math.floor(q.total / 100), Math.floor(q.total / 10) % 10, q.total % 10];
  let state = play.start(q);
  const step = (say, i, by, more = {}) => {
    state = state.map((n, j) => (j === i ? n + by : n));
    steps.push({ say, state, touch: { block: `${i}:${Math.sign(by)}` }, ...more });
  };
  plain.forEach((n, i) => {
    for (let k = 1; k <= n; k++) step(many(k, PIECES[i]), i, 1, { quick: k < n });
  });
  const used = () => state.reduce((a, b) => a + b, 0);
  if (!q.count || used() === q.count) return steps;
  steps.push({ say: `That is ${many(used(), 'block')}. We want ${q.count}` });
  for (const i of [0, 1])
    while (state[i] > q.answer[i]) {
      step(`Take 1 ${PIECES[i]} away`, i, -1);
      step(`Put 10 ${PIECES[i + 1]}s back. The same!`, i + 1, 10);
    }
  steps.push({ say: `Now it is ${many(used(), 'block')}` });
  return steps;
};
const hop = (q) => {
  let at = q.start;
  return q.answer.map((by, i) => {
    const say = sum(at, by);
    at += by;
    return { say, state: q.answer.slice(0, i + 1), touch: { hop: by } };
  });
};
const HALF_DAY = 720;
const setClock = (q) => {
  const steps = [];
  let state = play.start(q);
  const [hours, minutes] = [Math.floor((q.later || q.answer) / 60), (q.later || q.answer) % 60];
  if (!q.later) {
    steps.push({
      say: `Short hand: ${hours || 12}`,
      state: hours * 60,
      touch: { clock: 'hour' },
    });
    if (minutes)
      steps.push({ say: `Long hand: ${minutes} minutes`, state: q.answer, touch: { clock: 'minute' } });
    return [...steps, { say: `It says ${clockText(q.answer)}` }];
  }
  const later = (by, say, quick) => {
    state = (state + by) % HALF_DAY;
    steps.push({ say: `${say} later: ${clockText(state)}`, state, touch: { turn: by }, quick });
  };
  for (let h = 1; h <= hours; h++) later(60, many(h, 'hour'), false);
  for (let m = q.snap; m <= minutes; m += q.snap)
    later(q.snap, `${hours ? `${many(hours, 'hour')} and ` : ''}${m} minutes`, m < minutes);
  return steps;
};
const cut = (q) => {
  const steps = [];
  if (q.other) {
    const { length } = q.other;
    steps.push({ say: `The pink one is ${length} long` });
    steps.push({ say: `${sum(length, q.length - length)}. Make yours ${q.length}` });
  }
  for (let n = 1; n <= q.length; n++)
    steps.push({
      say: many(n, 'space'),
      state: q.from + n,
      touch: { slide: q.from + n },
      quick: n < q.length,
    });
  return steps;
};
const findSpot = (q) => {
  const value = (tick) => q.start + tick * q.unit;
  if (q.between) {
    const [a, b] = q.between;
    const half = (b - a) / 2;
    return [
      { say: `${b} - ${a} = ${b - a}` },
      { say: `Half of ${b - a} is ${half}` },
      { say: sum(a, half), state: q.answer, touch: { slide: q.answer } },
      { say: `${half} from ${a}, and ${half} from ${b}` },
    ];
  }
  const steps = [];
  let tick = 0;
  while (tick < q.answer) {
    // Long lines first: they are ten and five steps apart.
    const by = [10, 5, 1].find((n) => tick + n <= q.answer);
    tick += by;
    steps.push({
      say: `${value(tick)}`,
      state: tick,
      touch: { slide: tick },
      quick: by === 1 && tick < q.answer,
    });
  }
  return steps;
};

/* One line at a time, and each number typed digit by digit. */
const typeIn = (q) => {
  const steps = [];
  let state = play.start(q);
  while (state.includes(null)) {
    const vals = valuesOf(q, state);
    const { part, cell, back } = nextLine(vals);
    const box = q.cells[cell].slot;
    const on = { cells: part.cells, parts: [part], box };
    const ask = PART_TEXT.stack(part, vals);
    steps.push({ say: ask, cells: part.cells, parts: [part] });
    if (back) {
      const [total, known] = [vals[part.cells[0]], vals[part.cells.find((c, i) => i && c !== cell)]];
      steps.push({ say: `${total} - ${known} = ?`, cells: part.cells, parts: [part] });
    }
    const { say } = steps.at(-1);
    steps.push({ say, touch: { box }, quick: true, ...on });
    for (const digit of String(q.answer[box])) {
      state = put(state, box, typed(state[box], +digit));
      steps.push({ say, state, touch: { digit }, quick: true, ...on });
    }
    steps.push({ say: PART_TEXT.stack(part, valuesOf(q, state)), cells: part.cells, parts: [part] });
  }
  return steps;
};

/* The thinking first, then the number it leads to. */
const tellStory = (q) => {
  const steps = storySteps(q);
  const { say } = steps.at(-1);
  steps.push({ say, touch: { box: 0 }, quick: true, box: 0 });
  let n = null;
  for (const digit of String(q.answer[0])) {
    n = typed(n, +digit);
    steps.push({ say, state: [n], touch: { digit }, quick: true, box: 0 });
  }
  return steps;
};

const SHOW = {
  grid: byParts,
  tower: byParts,
  corners: byParts,
  equation: byParts,
  secret: byParts,
  pattern: (q) => (q.pictures ? shapes(q) : jumps(q)),
  order: inOrder,
  lineup: friends,
  basket: pickCards,
  mystery: crossOut,
  path: walk,
  blocks: build,
  hops: hop,
  clock: setClock,
  ribbon: cut,
  spot: findSpot,
  cross: typeIn,
  story: tellStory,
};
/* A picture puzzle is one or two taps, and its picture says the rest. */
const plainSteps = (q) => {
  const steps = [];
  let state = play.start(q);
  while (!play.right(q, state)) {
    state = play.help(q, state);
    steps.push({ say: '', state });
  }
  return steps;
};
/** Every step from an empty board to a right answer. */
export const showSteps = (q) => (SHOW[q.kind] || plainSteps)(q);
/** The parts of a puzzle that are full and true, to colour in. */
export const goodParts = (q, at) => {
  if (!q.parts || q.kind === 'lineup') return [];
  const vals = valuesOf(q, at);
  return q.parts.filter((part) => part.cells.every((c) => vals[c] !== null) && fits(part, vals));
};
