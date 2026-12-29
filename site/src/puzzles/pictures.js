/* Puzzles for a child who can't read yet: look at pictures and tap the right one, or all the right ones.
   Rules only, see world/pictures.js for how they are drawn. */
import { choose, complete, different, oneOf, pick, range, shuffle, whole } from './fields.js';

/* One of `options` is right. `state` is the one she chose, or null. */
const CHOICE = {
  start: () => null,
  ready: (q, at) => at !== null,
  right: (q, at) => at === q.answer,
  help: (q) => q.answer,
};
/* Puts the right option between the wrong ones. */
const offer = (right, wrong, random) => {
  const options = shuffle([right, ...wrong], random);
  return { options, answer: options.indexOf(right) };
};

/* ---------- How many? ---------- */
/* Things lie loose on a board of 4 by 3, so counting them takes care. */
export const SPOTS = 12;
const loose = (n, random) =>
  shuffle(
    Array.from({ length: SPOTS }, (_, i) => i),
    random,
  ).slice(0, n);
/* Numbers close to the right one, and never a number that can't be. */
const nearby = (n, count, random, most) => {
  const steps = n > 20 ? [1, -1, 10, -10] : [1, -1, 2, -2, 3];
  const fine = steps.map((step) => n + step).filter((x) => x >= 0 && x <= most);
  return shuffle(fine, random).slice(0, count);
};
const howmany = {
  check: (level) => {
    const rule = oneOf(level.rule, ['see', 'find', 'ten', 'both', 'away']);
    const look = oneOf(level.look, ['loose', 'frame', 'sticks'], 'loose');
    const most = rule !== 'see' ? 10 : { loose: SPOTS, frame: 20, sticks: 99 }[look];
    return complete({ rule, look, numbers: range(level.numbers, rule === 'ten' ? 0 : 1, most || 1) });
  },
  make: (level, random) => {
    const { rule, look } = level;
    const n = pick(level.numbers, random);
    if (rule === 'find') {
      const groups = [n, ...nearby(n, 2, random, SPOTS)].filter(Boolean).map((x) => loose(x, random));
      return groups.length < 3
        ? null
        : { kind: 'howmany', rule, n, ...offer(groups[0], groups.slice(1), random) };
    }
    const q = { kind: 'howmany', rule, look, n };
    if (rule === 'see' && look === 'loose') q.spots = loose(n, random);
    if (rule === 'both' || rule === 'away') {
      if (n < 2) return null;
      q.part = pick([1, n - 1], random);
    }
    const right = { ten: 10 - n, away: n - q.part }[rule] ?? n;
    if (rule === 'ten' && !right) return null;
    return { ...q, ...offer(right, nearby(right, 2, random, 99), random) };
  },
  ask: (q) =>
    ({
      see: 'How many berries?',
      find: `Find ${q.n} berries`,
      ten: 'How many more to make 10?',
      both: `${q.part} and ${q.n - q.part} more. How many now?`,
      away: `${q.n} berries. ${q.part} ${q.part === 1 ? 'goes' : 'go'} away. How many are left?`,
    })[q.rule],
  how: (q) =>
    q.look === 'sticks'
      ? 'Each stick is 10. Count the sticks first'
      : {
          see: 'Touch each one and count',
          find: 'Count each group',
          ten: 'Count the empty places',
          both: 'Count them all together',
          away: 'Count the ones that stay',
        }[q.rule],
  ...CHOICE,
  tell: (q, at) =>
    q.rule === 'find'
      ? `There are ${q.options[at].length} here. We want ${q.n}`
      : `It is not ${q.options[at]}. Let's count again`,
};

/* ---------- Which has more? ---------- */
const most = {
  check: (level) =>
    complete({
      rule: oneOf(level.rule, ['more', 'less']),
      numbers: range(level.numbers, 1, SPOTS),
      groups: whole(level.groups, 2, 3, 2),
      // Few big ones can look like more than many small ones.
      sizes: level.sizes === true,
    }),
  make: (level, random) => {
    const { rule, groups } = level;
    const counts = different(groups, level.numbers, random);
    if (!counts) return null;
    const options = counts.map((n) => ({ spots: loose(n, random), big: level.sizes && random() < 0.5 }));
    const answer = counts.indexOf(rule === 'more' ? Math.max(...counts) : Math.min(...counts));
    return { kind: 'most', rule, options, answer };
  },
  ask: (q) => {
    const two = q.options.length === 2;
    if (q.rule === 'more') return two ? 'Which has more?' : 'Which has the most?';
    return two ? 'Which has fewer?' : 'Which has the fewest?';
  },
  how: () => 'Count each group. Big or small, each berry is one',
  ...CHOICE,
  tell: (q, at) => `That one has ${q.options[at].spots.length}. Count the others`,
};

