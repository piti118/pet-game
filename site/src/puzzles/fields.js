/* Reading a pack's fields safely, and the small random helpers every puzzle uses. */

/* A range must hold at least two numbers, or the same question would come up every time. */
export const range = (value, low, high) =>
  Array.isArray(value) &&
  value.length === 2 &&
  value.every(Number.isInteger) &&
  value[0] >= low &&
  value[1] <= high &&
  value[0] < value[1]
    ? [value[0], value[1]]
    : null;
/** A whole number, or `missing` when the pack leaves it out. */
export const whole = (value, low, high, missing = null) => {
  if (value === undefined) return missing;
  return Number.isInteger(value) && value >= low && value <= high ? value : null;
};
export const oneOf = (value, list, missing = null) => {
  if (value === undefined) return missing;
  return list.includes(value) ? value : null;
};
/** The fields, unless one of them was wrong. */
export const complete = (fields) => (Object.values(fields).includes(null) ? null : fields);

export const pick = ([low, high], random) => low + Math.floor(random() * (high - low + 1));
export const choose = (list, random) => list[Math.floor(random() * list.length)];
export const shuffle = (list, random) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
/** `count` different numbers from a range, none of them in `not`. Null when there are not enough. */
export const different = (count, bounds, random, not = []) => {
  const out = [];
  for (let tries = 0; out.length < count && tries < 60 * (count + 1); tries++) {
    const n = pick(bounds, random);
    if (!out.includes(n) && !not.includes(n)) out.push(n);
  }
  return out.length === count ? out : null;
};
export const add = (list) => list.reduce((a, b) => a + b, 0);
/** Every way to put `list` into `places` places. */
export function* arrangements(list, places = list.length) {
  if (!places) {
    yield [];
    return;
  }
  for (let i = 0; i < list.length; i++)
    for (const rest of arrangements([...list.slice(0, i), ...list.slice(i + 1)], places - 1))
      yield [list[i], ...rest];
}
