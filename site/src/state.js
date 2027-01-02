/* The shape of a save, and how to read one safely. No storage here: see storage.js.

   CHANGING A SAVE
   Saves already on phones must keep loading, with nothing lost.
   - A new field: give it a starting value in fresh() and read it in mend(). Nothing else is needed.
   - A renamed or restructured field, or a renamed item or pet: raise SAVE_VERSION and add a step to STEPS
     that turns the old shape into the new one. Never edit an old step.
   - Then add a real save of the new shape to tests/saves/. Never change the files already there. */
import { ICON } from './art.js';
import { BATCH, COOK, ITEMS, KINDS, STICKERS, slotOf } from './catalog.js';
import { DECOR, freshDecor, mendDecor } from './decor.js';
import { clamp } from './dom.js';
import { BASIC, canPlay, getPack } from './exercises.js';
import { freshPath, mendPath } from './journey.js';
import { Money } from './money.js';
import { picksFrom } from './quest.js';
import { mendTickets } from './tickets.js';
import { freshTurn, mendTurn } from './turn.js';

export const SAVE_VERSION = 3;
/* STEPS[1] turns a version 1 save into version 2, and so on. */
export const STEPS = {
  // Lessons now name the exercise pack they come from, and her level is kept for each pack.
  1: ({ lv, ...save }) => ({
    ...save,
    levels: { [BASIC]: lv },
    tasks: Array.isArray(save.tasks) ? save.tasks.map((t) => ({ ...t, pack: BASIC })) : save.tasks,
  }),
  // A daily amount of play became turns that a parent starts. She gets one turn, unless there was no limit.
  2: ({ bedtime, ...save }) => ({
    ...save,
    turn: bedtime?.daily === 0 ? { ...freshTurn(), given: 0, left: 0 } : freshTurn(),
  }),
};

const HABITS = [
  ['Got dressed', 'shirt', 3],
  ['Took a bath', 'bath', 4],
  ['Brushed teeth', 'teeth', 2],
  ['Helped at home', 'help', 5],
  ['Tidied up', 'tidy', 4],
  ['School homework', 'write', 6],
];
export const fresh = () => ({
  v: SAVE_VERSION,
  pts: 10,
  stock: {
    berry: 2,
    rice: 0,
    blue: 1,
    carrot: 0,
    lemon: 0,
    broc: 0,
    soap: 1,
    rain: 0,
    power: 2,
    bubbles: 0,
    treat: 0,
  },
  own: [],
  wear: {},
  room: 'plain',
  goal: 'horn',
  decor: freshDecor(), // her playroom
  need: { eat: 30, wash: 50, play: 45, sleep: 80, brush: 60 },
  seen: 0,
  price: Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, v[1]])),
  path: freshPath(), // her way through the math map
  tasks: [], // extra lessons from before the daily quest, kept until a parent has read what became of them
  habits: HABITS.map(([name, ic, pts], i) => ({ id: i + 2, name, ic, pts, n: 0 })),
  paid: [],
  nid: 20,
  levels: { [BASIC]: 1 },
  met: [], // puzzles she has seen the worked example of
  pets: ['moko'],
  cur: 'moko',
  friend: 'kumo',
  picked: false,
  trail: 0,
  last: 0,
  lost: 0,
  quilt: true,
  stampedDay: 0,
  day: 0,
  shift: 0,
  pin: '',
  money: 'gold',
  ownMoney: null,
  batch: null,
  stall: null,
  sells: 0,
  sell: 1,
  good: 0,
  ask: 'auto',
  mkt: 'day',
  stickers: [], // from the play market
  ...mendTickets(), // tickets for it, and `playing`: what she paid for and hasn't sold yet
  rest: 0,
  turn: freshTurn(), // the minutes a parent gave her
});
const num = Number.isFinite,
  isId = (id) => typeof id === 'string' && /^[a-z0-9-]{1,60}$/.test(id);
