/* A wrong answer key would teach her the wrong thing. So every built-in puzzle level is asked many times, and each
   answer is judged a second time here, from what she sees on the screen, without using the game's own checking. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { BASIC, allPacks, checkPack, getPack, isPuzzle } from '../site/src/exercises.js';
import { PUZZLES, lookOf, makePuzzle, play, usesTiles } from '../site/src/puzzles/index.js';
import { clueText } from '../site/src/puzzles/boards.js';
import { erased, typed } from '../site/src/puzzles/cross.js';
import { loadBuiltInPacks } from './packs.mjs';

loadBuiltInPacks();

/* The same questions on every run, so a failure can be looked into. */
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const LEVELS = allPacks()
  .filter((pack) => !pack.mix)
  .flatMap((pack) =>
    [...pack.levels, ...pack.practice, ...pack.boss]
      .filter(isPuzzle)
      .map((level) => [`${pack.id}: ${level.name}`, level]),
  );
const sum = (list) => list.reduce((a, b) => a + b, 0);
const permutations = (list) =>
  list.length < 2
    ? [list]
    : list.flatMap((x, i) => permutations([...list.slice(0, i), ...list.slice(i + 1)]).map((r) => [x, ...r]));

/* What the tiles say once they are placed, read from their labels. */
const shown = (q, at) => q.cells.map((c) => (c.slot === undefined ? c.t : q.tiles[at[c.slot]].t));
const calculate = (text) => {
  assert.match(text, /^[\d +\-()]+$/);
  return Function(`return ${text.replace(/\b0+(\d)/g, '$1')}`)();
};
const truth = (text) => {
  const bits = text.split(/ ([=<>]) /);
  for (let i = 1; i < bits.length; i += 2) {
    const [a, b] = [calculate(bits[i - 1]), calculate(bits[i + 1])];
    if (!(bits[i] === '=' ? a === b : bits[i] === '<' ? a < b : a > b)) return false;
  }
  return true;
};
const totals = (q) => q.parts.map((p) => p.total);
const isTrueClue = (row, { rule, a, b }) => {
  const [i, j] = [row.indexOf(a), row.indexOf(b)];
  return {
    first: i === 0,
    last: i === row.length - 1,
    left: i < j,
    next: i - j === 1 || j - i === 1,
    apart: i - j > 1 || j - i > 1,
  }[rule];
};
/* Does the sequence follow its rule? */
const follows = {
  step: (n) => n.every((x, i) => i < 2 || x - n[i - 1] === n[1] - n[0]),
  grow: (n) => n.every((x, i) => i < 2 || x - n[i - 1] === n[i - 1] - n[i - 2] + 1),
  two: (n) => n.every((x, i) => i < 2 || x === n[i - 1] + n[i - 2]),
  double: (n) => n.every((x, i) => !i || x === 2 * n[i - 1]),
};
const repeats = (list) =>
  [1, 2, 3, 4].some((size) => list.every((x, i) => i < size || x === list[i - size]) && size < list.length);

/* Word problems, solved the long way from what she can read and see: every possibility is tried. */
const numbersIn = (text) => (text.match(/\d+/g) || []).map(Number);
const subsets = (list, size) =>
  size ? list.flatMap((n, i) => subsets(list.slice(i + 1), size - 1).map((rest) => [n, ...rest])) : [[]];
