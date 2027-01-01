/* Word problems: a short story, and one number to find. Nothing on the board says which sums to do, so she has to work
   out what is asked first. What she moves or draws on the desk is her own scratch work and is never judged.
   Each idea comes in five sizes. 1 to 4 are for the rooms of a cave, 5 is for a super boss.
   `make` returns the story, the numbers on the desk, and `groups`: which of them belong together, for the example. */
import { add, choose, different, oneOf, pick, shuffle } from './fields.js';

export const SIZES = 5;
/* The super boss trains her on something two sizes smaller. */
const STEP_DOWN = 2;
const FRIENDS = ['Moko', 'Kumo', 'Nori', 'Mint', 'Pim'];
const THINGS = { shell: 'shells', berry: 'berries', crystal: 'crystals', star: 'stars', cookies: 'cookies' };
const range = (n) => Array.from({ length: n }, (_, i) => i);
/* Every way to take `count` places out of a list. */
const choices = (places, count) =>
  count
    ? places.flatMap((at, i) => choices(places.slice(i + 1), count - 1).map((rest) => [at, ...rest]))
    : [[]];
const pull = (list, places) => places.map((i) => list[i]);
const ending = (n) => n % 10;

/** The two halves of a pile that hold the same, as places in the list. */
const halves = (list) => {
  const all = range(list.length);
  for (let size = 1; size <= list.length / 2; size++)
    for (const one of choices(all, size))
      if (add(pull(list, one)) * 2 === add(list)) return [one, all.filter((i) => !one.includes(i))];
  return null;
};
/** Two numbers of `width` digits with the smallest sum: small digits in front, but never a 0 first. */
export const smallestPair = (digits, width) => {
  const left = [...digits].sort((a, b) => a - b);
  const heads = left.filter(Boolean).slice(0, 2);
  for (const n of heads) left.splice(left.indexOf(n), 1);
  const rows = heads.map((n) => [n]);
  while (rows[1].length < width) for (const row of rows) row.push(left.shift());
  return rows.map((row) => Number(row.join('')));
};

