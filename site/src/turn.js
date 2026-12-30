/* Her turn on the phone. A parent gives her minutes when handing it over, and only playing uses them up. When they are
   gone the pet falls asleep until a parent starts the next turn, however long that takes. Coins never buy time.
   Nothing here looks at the clock, so a wrong clock, midnight or another time zone can't change a turn. */
const MINUTE = 6e4;
export const TURNS = [10, 20, 30, 0]; // minutes a parent can give; 0 is no limit

export const freshTurn = () => ({
  given: 30, // minutes, or 0 for no limit. A new phone starts with one turn.
  left: 30 * MINUTE,
  math: true, // math uses no minutes, and stays open when they are gone
  closed: false, // a parent ended the turn, so math is closed too
});
/** Take only what looks right from a save. */
export const mendTurn = (saved) => {
  const turn = freshTurn();
  if (!saved || typeof saved !== 'object') return turn;
  if (TURNS.includes(saved.given)) turn.given = saved.given;
  const all = turn.given * MINUTE;
  turn.left = Number.isFinite(saved.left) && saved.left >= 0 ? Math.min(all, Math.floor(saved.left)) : all;
  if (typeof saved.math === 'boolean') turn.math = saved.math;
  turn.closed = saved.closed === true;
  return turn;
};

export const isOver = (turn) => turn.given > 0 && turn.left <= 0;
/** Minutes of play left, or Infinity without a limit. */
export const minutesLeft = (turn) => (turn.given ? Math.ceil(turn.left / MINUTE) : Infinity);
export const spend = (turn, ms) => {
  if (turn.given) turn.left = Math.max(0, turn.left - ms);
};

/** A parent hands over the phone. Minutes left from the last turn are not added. */
export const startTurn = (turn, minutes) => {
  if (TURNS.includes(minutes)) Object.assign(turn, { given: minutes, left: minutes * MINUTE, closed: false });
};
/** A parent takes the phone back. Nothing can start until the next turn, whatever was chosen about math. */
export const endTurn = (turn) =>
  Object.assign(turn, { given: turn.given || TURNS[0], left: 0, closed: true });
/** Can she still do math? */
export const isMathOpen = (turn) => !isOver(turn) || (turn.math && !turn.closed);
