/* Keeps the save on this phone, with spare copies, and turns it into a code a parent can carry elsewhere. */
import { dayOf } from './clock.js';
import { fresh, isNewer, read } from './state.js';

/* These names must never change: they are where every phone keeps its save. */
export const KEY = 'moko2';
const COPIES = 'moko2.copies';
const UNREADABLE = 'moko2.unreadable';
const MAX_COPIES = 7;

const parse = (raw) => {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const createStorage = (box) => {
  let working = true;
  const get = (key) => {
    try {
      return box.getItem(key);
    } catch {
      working = false;
      return null;
    }
  };
  const set = (key, value) => {
    try {
      box.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  };

  /** Spare copies, newest first: { at, raw }. Only ones that can still be read. */
  const copies = () => {
    const list = parse(get(COPIES));
    return Array.isArray(list) ? list.filter((c) => Number.isFinite(c?.at) && read(parse(c.raw))) : [];
  };
  const addCopy = (raw, at = Date.now()) => {
    const list = [{ at, raw }, ...copies()].slice(0, MAX_COPIES);
    // If the phone is short of space, fewer copies are better than none.
    while (list.length && !set(COPIES, JSON.stringify(list))) list.pop();
  };
  const keepDailyCopy = (raw) => {
    const last = copies()[0];
    if (!last || dayOf(last.at) !== dayOf(Date.now())) addCopy(raw);
  };

  const load = () => {
    const raw = get(KEY);
    const saved = parse(raw);
    const state = read(saved);
    if (state) {
      // A newer version wrote this, so this one may drop things it doesn't know. Keep the original.
      if (isNewer(saved)) addCopy(raw);
      else keepDailyCopy(raw);
      return { state, recovered: false };
    }
    if (raw !== null) set(UNREADABLE, raw);
    const spare = copies()[0];
    if (spare) return { state: read(parse(spare.raw)), recovered: true };
    return { state: fresh(), recovered: false };
  };
  const save = (state) => (working = set(KEY, JSON.stringify(state)));
  /** Swap the save for another one, keeping a copy of what was there. */
  const replace = (state) => {
    const raw = get(KEY);
    if (raw && read(parse(raw))) addCopy(raw);
    return save(state);
  };
  return {
    load,
    save,
    replace,
    copies: () => copies().map((c) => ({ at: c.at, state: read(parse(c.raw)) })),
    working: () => working,
  };
};

/* ---------- Backup codes ---------- */
const PREFIX = 'MOKO';
/* Catches a code that was cut short or mistyped. */
const checksum = (text) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
};
export const toCode = (state) => {
  const bytes = new TextEncoder().encode(JSON.stringify(state));
  const body = btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
  return `${PREFIX}.${body}.${checksum(body)}`;
};
/** Returns { state } or { error } with words for the parent. */
export const fromCode = (text) => {
  const [prefix, body, sum, extra] = String(text).replace(/\s/g, '').split('.');
  if (prefix !== PREFIX || !body) return { error: "That isn't a backup code. It starts with MOKO" };
  if (extra !== undefined || checksum(body) !== sum)
    return { error: 'Part of the code is missing. Copy all of it' };
  try {
    const bytes = Uint8Array.from(atob(body.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
      c.charCodeAt(0),
    );
    const saved = JSON.parse(new TextDecoder().decode(bytes));
    if (isNewer(saved)) return { error: 'This code is from a newer version. Update this phone first' };
    const state = read(saved);
    if (state) return { state };
  } catch {
    // Falls through to the message below.
  }
  return { error: "This code can't be read" };
};
