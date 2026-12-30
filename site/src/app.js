/* The app around the pet: home, math map, shop, market and the parent side. The pet itself lives in world/. */
import { caveView, caveWall, mapView, openChest, shutChest } from './adventure.js';
import { ICON } from './art.js';
import {
  DAILY,
  MATH_SHARE,
  MORE,
  endPlay,
  giveMore,
  isAsleep,
  isHungry,
  isMorning,
  minutesLeft,
  setDaily,
  spend,
} from './bedtime.js';
import {
  AISLES,
  BATCH,
  COOK,
  FOOD,
  FRIEND_GIFT,
  GIFTS,
  ITEMS,
  KINDS,
  NEIGHBOURS,
  PARTS,
  PETS,
  STICKERS,
  UNIT,
  WANTS,
  costOf,
  lower,
  nameOf,
  slotOf,
  stickerOf,
} from './catalog.js';
import { advance, dayOf, now } from './clock.js';
import {
  COSTS,
  DECOR,
  HOME_PAPERS,
  PLACES,
  ROOM_COINS,
  SHELVES,
  costOfDecor,
  hasPlace,
  inBag,
  isToy,
  placeAnywhere,
  placeAt,
  shelfOf,
  stow,
  whereIs,
} from './decor.js';
import { hourName, partOfDay, timeInWords } from './daytime.js';
import { $, clamp, esc } from './dom.js';
import { BASIC, allPacks, canPlay, getPack, levelName, stages } from './exercises.js';
import { install, isInstalled, isPhone, onInstallable } from './install.js';
import {
  PUZZLES_IN_ROOM,
  REPLAY_PAY,
  STOPS,
  besideHer,
  canPlayRoom,
  finishRoom,
  isOpen,
  landOf,
  move,
  nextRoom,
  practice,
  reached,
  roomsOf,
  startAt,
} from './journey.js';
import { Money } from './money.js';
import { RIGHT_NEEDED, REST_MS, WRONG_ALLOWED, newPuzzle, restLeft } from './puzzle.js';
import { caveBeside, journeyView, mark, newAnswers, planFor, questions, stopName } from './setup.js';
import { KEY, createStorage, fromCode, toCode } from './storage.js';
import { justUpdated, offlineReady, updateNow, updateReady } from './updates.js';
import { versionName } from './version.js';
import { paintClock } from './world/clockface.js';
import { World } from './world/index.js';

/* ---------- The save ---------- */
const storage = createStorage(window.localStorage);
const loaded = storage.load();
const S = loaded.state;
// True once another window has saved, or a backup was put back: this window's copy is then out of date.
let stale = false;
const save = () => {
  if (!stale) storage.save(S);
};
const today = () => dayOf(now(S));
let news = loaded.recovered ? 'Her last save was damaged, so an earlier copy is back' : '';
const clock = () => {
  news = advance(S, now(S)) || news;
  save();
};

/* ---------- Bits every screen uses ---------- */
const big = (k) => ICON[k].replace('class="p"', 'class="big"'),
  coins = Money.html;
let who = 'kid',
  tab = 'home',
  aisle = 'food',
  place = 'home', // what the Home tab shows: home itself, or one of PLACES
  moving = '', // while she arranges her room, what the tray shows: toys, paper or carpet
  sheet = false,
  D = null,
  B = null,
  edit = false,
  pin = '',
  first = '',
  tt = 0,
  line = '',
  C = null,
  Q = null,
  cave = null, // the cave she is looking into
  room = null, // the room she is playing
  chest = null, // treasure she hasn't put away yet
  quiz = null, // a parent's answers about her level
  resetting = false,
  updating = false,
  updateNote = ''; // what the last check for updates found
/* A lesson that moves along with her on the map. It is saved as the first pack at "the level that fits her", which is
   what lessons from before the map are, so those follow her too. */
const FOLLOW = { pack: BASIC, lv: 0 };
const follows = (t) => t.pack === BASIC && !t.lv,
  herStage = () => landOf(S.path.at).stage;
const levelIn = (pack) => Math.max(S.levels[pack] || 1, reached(S.path, pack)),
  titleOf = (t) => (follows(t) ? 'Practice' : packTitle(t)),
  packTitle = (t) => esc((t.lv ? levelName(t.pack, t.lv) : getPack(t.pack)?.title) || 'Lesson'),
  stageOf = (t) => (follows(t) ? herStage() : getPack(t.pack)?.stage);
const has = (k) => S.own.includes(k) || S.decor.own.includes(k),
  isDecor = (k) => Object.hasOwn(DECOR, k),
  titled = (k) => (isDecor(k) ? DECOR[k].name : nameOf(k)),
  priceOf = (k) => (isDecor(k) ? costOfDecor(k, S.decor.cost) : S.price[k]),
  /* Toys are drawn from the toy itself, so the shop always shows what she will get. */
  icon = (k) =>
    isDecor(k) && DECOR[k].spot !== 'place'
      ? `<img class="p" src="${World.picture(k, DECOR[k].spot)}" alt="">`
      : ICON[k],
  bigIcon = (k) => icon(k).replace('class="p"', 'class="big"'),
  pet = () => PETS[S.cur].n,
  total = () => S.paid.reduce((a, p) => a + p.pts, 0),
  stamped = () => (S.trail > 0 && S.last === today()) || S.stampedDay === today();
const toast = (m) => {
  const t = $('toast');
  t.textContent = m;
  t.hidden = false;
  t.className = sheet || $('ui').classList.contains('off') ? 'up' : '';
  clearTimeout(tt);
  tt = setTimeout(() => {
    t.hidden = true;
  }, 2600);
};
const open = (h) => {
    if (!sheet) $('toast').hidden = true;
    sheet = true;
    $('sheet').innerHTML = `<div role="dialog" aria-modal="true">${h}</div>`;
    $('sheet').hidden = false;
  },
  close = () => {
    sheet = false;
    $('sheet').hidden = true;
    $('sheet').innerHTML = '';
  };
const back = '<button class="go alt" data-a="close">Back</button>',
  mid = (...h) => `<div class="mid" style="display:grid;gap:8px">${h.join('')}</div>`,
  p = (t) => `<p style="font-weight:500">${t}</p>`;
const step = (a, v) =>
  `<div class="step"><button data-a="${a}:-1" aria-label="Less">−</button><b>${v}</b><button data-a="${a}:1" aria-label="More">+</button></div>`;

/* ---------- Home ---------- */
const WANT = {
  eat: "I'm hungry!",
  wash: 'Bath time?',
  play: "Let's play!",
  sleep: 'Nap time?',
  brush: 'I feel itchy!',
};
const need = () => {
    const [k, v] = Object.entries(S.need).sort((a, b) => a[1] - b[1])[0];
    return v < 55 ? k : null;
  },
  talk = () =>
    line ||
    (nearBed() ? 'Yawn... bedtime soon' : '') ||
    (S.stock.power ? WANT[need()] : "It's dark in here!") ||
    (stamped() ? 'I love today!' : 'Shall we explore?');
const meals = () => FOOD.reduce((a, k) => a + S.stock[k], S.stock.treat);
/* A button over a piece of furniture. The 3D side draws the furniture and puts the button there. */
const obj = (k, label, v, n) =>
  `<button class="obj" data-spot="${k}" data-a="use:${k}" aria-label="${label}, ${Math.round(v)} percent${n === null ? '' : `, ${n} left`}"><span class="tag ${v < 50 ? 'low' : ''}">${label}<u style="--v:${v}%"></u>${n === null ? '' : `<em class="${n ? '' : 'zero'}">${n}</em>`}</span></button>`;
const home = () =>
  `<button class="obj" data-spot="lamp" data-a="use:lamp" aria-label="Electricity, ${S.stock.power} days left"><span class="tag">Light<em class="${S.stock.power ? '' : 'zero'}">${S.stock.power}</em></span></button>
<button class="obj" data-spot="play" data-a="place:play" aria-label="Playroom"><span class="tag">Playroom</span></button>
${obj('brush', 'Scratch', S.need.brush, null)}${obj('fridge', 'Food', S.need.eat, meals())}${obj('chest', 'Toys', S.need.play, null)}
<button class="obj" data-spot="clock" data-a="clock" aria-label="Clock"></button>
<div id="say2">${talk()}</div>${obj('tub', 'Bath', S.need.wash, S.stock.soap + S.stock.rain)}${obj('bed', 'Nap', S.need.sleep, null)}`;
/* The clock from the wall, big, with the minutes around it and the time in words. */
let told = -1; // the minute it shows
const tellTime = () => {
  const dial = $('dial'),
    date = new Date();
  if (!dial || told === date.getMinutes()) return;
  told = date.getMinutes();
  paintClock(dial, date, { minutes: true });
  $('told').innerHTML =
    `<div class="told" aria-hidden="true"><b>${hourName(date)}</b>:<b>${String(told).padStart(2, '0')}</b></div><h1>${timeInWords(date)}</h1>${p(partOfDay(date))}`;
};
const wallClock = () => {
  World.tap();
  open(
    `${mid('<canvas id="dial" width="640" height="640" aria-hidden="true"></canvas>', '<div id="told" role="status"></div>')}${back}`,
  );
  told = -1;
  tellTime();
};
/* ---------- Playroom: the 3D room is World's, the buttons over it are here ---------- */
const PAPERS = () => ['plain', ...HOME_PAPERS.filter((k) => S.own.includes(k)), ...ownDecor('paper')],
  CARPETS = () => ['plain', ...ownDecor('carpet')],
  ownDecor = (spot) => S.decor.own.filter((k) => DECOR[k]?.spot === spot);
const tray = () => {
  const swatches = (spot, keys) =>
    keys
      .map(
        (k) =>
          `<button data-a="${spot}:${k}" aria-pressed="${S.decor[spot] === k}" aria-label="${isDecor(k) ? DECOR[k].name : k}"><img src="${World.picture(k, spot)}" alt=""></button>`,
      )
      .join('');
  const kinds = place === 'play' ? ['bag', 'paper', 'carpet'] : ['bag'];
  const bag = inBag(S.decor);
  return `<div class="traybox"><div class="kinds">${kinds.map((k) => `<button data-a="arrange:${k}" aria-pressed="${moving === k}" aria-label="${{ bag: 'Toys', paper: 'Walls', carpet: 'Floors' }[k]}">${ICON[k]}</button>`).join('')}<button class="ok" data-a="arrange" aria-label="Finished">${ICON.check}</button></div><div class="things">${
    moving === 'bag'
      ? bag
          .map((k) => `<button data-a="unpack:${k}" aria-label="${DECOR[k].name}">${icon(k)}</button>`)
          .join('') || '<p>Drag to move. Tap to put away.</p>'
      : moving === 'paper'
        ? swatches('paper', PAPERS())
        : swatches('carpet', CARPETS())
  }</div></div>`;
};
const playroom = () =>
  `<div class="places"><button data-a="place:home" aria-label="Home">${ICON.home}</button>${Object.entries(
    PLACES,
  )
    .map(([k, name]) => {
      const mine = hasPlace(S.decor, k);
      return `<button data-a="${mine ? 'place' : 'item'}:${k}" class="${mine ? '' : 'locked'}" aria-pressed="${place === k}" aria-label="${name}">${ICON[k]}${mine ? '' : coins(priceOf(k))}</button>`;
    })
    .join('')}</div><div id="tell2" role="status" hidden></div>${
    moving
      ? tray()
      : `<div class="tools"><button data-a="arrange:bag">${ICON.move}Move</button><button data-a="shop:toys">${ICON.shop}Toys</button></div>`
  }`;