const smallest = new Map();
const smallestSum = (cards, width) => {
  const key = `${cards}/${width}`;
  if (smallest.has(key)) return smallest.get(key);
  let best = Infinity;
  const lay = (left, digits) => {
    if (digits.length === width * 2) {
      if (!digits[0] || !digits[width]) return;
      const [a, b] = [digits.slice(0, width), digits.slice(width)].map((row) => Number(row.join('')));
      best = Math.min(best, a + b);
      return;
    }
    left.forEach((n, i) => lay([...left.slice(0, i), ...left.slice(i + 1)], [...digits, n]));
  };
  lay(cards, []);
  smallest.set(key, best);
  return best;
};
const STORY = {
  boxes: ({ bags }, n) =>
    sum(bags) === (n * bags.length) / 2 && bags.every((x) => bags.some((y) => x !== y && x + y === n)),
  share: ({ bags }, n) =>
    sum(bags) === n * 2 && bags.some((_, size) => subsets(bags, size).some((some) => sum(some) === n)),
  match: ({ lines }, n) => {
    const [count, each] = numbersIn(lines[0]);
    return count * each === n * 2;
  },
  train: ({ bags }, n) => sum(bags) === n,
  ends({ bags, lines }, n) {
    const [take] = numbersIn(lines[0]);
    const [end] = numbersIn(lines[1]);
    const ways = subsets(bags, take).filter((some) => sum(some) % 10 === end);
    assert.equal(ways.length, 1, 'only one way fits the story');
    return sum(ways[0]) === n;
  },
  last({ lines }, n) {
    const [count, each] = numbersIn(lines[0]);
    return (count * each) % 10 === n;
  },
  ways({ lines }, n) {
    const [all] = numbersIn(lines[0]);
    const least = numbersIn(lines[1])[0] || 1;
    let count = 0;
    for (let red = least; all - red >= least; red++) count++;
    return count === n;
  },
  small: ({ bags, lines }, n) => smallestSum(bags, numbersIn(lines[0])[0]) === n,
};
const JUDGE = {
  story: (q, [n]) => STORY[q.rule](q, n),
  grid: (q, at) => {
    const n = shown(q, at).map(Number);
    const rows = Array.from({ length: q.size }, (_, r) => sum(n.slice(r * q.size, (r + 1) * q.size)));
    const columns = Array.from({ length: q.size }, (_, c) => sum(n.filter((_, i) => i % q.size === c)));
    return [...rows, ...columns].join() === totals(q).join();
  },
  tower: (q, at) => {
    const n = shown(q, at).map(Number);
    const rows = Array.from({ length: q.rows }, (_, r) =>
      n.slice((r * (r + 1)) / 2, ((r + 1) * (r + 2)) / 2),
    );
    return rows.slice(0, -1).every((row, r) =>
      row.every((x, i) => {
        const [a, b] = [rows[r + 1][i], rows[r + 1][i + 1]];
        return x === (q.op === 'add' ? a + b : Math.max(a, b) - Math.min(a, b));
      }),
    );
  },
  corners: (q, at) => {
    const n = shown(q, at).map(Number);
    return n.every((a, i) => {
      const b = n[(i + 1) % n.length];
      return totals(q)[i] === (q.op === 'add' ? a + b : Math.max(a, b) - Math.min(a, b));
    });
  },
  equation: (q, at) => {
    const n = shown(q, at);
    return truth(q.tokens.map((t) => t.op || (t.cells ? t.cells.map((c) => n[c]).join('') : t.n)).join(' '));
  },
  pattern: (q, at) => {
    const n = shown(q, at);
    return q.rule === 'shapes' ? repeats(n) : follows[q.rule](n.map(Number));
  },
  order: (q, at) => {
    const n = shown(q, at).map(calculate);
    const key = q.to === null ? n : n.map((x) => Math.abs(x - q.to));
    return key.every((x, i) => !i || (q.down ? key[i - 1] > x : key[i - 1] < x));
  },
  secret: (q, at) => {
    const n = shown(q, at).map(Number);
    return q.parts.every(
      (p) =>
        calculate(p.cells.map((c, i) => `${i ? (p.signs?.[i] < 0 ? '-' : '+') : ''} ${n[c]}`).join(' ')) ===
        p.total,
    );
  },
  lineup: (q, at) => {
    const row = at.map((t) => q.tiles[t].v);
    return q.parts.every((clue) => isTrueClue(row, clue));
  },
  cross: (q, state) => {
    const n = q.cells.map((c) => (c.slot === undefined ? +c.t : state[c.slot]));
    const down = [0, 3, 6, 1, 4, 7, 2, 5, 8].map((i) => n[i]);
    return [n, down].every((grid) =>
      [0, 3, 6].every((i) => calculate(`${grid[i]} + ${grid[i + 1]}`) === grid[i + 2]),
    );
  },
  basket: (q, on) => sum(q.cards.filter((_, i) => on[i])) === q.total,
  mystery: (q, on) => q.cards.every((n, i) => on[i] !== q.clues.every((c) => saysTrue(clueText(c), n))),
  path: (q, way) => {
    const at = way.map((c) => [c % q.size, (c - (c % q.size)) / q.size]);
    const oneByOne = at.every(([x, y], i) => !i || (x - at[i - 1][0]) ** 2 + (y - at[i - 1][1]) ** 2 === 1);
    if (!oneByOne || new Set(way).size < way.length || way[0] !== q.start || way.at(-1) !== q.end)
      return false;
    if (q.rule === 'sum') return sum(way.map((c) => q.cells[c])) === q.total;
    if (q.rule === 'skip') return way.every((c, i) => q.cells[c] === q.cells[q.start] + i * q.by);
    return (
      way.length === q.steps + 1 &&
      q.berries.every((c) => way.includes(c)) &&
      q.puddles.every((c) => !way.includes(c))
    );
  },
  blocks: (q, [h, t, o]) => h * 100 + t * 10 + o === q.total && (!q.count || h + t + o === q.count),
  hops: (q, way) => q.start + sum(way) === q.target && way.length <= q.most,
  clock: (q, now) => {
    const time = play.ask(q).match(/(\d+):(\d\d)/);
    const later = play.ask(q).match(/Show (?:(\d+) hours?)?(?: and )?(?:(\d+) minutes)? later/);
    const from = (time[1] % 12) * 60 + +time[2];
    return now === (from + (later ? (+later[1] || 0) * 60 + (+later[2] || 0) : 0)) % 720;
  },
  ribbon: (q, end) => {
    const [, n, way] = play.ask(q).match(/(\d+) (long|longer|shorter)\b/);
    const long = way === 'long' ? +n : q.other.length + (way === 'longer' ? +n : -n);
    return end - q.from === long;
  },
  howmany: (q, at) => {
    const n = play.ask(q).match(/\d+/g)?.map(Number) ?? [];
    const chosen = q.options[at];
    if (q.rule === 'find') return new Set(chosen).size === n[0];
    return (
      chosen ===
      { see: q.spots ? new Set(q.spots).size : q.n, ten: 10 - q.n, both: n[0] + n[1], away: n[0] - n[1] }[
        q.rule
      ]
    );
  },
  most: (q, at) => {
    const n = q.options.map((o) => new Set(o.spots).size);
    return n.every((x, i) => i === at || (/more|most/.test(play.ask(q)) ? x < n[at] : x > n[at]));
  },
  long: (q, at) =>
    q.options.every(
      (o, i) =>
        i === at ||
        (play.ask(q).includes('longest') ? o.length < q.options[at].length : o.length > q.options[at].length),
    ),
  shape: (q, at) => {
    const sides = { circle: 0, triangle: 3, square: 4, rectangle: 4, pentagon: 5, hexagon: 6 };
    const { name } = q.options[at];
    if (q.rule === 'corners') return sides[name] === +play.ask(q).match(/\d/)[0];
    return play.ask(q).endsWith(name) || (play.ask(q).endsWith('rectangle') && name === 'square');
  },
  turn: (q, at) => {
    const same = turns(q.target).includes(drawn(q.options[at]));
    return q.rule === 'same' ? same : drawn(q.target) === drawn(q.options[at]);
  },
  odd: (q, at) => {
    const alone = ['colour', 'name', 'size'].filter((key) => {
      const others = q.options.filter((_, i) => i !== at).map((o) => o[key]);
      return new Set(others).size === 1 && others[0] !== q.options[at][key];
    });
    return alone.length > 0;
  },
  gather: (q, on) => {
    const words = play
      .ask(q)
      .replace(/^Tap all (the|that are not) /, '')
      .split(' ');
    const wanted = words.filter((w) => w !== 'ones').map((w) => w.replace(/s$/, ''));
    return q.cards.every((card, i) => {
      const fits = wanted.every((w) => Object.values(card).includes(w));
      return on[i] === (q.rule === 'not' ? !fits : fits);
    });
  },
  spot: (q, tick) => {
    const n = play.ask(q).match(/\d+/g).map(Number);
    return q.start + tick * q.unit === sum(n) / n.length;
  },
};
/* A piece as a drawing in rows, wherever it lies, and that drawing turned by hand. */
const drawn = (cells) => {
  const [xs, ys] = [0, 1].map((i) => cells.map((c) => c[i]));
  const rows = [];
  for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
    let row = '';
    for (let x = Math.min(...xs); x <= Math.max(...xs); x++)
      row += cells.some((c) => c[0] === x && c[1] === y) ? '#' : '.';
    rows.push(row);
  }
  return rows.join('/');
};
const turns = (cells) => {
  const all = [drawn(cells)];
  for (let i = 0; i < 3; i++) {
    const rows = all.at(-1).split('/');
    all.push(
      Array.from(rows[0], (_, x) =>
        rows
          .map((row) => row[x])
          .reverse()
          .join(''),
      ).join('/'),
    );
  }
  return all;
};
/* Reads a clue the way a person would. */
const saysTrue = (text, n) => {
  const d = Array.from(String(n), Number);
  const x = +text.match(/\d+/)?.[0];
  if (text.startsWith('More')) return n > x;
  if (text.startsWith('Less')) return n < x;
  if (text.startsWith('Digits add')) return sum(d) === x;
  if (text.startsWith('Digits go up')) return d.join() === [...new Set(d)].sort().join();
  if (text.startsWith('Digits go down')) return d.join() === [...new Set(d)].sort().reverse().join();
  const place = { hundred: 3, ten: 2, one: 1 }[text.split(' ')[1].replace(/s$/, '')];
  assert.ok(place, text);
  return (d.at(-place) || 0) === x;
};

