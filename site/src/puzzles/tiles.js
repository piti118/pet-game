/* Puzzles solved by putting tiles in empty places.
   A question is plain data: `cells` (a fixed number, or an empty `slot`), `tiles` to choose from, and `parts`, the
   things that must be true. Any filling that makes every part true is right, not only the one in `answer`. */
import {
  add,
  arrangements,
  choose,
  complete,
  different,
  oneOf,
  pick,
  range,
  shuffle,
  whole,
} from './fields.js';

const tile = (v, t = String(v)) => ({ t, v });

/* Hide some cells and turn them, with a few extra ones, into tiles. */
const build = (kind, cells, hidden, parts, extras, random, more = {}) => {
  const mixed = shuffle(
    [...hidden.map((cell, slot) => ({ ...cells[cell], slot })), ...extras.map((e) => ({ ...e, slot: -1 }))],
    random,
  );
  return {
    kind,
    cells: cells.map((c, i) => (hidden.includes(i) ? { slot: hidden.indexOf(i) } : c)),
    tiles: mixed.map(({ t, v }) => ({ t, v })),
    answer: hidden.map((_, slot) => mixed.findIndex((m) => m.slot === slot)),
    parts,
    ...more,
  };
};
const some = (count, from, random) =>
  shuffle(
    Array.from({ length: from }, (_, i) => i),
    random,
  )
    .slice(0, count)
    .sort((a, b) => a - b);

/** What each cell holds now: a number, or null while its place is empty. Without tiles she typed the number itself. */
export const valuesOf = (q, at) =>
  q.cells.map(({ slot, v }) => {
    if (slot === undefined) return v;
    return q.tiles && at[slot] !== null ? q.tiles[at[slot]].v : at[slot];
  });

/* Reads tokens such as 12 - ( _ + 3 ). `seen` collects the results on the way. */
export const evaluate = (tokens, vals, seen = []) => {
  let i = 0;
  const number = () => {
    const token = tokens[i++];
    if (token.op === '(') {
      const inside = line();
      i++;
      return inside;
    }
    return token.cells ? token.cells.reduce((a, c) => a * 10 + vals[c], 0) : token.n;
  };
  const line = () => {
    let total = number();
    while (tokens[i]?.op === '+' || tokens[i]?.op === '-') {
      const minus = tokens[i++].op === '-';
      const next = number();
      total += minus ? -next : next;
      seen.push(total);
    }
    return total;
  };
  return line();
};
const COMPARE = { '=': (a, b) => a === b, '<': (a, b) => a < b, '>': (a, b) => a > b };

/* What a part can ask for. `cells` are the places it looks at. */
const RULES = {
  total: (p, v) => add(p.cells.map((c, i) => v[c] * (p.signs?.[i] ?? 1))) === p.total,
  gap: (p, v) => Math.abs(v[p.cells[0]] - v[p.cells[1]]) === p.total,
  stack: (p, v) => v[p.cells[0]] === v[p.cells[1]] + v[p.cells[2]],
  apartBy: (p, v) => v[p.cells[0]] === Math.abs(v[p.cells[1]] - v[p.cells[2]]),
  is: (p, v) => v[p.cells[0]] === p.total,
  rising: (p, v) => v[p.cells[0]] < v[p.cells[1]],
  falling: (p, v) => v[p.cells[0]] > v[p.cells[1]],
  compare: (p, v) => COMPARE[p.op](evaluate(p.left, v), evaluate(p.right, v)),
  // Friends in a row: v[place] is who stands there.
  first: (p, v) => v[0] === p.a,
  last: (p, v) => v.at(-1) === p.a,
  left: (p, v) => v.indexOf(p.a) < v.indexOf(p.b),
  next: (p, v) => Math.abs(v.indexOf(p.a) - v.indexOf(p.b)) === 1,
  apart: (p, v) => Math.abs(v.indexOf(p.a) - v.indexOf(p.b)) > 1,
};
export const fits = (part, vals) => RULES[part.rule](part, vals);
export const broken = (q, at) => {
  const vals = valuesOf(q, at);
  return q.parts.filter((part) => !fits(part, vals));
};
/* Too easy when half of all fillings work. */
const isEasy = (q) => {
  let all = 0;
  let good = 0;
  for (const at of arrangements(
    q.tiles.map((_, i) => i),
    q.answer.length,
  )) {
    all++;
    if (!broken(q, at).length) good++;
  }
  return good * 2 > all;
};