const goTo = (k) => {
  if (k !== 'home' && !hasPlace(S.decor, k)) return;
  close();
  place = k;
  moving = '';
  tab = 'home';
  render();
};
/* Bring a toy out to play with, wherever there is a free spot for it. */
const bringOut = (k) => {
  const rooms = Object.keys(PLACES).filter((p) => hasPlace(S.decor, p));
  const here = [place, ...rooms].find((p) => rooms.includes(p) && placeAnywhere(S.decor, k, p));
  return here || null;
};
/* From the shop: go and see something she owns. */
const visit = (k) => {
  const { spot } = DECOR[k];
  if (spot === 'place') return goTo(k);
  if (!isToy(k)) {
    S.decor[spot] = k;
    return goTo('play');
  }
  const stands = whereIs(S.decor, k)?.[0] || bringOut(k);
  goTo(stands || (place === 'home' ? 'play' : place));
  if (stands) return;
  moving = 'bag';
  render();
  toast('Your room is full. It is in your toy bag');
};

/* Nothing is free when it runs out, but math is always open, so she can always earn more. */
const empty = (kinds, word, place) => {
  const what = kinds.reduce((a, k) => (S.price[k] < S.price[a] ? k : a));
  const can = S.pts >= S.price[what];
  return (
    mid(
      big(what),
      `<h1>No ${word} left</h1>`,
      p(can ? `You have enough ${Money.set.sign ? 'money' : 'coins'} to get some.` : 'Explore to earn some.'),
    ) +
    `<button class="go" data-a="${can ? 'shop:' + place : 'tab:desk'}">${can ? ICON.shop + 'Go to the Shop' : ICON.map + 'Go exploring'}</button>${back}`
  );
};
const wardrobe = () => {
  const mine = S.own.filter((k) => slotOf(k) !== 'room');
  return mine.length
    ? `<h2>Dress up</h2><div class="pick">${mine.map((k) => `<button data-a="wear:${k}" class="${S.wear[slotOf(k)] === k ? 'on' : ''}">${ICON[k]}${nameOf(k)}</button>`).join('')}</div>`
    : '';
};
const use = (k) => {
  World.tap();
  if (k === 'fridge')
    return meals() ? play('feed', { food: { ...S.stock } }) : open(empty(FOOD, 'food', 'food'));
  if (k === 'tub') {
    const soap = S.stock.rain ? 'rain' : S.stock.soap ? 'soap' : '';
    if (soap) return play('bath', { soap });
    return open(empty(['soap', 'rain'], 'soap', 'home'));
  }
  if (k === 'brush') return play('pet');
  if (k === 'bed') return play('sleep');
  if (k === 'chest')
    return open(
      `<h1>What shall we play?</h1><div class="pick"><button data-a="stars">${ICON.star}Star jump<small>Free</small></button><button data-a="${S.stock.bubbles ? 'bubbles' : 'item:bubbles'}">${ICON.bubbles}Bubbles<small>${S.stock.bubbles ? S.stock.bubbles + ' left' : 'At the Shop'}</small></button></div>${wardrobe()}${back}`,
    );
  open(
    S.stock.power
      ? mid(
          big('power'),
          `<h1>Light for ${S.stock.power} more ${S.stock.power === 1 ? 'day' : 'days'}</h1>`,
          p('Each day uses one.'),
        ) + `<button class="go" data-a="shop:home">${ICON.shop}Get more</button>${back}`
      : empty(['power'], 'electricity', 'home'),
  );
};
/* Hand the screen to a care game. World calls back when something is used or finished. */
const play = (k, o) => {
  close();
  if (!mayStart(k, o)) {
    C = room = null;
    render();
    return;
  }
  pretending = !!o?.pretend;
  lateMs = 0;
  $('ui').className = 'off';
  World.pause(false);
  World.play(k, o);
};
const GAIN = { bath: 'wash', play: 'play', sleep: 'sleep', pet: 'brush' };
World.on({
  bite(f) {
    if (S.stock[f] > 0) S.stock[f]--;
    S.need.eat = Math.min(100, S.need.eat + 28);
    save();
  },
  soap() {
    const k = S.stock.rain ? 'rain' : 'soap';
    if (S.stock[k] > 0) S.stock[k]--;
    C = 'soap';
    save();
  },
  played() {
    S.need.play = Math.min(100, S.need.play + 8);
    save();
  },
  moveToy(k, slot) {
    placeAt(S.decor, k, place, slot);
    render();
  },
  stowToy(k) {
    stow(S.decor, k);
    moving = 'bag';
    render();
  },
  done(k) {
    if (pretending) {
      stall.cooked = true;
      return;
    }
    const n = GAIN[k];
    if (k === 'cook' && S.batch) {
      S.batch.cooked = true;
      S.batch.n = BATCH;
    }
    if (n) S.need[n] = k === 'bath' && C !== 'soap' ? Math.min(100, S.need[n] + 35) : 100;
    if (World.mode() === 'wand' && S.stock.bubbles > 0) S.stock.bubbles--;
    C = null;
    save();
  },
  order(x) {
    if (trying) return;
    S.path.today.puzzles++;
    if (x.right) S.path.today.first++;
    // The last puzzle counts once the room is finished, so a phone that dies here asks it again.
    if (room && x.i < PUZZLES_IN_ROOM) S.path.now = { ...room, i: x.i, stars: x.stars };
    const t = S.tasks.find((t) => t.id === C);
    if (t && !t.done) {
      t.i = x.i;
      t.stars = x.stars;
    }
    if (t && !t.lv && x.lv) S.levels[t.pack] = x.lv;
    save();
  },
  met(look) {
    if (trying || S.met.includes(look)) return;
    S.met.push(look);
    save();
  },
  lesson(x) {
    if (trying) return tried();
    if (room) return treasure(x);
    const t = S.tasks.find((t) => t.id === C);
    C = null;
    tab = 'desk';
    render();
    if (!t) return;
    const extra = !t.done && x.stars >= t.n ? 2 : 0;
    const pay = t.done ? REPLAY_PAY : t.pts;
    t.done = true;
    S.pts += pay + extra;
    save();
    render();
    bump();
    open(
      mid(
        ICON.star.replace('class="p"', 'class="big"'),
        `<h1>You earned ${coins(pay)}</h1>`,
        p(extra ? `And ${coins(2)} extra: every one right the first time.` : 'You kept going to the end.'),
      ) + '<button class="go" data-a="earned">Great!</button>',
    );
  },
  sold(x) {
    if (pretending) return soldForLeaves(x);
    const z = S.stall,
      b = S.batch;
    S.pts += x.got;
    z.got += x.got;
    z.sold += x.n;
    z.served++;
    b.n = Math.max(0, b.n - x.n);
    if (x.right && ++S.good >= 4) {
      S.good = 0;
      S.sell = Math.min(3, S.sell + 1);
    }
    if (x.helped) S.good = 0;
    save();
  },
  served(x) {
    if (pretending) return;
    S.stall.served = x.served;
    save();
  },
  closed() {
    pretending ? stallEmpty() : closing();
  },
  home() {
    if (trying) return tried();
    C = room = null;
    render();
    if (pretending && stall.cooked) readyToSell();
  },
});

/* ---------- Desk ---------- */
const guest = () => (S.pets.includes(S.friend) ? KINDS.find((k) => !S.pets.includes(k)) : S.friend);
/* Each friend sends its own present. Moko has none, so it brings the one from a pet a parent moved in. */
const presentFor = (g) =>
  [FRIEND_GIFT[g], ...S.pets.map((k) => FRIEND_GIFT[k])]
    .slice(0, g === 'moko' ? undefined : 1)
    .find((k) => k && !has(k));
/* The seven days. The small one at the top of the map has no numbers and opens the big one. */
const days = (small) => {
  const g = guest();
  const mark = (n) => {
    if (n === 7) return g ? `<img src="${World.FACE[g + 0]}" alt="">` : ICON.gift;
    if (n <= S.trail) return ICON.paw;
    return n === 3 && g ? ICON.gift : small ? '' : n;
  };
  return [1, 2, 3, 4, 5, 6, 7]
    .map((n) => {
      const look = n <= S.trail ? 'ok' : n === S.trail + 1 && !stamped() ? 'now' : '';
      return `<i class="${look}">${mark(n)}</i>`;
    })
    .join('');
};
const trailButton = () =>
  `<button class="trail small" data-a="trail" aria-label="Day ${S.trail} of 7">${days(true)}</button>`;
const trail = () =>
  open(
    `${mid(`<h1>Day ${S.trail} of 7</h1>`)}<div class="trail" aria-hidden="true">${days()}</div>${mid(p(stamped() ? 'Today is done!' : 'Finish a room to add today.'))}${back}`,
  );
const face = () => World.FACE[S.cur + 1];
/* Lessons a parent added wait in the corner of the map. */
const extrasButton = () => {
  if (!S.tasks.length) return '';
  const left = S.tasks.filter((t) => !t.done && canPlay(t)).length;
  return `<button class="extras" data-a="extras" aria-label="Extra lessons, ${left} to do">${ICON.math}${left ? `<i>${left}</i>` : ''}</button>`;
};
const onMap = () => who === 'kid' && tab === 'desk' && !cave;
const desk = () => (cave ? caveView(S.path, cave, face()) : mapView(S.path, face()) + extrasButton());
const extras = () =>
  open(
    `<h1>Extra lessons</h1>${S.tasks.map((t) => `<button class="job ${t.done ? 'done' : ''}" data-a="lesson:${t.id}" ${canPlay(t) ? '' : 'disabled'}>${ICON.math}<span><b>${titleOf(t)}</b>${!canPlay(t) ? 'Not on this phone' : t.done ? 'Done! Play it again' : t.i ? `${t.n - t.i} more to do` : `${t.n} ${stageOf(t) ? `puzzles, ${esc(stageOf(t))}` : 'treats to make'}`}</span>${coins(t.done ? REPLAY_PAY : t.pts)}</button>`).join('')}${back}`,
  );
const startMath = (t, more) =>
  play('math', {
    n: t.n,
    i: t.i,
    stars: t.stars,
    lv: t.lv,
    auto: levelIn(t.pack),
    levels: follows(t) ? practice(S.path) : getPack(t.pack).levels,
    mix: follows(t) || getPack(t.pack).mix,
    aloud: getPack(follows(t) ? S.path.at : t.pack).aloud,
    met: [...S.met],
    ...more,
  });