const shuffled = (list, random) => {
  const left = [...list];
  return list.map(() => left.splice(Math.floor(random() * left.length), 1)[0]);
};
/* What she might leave on the board: something at random, or the answer with one thing changed. */
const attempt = (q, random) => {
  const any = (n) => Math.floor(random() * n);
  if (q.options) return any(q.options.length);
  if (usesTiles(q.kind))
    return shuffled(
      q.tiles.map((_, i) => i),
      random,
    ).slice(0, q.answer.length);
  switch (q.kind) {
    case 'basket':
    case 'mystery':
    case 'gather':
      return q.cards.map((_, i) => (any(4) ? q.answer[i] : !q.answer[i]));
    case 'path': {
      const way = [q.start];
      for (let i = 0; i < 40 && way.at(-1) !== q.end; i++) {
        const c = way.at(-1);
        const next = [c % q.size && c - 1, (c + 1) % q.size && c + 1, c - q.size, c + q.size].filter(
          (x) =>
            Number.isInteger(x) &&
            x >= 0 &&
            x < q.size ** 2 &&
            !way.includes(x) &&
            Math.abs(x - c) in { 1: 1, [q.size]: 1 },
        );
        if (!next.length) break;
        way.push(next[any(next.length)]);
      }
      return way;
    }
    case 'story':
      return [Math.max(0, q.answer[0] + any(7) - 3)];
    case 'cross':
      return q.answer.map((n) => (any(4) ? n : Math.max(0, n + 10 * (any(3) - 1) + any(3) - 1)));
    case 'blocks':
      return q.answer.map((n) => Math.max(0, n + any(3) - 1));
    case 'hops':
      return Array.from({ length: 1 + any(q.most) }, () => q.sizes[any(q.sizes.length)] * (any(2) ? 1 : -1));
    case 'clock':
      return (any(720 / q.snap) * q.snap) % 720;
    default:
      return Math.max(q.from ?? 0, q.answer + any(5) - 2);
  }
};