const extrasFor = (level, cells, random, bounds = level.numbers, scale = 1) =>
  different(
    level.extra,
    bounds,
    random,
    cells.map((c) => c.v / scale),
  )?.map((n) => tile(n * scale));

/* ---------- Sum grid: every row and column has its total ---------- */
const grid = {
  check: (level) => {
    const size = oneOf(level.size, [2, 3], 2);
    const fields = complete({
      size,
      numbers: range(level.numbers, 0, 99),
      shown: whole(level.shown, 0, size * size - 2, 0),
      extra: whole(level.extra, 0, 3, 0),
    });
    return fields && fields.numbers[1] - fields.numbers[0] >= size * size - 1 + fields.extra ? fields : null;
  },
  make: (level, random) => {
    const { size } = level;
    const cells = different(size * size, level.numbers, random)?.map((n) => tile(n));
    const extras = cells && extrasFor(level, cells, random);
    if (!extras) return null;
    const line = (at) => ({ rule: 'total', cells: at, total: add(at.map((c) => cells[c].v)) });
    const nth = Array.from({ length: size }, (_, i) => i);
    const parts = [
      ...nth.map((r) => line(nth.map((c) => r * size + c))),
      ...nth.map((c) => line(nth.map((r) => r * size + c))),
    ];
    const hidden = some(size * size - level.shown, size * size, random);
    return build('grid', cells, hidden, parts, extras, random, { size });
  },
  ask: () => 'Each row and column adds up',
  how: () => 'Add along each row. Add down each column',
};

/* ---------- Tower: each box is made from the two below it ---------- */
const tower = {
  check: (level) => {
    const rows = oneOf(level.rows, [3, 4], 3);
    return complete({
      rows,
      op: oneOf(level.op, ['add', 'take'], 'add'),
      numbers: range(level.numbers, 0, 99),
      shown: whole(level.shown, 2, (rows * (rows + 1)) / 2 - 2, 3),
      extra: whole(level.extra, 0, 3, 0),
    });
  },
  make: (level, random) => {
    const { rows, op } = level;
    const lines = [different(rows, level.numbers, random)];
    if (!lines[0]) return null;
    while (lines[0].length > 1)
      lines.unshift(
        lines[0].slice(1).map((n, i) => (op === 'add' ? n + lines[0][i] : Math.abs(n - lines[0][i]))),
      );
    const cells = lines.flat().map((n) => tile(n));
    if (cells.some((c) => c.v < 1)) return null;
    const parts = [];
    for (let row = 0, at = 0; row < rows - 1; row++)
      for (let i = 0; i <= row; i++, at++)
        parts.push({ rule: op === 'add' ? 'stack' : 'apartBy', cells: [at, at + row + 1, at + row + 2] });
    const hidden = some(cells.length - level.shown, cells.length, random);
    // Only filling in tops would be plain sums: at least one box has to be worked out from above.
    if (!parts.some((p) => !hidden.includes(p.cells[0]) && p.cells.slice(1).some((c) => hidden.includes(c))))
      return null;
    const most = Math.max(...cells.map((c) => c.v));
    const extras = extrasFor(level, cells, random, [1, Math.max(most, 5)]);
    return extras && build('tower', cells, hidden, parts, extras, random, { rows, op });
  },
  ask: (q) =>
    q.op === 'add' ? 'Two boxes make the one on top' : 'The top box is how far apart the two below are',
  how: (q) =>
    q.op === 'add' ? 'Add two neighbours. Put it on top' : 'Big one take away small one. Put it on top',
};