const IDEAS = {
  /* The biggest goes with the smallest. */
  boxes: {
    sizes: [
      [2, 1, 9],
      [2, 3, 19],
      [3, 3, 20],
      [3, 5, 35],
      [3, 14, 60],
    ],
    make([boxes, low, high], { random, things }) {
      const each = pick([low * 2 + 5, low + high], random);
      const small = different(boxes, [Math.max(low, each - high), Math.ceil(each / 2) - 1], random);
      if (!small) return null;
      const bags = shuffle(
        small.flatMap((n) => [n, each - n]),
        random,
      );
      return {
        lines: [
          `${boxes * 2} bags go into ${boxes} boxes, 2 bags in each box.`,
          `Every box gets the same number of ${things}.`,
        ],
        ask: `How many ${things} are in one box?`,
        bags,
        groups: small.map((n) => [bags.indexOf(each - n), bags.indexOf(n)]),
        answer: each,
      };
    },
    how: 'Who could the biggest bag go with?',
    tell: (n, { groups }) =>
      `${groups.length} boxes of ${n} would be ${groups.length * n}. Are there that many?`,
    steps: ({ bags, groups }) => [
      {
        say: 'The biggest goes with the smallest',
        bags: [...groups].sort((a, b) => bags[b[0]] - bags[a[0]])[0],
      },
      ...groups.map((pair) => ({
        say: `${pull(bags, pair).join(' + ')} = ${add(pull(bags, pair))}`,
        bags: pair,
      })),
    ],
  },
  /* The same amount, but not the same number of bags. */
  share: {
    sizes: [
      [3, 1, 9],
      [4, 1, 12],
      [4, 5, 25],
      [5, 5, 30],
      [6, 10, 60],
    ],
    make([count, low, high], { random, things, friends: [a, b] }) {
      const bags = different(count, [low, high], random);
      const groups = halves(bags);
      if (!groups || groups[0].length === groups[1].length) return null;
      return {
        lines: [
          `${a} and ${b} share these bags. They take whole bags.`,
          `In the end both have the same number of ${things}.`,
        ],
        ask: `How many ${things} does each one have?`,
        bags,
        groups,
        answer: add(bags) / 2,
      };
    },
    how: 'Do both need the same number of bags?',
    tell: (n) => `${n} and ${n} would be ${n * 2}. Are there that many?`,
    steps: ({ bags, groups, answer }) =>
      groups.map((group) => ({
        say: group.length > 1 ? `${pull(bags, group).join(' + ')} = ${answer}` : `One bag has ${answer}`,
        bags: group,
      })),
  },
  /* Put things together twice: many small bags are worth two big ones. */
  match: {
    sizes: [
      [4, 2, 5, 1],
      [4, 5, 12, 1],
      [3, 5, 15, 2],
      [6, 12, 33, 1],
      [5, 61, 120, 2],
    ],
    make([count, low, high, step], { random, things, friends: [a, b] }) {
      const each = pick([low, high], random) * step;
      return {
        lines: [
          `${a} has ${count} bags, with ${each} ${things} in each.`,
          `${b} has 2 equal bags.`,
          `Both have the same number of ${things}.`,
        ],
        ask: `How many are in one of ${b}'s bags?`,
        bags: Array(count).fill(each),
        groups: [range(count)],
        answer: (count * each) / 2,
      };
    },
    how: 'How many do they each have in all?',
    tell: (n) => `2 bags of ${n} would be ${n * 2}. Is that the same?`,
    steps: ({ bags, answer }) => [
      { say: `${bags.join(' + ')} = ${answer * 2}`, bags: range(bags.length) },
      { say: `Half of ${answer * 2} is ${answer}` },
    ],
  },
  /* A long sum with friendly pairs hidden in it. */
  train: {
    sizes: [
      [2, [1, 1], 9],
      [3, [1, 1], 9],
      [2, [2, 4], 9],
      [3, [2, 5], 9],
      [3, [3, 9], 59],
    ],
    make([pairs, tens, most], { random, things }) {
      const bags = [];
      const pairsOf = range(pairs).map(() => {
        const sum = pick(tens, random) * 10;
        const one = pick([1, sum - 1], random);
        return [one, sum - one];
      });
      bags.push(...pairsOf.flat(), pick([2, most], random));
      if (new Set(bags).size < bags.length) return null;
      const cars = shuffle(bags, random);
      return {
        lines: [`A train has ${cars.length} cars, and each one carries ${things}.`],
        ask: `How many ${things} are on the whole train?`,
        bags: cars,
        groups: pairsOf.map((pair) => pair.map((n) => cars.indexOf(n))),
        answer: add(cars),
      };
    },
    how: 'Which two are easy to add?',
    tell: (n) => `It is not ${n}. Did you count every car once?`,
    steps: ({ bags, groups, answer }) => {
      const sums = groups.map((pair) => add(pull(bags, pair)));
      const rest = range(bags.length).filter((i) => !groups.flat().includes(i));
      return [
        ...groups.map((pair, i) => ({ say: `${pull(bags, pair).join(' + ')} = ${sums[i]}`, bags: pair })),
        { say: `${[...sums, ...pull(bags, rest)].join(' + ')} = ${answer}`, bags: rest },
      ];
    },
  },
  /* Only the last digits matter, until the very end. */
  ends: {
    sizes: [
      [4, 2, 2, 9],
      [5, 2, 3, 15],
      [5, 2, 11, 49],
      [4, 3, 11, 49],
      [5, 3, 21, 89],
    ],
    make([count, take, low, high], { random, things, friends: [a] }) {
      const bags = different(count, [low, high], random);
      const end = ending(add(bags.slice(0, take)));
      const mixed = shuffle(bags, random);
      const fits = choices(range(count), take).filter((places) => ending(add(pull(mixed, places))) === end);
      if (fits.length !== 1 || add(bags.slice(0, take).map(ending)) < 10) return null;
      return {
        lines: [
          `${a} takes ${take} of these ${count} bags.`,
          `Now ${a} has a number of ${things} that ends in ${end}.`,
        ],
        ask: `How many ${things} does ${a} have?`,
        bags: mixed,
        groups: fits,
        end,
        answer: add(pull(mixed, fits[0])),
      };
    },
    how: 'Which part of each number tells you how the sum ends?',
    tell: (n, { end, groups }) =>
      ending(n) === end
        ? `${n} ends in ${end}. But can ${groups[0].length} bags make it?`
        : `${n} ends in ${ending(n)}, not in ${end}`,
    steps: ({ bags, groups: [taken], end, answer }) => [
      { say: 'Look at the last digits only' },
      { say: `${pull(bags, taken).map(ending).join(' + ')} ends in ${end}`, bags: taken },
      { say: `${pull(bags, taken).join(' + ')} = ${answer}`, bags: taken },
    ],
  },
  /* The last digit of a sum that is far too long to work out. */
  last: {
    sizes: [
      [[3, 4], 3, 9],
      [[4, 5], 6, 19],
      [[5, 6], 13, 39],
      [[7, 8], 23, 69],
      [[8, 9], 34, 78],
    ],
    make([many, low, high], { random, things, friends: [a] }) {
      const count = pick(many, random);
      const each = pick([low, high], random);
      if (ending(each) < 2) return null;
      return {
        lines: [`There are ${count} bags, with ${each} ${things} in each.`, `${a} counts all the ${things}.`],
        ask: 'What is the last digit of that number?',
        bags: Array(count).fill(each),
        groups: [],
        answer: ending(count * each),
      };
    },
    how: 'Do you need the whole number?',
    tell: (n) => (n > 9 ? 'Just the last digit, the one at the end' : `It does not end in ${n}`),
    steps({ bags, answer }) {
      const digit = ending(bags[0]);
      return [
        { say: 'Look at the last digits only' },
        { say: `${bags.map(() => digit).join(' + ')} = ${digit * bags.length}`, bags: range(bags.length) },
        { say: `${digit * bags.length} ends in ${answer}` },
      ];
    },
  },
  /* Count all the ways, in order, so that none is lost. */
  ways: {
    sizes: [
      [1, 2, 4],
      [1, 5, 8],
      [10, 3, 6],
      [10, 7, 12],
      [100, 12, 25],
    ],
    make([least, low, high], { random, things }) {
      const extra = pick([low, high], random);
      const all = least * 2 + extra;
      return {
        lines: [
          `A red and a blue bag have ${all} ${things} together.`,
          `There are ${least === 1 ? 'some' : `${least} or more`} in each bag.`,
          `Red ${least} and blue ${all - least} is one way.`,
        ],
        ask: 'How many different ways are there?',
        bags: ['?', '?'],
        groups: [],
        least,
        all,
        answer: extra + 1,
      };
    },
    how: 'What is the next way, if you go in order?',
    tell: (n) => `There are not ${n} ways. Did you go in order?`,
    steps: ({ least, all, answer }) => [
      ...range(answer).map((i) => ({
        say: `${i + 1}:  ${least + i} and ${all - least - i}`,
        quick: i > 1 && i < answer - 1,
      })),
      { say: `That is ${answer} ways` },
    ],
  },
  /* Small digits go where they count most. */
  small: {
    sizes: [
      [4, 2, false],
      [5, 2, false],
      [6, 2, true],
      [6, 3, false],
      [8, 3, true],
    ],
    make([count, width, zero], { random }) {
      const digits = different(count - zero, [1, 9], random);
      const bags = shuffle(zero ? [0, ...digits] : digits, random);
      const pair = smallestPair(bags, width);
      return {
        lines: [
          `Make two numbers with ${width} digits. Use each card once${count > width * 2 ? ', or leave it' : ''}.`,
          ...(zero ? ['A number never starts with 0.'] : []),
        ],
        ask: 'Add them. What is the smallest sum you can get?',
        bags,
        groups: [],
        pair,
        answer: add(pair),
      };
    },
    how: 'Which places are worth the most?',
    tell: (n, { answer }) =>
      n > answer ? `You can make a smaller sum than ${n}` : `These cards can't make ${n}`,
    steps: ({ bags, pair, answer }) => {
      const at = (row) => [...row].map((digit) => bags.indexOf(+digit));
      const [a, b] = pair.map(String);
      return [
        { say: `The smallest go in front: ${a[0]} and ${b[0]}`, bags: at(a[0] + b[0]) },
        { say: 'Then the next smallest', bags: at(a.slice(1) + b.slice(1)) },
        { say: `${a} + ${b} = ${answer}`, bags: at(a + b) },
      ];
    },
  },
};
export const STORY_IDEAS = Object.keys(IDEAS);