test('every kind of puzzle is used, and has a judge', () => {
  assert.deepEqual(Object.keys(JUDGE).sort(), Object.keys(PUZZLES).sort());
  assert.deepEqual(new Set(LEVELS.map(([, level]) => level.type)), new Set(Object.keys(PUZZLES)));
});

for (const [name, level] of LEVELS)
  test(name, () => {
    const random = seeded(name.length * 7919);
    const keys = new Set();
    for (let i = 0; i < 400; i++) {
      const q = makePuzzle(level.type, level, random);
      const what = () => JSON.stringify(q);
      keys.add(what());
      assert.ok(play.right(q, q.answer), `the answer is refused: ${what()}`);
      assert.ok(JUDGE[q.kind](q, q.answer), `the answer is wrong: ${what()}`);
      assert.ok(!play.right(q, play.start(q)), `solved before she starts: ${what()}`);
      assert.doesNotMatch(play.ask(q) + play.how(q) + lookOf(q), /undefined|null|NaN/);
      for (let j = 0; j < 8; j++) {
        const state = attempt(q, random);
        assert.equal(play.right(q, state), JUDGE[q.kind](q, state), `${JSON.stringify(state)} in ${what()}`);
        if (!play.right(q, state)) assert.doesNotMatch(play.tell(q, state), /undefined|null|NaN/, what());
        // Help must always reach an answer, from wherever she is.
        let now = state;
        for (let k = 0; k < 40 && !play.right(q, now); k++) now = play.help(q, now);
        assert.ok(play.right(q, now), `help never arrives from ${JSON.stringify(state)} in ${what()}`);
      }
    }
    assert.ok(keys.size >= 10, `only ${keys.size} different questions`);
  });

