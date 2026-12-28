/* Offline copy and updates. sw.js keeps a full copy of the game on the phone. A new version downloads in the
   background and takes over at a quiet moment: never in the middle of a game or while a parent is typing. */
import { VERSION } from './version.js';

const HOUR = 36e5;
const JUST_OPENED = 15e3;
let registration = null;
let isIdle = () => true;
let force = false;

export const offlineReady = () => !!registration?.active;
export const setIdleCheck = (f) => {
  isIdle = f;
};

const takeOver = () => {
  if (registration?.waiting && (force || isIdle())) registration.waiting.postMessage('take over');
};
const follow = (worker) => {
  worker?.addEventListener('statechange', () => {
    if (worker.state === 'installed' && (force || document.hidden || performance.now() < JUST_OPENED))
      takeOver();
  });
};

/** 'updating', 'latest' or 'offline'. */
export const checkForUpdate = async () => {
  try {
    await registration.update();
  } catch {
    return 'offline';
  }
  if (!registration.installing && !registration.waiting) return 'latest';
  force = true;
  takeOver();
  return 'updating';
};

export const startUpdates = async () => {
  if (VERSION === 'dev' || !navigator.serviceWorker) return;
  let running = navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (running) location.reload();
    running = true;
  });
  try {
    registration = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  } catch {
    return; // No offline copy this time. The game still works while there is internet.
  }
  follow(registration.installing);
  registration.addEventListener('updatefound', () => follow(registration.installing));
  takeOver();
  const look = () => registration.update().catch(() => {});
  look();
  document.addEventListener('visibilitychange', () => {
    takeOver();
    if (!document.hidden) look();
  });
  setInterval(look, HOUR);
};