/* ---------- Corners: the number on a side comes from the corners at its ends ---------- */
const corners = {
  check: (level) => {
    const count = oneOf(level.corners, [3, 4], 3);
    return complete({
      corners: count,
      op: oneOf(level.op, ['add', 'take'], 'add'),
      numbers: range(level.numbers, 0, 99),
      shown: whole(level.shown, 0, 1, 0),
      extra: whole(level.extra, 0, 3, 1),
    });
  },
  make: (level, random) => {
    const cells = different(level.corners, level.numbers, random)?.map((n) => tile(n));
    const extras = cells && extrasFor(level, cells, random);
    if (!extras) return null;
    const parts = cells.map((cell, i) => {
      const j = (i + 1) % cells.length;
      return level.op === 'add'
        ? { rule: 'total', cells: [i, j], total: cell.v + cells[j].v }
        : { rule: 'gap', cells: [i, j], total: Math.abs(cell.v - cells[j].v) };
    });
    const hidden = some(cells.length - level.shown, cells.length, random);
    return build('corners', cells, hidden, parts, extras, random, { op: level.op });
  },
  ask: (q) => (q.op === 'add' ? 'Two circles make the number between' : 'How far apart are the two circles?'),
  how: (q) =>
    q.op === 'add'
      ? 'Add the two ends. You get the number between'
      : 'Big end take away small end. You get the number between',
};

/* ---------- Equation: fill the gaps so it is true ---------- */
const OPERAND = '(?:_{1,3}|\\?|!)';
const ITEM = `(?:${OPERAND}|\\( ${OPERAND}(?: [+-] ${OPERAND})+ \\))`;
const SIDE = `${ITEM}(?: [+-] ${ITEM})*`;
const TEMPLATE = new RegExp(`^${SIDE}(?: [=<>] ${SIDE})+$`);
const equation = {
  check: (level) => {
    const words = typeof level.template === 'string' ? level.template.split(' ') : [];
    if (words.length > 16 || !TEMPLATE.test(level.template)) return null;
    const holes = words.filter((w) => w[0] === '_');
    const places = holes.join('').length;
    const digits = holes.some((w) => w.length > 1);
    const result = words.indexOf('!');
    if (!places || places > 6 || (digits && holes.some((w) => w.length === 1))) return null;
    // The worked-out number stands alone after the only sign.
    if (result >= 0 && (result !== words.length - 1 || words[result - 1] !== '=')) return null;
    if (result >= 0 && words.filter((w) => '=<>'.includes(w)).length > 1) return null;
    const fields = complete({
      template: level.template,
      digits,
      numbers: digits ? [1, 9] : range(level.numbers, 0, 99),
      shown: words.includes('?') ? range(level.shown, 0, 999) : [0, 0],
      step: oneOf(level.step, [1, 5, 10, 100], 1),
      extra: whole(level.extra, 0, 3, 1),
    });
    return fields && places + fields.extra <= 7 ? fields : null;
  },
  make: (level, random) => {
    const scale = level.digits ? 1 : level.step;
    const words = level.template.split(' ');
    const places = words.filter((w) => w[0] === '_').join('').length;
    const cells = different(places, level.numbers, random)?.map((n) => tile(n * scale));
    const shown = different(words.filter((w) => w === '?').length, level.shown, random);
    if (!cells || !shown) return null;
    let cell = 0;
    const tokens = words.map((w) => {
      if (w[0] === '_') return { cells: Array.from(w, () => cell++) };
      if (w === '?') return { n: shown.pop() * scale };
      return w === '!' ? { n: 0 } : { op: w };
    });
    const vals = cells.map((c) => c.v);
    const seen = [];
    if (words.at(-1) === '!') tokens.at(-1).n = evaluate(tokens.slice(0, -2), vals, seen);
    const sides = [[]];
    const signs = [];
    for (const token of tokens)
      if (Object.hasOwn(COMPARE, token.op)) {
        signs.push(token.op);
        sides.push([]);
      } else sides.at(-1).push(token);
    const used = (side) => side.flatMap((t) => t.cells || []);
    const parts = signs.map((op, i) => ({
      rule: 'compare',
      left: sides[i],
      op,
      right: sides[i + 1],
      cells: [...used(sides[i]), ...used(sides[i + 1])],
    }));
    for (const side of sides) evaluate(side, vals, seen);
    if (seen.some((n) => n < 0 || n > 999) || !parts.every((p) => fits(p, vals))) return null;
    const extras = extrasFor(level, cells, random, level.numbers, scale);
    if (!extras) return null;
    const all = cells.map((_, i) => i);
    const q = build('equation', cells, all, parts, extras, random, { tokens, digits: level.digits });
    return isEasy(q) ? null : q;
  },
  ask: (q) => (q.tokens.some((t) => t.op === '=') ? 'Make both sides the same' : 'Make it true'),
  how: (q) =>
    q.tokens.some((t) => t.op === '=')
      ? 'Both sides of = are worth the same'
      : 'The open mouth faces the bigger side',
};