const questions = (kind, count = 300) => {
  const random = seeded(42);
  return LEVELS.filter(([, level]) => level.type === kind).flatMap(([, level]) =>
    Array.from({ length: count }, () => makePuzzle(kind, level, random)),
  );
};

test('friends in a row: the clues leave exactly one way to stand', () => {
  for (const q of questions('lineup')) {
    const ways = permutations(q.tiles.map((t) => t.v)).filter((row) =>
      q.parts.every((c) => isTrueClue(row, c)),
    );
    assert.equal(ways.length, 1, JSON.stringify(q));
  }
});

test('secret numbers: only one set of numbers works, even beyond the tiles', () => {
  for (const q of questions('secret', 60)) {
    const n = q.cells.length;
    let ways = 0;
    const tryAll = (vals) => {
      if (vals.length < n) {
        for (let v = 0; v <= 40; v++) tryAll([...vals, v]);
        return;
      }
      if (q.parts.every((p) => sum(p.cells.map((c, i) => vals[c] * (p.signs?.[i] ?? 1))) === p.total)) ways++;
    };
    tryAll([]);
    assert.equal(ways, 1, JSON.stringify(q));
  }
});

/* The size of a square table of numbers, by rows. Not zero means its four lines really say four different things. */
const determinant = (m) =>
  m.length === 1
    ? m[0][0]
    : sum(
        m[0].map(
          (x, i) => (i % 2 ? -x : x) * determinant(m.slice(1).map((r) => r.filter((_, j) => j !== i))),
        ),
      );

test('cross-numbers: the four given numbers leave exactly one way to fill the rest', () => {
  // Every number as a sum of the four in the corner: first row, then the second, then the totals.
  const [a, b, d, e] = [0, 1, 2, 3].map((i) => [0, 1, 2, 3].map((j) => +(i === j)));
  const plus = (...rows) => rows[0].map((_, i) => sum(rows.map((r) => r[i])));
  const made = [a, b, plus(a, b), d, e, plus(d, e), plus(a, d), plus(b, e), plus(a, b, d, e)];
  for (const q of questions('cross')) {
    const given = made.filter((_, i) => q.cells[i].slot === undefined);
    assert.equal(given.length, 4);
    assert.notEqual(determinant(given), 0, JSON.stringify(q));
    assert.ok(
      q.answer.every((n) => n > 0 && n < 1000),
      'three digits fit in a box',
    );
  }
});

