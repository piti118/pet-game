/* The app around the pet: home, math map, shop, market and the parent side. The pet itself lives in world/. */
import { bossLocks, caveView, caveWall, mapView, openChest, shutChest } from './adventure.js';
import { ICON } from './art.js';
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
import { LOCK_PAY, bossBehind, bossOf, lockLevel, openLock, prizesOf } from './boss.js';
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
  isForSale,
  isToy,
  placeAnywhere,
  placeAt,
  shelfOf,
  stow,
  whereIs,
} from './decor.js';
import { hourName, partOfDay, timeInWords } from './daytime.js';
import { $, clamp, esc } from './dom.js';
import { getPack } from './exercises.js';
import { install, isInstalled, isPhone, onInstallable } from './install.js';
import {
  PUZZLES_IN_ROOM,
  REPLAY_PAY,
  STOPS,
  canPlayRoom,
  finishRoom,
  isPractice,
  landOf,
  isOpen,
  move,
  nextRoom,
  oldPuzzles,
  roomsOf,
  starsOf,
  taughtIn,
  startAt,
} from './journey.js';
import { Money } from './money.js';
import { QUEST_PAY, finishQuest, isReady, pick, questOn, unpick } from './quest.js';
import { RIGHT_NEEDED, REST_MS, WRONG_ALLOWED, newPuzzle, restLeft } from './puzzle.js';
import {
  caveBeside,
  howItWorks,
  journeyView,
  mark,
  mathNews,
  newAnswers,
  oldLessonsView,
  planFor,
  questView,
  questions,
  skillsView,
  stopName,
} from './setup.js';
import { reviewed, skillOf } from './review.js';
import { KEY, createStorage, fromCode, toCode } from './storage.js';
import { TURNS, canAdd, endTurn, isMathOpen, isOver, lookIn, minutesLeft, spend, startTurn } from './turn.js';
import { MOST_TICKETS, addTickets, ticketsFor, useTicket } from './tickets.js';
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
  B = null,
  pin = '',
  first = '',
  tt = 0,
  line = '',
  C = null,
  Q = null,
  cave = null, // the cave she is looking into
  room = null, // the room she is playing
  duel = '', // the land whose super boss she is at
  chest = null, // treasure she hasn't put away yet
  quiz = null, // a parent's answers about her level
  resetting = false,
  isSetup = false, // choosing the first PIN, right after the pet moved in
  updating = false,
  updateNote = ''; // what the last check for updates found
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
  done = '<button class="go" data-a="close">Done</button>',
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
    (nearEnd() ? "Yawn... I'm getting sleepy" : '') ||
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
  const left = minutesLeft(S.turn);
  paintClock(dial, date, { minutes: true, left });
  $('told').innerHTML =
    `<div class="told" aria-hidden="true"><b>${hourName(date)}</b>:<b>${String(told).padStart(2, '0')}</b></div><h1>${timeInWords(date)}</h1>${p(partOfDay(date))}${left < 60 ? p('Play until the long hand is past the green') : ''}`;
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
    duel = '';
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
      stall.cooked = S.playing.cooked = true;
      save();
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
    if (x.old) reviewed(S.path.review, x.old, x.right, today());
    if (room && x.i < PUZZLES_IN_ROOM) {
      const before = x.i > 1 ? S.path.now?.old || 0 : 0;
      const old = before + (x.old && !x.right ? 1 : 0);
      S.path.now = { ...room, i: x.i, stars: x.stars, old };
    }
    save();
  },
  met(look) {
    if (trying || S.met.includes(look)) return;
    S.met.push(look);
    save();
  },
  lesson(x) {
    if (trying) tried();
    else if (duel) lockOpened();
    else treasure(x);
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
    duel ? backToBoss() : render();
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
/* Today's quest waits in the corner of the map until it is done. */
const questLeft = () => {
  const quest = questOn(S.path, today());
  return quest?.done ? null : quest;
};
const questButton = () =>
  questLeft()
    ? `<button class="quest" data-a="quest" aria-label="Daily quest, ${Money.text(QUEST_PAY)} extra">${ICON.gift}<span>+${coins(QUEST_PAY)}</span></button>`
    : '';
const onMap = () => who === 'kid' && tab === 'desk' && !cave;
const desk = () =>
  cave ? caveView(S.path, cave, face(), questLeft()) : mapView(S.path, face(), questLeft()) + questButton();
const startMath = (t, more) =>
  play('math', {
    n: t.n,
    i: t.i,
    stars: t.stars,
    lv: t.lv,
    levels: getPack(t.pack).levels,
    mix: getPack(t.pack).mix,
    aloud: getPack(t.pack).aloud,
    met: [...S.met],
    ...more,
  });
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
  const { levels, practice: harder } = getPack(stop);
  const task = { pack: stop, n: PUZZLES_IN_ROOM, i: halfway.i, stars: halfway.stars };
  const more = { mix: !number, cave: true, old: oldPuzzles(S.path, stop, number, today(), halfway.i) };
  const taught = taughtIn(number);
  // One step down from a practice room is the room it belongs to.
  if (isPractice(number))
    startMath({ ...task, lv: 2 }, { ...more, levels: [levels[taught - 1], harder[taught - 1]] });
  else startMath({ ...task, lv: number }, more);
  save();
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
  const behind = bossBehind(stop);
  const keys = behind ? bossOf(S.path, behind).keys : 0;
  const isNew = !starsOf(S.path, stop, number);
  const prize = finishRoom(S.path, stop, number, stars, { day: today(), old: S.path.now?.old });
  const bonus = finishQuest(S.path, stop, number);
  if (prize.moved) cave = null;
  render();
  S.pts += prize.pay + bonus;
  const tickets =
    S.mkt === 'off' ? 0 : addTickets(S, ticketsFor({ isNew, stars: prize.stars, isQuest: bonus > 0 }));
  save();
  const found = behind ? bossOf(S.path, behind).keys - keys : 0;
  chest = {
    ...prize,
    bonus,
    tickets,
    found,
    stop,
    number,
    news: S.path.at === before ? '' : NEWS[prize.moved] || '',
  };
  open(shutChest(prize.stars));
};
const showTreasure = () => {
  if (!chest) return;
  const { stars, pay, bonus, tickets, found, stop, number, news } = chest;
  const next = news ? null : nextRoom(S.path, stop);
  render();
  bump();
  World.coin();
  open(
    `${openChest(stars, `+${coins(pay + bonus)}${tickets ? ` <span class="got">+${tickets}${ICON.ticket}</span>` : ''}`, [found ? `<span class="found">${ICON.key}You found ${found === 1 ? 'a key' : `${found} keys`}!</span>` : '', bonus ? `Daily quest: ${coins(bonus)} extra!` : '', news].filter(Boolean).join('<br>'))}${!canExplore() ? '<button class="go" data-a="onward:home">Good night</button>' : `<button class="go" data-a="${next === null || next === undefined ? 'onward' : `onward:${stop}:${next}`}">${next === null || next === undefined ? 'To the map' : 'Next room'}</button><div class="row"><button class="go alt" data-a="onward:${stop}:${number}">Play again</button><button class="go alt" data-a="onward:home">Go home</button></div>`}`,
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
/* ---------- The super boss of a land: the rules are in boss.js ---------- */
const bossSheet = (id) => {
  const boss = bossOf(S.path, id);
  if (!boss) return;
  const { prize, locks, open: opened, keys, won, canPlay, rooms, isNear } = boss;
  const who = `the ${titled(prize).toLowerCase()}`;
  const words = won
    ? 'All locks are open. You did it!'
    : canPlay
      ? 'You have a key! This one is hard. Take your time.'
      : isNear
        ? `Every ${rooms} rooms in ${stopName(boss.stop)} give a key.`
        : `The keys are in ${stopName(boss.stop)}.`;
  const buttons = won
    ? `${asleep() ? '' : `<button class="go" data-a="visit:${prize}">Play together</button>`}<button class="go alt" data-a="fight:${id}">One more puzzle</button>`
    : canPlay
      ? `<button class="go" data-a="fight:${id}">${ICON.key}Open lock ${opened + 1}</button>`
      : isNear
        ? `<button class="go" data-a="find:${boss.stop}">${ICON.key}Find a key</button>`
        : '';
  open(
    mid(
      `<div class="bossface">${ICON[prize]}${bossLocks(boss)}</div>`,
      `<h1>Super boss</h1>`,
      won
        ? ''
        : `<h2>Open ${locks - opened === 1 ? 'the last lock' : `${locks - opened} locks`} and ${who} moves in!</h2>`,
      p(words),
    ) +
      buttons +
      back,
  );
};
const fight = (id) => {
  const boss = bossOf(S.path, id);
  if (!boss?.canPlay) return;
  close();
  tab = 'desk';
  cave = room = null;
  duel = id;
  $('room').innerHTML = caveWall(boss.stop, boss.prize);
  wall = '';
  const more = { cave: true, levels: [lockLevel(S.path, id)], boss: { locks: boss.locks, open: boss.open } };
  if (boss.won) more.boss = { locks: 1, open: 0 };
  startMath({ pack: boss.stop, lv: 1, n: 1, i: 0, stars: 0 }, more);
};
/* The map again, where the boss is. */
const backToBoss = () => {
  const at = `[data-a="boss:${duel}"]`;
  duel = '';
  render();
  document.querySelector(at)?.scrollIntoView({ block: 'center' });
};
/* What is behind the locks is hers from the moment the last one opens. The sheet only tells her. */
const lockOpened = () => {
  const id = duel;
  const { pay, won } = openLock(S.path, id);
  S.pts += pay;
  givePrizes();
  backToBoss();
  bump();
  World.coin();
  const boss = bossOf(S.path, id);
  const more = boss.canPlay && !boss.won && canExplore();
  const title = won
    ? `The ${titled(boss.prize).toLowerCase()} is yours!`
    : pay < LOCK_PAY
      ? 'You solved it!'
      : 'The lock is open!';
  open(
    `<div class="treasure"><h1>${title}</h1><div class="bossface">${ICON[boss.prize]}${bossLocks(boss)}</div><h2>+${coins(pay)}</h2></div>${
      won && !asleep()
        ? `<button class="go" data-a="afterboss:visit:${boss.prize}">Play together</button>`
        : more
          ? `<button class="go" data-a="afterboss:fight:${id}">${ICON.key}Next lock</button>`
          : ''
    }<button class="go ${won || more ? 'alt' : ''}" data-a="afterboss">To the map</button>`,
  );
};
/* Also for who won before the prize was something else. */
const givePrizes = () => {
  for (const prize of prizesOf(S.path)) if (!has(prize)) S.decor.own.push(prize);
};
/* As after any other room, the trail comes first and may bring a present. */
const afterBoss = (then, k) => {
  close();
  if (!stamped()) cheer();
  else render();
  if (then && !sheet && !$('ui').classList.contains('off')) A[then](k);
};
/* A parent tries one question from her skill list. It earns nothing and saves nothing. */
let trying = false;
const tryOut = (stop, number) => {
  close();
  trying = true;
  startMath({ pack: stop, lv: number, n: 1, i: 0, stars: 0 }, { met: [] });
};
const tried = () => {
  trying = false;
  render();
};
/* Any math finished today is one more day on the trail, however little. */
const stamp = () => {
  if (stamped() || !S.path.today.rooms) return false;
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
    return rows(
      SHELVES.map(({ id, name }) => [
        name,
        decorBy((k) => isToy(k) && shelfOf(k) === id && (isForSale(k) || has(k))),
      ]),
    );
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
  if (S.pts < c || has(k) || (isDecor(k) && !isForSale(k))) return;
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
      `<div class="row"><button class="go alt" data-a="close">Shop more</button><button class="go" data-a="tab:home">Go home</button></div>`,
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
/* ---------- Play market: the same cooking and selling, for leaves, whenever she has a ticket ----------
   Tickets come from math rooms, see tickets.js. Nothing here touches her coins, her ingredients or the day's real
   market. All that stays is the stickers. A ticket is for one whole game: what she left halfway waits for her. */
let pretending = false, // whether the game on screen is a pretend one
  stall = null, // the pretend stall: { r, cooked, got, sold, helped, right, fresh }
  turn = Math.floor(Math.random() * 15), // who comes, and what they want
  skill = 0; // how hard the change is, from her level at the real market
const playCard = () => {
  const { playing, tickets } = S;
  const note = playing
    ? `${COOK[playing.r].n} to ${playing.cooked ? 'sell' : 'cook'}`
    : tickets
      ? 'Just for fun'
      : 'Explore to get a ticket';
  return `<button class="job playmarket" data-a="playmarket">${ICON.leaf}<span><b>Play market</b>${note}</span><i class="tickets ${tickets ? '' : 'none'}" role="img" aria-label="${tickets} ticket${tickets === 1 ? '' : 's'}">${tickets}${ICON.ticket}</i></button>`;
};
/* Her pocket: the tickets she has, and the places that are still empty. */
const pocket = () =>
  `<div class="pocket" role="img" aria-label="${S.tickets} of ${MOST_TICKETS} tickets">${Array.from({ length: MOST_TICKETS }, (_, i) => `<i class="${i < S.tickets ? 'on' : ''}">${ICON.ticket}</i>`).join('')}</div>`;
const explore = `<button class="go" data-a="tab:desk">${ICON.map}Go exploring</button>`;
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
    !S.tickets
      ? `${mid(pocket(), '<h1>No tickets left</h1>', p('Finish a math room to get one.'))}${explore}${album()}${back}`
      : `${pocket()}<h1>What shall we cook?</h1><div class="pick leafy">${Object.entries(COOK)
          .map(([r, c]) => `<button data-a="playcook:${r}">${ICON[r]}${c.n}</button>`)
          .join('')}</div>${album()}${back}`,
  );
const readyToSell = () =>
  open(
    `${mid(big(stall.r), `<h1>${COOK[stall.r].n} are ready!</h1>`)}<button class="go leafy" data-a="playstand">${ICON.leaf}Open my stall</button>${back}`,
  );
/* Cooking starts with an empty stall. It may also be one that she left halfway and that a ticket is paid for. */
const emptyStall = ({ r, cooked }) => ({ r, cooked, got: 0, sold: 0, helped: 0, right: 0, fresh: [] });
const cookToPlay = () => {
  const { r } = S.playing;
  stall = emptyStall(S.playing);
  play('cook', { r, need: COOK[r].need, n: BATCH, pretend: true });
};
const openPlayStall = (price, fair) => {
  stall.cooked = false;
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
  S.playing = null; // the ticket is used up with the first sale
  stall.got += x.got;
  stall.sold += x.n;
  if (x.helped) stall.helped++;
  if (x.right) stall.right++;
  const sticker = stickerOf(x.who, stall.r);
  if (!S.stickers.includes(sticker)) {
    S.stickers.push(sticker);
    stall.fresh.push(sticker);
  }
  save();
};
const stallEmpty = () => {
  const { sold, got, fresh, helped, right } = stall;
  skill = clamp(skill + (helped ? -1 : right ? 1 : 0), 1, 3);
  tab = 'market';
  S.playing = null;
  render();
  open(
    `${mid(`<h1>${sold} sold!</h1>`, `<div class="took">${Money.leaves.html(got)}</div>`, fresh.length ? p(fresh.length === 1 ? 'A new sticker!' : `${fresh.length} new stickers!`) : '')}${album(fresh)}${asleep() ? '' : S.tickets ? `<button class="go leafy" data-a="playmarket">Play again${ICON.ticket}</button>` : explore}${back}`,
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

/* ---------- Her turn: the rules are in turn.js ----------
   Its end never cuts anything off. A lesson, cooking or a market round goes on to its end, and a sheet stays until she
   closes it, except one that only shows the time. Then the pet falls asleep. Math stays open if a parent chose that, and the coins from it wait. */
const NEAR = 5; // minutes before the end that the pet begins to yawn
const IDLE_MS = 12e4; // a phone that lies there untouched for this long isn't being played with
const WIND_DOWN_MS = 12e4; // how long a care game without an end may go on after her turn
const CARE = ['feed', 'bath', 'pet', 'sleep', 'play', 'wand'];
const asleep = () => isOver(S.turn),
  canExplore = () => isMathOpen(S.turn),
  nearEnd = () => minutesLeft(S.turn) <= NEAR,
  inGame = () => $('ui').classList.contains('off'),
  showsTime = () => !!($('dial') || $('playleft')), // the big clock or the hourglass is open
  minutes = (n) => `${n} minute${n === 1 ? '' : 's'}`;
let lastRoom = false; // the one room she may still do for her trail when math is closed too
/* Once the pet is asleep only math may start, and what she had begun may go on. */
const mayStart = (k, o) => {
  const begun = lastRoom || k === 'meet' || (k === 'market' && !!o?.pretend);
  const may = who !== 'kid' || !asleep() || begun || (k === 'math' && canExplore());
  lastRoom = false;
  return may;
};
/* The next room on her map, or the one she left halfway. */
const trailRoom = () => {
  const { now, at } = S.path;
  lastRoom = true;
  if (now && canPlayRoom(S.path, now.stop, now.room)) enterRoom(now.stop, now.room);
  else enterRoom(at, nextRoom(S.path, at) ?? roomsOf(S.path, at)[0]);
  lastRoom = false;
};
const inBed = () =>
  `<div class="inbed"><h1>${pet()} is asleep</h1><div class="giveback">${ICON.give}<b>${canExplore() ? 'Explore, or give the phone back' : 'Give the phone back'}</b></div>${stamped() || canExplore() || S.turn.closed ? '' : `<button class="go alt" data-a="trailroom">${ICON.map}One room for your trail</button>`}</div>`;
/* An hourglass with a ring that empties during her turn. She can tap it to see how long is left. It is not a moon,
   because the moon in the window means that it is night. */
const glassButton = () => {
  const left = minutesLeft(S.turn);
  if (left === Infinity) return '';
  return `<button class="pill round glass ${nearEnd() ? 'near' : ''}" data-a="glass" style="--v:${Math.round((left / S.turn.given) * 100)}%" aria-label="${minutes(left)} of play left">${ICON.hourglass}</button>`;
};
const playLeft = () => `${minutes(minutesLeft(S.turn))} of play left`;
const glass = () =>
  open(
    `${mid(big('hourglass'), `<h1 id="playleft">${playLeft()}</h1>`, p(`Then ${pet()} falls asleep.${S.turn.math ? ' Exploring uses no minutes.' : ''}`))}${back}`,
  );

/* Time counts while her side is on the screen and she is touching it. */
let touchedAt = performance.now(),
  beatAt = performance.now(),
  unsaved = 0,
  lateMs = 0;
for (const name of ['pointerdown', 'pointermove', 'keydown'])
  addEventListener(name, () => (touchedAt = performance.now()), { capture: true, passive: true });
const warn = (before) => {
  const after = minutesLeft(S.turn);
  const passed = (n) => before > n && after <= n;
  const busy = inGame() || (sheet && !showsTime());
  const isNear = passed(NEAR) || passed(1);
  if (after && isNear) World.yawn();
  if (after ? isNear : before && busy)
    toast(
      after
        ? `${pet()} is getting sleepy. ${after} more minute${after === 1 ? '' : 's'}`
        : `${pet()} is ready for bed. Finish this first`,
    );
};
const inMath = () => (inGame() ? World.mode() === 'math' : tab === 'desk');
const countPlay = (ms) => {
  if (S.turn.math && inMath()) return;
  const before = minutesLeft(S.turn);
  spend(S.turn, ms);
  World.turn(minutesLeft(S.turn));
  if ($('playleft')) $('playleft').textContent = playLeft();
  unsaved += ms;
  if (unsaved > 1e4 || asleep()) {
    unsaved = 0;
    save();
  }
  warn(before);
};
const goToBed = (ms) => {
  if (inGame()) lateMs += ms;
  if (showsTime()) close();
  const settled = shown === 'bed' || (tab === 'desk' && canExplore());
  if (inGame() && CARE.includes(World.mode()) && lateMs > WIND_DOWN_MS) World.leave();
  else if (!inGame() && !sheet && !settled) render();
};
const beat = () => {
  const t = performance.now(),
    ms = Math.min(5e3, t - beatAt); // a phone that was put away skips beats, which isn't play
  beatAt = t;
  if (document.hidden || stale) return;
  lookIn(S.turn, Date.now());
  tellTime();
  if (who !== 'kid' || !S.picked) return;
  if (asleep()) return goToBed(ms);
  lateMs = 0;
  if (t - touchedAt < IDLE_MS) countPlay(ms);
};

/* Handing over the phone, first thing after the PIN: math or not, then a tap on the minutes goes to her side. */
const turnState = () => {
  const left = minutesLeft(S.turn);
  if (!left) return `Her turn is over. ${canExplore() ? 'Math is still open.' : `${pet()} is asleep.`}`;
  return left === Infinity ? 'She has no limit now.' : `She has ${minutes(left)} left.`;
};
const turnCard = () =>
  `<section class="turn"><h2>Hand over the phone</h2><div class="ask"><p class="note" role="status">${turnState()}</p>${!canExplore() ? '' : '<button class="small" data-a="endturn">End it now</button>'}</div><button class="ask" role="switch" aria-checked="${S.turn.math}" data-a="freemath:${S.turn.math ? 0 : 1}"><span>Math has no time limit</span><i class="switch"></i></button><div class="row">${TURNS.map((n) => `<button class="go" data-a="turn:${n}">${n ? `${canAdd(S.turn) ? '+' : ''}${n} min` : 'No limit'}</button>`).join('')}</div></section>`;

/* ---------- Parent side ---------- */
const asking = () => S.pin && !resetting;
const keys = (press, rub) =>
  `<div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-a="${press}:${n}">${n}</button>`).join('')}<span></span><button data-a="${press}:0">0</button><button data-a="${rub}" aria-label="Delete">←</button></div>`;
const pad = () =>
  open(
    `<div class="mid"><h1>${asking() ? 'For grown-ups' : first ? 'Same numbers again' : resetting ? 'Choose 4 new numbers' : isSetup ? 'Grown-ups: choose 4 numbers' : 'Choose 4 numbers'}</h1></div>${asking() ? '' : p(isSetup ? 'They open the parent side, where you set her play time.' : 'Only grown-ups should know them.')}<div class="pin" aria-label="${pin.length} of 4">${[0, 1, 2, 3].map((i) => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join('')}</div>${keys('key', 'rub')}${asking() ? '<button class="go alt" data-a="forgot">Forgot the PIN?</button>' : ''}${back}`,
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
  chest = null;
  who = 'grown';
  // Until her level is chosen or she has played, that is the first thing to do here.
  tab = asleep() || S.path.asked || Object.keys(S.path.rooms).length ? 'front' : 'math';
  render();
};
/* The parent side is one page with what a parent does every day. Everything else is behind Her math and Settings. */
const PARENT_PAGES = {
  front: ['Grown-ups', ''],
  habits: ['Habits', 'front'],
  math: ['Her math', 'front'],
  settings: ['Settings', 'front'],
  prices: ['Money', 'settings'],
};
const row = (action, icon, title, note) =>
  `<button data-a="${action}">${icon}<span><b>${title}</b>${note}</span><i aria-hidden="true">›</i></button>`;
const habitFace = (h) => `${ICON[h.ic]}${esc(h.name)}${coins(h.pts)}`;
const habitButton = (h) =>
  `<button data-a="give:${h.id}" class="${h.n ? 'got' : ''}">${habitFace(h)}${h.n ? `<i aria-label="Given ${h.n} today">${h.n > 1 ? h.n : '✓'}</i>` : ''}</button>`;
const notSaving = () =>
  storage.working()
    ? ''
    : `<p class="warn">This phone isn't saving right now. Private browsing or a full phone can cause that.</p>`;
const front = () =>
  `<div class="page">${updateReady() ? newVersion() : ''}${notSaving()}${turnCard()}<div class="title"><h2>Good habits</h2><button class="small" data-a="tab:habits">Change</button></div>${S.paid.length ? `<div class="wait"><span>${coins(total())} waiting for her</span><button data-a="undo">Undo last</button></div>` : ''}<div class="habits">${S.habits.map(habitButton).join('')}</div><div class="rows">${row('tab:math', ICON.math, 'Her math', mathNews(S.path))}${row('tab:settings', ICON.gear, 'Settings', 'Pet, prices, backup and updates')}</div></div>`;
const habits = () =>
  `<div class="page"><p class="note">Tap one to change its name, picture or coins.</p><div class="habits">${S.habits.map((h) => `<button data-a="habit:${h.id}">${habitFace(h)}</button>`).join('')}<button data-a="habit:0">${ICON.plus}Add your own</button></div></div>`;
const PICS = ['star', 'shirt', 'bath', 'teeth', 'help', 'tidy', 'write', 'read'];
const habit = () =>
  open(
    `<h1>${B.id ? 'Edit habit' : 'New habit'}</h1><div class="f"><label for="hname">What did she do?</label><input id="hname" maxlength="30" value="${esc(B.name)}" placeholder="Fed the cat" autocomplete="off"></div><div class="chips ic">${PICS.map((k) => `<button data-a="hic:${k}" aria-label="${k} picture" aria-pressed="${B.ic === k}">${ICON[k]}</button>`).join('')}</div><div style="display:grid;justify-content:center">${step('hp', Money.face(B.pts))}</div><button class="go" data-a="hsave">Save</button><div class="row">${B.id ? '<button class="go alt" data-a="hdel">Remove</button>' : ''}${back}</div>`,
  );
/* A skill from the list: make it the quest, or see for yourself what it is. */
const skillSheet = (stop, number) => {
  const skill = skillOf(stop, number);
  const isPicked = S.path.picks.includes(skill);
  const waits = isPicked && !isReady(S.path, skill);
  open(
    `${mid(big('gift'), `<h1>${esc(getPack(stop).levels[number - 1].name)}</h1>`, p(isPicked ? (waits ? 'It becomes the daily quest once her map gets there.' : 'You picked this for the daily quest.') : `From ${esc(stopName(stop))}.`))}<button class="go" data-a="${isPicked ? 'unpick' : 'pick'}:${stop}:${number}">${isPicked ? 'Take it off' : 'Make it the daily quest'}</button><button class="go alt" data-a="try:${stop}:${number}">Try one yourself</button>${back}`,
  );
};
const math = () => {
  if (quiz) return questions(quiz);
  const quest = questOn(S.path, today());
  const trailDay = S.lost ? `Day ${S.trail}. She lost ${inDays(S.lost)}` : `Day ${S.trail}`;
  return `<div class="page">${journeyView(S.path)}${questView(quest)}${oldLessonsView(S.tasks, S.path)}${skillsView(S.path, quest)}<div class="rows">${row('levels', ICON.map, 'Change her level', 'Move her on the map')}${row('trails', ICON.star, '7-day trail', trailDay)}</div>${howItWorks(Money.text)}</div>`;
};
const inDays = (n) => `${n} ${n === 1 ? 'day' : 'days'}`;
const levelSheet = () => {
  const i = STOPS.indexOf(S.path.at);
  open(
    `<h1>Her level</h1><p>${esc(stopName(S.path.at))}, level ${landOf(S.path.at).stage}</p><div class="row"><button class="go alt" data-a="move:-1" ${i ? '' : 'disabled'}>Back a cave</button><button class="go alt" data-a="move:1" ${STOPS[i + 1] ? '' : 'disabled'}>Ahead a cave</button></div><button class="go alt" data-a="questions">Answer the 3 questions</button>${done}`,
  );
};
const trailSheet = () =>
  open(
    `<h1>7-day trail: day ${S.trail}</h1><p class="note">One room of math adds the day. If she did it on another phone, add today here.</p><button class="go alt" data-a="addday" ${stamped() || S.trail >= 6 ? 'disabled' : ''}>${stamped() ? 'Today is on it' : 'Add today'}</button>${S.lost ? `<button class="go alt" data-a="regain">Bring back the lost ${inDays(S.lost)}</button>` : ''}${done}`,
  );
/* Three bites, a bath and the light. */
const dayCost = () => Math.round(S.price.berry + S.price.soap / 5 + S.price.power / 5);
/* What the playroom costs, told in puzzles, because that is what a parent can judge. */
const inPuzzles = ({ id, name }) => {
  const puzzles = Object.keys(DECOR)
    .filter((k) => shelfOf(k) === id && isForSale(k))
    .map((k) => Math.max(1, Math.round((priceOf(k) / ROOM_COINS) * PUZZLES_IN_ROOM)));
  return `<tr><td>${name}</td><td style="text-align:right">${Math.min(...puzzles)} to ${Math.max(...puzzles)} puzzles</td></tr>`;
};
const decorPrices = () =>
  `<div class="f"><h2>Toys, walls and floors</h2>${chips('decorcost', { low: 'Cheaper', normal: 'Normal', high: 'Dearer' }, S.decor.cost)}<table class="prices">${SHELVES.map(inPuzzles).join('')}</table><p class="note">With coins from new rooms only. Habits and the market make it quicker.</p></div>`;
const prices = () =>
  `<div class="page"><div class="rows">${row('money', ICON.money, esc(Money.set.name), 'Change the currency')}</div><p class="note">A new room on the map pays ${Money.text(6)} to ${Money.text(10)}. Food, soap and light for a normal day cost about ${Money.text(dayCost())}.</p>${decorPrices()}<details class="more" data-keep="prices"><summary>Price of each thing</summary><table class="prices">${Object.entries(
    ITEMS,
  )
    .map(
      ([k, [n, , , q]]) =>
        `<tr><td style="width:44px">${ICON[k]}</td><td>${n}${q ? `<br><span class="note">${q} ${UNIT[k] || 'in a bag'}</span>` : ''}</td><td>${step('cost:' + k, Money.face(S.price[k]))}</td></tr>`,
    )
    .join('')}</table></details></div>`;
/* ---------- Settings: set once, then left alone ---------- */
const MARKET = { day: 'Open every day', after: 'After math', off: 'Closed' };
const PRICER = { auto: 'She does, after 3 days', on: 'She does now', off: 'The game' };
const chips = (action, names, on) =>
  `<div class="chips">${Object.entries(names)
    .map(([k, name]) => `<button data-a="${action}:${k}" aria-pressed="${on === k}">${name}</button>`)
    .join('')}</div>`;
const marketSheet = () =>
  open(
    `<h1>Market</h1>${chips('mkt', MARKET, S.mkt)}<p class="note">It opens once a day, for 4 customers. The play market pays in leaves, not coins. Each time uses a ticket, and she gets one or two for every math room. Closed shuts both.</p><h2>Who sets the price?</h2>${chips('ask', PRICER, S.ask)}${done}`,
  );
const petSheet = () =>
  open(
    `<h1>Pet on this phone</h1>${faces('adopt', S.cur)}<p class="note">Each phone can have a different pet. She keeps everything she has.</p>${back}`,
  );
const safeSheet = () =>
  open(
    `<h1>Backup</h1><p class="note">Her progress is on this phone only. A backup code holds all of it, in case you change phones.</p>${notSaving()}<button class="go" data-a="backup">Copy a backup code</button><button class="go alt" data-a="restore">Use a backup code</button>${storage.copies().length ? '<button class="go alt" data-a="copies">Go back to an earlier day</button>' : ''}${back}`,
  );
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
  `<div class="wait"><span>A new version is ready</span><button data-a="update" ${updating ? 'disabled' : ''}>${updating ? 'Updating...' : 'Update'}</button></div>`;
const appSection = () =>
  `<section class="f"><h2>The app</h2><p class="note">Version ${versionName()}. ${offlineReady() ? 'Works without internet.' : 'Not ready for offline yet. Keep it open for a moment with internet on.'}${isInstalled() ? '' : " This is the browser. The Home Screen app keeps its own progress, so what she earns here won't show there."}</p><button class="go ${updateReady() ? '' : 'alt'}" data-a="update" ${updating ? 'disabled' : ''}>${updating ? 'Looking for a new version...' : updateReady() ? 'Update now' : 'Check for updates'}</button><p class="note" role="status">${updateNote || `${updateReady() ? 'A new version is ready. ' : ''}Updating keeps her coins, pets and everything else.`}</p></section>`;
const settings = () =>
  `<div class="page"><div class="rows">${row('petchoice', ICON['red-paw'], 'Pet on this phone', pet())}${row('tab:prices', ICON.price, 'Money and prices', esc(Money.set.name))}${row('selling', ICON.market, 'Market', MARKET[S.mkt])}${row('safe', ICON.home, 'Backup', 'Save or bring back her progress')}</div>${appSection()}<details class="more" data-keep="testing"><summary>For testing</summary><button class="go alt" data-a="nextday">Next day</button></details></div>`;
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
/* On a new phone the PIN comes before she plays, or she would be the first to tap the gear and choose it. It opens
   the parent side, which begins with her level. */
const askPin = () => {
  pin = first = '';
  isSetup = true;
  pad();
};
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
  if (isNew && !S.pin) askPin();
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
  front,
  habits,
  math,
  settings,
  prices,
};
const parentBar = () => {
  const [title, up] = PARENT_PAGES[tab];
  return `<div class="bar">${up ? `<button class="up" data-a="tab:${up}" aria-label="Back to ${PARENT_PAGES[up][0]}">‹</button>` : ''}<h1>${title}</h1><button class="pill" data-a="kid">Back to ${pet()}</button></div>`;
};
let shown = '',
  wasAwake = false, // a short tune plays when the pet falls asleep, once for each turn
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
    over = kid && asleep(),
    inbed = over && !(tab === 'desk' && canExplore());
  if (inbed) {
    tab = place = 'home';
    moving = '';
    cave = null;
  }
  const see = kid && tab === 'home',
    inside = see && place !== 'home',
    v = $('view'),
    keep = v.scrollTop,
    id = inbed ? 'bed' : [who, tab, aisle, cave, quiz?.step].join(),
    slid = v.querySelector('.things')?.scrollLeft;
  document.body.className = [
    kid ? '' : 'grown',
    S.room === 'unicorn' ? 'unicorn' : '',
    see && !inbed && !S.stock.power ? 'dim' : '',
  ]
    .join(' ')
    .trim();
  $('ui').className = see ? 'see' : onMap() ? 'map' : '';
  if (inbed) World.bed();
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
  World.drowsy(clamp(1 - (minutesLeft(S.turn) - 1) / NEAR, 0, 1));
  World.turn(minutesLeft(S.turn));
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
      ? `<div class="bar"><div class="pill" id="purse" aria-label="${Money.text(S.pts)}" style="${Money.set.sign ? 'padding-left:14px' : ''}">${Money.purse(S.pts)}</div>${onMap() ? trailButton() : ''}<div style="display:flex;gap:8px">${see && !inbed ? `${glassButton()}<button class="pill round" data-a="friends" aria-label="Friends">${ICON['red-paw']}</button>` : ''}<button class="pill round" data-a="pin" aria-label="Grown-ups${updateReady() ? ', a new version is ready' : ''}">${ICON.gear}${updateReady() ? '<i class="dot"></i>' : ''}</button></div></div>`
      : parentBar(),
  );
  const unfolded = [...v.querySelectorAll('details[open]')].map((d) => d.dataset.keep);
  v.innerHTML = inbed ? inBed() : VIEW[tab]();
  if (shown === id) for (const d of v.querySelectorAll('details')) d.open = unfolded.includes(d.dataset.keep);
  v.scrollTop = shown === id ? keep : 0;
  if (slid) v.querySelector('.things')?.scrollTo(slid, 0);
  if (shown !== id && kid && tab === 'desk')
    v.querySelector('.here, .next')?.scrollIntoView({ block: 'center' });
  if (shown !== id) $('head').classList.remove('tucked');
  scrolled = v.scrollTop;
  shown = id;
  if (inbed && wasAwake) World.goodnight();
  if (inbed || !over) wasAwake = !inbed;
  $('tabs').hidden = !kid || (over && !canExplore());
  const n = stamped() ? 0 : 1;
  $('tabs').style.gridTemplateColumns = `repeat(${over ? 2 : S.mkt === 'off' ? 3 : 4},1fr)`;
  fill(
    'tabs',
    kid
      ? [
          ['desk', 'Explore', n],
          ['home', 'Home', 0],
          ...(over ? [] : [['shop', 'Shop', 0]]),
          ...(over || S.mkt === 'off' ? [] : [['market', 'Market', 0]]),
        ]
          .map(
            ([k, l, b]) =>
              `<button data-a="tab:${k}" ${tab === k ? 'aria-current="page"' : ''}>${ICON[k === 'desk' ? 'map' : k]}${l}${b ? `<i>${b}</i>` : ''}</button>`,
          )
          .join('')
      : '',
  );
  save();
};
let worn = '';
const hab = (i) => S.habits.find((h) => h.id === +i);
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
    quiz = cave = chest = null;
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
  quest() {
    const quest = questLeft();
    if (quest) enterRoom(quest.stop, quest.room);
  },
  trail,
  trailroom: trailRoom,
  glass,
  clock: wallClock,
  turn(n) {
    startTurn(S.turn, +n);
    A.kid();
  },
  endturn() {
    endTurn(S.turn);
    A.kid();
  },
  freemath(on) {
    S.turn.math = on === '1';
    if (S.turn.math) S.turn.closed = false;
    render();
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
  boss: bossSheet,
  fight,
  find(stop) {
    close();
    A.cave(stop);
  },
  afterboss: afterBoss,
  pin() {
    isSetup = false;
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
    quiz = cave = null;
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
  levels: levelSheet,
  trails: trailSheet,
  petchoice: petSheet,
  selling: marketSheet,
  safe: safeSheet,
  questions() {
    close();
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
    levelSheet();
  },
  about(stop, number) {
    skillSheet(stop, +number);
  },
  pick(stop, number) {
    const skill = skillOf(stop, number);
    const isLater = questOn(S.path, today())?.done;
    pick(S.path, skill);
    close();
    render();
    if (!isReady(S.path, skill)) toast('It waits until her map gets there');
    else toast(isLater ? "It is tomorrow's quest" : "It is today's quest");
  },
  unpick(stop, number) {
    unpick(S.path, skillOf(stop, number));
    close();
    render();
  },
  try(stop, number) {
    tryOut(stop, +number);
  },
  readlessons() {
    S.tasks = [];
    render();
  },
  addday() {
    if (stamped() || S.trail >= 6) return;
    S.trail++;
    S.last = S.stampedDay = today();
    render();
    trailSheet();
  },
  regain() {
    S.trail = Math.min(6, S.lost + S.trail);
    S.lost = 0;
    if (!stamped()) S.last = today() - 1;
    render();
    trailSheet();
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
    marketSheet();
  },
  ask(k) {
    S.ask = k;
    render();
    marketSheet();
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
    if (!S.playing) return playMarket();
    if (!S.playing.cooked) return cookToPlay();
    stall = emptyStall(S.playing);
    readyToSell();
  },
  playcook(r) {
    if (asleep() || !useTicket(S, r)) return;
    save();
    cookToPlay();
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
    if (who !== 'grown') return;
    render();
    if (tab !== 'settings') toast(updateNote);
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
  lookIn(S.turn, Date.now());
  clock();
  if (!$('ui').classList.contains('off')) {
    render();
    if (news) {
      toast(news);
      news = '';
    }
  }
};
/* A phone that is put away on the parent side comes back on hers, so nobody finds that side open. A code to copy or a
   form to fill in may need another app for a moment, so those wait a few minutes. */
const FORM_MS = 3e5;
let hidAt = 0;
const leaveParentSide = () => {
  if (who !== 'grown') return;
  if (trying) World.leave();
  N = null;
  A.kid();
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    hidAt = Date.now();
    if (!N && !$('code')) leaveParentSide();
    save();
    return;
  }
  if (Date.now() - hidAt > FORM_MS) leaveParentSide();
  wake();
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
  !sheet && !quiz && !N && tab !== 'habits' && !moving && !$('ui').classList.contains('off');

/** A new version is on the phone. Show the hint, unless something is going on: then the next screen shows it. */
export const onUpdateReady = () => {
  if (isIdle() && !updating) render();
};

Money.use(S.money, S.ownMoney);
lookIn(S.turn, Date.now());
givePrizes();
clock();
render();
if (!S.picked) welcome();
if (justUpdated()) news = `Updated to version ${versionName()}`;
if (news) {
  toast(news);
  news = '';
}
