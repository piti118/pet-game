/* Cross-numbers: nine numbers in a square. Every row and every column is a sum, first + second = third.
   She types the missing ones, so there is nothing to choose from. `state[slot]` is the number in a box, or null. */
import { complete, different, choose, oneOf, range, whole } from './fields.js';
import { broken, fits, valuesOf } from './tiles.js';

const CELLS = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const GIVEN = 4;
const MOST = 999;
/* Each line as [sum, first, second]. */
const PARTS = [
  [2, 0, 1],
  [5, 3, 4],
  [8, 6, 7],
  [6, 0, 3],
  [7, 1, 4],
  [8, 2, 5],
].map((cells) => ({ rule: 'stack', cells }));

/** The line to work out next: one with a single empty box, an adding one if there is any.
    `back` says that she has to take away to find it. */
export const nextLine = (vals) => {
  const open = PARTS.map((part) => ({ part, empty: part.cells.filter((c) => vals[c] === null) }))
    .filter(({ empty }) => empty.length === 1)
    .map(({ part, empty: [cell] }) => ({ part, cell, back: cell !== part.cells[0] }));
  return open.find(({ back }) => !back) || open[0];
};
/* How many boxes need taking away when these cells are given, or null when she would get stuck. */
const backSteps = (given) => {
  const vals = CELLS.map((c) => (given.includes(c) ? c : null));
  let steps = 0;
  while (vals.includes(null)) {
    const line = nextLine(vals);
    if (!line) return null;
    vals[line.cell] = line.cell;
    if (line.back) steps++;
  }
  return steps;
};
const chooseCells = (count, from = CELLS) =>
  count
    ? from.flatMap((c, i) => chooseCells(count - 1, from.slice(i + 1)).map((rest) => [c, ...rest]))
    : [[]];
/* LAYOUTS[n]: every way to give four numbers so that n boxes need taking away. */
const LAYOUTS = [0, 1, 2, 3, 4].map((n) => chooseCells(GIVEN).filter((given) => backSteps(given) === n));

const carries = (a, b) => (a % 10) + (b % 10) > 9 || (a % 100) + (b % 100) > 99;

const cross = {
  check: (level) => {
    const big = level.big !== undefined;
    const fields = complete({
      numbers: range(level.numbers, 1, 499),
      big: big ? range(level.big, 1, 499) : [0, 0],
      step: oneOf(level.step, [1, 10], 1),
      carry: level.carry !== false,
      back: whole(level.back, 0, 4, 0),
    });
    return fields && { ...fields, big: big && fields.big };
  },
  make: (level, random) => {
    const small = different(4, level.numbers, random);
    if (!small) return null;
    // Two big numbers never share a line, so each sum is a big one and a small one.
    const big = level.big ? different(2, level.big, random, small) : [];
    if (!big) return null;
    const at = choose(
      [
        [0, 3],
        [1, 2],
      ],
      random,
    );
    const [a, b, d, e] = small.map((n, i) => (big.length && at.includes(i) ? big.pop() : n) * level.step);
    const vals = [a, b, a + b, d, e, d + e, a + d, b + e, a + b + d + e];
    if (vals[8] > MOST) return null;
    if (!level.carry && PARTS.some(({ cells: [, x, y] }) => carries(vals[x], vals[y]))) return null;
    const given = choose(LAYOUTS[level.back], random);
    const hidden = CELLS.filter((c) => !given.includes(c));
    return {
      kind: 'cross',
      cells: vals.map((v, c) => (given.includes(c) ? { v, t: String(v) } : { slot: hidden.indexOf(c) })),
      parts: PARTS,
      answer: hidden.map((c) => vals[c]),
      back: level.back > 0,
    };
  },
  ask: () => 'Add across, and add down',
  how: () => 'Start where just one box is empty',
  start: (q) => q.answer.map(() => null),
  ready: (q, state) => !state.includes(null),
  right: (q, state) => !state.includes(null) && !broken(q, state).length,
  help: (q, state) => {
    const slot = state.findIndex((n, i) => n !== q.answer[i]);
    return state.map((n, i) => (i === slot ? q.answer[i] : n));
  },
  /* Says which line is wrong, never what it should be: that would be the answer. */
  tell: (q, state) => {
    const vals = valuesOf(q, state);
    const line = q.parts.find((part) => !fits(part, vals));
    if (!line) return 'Every box needs a number';
    const [sum, first, second] = line.cells.map((c) => vals[c] ?? '?');
    return `${first} + ${second} is not ${sum}`;
  },
};
export const CROSS = { cross };

/* ---------- The number keys ---------- */
/** A box after she taps a digit. `over` starts a new number in place of the old one. */
export const typed = (n, digit, over = false) => {
  const next = (over || n === null ? 0 : n) * 10 + digit;
  return next > MOST ? n : next;
};
export const erased = (n) => (n === null || n < 10 ? null : Math.floor(n / 10));