/* ---------- Which is longest? ---------- */
export const LONGEST = 12;
const long = {
  check: (level) =>
    complete({
      rule: oneOf(level.rule, ['longest', 'shortest']),
      lengths: range(level.lengths, 2, LONGEST),
      // Lined up, the ends show it. If not, she has to look at both ends.
      lined: level.lined === true,
    }),
  make: (level, random) => {
    const { rule, lined } = level;
    const lengths = different(3, level.lengths, random);
    if (!lengths) return null;
    const options = lengths.map((length) => ({
      length,
      from: lined || length === LONGEST ? 0 : pick([0, LONGEST - length], random),
    }));
    const answer = lengths.indexOf(rule === 'longest' ? Math.max(...lengths) : Math.min(...lengths));
    return { kind: 'long', rule, options, answer };
  },
  ask: (q) => `Which ribbon is the ${q.rule}?`,
  how: () => 'Look at both ends of each ribbon',
  ...CHOICE,
  tell: (q) => (q.rule === 'longest' ? 'One is longer than that' : 'One is shorter than that'),
};

/* ---------- Shapes by name, or by their corners ---------- */
export const CORNERS = { circle: 0, triangle: 3, square: 4, rectangle: 4, pentagon: 5, hexagon: 6 };
const NAMED = ['circle', 'triangle', 'square', 'rectangle'];
export const COLOURS = ['red', 'blue', 'yellow', 'green'];
const TURNS = [0, 15, 45, 90, 160];
const shape = {
  check: (level) => complete({ rule: oneOf(level.rule, ['name', 'corners']) }),
  make: (level, random) => {
    const { rule } = level;
    const names = rule === 'name' ? NAMED : Object.keys(CORNERS);
    const [target, ...others] = shuffle(names, random);
    if (rule === 'corners' && !CORNERS[target]) return null;
    const wrong = others.filter((name) =>
      // A square is a rectangle too, so it is never a wrong answer to that.
      rule === 'name' ? !(target === 'rectangle' && name === 'square') : CORNERS[name] !== CORNERS[target],
    );
    const draw = (name) => ({
      name,
      colour: choose(COLOURS, random),
      turn: choose(TURNS, random),
      big: random() < 0.5,
    });
    const few = wrong.slice(0, rule === 'name' ? 2 : 3).map(draw);
    return { kind: 'shape', rule, target, ...offer(draw(target), few, random) };
  },
  ask: (q) => (q.rule === 'name' ? `Find the ${q.target}` : `Which shape has ${CORNERS[q.target]} corners?`),
  how: (q) => (q.rule === 'name' ? 'Turned or not, it is the same shape' : 'Touch each corner and count'),
  ...CHOICE,
  tell: (q, at) => {
    const { name } = q.options[at];
    return q.rule === 'name' ? `That is a ${name}` : `That one has ${CORNERS[name]} corners`;
  },
};