/* ---------- Pattern: find what is missing ---------- */
const SHAPES = ['berry', 'cookie', 'star', 'drop'];
/* Every way a repeating unit of up to 4 could explain the shapes that are showing. */
const unitsThatFit = (cells) => {
  const found = [];
  for (let size = 1; size <= 4; size++) {
    const unit = Array(size).fill(null);
    if (cells.every((v, i) => v === null || (unit[i % size] ??= v) === v)) found.push(unit);
  }
  return found;
};
const onlyOneWay = (cells, unit) =>
  unitsThatFit(cells).every((u) => cells.every((_, i) => u[i % u.length] === unit[i % unit.length]));
const NEXT = {
  step: (list, step) => list.at(-1) + step,
  grow: (list, step) => list.at(-1) + step + list.length - 1,
  two: (list) => list.at(-1) + list.at(-2),
  double: (list) => list.at(-1) * 2,
};
const pattern = {
  check: (level) => {
    const rule = oneOf(level.rule, ['shapes', ...Object.keys(NEXT)]);
    const length = whole(level.length, 5, 10, 6);
    const shapes = rule === 'shapes';
    const steps = rule === 'step' || rule === 'grow';
    return complete({
      rule,
      length,
      start: shapes ? [0, 0] : range(level.start, 0, 900),
      step: steps ? range(level.step, 1, 100) : [0, 0],
      times: oneOf(level.times, [1, 5, 10, 100], 1),
      down: level.down === true,
      blanks: whole(level.blanks, 1, 3, 2),
      extra: whole(level.extra, 0, 3, 1),
    });
  },
  make: (level, random) => {
    const { rule, length } = level;
    let cells;
    let known = 0;
    let unit = null;
    if (rule === 'shapes') {
      unit = Array.from({ length: pick([2, 4], random) }, () => Math.floor(random() * SHAPES.length));
      if (new Set(unit).size < 2) return null;
      cells = Array.from({ length }, (_, i) => tile(unit[i % unit.length], SHAPES[unit[i % unit.length]]));
    } else {
      const step = pick(level.step, random) * level.times * (level.down ? -1 : 1);
      const list = [pick(level.start, random) * level.times];
      if (rule === 'two') list.push(pick(level.start, random) * level.times);
      while (list.length < length) list.push(NEXT[rule](list, step));
      if (list.some((n) => n < 0 || n > 999)) return null;
      cells = list.map((n) => tile(n));
      // The first three show how it goes, unless the jump is always the same.
      known = rule === 'step' ? 0 : 3;
    }
    const hidden = some(level.blanks, length - known, random).map((i) => i + known);
    if (rule === 'step' && !cells.some((_, i) => i && !hidden.includes(i) && !hidden.includes(i - 1)))
      return null;
    if (
      unit &&
      !onlyOneWay(
        cells.map((c, i) => (hidden.includes(i) ? null : c.v)),
        unit,
      )
    )
      return null;
    let extras;
    if (unit)
      extras = shuffle(SHAPES, random)
        .slice(0, level.extra)
        .map((name) => tile(SHAPES.indexOf(name), name));
    else {
      const near = hidden.flatMap((i) => [-2, -1, 1, 2].map((d) => cells[i].v + d * level.times));
      const free = [...new Set(near)].filter((n) => n >= 0 && !cells.some((c) => c.v === n));
      extras = shuffle(free, random)
        .slice(0, level.extra)
        .map((n) => tile(n));
      if (extras.length < level.extra) return null;
    }
    const parts = hidden.map((i) => ({ rule: 'is', cells: [i], total: cells[i].v }));
    return build('pattern', cells, hidden, parts, extras, random, { rule, pictures: !!unit });
  },
  ask: (q) => (q.rule === 'shapes' ? 'What is missing?' : 'Which numbers are missing?'),
  how: (q) =>
    ({
      shapes: 'Say it out loud. What comes again and again?',
      step: 'Every jump is the same size',
      grow: 'Each jump is one bigger than the last',
      two: 'Add the last two to get the next one',
      double: 'Each one is two of the one before',
    })[q.rule],
};