test('cross-numbers: a wrong line is named, but never what it should be', () => {
  for (const q of questions('cross', 50)) {
    const said = play.tell(
      q,
      q.answer.map((n, i) => (i ? n : n + 1)),
    );
    const onScreen = q.cells.filter((c) => c.slot === undefined).map((c) => c.t);
    const typedIn = [String(q.answer[0] + 1), ...q.answer.slice(1).map(String)];
    for (const n of said.match(/\d+/g)) assert.ok([...onScreen, ...typedIn].includes(n), said);
  }
});

test('cross-numbers: typing and taking back digits', () => {
  assert.deepEqual([typed(null, 7), typed(7, 6), typed(76, 5), typed(765, 1)], [7, 76, 765, 765]);
  assert.equal(typed(76, 5, true), 5, 'a box she taps again starts over');
  assert.deepEqual([typed(0, 4), erased(765), erased(7), erased(null)], [4, 76, null, null]);
});

test('word problems: a wrong answer is never told the right one, and smaller ones keep the idea', () => {
  const ideas = new Set();
  for (const q of questions('story', 60)) {
    ideas.add(q.rule);
    const [n] = q.answer;
    const said = numbersIn(play.tell(q, [n + 1]) + play.how(q));
    assert.ok(!said.includes(n), `${play.tell(q, [n + 1])} ${JSON.stringify(q)}`);
    assert.ok(!numbersIn(play.ask(q)).length);
    for (const line of [...q.lines, q.ask]) assert.ok(line.length < 90, line);
    const level = play.easier(q);
    if (q.size === 1) assert.equal(level, null);
    else {
      const smaller = makePuzzle(level.type, level, seeded(n));
      assert.equal(smaller.rule, q.rule);
      assert.ok(smaller.size < q.size);
    }
  }
  assert.deepEqual([...ideas].sort(), Object.keys(STORY).sort());
});

test('mystery number: one number is left, and every clue is needed', () => {
  for (const q of questions('mystery')) {
    const left = (clues) => q.cards.filter((n) => clues.every((c) => saysTrue(clueText(c), n))).length;
    assert.equal(left(q.clues), 1);
    for (const clue of q.clues) assert.ok(left(q.clues.filter((c) => c !== clue)) > 1, JSON.stringify(q));
  }
});

test('patterns: no other tile would do', () => {
  for (const q of questions('pattern')) {
    const all = q.tiles.map((_, i) => i);
    const fill = (at) =>
      at.length === q.answer.length
        ? [at]
        : all.filter((i) => !at.includes(i)).flatMap((i) => fill([...at, i]));
    const right = new Set(
      fill([])
        .filter((at) => JUDGE.pattern(q, at))
        .map((at) => shown(q, at).join()),
    );
    assert.equal(right.size, 1, JSON.stringify(q));
  }
});

test('picture puzzles: exactly one picture is right', () => {
  for (const kind of ['howmany', 'most', 'long', 'shape', 'turn', 'odd'])
    for (const q of questions(kind)) {
      const right = q.options.filter((_, i) => JUDGE[kind](q, i));
      assert.equal(right.length, 1, JSON.stringify(q));
      assert.ok(q.options.length >= 2);
    }
});

test('hops: there is no shorter way than the paws she gets', () => {
  for (const q of questions('hops', 100)) {
    const all = q.sizes.flatMap((h) => [h, -h]);
    let places = new Set([q.start]);
    for (let n = 1; n < q.most; n++) {
      places = new Set([...places].flatMap((at) => all.map((h) => at + h)));
      assert.ok(!places.has(q.target), `${n} hops are enough: ${JSON.stringify(q)}`);
    }
  }
});

test('a mix borrows every level of its packs and has no level to choose', () => {
  const mix = getPack('puzzle-1c-mix');
  const parts = ['add', 'compare', 'patterns'].flatMap((topic) => getPack(`puzzle-1c-${topic}`).levels);
  assert.deepEqual(mix.levels, parts);
  assert.equal(checkPack({ format: 1, id: 'x', title: 'X', mix: ['nowhere'] }), null);
  assert.equal(checkPack({ format: 1, id: 'x', title: 'X', mix: [mix.id] }), null, 'no mix of a mix');
});