/* ---------- Pieces made of squares: turn them, or fill a hole ---------- */
const piece = (...rows) => rows.flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [[x, y]] : [])));
const PIECES = {
  bar3: piece('###'),
  bend: piece('#.', '##'),
  bar4: piece('####'),
  block: piece('##', '##'),
  tee: piece('###', '.#.'),
  ell: piece('#.', '#.', '##'),
  jay: piece('.#', '.#', '##'),
  ess: piece('.##', '##.'),
  zed: piece('##.', '.##'),
};
const MIRROR = { ell: 'jay', jay: 'ell', ess: 'zed', zed: 'ess' };
/* Pushed into the top left corner and sorted, so two drawings of one piece are the same list. */
const tidy = (cells) => {
  const [left, top] = [0, 1].map((i) => Math.min(...cells.map((c) => c[i])));
  return cells.map(([x, y]) => [x - left, y - top]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
};
const turned = (cells, times) =>
  times ? turned(tidy(cells.map(([x, y]) => [-y, x])), times - 1) : tidy(cells);
export const HOLE_BOARD = 5;
const turn = {
  check: (level) => complete({ rule: oneOf(level.rule, ['same', 'hole']), flips: level.flips === true }),
  make: (level, random) => {
    const { rule, flips } = level;
    const names = Object.keys(PIECES).filter((name) =>
      flips ? MIRROR[name] : name !== 'block' || rule === 'hole',
    );
    const [name, ...rest] = shuffle(names, random);
    // A mirror picture is only fair as a wrong answer when the level is about that.
    const others = rest.filter((other) => other !== MIRROR[name]);
    const wrong = flips ? [MIRROR[name], others[0]] : others.slice(0, 2);
    const any = (which) => turned(PIECES[which], pick([0, 3], random));
    const target = any(name);
    if (rule === 'hole') {
      const [wide, high] = [0, 1].map((i) => Math.max(...target.map((c) => c[i])) + 1);
      const at = [pick([0, HOLE_BOARD - wide], random), pick([0, 4 - high], random)];
      const hole = target.map(([x, y]) => [x + at[0], y + at[1]]);
      return { kind: 'turn', rule, target: hole, ...offer(target, wrong.map(any), random) };
    }
    const right = any(name);
    if (String(right) === String(target)) return null;
    return { kind: 'turn', rule, flips, target, ...offer(right, wrong.map(any), random) };
  },
  ask: (q) => (q.rule === 'same' ? 'Which one is the same, just turned?' : 'Which piece fills the hole?'),
  how: (q) =>
    q.rule === 'hole'
      ? 'Look at the shape of the hole'
      : q.flips
        ? 'Turn it in your head. Do not flip it over'
        : 'Turn it in your head',
  ...CHOICE,
  tell: (q) => (q.rule === 'same' ? 'That is another shape' : 'That one does not fit'),
};

/* ---------- Sorting ---------- */
const TRAITS = {
  colour: COLOURS,
  name: ['circle', 'triangle', 'square', 'star'],
  size: ['big', 'small'],
};
const KEYS = Object.keys(TRAITS);
const thing = (random) => Object.fromEntries(KEYS.map((key) => [key, choose(TRAITS[key], random)]));
const tally = (things, key) => {
  const counts = {};
  for (const t of things) counts[t[key]] = (counts[t[key]] || 0) + 1;
  return counts;
};
const odd = {
  // How many of the other traits are mixed up, two and two, to lead her away.
  check: (level) => complete({ mixed: whole(level.mixed, 0, 2, 0) }),
  make: (level, random) => {
    const [key, ...others] = shuffle(KEYS, random);
    const [usual, strange] = shuffle(TRAITS[key], random);
    const things = [0, 1, 2, 3].map((i) => ({ [key]: i ? usual : strange }));
    others.forEach((other, i) => {
      const [a, b] = shuffle(TRAITS[other], random);
      const values = i < level.mixed ? shuffle([a, a, b, b], random) : [a, a, a, a];
      things.forEach((t, j) => (t[other] = values[j]));
    });
    return { kind: 'odd', key, ...offer(things[0], things.slice(1), random) };
  },
  ask: () => 'Which one does not belong?',
  how: () => 'Three are the same in one way. Look at color, shape and size',
  ...CHOICE,
  tell: (q) => `Look at the ${{ colour: 'colors', name: 'shapes', size: 'sizes' }[q.key]}`,
};
const flip = (list, i) => list.map((x, j) => (j === i ? !x : x));
const wrongAt = (q, on) => on.findIndex((x, i) => x !== q.answer[i]);
const gather = {
  check: (level) => complete({ traits: whole(level.traits, 1, 2, 1), not: level.not === true }),
  make: (level, random) => {
    const wanted = shuffle(KEYS, random).slice(0, level.traits);
    const want = Object.fromEntries(wanted.map((key) => [key, choose(TRAITS[key], random)]));
    const cards = Array.from({ length: 8 }, () => {
      const card = thing(random);
      // Left to chance, too few would match.
      for (const key of wanted) if (random() < 0.45) card[key] = want[key];
      return card;
    });
    const has = (card) => wanted.every((key) => card[key] === want[key]);
    const answer = cards.map((card) => has(card) !== level.not);
    const count = answer.filter(Boolean).length;
    if (count < 2 || count > 6) return null;
    // With two things to look for, some cards must have only the one, and some only the other.
    if (level.traits === 2 && !wanted.every((key) => cards.some((c) => c[key] === want[key] && !has(c))))
      return null;
    if (wanted.some((key) => tally(cards, key)[want[key]] === cards.length)) return null;
    return { kind: 'gather', rule: level.not ? 'not' : 'all', cards, want, answer };
  },
  ask: (q) => {
    const { size, colour, name } = q.want;
    const words = [size, colour, name ? `${name}s` : 'ones'].filter(Boolean).join(' ');
    return q.rule === 'not'
      ? `Tap all that are not ${[size, colour, name && `${name}s`].filter(Boolean).join(' ')}`
      : `Tap all the ${words}`;
  },
  how: (q) => (Object.keys(q.want).length > 1 ? 'Both things must be true' : 'Look at each one, row by row'),
  start: (q) => q.cards.map(() => false),
  ready: (q, on) => on.includes(true),
  right: (q, on) => wrongAt(q, on) < 0,
  help: (q, on) => (wrongAt(q, on) < 0 ? on : flip(on, wrongAt(q, on))),
  tell: (q, on) => (on[wrongAt(q, on)] ? 'One of them does not go here' : 'There are more to find'),
};

export const PICTURES = { howmany, most, long, shape, turn, odd, gather };