/* Take only what looks right from storage; anything odd falls back to a fresh value. */
export const mend = (o) => {
  const b = fresh();
  if (!o || typeof o !== 'object') return b;
  b.picked = true; // saves from before parents could choose already have their pet
  for (const k of [
    'pts',
    'seen',
    'nid',
    'trail',
    'last',
    'lost',
    'day',
    'stampedDay',
    'shift',
    'sells',
    'sell',
    'good',
    'rest',
  ])
    if (num(o[k]) && o[k] >= 0) b[k] = Math.floor(o[k]);
  for (const g of ['stock', 'price', 'need'])
    for (const k in b[g]) if (num(o[g]?.[k]) && o[g][k] >= 0) b[g][k] = o[g][k];
  if (Array.isArray(o.own)) b.own = [...new Set(o.own)].filter((k) => slotOf(k));
  if (o.wear && typeof o.wear === 'object')
    for (const s of ['head', 'face', 'body', 'back'])
      if (b.own.includes(o.wear[s]) && slotOf(o.wear[s]) === s) b.wear[s] = o.wear[s];
  if (o.room === 'plain' || b.own.includes(o.room)) b.room = o.room;
  if (o.goal === null || (ITEMS[o.goal] && !ITEMS[o.goal][3]) || Object.hasOwn(DECOR, o.goal))
    b.goal = o.goal;
  b.decor = mendDecor(o.decor, b.own);
  if (Array.isArray(o.tasks))
    b.tasks = o.tasks
      .filter(
        (t) => t && isId(t.pack) && [t.id, t.lv, t.n, t.pts].every(num) && (!getPack(t.pack) || canPlay(t)),
      )
      .map((t) => ({
        id: t.id,
        pack: t.pack,
        lv: t.lv,
        n: clamp(t.n, 1, 20),
        pts: clamp(t.pts, 1, 50),
        rep: !!t.rep,
        done: !!t.done,
        i: t.i | 0,
        stars: t.stars | 0,
      }));
  if (Array.isArray(o.habits))
    b.habits = o.habits
      .filter((h) => h && ICON[h.ic] && [h.id, h.pts, h.n].every(num))
      .map((h) => ({
        id: h.id,
        name: String(h.name).slice(0, 30),
        ic: h.ic,
        pts: clamp(h.pts, 1, 50),
        n: h.n,
      }));
  if (Array.isArray(o.paid))
    b.paid = o.paid
      .filter((p) => p && num(p.pts))
      .map((p) => ({
        why: String(p.why).slice(0, 40),
        pts: clamp(p.pts, 1, 99),
        ic: ICON[p.ic] ? p.ic : 'star',
        id: p.id,
      }));
  const pets = Array.isArray(o.pets) ? KINDS.filter((k) => o.pets.includes(k)) : [];
  if (pets.length) b.pets = pets;
  b.cur = b.pets.includes(o.cur) ? o.cur : b.pets[0];
  if (KINDS.includes(o.friend)) b.friend = o.friend;
  // Levels and lessons of a pack that isn't on this phone are kept, ready for when it is.
  for (const [id, lv] of Object.entries(o.levels || {}))
    if (isId(id) && Number.isInteger(lv)) b.levels[id] = clamp(lv, 1, getPack(id)?.levels.length ?? 20);
  if (Array.isArray(o.met)) b.met = [...new Set(o.met.filter(isId))].slice(0, 200);
  b.path = mendPath(o.path);
  if (!Array.isArray(o.path?.picks)) b.path.picks = picksFrom(b.tasks);
  b.turn = mendTurn(o.turn);
  Object.assign(b, mendTickets(o));
  b.sell = clamp(b.sell, 1, 3);
  if (['auto', 'on', 'off'].includes(o.ask)) b.ask = o.ask;
  if (['day', 'after', 'off'].includes(o.mkt)) b.mkt = o.mkt;
  if (Array.isArray(o.stickers)) b.stickers = STICKERS.filter((k) => o.stickers.includes(k));
  const q = o.batch,
    z = o.stall;
  if (q && Object.hasOwn(COOK, q.r) && num(q.n))
    b.batch = { r: q.r, n: clamp(q.n | 0, 0, BATCH), cooked: !!q.cooked };
  if (
    z &&
    Object.hasOwn(COOK, z.r) &&
    ['day', 'served', 'got', 'sold', 'price'].every((k) => num(z[k]) && z[k] >= 0)
  )
    b.stall = {
      r: z.r,
      day: z.day,
      served: z.served | 0,
      got: z.got,
      sold: z.sold,
      price: clamp(z.price, 1, 30),
      done: !!z.done,
    };
  b.trail = Math.min(6, b.trail);
  for (const k of ['quilt', 'picked']) if (typeof o[k] === 'boolean') b[k] = o[k];
  if (/^\d{4}$/.test(o.pin)) b.pin = o.pin;
  const own = Money.check(o.ownMoney);
  if (typeof own === 'object') b.ownMoney = own;
  if (Money.SETS[o.money] || (o.money === 'own' && b.ownMoney)) b.money = o.money;
  return b;
};
/* The first version kept hearts and stars. Friends, clothes and savings move over. */

/** Run every step between the save's version and this one. */
export const upgrade = (save, steps = STEPS, target = SAVE_VERSION) => {
  let o = save;
  for (let v = Number.isInteger(o.v) ? o.v : 1; v < target; v++) o = { ...steps[v](o), v: v + 1 };
  return o;
};
export const isNewer = (save) => Number.isInteger(save?.v) && save.v > SAVE_VERSION;
/** Read a parsed save of any age. Returns null when it isn't a save at all, so it is never mistaken for an empty one. */
export const read = (save) =>
  save && typeof save === 'object' && Number.isFinite(save.pts) ? mend(upgrade(save)) : null;
