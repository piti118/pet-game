/* Offline copy and updates. sw.js keeps a full copy of the game on the phone. A new version downloads in the
   background and takes over by itself only at a quiet moment: when the game was just opened or put away and
   nothing is going on. Otherwise it waits, a hint shows on the parent side, and a parent can update at once. */
import { VERSION } from './version.js';

const HOUR = 36e5;
const RETRY = 5e3; // A phone that was just woken is often not online for a moment.
const CHECK_PATIENCE = 15e3;
const DOWNLOAD_PATIENCE = 60e3;
const RESTART_PATIENCE = 8e3;
const UPDATED = 'moko-updated';

let registration = null;
let isIdle = () => true;
let onChange = () => {};
let touched = false; // since the game was last opened
let asked = false; // a parent pressed the button, so restart whatever is on the screen
let restartWaiting = false;

export const offlineReady = () => !!registration?.active;
/** True when a newer version is on the phone but not in use yet. */
export const updateReady = () => !!registration?.active && !!registration.waiting;
export const connectUpdates = (app) => {
  isIdle = app.isIdle;
  onChange = app.onUpdateReady;
};
/** True once, right after a parent updated with the button. */
export const justUpdated = () => {
  try {
    const yes = sessionStorage.getItem(UPDATED) === '1';
    sessionStorage.removeItem(UPDATED);
    return yes;
  } catch {
    return false;
  }
};

const takeOver = () => registration.waiting?.postMessage('take over');
const quietly = () => {
  if (!isIdle()) return;
  if (restartWaiting) location.reload();
  else if (updateReady()) takeOver();
};

const within = (promise, ms) =>
  Promise.race([promise, new Promise((_, fail) => setTimeout(() => fail(new Error('Took too long')), ms))]);
/* Resolves to whether the download worked. A worker that fails becomes 'redundant'. */
const downloaded = (worker) =>
  new Promise((done) => {
    const look = () => {
      if (worker.state !== 'installing') done(worker.state !== 'redundant');
    };
    worker.addEventListener('statechange', look);
    look();
  });
const follow = async (worker) => {
  if (!worker || !(await downloaded(worker)) || asked) return;
  if (document.hidden || !touched) quietly();
  onChange();
};

/** For the button. 'updating' means the game restarts in a moment; the rest are 'latest', 'offline', 'failed'
    and 'unavailable'. */
export const updateNow = async () => {
  if (!registration) return 'unavailable';
  asked = true;
  const result = await newest();
  if (result !== 'updating') {
    asked = false;
    return result;
  }
  try {
    sessionStorage.setItem(UPDATED, '1');
  } catch {
    // Only the confirmation after the restart is lost.
  }
  takeOver();
  setTimeout(() => location.reload(), RESTART_PATIENCE); // In case the phone never reports the switch.
  return result;
};
const newest = async () => {
  try {
    await within(registration.update(), CHECK_PATIENCE);
  } catch {
    // A version that is already on the phone doesn't need internet.
    return updateReady() ? 'updating' : 'offline';
  }
  if (registration.installing) {
    const worked = await within(downloaded(registration.installing), DOWNLOAD_PATIENCE).catch(() => false);
    if (!worked && !updateReady()) return 'failed';
  }
  return updateReady() ? 'updating' : 'latest';
};

const look = (retry = true) =>
  registration.update().catch(() => {
    if (retry) setTimeout(look, RETRY, false);
  });
/* A Home Screen app is mostly brought back, not started again, so coming back counts as opening. */
const opened = () => {
  touched = false;
  quietly();
  look();
};

export const startUpdates = async () => {
  if (VERSION === 'dev' || !navigator.serviceWorker) return;
  let running = navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Another window may have switched versions: don't restart this one in the middle of something.
    if (running && !asked && !isIdle()) restartWaiting = true;
    else if (running) location.reload();
    running = true;
  });
  addEventListener('pointerdown', () => (touched = true), true);
  try {
    registration = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  } catch {
    return; // No offline copy this time. The game still works while there is internet.
  }
  follow(registration.installing);
  registration.addEventListener('updatefound', () => follow(registration.installing));
  opened();
  document.addEventListener('visibilitychange', () => (document.hidden ? quietly() : opened()));
  addEventListener('online', () => look());
  setInterval(look, HOUR);
};