test('packs load whatever order the files arrive in', async (t) => {
  t.mock.method(globalThis, 'fetch', async (file) => {
    await new Promise((done) => setTimeout(done, file.includes('mix') ? 0 : 20));
    return {
      ok: true,
      json: async () => JSON.parse(readFileSync(new URL(`../site/${file}`, import.meta.url))),
    };
  });
  // A fresh copy of the module, with no packs in it yet.
  const fresh = await import('../site/src/exercises.js?empty');
  assert.equal(fresh.allPacks().length, 0);
  await fresh.loadPacks();
  assert.equal(fresh.allPacks().length, allPacks().length);
});

test('every level has at least four packs with their own titles', () => {
  const stages = [...new Set(allPacks().map((pack) => pack.stage))];
  assert.deepEqual(stages, ['', '1A', '1B', '1C', '1D', '2A', '2B']);
  for (const stage of stages.slice(1)) {
    const packs = allPacks().filter((pack) => pack.stage === stage);
    assert.ok(packs.length >= 4);
    assert.equal(new Set(packs.map((pack) => pack.title)).size, packs.length);
    for (const pack of packs) assert.ok(pack.about && pack.tags.includes(stage.toLowerCase()), pack.id);
  }
  assert.equal(getPack(BASIC).stage, '');
});

test('puzzle levels that make no sense are refused', () => {
  const refused = (level) =>
    assert.equal(
      checkPack({ format: 1, id: 'x', title: 'X', levels: [{ name: 'Bad', ...level }] }),
      null,
      JSON.stringify(level),
    );
  refused({ type: 'grid', size: 9, numbers: [1, 9] });
  refused({ type: 'grid', size: 3, numbers: [1, 4] });
  refused({ type: 'cross', numbers: [1, 900] });
  refused({ type: 'cross', numbers: [1, 9], back: 5 });
  refused({ type: 'cross', numbers: [10, 50], big: 7 });
  refused({ type: 'cross', numbers: [60, 69], carry: false });
  refused({ type: 'story', about: [], size: 1 });
  refused({ type: 'story', about: ['boxes', 'constructor'], size: 1 });
  refused({ type: 'story', about: ['boxes'], size: 6 });
  refused({ type: 'tower', numbers: [1, 9], shown: 6 });
  refused({ type: 'equation', template: 'alert(1)', numbers: [1, 9] });
  refused({ type: 'equation', template: '_ + _ = ! + 1', numbers: [1, 9] });
  refused({ type: 'equation', template: '_ + _', numbers: [1, 9] });
  // Fine on paper, but no numbers can make it true.
  refused({ type: 'equation', template: '? + _ = _', numbers: [1, 9], shown: [100, 200] });
  refused({ type: 'pattern', rule: 'shapes', length: 99 });
  refused({ type: 'basket', numbers: [1, 9], cards: 4, take: 4 });
  refused({ type: 'mystery', numbers: [10, 99], clues: ['constructor', 'tens'] });
  refused({ type: 'path', rule: 'sum', size: 40, steps: [4, 5], numbers: [1, 5] });
  refused({ type: 'hops', start: [1, 9], hops: [1, 7], moves: [2, 3] });
  refused({ type: 'clock', step: 7 });
  refused({ type: 'ribbon', length: [1, 99] });
  refused({ type: 'spot', start: [-1, 4] });
  refused({ type: 'blocks', numbers: [0, 5000] });
  refused({ type: 'lineup', friends: 6 });
  refused({ type: 'howmany', rule: 'see', numbers: [1, 50] });
  refused({ type: 'howmany', rule: 'constructor', numbers: [1, 5] });
  refused({ type: 'most', rule: 'more', numbers: [1, 40] });
  refused({ type: 'long', rule: 'longest', lengths: [2, 3] });
  refused({ type: 'shape' });
  refused({ type: 'turn', rule: 'spin' });
  refused({ type: 'odd', mixed: 9 });
  refused({ type: 'gather', traits: 0 });
});
