/* The math map as she sees it: the lands, the doors inside a cave, and the treasure at the end of a room.
   Only pictures and buttons. What is open and what is next comes from journey.js. */
import { ICON, inside } from './art.js';
import { bossOf } from './boss.js';
import { esc } from './dom.js';
import { getPack } from './exercises.js';
import {
  LANDS,
  canPlayRoom,
  doneIn,
  doorsOf,
  isFinished,
  isGate,
  isOpen,
  isPractice,
  landOf,
  nextRoom,
  roomsOf,
  starsOf,
  taughtIn,
} from './journey.js';
import { stopName } from './setup.js';

/* Shapes are drawn, because every phone has its own size for the letters that look like them. */
const drawn = (width, shapes) =>
  `<svg class="sign" viewBox="0 0 ${width} 24" style="width:${width}px" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${shapes}</svg>`;
const ring = (x) => `<circle cx="${x}" cy="12" r="9"/>`;
const dot = (x) => `<circle cx="${x}" cy="12" r="7" fill="#fff" stroke="none"/>`;
const triangle = (x) => `<path d="M${x} 3l10 18h-20z"/>`;
/* A small cross-number: three lines across, three down. */
const CROSSING = drawn(
  40,
  [0, 1, 2]
    .flatMap((y) => [0, 1, 2, 3, 4].filter((x) => y !== 1 || x % 2 === 0).map((x) => [x, y]))
    .map(([x, y]) => `<path d="M${x * 8 + 1} ${y * 8 + 1}h6v6h-6z" fill="#fff" stroke="none"/>`)
    .join(''),
);
/* An open book with lines to read. */
const BOOK = drawn(38, '<path d="M19 5C14 1 8 2 3 3v17c5-1 11-2 16 2 5-4 11-3 16-2V3c-5-1-11-2-16 2zv17"/>');
const SIGN = {
  'puzzle-1a-count': '1 2 3',
  'puzzle-1a-shapes': drawn(54, ring(12) + triangle(40)),
  'puzzle-1a-compare': drawn(70, dot(8) + dot(25) + '<path d="m38 6 9 6-9 6"/>' + dot(62)),
  'puzzle-1b-add': '2+1',
  'puzzle-1b-take': '3−1',
  'puzzle-1b-sort': drawn(76, ring(11) + ring(36) + triangle(63)),
  'puzzle-1c-add': '+ −',
  'puzzle-1c-compare': '&lt; &gt;',
  'puzzle-1c-patterns': '2 4 6',
  'puzzle-1d-measure': '3:00',
  'puzzle-1d-numbers': '100',
  'puzzle-1d-solve': '? ?',
  'puzzle-2a-add': '12+9',
  'puzzle-2a-compare': '0–9',
  'puzzle-2a-places': '1 10',
  'puzzle-2a-cross': CROSSING,
  'puzzle-2a-story': BOOK,
  'puzzle-2b-take': '32−8',
  'puzzle-2b-expressions': '□+2',
  'puzzle-2b-solve': '?!',
};
const LOCK =
  '<svg viewBox="0 0 30 34" aria-hidden="true"><path d="M8 15v-5a7 7 0 0 1 14 0v5" fill="none" stroke="#fff" stroke-width="4"/><rect x="3" y="14" width="24" height="18" rx="5" fill="#fff"/></svg>';
const GATE =
  '<svg viewBox="0 0 96 84" aria-hidden="true"><path d="M12 84V40a36 36 0 0 1 72 0v44z" fill="#0003"/><path d="M48 14v70M26 32v52M70 32v52M14 56h68" stroke="#ffd97a" stroke-width="6"/><path d="m48 30 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#fff0d2"/></svg>';
const star = (on) => (on ? ICON.star.replace('class="p"', 'class="on"') : ICON.star);
export const starRow = (n) =>
  `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map((i) => star(i <= n)).join('')}</span>`;

/* What stands beside the path in each land, drawn on 390 by 700. `x` is its middle and `y` its foot. */
const stand = (name, x, y, size) =>
  `<ellipse cx="${x}" cy="${y}" rx="${size * 0.32}" ry="${size * 0.07}" fill="var(--deep)" opacity=".18"/>${inside(name, x - size / 2, y - size * 0.96, size)}`;