const lesson = (id) => {
  const t = S.tasks.find((t) => t.id === id);
  if (!t || !canPlay(t)) return;
  close();
  C = id;
  startMath(t.done ? { ...t, i: 0, stars: 0 } : t, { friend: guest(), fill: S.trail / 7 });
};
/* One room of the map. Room 0 mixes everything its cave has. */
const enterRoom = (stop, number) => {
  if (!STOPS.includes(stop) || !canPlayRoom(S.path, stop, number)) return;
  close();
  const { now } = S.path;
  const halfway = now?.stop === stop && now.room === number ? now : { i: 0, stars: 0 };
  tab = 'desk';
  cave = stop;
  room = { stop, room: number };
  $('room').innerHTML = caveWall(stop);
  wall = '';
  startMath(
    { pack: stop, lv: number, n: PUZZLES_IN_ROOM, i: halfway.i, stars: halfway.stars },
    { mix: !number, cave: true },
  );
};
const NEWS = {
  ahead: 'So easy for you! A new cave is open.',
  back: "Let's warm up in another cave first.",
  passed: 'A new part of the map is open!',
};
/* The coins are hers as soon as the room is done. The chest only shows them. */
const treasure = ({ stars }) => {
  const { stop, room: number } = room;
  room = null;
  const before = S.path.at;
  const prize = finishRoom(S.path, stop, number, stars);
  if (prize.moved) cave = null;
  render();
  S.pts += prize.pay;
  save();
  chest = { ...prize, stop, number, news: S.path.at === before ? '' : NEWS[prize.moved] || '' };
  open(shutChest(prize.stars));
};
const showTreasure = () => {
  if (!chest) return;
  const { stars, pay, stop, number, news } = chest;
  const next = news ? null : nextRoom(S.path, stop);
  render();
  bump();
  World.coin();
  open(
    `${openChest(stars, `+${coins(pay)}`, news)}${asleep() ? `<button class="go" data-a="onward:home">${hungry() ? `Back to ${pet()}` : 'Good night'}</button>` : `<button class="go" data-a="${next === null || next === undefined ? 'onward' : `onward:${stop}:${next}`}">${next === null || next === undefined ? 'To the map' : 'Next room'}</button><div class="row"><button class="go alt" data-a="onward:${stop}:${number}">Play again</button><button class="go alt" data-a="onward:home">Go home</button></div>`}`,
  );
};
/* The first room of a day also moves the trail, which may bring a present to look at first. */
const onward = (stop, number) => {
  chest = null;
  close();
  if (stop === 'home') tab = 'home';
  else if (!stop) cave = null;
  if (!stamped()) cheer();
  else render();
  if (number !== undefined && !sheet && !$('ui').classList.contains('off')) enterRoom(stop, +number);
};
/* A parent tries one question of the lesson they are choosing. It earns nothing and saves nothing. */
let trying = false;
const tryOut = () => {
  trying = true;
  startMath({ ...D, n: 1, i: 0, stars: 0 }, { met: [] });
};
const tried = () => {
  trying = false;
  render();
};
/* Any math finished today is one more day on the trail, however little. */
const stamp = () => {
  if (stamped() || !(S.path.today.rooms || S.tasks.some((t) => t.done))) return false;
  S.trail++;
  S.last = S.stampedDay = today();
  S.lost = 0;
  return true;
};
const cheer = () => {
  if (!stamp()) {
    render();
    return;
  }
  const g = guest();
  if (S.trail >= 7) {
    S.trail = 0;
    S.quilt = true;
    if (g) {
      S.pets.push(g);
      S.cur = g;
      S.friend = KINDS.find((k) => !S.pets.includes(k)) || g;
      save();
      tab = 'home';
      render();
      play('meet', { kind: g });
      return;
    }
    S.pts += 30;
    render();
    open(
      mid(big('gift'), '<h1>7 days in a row!</h1>', `<h2>${coins(30)} extra</h2>`) +
        '<button class="go" data-a="close">Yay!</button>',
    );
    return;
  }
  const k = S.trail === 3 && g ? presentFor(g) : null;
  if (k) {
    S.own.push(k);
    S.wear[slotOf(k)] = k;
    render();
    open(
      mid(big(k), '<h1>Day 3 present!</h1>', `<h2>${nameOf(k)}</h2>`) +
        '<button class="go" data-a="show">Put it on</button>',
    );
    return;
  }
  if (S.trail === 5) {
    S.pts += 10;
    render();
    open(
      mid(big('gift'), '<h1>Day 5 present!</h1>', `<h2>${coins(10)}</h2>`) +
        '<button class="go" data-a="close">Yay!</button>',
    );
    return;
  }
  render();
  toast(`Day ${S.trail} on your trail!`);
};
const friends = () => {
  const g = guest();
  open(
    `<h1>Friends</h1><div class="pick">${KINDS.map((k) => {
      const own = S.pets.includes(k);
      return `<button data-a="${own ? 'pet' : 'invite'}:${k}" class="${S.cur === k ? 'on' : ''}"><img class="face" src="${World.FACE[k + (own ? 1 : 0)]}" alt="">${own ? PETS[k].n : 'Who is it?'}<small>${own ? (S.cur === k ? 'Here now' : 'Come here') : k === g ? 'Coming on day 7' : 'Invite'}</small></button>`;
    }).join('')}</div>${back}`,
  );
};

/* ---------- Shop ---------- */
const state = (k) => {
  const s = slotOf(k);
  return s === 'room' ? S.room === k : S.wear[s] === k;
};
/* One thing on a shelf. */
const ware = (k) => {
  const own = has(k),
    q = ITEMS[k]?.[3],
    isMagic = aisle === 'magic' ? 'magic' : '';
  const inUse = isDecor(k) ? (isToy(k) ? !!whereIs(S.decor, k) : S.decor[DECOR[k].spot] === k) : state(k);
  const label = isDecor(k)
    ? isToy(k)
      ? inUse
        ? 'Play'
        : 'Take it out'
      : DECOR[k].spot === 'place'
        ? 'Go there'
        : inUse
          ? 'Here now'
          : 'Use it'
    : inUse
      ? slotOf(k) === 'room'
        ? 'Here now'
        : 'Wearing'
      : slotOf(k) === 'room'
        ? 'Use it'
        : 'Put on';
  return `<button data-a="${own ? (isDecor(k) ? 'visit' : 'wear') : 'item'}:${k}" class="${own ? (inUse ? 'on' : '') : S.pts < priceOf(k) ? 'short' : ''} ${isMagic}">${icon(k)}<b>${titled(k)}</b>${own ? `<small>${label}</small>` : coins(priceOf(k))}${q ? `<small>${q}${UNIT[k] ? ' ' + UNIT[k] : ''}, ${S.stock[k]} at home</small>` : ''}</button>`;
};
/* Rows she swipes sideways, so that a lot fits on a small screen. */
const rows = (groups) =>
  groups
    .map(
      ([name, keys]) =>
        `<section><h2>${name}</h2><div class="shelf rail">${keys.map(ware).join('')}</div></section>`,
    )
    .join('');
const decorBy = (test) => Object.keys(DECOR).filter(test);
const wares = () => {
  if (aisle === 'toys')
    return rows(SHELVES.map(({ id, name }) => [name, decorBy((k) => isToy(k) && shelfOf(k) === id)]));
  if (aisle === 'rooms')
    return rows(
      [
        ['New places', 'place'],
        ['Walls', 'paper'],
        ['Floors', 'carpet'],
      ].map(([name, spot]) => [name, decorBy((k) => DECOR[k].spot === spot)]),
    );
  const row = Object.keys(ITEMS).filter((k) => ITEMS[k][2] === aisle);
  if (aisle === 'magic') row.push(...decorBy((k) => DECOR[k].magic));
  if (aisle === 'wear') row.push(...Object.keys(GIFTS).filter(has));
  return `<div class="shelf">${row.map(ware).join('')}</div>`;
};
const shop = () => {
  const g = S.goal && !has(S.goal) ? S.goal : null,
    more = g ? priceOf(g) - S.pts : 0;
  return `<div class="page">${g ? `<button class="save" data-a="item:${g}" style="text-align:left">${icon(g)}<b>${more <= 0 ? `You can get the ${titled(g).toLowerCase()}!` : `${Money.text(more)} more for the ${titled(g).toLowerCase()}`}</b><u style="--v:${Math.min(100, (S.pts / priceOf(g)) * 100)}%"></u></button>` : ''}<div class="aisle">${Object.entries(
    AISLES,
  )
    .map(
      ([k, n]) =>
        `<button class="${k === 'magic' ? 'magic' : ''}" data-a="aisle:${k}" aria-pressed="${aisle === k}">${n}</button>`,
    )
    .join('')}</div>${wares()}</div>`;
};
const item = (k) => {
  const q = ITEMS[k]?.[3],
    c = priceOf(k);
  open(
    mid(
      bigIcon(k),
      `<h1>${titled(k)}</h1>`,
      coins(c),
      q ? p(UNIT[k] ? `Enough for ${q} ${UNIT[k]}` : `${q} in a bag`) : '',
    ) +
      (S.pts >= c
        ? `<button class="go" data-a="buy:${k}">Buy</button><p class="note" style="text-align:center">You will have ${Money.text(S.pts - c)} left</p>`
        : `<h2 style="text-align:center">${Money.text(c - S.pts)} more to go</h2><button class="go" data-a="tab:desk">${ICON.map}Go exploring</button>`) +
      (!q && S.goal !== k ? `<button class="go alt" data-a="goal:${k}">Save up for this</button>` : '') +
      back,
  );
};
const buy = (k) => {
  const c = priceOf(k);
  if (S.pts < c || has(k)) return;
  S.pts -= c;
  const q = ITEMS[k]?.[3];
  World.coin();
  if (isDecor(k)) {
    S.decor.own.push(k);
    if (S.goal === k) S.goal = null;
    save();
    visit(k);
    return;
  }
  if (q) S.stock[k] += q;
  else {
    S.own.push(k);
    if (S.goal === k) S.goal = ['horn', 'dress', 'unicorn'].find((x) => !has(x)) || null;
    wear(k, true);
    return;
  }
  render();
  bump();
  open(
    mid(big(k), '<h1>In the bag!</h1>') +
      (hungry()
        ? `<button class="go" data-a="use:fridge">${ICON[k]}Feed ${pet()}</button>`
        : `<div class="row"><button class="go alt" data-a="close">Shop more</button><button class="go" data-a="tab:home">Go home</button></div>`),
  );
};
/* Putting something on takes her home to see it. */
const wear = (k, isNew) => {
  const s = slotOf(k);
  if (!s || !has(k)) return;
  close();
  if (s === 'room') S.room = S.room === k && !isNew ? 'plain' : k;
  else if (S.wear[s] === k && !isNew) delete S.wear[s];
  else S.wear[s] = k;
  tab = 'home';
  place = 'home';
  line = isNew ? (s === 'room' ? 'Wow, my new room!' : 'So pretty!') : 'How do I look?';
  render();
  World.wear({ ...S.wear }, true);
  setTimeout(() => {
    line = '';
    if (tab === 'home' && who === 'kid') render();
  }, 2600);
};

/* ---------- Market: buy ingredients, cook, then sell once a day ---------- */
const soldOut = () => S.stall && S.stall.day === today() && S.stall.done,
  midway = () => S.stall && S.stall.day === today() && !S.stall.done && S.batch,
  waits = () => S.mkt === 'after' && !stamped(),
  pricing = () => S.ask === 'on' || (S.ask === 'auto' && S.sells >= 3);
