/* Her turn on the phone. A parent gives her minutes when handing it over, and only playing uses them up. When they are
   gone the pet falls asleep until a parent starts the next turn, however long that takes. Coins never buy time.
   Midnight and time zones can't change a turn. It only ends early when the phone was put away for an hour. */
const MINUTE = 6e4;
const AWAY = 36e5;
export const TURNS = [10, 20, 30, 0]; // minutes a parent can give; 0 is no limit
const MOST = 60; // minutes in one turn, also when a parent adds some

export const freshTurn = () => ({
  given: 30, // minutes, or 0 for no limit. A new phone starts with one turn.
  left: 30 * MINUTE,
  math: true, // math uses no minutes, and stays open when they are gone
  closed: false, // a parent ended the turn, so math is closed too
  at: 0, // when the game was last on the screen
});
/** Take only what looks right from a save. */
export const mendTurn = (saved) => {
  const turn = freshTurn();
  if (!saved || typeof saved !== 'object') return turn;
  if (Number.isInteger(saved.given) && saved.given >= 0 && saved.given <= MOST) turn.given = saved.given;
  const all = turn.given * MINUTE;
  turn.left = Number.isFinite(saved.left) && saved.left >= 0 ? Math.min(all, Math.floor(saved.left)) : all;
  if (typeof saved.math === 'boolean') turn.math = saved.math;
  turn.closed = saved.closed === true;
  if (Number.isFinite(saved.at) && saved.at > 0) turn.at = saved.at;
  return turn;
};

export const isOver = (turn) => turn.given > 0 && turn.left <= 0;
/** Minutes of play left, or Infinity without a limit. */
export const minutesLeft = (turn) => (turn.given ? Math.ceil(turn.left / MINUTE) : Infinity);
export const spend = (turn, ms) => {
  if (turn.given) turn.left = Math.max(0, turn.left - ms);
};

/** The game is on the screen now. After an hour away the turn is over, so old minutes don't wait for days. */
export const lookIn = (turn, now) => {
  if (turn.at && now - turn.at >= AWAY && !isOver(turn))
    Object.assign(turn, { given: turn.given || TURNS[0], left: 0 });
  turn.at = now;
};
/** Is she in the middle of a turn that will end? Then minutes are added to it. */
export const canAdd = (turn) => turn.given > 0 && turn.left > 0;
/** A parent hands over the phone, or gives a few minutes more. */
export const startTurn = (turn, minutes) => {
  if (!TURNS.includes(minutes)) return;
  const adds = minutes > 0 && canAdd(turn);
  const left = Math.min(MOST * MINUTE, minutes * MINUTE + (adds ? turn.left : 0));
  const given = adds ? Math.max(turn.given, Math.ceil(left / MINUTE)) : minutes;
  Object.assign(turn, { given, left, closed: false });
};
/** A parent takes the phone back. Nothing can start until the next turn, whatever was chosen about math. */
export const endTurn = (turn) =>
  Object.assign(turn, { given: turn.given || TURNS[0], left: 0, closed: true });
/** Can she still do math? */
export const isMathOpen = (turn) => !isOver(turn) || (turn.math && !turn.closed);
