/* Everything she can put in her playroom, what it costs, and where it stands. No screens and no 3D here:
   how each toy looks and plays is in world/toys.js, wallpapers and floors are in world/papers.js. */

/* Prices are set in math, not coins: `rooms` is how many new rooms on the map a thing is worth. A room is 5 puzzles
   and pays 6 to 10 coins, so 8 on average. A parent can make everything here cheaper or dearer at once. */
export const ROOM_COINS = 8;
export const COSTS = { low: 0.6, normal: 1, high: 1.5 };
/* From `rooms` up, a thing belongs on this shelf of the shop. */
export const SHELVES = [
  { id: 'little', name: 'Little things', from: 0 },
  { id: 'medium', name: 'Bigger things', from: 3 },
  { id: 'big', name: 'Big things', from: 10 },
  { id: 'dream', name: 'Dream things', from: 30 },
];

const toy = (name, rooms, more) => ({ name, rooms, spot: 'floor', ...more });
export const DECOR = {
  ball: toy('Bouncy ball', 1),
  cushion: toy('Cushion', 1),
  flowerpot: toy('Flower pot', 1.5),
  pinwheel: toy('Pinwheel', 1.5),
  blocks: toy('Blocks', 2),
  balloons: toy('Balloons', 2),
  chimes: toy('Star chimes', 2, { spot: 'wall' }),

  lamp: toy('Moon lamp', 4),
  lights: toy('Fairy lights', 4, { spot: 'wall' }),
  jack: toy('Surprise box', 4),
  dominoes: toy('Rainbow dominoes', 4.5, { magic: true }),
  bush: toy('Berry bush', 4.5),
  xylophone: toy('Xylophone', 5),
  butterflies: toy('Butterflies', 5, { spot: 'wall', magic: true }),
  bubbler: toy('Bubble machine', 5),
  fishbowl: toy('Fish bowl', 5.5),
  clock: toy('Cuckoo clock', 5.5, { spot: 'wall' }),
  tent: toy('Tent', 6),
  drums: toy('Drums', 6),
  rocker: toy('Rocking unicorn', 6.5, { magic: true }),

  cloud: toy('Weather cloud', 12, { spot: 'wall', magic: true }),
  hoop: toy('Star hoop', 12, { spot: 'wall' }),
  trampoline: toy('Trampoline', 12),
  swing: toy('Swing', 13),
  mushroom: toy('Mushroom house', 14),
  projector: toy('Star projector', 14),
  slide: toy('Rainbow slide', 15, { magic: true }),
  piano: toy('Piano', 16),
  train: toy('Train', 18),

  fountain: toy('Rainbow fountain', 35, { magic: true }),
  carousel: toy('Unicorn carousel', 38, { magic: true }),
  rocket: toy('Rocket', 40),
  castle: toy('Castle bed', 45, { magic: true }),
  bigunicorn: toy('Rainbow unicorn', 45, { prize: true }), // behind a super boss, see boss.js

  garden: { name: 'Garden', rooms: 10, spot: 'place' },
  sky: { name: 'Cloud land', rooms: 35, spot: 'place', magic: true },

  dots: { name: 'Mint dots', rooms: 3, spot: 'paper' },
  gingham: { name: 'Picnic', rooms: 3, spot: 'paper' },
  hearts: { name: 'Hearts', rooms: 4, spot: 'paper' },
  berries: { name: 'Strawberries', rooms: 4, spot: 'paper' },
  daisies: { name: 'Daisies', rooms: 4, spot: 'paper' },
  clouds: { name: 'Clouds', rooms: 4, spot: 'paper' },
  sea: { name: 'Under the sea', rooms: 5, spot: 'paper' },
  rainbows: { name: 'Rainbows', rooms: 6, spot: 'paper', magic: true },

  wood: { name: 'Wood', rooms: 2, spot: 'carpet' },
  checks: { name: 'Pink checks', rooms: 2, spot: 'carpet' },
  grass: { name: 'Grass', rooms: 2.5, spot: 'carpet' },
  starry: { name: 'Star carpet', rooms: 3, spot: 'carpet' },
  waves: { name: 'Water', rooms: 3, spot: 'carpet' },
  rainbow: { name: 'Rainbow floor', rooms: 4, spot: 'carpet', magic: true },
};
/* Rooms for the Home screen that also work as wallpaper in the playroom. */
export const HOME_PAPERS = ['stars', 'unicorn'];
export const PLACES = { play: 'Playroom', garden: 'Garden', sky: 'Cloud land' };
/* f stands on the floor, w hangs on the wall. The places on screen are in world/room.js. */
export const SLOTS = {
  floor: ['f0', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6'],
  wall: ['w0', 'w1', 'w2'],
};
/* Everyone starts with something to play with. */
const STARTER = 'ball';

/* A prize is won, never sold. Its `rooms` only tell how much it is worth. */
export const isForSale = (key) => !DECOR[key].prize;
export const isToy = (key) => Object.hasOwn(SLOTS, DECOR[key]?.spot);
export const costOfDecor = (key, cost) =>
  Math.max(1, Math.round(DECOR[key].rooms * ROOM_COINS * COSTS[cost]));
export const shelfOf = (key) => SHELVES.findLast((shelf) => DECOR[key].rooms >= shelf.from).id;

export const freshDecor = () => ({
  own: [STARTER],
  at: { play: { f3: STARTER }, garden: {}, sky: {} }, // which toy stands on which slot of each place
  paper: 'plain',
  carpet: 'plain',
  cost: 'normal',
});
export const hasPlace = (decor, place) => place === 'play' || decor.own.includes(place);
const hasPaper = (decor, key, homeRooms) =>
  key === 'plain' || decor.own.includes(key) || (HOME_PAPERS.includes(key) && homeRooms.includes(key));

/** Take only what looks right from a save. Things this version doesn't know are kept, but not shown. */
export const mendDecor = (saved, homeRooms) => {
  const decor = freshDecor();
  if (!saved || typeof saved !== 'object') return decor;
  if (Array.isArray(saved.own))
    decor.own = [
      ...new Set([STARTER, ...saved.own.filter((k) => typeof k === 'string' && /^[a-z0-9-]{1,30}$/.test(k))]),
    ].slice(0, 300);
  const placed = new Set();
  for (const place in PLACES) {
    decor.at[place] = {};
    if (!hasPlace(decor, place)) continue;
    for (const [slot, key] of Object.entries(saved.at?.[place] || {})) {
      if (placed.has(key) || !decor.own.includes(key) || !isToy(key)) continue;
      if (!SLOTS[DECOR[key].spot].includes(slot)) continue;
      placed.add(key);
      decor.at[place][slot] = key;
    }
  }
  if (typeof saved.paper === 'string' && hasPaper(decor, saved.paper, homeRooms)) decor.paper = saved.paper;
  if (decor.own.includes(saved.carpet) && DECOR[saved.carpet]?.spot === 'carpet') decor.carpet = saved.carpet;
  if (Object.hasOwn(COSTS, saved.cost)) decor.cost = saved.cost;
  return decor;
};

/** Where a toy stands, as [place, slot], or undefined when it is in the toy bag. */
export const whereIs = (decor, key) =>
  Object.entries(decor.at)
    .flatMap(([place, slots]) => Object.entries(slots).map(([slot, k]) => [place, slot, k]))
    .find(([, , k]) => k === key)
    ?.slice(0, 2);
export const stow = (decor, key) => {
  const spot = whereIs(decor, key);
  if (spot) delete decor.at[spot[0]][spot[1]];
};
/** Stand a toy on a slot. A toy already there swaps places with it, or goes into the bag. */
export const placeAt = (decor, key, place, slot) => {
  if (!decor.own.includes(key) || !isToy(key) || !hasPlace(decor, place)) return false;
  if (!SLOTS[DECOR[key].spot].includes(slot)) return false;
  const from = whereIs(decor, key);
  const other = decor.at[place][slot];
  if (other === key) return true;
  stow(decor, key);
  if (other && from) decor.at[from[0]][from[1]] = other;
  decor.at[place][slot] = key;
  return true;
};
/** Stand a toy on the first free slot of a place. Returns false when there is no room. */
export const placeAnywhere = (decor, key, place) => {
  const free = SLOTS[DECOR[key].spot].find((slot) => !decor.at[place][slot]);
  return !!free && placeAt(decor, key, place, free);
};
/** Her toys that stand nowhere. */
export const inBag = (decor) => decor.own.filter((key) => isToy(key) && !whereIs(decor, key));