/* One idea after the other, so a room brings all of its ideas. */
let last = '';
const nextIdea = (about) => about[(about.indexOf(last) + 1) % about.length];

const story = {
  check: ({ about, size }) => {
    const ideas = Array.isArray(about) ? [...new Set(about)] : [];
    const fine = ideas.length && ideas.every((idea) => STORY_IDEAS.includes(idea));
    return fine && oneOf(size, range(SIZES + 1).slice(1)) ? { about: ideas, size } : null;
  },
  make: ({ about, size }, random) => {
    const rule = nextIdea(about);
    const picture = choose(Object.keys(THINGS), random);
    const friends = shuffle(FRIENDS, random);
    const made = IDEAS[rule].make(IDEAS[rule].sizes[size - 1], { random, things: THINGS[picture], friends });
    if (!made) return null;
    last = rule;
    return { kind: 'story', rule, size, picture, ...made, answer: [made.answer] };
  },
  ask: () => 'Read the story',
  how: (q) => IDEAS[q.rule].how,
  start: () => [null],
  ready: (q, [n]) => n !== null,
  right: (q, [n]) => n === q.answer[0],
  help: (q) => [...q.answer],
  tell: (q, [n]) => (n === null ? 'Type a number' : IDEAS[q.rule].tell(n, { ...q, answer: q.answer[0] })),
  aloud: (q) => [...q.lines, q.ask].join(' '),
  /* The same idea with smaller numbers, for a child who is stuck. Null when it can't get any smaller. */
  easier: (q) => (q.size > 1 ? { about: [q.rule], size: Math.max(1, q.size - STEP_DOWN) } : null),
};
export const STORIES = { story };
export const storySteps = (q) => IDEAS[q.rule].steps({ ...q, answer: q.answer[0] });
