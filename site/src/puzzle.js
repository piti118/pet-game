/* "Forgot PIN": sums that are quick for an adult and out of reach for a small child.
   The answer is typed, never picked from a list, so tapping around doesn't help. */
const between = (low, high, random) => low + Math.floor(random() * (high - low + 1));

const KINDS = [
  (r) => {
    const price = between(3, 18, r) * 20;
    const off = [25, 50, 75][between(0, 2, r)];
    return {
      q: `A coat costs ${price}. It is ${off}% off. How much do you pay?`,
      a: (price * (100 - off)) / 100,
    };
  },
  (r) => {
    const hours = between(2, 5, r);
    const minutes = between(2, 11, r) * 5;
    return {
      q: `A flight takes ${hours} hours and ${minutes} minutes. How many minutes is that?`,
      a: hours * 60 + minutes,
    };
  },
  (r) => {
    const people = between(3, 6, r);
    const each = between(12, 25, r);
    return {
      q: `Dinner is ${people * each}, split equally between ${people} people. How much does each pay?`,
      a: each,
    };
  },
  (r) => {
    const a = between(6, 9, r);
    const b = between(6, 9, r);
    const c = between(12, 39, r);
    return { q: `What is ${a} × ${b} + ${c}?`, a: a * b + c };
  },
];

export const RIGHT_NEEDED = 2;
export const WRONG_ALLOWED = 3;
export const REST_MS = 2 * 60e3;

/** A new question, of a different kind from the last one. */
export const newPuzzle = (lastKind = -1, random = Math.random) => {
  let kind = between(0, KINDS.length - 1, random);
  if (kind === lastKind) kind = (kind + 1) % KINDS.length;
  return { kind, ...KINDS[kind](random) };
};
/** How long until she may try again. A wrong phone clock can never lock it for longer than one rest. */
export const restLeft = (until, t = Date.now()) => (until - t > REST_MS ? 0 : Math.max(0, until - t));
