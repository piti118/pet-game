/* Keeps the game smooth on a slow phone. It times the frames, and while they come too slowly it asks for a lighter
   picture, one step at a time. Nothing is saved: every visit starts with the full picture. */
export const STEPS = [
  { sharp: 2, shadows: 1, grain: 1 },
  { sharp: 1.5, shadows: 1, grain: 1 },
  { sharp: 1.25, shadows: 2, grain: 0 }, // shadows are drawn every second frame
  { sharp: 1, shadows: 0, grain: 0 }, // only the soft spots below things are left
];
const SLOW = 24, // milliseconds for a frame: under 42 a second
  WINDOW = 45, // frames in one measurement
  SETTLE = 60; // frames to wait first, because preparing a new place is slow on every phone

/** `apply(step)` changes the picture. Returns `frame(ms)`, for the time since the last frame, and `rest()`. */
export const createPace = (apply) => {
  let at = 0,
    wait = SETTLE,
    done = false,
    before = 0,
    times = [];
  const rest = () => {
    wait = SETTLE;
    times = [];
  };
  const go = (step) => {
    at = step;
    apply(STEPS[at]);
    rest();
  };
  const frame = (ms) => {
    if (done || ms > 250) return; // she came back from another app
    if (wait > 0) {
      wait--;
      return;
    }
    if (times.push(ms) < WINDOW) return;
    const middle = times.sort((a, b) => a - b)[WINDOW >> 1];
    times = [];
    if (middle <= SLOW) return;
    before = before || middle;
    if (at < STEPS.length - 1) return go(at + 1);
    // The lightest picture is no faster: the phone itself holds the speed down, as when saving its battery.
    if (middle > before * 0.85) go(0);
    done = true;
  };
  return { frame, rest };
};