const market = () => {
  const b = S.batch;
  let h;
  if (b && !b.cooked)
    h = `<h1>Time to cook!</h1><div class="basket">${Object.entries(COOK[b.r].need)
      .flatMap(([k, n]) => Array(n).fill(ICON[k]))
      .join('')}</div><button class="go" data-a="cook">Start cooking</button>`;
  else if (b) {
    const name = COOK[b.r].n.toLowerCase();
    h =
      `<h1>${b.n} ${name} to sell</h1><div class="basket">${ICON[b.r].repeat(b.n)}</div>` +
      (soldOut()
        ? p('The market opens again tomorrow.')
        : waits()
          ? `${p('The market opens when you have finished a room today.')}<button class="go" data-a="tab:desk">${ICON.map}Go exploring</button>`
          : `<button class="go" data-a="${midway() ? 'sell' : 'stand'}">${ICON.market}${midway() ? 'Keep selling' : 'Open my stall'}</button>`);
  } else
    h = `<h1>${soldOut() ? 'Cook for tomorrow?' : 'What shall we cook?'}</h1>${p(soldOut() ? 'The market opens again tomorrow.' : 'Buy ingredients, cook, then sell at the market.')}${Object.entries(
      COOK,
    )
      .map(([k, c]) => {
        const more = c.after - S.sells;
        return `<button class="job recipe" data-a="recipe:${k}" ${more > 0 ? 'disabled' : ''}>${ICON[k]}<span><b>${c.n}</b>${more > 0 ? `After ${more} more market ${more === 1 ? 'day' : 'days'}` : `Sells for about ${Money.text(c.fair)} each`}</span>${more > 0 ? '' : coins(costOf(k))}</button>`;
      })
      .join('')}`;
  // When the real market is shut, the one that never shuts comes first.
  return `<div class="page">${soldOut() || waits() ? playCard() + h : h + playCard()}</div>`;
};
const recipe = (k) => {
  const c = costOf(k);
  open(
    `<h1 style="text-align:center">${COOK[k].n}</h1><div class="buy">${Object.entries(COOK[k].need)
      .map(([i, n]) => `<div>${ICON[i]}<span>${PARTS[i]} × ${n}</span>${coins(n)}</div>`)
      .join('')}<div class="sum">${ICON[k]}<span>Makes ${BATCH}</span>${coins(c)}</div></div>` +
      (S.pts >= c
        ? `<button class="go" data-a="ingredients:${k}">Buy the ingredients</button>`
        : `<h2 style="text-align:center">${Money.text(c - S.pts)} more to go</h2><button class="go" data-a="tab:desk">${ICON.map}Go exploring</button>`) +
      back,
  );
};
/* ---------- Play market: the same cooking and selling, as often as she likes, for leaves ----------
   Nothing here touches her coins, her ingredients or the day's real market. All that stays is the stickers. */
let pretending = false, // whether the game on screen is a pretend one
  stall = null, // the pretend stall: { r, cooked, got, sold, helped, right, fresh }
  turn = Math.floor(Math.random() * 15), // who comes, and what they want
  skill = 0; // how hard the change is, from her level at the real market
const playCard = () =>
  `<button class="job playmarket" data-a="playmarket">${ICON.leaf}<span><b>Play market</b>Just for fun, always open</span><i class="stickers">${ICON.star}${S.stickers.length}</i></button>`;
const album = (fresh = []) =>
  `<div class="album" role="img" aria-label="${S.stickers.length} of ${STICKERS.length} stickers">${Object.keys(
    COOK,
  )
    .flatMap((r) => Object.keys(NEIGHBOURS).map((who) => [who, r, stickerOf(who, r)]))
    .map(
      ([who, r, k]) =>
        `<i class="${S.stickers.includes(k) ? 'mine' : ''} ${fresh.includes(k) ? 'fresh' : ''}">${ICON[who]}${ICON[r]}</i>`,
    )
    .join('')}</div>`;
const playMarket = () =>
  open(
    `<h1>What shall we cook?</h1><div class="pick leafy">${Object.entries(COOK)
      .map(([r, c]) => `<button data-a="playcook:${r}">${ICON[r]}${c.n}</button>`)
      .join('')}</div>${album()}${back}`,
  );
const readyToSell = () =>
  open(
    `${mid(big(stall.r), `<h1>${COOK[stall.r].n} are ready!</h1>`)}<button class="go leafy" data-a="playstand">${ICON.leaf}Open my stall</button>${back}`,
  );
const openPlayStall = (price, fair) => {
  stall.cooked = false; // sold or not, these treats are gone once the stall opens
  const { r } = stall,
    all = Object.keys(NEIGHBOURS),
    first = turn % all.length;
  play('market', {
    pretend: true,
    r,
    left: BATCH,
    price,
    fair,
    lv: (skill = skill || S.sell),
    day: turn,
    line: [...all.slice(first), ...all.slice(0, first)],
    wants: WANTS[turn % WANTS.length],
    served: 0,
  });
  turn++;
};
const soldForLeaves = (x) => {
  stall.got += x.got;
  stall.sold += x.n;
  if (x.helped) stall.helped++;
  if (x.right) stall.right++;
  const sticker = stickerOf(x.who, stall.r);
  if (S.stickers.includes(sticker)) return;
  S.stickers.push(sticker);
  stall.fresh.push(sticker);
  save();
};
const stallEmpty = () => {
  const { sold, got, fresh, helped, right } = stall;
  skill = clamp(skill + (helped ? -1 : right ? 1 : 0), 1, 3);
  tab = 'market';
  render();
  open(
    `${mid(`<h1>${sold} sold!</h1>`, `<div class="took">${Money.leaves.html(got)}</div>`, fresh.length ? p(fresh.length === 1 ? 'A new sticker!' : `${fresh.length} new stickers!`) : '')}${album(fresh)}${asleep() ? '' : `<button class="go leafy" data-a="playmarket">${ICON.leaf}Play again</button>`}${back}`,
  );
};

let ask = 0;
/* What she is about to sell, for coins or for leaves. */
const goods = () => (stall?.cooked ? { r: stall.r, n: BATCH } : S.batch);
const priceTag = () => {
  const { r, n } = goods(),
    c = COOK[r],
    money = stall?.cooked ? Money.leaves : Money;
  open(
    mid(big(r), '<h1>What price for one?</h1>') +
      `<div style="display:grid;justify-content:center">${step('tag', money.face(ask))}</div><div class="buy"><div>${ICON.market}<span>If all ${n} sell</span>${money.html(ask * n)}</div>${stall?.cooked ? '' : `<div>${ICON.flour}<span>Ingredients cost</span>${coins(costOf(r))}</div>`}</div><p class="note" style="text-align:center">${ask > c.fair ? 'Some neighbours may say it is too much.' : ask < c.fair ? 'Everyone will like that price.' : 'This is the usual price.'}</p><button class="go ${stall?.cooked ? 'leafy' : ''}" data-a="${stall?.cooked ? 'playstall' : 'stall'}">Open my stall</button>${back}`,
  );
};
const sell = () => {
  const z = S.stall,
    b = S.batch;
  if (!z || !b || z.done) return;
  const line = Object.keys(NEIGHBOURS);
  play('market', {
    r: b.r,
    left: b.n,
    price: z.price,
    fair: COOK[b.r].fair,
    lv: S.sell,
    day: z.day,
    line: [...line.slice(z.day % 5), ...line.slice(0, z.day % 5)],
    wants: WANTS[z.day % 3],
    served: z.served,
  });
};
const closing = () => {
  const z = S.stall,
    b = S.batch,
    cost = costOf(z.r),
    up = z.got - cost,
    rest = b ? b.n : 0;
  z.done = true;
  S.sells++;
  S.batch = null;
  S.stock.treat += rest;
  tab = 'market';
  render();
  bump();
  const fresh = Object.values(COOK).find((c) => c.after === S.sells);
  open(
    mid(big(z.r), `<h1>${z.sold} sold!</h1>`) +
      `<div class="buy"><div>${ICON.market}<span>You got</span>${coins(z.got)}</div><div>${ICON.flour}<span>Ingredients cost</span>${coins(cost)}</div><div class="sum">${ICON.star}<span>${up >= 0 ? 'You made' : 'Short by'}</span>${coins(Math.abs(up))}</div></div>${up < 0 ? p('Try a lower price tomorrow.') : ''}${rest ? p(`${rest} left over. ${pet()} can eat ${rest === 1 ? 'it' : 'them'}!`) : ''}${fresh ? `<h2 style="text-align:center">New recipe: ${fresh.n}</h2>` : ''}${!pricing() ? '' : S.sells === 3 && S.ask === 'auto' ? p('Next time you choose the price!') : ''}<button class="go" data-a="close">Great!</button>`,
  );
};

/* ---------- Bedtime: the rules are in bedtime.js ----------
   It never cuts anything off. A lesson, cooking or a market round goes on to its end, and a sheet stays until she
   closes it. Then the pet goes to bed, and her side of the game shows only that. When it gets hungry it wakes for math
   and a meal, and sleeps again once it has eaten. */
const NEAR = 5; // minutes before bedtime that the pet begins to yawn
const IDLE_MS = 12e4; // a phone that lies there untouched for this long isn't being played with
const WIND_DOWN_MS = 12e4; // how long a care game without an end may go on after bedtime
const CARE = ['feed', 'bath', 'pet', 'sleep', 'play', 'wand'];
const asleep = () => isAsleep(S.bedtime),
  hungry = () => isHungry(S.bedtime, S.need.eat),
  nearBed = () => minutesLeft(S.bedtime) <= NEAR,
  inGame = () => $('ui').classList.contains('off'),
  minutes = (n) => `${n} minute${n === 1 ? '' : 's'}`;
let lastRoom = false; // the one room she may still do for her trail
/* Once the pet is asleep only what she had begun may go on, and what a hungry pet needs may start. */
const mayStart = (k, o) => {
  const begun = lastRoom || k === 'meet' || (k === 'market' && !!o?.pretend);
  const may = who !== 'kid' || !asleep() || begun || (hungry() && (k === 'feed' || k === 'math'));
  lastRoom = false;
  return may;
};
/* The next room on her map, or the one she left halfway. */
const bedRoom = () => {
  const { now, at } = S.path;
  lastRoom = true;
  if (now && canPlayRoom(S.path, now.stop, now.room)) enterRoom(now.stop, now.room);
  else enterRoom(at, nextRoom(S.path, at) ?? roomsOf(S.path, at)[0]);
  lastRoom = false;
};
const cheapFood = () => FOOD.filter((k) => S.price[k] <= S.pts);
const nightFood = () =>
  open(
    `<h1>What would ${pet()} like?</h1><div class="pick">${cheapFood()
      .map((k) => `<button data-a="buy:${k}">${ICON[k]}${nameOf(k)}${coins(S.price[k])}</button>`)
      .join('')}</div>${back}`,
  );
const awakeHungry = () => {
  const math = (look) => `<button class="go ${look}" data-a="bedroom">${ICON.map}Explore for coins</button>`;
  const food = meals()
    ? `<button class="go" data-a="use:fridge">${ICON.berry}Feed ${pet()}</button>`
    : cheapFood().length
      ? `<button class="go" data-a="nightfood">${ICON.shop}Get some food</button>`
      : '';
  return `<div class="inbed"><div><h1>${pet()} woke up hungry</h1><p>${food ? 'Then back to sleep.' : 'Explore to earn some food.'}</p></div><div class="acts">${food}${math(food ? 'alt' : '')}</div></div>`;
};
const inBed = () =>
  `<div class="inbed"><div><h1>${pet()} is asleep</h1><p>See you in the morning!</p></div>${stamped() || S.bedtime.ended ? '' : `<button class="go alt" data-a="bedroom">${ICON.map}One room for your trail</button>`}</div>`;
