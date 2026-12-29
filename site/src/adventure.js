/* The math map as she sees it: the lands, the doors inside a cave, and the treasure at the end of a room.
   Only pictures and buttons. What is open and what is next comes from journey.js. */
import { esc } from './dom.js';
import { getPack } from './exercises.js';
import {
  LANDS,
  canPlayRoom,
  doneIn,
  isFinished,
  isGate,
  isOpen,
  landOf,
  nextRoom,
  roomsOf,
  starsOf,
} from './journey.js';
import { stopName } from './setup.js';

const SIGN = {
  'puzzle-1a-count': '1 2 3',
  'puzzle-1a-shapes': '○ △',
  'puzzle-1a-compare': '●●&gt;●',
  'puzzle-1b-add': '2+1',
  'puzzle-1b-take': '3−1',
  'puzzle-1b-sort': '○○△',
  'puzzle-1c-add': '+ −',
  'puzzle-1c-compare': '&lt; &gt;',
  'puzzle-1c-patterns': '2 4 6',
  'puzzle-1d-measure': '3:00',
  'puzzle-1d-numbers': '100',
  'puzzle-1d-solve': '? ?',
  'puzzle-2a-add': '12+9',
  'puzzle-2a-compare': '0–9',
  'puzzle-2a-places': '1 10',
  'puzzle-2b-take': '32−8',
  'puzzle-2b-expressions': '□+2',
  'puzzle-2b-solve': '?!',
};
const LOCK =
  '<svg viewBox="0 0 30 34" aria-hidden="true"><path d="M8 15v-5a7 7 0 0 1 14 0v5" fill="none" stroke="#fff" stroke-width="4"/><rect x="3" y="14" width="24" height="18" rx="5" fill="#fff"/></svg>';
const GATE =
  '<svg viewBox="0 0 96 84" aria-hidden="true"><path d="M12 84V40a36 36 0 0 1 72 0v44z" fill="#0003"/><path d="M48 14v70M26 32v52M70 32v52M14 56h68" stroke="#ffd97a" stroke-width="6"/><path d="m48 30 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#fff0d2"/></svg>';
const star = (on) =>
  `<svg viewBox="0 0 32 32" class="${on ? 'on' : ''}" aria-hidden="true"><path d="m16 2 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"/></svg>`;
export const starRow = (n) =>
  `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map((i) => star(i <= n)).join('')}</span>`;

/* What stands beside the path in each land, drawn on 390 by 700. */
const tree = (x, y, r) =>
  `<path d="M${x - 6} ${y}h12v${r + 34}h-12z" fill="#8a5a3a"/><circle cx="${x}" cy="${y}" r="${r}" fill="#a9d68c"/><circle cx="${x - 14}" cy="${y - 8}" r="6" fill="#d9263f"/><circle cx="${x + 12}" cy="${y + 12}" r="6" fill="#d9263f"/>`;
const crystal = (x, y, w, h) =>
  `<path d="M${x - w} ${y}L${x} ${y - h}L${x + w} ${y}z" fill="#8cc3d6"/><path d="M${x} ${y - h}l${w / 3} ${h}h-${w / 1.5}z" fill="#e9f7fb"/>`;
const dial = (x, y) =>
  `<circle cx="${x}" cy="${y}" r="24" fill="#fff6e0" stroke="#c98f45" stroke-width="6"/><path d="M${x} ${y - 14}v14l10 6" fill="none" stroke="#c98f45" stroke-width="5"/>`;
const tower = (x, y, h) =>
  `<path d="M${x} ${y}v-${h}h12v12h12v-12h12v12h12v-12h12v12h12v-12h12v${h}z" fill="#54397a"/><rect x="${x + 36}" y="${y - h + 34}" width="12" height="20" rx="6" fill="#ffd97a"/>`;