/* ---------- Order: put cards in a row ---------- */
const FORMS = {
  number: (v) => String(v),
  sum: (v, random, by) => {
    const b = pick([Math.min(by[0], v), Math.min(by[1], v)], random);
    return `${v - b} + ${b}`;
  },
  take: (v, random, by) => {
    const b = pick(by, random);
    return `${v + b} - ${b}`;
  },
};
const order = {
  check: (level) =>
    complete({
      form: oneOf(level.form, [...Object.keys(FORMS), 'mixed', 'near'], 'number'),
      numbers: range(level.numbers, 0, 999),
      by: level.by === undefined ? [2, 9] : range(level.by, 1, 99),
      to: level.form === 'near' ? range(level.to, 1, 999) : [0, 0],
      cards: whole(level.cards, 3, 5, 4),
      down: level.down === true,
    }),
  make: (level, random) => {
    const values = different(level.cards, level.numbers, random);
    if (!values) return null;
    let to = null;
    let cells;
    if (level.form === 'near') {
      to = pick(level.to, random);
      cells = values.map((n) => tile(Math.abs(n - to), String(n)));
      // Some must be on each side, or it is only counting up.
      if (!values.some((n) => n < to) || !values.some((n) => n > to) || values.includes(to)) return null;
    } else
      cells = values.map((v) => {
        const form = level.form === 'mixed' ? choose(['sum', 'take'], random) : level.form;
        return tile(v, FORMS[form](v, random, level.by));
      });
    if (new Set(cells.map((c) => c.v)).size < cells.length) return null;
    cells.sort((a, b) => (level.down ? b.v - a.v : a.v - b.v));
    const parts = cells
      .slice(1)
      .map((_, i) => ({ rule: level.down ? 'falling' : 'rising', cells: [i, i + 1] }));
    const all = cells.map((_, i) => i);
    return build('order', cells, all, parts, [], random, { down: level.down, to });
  },
  ask: (q) =>
    q.to !== null
      ? `Closest to ${q.to} goes first`
      : q.down
        ? 'Biggest first, then smaller'
        : 'Smallest first, then bigger',
  how: (q) =>
    q.to !== null
      ? `How far is each one from ${q.to}?`
      : q.cells.length && /[+-]/.test(q.tiles[0].t)
        ? 'Work out each card. Then line them up'
        : 'Look at the big blocks first: hundreds, then tens, then ones',
};

/* ---------- Secret numbers: each picture hides a number ---------- */
const secret = {
  check: (level) => {
    const count = oneOf(level.pictures, [2, 3], 2);
    return complete({
      pictures: count,
      numbers: range(level.numbers, 1, 50),
      style: oneOf(level.style, ['chain', 'pairs'], 'chain'),
      extra: whole(level.extra, 0, 3, 2),
    });
  },
  make: (level, random) => {
    const n = level.pictures;
    const cells = different(n, level.numbers, random)?.map((v) => tile(v));
    const extras = cells && extrasFor(level, cells, random);
    if (!extras) return null;
    const v = cells.map((c) => c.v);
    const line = (at, signs) => ({
      rule: 'total',
      cells: at,
      ...(signs && { signs }),
      total: add(at.map((c, i) => v[c] * (signs?.[i] ?? 1))),
    });
    const parts = [];
    if (level.style === 'chain') {
      // The first line has one picture only. Each line after it brings one new picture.
      parts.push(
        line(
          choose(
            [
              [0, 0],
              [0, 0, 0],
            ],
            random,
          ),
        ),
      );
      for (let i = 1; i < n; i++) {
        const lines = [line([i - 1, i]), line([i - 1, i - 1, i])];
        if (v[i] > v[i - 1]) lines.push(line([i, i - 1], [1, -1]));
        parts.push(choose(lines, random));
      }
    } else if (n === 2) {
      const big = v[0] > v[1] ? [0, 1] : [1, 0];
      parts.push(line([0, 1]), line(big, [1, -1]));
    } else parts.push(line([0, 1]), line([1, 2]), line([0, 2]));
    const all = cells.map((_, i) => i);
    const names = shuffle(SHAPES, random).slice(0, n);
    return build('secret', cells, all, parts, extras, random, { names, style: level.style });
  },
  ask: () => 'What number is each picture?',
  how: (q) =>
    q.style === 'chain'
      ? 'Start with the line that has one kind of picture'
      : 'Try a number. Does it work in every line?',
};