/* An hourglass with a ring that empties during the day. She can tap it to see how long is left. It is not a moon,
   because the moon in the window means that it is night. */
const moonButton = () => {
  const left = minutesLeft(S.bedtime);
  if (left === Infinity) return '';
  const part = Math.min(100, Math.round((left / S.bedtime.daily) * 100));
  return `<button class="pill round moon ${nearBed() ? 'near' : ''}" data-a="moon" style="--v:${part}%" aria-label="${minutes(left)} of play left">${ICON.hourglass}</button>`;
};
const moon = () => {
  const left = minutesLeft(S.bedtime);
  open(
    `${mid(big('hourglass'), `<h1>${minutes(left)} of play left</h1>`, p(`Then ${pet()} sleeps until morning. Math uses only half as much.`))}${back}`,
  );
};

/* Time counts while her side is on the screen and she is touching it. */
let touchedAt = performance.now(),
  beatAt = performance.now(),
  unsaved = 0,
  lateMs = 0;
for (const name of ['pointerdown', 'pointermove', 'keydown'])
  addEventListener(name, () => (touchedAt = performance.now()), { capture: true, passive: true });
const warn = (before) => {
  const after = minutesLeft(S.bedtime);
  const passed = (n) => before > n && after <= n;
  if (after ? passed(NEAR) || passed(1) : before && !isIdle())
    toast(
      !after
        ? `${pet()} is ready for bed. Finish this first`
        : after > 1
          ? `${pet()} is getting sleepy. Bedtime soon`
          : 'Almost bedtime!',
    );
};
const countPlay = (ms) => {
  const before = minutesLeft(S.bedtime);
  spend(S.bedtime, ms * (inGame() && World.mode() === 'math' ? MATH_SHARE : 1));
  unsaved += ms;
  if (unsaved > 1e4 || asleep()) {
    unsaved = 0;
    save();
  }
  warn(before);
};
const goToBed = (ms) => {
  if (inGame()) lateMs += ms;
  if (inGame() && CARE.includes(World.mode()) && lateMs > WIND_DOWN_MS) World.leave();
  else if (!inGame() && !sheet && shown !== 'bed') render();
};
const beat = () => {
  const t = performance.now(),
    ms = Math.min(5e3, t - beatAt); // a phone that was put away skips beats, which isn't play
  beatAt = t;
  if (document.hidden || stale) return;
  tellTime();
  if (isMorning(S.bedtime, now(S))) {
    clock();
    if (shown === 'bed') wake();
  }
  if (who !== 'kid' || !S.picked) return;
  if (asleep()) return goToBed(ms);
  lateMs = 0;
  if (t - touchedAt < IDLE_MS) countPlay(ms);
};

/* The parent's side of it. After the PIN it comes up by itself when the pet is asleep or nearly, and then one tap
   goes straight back to playing. */
let hurry = false;
const timeLeft = () => {
  const left = minutesLeft(S.bedtime);
  if (!left) return `${pet()} is asleep until morning`;
  return left === Infinity ? 'No limit' : `${minutes(left)} left today`;
};
const bedtime = () => {
  const { daily } = S.bedtime;
  const more = daily
    ? `<div class="row">${MORE.map((n) => `<button class="go" data-a="more:${n}">+${n} min</button>`).join('')}</div>`
    : asleep()
      ? `<button class="go" data-a="more:0">Wake ${pet()} up</button>`
      : '';
  open(
    `<h1>Bedtime</h1><p role="status">${timeLeft()}.</p>${more}${asleep() ? '' : '<button class="go alt" data-a="endplay">End play now</button>'}<div class="f"><h2>Every day</h2><div class="chips">${[...DAILY, 0].map((n) => `<button data-a="daily:${n}" aria-pressed="${daily === n}">${n ? `${n} min` : 'No limit'}</button>`).join('')}</div></div><p class="note">When the time is used up, ${pet()} goes to bed until 5 in the morning. She always gets to finish what she is doing. Math uses half, so ${minutes(daily || 30)} of play is ${minutes((daily || 30) / MATH_SHARE)} of math. If she hasn't done a room for her 7-day trail, she can still do one. If ${pet()} gets hungry it wakes up: she can do math for coins and feed it, and then it sleeps again. When you end play, that is the end for today, and her trail stays safe.</p><p class="note">Coins can't buy time. Other phones count their own time.</p><button class="go alt" data-a="close">Done</button>`,
  );
};