/* Soft hills behind the path, from the top of the land to its foot. */
const hills = [
  [330, 150, 230, 90],
  [40, 330, 250, 100],
  [360, 520, 250, 110],
  [60, 720, 280, 110],
  [350, 850, 260, 110],
]
  .map(([x, y, w, h], i) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" class="hill${i % 2}"/>`)
  .join('');
const SCENE = {
  meadow:
    '<circle cx="34" cy="44" r="66" fill="#fff3a8" opacity=".6"/><circle cx="34" cy="44" r="44" fill="#ffd95c"/>' +
    stand('daisy-pink', 344, 226, 96) +
    stand('daisy-violet', 36, 380, 104) +
    stand('daisy-orange', 350, 560, 112) +
    stand('daisy-pink', 46, 660, 88),
  beach:
    '<path d="M390 0c-60 90 20 170-30 260s50 180 0 260 10 120-20 180h50z" fill="#fff" opacity=".7"/><path d="M390 0c-46 90 34 170-16 260s50 180 0 260 10 120-20 180h36z" fill="#7cc7e8"/>' +
    stand('palm', 44, 390, 140) +
    stand('shell', 48, 640, 74) +
    stand('shell', 318, 176, 62),
  woods:
    stand('tree', 336, 236, 140) +
    stand('tree', 34, 390, 150) +
    stand('tree', 346, 590, 156) +
    stand('tree', 38, 664, 112),
  canyon:
    stand('mesa', 340, 236, 140) +
    stand('mesa', 36, 400, 150) +
    stand('dial', 338, 540, 84) +
    stand('mesa', 40, 660, 110),
  mines:
    stand('crystal', 38, 400, 140) +
    stand('crystal', 344, 580, 150) +
    stand('crystal', 42, 660, 120) +
    stand('crystal', 346, 800, 104) +
    stand('crystal', 52, 930, 110),
  castle:
    '<g fill="#ffe9a0"><circle cx="60" cy="90" r="4"/><circle cx="215" cy="150" r="4"/><circle cx="185" cy="350" r="3"/><circle cx="50" cy="470" r="4"/><circle cx="300" cy="60" r="3"/><circle cx="240" cy="470" r="3"/></g>' +
    stand('tower', 344, 240, 160) +
    stand('tower', 36, 410, 170) +
    stand('tower', 344, 640, 200),
};
/* The road past four stops, five and six. */
const ROADS = {
  4: 'M195 0v50c0 60-100 40-100 110 0 80 200 50 200 140s-190 60-190 140c0 70 90 60 90 130v130',
  5: 'M195 0v50c0 60-100 40-100 110 0 80 200 50 200 140s-190 60-190 140 190 60 190 140c0 70-100 60-100 130v130',
  6: 'M195 0v50c0 60-100 40-100 110 0 80 200 50 200 140s-190 60-190 140 190 60 190 140-190 60-190 140c0 70 90 60 90 130v130',
};
const HEIGHTS = { 4: 700, 5: 840, 6: 980 };

/* The present on the room, and on the cave, of the daily quest. */
const PRESENT = `<span class="present">${ICON.gift}</span>`;
const stopButton = (path, stop, face, quest) => {
  const open = isOpen(path, stop);
  const here = stop === path.at;
  const name = stopName(stop);
  const done = doneIn(path, stop);
  const all = roomsOf(path, stop).length;
  const state = !open ? 'locked' : done === all ? 'done' : `${done} of ${all} rooms`;
  const note = isGate(stop) ? (done ? 'Done!' : 'A big mix') : done === all ? 'Done!' : `${done} of ${all}`;
  const sign = open ? (isGate(stop) ? GATE : SIGN[stop]) : LOCK;
  return `<div class="stop ${here ? 'here' : ''} ${isGate(stop) ? 'gate' : ''}">${here ? `<img class="face" src="${face}" alt="">` : ''}<button data-a="cave:${stop}" class="${open ? '' : 'shut'}" aria-label="${esc(name)}, ${state}${quest?.stop === stop ? ', daily quest' : ''}">${sign}</button>${quest?.stop === stop ? PRESENT : ''}<p><b>${esc(name)}</b>${note}</p></div>`;
};
/** Its locks: open, ready for the key she has, or still waiting for one. */
export const bossLocks = ({ locks, keys, open }) =>
  `<span class="locks">${Array.from({ length: locks }, (_, i) => (i < open ? `<i class="open">${ICON.check}</i>` : i < keys ? `<i class="key">${ICON.key}</i>` : `<i>${KEYHOLE}</i>`)).join('')}</span>`;
const KEYHOLE =
  '<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M10 3a6 6 0 0 0-3 11l-2 7h10l-2-7a6 6 0 0 0-3-11z"/></svg>';
const bossButton = (path, land) => {
  const boss = bossOf(path, land.id);
  if (!boss) return '';
  const { won, open, locks, keys } = boss;
  return `<button class="boss ${won ? 'won' : ''} ${keys > open ? 'ready' : ''}" data-a="boss:${land.id}" aria-label="Super boss, ${open} of ${locks} locks open">${ICON[boss.prize]}${bossLocks(boss)}<b>Super boss</b></button>`;
};
export const mapView = (path, face, quest) =>
  LANDS.map((land) => {
    const many = land.stops.length;
    const [road, height] = [ROADS[many], HEIGHTS[many]];
    return `<section class="land ${land.id} ${many > 4 ? 'long' : ''} ${many > 5 ? 'longer' : ''}"><svg viewBox="0 0 390 ${height}" preserveAspectRatio="none" aria-hidden="true">${hills}<path class="road under" d="${road}"/><path class="road" d="${road}"/>${SCENE[land.id]}</svg><h2>${land.name}<small>Level ${land.stage}</small></h2>${bossButton(path, land)}${land.stops.map((stop) => stopButton(path, stop, face, quest)).join('')}</section>`;
  }).join('') + (isFinished(path) ? '<p class="mapend">You finished the whole map!</p>' : '');

export const caveView = (path, stop, face, quest) => {
  const next = nextRoom(path, stop);
  const rooms = doorsOf(path, stop);
  const doors = rooms.map((room) => {
    const stars = starsOf(path, stop, room);
    const open = canPlayRoom(path, stop, room);
    const again = isPractice(room);
    const number = taughtIn(room) || 1;
    const what = room ? getPack(stop).levels[number - 1].name : 'A mix of everything';
    const isQuest = quest?.stop === stop && quest.room === room;
    const label = `${again ? 'Practice for room' : 'Room'} ${number}, ${what}${open ? '' : ', locked'}${isQuest ? ', daily quest' : ''}`;
    return `<div class="door ${room === next ? 'next' : ''} ${again ? 'again' : ''}"><button data-a="room:${stop}:${room}" ${open ? '' : 'disabled'} aria-label="${esc(label)}">${open ? `<span>${number}${again ? '+' : ''}</span>` : LOCK}</button>${isQuest ? PRESENT : ''}${starRow(stars)}${room === next ? `<img class="face" src="${face}" alt="">` : ''}</div>`;
  });
  const title = stopName(stop);
  return `<div class="cave ${landOf(stop).id}"><div class="caveTop"><button class="pill" data-a="map">Map</button><h1>${esc(title)}</h1></div><div class="doors ${rooms.length === 1 ? 'one' : ''}">${doors.join('')}</div><p>${next === undefined ? 'All done! Play any room again.' : rooms.length === 1 ? 'One big room to finish.' : 'Finish a room to open the next door.'}</p></div>`;
};

/* The stone wall behind the pet while she is in a room, or with the friend of a super boss looking on. */
const STONE = {
  meadow: ['#7fae4e', '#6a973d', '#557c30'],
  beach: ['#c99a5b', '#b38549', '#98703b'],
  woods: ['#4d7a55', '#3b6344', '#2f5037'],
  canyon: ['#a06a3a', '#83532a', '#6a4220'],
  mines: ['#3d7b96', '#2c6079', '#214c61'],
  castle: ['#6b4f93', '#553c7a', '#432e62'],
};
export const caveWall = (stop, friend) => {
  const [wall, block, floor] = STONE[landOf(stop).id];
  const stone = (x, y) =>
    `<rect x="${x}" y="${y + 4}" width="118" height="62" rx="20" fill="#0003"/><rect x="${x}" y="${y}" width="118" height="62" rx="20" fill="${block}"/><rect x="${x + 10}" y="${y + 6}" width="98" height="22" rx="11" fill="#fff" opacity=".1"/>`;
  const row = (y, shift) => [0, 1, 2, 3].map((i) => stone(i * 130 - shift, y));
  const torch = (x) =>
    `<circle cx="${x}" cy="196" r="120" fill="url(#lit)"/>${inside('torch', x - 46, 158, 92)}`;
  const shade = (id, from, to) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
  return `<svg viewBox="0 0 390 760" preserveAspectRatio="none" aria-hidden="true"><defs><radialGradient id="lit"><stop offset="0" stop-color="#ffd76a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd76a" stop-opacity="0"/></radialGradient>${shade('dim', '#0005', '#0000')}${shade('ground', '#fff2', '#0004')}</defs><path d="M0 0h390v760H0z" fill="${wall}"/>${[0, 1, 2, 3].flatMap((i) => row(i * 74 - 8, i % 2 ? 65 : 0)).join('')}<path d="M0 0h390v200H0z" fill="url(#dim)"/>${torch(44)}${friend ? inside(friend, 262, 150, 124) : torch(346)}<path d="M0 290h390v470H0z" fill="${floor}"/><path d="M0 290h390v470H0z" fill="url(#ground)"/><ellipse cx="195" cy="372" rx="168" ry="38" fill="${block}"/><ellipse cx="195" cy="368" rx="150" ry="30" fill="#fff" opacity=".1"/></svg>`;
};

export const shutChest = (stars) =>
  `<div class="treasure"><h1>You lit them all!</h1>${starRow(stars)}<button data-a="chest" aria-label="Open the treasure chest">${ICON.chest}</button><h2>Tap the chest</h2></div>`;
export const openChest = (stars, prize, news) =>
  `<div class="treasure"><h1>Treasure!</h1>${starRow(stars)}${ICON['chest-open']}<h2>${prize}</h2>${news ? `<p>${news}</p>` : ''}</div>`;