const flower = (x, y, r, colour) =>
  `<path d="M${x} ${y}v${r * 3}" stroke="#6fae58" stroke-width="6"/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="${x}" cy="${y - r}" r="${r * 0.7}" fill="${colour}" transform="rotate(${a} ${x} ${y})"/>`).join('')}<circle cx="${x}" cy="${y}" r="${r * 0.6}" fill="#ffd34d"/>`;
const shell = (x, y, r) =>
  `<path d="M${x} ${y + r}L${x - r} ${y - r / 4}a${r} ${r} 0 0 1 ${r * 2} 0z" fill="#ff9d8a"/><path d="M${x} ${y + r}V${y - r}M${x} ${y + r}l${-r / 2}-${r * 1.8}M${x} ${y + r}l${r / 2}-${r * 1.8}" stroke="#fff" stroke-width="3"/>`;
const SCENE = {
  meadow:
    '<circle cx="40" cy="40" r="46" fill="#ffd34d"/>' +
    flower(350, 170, 22, '#f58aa6') +
    flower(30, 320, 24, '#9b8ae0') +
    flower(352, 480, 26, '#ff9d5c') +
    flower(40, 600, 20, '#f58aa6'),
  beach:
    '<path d="M390 0c-60 90 20 170-30 260s50 180 0 260 10 120-20 180h50z" fill="#7cc7e8"/>' +
    shell(30, 330, 26) +
    shell(52, 590, 20) +
    shell(330, 150, 18),
  woods: tree(346, 190, 42) + tree(24, 330, 46) + tree(350, 520, 48) + tree(30, 610, 30),
  canyon:
    '<path d="M390 120 300 260h90zM0 270l84 160H0zM390 420 290 610h100z" fill="#e5b873"/>' +
    dial(350, 160) +
    dial(36, 590),
  mines:
    crystal(350, 230, 24, 100) +
    crystal(24, 420, 26, 120) +
    crystal(58, 420, 16, 60) +
    crystal(346, 610, 28, 120),
  castle:
    tower(330, 240, 90) +
    tower(-30, 440, 100) +
    tower(310, 700, 170) +
    '<g fill="#ffd97a"><circle cx="60" cy="90" r="4"/><circle cx="215" cy="150" r="4"/><circle cx="185" cy="350" r="3"/><circle cx="50" cy="560" r="4"/></g>',
};
const ROAD = 'M195 0v50c0 60-100 40-100 110 0 80 200 50 200 140s-190 60-190 140c0 70 90 60 90 130v130';

const stopButton = (path, stop, face) => {
  const open = isOpen(path, stop);
  const here = stop === path.at;
  const name = stopName(stop);
  const done = doneIn(path, stop);
  const all = roomsOf(path, stop).length;
  const state = !open ? 'locked' : done === all ? 'done' : `${done} of ${all} rooms`;
  const note = isGate(stop) ? (done ? 'Done!' : 'A big mix') : done === all ? 'Done!' : `${done} of ${all}`;
  const sign = open ? (isGate(stop) ? GATE : SIGN[stop]) : LOCK;
  return `<div class="stop ${here ? 'here' : ''} ${isGate(stop) ? 'gate' : ''}">${here ? `<img class="face" src="${face}" alt="">` : ''}<button data-a="cave:${stop}" class="${open ? '' : 'shut'}" aria-label="${esc(name)}, ${state}">${sign}</button><p><b>${esc(name)}</b>${note}</p></div>`;
};
export const mapView = (path, face) =>
  LANDS.map(
    (land) =>
      `<section class="land ${land.id}"><svg viewBox="0 0 390 700" preserveAspectRatio="none" aria-hidden="true">${SCENE[land.id]}<path class="road" d="${ROAD}"/></svg><h2>${land.name}<small>Level ${land.stage}</small></h2>${land.stops.map((stop) => stopButton(path, stop, face)).join('')}</section>`,
  ).join('') + (isFinished(path) ? '<p class="mapend">You finished the whole map!</p>' : '');

export const caveView = (path, stop, face) => {
  const next = nextRoom(path, stop);
  const rooms = roomsOf(path, stop);
  const doors = rooms.map((room, i) => {
    const stars = starsOf(path, stop, room);
    const open = canPlayRoom(path, stop, room);
    const what = room ? getPack(stop).levels[room - 1].name : 'A mix of everything';
    return `<div class="door ${room === next ? 'next' : ''}"><button data-a="room:${stop}:${room}" ${open ? '' : 'disabled'} aria-label="Room ${i + 1}, ${esc(what)}${open ? '' : ', locked'}">${open ? i + 1 : LOCK}</button>${starRow(stars)}${room === next ? `<img class="face" src="${face}" alt="">` : ''}</div>`;
  });
  const title = stopName(stop);
  return `<div class="cave ${landOf(stop).id}"><div class="caveTop"><button class="pill" data-a="map">Map</button><h1>${esc(title)}</h1></div><div class="doors ${rooms.length === 1 ? 'one' : ''}">${doors.join('')}</div><p>${next === undefined ? 'All done! Play any room again.' : rooms.length === 1 ? 'One big room to finish.' : 'Finish a room to open the next door.'}</p></div>`;
};

/* The stone wall behind the pet while she is in a room. */
const STONE = {
  meadow: ['#7fae4e', '#6a973d', '#557c30'],
  beach: ['#c99a5b', '#b38549', '#98703b'],
  woods: ['#4d7a55', '#3b6344', '#2f5037'],
  canyon: ['#a06a3a', '#83532a', '#6a4220'],
  mines: ['#3d7b96', '#2c6079', '#214c61'],
  castle: ['#6b4f93', '#553c7a', '#432e62'],
};
export const caveWall = (stop) => {
  const [wall, block, floor] = STONE[landOf(stop).id];
  const row = (y, shift) =>
    [0, 1, 2, 3].map(
      (i) => `<rect x="${i * 130 - shift}" y="${y}" width="118" height="62" rx="16" fill="${block}"/>`,
    );
  const torch = (x) =>
    `<circle cx="${x}" cy="196" r="52" fill="#ffcf4d" opacity=".18"/><path d="M${x - 9} 214h18l-5 56h-8z" fill="#c98f45"/><path d="M${x} 168c10 12 14 18 14 28a14 14 0 0 1-28 0c0-10 4-16 14-28z" fill="#ffa62b"/>`;
  return `<svg viewBox="0 0 390 760" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0h390v760H0z" fill="${wall}"/>${[0, 1, 2, 3].flatMap((i) => row(i * 74 - 8, i % 2 ? 65 : 0)).join('')}${torch(44)}${torch(346)}<path d="M0 290h390v470H0z" fill="${floor}"/><ellipse cx="195" cy="372" rx="168" ry="38" fill="${block}"/></svg>`;
};