/* ---------- Line up: where does each friend stand? ---------- */
const lineup = {
  check: (level) => complete({ friends: whole(level.friends, 3, 5, 3) }),
  make: (level, random) => {
    const n = level.friends;
    const row = shuffle([0, 1, 2, 3, 4], random).slice(0, n);
    const cells = row.map((k) => tile(k));
    const clue = (rule, a, b) => ({ rule, a, b, cells: [] });
    const true_ = [clue('first', row[0]), clue('last', row[n - 1])];
    for (const a of row)
      for (const b of row)
        if (a !== b) {
          true_.push(clue('left', a, b));
          if (a < b) true_.push(clue('next', a, b), clue('apart', a, b));
        }
    const pool = shuffle(
      true_.filter((c) => fits(c, row)),
      random,
    );
    const rows = [...arrangements(row)];
    const ways = (clues) => rows.filter((r) => clues.every((c) => fits(c, r))).length;
    let clues = [];
    for (const c of pool) {
      if (ways(clues) === 1) break;
      if (['first', 'last'].includes(c.rule) && clues.some((x) => ['first', 'last'].includes(x.rule)))
        continue;
      if (ways([...clues, c]) < ways(clues)) clues.push(c);
    }
    for (const c of clues) if (ways(clues.filter((x) => x !== c)) === 1) clues = clues.filter((x) => x !== c);
    if (ways(clues) !== 1 || clues.length < 2 || clues.length > 4) return null;
    const all = cells.map((_, i) => i);
    return build('lineup', cells, all, clues, [], random);
  },
  ask: () => 'Who stands where?',
  how: () => 'Every clue has to be true',
};

export const TILES = { grid, tower, corners, equation, pattern, order, secret, lineup };

const join = (list) => list.join(' + ');
/** One short sentence on what is not right yet. */
export const tellTiles = (q, at) => {
  const v = valuesOf(q, at);
  const p = broken(q, at)[0];
  const label = (c) => (q.cells[c].slot === undefined ? q.cells[c].t : q.tiles[at[q.cells[c].slot]].t);
  switch (p?.rule) {
    case 'total':
      if (p.signs) return `${v[p.cells[0]]} - ${v[p.cells[1]]} is not ${p.total}`;
      return `${join(p.cells.map((c) => v[c]))} is ${add(p.cells.map((c) => v[c]))}, not ${p.total}`;
    case 'gap':
      return `${v[p.cells[0]]} and ${v[p.cells[1]]} are ${Math.abs(v[p.cells[0]] - v[p.cells[1]])} apart, not ${p.total}`;
    case 'stack':
      return `${v[p.cells[1]]} + ${v[p.cells[2]]} is ${v[p.cells[1]] + v[p.cells[2]]}, not ${v[p.cells[0]]}`;
    case 'apartBy':
      return `${v[p.cells[1]]} and ${v[p.cells[2]]} are ${Math.abs(v[p.cells[1]] - v[p.cells[2]])} apart, not ${v[p.cells[0]]}`;
    case 'rising':
    case 'falling':
      return `Look again at ${label(p.cells[0])} and ${label(p.cells[1])}`;
    case 'compare':
      return `This side is ${evaluate(p.left, v)}, that side is ${evaluate(p.right, v)}`;
    case 'is':
      return 'Look at the red one again';
    default:
      return 'Look at the red clue';
  }
};
export { SHAPES };