/* ---------- Parent side ---------- */
const asking = () => S.pin && !resetting;
const keys = (press, rub) =>
  `<div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-a="${press}:${n}">${n}</button>`).join('')}<span></span><button data-a="${press}:0">0</button><button data-a="${rub}" aria-label="Delete">←</button></div>`;
const pad = () =>
  open(
    `<div class="mid"><h1>${asking() ? 'For grown-ups' : first ? 'Same numbers again' : resetting ? 'Choose 4 new numbers' : 'Choose 4 numbers'}</h1></div>${asking() ? '' : p('Only grown-ups should know them.')}<div class="pin" aria-label="${pin.length} of 4">${[0, 1, 2, 3].map((i) => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join('')}</div>${keys('key', 'rub')}${asking() ? '<button class="go alt" data-a="forgot">Forgot the PIN?</button>' : ''}${back}`,
  );
const key = (n) => {
  if (pin.length > 3) return;
  pin += n;
  if (pin.length < 4) return pad();
  const got = pin;
  pin = '';
  if (asking()) {
    if (got === S.pin) return enter();
    pad();
    toast('Not that one. Try again');
  } else if (!first) {
    first = got;
    pad();
  } else if (first === got) {
    S.pin = got;
    resetting = false;
    enter();
  } else {
    first = '';
    pad();
    toast("Those didn't match. Start again");
  }
};
/* Forgot PIN: two right answers in a row, then choose a new one. Nothing else changes. */
const resting = () => {
  const ms = restLeft(S.rest);
  if (ms) open(`${mid('<h1>Too many tries</h1>', p(`Come back in ${Math.ceil(ms / 6e4)} min.`))}${back}`);
  return ms > 0;
};
const puzzle = () =>
  open(
    `<div class="mid"><h1>For grown-ups</h1></div>${p(Q.q)}<div class="answer" id="answer" role="status" aria-label="Your answer">${Q.typed || '&nbsp;'}</div>${keys('digit', 'undigit')}<button class="go" data-a="answer" ${Q.typed ? '' : 'disabled'}>Check</button><p class="note" style="text-align:center">Question ${Q.right + 1} of ${RIGHT_NEEDED}. Her progress stays as it is.</p>${back}`,
  );
const nextPuzzle = (right, wrong) => {
  Q = { ...newPuzzle(Q?.kind), typed: '', right, wrong };
  puzzle();
};
const answer = () => {
  if (!Q?.typed) return;
  if (+Q.typed !== Q.a) {
    const wrong = Q.wrong + 1;
    if (wrong >= WRONG_ALLOWED) {
      S.rest = Date.now() + REST_MS;
      Q = null;
      save();
      resting();
      return;
    }
    nextPuzzle(0, wrong);
    toast('Not quite. Here is a new one');
    return;
  }
  if (Q.right + 1 < RIGHT_NEEDED) return nextPuzzle(Q.right + 1, Q.wrong);
  Q = null;
  resetting = true;
  pin = first = '';
  pad();
};
const enter = () => {
  close();
  first = '';
  edit = false;
  D = null;
  chest = null;
  who = 'grown';
  // Until her level is chosen or she has played, that is the first thing to do here.
  tab = S.path.asked || Object.keys(S.path.rooms).length ? 'give' : 'lessons';
  render();
  hurry = nearBed();
  if (hurry) bedtime();
};
const give = () =>
  `<div class="page">${edit ? '' : `<button class="job" data-a="bedtime">${ICON.moon}<span><b>Bedtime</b>${timeLeft()}</span><span class="pts">›</span></button>`}<h1>${edit ? 'Change habits' : `Give ${Money.set.sign ? 'money' : 'coins'}`}</h1>${edit ? '' : S.paid.length ? `<div class="wait"><span>${coins(total())} waiting in ${pet()}'s room</span><button data-a="undo">Undo last</button></div>` : p('One tap when she does something good.')}<div class="habits">${S.habits.map((h) => `<button data-a="${edit ? 'habit' : 'give'}:${h.id}" class="${h.n && !edit ? 'got' : ''}">${ICON[h.ic]}${esc(h.name)}${coins(h.pts)}${h.n && !edit ? `<i aria-label="Given ${h.n} today">${h.n > 1 ? h.n : '✓'}</i>` : ''}</button>`).join('')}${edit ? `<button data-a="habit:0">${ICON.plus}Add your own</button>` : ''}</div><button class="go alt" data-a="edit">${edit ? 'Finished' : 'Change habits'}</button></div>`;
const PICS = ['star', 'shirt', 'bath', 'teeth', 'help', 'tidy', 'write', 'read'];
const habit = () =>
  open(
    `<h1>${B.id ? 'Edit habit' : 'New habit'}</h1><div class="f"><label for="hname">What did she do?</label><input id="hname" maxlength="30" value="${esc(B.name)}" placeholder="Fed the cat" autocomplete="off"></div><div class="chips ic">${PICS.map((k) => `<button data-a="hic:${k}" aria-label="${k} picture" aria-pressed="${B.ic === k}">${ICON[k]}</button>`).join('')}</div><div style="display:grid;justify-content:center">${step('hp', Money.face(B.pts))}</div><button class="go" data-a="hsave">Save</button><div class="row">${B.id ? '<button class="go alt" data-a="hdel">Remove</button>' : ''}${back}</div>`,
  );
const lessonName = (t) => {
  if (follows(t)) return `Follows her map, ${herStage()} now`;
  const pack = getPack(t.pack);
  if (!pack) return 'Not on this phone';
  return esc(
    pack.stage ? `${pack.stage} ${t.lv ? levelName(t.pack, t.lv) : pack.title}` : levelName(t.pack, t.lv),
  );
};
/* What a level is about, for a parent. Each grade has four, A to D. */
const STAGE_NOTE = {
  '': 'Counting, adding and sharing up to 16.',
  '1A': 'Before or at the start of grade 1. Counting, shapes and comparing, with nothing to read.',
  '1B': 'First half of grade 1. Adding and taking away up to 10, and sorting.',
  '1C': 'Second half of grade 1. Numbers to 100.',
  '1D': 'End of grade 1. Past 100, measuring, clocks and logic.',
  '2A': 'Start of grade 2. Place value, the number line and bigger sums.',
  '2B': 'Towards the middle of grade 2. Taking away, secret numbers and harder logic.',
};
/* A lesson a parent fixed stays as it is. They are told when she is somewhere else by now. */
const misfit = (t) => {
  const beside = follows(t) || !canPlay(t) ? 0 : besideHer(S.path, stageOf(t));
  return beside ? `<em>${beside < 0 ? 'Easier' : 'Harder'} than where she is now, ${herStage()}</em>` : '';
};
const lessons = () => {
  if (quiz) return questions(quiz);
  if (D) return draft();
  return `<div class="page">${journeyView(S.path, Money.text)}<h2>7-day trail: day ${S.trail}</h2><p class="note">One room or lesson adds the day. Did she do it on the other phone? Add today here.</p><button class="go alt" data-a="addday" ${stamped() || S.trail >= 6 ? 'disabled' : ''}>Add today</button>${S.lost ? `<button class="go alt" data-a="regain">Bring back the lost trail, ${S.lost} ${S.lost === 1 ? 'day' : 'days'}</button>` : ''}<h2>Extra lessons</h2><p class="note">For anything you want her to practise besides the map. They wait behind the button in the corner of her map.</p>${S.tasks.map((t) => `<div class="job ${t.done ? 'done' : ''}">${ICON.math}<span><b>${lessonName(t)}</b>${t.n} questions, ${t.rep ? 'every day' : 'today only'}${t.done ? '. Done' : ''}${misfit(t)}</span>${coins(t.pts)}<div class="row"><button class="go alt" data-a="draft:${t.id}" ${canPlay(t) ? '' : 'disabled'}>Edit</button><button class="go alt" data-a="del:${t.id}">Remove</button></div>${misfit(t) ? `<div class="row"><button class="go alt" data-a="follow:${t.id}">Make it follow her map</button></div>` : ''}</div>`).join('')}<button class="go alt" data-a="draft:0">Add an extra lesson</button></div>`;
};
const draft = () => {
  const d = D;
  const pack = getPack(d.pack);
  const chip = (action, on, text) => `<button data-a="${action}" aria-pressed="${on}">${esc(text)}</button>`;
  const topics = allPacks().filter((p) => p.stage === pack.stage);
  const follow = follows(d);
  const kinds =
    pack === getPack(BASIC) ? pack.levels.map((_, i) => i + 1) : [0, ...pack.levels.map((_, i) => i + 1)];
  return `<div class="page"><h1>${d.id ? 'Edit extra lesson' : 'Add an extra lesson'}</h1><div class="f"><h2>Level</h2><div class="chips">${chip('fit', follow, 'Follow her map')}${stages()
    .map((s) => chip(`stage:${s}`, !follow && s === pack.stage, s || 'First steps'))
    .join(
      '',
    )}</div><p class="note">${follow ? `Puzzles like her latest rooms. She is at ${herStage()} now, and it moves along with her.` : `${STAGE_NOTE[pack.stage] || ''}${pack.stage === herStage() ? ' She is here now.' : ''}`}</p></div>${
    topics.length > 1
      ? `<div class="f"><h2>Topic</h2><div class="chips">${topics.map((p) => chip(`lv:${p.id}:0`, p === pack, p.title)).join('')}</div><p class="note">${esc(pack.about)}</p></div>`
      : ''
  }${
    follow || pack.mix
      ? ''
      : `<div class="f"><h2>Which kind?</h2><div class="chips">${kinds.map((i) => chip(`lv:${pack.id}:${i}`, d.lv === i, levelName(pack.id, i))).join('')}</div><p class="note">${d.lv ? 'The game makes new questions each time and checks the answers.' : `Gets harder or easier by itself. She is at: ${esc(levelName(d.pack, levelIn(d.pack)).toLowerCase())}.`}</p></div>`
  }<button class="go alt" data-a="try">Try one yourself</button><div class="f"><h2>How many questions?</h2><div class="chips">${[3, 5, 10].map((n) => `<button data-a="num:${n}" aria-pressed="${d.n === n}">${n}</button>`).join('')}</div></div><div class="f"><h2>She earns</h2>${step('pts', Money.face(d.pts))}<p class="note">A normal day of food, soap and light costs about ${Money.text(dayCost())}.</p></div><div class="f"><h2>When?</h2><div class="chips"><button data-a="rep:0" aria-pressed="${!d.rep}">Today only</button><button data-a="rep:1" aria-pressed="${d.rep}">Every day</button></div></div><button class="go" data-a="save">${d.id ? 'Save' : 'Add it'}</button><button class="go alt" data-a="drop">Back</button></div>`;
};
/* Three bites, a bath and the light. */
const dayCost = () => Math.round(S.price.berry + S.price.soap / 5 + S.price.power / 5);
/* What the playroom costs, told in puzzles, because that is what a parent can judge. */
const inPuzzles = ({ id, name }) => {
  const puzzles = Object.keys(DECOR)
    .filter((k) => shelfOf(k) === id)
    .map((k) => Math.max(1, Math.round((priceOf(k) / ROOM_COINS) * PUZZLES_IN_ROOM)));
  return `<tr><td>${name}</td><td style="text-align:right">${Math.min(...puzzles)} to ${Math.max(...puzzles)} puzzles</td></tr>`;
};
const decorPrices = () =>
  `<div class="f"><h2>Toys, walls and floors</h2><div class="chips">${[
    ['low', 'Cheaper'],
    ['normal', 'Normal'],
    ['high', 'Dearer'],
  ]
    .map(
      ([k, name]) => `<button data-a="decorcost:${k}" aria-pressed="${S.decor.cost === k}">${name}</button>`,
    )
    .join(
      '',
    )}</div><table class="prices">${SHELVES.map(inPuzzles).join('')}</table><p class="note">If she paid with new rooms on the map only. Good habits and the market make it quicker.</p></div>`;
const prices = () =>
  `<div class="page"><h1>Money and prices</h1><button class="job" data-a="money" style="border-radius:18px">${ICON.money}<span><b>${esc(Money.set.name)}</b>Change the currency</span><span class="pts">›</span></button>${p(`A new room on the map pays ${Money.text(6)} to ${Money.text(10)}. A normal day costs about ${Money.text(dayCost())}.`)}<table class="prices">${Object.entries(
    ITEMS,
  )
    .map(
      ([k, [n, , , q]]) =>
        `<tr><td style="width:44px">${ICON[k]}</td><td>${n}${q ? `<br><span class="note">${q} ${UNIT[k] || 'in a bag'}</span>` : ''}</td><td>${step('cost:' + k, Money.face(S.price[k]))}</td></tr>`,
    )
    .join(
      '',
    )}</table>${decorPrices()}<p class="note">When food, soap or light runs out, she earns more before she can use it again. Math is always open, so she can always earn.</p><div class="f"><h2>Market</h2><div class="chips"><button data-a="mkt:day" aria-pressed="${S.mkt === 'day'}">Open every day</button><button data-a="mkt:after" aria-pressed="${S.mkt === 'after'}">After math</button><button data-a="mkt:off" aria-pressed="${S.mkt === 'off'}">Closed</button></div><p class="note">It opens once a day, for 4 customers. She practises giving change. The play market next to it is always open and pays in leaves, not coins. Closed shuts both.</p></div><div class="f"><h2>Who sets the market price?</h2><div class="chips"><button data-a="ask:auto" aria-pressed="${S.ask === 'auto'}">She does, after 3 days</button><button data-a="ask:on" aria-pressed="${S.ask === 'on'}">She does now</button><button data-a="ask:off" aria-pressed="${S.ask === 'off'}">The game</button></div></div></div>`;
/* ---------- This phone: which pet, backups and the app itself ---------- */
const faces = (press, on) =>
  `<div class="pick">${KINDS.map((k) => `<button data-a="${press}:${k}" class="${on === k ? 'on' : ''}" aria-pressed="${on === k}"><img class="face" src="${World.FACE[k + 1]}" alt="">${PETS[k].n}<small>${PETS[k].t}</small></button>`).join('')}</div>`;
const UPDATE_NOTES = {
  latest: 'This is the newest version.',
  offline: "Couldn't check. Is this phone online?",
  failed: "The download didn't finish. Try again in a minute.",
  unavailable: "This browser can't keep the app up to date. Reload the page instead.",
};
const newVersion = () =>
  `<div class="page"><div class="wait"><span>A new version is ready</span><button data-a="tab:phone">Update</button></div></div>`;
const phone = () =>
  `<div class="page"><h1>This phone</h1><div class="f"><h2>The app</h2><p><b>Version ${versionName()}</b></p><button class="go ${updateReady() ? '' : 'alt'}" data-a="update" ${updating ? 'disabled' : ''}>${updating ? 'Looking for a new version...' : updateReady() ? 'Update now' : 'Check for updates'}</button><p class="note" role="status">${updateNote || (updateReady() ? 'A new version is ready.' : 'New versions also come by themselves when you open the app.')} Updating keeps her coins, pets and everything else.</p><p class="note">${isInstalled() ? 'On the Home Screen.' : "In the browser. The Home Screen app keeps its own progress, so what she earns here won't show there."} ${offlineReady() ? 'Works without internet.' : 'Not ready for offline yet. Keep it open for a moment with internet on.'}</p></div><div class="f"><h2>Pet on this phone</h2>${faces('adopt', S.cur)}<p class="note">Each phone can have a different pet. She keeps everything she has, and new friends still come after 7 days.</p></div><div class="f"><h2>Keep her progress safe</h2><p class="note">Everything is saved on this phone only, and app updates don't touch it. A backup code holds all of it, in case you change phones.</p>${storage.working() ? '' : `<p class="warn">This phone isn't saving right now. Private browsing or a full phone can cause that.</p>`}<button class="go alt" data-a="backup">Copy a backup code</button><button class="go alt" data-a="restore">Use a backup code</button>${storage.copies().length ? '<button class="go alt" data-a="copies">Go back to an earlier day</button>' : ''}</div><div class="f"><h2>For testing</h2><button class="go alt" data-a="nextday">Next day</button></div></div>`;
const summary = (s) =>
  [
    Money.text(s.pts),
    `${s.pets.length} ${s.pets.length === 1 ? 'pet' : 'pets'}`,
    `${s.own.length + s.decor.own.length} things to wear, play with or decorate`,
    `trail day ${s.trail}`,
  ].join(', ');
let R = null; // The save waiting for a parent's yes, and where Back leads
const backup = () =>
  open(
    `<h1>Backup code</h1>${p('Keep it somewhere safe, such as a note to yourself. It includes your PIN, so keep it private.')}<textarea id="code" rows="4" readonly aria-label="Backup code">${esc(toCode(S))}</textarea><button class="go" data-a="copycode">Copy</button>${back}`,
  );
const restore = () =>
  open(
    `<h1>Use a backup code</h1><div class="f"><label for="code">Paste the code here</label><textarea id="code" rows="4" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="MOKO..."></textarea></div><button class="go" data-a="readcode">Next</button>${S.picked ? back : '<button class="go alt" data-a="welcome">Back</button>'}`,
  );
const confirmRestore = () =>
  open(
    `${mid('<h1>Put this back?</h1>', p(`${summary(R)}.`), S.picked ? p('It replaces what is on this phone now. A copy of that is kept.') : '')}<button class="go" data-a="putback">Yes, use it</button>${S.picked ? back : '<button class="go alt" data-a="welcome">Back</button>'}`,
  );
const earlier = () =>
  open(
    `<h1>Go back to an earlier day</h1>${storage
      .copies()
      .map(
        (c, i) =>
          `<button class="job" data-a="copy:${i}"><span><b>${new Date(c.at).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</b>${summary(c.state)}</span></button>`,
      )
      .join('')}${back}`,
  );
/* Asked once, on a new phone. Until it is answered she starts in the middle, and Grown-ups opens on it. */
const askLevel = () =>
  open(
    `${mid(big('map'), '<h1>Grown-ups: where should she start?</h1>', p('Three quick questions set her math level. You can change it later.'))}<button class="go" data-a="pin">Answer 3 questions</button><button class="go alt" data-a="close">Later</button>`,
  );
const moveIn = (k) => {
  const isNew = !S.picked;
  if (!S.picked) S.pets = [k];
  else if (!S.pets.includes(k)) S.pets.push(k);
  S.cur = k;
  S.picked = true;
  if (S.pets.includes(S.friend)) S.friend = guest() || k;
  navigator.storage?.persist?.().catch(() => {});
  close();
  render();
  if (isNew && !S.path.asked) askLevel();
  toast(`${pet()} lives here now`);
};
/* ---------- First time on a phone ---------- */
let warned = false;
const welcome = () => {
  if (!isInstalled() && isPhone() && !warned) {
    open(
      `${mid(big('home'), '<h1>Grown-ups: put this on the Home Screen first</h1>')}${install.available() ? p('Then open it from there. It works without internet.') + '<button class="go" data-a="install">Add to Home Screen</button>' : p('Tap Share, then Add to Home Screen, and open it from there. It then fills the screen and works without internet.') + p('What she earns in the browser stays in the browser, so start in the Home Screen app.')}<button class="go alt" data-a="here">Play here instead</button>`,
    );
    return;
  }
  open(
    `<h1>Grown-ups: who lives on this phone?</h1>${faces('adopt', '')}<p class="note">The others can come as friends later. You can change this later: tap the gear at the top.</p><button class="go alt" data-a="restore">I have a backup code</button>`,
  );
};
let N = null;
const money = () =>
  open(
    `<h1>Which money?</h1><div class="chips">${Object.entries(Money.SETS)
      .map(
        ([k, v]) =>
          `<button data-a="cash:${k}" aria-pressed="${S.money === k}">${v.sign ? v.sign + ' ' : ''}${v.name}</button>`,
      )
      .join(
        '',
      )}${S.ownMoney ? `<button data-a="cash:own" aria-pressed="${S.money === 'own'}">${esc(S.ownMoney.sign)} ${esc(S.ownMoney.name)}</button>` : ''}</div><p class="note">She keeps everything she has. ${Money.set.worth > 1 ? `One gold coin shows as ${Money.face(1)}.` : 'Only the way it is shown changes.'}</p><button class="go alt" data-a="mint">${S.ownMoney ? 'Change your own currency' : 'Make your own currency'}</button><button class="go" data-a="close">Done</button>`,
  );
const mintForm = () =>
  open(
    `<h1>Your own currency</h1><div class="f"><label for="mname">Name</label><input id="mname" maxlength="20" placeholder="Korean won" value="${esc(N.name)}" autocomplete="off"></div><div class="f"><label for="msign">Sign</label><input id="msign" maxlength="4" placeholder="₩" value="${esc(N.sign)}" autocomplete="off"></div><div class="f"><label for="mworth">One gold coin is worth</label><input id="mworth" inputmode="numeric" placeholder="1000" value="${esc(N.worth)}" autocomplete="off"><p class="note">A bag of strawberries costs ${S.price.berry} gold coins, so choose what makes that price look normal.</p></div><div class="f"><label for="mcoins">Coins and notes she counts with</label><input id="mcoins" inputmode="text" placeholder="1000, 5000, 10000" value="${esc(N.coins)}" autocomplete="off"></div><button class="go" data-a="minted">Use it</button><button class="go alt" data-a="money">Back</button>`,
  );
/* Presents from a parent wait in the room until she comes back to it. */
const present = () => {
  if (!S.paid.length) return cheer();
  open(
    mid(
      big('gift'),
      `<h1>${coins(total())} for you!</h1>`,
      ...S.paid.map(
        (x) =>
          `<p style="display:flex;align-items:center;gap:8px;font-size:17px"><span style="width:32px">${ICON[x.ic]}</span>${esc(x.why)}</p>`,
      ),
    ) + '<button class="go" data-a="collect">Take it</button>',
  );
};

/* ---------- Drawing and taps ---------- */
const bump = () => {
  const e = $('purse');
  if (e) {
    e.classList.remove('bump');
    void e.offsetWidth;
    e.classList.add('bump');
  }
};
const VIEW = {
  home: () => (place === 'home' ? home() : playroom()),
  desk,
  shop,
  market,
  give,
  lessons,
  prices,
  phone,
};
let shown = '',
  wall = '';
/* On the map the top row slides away as she scrolls on, and comes back as soon as she scrolls up. */
let scrolled = 0;
$('view').addEventListener(
  'scroll',
  ({ target: v }) => {
    const y = clamp(v.scrollTop, 0, v.scrollHeight - v.clientHeight); // an iPhone bounces past both ends
    if (Math.abs(y - scrolled) < 8) return;
    $('head').classList.toggle('tucked', onMap() && y > scrolled && y > 60);
    scrolled = y;
  },
  { passive: true },
);
/* Leaves a part of the page alone when nothing in it changed, so that its pictures do not blink. */
const filled = {};
const fill = (id, html) => {
  if (filled[id] !== html) $(id).innerHTML = filled[id] = html;
};
const render = () => {
  const kid = who === 'kid',
    inbed = kid && asleep();
  if (inbed) {
    tab = place = 'home';
    moving = '';
    cave = null;
  }
  const see = kid && tab === 'home',
    inside = see && place !== 'home',
    v = $('view'),
    keep = v.scrollTop,
    id = inbed ? 'bed' : [who, tab, aisle, !!D, cave, quiz?.step].join(),
    slid = v.querySelector('.things')?.scrollLeft;
  document.body.className = [
    kid ? '' : 'grown',
    S.room === 'unicorn' ? 'unicorn' : '',
    see && !inbed && !S.stock.power ? 'dim' : '',
  ]
    .join(' ')
    .trim();
  $('ui').className = see ? 'see' : onMap() ? 'map' : '';
  if (inbed) World.bed(hungry());
  else if (inside)
    World.room({
      place,
      toys: { ...S.decor.at[place] },
      paper: S.decor.paper,
      carpet: S.decor.carpet,
      edit: !!moving,
    });
  else World.home();
  World.pause(!see);
  World.dim(!S.stock.power);
  World.drowsy(clamp(1 - (minutesLeft(S.bedtime) - 1) / NEAR, 0, 1));
  World.pet(S.cur, S.pets);
  if (see && JSON.stringify(S.wear) !== worn) {
    worn = JSON.stringify(S.wear);
    World.wear({ ...S.wear });
  }
  if (wall !== S.room) {
    wall = S.room;
    World.decorate(S.room);
    $('phone').dataset.room = S.room;
  }
  fill(
    'head',
    kid
      ? `<div class="bar"><div class="pill" id="purse" aria-label="${Money.text(S.pts)}" style="${Money.set.sign ? 'padding-left:14px' : ''}">${Money.purse(S.pts)}</div>${onMap() ? trailButton() : ''}<div style="display:flex;gap:8px">${see && !inbed ? `${moonButton()}<button class="pill round" data-a="friends" aria-label="Friends">${ICON['red-paw']}</button>` : ''}<button class="pill round" data-a="pin" aria-label="Grown-ups${updateReady() ? ', a new version is ready' : ''}">${ICON.gear}${updateReady() ? '<i class="dot"></i>' : ''}</button></div></div>`
      : `<div class="bar"><b>Parent side</b><button class="pill" data-a="kid">Back to ${pet()}</button></div>`,
  );
  v.innerHTML =
    (kid || tab === 'phone' || !updateReady() ? '' : newVersion()) +
    (inbed ? (hungry() ? awakeHungry() : inBed()) : VIEW[tab]());
  v.scrollTop = shown === id ? keep : 0;
  if (slid) v.querySelector('.things')?.scrollTo(slid, 0);
  if (shown !== id && kid && tab === 'desk')
    v.querySelector('.here, .next')?.scrollIntoView({ block: 'center' });
  if (shown !== id) $('head').classList.remove('tucked');
  scrolled = v.scrollTop;
  shown = id;
  $('tabs').hidden = inbed;
  const n = stamped() ? 0 : 1;
  $('tabs').style.gridTemplateColumns = `repeat(${kid && S.mkt === 'off' ? 3 : 4},1fr)`;
  fill(
    'tabs',
    (kid
      ? [
          ['desk', 'Explore', n],
          ['home', 'Home', 0],
          ['shop', 'Shop', 0],
          ...(S.mkt === 'off' ? [] : [['market', 'Market', 0]]),
        ]
      : [
          ['give', 'Give', 0],
          ['lessons', 'Lessons', 0],
          ['prices', 'Money', 0],
          ['phone', 'Phone', updateReady() ? '1' : 0],
        ]
    )
      .map(
        ([k, l, b]) =>
          `<button data-a="tab:${k}" ${tab === k ? 'aria-current="page"' : ''}>${ICON[{ give: 'star', desk: 'map', lessons: 'math', prices: 'price', phone: 'home' }[k] || k]}${l}${b ? `<i>${b}</i>` : ''}</button>`,
      )
      .join(''),
  );
  save();
};
let worn = '';
const task = (i) => S.tasks.find((t) => t.id === +i),
  hab = (i) => S.habits.find((h) => h.id === +i);
const A = {
  close,
  use,
  friends,
  item,
  buy,
  wear(k) {
    wear(k);
  },
  tab(k) {
    updateNote = '';
    close();
    D = quiz = cave = chest = null;
    edit = false;
    tab = k;
    place = 'home';
    moving = '';
    render();
  },
  shop(k) {
    aisle = k;
    A.tab('shop');
  },
  aisle(k) {
    aisle = k;
    render();
  },
  place: goTo,
  visit,
  arrange(k = '') {
    moving = k;
    render();
  },
  unpack(k) {
    if (placeAnywhere(S.decor, k, place)) render();
    else toast('No room here. Tap something to put it away');
  },
  paper(k) {
    S.decor.paper = k;
    render();
  },
  carpet(k) {
    S.decor.carpet = k;
    render();
  },
  decorcost(k) {
    if (Object.hasOwn(COSTS, k)) S.decor.cost = k;
    render();
  },
  goal(k) {
    S.goal = k;
    close();
    render();
    toast('Saving up!');
  },
  stars() {
    play('play');
  },
  bubbles() {
    play('wand');
  },
  show() {
    close();
    tab = 'home';
    render();
    World.wear({ ...S.wear }, true);
  },
  pet(k) {
    if (!S.pets.includes(k)) return;
    S.cur = k;
    close();
    tab = 'home';
    render();
  },
  invite(k) {
    if (S.pets.includes(k)) return;
    S.friend = k;
    save();
    friends();
    render();
  },
  lesson(i) {
    lesson(+i);
  },
  extras,
  trail,
  bedroom: bedRoom,
  nightfood: nightFood,
  moon,
  clock: wallClock,
  bedtime() {
    hurry = false;
    bedtime();
  },
  more(n) {
    giveMore(S.bedtime, +n);
    if (hurry) return A.kid();
    render();
    bedtime();
  },
  endplay() {
    endPlay(S.bedtime);
    close();
    A.kid();
  },
  daily(n) {
    setDaily(S.bedtime, +n);
    render();
    bedtime();
  },
  map() {
    cave = null;
    render();
  },
  cave(stop) {
    if (!STOPS.includes(stop)) return;
    if (!isOpen(S.path, stop)) return toast(`First, finish ${stopName(S.path.at)}`);
    cave = stop;
    render();
  },
  room(stop, number) {
    enterRoom(stop, +number);
  },
  chest: showTreasure,
  onward,
  earned() {
    close();
    cheer();
  },
  pin() {
    pin = first = '';
    resetting = false;
    pad();
  },
  forgot() {
    if (!resting()) nextPuzzle(0, 0);
  },
  digit(n) {
    if (Q && Q.typed.length < 4) Q.typed += n;
    puzzle();
  },
  undigit() {
    Q.typed = Q.typed.slice(0, -1);
    puzzle();
  },
  answer,
  key,
  rub() {
    pin = pin.slice(0, -1);
    pad();
  },
  kid() {
    close();
    who = 'kid';
    tab = 'home';
    D = quiz = cave = null;
    edit = false;
    render();
    present();
  },
  collect() {
    S.pts += total();
    S.paid = [];
    close();
    World.coin();
    if (!asleep()) World.cheer();
    render();
    bump();
    cheer();
  },
  give(i) {
    const h = hab(i);
    if (!h) return;
    h.n++;
    S.paid.push({ why: h.name, pts: h.pts, ic: h.ic, id: h.id });
    World.coin();
    render();
    toast(`${Money.text(h.pts)} for ${h.name.toLowerCase()}`);
  },
  undo() {
    const x = S.paid.pop(),
      h = x && hab(x.id);
    if (h && h.n) h.n--;
    $('toast').hidden = true;
    render();
  },
  edit() {
    edit = !edit;
    render();
  },
  habit(i) {
    B = { ...(hab(i) || { id: 0, name: '', ic: 'star', pts: 3 }) };
    habit();
  },
  hic(k) {
    B.ic = k;
    habit();
  },
  hp(d) {
    B.pts = clamp(B.pts + +d, 1, 30);
    habit();
  },
  hsave() {
    B.name = B.name.trim().slice(0, 30);
    if (!B.name) {
      toast('Type what she did');
      $('hname').focus();
      return;
    }
    const h = hab(B.id);
    if (h) Object.assign(h, B);
    else S.habits.push({ ...B, id: S.nid++, n: 0 });
    close();
    render();
  },
  hdel() {
    S.habits = S.habits.filter((h) => h.id !== B.id);
    close();
    render();
  },
  questions() {
    quiz = newAnswers();
    render();
  },
  level(stage) {
    quiz.stage = stage;
    render();
  },
  skill(key) {
    mark(quiz, key);
    render();
  },
  answered() {
    quiz.at = null;
    quiz.step++;
    render();
  },
  unanswer() {
    quiz.step ? quiz.step-- : (quiz = null);
    render();
  },
  shift(by) {
    quiz.at = caveBeside(planFor(quiz).at, +by);
    render();
  },
  begin() {
    startAt(S.path, planFor(quiz));
    quiz = null;
    render();
    toast('Her map is ready');
  },
  move(by) {
    move(S.path, +by);
    render();
  },
  del(i) {
    S.tasks = S.tasks.filter((t) => t.id !== +i);
    render();
  },
  draft(i) {
    D = {
      ...(task(i) || { id: 0, ...FOLLOW, n: 5, pts: 10, rep: true, done: false, i: 0, stars: 0 }),
    };
    render();
  },
  drop() {
    D = null;
    render();
  },
  lv(pack, i) {
    D.pack = pack;
    D.lv = +i;
    D.i = D.stars = 0;
    render();
  },
  stage(s) {
    if (!follows(D) && getPack(D.pack).stage === s) return;
    const { id } = allPacks().find((pack) => pack.stage === s);
    A.lv(id, id === BASIC ? 1 : 0);
  },
  fit() {
    A.lv(FOLLOW.pack, FOLLOW.lv);
  },
  follow(i) {
    const t = task(i);
    if (!t) return;
    Object.assign(t, FOLLOW, t.done ? {} : { i: 0, stars: 0 });
    render();
    toast('It follows her map now');
  },
  try: tryOut,
  num(n) {
    D.n = +n;
    D.i = D.stars = 0;
    render();
  },
  pts(d) {
    D.pts = clamp(D.pts + +d, 1, 50);
    render();
  },
  rep(b) {
    D.rep = b === '1';
    render();
  },
  save() {
    const i = S.tasks.findIndex((t) => t.id === D.id);
    if (i >= 0) S.tasks[i] = D;
    else S.tasks.push({ ...D, id: S.nid++ });
    D = null;
    render();
    toast('It waits on her map');
  },
  addday() {
    if (stamped() || S.trail >= 6) return;
    S.trail++;
    S.last = S.stampedDay = today();
    render();
  },
  regain() {
    S.trail = Math.min(6, S.lost + S.trail);
    S.lost = 0;
    if (!stamped()) S.last = today() - 1;
    render();
  },
  cost(k, d) {
    S.price[k] = clamp(S.price[k] + +d, 1, 99);
    render();
  },
  money() {
    N = null;
    money();
  },
  cash(k) {
    S.money = k;
    Money.use(k, S.ownMoney);
    render();
    money();
  },
  mint() {
    const o = S.ownMoney;
    N = o ? { ...o, coins: o.coins.join(', ') } : { name: '', sign: '', worth: '', coins: '' };
    mintForm();
  },
  minted() {
    const r = Money.check({
      ...N,
      worth: String(N.worth).replace(/[\s,]/g, ''),
      coins: String(N.coins)
        .split(/[,;\s]+/)
        .filter(Boolean),
    });
    if (typeof r === 'string') {
      toast(r);
      return;
    }
    S.ownMoney = r;
    S.money = 'own';
    Money.use('own', r);
    N = null;
    render();
    money();
  },
  mkt(k) {
    S.mkt = k;
    render();
  },
  ask(k) {
    S.ask = k;
    render();
  },
  recipe,
  ingredients(k) {
    const c = costOf(k);
    if (S.pts < c || S.batch || COOK[k].after > S.sells) return;
    S.pts -= c;
    S.batch = { r: k, n: 0, cooked: false };
    World.coin();
    close();
    render();
    bump();
  },
  cook() {
    if (S.batch && !S.batch.cooked) play('cook', { r: S.batch.r, need: COOK[S.batch.r].need, n: BATCH });
  },
  stand() {
    if (soldOut() || waits() || !S.batch) return;
    stall = null;
    ask = COOK[S.batch.r].fair;
    pricing() ? priceTag() : A.stall();
  },
  tag(d) {
    ask = clamp(ask + +d, 1, COOK[goods().r].fair + 4);
    priceTag();
  },
  stall() {
    S.stall = { r: S.batch.r, day: today(), served: 0, got: 0, sold: 0, price: ask, done: false };
    save();
    sell();
  },
  sell,
  playmarket() {
    stall = null;
    playMarket();
  },
  playcook(r) {
    stall = { r, cooked: false, got: 0, sold: 0, helped: 0, right: 0, fresh: [] };
    play('cook', { r, need: COOK[r].need, n: BATCH, pretend: true });
  },
  playstand() {
    const { fair } = COOK[stall.r];
    ask = fair;
    if (pricing()) return priceTag();
    // Without a price to choose, prices still change, so that the sums do.
    const price = fair + (turn % 3);
    openPlayStall(price, price);
  },
  playstall() {
    openPlayStall(ask, COOK[stall.r].fair);
  },
  welcome,
  here() {
    warned = true;
    welcome();
  },
  async install() {
    await install.ask();
  },
  adopt(k) {
    if (!Object.hasOwn(PETS, k)) return;
    if (!S.picked || S.pets.includes(k)) return moveIn(k);
    open(
      `<div class="mid"><img class="face" src="${World.FACE[k + 1]}" alt=""><h1>${PETS[k].n} moves in?</h1></div>${p(`${pet()} stays too. She can switch between them with the paw button at home.`)}<button class="go" data-a="movein:${k}">Yes</button>${back}`,
    );
  },
  movein(k) {
    moveIn(k);
  },
  backup,
  async copycode() {
    $('code').select();
    try {
      await navigator.clipboard.writeText($('code').value);
      toast('Copied');
    } catch {
      toast('Press and hold the code to copy it');
    }
  },
  restore,
  readcode() {
    const got = fromCode($('code').value);
    if (got.error) return toast(got.error);
    R = got.state;
    confirmRestore();
  },
  copies: earlier,
  copy(i) {
    R = storage.copies()[+i]?.state;
    if (R) confirmRestore();
  },
  putback() {
    if (!R) return;
    // A code from before pets could be chosen, or one without a PIN, still leaves this phone's PIN in place.
    if (!storage.replace({ ...R, picked: true, pin: R.pin || S.pin }))
      return toast("This phone couldn't save it");
    stale = true;
    location.reload();
  },
  async update() {
    if (updating) return;
    updating = true;
    render();
    save();
    const found = await updateNow();
    if (found === 'updating') return; // The game restarts in a moment.
    updating = false;
    updateNote = UPDATE_NOTES[found];
    if (who === 'grown' && tab === 'phone') render();
  },
  nextday() {
    S.shift++;
    clock();
    render();
    toast('It is tomorrow now');
  },
};
document.body.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (!b) {
    if (e.target.id === 'sheet' && $('sheet').querySelector('[data-a=close]') && !N && S.picked) close();
    return;
  }
  if (b.disabled) return;
  const [k, ...a] = b.dataset.a.split(':');
  if (Object.hasOwn(A, k)) A[k](...a);
});
document.body.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'hname' && B) B.name = t.value;
  if (N) for (const k of ['name', 'sign', 'worth', 'coins']) if (t.id === 'm' + k) N[k] = t.value;
});
const wake = () => {
  clock();
  if (!$('ui').classList.contains('off')) {
    render();
    if (news) {
      toast(news);
      news = '';
    }
  }
};
document.addEventListener('visibilitychange', () => {
  document.hidden ? save() : wake();
});
setInterval(() => {
  if (
    !document.hidden &&
    !sheet &&
    !N &&
    who === 'kid' &&
    tab === 'home' &&
    !$('ui').classList.contains('off')
  )
    wake();
}, 6e4);
/* Another window of the app saved something newer: take it over instead of writing old numbers on top. */
addEventListener('storage', (e) => {
  if (e.key === KEY) stale = true;
});
const catchUp = () => {
  if (stale && !document.hidden) location.reload();
};
setInterval(beat, 1e3);
addEventListener('focus', catchUp);
document.addEventListener('visibilitychange', catchUp);
onInstallable(() => {
  if (!S.picked && !warned && sheet) welcome();
});

/** True when restarting for a new version wouldn't interrupt anything. */
export const isIdle = () =>
  !sheet && !D && !quiz && !N && !edit && !moving && !$('ui').classList.contains('off');

/** A new version is on the phone. Show the hint, unless something is going on: then the next screen shows it. */
export const onUpdateReady = () => {
  if (isIdle() && !updating) render();
};

Money.use(S.money, S.ownMoney);
clock();
render();
if (!S.picked) welcome();
if (justUpdated()) news = `Updated to version ${versionName()}`;
if (news) {
  toast(news);
  news = '';
}