const CHEST = (open) =>
  `<svg viewBox="0 0 250 206" aria-hidden="true">${
    open
      ? '<path d="M35 70 55 14h140l20 56z" fill="#a8652f"/><g fill="#f2b53a" stroke="#d9921a" stroke-width="4"><circle cx="80" cy="84" r="18"/><circle cx="116" cy="72" r="18"/><circle cx="154" cy="78" r="18"/><circle cx="182" cy="90" r="16"/></g>'
      : '<path d="M25 96V72c0-36 35-48 100-48s100 12 100 48v24z" fill="#c67c3c"/><path d="M112 24h26v72h-26z" fill="#f2b53a"/>'
  }<rect x="25" y="94" width="200" height="104" rx="12" fill="#a8652f"/><path d="M25 94h200v16H25z" fill="#f2b53a"/><rect x="106" y="94" width="38" height="46" rx="8" fill="#ffd97a"/><path d="M125 108a6 6 0 0 1 3 11v11h-6v-11a6 6 0 0 1 3-11z" fill="#4a2030"/></svg>`;
export const shutChest = (stars) =>
  `<div class="treasure"><h1>You lit them all!</h1>${starRow(stars)}<button data-a="chest" aria-label="Open the treasure chest">${CHEST(false)}</button><h2>Tap the chest</h2></div>`;
export const openChest = (stars, prize, news) =>
  `<div class="treasure"><h1>Treasure!</h1>${starRow(stars)}${CHEST(true)}<h2>${prize}</h2>${news ? `<p>${news}</p>` : ''}</div>`;
