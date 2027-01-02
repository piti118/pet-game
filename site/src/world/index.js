/* The 3D side: the pet on screen and every care game. app.js decides when each one starts.
   Nothing is saved here: it reports back through World.on. */
import { $ } from '../dom.js';
import { pet, shadeTo, at, DK, BODY, DARK } from './pets.js';
import {
  S,
  T,
  rnd,
  lin,
  V,
  R,
  min,
  cam,
  max,
  abs,
  random,
  calm,
  sin,
  mix,
  cos,
  hypot,
  blob,
  ballG,
  mat,
  sqrt,
  PI,
  exp,
  bgCol,
  floor,
  LIGHT,
  hemi,
  sun,
} from './scene.js';
import { OUT } from './outfits.js';
import {
  TX,
  burst,
  spark,
  FOODS,
  wishC,
  wishG,
  shower,
  soap,
  towel,
  drip,
  steam,
  floatBubble,
  starPath,
  bits,
} from './props.js';
import { PETS, KINDS, NEIGHBOURS } from '../catalog.js';
import { isPuzzle, makeQuestion, nextPuzzle } from '../exercises.js';
import { anotherLike } from '../puzzles/help.js';
import { lookOf, play } from '../puzzles/index.js';
import { Board } from './board.js';
import { swatch } from './papers.js';
import { createRoom, pictureOf } from './room.js';
import { part } from './build.js';
import { createHome } from './home.js';
import { petShadow } from './shade.js';
import { followTime, light as skyLight } from './sky.js';
import { createPlaces } from './places.js';
import { STEPS, createPace } from './pace.js';
import { FINE } from './look.js';
import { setVoice, tone, tada, squeak, wake, pop, yum, water, box, ac } from './sound.js';
import { LEAF, MIX, SHINY, TOPS, TREATS } from './kitchen.js';
import { ICON } from '../art.js';
import { Money } from '../money.js';

/* The app hands over what the pet wears and owns. Nothing is saved in this file. */
const SAVE = { wear: {}, pets: ['moko'], cur: 'moko', lv: 1 };
let cb = {},
  opt = {},
  paused = false,
  dim = false;
let who = 'Moko';
const say = (s) => {
  $('say').textContent = s.replaceAll('Moko', who);
};
const dots = (a, n) => {
  $('dots').innerHTML = a.map((x, i) => `<i class="${i < n ? 'ok' : i === n ? 'on' : ''}">${x}</i>`).join('');
};

/* What a pet does when poked, now and then, because of what it wears. */
const SHOWS_OFF = {
  cape: 'float',
  wings: 'flap',
  rwings: 'flap',
  ears: 'prance',
  phones: 'clap',
  party: 'spin',
  tiara: 'spin',
  horn: 'prance',
};
const pokeOf = () => {
  const own = Object.values(SAVE.wear)
    .map((k) => SHOWS_OFF[k])
    .filter(Boolean);
  return own.length && random() < 0.6 ? own[(random() * own.length) | 0] : P.c.poke;
};

let P = pet('moko');
S.add(P.g);
const dress = () => {
  for (const k in OUT) {
    OUT[k].visible = SAVE.pets.includes(P.kind) && Object.values(SAVE.wear).includes(k);
    P.head.add(OUT[k]);
  }
  P.head.add(mark);
};
const setPet = (k) => {
  S.remove(P.g);
  P = pet(k);
  S.add(P.g);
  who = PETS[k].n;
  setVoice(P.c.v);
  shadeTo(P, 1);
  dress();
};
const RAIN = [0xff9fb0, 0xffd36b, 0xa8e08f, 0x9fd4ff, 0xc9b3ff];
/* ---------- Shared state ---------- */
let W = 1,
  H = 1,
  mode = 'home',
  down = false,
  pid = null,
  idle = 9,
  tint = lin(0xfff1ee),
  tintT = 0,
  act = null,
  busy = 0,
  face = '',
  lid = 1,
  want = 0,
  lookY = 1.12,
  size = 1,
  pull = 0,
  press = 0,
  joy = 0,
  wet = 0,
  dark = 0,
  fluff = 0;
const spr = { x: 0, vx: 0, sq: 0, vs: 0, rx: 0, vr: 0 },
  ptr = new T.Vector2(),
  look = new T.Vector2(),
  hold = V(0, 0, 1.5),
  plane = new T.Plane(V(0, 0, 1), -1.5),
  ray = new T.Raycaster(),
  px = { x: 0, y: 0, mv: 0 };
/* How the picture is drawn at the moment, one of STEPS. A slow phone gets a lighter one. */
let light = STEPS[0],
  drawn = 0;
const pace = createPace((step) => {
  light = step;
  FINE.value = step.grain;
  sun.castShadow = !!step.shadows;
  R.shadowMap.autoUpdate = step.shadows === 1;
  layout();
});
const layout = () => {
  W = $('game').clientWidth;
  H = $('game').clientHeight;
  R.setPixelRatio(min(devicePixelRatio, light.sharp));
  R.setSize(W, H, false);
  const L = $('line'),
    d = min(devicePixelRatio, 2);
  L.width = W * d;
  L.height = H * d;
  L.getContext('2d').setTransform(d, 0, 0, d, 0, 0);
  cam.aspect = W / H;
};
const camera = (dt) => {
  if (M[mode].camera) return M[mode].camera(dt);
  const z = max(8.6, 5 / min(cam.aspect, 1));
  cam.position.set(0, lookY + z * 0.13, z);
  cam.lookAt(0, lookY, 0);
  cam.updateProjectionMatrix();
};
const screen = (v) => {
  const q = v.clone().project(cam);
  return [((q.x + 1) / 2) * W, ((1 - q.y) / 2) * H];
};
const hit = () => {
  ray.setFromCamera(ptr, cam);
  ray.ray.intersectPlane(plane, hold);
  const h = ray.intersectObject(P.body)[0];
  return h ? P.head.worldToLocal(h.point.clone()) : null;
};
const later = [];
const after = (s, f) => later.push({ s, f, m: mode });
const chime = () => {
  for (let i = 0; i < 5; i++) tone(900 + i * 120, 0.12, 0.06, 'triangle', 1300, 0.5 + i * 0.07);
};
const leave = () => {
  go('home');
  cb.home?.();
};
const done = (k, msg) => {
  chime();
  say(msg);
  tada();
  burst('heart', 12);
  joy = 1.4;
  busy = 2.8;
  cb.done?.(k);
  after(2.8, leave);
};

/* ---------- The games ---------- */
const M = {};

const house = createHome(screen),
  places = createPlaces(TX.star);
/* Where each game happens. The rest happen at home, a little closer to the wall. */
const WHERE = {
  bath: 'bathroom',
  play: 'meadow',
  wand: 'meadow',
  meet: 'meadow',
  sleep: 'night',
  cook: 'kitchen',
  market: 'market',
};
const setStage = (k) => {
  const atHome = k === 'home' || k === 'pet' || k === 'feed' || (k === 'math' && !opt.cave);
  // The pet sleeps under the sky that is really outside.
  places.show(k === 'bed' ? (skyLight.night > 0.5 ? 'night' : 'nap') : WHERE[k] || '');
  house.show(atHome, k === 'home' ? {} : { size: k === 'math' ? 0.95 : 1.18, front: false });
};
/* The buttons on the furniture belong to the app. Here they are put where the furniture is. */
let laid = '',
  framed = '';
const layButtons = () => {
  const key = [W, H, P.kind].join(),
    fresh = laid !== key,
    all = [...document.querySelectorAll('[data-spot]')].filter((e) => fresh || !e.style.width);
  if (all.length) {
    const spots = house.spots(),
      top = $('view').getBoundingClientRect().top - $('game').getBoundingClientRect().top;
    for (const e of all) {
      const [x0, y0, x1, y1] = spots[e.dataset.spot];
      Object.assign(e.style, {
        left: `${x0}px`,
        top: `${y0 - top}px`,
        width: `${x1 - x0}px`,
        height: `${y1 - y0}px`,
      });
    }
    laid = key;
  }
  const bubble = $('say2');
  if (!bubble) return;
  const [x, y] = screen(V(P.g.position.x, P.c.base * HOME.s * 2 + 0.24, 0)),
    from = $('view').getBoundingClientRect().top - $('game').getBoundingClientRect().top;
  bubble.style.left = `${x}px`;
  bubble.style.top = `${y - from}px`;
};

// Home: no game here. Moko potters about, enjoys being petted, and hints at what it would like.
let roam = 0,
  roamT = 3,
  trick = 6;
$('back').innerHTML = ICON.home + 'Home';
/* Small things that happen in the room by themselves: bubbles from the tub, and dust that shines in the window light. */
const atHome = (dt) => {
  if (random() < dt * 0.7) floatBubble(rnd(-1, -0.55), 0.85, 1.6);
  if (dark < 0.2 && random() < dt * 0.9)
    spark('gleam', rnd(-1.1, 1.1), rnd(1.1, 2.9), rnd(-1.6, -0.6), {
      s: rnd(0.06, 0.13),
      vx: 0.05,
      vy: 0.06,
      l: 1.6,
    });
};
M.home = {
  camera() {
    const key = [W, H].join();
    if (framed === key) return;
    const free = $('view').getBoundingClientRect(),
      all = $('game').getBoundingClientRect();
    if (!free.height) return;
    framed = key;
    laid = '';
    // The names hang a little below the things, so they need some room too.
    house.camera(cam.aspect, (free.top - all.top + 22) / H, (all.bottom - free.bottom + 24) / H);
  },
  end() {
    cam.clearViewOffset();
  },
  go() {
    laid = framed = '';
    roam = 0;
    roamT = 3;
    trick = 5;
    $('back').hidden = $('top').hidden = true;
    dots([], 0);
  },
  move(l, sp) {
    if (!l) {
      press = 0;
      return;
    }
    press = 1;
    P.u.uT.value.copy(l);
    joy = min(1.4, joy + sp * 1.3);
    spr.vx += (l.x > 0 ? 1 : -1) * sp * 0.9 * (abs(l.x) > 0.5);
    if (joy > 0.5 && random() < sp * 3) spark('heart', P.g.position.x + rnd(-0.7, 0.7), 1.8, 1);
    roamT = 2.5;
    trick = 5;
  },
  up() {
    press = 0;
    if (px.mv < 12 && !act && hit()) act = { k: pokeOf(), t: 0 };
  },
  tick(dt, t, k) {
    if (!down && !calm) {
      if ((roamT -= dt) < 0) {
        roamT = rnd(3.5, 6);
        roam = rnd(-0.32, 0.32);
        look.set(rnd(-0.8, 0.8), rnd(-0.3, 0.4));
      }
      if ((trick -= dt) < 0 && !act) {
        trick = rnd(7, 11);
        const q = P.c.tricks,
          tired = random() < drowsy;
        act = { k: tired ? 'yawn' : q[(random() * q.length) | 0], t: 0 };
        squeak(tired ? 0.7 : rnd(1, 1.4));
      }
    }
    const d = roam - P.g.position.x;
    if (abs(d) > 0.02 && !down) {
      const w = P.c.walk;
      P.g.position.x += max(-w[0] * dt, min(w[0] * dt, d));
      spr.vx += P.kind === 'nori' ? d * dt * 5 : 0;
      if (!act) P.g.position.y = abs(sin(t * 9)) * w[1];
    } else P.g.position.y = mix(P.g.position.y, 0, k);
  },
  end() {
    $('back').hidden = $('top').hidden = false;
  },
};
$('back').addEventListener('click', () => {
  wake();
  pop();
  leave();
});

// Scratch: one itchy spot. The foot thumps faster as the finger gets closer.
let itch = V(0, 0, 0),
  warm = 0,
  scratch = 0,
  thump = 0,
  spots = 0,
  lastSpot = -1;
const mark = new T.Sprite(new T.SpriteMaterial({ map: TX.swirl, transparent: true, depthTest: false }));
mark.renderOrder = 9;
mark.visible = false;
const newItch = () => {
  const s = [
    [-0.62, 0.42],
    [0.62, 0.42],
    [0.05, 0.6],
    [-0.62, -0.6],
    [0.62, -0.6],
    [0, -0.62],
  ];
  let i;
  do i = (random() * s.length) | 0;
  while (i === lastSpot);
  lastSpot = i;
  const [a, b] = s[i];
  itch = at(a, b);
  mark.position.copy(at(a, b, 0.08));
  scratch = 0;
  mark.visible = true;
  say('It itches! Scratch the swirl');
};
M.pet = {
  go() {
    spots = 0;
    newItch();
    dots(
      [1, 2, 3].map(() => ICON.itch),
      0,
    );
  },
  move(l, sp) {
    if (!l || busy > 0) {
      press = 0;
      return;
    }
    press = 1;
    P.u.uT.value.copy(l);
    const d = l.distanceTo(itch);
    warm = max(0, 1 - d / 1.1);
    joy = min(1.3, joy + sp * 0.5);
    if (d < 0.5 && mark.visible) {
      scratch += sp;
      joy = min(1.4, joy + sp);
      if (random() < sp * 2.4) spark('heart', rnd(-0.8, 0.8), 1.9, 1);
      if (scratch > 1) {
        mark.visible = false;
        spots++;
        dots(
          [1, 2, 3].map(() => ICON.itch),
          spots,
        );
        spr.vs += 2;
        [1.2, 1.5, 1.8].forEach((h, i) => setTimeout(() => squeak(h), i * 110));
        if (spots < 3) {
          say('Ahhh, right there!');
          burst('heart', 7);
          busy = 1.1;
          after(1.1, newItch);
        } else done('pet', 'So much better!');
      }
    }
    spr.vx += (ptr.x > 0 ? 1 : -1) * sp * 0.7 * (abs(l.x) > 0.5);
  },
  up() {
    press = 0;
    warm = 0;
  },
  tick(dt, t) {
    thump += dt * (4 + warm * 24);
    if (!mark.visible) return;
    mark.scale.setScalar(0.46 * (1 + sin(t * 7) * 0.14) * (1 - min(1, scratch) * 0.55));
    mark.material.rotation -= dt * 2.5;
    // Until she touches it, Moko wriggles and looks at the itch.
    if (!down) {
      look.set(itch.x * 0.9, itch.y * 0.9);
      if (!calm && sin(t * 1.6) > 0.55) spr.vx += sin(t * 22) * dt * 9;
    }
  },
  end() {
    mark.visible = false;
  },
  hint: (t) => {
    if (!mark.visible) return null;
    const a = screen(mark.getWorldPosition(V(0, 0, 0)));
    return [a[0] + sin(t * 9) * 18, a[1] + cos(t * 9) * 8];
  },
};

// Eat: Moko wishes for a color. Every food works, and each has its own reaction.
let plate = [],
  round = 0,
  wish = '',
  grab = null,
  ate = [];
const larder = () => {
  const f = opt.food || {},
    k = Object.keys(FOODS).filter((k) => f[k] > 0);
  const fresh = k.filter((x) => !ate.includes(x));
  return (fresh.length > 1 ? fresh : k).sort(() => random() - 0.5).slice(0, 3);
};
const serve = () => {
  for (const f of plate) S.remove(f);
  const k = larder();
  if (!k.length) {
    done('feed', 'All eaten up!');
    return;
  }
  wish = k[(random() * k.length) | 0];
  plate = k.map((n, i) => {
    const g = new T.Group();
    FOODS[n].b(g);
    g.scale.setScalar(0.01);
    g.userData = { n, home: V((i - (k.length - 1) / 2) * 0.72, 0.24, 1.9) };
    g.position.copy(g.userData.home);
    S.add(g);
    return g;
  });
  wishC.material.color.copy(lin(FOODS[wish].c));
  wishG.scale.setScalar(0.01);
  say(k.length > 1 ? 'Moko dreams of this color' : 'Give Moko something to eat');
  dots(
    [1, 2, 3].map(() => ICON.berry),
    round,
  );
};
const eat = (f) => {
  const n = f.userData.n,
    F = FOODS[n],
    yes = n === wish;
  S.remove(f);
  plate = plate.filter((x) => x !== f);
  grab = null;
  yum();
  ate.push(n);
  if (opt.food) opt.food[n]--;
  cb.bite?.(n);
  busy = 2.7;
  face = 'chew';
  tint = lin(F.c).lerp(lin(0xfff1ee), 0.45);
  tintT = 2.6;
  after(0.55, () => {
    face = '';
    act = { k: F.act, t: 0 };
    say(F.say);
    if (yes) {
      burst('star', 12);
      tada();
    }
    squeak(yes ? 1.4 : 1);
  });
  round++;
  after(2.7, () => {
    if (round < 3) serve();
    else done('feed', 'Full tummy!');
  });
};
M.feed = {
  go() {
    round = 0;
    ate = [];
    serve();
  },
  down() {
    if (busy > 0) return;
    let b = 0.6;
    for (const f of plate) {
      const [x, y] = screen(f.position),
        d = (hypot(px.x - x, px.y - y) / W) * 2.7;
      if (d < b && !f.userData.fly) {
        b = d;
        grab = f;
      }
    }
    if (grab) {
      pop();
      px.mv = 0;
    }
  },
  up() {
    if (!grab) return;
    const a = screen(grab.position),
      b = screen(P.mouth.getWorldPosition(V(0, 0, 0)));
    if (px.mv < 14 || hypot(a[0] - b[0], px.y - b[1]) < W * 0.3) grab.userData.fly = true;
    grab = null;
  },
  tick(dt, t, k) {
    const m = P.mouth.getWorldPosition(V(0, 0, 0));
    want = 0;
    for (const f of plate.slice()) {
      const u = f.userData;
      f.scale.setScalar(mix(f.scale.x, f === grab ? 1.25 : 1.05, k));
      f.rotation.y += dt * 0.8;
      const to = u.fly ? m : f === grab ? hold : u.home;
      if (u.fly) {
        const d = f.position.distanceTo(m);
        f.position.lerp(m, min(1, dt * 7));
        f.position.y += dt * d * 1.5;
      } else f.position.lerp(to, min(1, k * 2));
      const d = hypot(f.position.x - m.x, f.position.y - m.y);
      if (f === grab || u.fly) {
        want = max(want, 1 - max(0, d - 0.3) / 0.8);
        look.set(f.position.x / 1.4, (f.position.y - 0.9) / 1.4);
        if (d < 0.3 && busy <= 0) {
          eat(f);
          break;
        }
      }
    }
    wishG.visible = busy <= 0;
    wishG.position.set(0.78, P.c.base + 1.45 + sin(t * 2) * 0.03, 0.6);
    wishG.scale.setScalar(mix(wishG.scale.x, 1, k));
  },
  end() {
    for (const f of plate) S.remove(f);
    plate = [];
    grab = null;
    wishG.visible = false;
  },
  hint: (t) => {
    const f = plate.find((x) => x.userData.n === wish);
    if (!f || busy > 0) return null;
    const a = screen(f.position),
      b = screen(P.mouth.getWorldPosition(V(0, 0, 0))),
      q = min(1, (t * 0.6) % 1.4);
    return [mix(a[0], b[0], q), mix(a[1], b[1], q)];
  },
};

// Bath: water, soap, water, towel. Each step moves differently.
let step = 0,
  prog = 0,
  foam = [],
  mud = [],
  bt = null,
  shaken = 0;
const FULL = [
  [0, 'Moko is muddy! Get the shower', ICON.shower],
  [1, 'Now the soap. Make it foamy', ICON.soap],
  [0, 'Shower again. Rinse it all off', ICON.shower],
  [2, 'Towel time! Rub Moko dry', ICON.towel],
];
const NEED = FULL.map((x) => x[0]),
  BS = FULL.map((x) => x[1]),
  BI = FULL.map((x) => x[2]),
  LAST = FULL.length - 1;
const TOOLS = [shower, soap, towel];
TOOLS.forEach((g, i) => {
  g.userData.home = V((i - 1) * 0.78, i === 2 ? 0.3 : 0.12, 1.9);
});
const bathStep = (n) => {
  step = n;
  prog = 0;
  shaken = 0;
  dots(BI, n);
  say(BS[n]);
  idle = 1;
  chips();
};
const nextStep = () => {
  busy = 1;
  tada();
  burst('star', 7);
  spr.vs += 1.6;
  water(false);
  press = 0;
  bt = null;
  face = '';
  if (step < LAST) after(1, () => bathStep(step + 1));
  else {
    dots(BI, 4);
    wet = 0;
    fluff = 1;
    for (let i = 0; i < 14; i++) spark('puff', rnd(-1.1, 1.1), rnd(0.3, 1.9), 1, { s: 0.6, l: 0.9 });
    act = { k: 'shake', t: 0 };
    done('bath', 'Poof! So fluffy');
  }
};
M.bath = {
  go() {
    bt = null;
    for (const [a, b] of [
      [-0.75, 0.3],
      [0.2, 0.62],
      [0.85, 0.12],
      [-0.2, -0.62],
      [0.6, -0.55],
      [-0.95, -0.25],
      [0.05, 0.3],
    ]) {
      const m = blob(P.head, 0x9c6b4a, 0.11, 0.08, 0.02, 0, 0, 0, { transparent: true, opacity: 0.8 });
      m.position.copy(at(a, b, 0.004));
      m.lookAt(P.head.localToWorld(m.position.clone().multiplyScalar(2)));
      m.castShadow = false;
      mud.push(m);
    }
    TOOLS.forEach((g) => {
      g.visible = true;
      g.position.copy(g.userData.home);
    });
    bathStep(0);
  },
  down() {
    if (busy > 0) return;
    let b = 0.6,
      p = null;
    for (const g of TOOLS) {
      if (!g.visible) continue;
      const [x, y] = screen(g.position),
        d = (hypot(px.x - x, px.y - y) / W) * 2.7;
      if (d < b) {
        b = d;
        p = g;
      }
    }
    if (!p) {
      say('Pick up the tool that wiggles');
      return;
    }
    if (p === TOOLS[NEED[step]]) {
      bt = p;
      pop();
      say(BS[step]);
    } else {
      p.userData.no = 0.5;
      tone(260, 0.16, 0.1, 'triangle', 190);
      act = { k: 'no', t: 0 };
      say('Not yet! Look for the one that wiggles');
    }
  },
  move(l, sp) {
    if (busy > 0 || !bt) return;
    if (bt === soap && l && sp > 0.002) {
      if (!foam.length) cb.soap?.();
      press = 0.4;
      P.u.uT.value.copy(l);
      if (foam.every((f) => f.position.distanceTo(l) > 0.17)) {
        const q = rnd(0.12, 0.2),
          f = blob(P.head, opt.soap === 'rain' ? RAIN[foam.length % 5] : 0xffffff, q, q, q, l.x, l.y, l.z, {
            transparent: true,
            opacity: 0.88,
            roughness: 0.25,
          });
        f.castShadow = false;
        foam.push(f);
        pop();
        if (foam.length % 2) floatBubble(l.x * size, P.c.base + l.y * size, 1.3);
        for (const m of mud) if (m.position.distanceTo(l) < 0.42) m.userData.off = 1;
      }
      prog = foam.length / 22;
      if (prog >= 1) for (const m of mud) m.userData.off = 1;
    }
    if (bt === towel && hold.y > 0.35) {
      prog += (abs(px.dx) / W) * 0.16;
      spr.vx += (px.dx / W) * 9;
      if (l) {
        joy = min(1.2, joy + sp);
        wet = min(wet, max(0, 1 - prog));
      }
    }
    if (prog >= 1 && bt !== shower) nextStep();
  },
  up() {
    press = 0;
    water(false);
    bt = null;
  },
  tick(dt, t, k) {
    TOOLS.forEach((g, i) => {
      const u = g.userData,
        next = busy <= 0 && !bt && i === NEED[step];
      u.no = max(0, (u.no || 0) - dt);
      const to =
        g === bt
          ? g === shower
            ? V(hold.x, max(P.c.base + 1.13, hold.y + 0.45), 1.15)
            : V(hold.x, hold.y, 1.55)
          : u.home.clone().setY(u.home.y + (next ? abs(sin(t * 5)) * 0.14 : 0));
      g.position.lerp(to, k * 1.6);
      g.scale.setScalar(mix(g.scale.x, g === bt ? 1 : i === 2 ? 0.55 : 0.8, k));
      g.rotation.z =
        g === bt && g === soap ? sin(t * 5) * 0.2 : next ? sin(t * 10) * 0.16 : u.no ? sin(t * 40) * 0.25 : 0;
    });
    const a = towel.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i),
        y = a.getY(i);
      a.setZ(i, sin(x * 7 + t * 4) * 0.04 - x * x * 0.5 - (y < 0 ? y * y * 0.3 : 0));
    }
    a.needsUpdate = true;
    towel.geometry.computeVertexNormals();
    face = bt && busy <= 0 ? 'happy' : '';
    if (bt === shower && busy <= 0) {
      water(true);
      for (let i = 0; i < 2; i++) drip(shower.position.x + rnd(-0.24, 0.24), shower.position.y - 0.15);
      if (abs(shower.position.x) < 1.25) {
        if (step === 0) {
          wet = min(1, wet + dt * 0.6);
          prog += dt * 0.45;
          spr.vx += sin(t * 20) * dt * 2;
        } else
          for (const f of foam)
            if (!f.userData.off && abs(f.position.x - shower.position.x) < 0.34) {
              f.userData.off = 1;
              pop();
            }
      }
      if (step === 2 && LAST === 3 && !foam.length) prog = 1;
      if (prog >= 1) nextStep();
    }
    if (step === LAST && busy <= 0 && tilt.shake > 1) {
      prog += dt * 0.9;
      wet = max(0, 1 - prog);
      spr.vx += sin(t * 34) * dt * 26;
      face = 'happy';
      if (random() < dt * 14) drip(rnd(-1.1, 1.1), rnd(0.6, 1.7));
      if (prog >= 1) nextStep();
    }
    for (let i = foam.length; i--;) {
      const f = foam[i];
      if (f.userData.off) {
        f.position.y -= dt * 1.6;
        f.material.opacity -= dt * 1.5;
        if (f.material.opacity <= 0) {
          P.head.remove(f);
          foam.splice(i, 1);
        }
      }
    }
    for (let i = mud.length; i--;) {
      const m = mud[i];
      if (m.userData.off) {
        m.material.opacity -= dt * 1.6;
        if (m.material.opacity <= 0) {
          P.head.remove(m);
          mud.splice(i, 1);
        }
      }
    }
  },
  end() {
    water(false);
    wet = 0;
    bt = null;
    for (const f of foam.splice(0)) P.head.remove(f);
    for (const m of mud.splice(0)) P.head.remove(m);
    TOOLS.forEach((g) => {
      g.visible = false;
    });
  },
  hint: (t) => {
    const a = screen(TOOLS[NEED[step]].userData.home),
      q = (t * 0.55) % 1.6,
      b = [W * 0.5 + (q > 1 ? sin(q * 22) * W * 0.14 : 0), H * (NEED[step] ? 0.5 : 0.36)],
      m = min(1, q * 1.4);
    return [mix(a[0], b[0], m), mix(a[1], b[1], m)];
  },
};

// Play: pull Moko down, let go, and catch the stars.
let fly = null,
  aim = null,
  stars = [],
  got = 0;
const FLOOR = 0;
const aimDots = [...Array(9)].map((_, i) => {
  const m = new T.Mesh(ballG, new T.MeshBasicMaterial({ color: 0xffffff }));
  m.scale.setScalar(0.07 - i * 0.004);
  m.visible = false;
  S.add(m);
  return m;
});
const launch = () => ({
  vx: max(-2.6, min(2.6, -aim.x * 2.6)),
  vy: (3.2 + min(1, aim.p) * 3.6) * P.c.jump,
});
M.play = {
  go() {
    got = 0;
    fly = null;
    aim = null;
    for (const [x, y] of [
      [-0.75, 1.7],
      [0.75, 1.7],
      [0, 2.2],
      [-0.7, 2.75],
      [0.7, 2.75],
    ]) {
      const s = new T.Sprite(new T.SpriteMaterial({ map: TX.star, transparent: true }));
      s.position.set(x, y, 0.5);
      s.scale.setScalar(0.42);
      S.add(s);
      stars.push(s);
    }
    say(P.c.hint);
    dots(
      stars.map(() => ICON.star),
      0,
    );
    chips();
  },
  down() {
    if (fly && P.c.flap && (fly.f || 0) < P.c.flap) {
      fly.f = (fly.f || 0) + 1;
      fly.vy = 3.7;
      act = { k: 'flap', t: 0.45 };
      tone(300, 0.14, 0.1, 'triangle', 620);
    }
    if (!fly && busy <= 0) {
      aim = { x: 0, p: 0, sx: px.x, sy: px.y };
      squeak(0.8);
    }
  },
  move() {
    if (aim) {
      aim.x = ((px.x - aim.sx) / W) * 3;
      aim.p = max(0, ((px.y - aim.sy) / H) * 4.5);
    }
  },
  up() {
    if (aim && aim.p > 0.12) {
      const v = launch();
      fly = { x: P.g.position.x, y: 0, ...v };
      tone(240, 0.35, 0.13, 'triangle', 900);
      spr.vs = 6;
    }
    aim = null;
  },
  tick(dt, t, k) {
    pull = mix(pull, aim ? min(1, aim.p) * 0.5 : 0, k * 2);
    aimDots.forEach((m, i) => {
      m.visible = !!aim && aim.p > 0.12;
      if (m.visible) {
        const v = launch(),
          q = (i + 1) * 0.1;
        m.position.set(P.g.position.x + v.vx * q, 0.5 + v.vy * q - (P.c.grav / 2) * q * q, 0.7);
      }
    });
    if (fly) {
      const push = tilt.on ? tilt.x * 7 : down ? max(-1, min(1, (px.x / W - 0.5) * 3)) * 5 : 0;
      fly.vx = max(-3.4, min(3.4, fly.vx + push * dt));
      fly.vy -= P.c.grav * dt;
      fly.x += fly.vx * dt;
      fly.y += fly.vy * dt;
      const e = max(0.8, (W / H) * 2.6 - 0.55);
      if (abs(fly.x) > min(e, 1.6)) {
        fly.x = (fly.x > 0 ? 1 : -1) * min(e, 1.6);
        fly.vx *= -P.c.wall;
        spr.vx += fly.vx;
        pop();
      }
      P.g.position.x = fly.x;
      P.g.position.y = max(0, fly.y);
      for (let i = stars.length; i--;) {
        const s = stars[i];
        if (hypot(s.position.x - fly.x, s.position.y - fly.y - P.c.base * 0.5) < 0.62) {
          S.remove(s);
          stars.splice(i, 1);
          got++;
          dots(
            [1, 2, 3, 4, 5].map(() => ICON.star),
            got,
          );
          box([523, 587, 659, 784, 1047][got - 1]);
          for (let j = 0; j < 6; j++)
            spark('star', s.position.x, s.position.y, 0.8, {
              s: 0.16,
              vx: rnd(-1.6, 1.6),
              vy: rnd(-0.6, 1.8),
              l: 0.7,
            });
        }
      }
      if (fly.y <= FLOOR && fly.vy < 0) {
        spr.vs = -fly.vy * -0.9;
        tone(200, 0.16, 0.14, 'sine', 90);
        if (fly.vy < -(P.c.floor ? 2.4 : 4)) {
          fly.vy *= -(P.c.floor || 0.35);
          fly.vx *= P.c.floor ? 0.95 : 0.5;
          fly.y = 0;
        } else {
          fly = null;
          if (!stars.length) done('play', 'You caught them all!');
        }
      }
    } else if (!aim) P.g.position.x = mix(P.g.position.x, 0, k * 0.4);
    stars.forEach((s, i) => {
      s.material.rotation = sin(t * 2 + i) * 0.2;
      s.scale.setScalar(0.42 + sin(t * 3 + i) * 0.03);
    });
  },
  end() {
    for (const s of stars.splice(0)) S.remove(s);
    aimDots.forEach((m) => {
      m.visible = false;
    });
    fly = aim = null;
    P.g.position.set(0, 0, 0);
    pull = 0;
  },
  hint: (t) => {
    if (fly) return null;
    const a = screen(V(P.g.position.x, 0.5, 0.5));
    return [a[0], a[1] + min(1, (t * 0.8) % 1.5) * H * 0.15];
  },
};

// Bubble toy: blow into the phone, or press and hold.
let bub = null,
  free = [],
  popped = 0,
  blew = 0;
const wand = new T.Group();
{
  const m = mat(0x5bb0ee, { look: 'gloss', roughness: 0.3 }),
    a = new T.Mesh(new T.TorusGeometry(0.2, 0.03, 12, 36), m),
    h = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.5, 12), m);
  h.position.y = -0.45;
  wand.add(a, h);
  wand.position.set(0, 0.55, 2);
  wand.visible = false;
  S.add(wand);
}
const bubble = () => {
  const g = new T.Group();
  const skin = new T.Sprite(new T.SpriteMaterial({ map: TX.bubble, depthWrite: false }));
  skin.scale.setScalar(2.1);
  g.add(skin);
  g.position.set(0, 0.55, 2.05);
  g.scale.setScalar(0.04);
  S.add(g);
  return g;
};
M.wand = {
  go() {
    popped = 0;
    wand.visible = true;
    say(mic.on ? 'Blow gently on the phone' : 'Press and hold to blow');
    dots(Array(5).fill(ICON.bubbles), 0);
    chips();
  },
  tick(dt, t, k) {
    if (busy > 0 && !free.length) return;
    const air = down || mic.level > 0.5;
    if (air && popped + free.length < 5) {
      bub = bub || bubble();
      blew += dt;
      const s = min(0.42, bub.scale.x + dt * 0.34);
      bub.scale.setScalar(s);
      bub.position.y = 0.55 + sin(t * 18) * 0.012;
      want = 0.4;
      water(true);
    } else {
      water(false);
      want = 0;
      if (bub) {
        if (bub.scale.x > 0.1) {
          bub.userData = { x: rnd(-0.6, 0.6), s: bub.scale.x };
          free.push(bub);
          tone(500, 0.25, 0.07, 'sine', 900);
        } else S.remove(bub);
        bub = null;
        blew = 0;
      }
    }
    for (let i = free.length; i--;) {
      const b = free[i],
        u = b.userData;
      b.position.y += dt * 0.95;
      b.position.x += (u.x - b.position.x) * dt * 1.3 + sin(t * 3 + i) * dt * 0.2;
      b.position.z = mix(b.position.z, 0.9, dt * 2);
      if (!down) look.set(b.position.x, 0.5);
      if (b.position.y > 1.55 && !u.j) {
        u.j = 1;
        act = { k: 'hop', t: 0 };
        squeak(1.3);
      }
      if (b.position.y > 2.05) {
        free.splice(i, 1);
        S.remove(b);
        pop();
        popped++;
        dots(Array(5).fill(ICON.bubbles), popped);
        for (let j = 0; j < 5 + u.s * 20; j++)
          spark('star', b.position.x, b.position.y, 1, {
            s: 0.14 + u.s * 0.2,
            vx: rnd(-1.5, 1.5),
            vy: rnd(-0.8, 1.4),
            l: 0.7,
          });
        if (popped === 5) done('play', 'Pop pop pop!');
      }
    }
  },
  end() {
    water(false);
    want = 0;
    wand.visible = false;
    if (bub) S.remove(bub);
    bub = null;
    for (const b of free.splice(0)) S.remove(b);
    micOff();
  },
  hint: (t) => (mic.on ? null : [W * 0.5, H * 0.62 + sin(t * 3) * 5]),
};

// Sleep: the line is the tune. Higher notes sit further right. It waits when the finger lifts.
const SONGS = [
    [
      [0, 1],
      [0, 1],
      [4, 1],
      [4, 1],
      [5, 1],
      [5, 1],
      [4, 2],
      [3, 1],
      [3, 1],
      [2, 1],
      [2, 1],
      [1, 1],
      [1, 1],
      [0, 2],
    ],
    [
      [2, 1],
      [1, 1],
      [0, 1],
      [1, 1],
      [2, 1],
      [2, 1],
      [2, 2],
      [1, 1],
      [1, 1],
      [1, 2],
      [2, 1],
      [4, 1],
      [4, 2],
    ],
  ],
  HZ = [262, 294, 330, 349, 392, 440],
  BEAT = 0.8;
let song = 0,
  ni = 0,
  zz = 0,
  asleep = false,
  on = 0,
  tune = 0,
  NT = [],
  END = 9;
const learn = () => {
  let b = 1.6;
  NT = SONGS[tune++ % SONGS.length].map(([n, d]) => {
    const q = { n, b, d };
    b += d;
    return q;
  });
  END = NT[NT.length - 1].b + 1;
};
const lane = (n) => 0.2 + (0.6 * n) / 5;
const lineX = (b) => {
  let i = 0;
  while (i < NT.length - 1 && NT[i + 1].b <= b) i++;
  const a = NT[i],
    c = NT[i + 1];
  if (!c || b < a.b) return lane(a.n);
  const s = max(0, (b - c.b + 0.8) / 0.8);
  return mix(lane(a.n), lane(c.n), s * s * (3 - 2 * s));
};
learn();
M.sleep = {
  go() {
    learn();
    song = 0;
    ni = 0;
    asleep = false;
    on = 0;
    say('Keep your finger on the line');
    dots([], 0);
  },
  down() {
    if (asleep) {
      asleep = false;
      squeak(1.3);
      leave();
    }
  },
  tick(dt, t, k) {
    if (asleep) {
      zz -= dt;
      if (zz < 0) {
        zz = 1.5;
        spark('z', 0.7, 1.7, 0.9, { vx: 0.25, vy: 0.45, l: 2.2, s: 0.34 });
        tone(130, 0.9, 0.035, 'sine', 95);
      }
      return;
    }
    const off = abs(px.x / W - lineX(song)),
      good = down && px.y > H * 0.3 && off < 0.14;
    on = mix(on, good ? 1 : 0, k);
    if (down) song += (dt / BEAT) * (good ? 1 : 0.3);
    while (ni < NT.length && NT[ni].b <= song) {
      box(HZ[NT[ni].n], good ? 0.16 : 0.04);
      if (good) {
        spr.vx += (ni % 2 ? 1 : -1) * 0.35;
        spark('star', (lineX(song) - 0.5) * 2.4, 0.1, 1.6, { s: 0.2, vy: 1.2, l: 0.8 });
      }
      ni++;
    }
    lid = max(0.22, 1 - (song / END) * 1.02);
    if (song >= END) {
      asleep = true;
      zz = 0;
      lid = 1;
      chime();
      cb.done?.('sleep');
      say('Shhh. Tap Moko to wake up');
    }
  },
  end() {
    asleep = false;
    lid = 1;
    $('line').getContext('2d').clearRect(0, 0, W, H);
  },
  hint: () => (asleep ? null : [lineX(song) * W, H * 0.72]),
};
/* In bed: her turn is over. Nothing here answers a tap, so there is nothing to stay for. */
let drowsy = 0; // from 0 to 1 as the end of her turn comes near
M.bed = {
  go() {
    asleep = true;
    zz = 1;
    $('back').hidden = $('top').hidden = true;
    dots([], 0);
  },
  tick(dt) {
    if ((zz -= dt) > 0) return;
    zz = 2.4;
    spark('z', 0.6, 1.5, 0.9, { vx: 0.2, vy: 0.4, l: 2.4, s: 0.3 });
  },
  end() {
    asleep = false;
    $('back').hidden = $('top').hidden = false;
  },
};
const drawLine = (t) => {
  const c = $('line').getContext('2d');
  c.clearRect(0, 0, W, H);
  if (mode !== 'sleep' || asleep) return;
  const y0 = H * 0.7,
    y1 = H * 0.46,
    S1 = (y0 - y1) / 3,
    ys = (b) => y0 - (b - song) * S1;
  const trace = () => {
    c.beginPath();
    for (let b = song - 2; b <= song + 3.02; b += 0.06) {
      const y = ys(b);
      if (y < H * 0.99) c.lineTo(lineX(b) * W, y);
    }
  };
  c.lineCap = c.lineJoin = 'round';
  const g = c.createLinearGradient(0, y1, 0, H * 0.86);
  g.addColorStop(0, '#ffe9a800');
  g.addColorStop(0.25, '#ffe9a8');
  g.addColorStop(0.8, '#ffe9a8');
  g.addColorStop(1, '#ffe9a800');
  c.strokeStyle = g;
  c.globalAlpha = 0.28;
  c.lineWidth = W * 0.13 > 70 ? 70 : W * 0.13;
  trace();
  c.stroke();
  c.globalAlpha = 1;
  c.lineWidth = 9;
  trace();
  c.stroke();
  for (const n of NT) {
    const y = ys(n.b);
    if (y > y1 + 14 && y < y0 - 6) {
      c.fillStyle = '#ffc21f';
      starPath(c, lineX(n.b) * W, y, n.d > 1 ? 19 : 14);
      c.fill();
    }
  }
  const x = down ? px.x : lineX(song) * W;
  c.fillStyle = on > 0.5 ? '#fff3c4' : '#ffffff';
  c.globalAlpha = 0.35 + on * 0.4;
  c.beginPath();
  c.arc(x, y0, 34 + on * 9 + sin(t * 6) * 3, 0, 7);
  c.fill();
  c.globalAlpha = 1;
  starPath(c, x, y0, 19 + on * 5);
  c.fillStyle = on > 0.5 ? '#ffc21f' : '#fff';
  c.fill();
};

const go = (k) => {
  M[mode].end?.();
  later.length = 0;
  mode = k;
  pace.rest();
  busy = 0;
  face = '';
  lid = 1;
  want = 0;
  press = 0;
  act = null;
  down = false;
  pid = null;
  tintT = 0;
  idle = 9;
  look.set(0, 0);
  P.g.position.set(0, 0, 0);
  const F = $('fade');
  F.classList.remove('go');
  void F.offsetWidth;
  F.classList.add('go');
  $('top').className = k === 'sleep' || (k === 'math' && opt.cave) ? 'night' : '';
  setStage(k);
  M[k].go();
  chips();
};

/* ---------- Phone sensors: always optional ---------- */
const tilt = { on: false, x: 0, shake: 0, seen: false, base: null },
  mic = { on: false, level: 0, s: null, an: null, buf: null };
let motionOff = !('DeviceMotionEvent' in window),
  micNo = !navigator.mediaDevices?.getUserMedia;
const onTilt = (e) => {
  if (e.gamma == null) return;
  tilt.seen = true;
  if (tilt.base === null) tilt.base = e.gamma;
  tilt.x = mix(tilt.x, max(-1, min(1, (e.gamma - tilt.base) / 28)), 0.3);
};
const onMove = (e) => {
  const a = e.acceleration;
  if (!a || a.x == null) return;
  tilt.seen = true;
  const g = hypot(a.x, a.y, a.z);
  if (g > 9) tilt.shake = min(2, tilt.shake + g * 0.03);
};
const motionOn = async () => {
  if (tilt.on) {
    tilt.on = false;
    tilt.x = 0;
    removeEventListener('deviceorientation', onTilt);
    removeEventListener('devicemotion', onMove);
    chips();
    return;
  }
  try {
    for (const C of [window.DeviceMotionEvent, window.DeviceOrientationEvent])
      if (C?.requestPermission && (await C.requestPermission()) !== 'granted') throw 0;
    tilt.on = true;
    tilt.seen = false;
    tilt.base = null;
    addEventListener('deviceorientation', onTilt);
    addEventListener('devicemotion', onMove);
    chips();
    setTimeout(() => {
      if (tilt.on && !tilt.seen) {
        motionOn();
        motionOff = true;
        chips();
        say("Tilt isn't available here. Use your finger");
      }
    }, 1500);
  } catch (e) {
    motionOff = true;
    chips();
    say('No tilt here. Use your finger');
  }
};
const micOff = () => {
  mic.s?.getTracks().forEach((t) => t.stop());
  mic.s = null;
  mic.on = false;
  mic.level = 0;
};
const micOn = async () => {
  if (mic.on) {
    micOff();
    chips();
    say('Press and hold to blow');
    return;
  }
  try {
    wake();
    const st = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    if (mode !== 'wand') {
      st.getTracks().forEach((t) => t.stop());
      return;
    }
    mic.s = st;
    mic.an = ac.createAnalyser();
    mic.an.fftSize = 1024;
    mic.buf = new Float32Array(1024);
    ac.createMediaStreamSource(st).connect(mic.an);
    mic.on = true;
    chips();
    say('Blow gently on the phone');
  } catch (e) {
    micNo = true;
    chips();
    say('No blowing here. Press and hold');
  }
};
// Any loud sound counts as blowing. It is only measured, never recorded.
const listen = (dt) => {
  tilt.shake = max(0, tilt.shake - dt * 1.6);
  if (!mic.on) return;
  mic.an.getFloatTimeDomainData(mic.buf);
  let e = 0;
  for (const v of mic.buf) e += v * v;
  mic.level = mix(mic.level, sqrt(e / 1024) > 0.07 ? 1 : 0, 0.25);
};
const chips = () => {
  const c = [],
    b = (k, i, l, p) =>
      c.push(`<button id="c-${k}" data-k="${k}" aria-pressed="${!!p}">${ICON[i]}${l}</button>`);
  if (!motionOff && (mode === 'play' || (mode === 'bath' && step === LAST)))
    b('tilt', 'tilt', mode === 'bath' ? 'Shake' : 'Tilt', tilt.on);
  if (!micNo && mode === 'wand') b('mic', 'blow', 'Blow', mic.on);
  $('chips').innerHTML = c.join('');
};
$('chips').addEventListener('click', (e) => {
  const k = e.target.closest('[data-k]')?.dataset.k;
  wake();
  if (k === 'tilt')
    motionOn().then(() => {
      if (tilt.on) say(mode === 'bath' ? 'Shake the phone to dry Moko' : 'Launch, then tilt to steer');
    });
  if (k === 'mic') micOn();
});

/* ---------- Friends ---------- */
const FACE = {};
const snaps = () => {
  const w = 200;
  R.setPixelRatio(1);
  R.setSize(w, w, false);
  const c = new T.PerspectiveCamera(30, 1, 0.1, 60),
    bg = S.background.clone();
  S.remove(P.g);
  for (const k of KINDS) {
    const q = pet(k);
    S.add(q.g);
    q.head.position.y = q.c.base;
    q.arcs.concat(q.sour).forEach((a) => {
      a.visible = false;
    });
    q.g.rotation.y = -0.22;
    c.position.set(0, q.c.base + 0.35, 5.4);
    c.lookAt(0, q.c.base - 0.02, 0);
    for (const a of [1, 0]) {
      shadeTo(q, a);
      S.background.set(a ? 0xffc9d2 : 0xe4dcf5);
      R.render(S, c);
      FACE[k + a] = R.domElement.toDataURL('image/jpeg', 0.9);
    }
    shadeTo(q, 1);
    q.g.rotation.y = 0;
    S.remove(q.g);
  }
  S.background.copy(bg);
  S.add(P.g);
  layout();
};

/* ---------- Treats: the math ----------
   She builds the answer instead of choosing one, so guessing doesn't pay.
   A wrong tray is counted out loud together and she fixes it; the star is for a tray that is right the first time.
   Puzzles bring their own board (board.js) and share the treats, stars and levels. */
let ses = null,
  mathSize = 0.5,
  mathLook = -0.5,
  streak = 0,
  slips = 0,
  lastN = null;
const Q = { kind: '', n: 0, c: 0, lock: false, helped: false, given: 0, cap: 10, share: [], pile: 0 };
/* A treat for each question, or in a cave a torch she lights. */
const progress = () =>
  opt.boss
    ? dots(Array(opt.boss.locks).fill(ICON.key), opt.boss.open + ses.i)
    : dots(Array(ses.n).fill(opt.cave ? ICON.torch : ICON.berry), ses.i);
/* `ses.old` is a puzzle from an earlier room that came back, `ses.now` a level just for this question. */
const level = () => ses.now || ses.old?.level || opt.levels[ses.at - 1];
/* In a mix any kind may come next. When the game picks her level, older puzzles come back now and then. */
const nextLevel = () => {
  const any = (n) => 1 + Math.floor(random() * n);
  if (!opt.mix) {
    const review = ses.auto && isPuzzle(opt.levels[SAVE.lv - 1]) && random() < 0.35;
    return review ? any(SAVE.lv) : SAVE.lv;
  }
  let at;
  do at = any(opt.levels.length);
  while (at === ses.at && opt.levels.length > 1);
  return at;
};
/* Boards differ in height. The pet stands right behind the panel, as big as the room above it allows. */
const standBehind = () => {
  const feet = screen(V(0, 0, 0))[1];
  const unit = feet - screen(V(0, 1, 0))[1];
  const top = $('dots').getBoundingClientRect().bottom - $('game').getBoundingClientRect().top;
  const floorAt = H - $('math').offsetHeight - 14;
  mathSize = max(0.22, min(0.56, (floorAt - top) / unit / 2.9));
  mathLook = lookY + (floorAt - feet) / unit;
};
/* The level this torch began with. An easier puzzle on the way doesn't change what her answers say about her. */
let asked = 0;
const newPuzzle = () => {
  const q = nextPuzzle(level());
  // A super boss never shows how.
  return { q, isNew: !opt.boss && !(opt.met || []).includes(lookOf(q)) };
};
/* Another one like it, for an example. What a super boss asks is only ever shown with smaller numbers. */
const anotherPuzzle = (q) =>
  anotherLike(q, () => nextPuzzle((opt.boss && !ses.training && play.easier(q)) || level()));
/* She is stuck: one level down, or in a mix something else. At the lowest level she sees an example again. */
const easierPuzzle = () => {
  const smaller = play.easier(Board.peek().q);
  if (smaller !== undefined) {
    if (opt.boss) ses.training = true;
    if (smaller) ses.now = smaller;
    return { q: newPuzzle().q, showFirst: !smaller };
  }
  if (ses.old) {
    ses.old = { ...ses.old, level: ses.old.easier };
    return { q: newPuzzle().q, showFirst: true };
  }
  const before = ses.at;
  ses.at = opt.mix ? nextLevel() : max(1, ses.at - 1);
  if (!isPuzzle(level())) ses.at = before;
  const { q, isNew } = newPuzzle();
  return { q, showFirst: isNew || ses.at === before };
};
const askPuzzle = () => {
  const { q, isNew } = newPuzzle();
  Q.kind = q.kind;
  Q.lock = false;
  $('math').classList.add('puzzle');
  progress();
  Board.ask(q, isNew ? anotherPuzzle(q) : null);
};
const ask = () => {
  ses.old = opt.old?.find(({ i }) => i === ses.i) || null;
  ses.now = null;
  ses.at = nextLevel();
  asked = ses.at;
  if (isPuzzle(level())) return askPuzzle();
  const { kind, n, given, cap, plates, pile } = makeQuestion(level(), lastN);
  Object.assign(Q, { kind, n, given, cap, pile, lock: false, helped: false, share: Array(plates).fill(0) });
  lastN = n;
  Q.c = Q.given;
  draw();
  const w = SAVE.pets.includes(P.kind) ? who : 'Friend';
  say(
    Q.kind === 'share'
      ? 'Share the cookies fairly'
      : Q.kind === 'more'
        ? `${w} wants ${n}. Add some more`
        : Q.kind === 'less'
          ? `Too many! ${w} wants ${n}`
          : `${w} wants ${n} strawberries`,
  );
};
const draw = (o = {}) => {
  progress();
  const berry = ICON.berry;
  if (Q.kind === 'share') {
    $('order').innerHTML = `<span class="pile">${ICON.cookies.repeat(Q.pile)}</span>`;
    const others = KINDS.filter((k) => k !== SAVE.cur && k !== P.kind),
      mine = (k) => FACE[k + (SAVE.pets.includes(k) ? 1 : 0)],
      F = [
        mine(SAVE.cur),
        mine(P.kind === SAVE.cur ? others[0] : P.kind),
        mine(others[P.kind === SAVE.cur ? 1 : 0]),
      ];
    $('work').innerHTML =
      `<div class="plates">${Q.share.map((c, i) => `<button data-s="${i}" id="s-${i}" aria-label="Plate ${i + 1}, ${c} cookies" class="${o.bad && c !== Q.n ? 'bad' : ''}"><img src="${F[i]}" alt="">${o.bad ? ' ' + c : ''}<span>${ICON.cookies.repeat(c)}</span></button>`).join('')}</div>`;
    $('acts').innerHTML =
      `<button id="undo">Take back</button><button id="serve" ${Q.pile ? 'disabled' : ''}>${ICON.bell}Ding!</button>`;
  } else {
    $('order').innerHTML =
      `<b>${Q.n}</b>${berry}${level().dots || Q.helped ? `<span class="pips">${'<i></i>'.repeat(Q.n)}</span>` : ''}`;
    let h = '';
    for (let f = 0; f < Q.cap / 10; f++)
      h += `<div class="frame ${Q.cap > 10 ? 'two' : ''}">${Array.from({ length: 10 }, (_, j) => {
        const i = f * 10 + j,
          on = i < Q.c;
        return `<button data-c="${i}" aria-label="${on ? 'Strawberry ' + (i + 1) + ', take one off' : 'Empty, add a strawberry'}" class="${o.add === i ? 'new' : ''}">${on ? berry : ''}${on && i < (o.count || 0) ? `<em>${i + 1}</em>` : ''}</button>`;
      }).join('')}</div>`;
    $('work').innerHTML = h;
    $('acts').innerHTML =
      `<button id="less" aria-label="Take one off">-1</button><button id="add">${berry}+1</button><button id="serve">${ICON.bell}Ding!</button>`;
  }
  if (Q.lock) for (const b of $('acts').children) b.disabled = true;
};
const put = (d) => {
  if (Q.lock) return;
  const c = Q.c + d;
  if (c < 0 || c > Q.cap) return;
  Q.c = c;
  tone(330 * 2 ** (c / 12), 0.16, 0.12, 'triangle');
  draw({ add: d > 0 ? c - 1 : -1 });
};
const deal = (i, d) => {
  if (Q.lock || (d > 0 && !Q.pile) || (d < 0 && !Q.share[i])) return;
  Q.share[i] += d;
  Q.pile -= d;
  tone(330 * 2 ** (Q.share[i] / 12), 0.16, 0.12, 'triangle');
  draw({ bad: Q.helped && !Q.pile });
};
const fill = () => shadeTo(P, SAVE.pets.includes(P.kind) ? 1 : min(1, opt.fill || 0));
/* Warmed up on a smaller one. The lock asks the same thing again, with new numbers. */
const trained = () => {
  const { rule } = Board.peek().q;
  act = { k: 'hop', t: 0 };
  ses.training = false;
  say('You can do it! Now the lock again');
  after(1.8, () => {
    ses.now = { ...opt.levels[ses.at - 1], about: [rule] };
    askPuzzle();
  });
};
/* She got it. A star when it was right the first time; the level moves after a few in a row. */
const treat = (helped) => {
  if (ses.training) return trained();
  const counts = ses.auto && !opt.mix && asked === SAVE.lv;
  act = { k: helped ? 'hop' : 'love', t: 0 };
  if (helped) {
    streak = 0;
    if (counts && ++slips >= 2) {
      slips = 0;
      SAVE.lv = max(1, SAVE.lv - 1);
    }
  } else {
    slips = 0;
    ses.stars++;
    tada();
    burst('star', 8);
    if (counts && ++streak >= (level().dots ? 1 : 2) && SAVE.lv < opt.levels.length) {
      SAVE.lv++;
      streak = 0;
    }
  }
  ses.i++;
  cb.order?.({
    right: !helped,
    i: ses.i,
    stars: ses.stars,
    lv: opt.mix ? 0 : SAVE.lv,
    old: ses.old?.skill,
  });
  if (isPuzzle(level())) progress();
  else draw();
  const word = opt.boss ? 'A lock is open!' : opt.cave ? 'A torch is lit!' : 'Yum!';
  say(`${word} ${helped ? 'You fixed it' : 'Just right'}`);
  if (ses.i < ses.n) {
    after(1.8, ask);
  } else {
    Q.lock = true;
    after(1.7, finish);
  }
};
const ring = () => {
  if (Q.lock) return;
  const right = Q.kind === 'share' ? !Q.pile && Q.share.every((c) => c === Q.n) : Q.c === Q.n;
  tone(1568, 0.7, 0.1);
  Q.lock = true;
  if (right) {
    draw({ count: Q.c });
    yum();
    face = 'chew';
    after(0.8, () => {
      face = '';
      treat(Q.helped);
    });
  } else {
    Q.helped = true;
    act = { k: 'no', t: 0 };
    say("Let's count together");
    if (Q.kind === 'share') {
      draw({ bad: true });
      after(1.2, () => {
        Q.lock = false;
        say('Make every plate the same');
        draw({ bad: true });
      });
      return;
    }
    let i = 0;
    const step = () => {
      i++;
      if (i <= Q.c) {
        draw({ count: i });
        tone(330 * 2 ** (i / 12), 0.2, 0.13, 'triangle');
        after(0.36, step);
      } else {
        Q.lock = false;
        say(Q.c < Q.n ? 'Not enough yet' : 'Too many');
        draw({ count: Q.c });
      }
    };
    after(0.4, step);
  }
};
const finish = () => {
  burst('heart', 14);
  tada();
  say(opt.boss ? 'Click! It opens' : opt.cave ? 'All lit! Look, treasure' : 'All yummy!');
  act = { k: 'spin', t: 0 };
  after(1.4, () => {
    const x = ses;
    go('home');
    cb.lesson?.(x);
  });
};
Board.setUp(
  {
    say,
    after,
    aloud: () => opt.aloud === true,
    drawn: standBehind,
    right(helped) {
      yum();
      face = 'chew';
      after(0.8, () => {
        face = '';
        treat(helped);
      });
    },
    wrong() {
      act = { k: 'no', t: 0 };
    },
    // Seen once is enough. The question mark brings the example back.
    shown() {
      const look = lookOf(Board.peek().q);
      if (!opt.met || opt.met.includes(look)) return;
      opt.met.push(look);
      cb.met?.(look);
    },
    another: anotherPuzzle,
    easier: easierPuzzle,
  },
  (k) => FACE[KINDS[k] + 1],
);
// A new friend steps out of the shadow and moves in.
M.meet = {
  go() {
    setPet(opt.kind);
    SAVE.cur = opt.kind;
    mathSize = 0.9;
    $('back').hidden = true;
    say(`${who} wants to be your friend!`);
    act = { k: 'spin', t: 0 };
    joy = 1.4;
    burst('star', 16);
    [0, 0.35, 0.7].forEach((w) =>
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.4, 0.09, 'triangle', f, w + i * 0.07)),
    );
    after(1.6, () => {
      act = { k: P.c.tricks[0], t: 0 };
      burst('heart', 14);
    });
    after(4, leave);
  },
};
M.math = {
  go() {
    ses = { n: opt.n, i: opt.i || 0, stars: opt.stars || 0, auto: !opt.lv, at: 0 };
    SAVE.lv = opt.lv || opt.auto || 1;
    setPet(opt.friend || SAVE.cur);
    fill();
    mathSize = 0.56;
    mathLook = -0.5;
    streak = slips = 0;
    lastN = null;
    $('math').hidden = false;
    $('dots').classList.toggle('torches', !!opt.cave);
    ask();
  },
  end() {
    $('math').hidden = true;
    Board.close();
    setPet(SAVE.cur);
  },
};
$('math').addEventListener('click', (e) => {
  wake();
  const b = e.target.closest('button');
  if (mode !== 'math' || isPuzzle(level()) || !b || b.disabled) return;
  if (b.id === 'add') put(1);
  else if (b.id === 'less') put(-1);
  else if (b.id === 'serve') ring();
  else if (b.dataset.c) put(+b.dataset.c < Q.c ? -1 : 1);
  else if (b.dataset.s) deal(+b.dataset.s, 1);
  else if (b.id === 'undo') deal(Q.share.indexOf(max(...Q.share)), -1);
});

/* ---------- Kitchen: mix, stir, bake, decorate. Nothing can burn or go wrong. ---------- */
const RAW = lin(0xfff0cf),
  DONE_AT = 4;
const table = new T.Group(),
  bowl = new T.Group(),
  oven = new T.Group();
let batterM, spoon, ovenGlow;
{
  const top = part(table);
  top.box(0xf0bd85, [7, 0.14, 1.75], [0, 0.49, 1.1], [0, 0, 0], 0.06);
  for (let i = -6; i <= 6; i++)
    top.box(0xe3aa70, [0.012, 0.004, 1.6], [i * 0.52, 0.562, 1.1], [0, 0, 0], 0.001);
  top.box(0xff9fb4, [6.8, 3.2, 1.4], [0, -1.18, 1.1], [0, 0, 0], 0.05);
  for (let i = -2; i <= 2; i++) {
    const x = i * 1.18;
    top.box(0xffb7c6, [1.06, 1.5, 0.07], [x, -0.98, 1.81], [0, 0, 0], 0.03);
    top.box(0xff9fb4, [0.82, 1.24, 0.03], [x, -0.98, 1.85], [0, 0, 0], 0.012);
    top.heart(0xffffff, 0.8, [x, -0.95, 1.86]);
  }
  // A board pulled out of the counter holds what goes into the bowl.
  top.box(0xf7d3a4, [2.72, 0.08, 0.72], [0, 0.0, 2.12], [0, 0, 0], 0.035);
  top.box(0xe3aa70, [2.72, 0.1, 0.05], [0, 0.01, 2.48], [0, 0, 0], 0.02);
  top.seal();
  const b = new T.Mesh(
    new T.SphereGeometry(0.56, 40, 20, 0, 2 * PI, PI / 2, PI / 2),
    mat(0x86b8f4, { side: T.DoubleSide, ...SHINY }),
  );
  b.scale.y = 0.72;
  b.castShadow = true;
  b.position.y = 0.4;
  const rim = new T.Mesh(new T.TorusGeometry(0.56, 0.035, 12, 48), mat(0xffffff, SHINY));
  rim.rotation.x = PI / 2;
  rim.position.y = 0.4;
  batterM = new T.Mesh(new T.CylinderGeometry(0.5, 0.42, 0.05, 40), mat(0xfff0cf));
  batterM.position.y = 0.3;
  spoon = new T.Group();
  const s = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.8, 14), mat(0xd99a5c));
  s.position.y = 0.4;
  s.castShadow = true;
  spoon.add(s);
  blob(spoon, 0xc98a4b, 0.1, 0.12, 0.05, 0, 0, 0);
  spoon.position.y = 0.32;
  bowl.add(b, rim, batterM, spoon);
  bowl.position.set(0, 0.56, 1.3);
  const box = part(oven, [0, 0, 0], 'shiny'),
    win = new T.Mesh(new T.PlaneGeometry(1.95, 0.8), new T.MeshBasicMaterial({ color: 0x7a4a35 }));
  // A frame around the window, so that the light comes out of the oven and not off its front.
  box.box(0xfff4f8, [2.36, 1.36, 0.6], [0, 0, -0.04], [0, 0, 0], 0.12);
  for (const s of [-1, 1]) {
    box.box(0xffffff, [0.14, 1, 0.16], [s * 1.02, -0.1, 0.34], [0, 0, 0], 0.06);
    box.box(0xffffff, [2.16, 0.12, 0.16], [0, -0.1 + s * 0.45, 0.34], [0, 0, 0], 0.05);
  }
  box.box(0xffb7c6, [1.1, 0.07, 0.1], [0, 0.35, 0.44], [0, 0, 0], 0.03);
  for (const [x, c] of [
    [-0.7, 0xff8fa3],
    [-0.35, 0xffc94d],
    [0.7, 0x86b8f4],
  ])
    box.ball(c, [0.085, 0.09, 0.05], [x, 0.53, 0.29]);
  box.seal();
  win.position.set(0, -0.1, 0.275);
  ovenGlow = win;
  oven.add(win);
  oven.position.set(0, 1.02, 1.2);
  oven.scale.set(0.9, 0.75, 1);
}
table.visible = bowl.visible = oven.visible = false;
S.add(table, bowl, oven);
let kit = [],
  cooked = [],
  stage = '',
  left = {},
  stir = 0,
  heat = 0;
const kind0 = () => Object.keys(left).find((k) => left[k] > 0),
  mixIcons = () => Object.entries(opt.need).flatMap(([k, n]) => Array(n).fill(ICON[k]));
const askMix = () => {
  const k = kind0(),
    n = left[k];
  say(
    `Put in ${n} ${k === 'flour' ? (n > 1 ? 'bags of flour' : 'bag of flour') : k === 'milk' ? (n > 1 ? 'bottles of milk' : 'bottle of milk') : k === 'egg' ? (n > 1 ? 'eggs' : 'egg') : n > 1 ? 'blocks of butter' : 'block of butter'}`,
  );
};
const trayAt = (i) =>
  oven.visible
    ? V((i - 2) * 0.36, 0.86, 1.62)
    : i < 3
      ? V((i - 1) * 0.62, 0.66, 1.72)
      : V((i - 3.5) * 0.62, 0.78, 1.05); // a row in the oven, two rows on the table
const bake = () => {
  stage = 'bake';
  heat = 0;
  bowl.visible = false;
  oven.visible = true;
  say('Baking... wait for gold');
  dots([], 0);
  cooked = Array.from({ length: opt.n }, (_, i) => {
    const g = new T.Group();
    TREATS[opt.r](g);
    g.position.copy(trayAt(i));
    g.scale.setScalar(0.45);
    g.userData.top = -1;
    g.children.forEach((m) => {
      if (m.userData.dough) m.userData.gold = m.material.color.clone();
    });
    S.add(g);
    return g;
  });
  tone(900, 0.2, 0.08);
};
const decorate = () => {
  stage = 'top';
  oven.visible = false;
  tada();
  burst('star', 12);
  act = { k: 'love', t: 0 };
  cooked.forEach((g, i) => {
    g.userData.home = trayAt(i);
  });
  say('Tap each one to decorate it');
  dots(
    cooked.map(() => ICON.star),
    0,
  );
};
const near = (v, r) => {
  const [x, y] = screen(v);
  return (hypot(px.x - x, px.y - y) / W) * 2.7 < r;
};
M.cook = {
  go() {
    table.visible = bowl.visible = true;
    oven.visible = false;
    stage = 'mix';
    left = { ...opt.need };
    stir = 0;
    batterM.visible = spoon.visible = false;
    batterM.material.color.copy(RAW);
    const ks = Object.keys(left);
    kit = ks.map((k, i) => {
      const g = new T.Group();
      MIX[k].b(g);
      g.userData = {
        k,
        home: V((i - (ks.length - 1) / 2) * (ks.length > 3 ? 0.47 : 0.58), 0.26, 2.15),
      };
      g.position.copy(g.userData.home);
      S.add(g);
      return g;
    });
    askMix();
    dots(mixIcons(), 0);
  },
  down() {
    if (busy > 0) return;
    px.mv = 0;
    if (stage === 'mix') {
      let b = 0.5;
      for (const g of kit) {
        const [x, y] = screen(g.position),
          d = (hypot(px.x - x, px.y - y) / W) * 2.7;
        if (d < b) {
          b = d;
          grab = g;
        }
      }
      if (grab) pop();
    }
    if (stage === 'bake') {
      if (!near(oven.position, 1.2)) return;
      if (heat >= DONE_AT) decorate();
      else {
        say('Not yet! Wait for gold');
        act = { k: 'no', t: 0 };
        tone(260, 0.16, 0.1, 'triangle', 190);
      }
    }
    if (stage === 'top') {
      const g = cooked.find((g) => near(g.position, 0.32));
      if (!g) return;
      const u = g.userData;
      if (u.m) g.remove(u.m);
      u.top = u.top < 0 ? Math.floor(random() * TOPS.length) : (u.top + 1) % TOPS.length;
      u.m = new T.Group();
      TOPS[u.top](u.m);
      u.m.position.y = opt.r === 'cupcakes' ? 0.22 : 0.14;
      u.drop = 0.5;
      g.add(u.m);
      pop();
      const n = cooked.filter((q) => q.userData.m).length;
      dots(
        cooked.map(() => ICON.star),
        n,
      );
      if (n === cooked.length) {
        stage = 'show';
        say('So yummy!');
        after(2.2, () => {
          if (stage !== 'show') return;
          done('cook', 'Ready for the market!');
        });
      }
    }
  },
  move(l, sp) {
    if (stage !== 'stir' || busy > 0 || !near(V(0, 0.95, 1.3), 1)) return;
    stir += sp;
    spoon.userData.a = Math.atan2(px.x - W / 2, px.y - screen(V(0, 0.95, 1.3))[1]);
    if (random() < sp * 3) tone(200 + stir * 18, 0.09, 0.05, 'triangle', 260 + stir * 18);
    if (stir > 6) {
      busy = 1.4;
      tada();
      say('Smooth! Into the oven');
      after(1.4, bake);
    }
  },
  up() {
    if (!grab) return;
    const g = grab,
      k = g.userData.k;
    grab = null;
    const drop = px.mv < 14 || near(V(0, 0.9, 1.3), 0.75);
    if (!drop) return;
    if (!left[k]) {
      say(`That is enough ${MIX[k].n}!`);
      act = { k: 'no', t: 0 };
      after(1.4, () => {
        if (stage === 'mix') askMix();
      });
      return;
    }
    left[k]--;
    yum();
    g.position.set(0, 0.9, 1.3);
    batterM.visible = true;
    spr.vs += 1;
    for (let i = 0; i < 5; i++) spark('puff', rnd(-0.4, 0.4), 1, 1.6, { s: 0.3, l: 0.6 });
    const all = Object.values(opt.need).reduce((a, b) => a + b, 0),
      rest = Object.values(left).reduce((a, b) => a + b, 0);
    dots(mixIcons(), all - rest);
    if (rest) askMix();
    else {
      stage = 'stir';
      kit.forEach((g) => {
        g.visible = false;
      });
      spoon.visible = true;
      say('Stir round and round');
      dots([], 0);
    }
  },
  tick(dt, t, k) {
    P.g.position.y = mix(
      P.g.position.y,
      (stage === 'bake' ? 1 : 0.62) - (P.c.base - 0.92) * 0.9,
      min(1, k * 1.5),
    );
    P.g.position.z = -0.35;
    look.set(0, -0.5);
    for (const g of kit) {
      g.position.lerp(g === grab ? V(hold.x, hold.y, 2.1) : g.userData.home, min(1, k * 2));
      g.rotation.y = sin(t * 1.5) * 0.25;
      const on = left[g.userData.k] > 0;
      g.scale.setScalar(mix(g.scale.x, (on ? (g === grab ? 1.15 : 1) : 0.7) * (kit.length > 3 ? 0.8 : 1), k));
    }
    if (stage === 'stir') {
      const a = spoon.userData.a || 0;
      spoon.position.x = mix(spoon.position.x, sin(a) * 0.26, k * 2);
      spoon.position.z = mix(spoon.position.z, cos(a) * 0.2, k * 2);
      spoon.rotation.z = -spoon.position.x * 0.9;
      batterM.material.color
        .copy(RAW)
        .lerp(
          lin(opt.r === 'cookies' ? 0xe7b577 : opt.r === 'pancakes' ? 0xffdf9a : 0xffc4d2),
          min(1, stir / 6),
        );
      batterM.rotation.y += dt * 2;
    }
    if (stage === 'bake') {
      const was = heat;
      heat += dt;
      const q = min(1, heat / DONE_AT);
      ovenGlow.material.color.setHSL(0.08, 0.7, 0.3 + q * 0.2 + (q === 1 ? sin(t * 6) * 0.05 : 0));
      cooked.forEach((g) => {
        g.scale.setScalar(0.45 + q * 0.25);
        g.children.forEach((m) => {
          if (m.userData.gold) m.material.color.copy(RAW).lerp(m.userData.gold, q);
        });
      });
      if (was < DONE_AT && heat >= DONE_AT) {
        say('Golden! Tap the oven');
        chime();
      }
    }
    if ((stage === 'top' || (stage === 'bake' && heat >= DONE_AT)) && random() < dt * 5) {
      const { x, y, z } = cooked[(random() * cooked.length) | 0].position;
      steam(x, y + 0.15, z + 0.1);
    }
    if (stage === 'top' || stage === 'show')
      cooked.forEach((g) => {
        const u = g.userData;
        g.position.lerp(u.home, k);
        g.scale.setScalar(mix(g.scale.x, 1, k));
        if (u.m) {
          u.drop = max(0, u.drop - dt * 3);
          u.m.scale.setScalar(1.25 + u.drop);
        }
        if (opt.r !== 'cupcakes') g.rotation.x = mix(g.rotation.x, 0.45, k);
        if (stage === 'show') g.position.y = u.home.y + abs(sin(t * 6 + u.home.x * 3)) * 0.12;
      });
  },
  end() {
    grab = null;
    for (const g of kit.concat(cooked)) S.remove(g);
    kit = [];
    cooked = [];
    table.visible = bowl.visible = oven.visible = false;
    P.g.position.set(0, 0, 0);
  },
  hint(t) {
    if (stage === 'mix') {
      const g = kit.find((g) => g.userData.k === kind0()),
        a = screen(g.position),
        b = screen(V(0, 0.95, 1.3)),
        q = min(1, (t * 0.6) % 1.4);
      return [mix(a[0], b[0], q), mix(a[1], b[1], q)];
    }
    if (stage === 'stir') {
      const b = screen(V(0, 0.95, 1.3));
      return [b[0] + sin(t * 4) * W * 0.12, b[1] + cos(t * 4) * W * 0.07];
    }
    if (stage === 'bake') return heat >= DONE_AT ? screen(oven.position) : null;
    const g = stage === 'top' && cooked.find((g) => !g.userData.m);
    return g ? screen(g.position) : null;
  },
};

/* ---------- Market: neighbours come one at a time. She hands over treats and gives change. ----------
   Money here is in gold coins; `money` shows it in the family's currency. A wrong answer is counted together and never costs her anything.
   In the play market (`opt.pretend`) they pay with leaves, and wear one so that she sees it is pretend. */
const money = () => (opt.pretend ? Money.leaves : Money);
const legs = (p) => {
    for (const s of [-1, 1]) {
      p.foot(s * 0.4, 0.1, 0.8, 0.2, 0.12, 0.26);
      p.arm(s);
    }
  },
  CUST = {
    bunny: {
      c: 0xffffff,
      ear: 0xffc9d8,
      build(p) {
        legs(p);
        for (const s of [-1, 1]) p.ear(s, 0.34, 0.72, 0, 0.16, 0.5, 0.11, -0.14, 1);
      },
    },
    chick: {
      c: 0xffe27a,
      ear: 0xffc21f,
      build(p) {
        legs(p);
        for (const s of [-1, 1]) p.ear(s, 0.95, 0.1, 0, 0.14, 0.3, 0.2, -2);
        blob(p.head, 0xff8a2b, 0.1, 0.06, 0.1).position.copy(at(0, -0.17, 0.03));
        for (const q of [-0.3, 0, 0.3])
          blob(p.head, 0xffc21f, 0.05, 0.14, 0.05, q * 0.3, 0.96, 0).rotation.z = -q;
      },
    },
    bear: {
      c: 0xc98d5e,
      ear: 0xf0c8a0,
      build(p) {
        legs(p);
        for (const s of [-1, 1]) p.ear(s, 0.6, 0.55, 0, 0.22, 0.22, 0.13, -0.5, 1);
        const m = blob(p.head, 0xf6dcc0, 0.2, 0.14, 0.05);
        m.position.copy(at(0, -0.2, -0.03));
        m.castShadow = false;
      },
    },
    frog: {
      c: 0xa6dc8a,
      ear: 0xa6dc8a,
      build(p) {
        legs(p);
        for (const s of [-1, 1]) {
          blob(p.head, 0xa6dc8a, 0.22, 0.22, 0.2, s * 0.45, 0.78, 0.2);
          blob(p.head, 0xffffff, 0.13, 0.13, 0.06, s * 0.45, 0.82, 0.36);
          blob(p.head, DK, 0.06, 0.07, 0.04, s * 0.45, 0.82, 0.41);
        }
      },
    },
    mouse: {
      c: 0xcfc4dc,
      ear: 0xffb9cb,
      build(p) {
        legs(p);
        for (const s of [-1, 1]) p.ear(s, 0.66, 0.45, -0.05, 0.32, 0.32, 0.09, -0.55, 1);
      },
    },
  };
for (const k in CUST)
  BODY[k] = Object.assign(
    {
      nose: 0xe07a8c,
      base: 0.92,
      grav: 9,
      jump: 1,
      wall: 0.8,
      walk: [0.35, 0.06],
      stiff: 120,
      v: [rnd(0.8, 1.4), 'triangle'],
      poke: 'hop',
      tricks: ['hop', 'spin'],
    },
    CUST[k],
  );
const leafHat = new T.Group();
{
  const p = part(leafHat, [0, 0, 0], 'gloss');
  LEAF(p);
  p.seal();
  leafHat.position.set(0.05, 1.12, 0.12);
  leafHat.rotation.set(-0.35, 0, -0.5);
  leafHat.scale.setScalar(0.34);
}
const setCust = (k) => {
  S.remove(P.g);
  P = pet(k);
  S.add(P.g);
  setVoice(P.c.v);
  shadeTo(P, 1);
  dress();
  if (opt.pretend) P.head.add(leafHat);
};
let sale = null;
const ways = (t, most) => {
  const all = money()
    .coins()
    .flatMap((c) => [[c.n], [c.n, c.n]])
    .map((a) => [a.reduce((x, y) => x + y), a])
    .filter(([s, a]) => s > t && s <= most && (a.length < 2 || a[0] < t))
    .sort((a, b) => a[0] - b[0]);
  return all[0]?.[1];
};
const exact = (t) => {
  const a = [];
  for (const c of money().coins().reverse())
    while (t >= c.n) {
      a.push(c.n);
      t -= c.n;
    }
  return a;
};
const cash = (n) => {
    const c = money()
      .coins()
      .find((c) => c.n === n);
    return `<span class="cash${opt.pretend ? ' leaf' : c?.note ? ' note' : ''}">${money().face(n)}</span>`;
  },
  plural = (n) => (n > 1 ? opt.r : opt.r.slice(0, -1));
const TASTE = [1, 2, 0, 2, 1]; // how far above the usual price each neighbour goes
const nextCust = () => {
  const i = opt.served,
    k = opt.line[i % opt.line.length];
  setCust(k);
  act = { k: 'hop', t: 0 };
  squeak(1.2);
  sale = {
    k,
    who: NEIGHBOURS[k],
    n: min(opt.left, opt.wants[i]),
    given: 0,
    back: [],
    lock: false,
    helped: false,
    step: 'hand',
  };
  const over = opt.price - opt.fair;
  if (over > TASTE[(i + opt.day) % 5]) {
    sale.step = 'bye';
    say(`${money().text(opt.price)}? Too much for me`);
    act = { k: 'no', t: 0 };
    drawSale();
    after(2.6, served);
    return;
  }
  sale.total = sale.n * opt.price;
  const w = opt.lv > 1 || i % 2 ? ways(sale.total, opt.lv < 3 ? 10 : 20) : null;
  sale.paid = w || exact(sale.total);
  sale.due = sale.paid.reduce((a, b) => a + b) - sale.total;
  say(`${sale.who} wants ${sale.n} ${plural(sale.n)}`);
  drawSale();
};
const served = () => {
  opt.served++;
  cb.served?.({ served: opt.served, left: opt.left });
  if (opt.served >= opt.wants.length || !opt.left) {
    say(opt.pretend ? 'What a busy stall!' : 'All done for today!');
    sale = null;
    $('math').hidden = true;
    tada();
    after(1.6, () => {
      go('home');
      cb.closed?.();
    });
  } else nextCust();
};
const drawSale = (o = {}) => {
  const s = sale,
    t = ICON[opt.r];
  dots(
    opt.wants.map(() => ICON[opt.r]),
    opt.served,
  );
  $('acts').innerHTML = '';
  if (s.step === 'bye') {
    $('order').innerHTML = '';
    $('work').innerHTML = `<div class="stall">${t.repeat(opt.left)}</div>`;
    return;
  }
  if (s.step === 'hand') {
    $('order').innerHTML = `<b>${s.n}</b>${t}`;
    $('work').innerHTML =
      `<div class="stall">${Array.from({ length: opt.left }, (_, i) => `<button data-give="${i}" class="${i < s.given ? 'gone' : ''}" aria-label="Give one">${t}</button>`).join('')}</div><p class="hush">Tap to hand them over</p>`;
    return;
  }
  const paid = s.total + s.due,
    back = s.back.reduce((a, b) => a + b, 0);
  $('order').innerHTML =
    `<div class="deal"><span>${s.n} ${plural(s.n)}<br><b>${money().face(s.total)}</b></span><span>${s.who} gives<br>${s.paid.map(cash).join('')}</span></div>`;
  if (!s.due) {
    $('work').innerHTML = '';
    $('acts').innerHTML = `<button id="serve">Just right! Take it</button>`;
    return;
  }
  // Every box is one gold coin's worth: filled ones pay for the treats, the empty ones are her change.
  const boxes = opt.lv < 3 || s.helped,
    cells = Array.from({ length: Math.max(paid, s.total + back) }, (_, i) => {
      const mine = i < s.total,
        on = i < s.total + back;
      return `<i class="${mine ? 'mine' : on ? (i >= paid ? 'over' : 'back') : o.miss ? 'miss' : ''}">${on && !mine && i < s.total + (o.count || 0) ? `<em>${Money.set.worth === 1 ? i - s.total + 1 : '✓'}</em>` : ''}</i>`;
    }).join('');
  $('work').innerHTML =
    (boxes ? `<div class="coins">${cells}</div>` : '') +
    `<div class="tray">Change: <b>${money().face(back)}</b><button id="takeback" ${back ? '' : 'disabled'}>Take back</button></div>`;
  $('acts').innerHTML =
    money()
      .coins()
      .filter((c) => c.n <= Math.max(s.due, 5))
      .map(
        (c) =>
          `<button data-coin="${c.n}" ${s.lock ? 'disabled' : ''} aria-label="Give back ${money().face(c.n)}">${cash(c.n)}</button>`,
      )
      .join('') + `<button id="serve" ${s.lock || !back ? 'disabled' : ''}>Give</button>`;
};
const paidUp = () => {
  const s = sale;
  s.lock = true;
  opt.left -= s.n;
  tone(988, 0.25, 0.08, 'square');
  tone(1319, 0.25, 0.08, 'square', 1319, 0.08);
  burst('heart', 9);
  act = { k: 'love', t: 0 };
  say(s.helped ? 'Thank you! You fixed it' : 'Thank you!');
  $('acts').innerHTML = '';
  cb.sold?.({ who: s.k, n: s.n, got: s.total, right: s.due > 0 && !s.helped, helped: s.helped });
  after(1.9, served);
};
const change = () => {
  const s = sale,
    back = s.back.reduce((a, b) => a + b, 0);
  if (s.lock) return;
  if (back === s.due) {
    paidUp();
    return;
  }
  s.helped = true;
  s.lock = true;
  act = { k: 'no', t: 0 };
  say("Let's count it together");
  let i = 0;
  const step = () => {
    i++;
    if (i <= back) {
      drawSale({ count: i });
      tone(330 * 2 ** (i / 12), 0.2, 0.13, 'triangle');
      after(0.4, step);
    } else {
      s.lock = false;
      say(back < s.due ? `${money().face(s.due - back)} more!` : `${money().face(back - s.due)} too much!`);
      drawSale({ count: back, miss: true });
    }
  };
  after(0.4, step);
};
M.market = {
  go() {
    mathSize = 0.56;
    $('math').hidden = false;
    $('math').classList.toggle('pretend', !!opt.pretend);
    nextCust();
  },
  end() {
    $('math').hidden = true;
    $('math').classList.remove('pretend');
    $('order').innerHTML = $('work').innerHTML = $('acts').innerHTML = '';
    sale = null;
    setPet(SAVE.cur);
  },
};
$('math').addEventListener('click', (e) => {
  const b = e.target.closest('button'),
    s = sale;
  if (mode !== 'market' || !s || !b || b.disabled || s.lock) return;
  if (b.dataset.give) {
    if (b.className === 'gone') return;
    s.given++;
    pop();
    drawSale();
    if (s.given === s.n) {
      s.lock = true;
      yum();
      after(0.7, () => {
        s.lock = false;
        s.step = 'pay';
        say(s.due ? `How much change for ${s.who}?` : `${s.who} pays you`);
        drawSale();
      });
    }
  } else if (b.dataset.coin) {
    const n = +b.dataset.coin;
    if (s.back.reduce((a, x) => a + x, 0) + n > 20) return;
    s.back.push(n);
    tone(700 + n * 30, 0.2, 0.09, 'square');
    drawSale({ miss: s.helped });
  } else if (b.id === 'takeback') {
    s.back.pop();
    pop();
    drawSale({ miss: s.helped });
  } else if (b.id === 'serve') s.due ? change() : paidUp();
});

/* ---------- Playroom: her toys, and the pet playing on them. The room is in room.js. ---------- */
const room = createRoom({
  pet: () => P,
  px,
  screen,
  ray: () => {
    ray.setFromCamera(ptr, cam);
    return ray;
  },
  size: () => ({ W, H }),
  /** The part of the screen that no button covers: its top, its bottom, and the whole size. */
  free() {
    const top = document.querySelector('.places')?.getBoundingClientRect().bottom ?? 0,
      low = document.querySelector('.traybox, .tools')?.getBoundingClientRect().top ?? H,
      from = $('game').getBoundingClientRect().top;
    return { top: top - from, low: low - from, W, H };
  },
  petDistance: () => ray.intersectObject(P.body)[0]?.distance ?? Infinity,
  down: () => down,
  scale: (by) => P.g.scale.setScalar(size * by),
  act(k, soft, poke) {
    if (!soft || !act) act = { k: poke ? pokeOf() : k, t: 0 };
  },
  trick() {
    const q = P.c.tricks;
    if (!act) act = { k: q[(random() * q.length) | 0], t: 0 };
  },
  joy() {
    joy = 1.4;
  },
  dance(v) {
    spr.vx += v * 6;
    spr.vs += 1.8;
    joy = max(joy, 0.8);
  },
  land() {
    spr.vs -= 2.2;
  },
  chew() {
    face = 'chew';
    after(0.8, () => {
      face = '';
    });
  },
  sleep(on) {
    asleep = on;
  },
  look: (x, y) => look.set(max(-1, min(1, x)), max(-1, min(1, y))),
  tell: (text) => {
    const bubble = $('tell2');
    if (!bubble) return;
    bubble.textContent = text;
    bubble.hidden = !text;
  },
  enter() {
    $('back').hidden = $('top').hidden = true;
    dots([], 0);
  },
  leave() {
    asleep = false;
    water(false);
    $('back').hidden = $('top').hidden = false;
  },
  played: (key) => cb.played?.(key),
  move: (key, slot) => cb.moveToy?.(key, slot),
  stow: (key) => cb.stowToy?.(key),
});
M.room = room.mode;

/* ---------- Input ---------- */
const track = (e) => {
  const r = $('game').getBoundingClientRect(),
    x = e.clientX - r.left,
    y = e.clientY - r.top;
  px.dx = x - px.x;
  px.dy = y - px.y;
  px.mv += hypot(x - px.x, y - px.y);
  px.x = x;
  px.y = y;
  const nx = (x / W) * 2 - 1,
    ny = 1 - (y / H) * 2,
    sp = min(0.25, hypot(((nx - ptr.x) * W) / H, ny - ptr.y));
  ptr.set(nx, ny);
  look.copy(ptr);
  return sp;
};
const cv = R.domElement;
$('game').prepend(cv);
cv.addEventListener('pointerdown', (e) => {
  if (pid !== null) return;
  wake();
  pid = e.pointerId;
  cv.setPointerCapture(pid);
  track(e);
  px.dx = px.dy = 0;
  px.mv = 0;
  down = true;
  idle = 0;
  const l = hit();
  M[mode].down?.(l);
  if (l && (mode === 'pet' || mode === 'home')) {
    spr.vs -= 1.6;
    squeak(rnd(0.9, 1.2));
  }
  M[mode].move?.(l, 0);
});
cv.addEventListener('pointermove', (e) => {
  if (e.pointerId !== pid) return;
  const sp = track(e);
  idle = 0;
  M[mode].move?.(hit(), sp);
});
for (const n of ['pointerup', 'pointercancel'])
  cv.addEventListener(n, (e) => {
    if (e.pointerId !== pid) return;
    pid = null;
    down = false;
    wake();
    M[mode].up?.();
  });
document.addEventListener('visibilitychange', () => {
  if (ac) document.hidden ? ac.suspend() : ac.resume();
});

/* ---------- Frame ---------- */
const tmp2 = new T.Color(),
  tmp3 = new T.Vector2(),
  gaze = new T.Vector2(),
  day = new T.Color(0xffc9d2),
  nite = new T.Color(0x3b2a58),
  tmp = new T.Color();
let t0 = 0,
  blink = 2;
const HOME = { y: 1.42, s: 0.62 };
function frame(now) {
  requestAnimationFrame(frame);
  if (paused) {
    t0 = now;
    return;
  }
  pace.frame(now - t0);
  const dt = min(0.05, max(0, (now - t0) / 1000));
  t0 = now;
  const t = now / 1000,
    k = 1 - exp(-dt * 8);
  busy = max(0, busy - dt);
  idle += dt;
  for (let i = later.length; i--;) {
    const q = later[i];
    if ((q.s -= dt) <= 0) {
      later.splice(i, 1);
      if (q.m === mode) q.f();
    }
  }
  lookY = mix(
    lookY,
    mode === 'sleep'
      ? -0.15
      : mode === 'play'
        ? 1.55
        : mode === 'math' || mode === 'market'
          ? mode === 'math'
            ? mathLook
            : -0.5
          : mode === 'home'
            ? HOME.y
            : mode === 'bed'
              ? 0.85
              : mode === 'wand'
                ? 1.2
                : 1.05,
    k * 0.6,
  );
  size = mix(
    size,
    mode === 'play'
      ? 0.5
      : mode === 'sleep' || mode === 'bed'
        ? 0.82
        : mode === 'cook'
          ? 0.9
          : mode === 'wand'
            ? 0.72
            : mode === 'math' || mode === 'market' || mode === 'meet'
              ? mathSize
              : mode === 'home'
                ? HOME.s
                : mode === 'room'
                  ? room.size
                  : 1,
    k * 0.7,
  );
  camera(dt);
  P.g.scale.setScalar(size);
  P.g.updateMatrixWorld(true);
  listen(dt);
  M[mode].tick?.(dt, t, k);
  if (tilt.on) {
    spr.vx += tilt.x * 14 * dt;
    if (tilt.shake > 1.4 && mode === 'home' && !act) {
      act = { k: 'sour', t: 0 };
      squeak(1.6);
    }
  }
  dark = mix(
    dark,
    mode === 'sleep' || mode === 'bed'
      ? asleep
        ? mode === 'bed'
          ? mix(0.3, 1, skyLight.night)
          : 1
        : 0.75
      : mode === 'home'
        ? max(dim ? 0.45 : 0, drowsy * 0.22)
        : mode === 'room'
          ? max(room.dark(), dim ? 0.35 : 0)
          : 0,
    k * 0.4,
  );
  const cave = mode === 'math' && !!opt.cave; // the wall of a cave is a picture
  tmp.copy(day).lerp(nite, min(1, dark * 1.3));
  bgCol.lerp(tmp, k);
  S.background = cave ? null : bgCol;
  floor.visible = cave;
  house.tick(mode === 'home' && !dim ? 0 : dark);
  places.tick(t);
  if (followTime() && mode === 'bed') setStage(mode);
  // A cave and the lullaby have their own light.
  if (cave || mode === 'sleep') {
    hemi.color.set(0xffffff);
    sun.color.set(0xffeed6);
    hemi.intensity = LIGHT.sky;
    sun.intensity = LIGHT.sun;
  } else {
    hemi.color.copy(skyLight.air);
    sun.color.copy(skyLight.lamp);
    hemi.intensity = LIGHT.sky * skyLight.airy;
    sun.intensity = LIGHT.sun * skyLight.bright;
  }
  hemi.intensity *= 1 - 0.5 * dark;
  sun.intensity *= 1 - 0.65 * dark;
  joy = max(0, joy - dt * 0.4);
  tintT = max(0, tintT - dt);
  tmp2.copy(tintT > 0 ? tint : P.skin).lerp(DARK, 1 - P.shade);
  P.m.color.lerp(tmp2, k * 0.5);
  P.m.roughness = mix(P.m.roughness, 0.8 - 0.6 * wet, k);
  fluff = max(0, fluff - dt * 0.35);
  P.u.uP.value = mix(P.u.uP.value, press, 1 - exp(-dt * 16));
  spr.vs += (-spr.sq * P.c.stiff - spr.vs * 7) * dt;
  spr.sq += spr.vs * dt;
  spr.vx += (-spr.x * 60 - spr.vx * 7) * dt;
  spr.x += spr.vx * dt;
  spr.sq = max(-0.55, min(0.7, spr.sq));
  spr.x = max(-0.7, min(0.7, spr.x));
  let sy = 1 + (calm ? 0 : sin(t * (asleep ? 1.3 : 2.4)) * (asleep ? 0.035 : 0.013)) + spr.sq * 0.8 - pull,
    fat = 1 + fluff * 0.13,
    lift = 0,
    turn = 0,
    flap = 0,
    shake = 0,
    flick = 0,
    nod = 0,
    face0 = '';
  if (P.c.hover && !calm) lift = 0.1 + sin(t * 1.7) * 0.07;
  if (act) {
    act.t += dt / 1.9;
    const a = act.t,
      b = sin(min(1, a) * PI);
    if (a >= 1) act = null;
    else if (act.k === 'sour') {
      sy -= 0.24 * b;
      shake = sin(t * 42) * 0.05 * b;
    } else if (act.k === 'big') {
      fat *= 1 + 0.24 * b;
      lift = abs(sin(a * PI * 3)) * 0.25;
    } else if (act.k === 'float') {
      fat *= 1 + 0.16 * b;
      lift = b * 0.9;
      shake = sin(t * 3) * 0.12;
    } else if (act.k === 'spin') {
      turn = a * a * (3 - 2 * a) * 2 * PI;
      flap = 1;
      lift = b * 0.35;
    } else if (act.k === 'long') sy += 0.55 * b;
    else if (act.k === 'love') {
      lift = abs(sin(a * PI * 4)) * 0.16;
      if (random() < dt * 9) spark('heart', rnd(-0.9, 0.9), 1.7, 1);
    } else if (act.k === 'squish') {
      sy -= 0.2 * sin(a * PI * 5) * (1 - a);
    } else if (act.k === 'puff') {
      fat *= 1 + 0.12 * b;
      if (random() < dt * 22) spark('puff', P.g.position.x + rnd(-1, 1), rnd(0.6, 2), 1, { s: 0.45, l: 0.8 });
    } else if (act.k === 'rain') {
      lift = b * 0.5;
      face0 = 'happy';
      if (random() < dt * 30) drip(P.g.position.x + rnd(-0.8, 0.8), lift + 0.35);
    } else if (act.k === 'clap') {
      flick = sin(a * PI * 10) * 0.75;
      const n = (a * 5) | 0;
      if (n !== act.n) {
        act.n = n;
        tone(170, 0.05, 0.12, 'square', 120);
      }
    } else if (act.k === 'slide') {
      lift = b * 0.12;
      spr.vx += sin(a * PI * 2) * dt * 22;
    } else if (act.k === 'sneeze') {
      if (a < 0.5) {
        sy += a * 0.3;
        nod = -a * 0.7;
      } else {
        if (!act.n) {
          act.n = 1;
          spr.vs -= 4;
          tone(700, 0.22, 0.12, 'sawtooth', 160);
          for (let i = 0; i < 14; i++)
            spark(i % 3 ? 'star' : 'puff', P.g.position.x, P.c.base - 0.2, 1.2, {
              vx: rnd(-2, 2),
              vy: rnd(-0.3, 1.6),
              s: rnd(0.14, 0.3),
              l: 0.8,
            });
        }
        nod = (1 - a) * 0.5;
      }
    } else if (act.k === 'flap') {
      flap = 1;
      lift = mode === 'play' ? 0 : b * 0.7;
    } else if (act.k === 'prance') {
      lift = abs(sin(a * PI * 5)) * 0.34;
      shake = sin(a * PI * 5) * 0.1;
    } else if (act.k === 'hop') lift = a < 0.4 ? sin((a / 0.4) * PI) * 0.45 : 0;
    else if (act.k === 'yawn') sy += 0.16 * b;
    else if (act.k === 'no') shake = sin(a * PI * 6) * 0.1 * b;
    else if (act.k === 'shake') shake = sin(t * 38) * 0.13 * b;
  }
  if (face === 'chew') sy -= abs(sin(t * 13)) * 0.06;
  const sx = 1 / sqrt(max(0.42, sy));
  P.head.scale.set(sx * fat, max(0.42, sy) * fat, sx * fat);
  P.head.position.y = P.c.base * max(0.42, sy) * fat;
  P.rig.position.y = lift;
  P.rig.rotation.y = turn;
  P.flip.forEach((f) => {
    const u = f.userData;
    f.rotation.z = u.rz + u.s * (flick + (fly ? 0.9 : 0) + min(1, joy) * 0.35 * sin(t * 9));
  });
  const gx = asleep || dark > 0.4 ? 0 : look.x,
    gy = asleep ? -0.4 : dark > 0.4 ? -0.1 : look.y;
  P.head.rotation.y = mix(P.head.rotation.y, gx * 0.4, k * 0.6);
  P.head.rotation.x = mix(P.head.rotation.x, -gy * 0.15 + nod, k * 0.6);
  P.head.rotation.z = -spr.x * 0.5 + shake;
  gaze.lerp(tmp3.set(gx, gy), k);
  P.gaze(gaze.x, gaze.y);
  if (mode === 'home' && !calm) atHome(dt);
  P.feet.forEach((f, i) => {
    f.position.y =
      f.userData.y + (mode === 'pet' && i === 1 && warm > 0.15 && down ? abs(sin(thump)) * 0.16 * warm : 0);
  });
  blink -= dt;
  if (blink < -0.13) blink = rnd(1.5, 5);
  const sour = act?.k === 'sour',
    joyful =
      !sour &&
      (face0 ||
        face === 'happy' ||
        face === 'chew' ||
        joy > 0.4 ||
        fly ||
        (act && !['float', 'no', 'hop', 'sneeze', 'flap'].includes(act.k))) &&
      mode !== 'sleep',
    shut = asleep || joyful;
  P.eyes.forEach((e) => {
    e.visible = !shut && !sour;
    e.scale.y = mix(e.scale.y, blink < 0 ? 0.08 : lid * (1 - drowsy * 0.45), 0.5);
  });
  P.arcs.forEach((a) => {
    a.visible = shut;
    a.userData.down = asleep;
  });
  P.sour.forEach((a) => {
    a.visible = !!sour;
  });
  P.u.uB.value = 0.42 + min(1, joy) * 0.34;
  P.ears.forEach((e) => {
    const u = e.userData;
    e.rotation.z = mix(
      e.rotation.z,
      u.rz -
        u.s * joy * 0.14 +
        u.s * wet * -0.2 +
        spr.x * 0.9 +
        shake * 2 +
        (flap ? u.s * (0.7 + sin(t * 30) * 0.7) : 0) +
        (fly ? u.s * 0.9 : 0),
      min(1, k * 1.6),
    );
  });
  const w =
    face === 'chew'
      ? 0.35 + sin(t * 20) * 0.3
      : act?.k === 'float' || act?.k === 'sneeze' || fly
        ? 0.55
        : act?.k === 'yawn'
          ? 1.1 * sin(min(1, act.t) * PI)
          : joyful
            ? 0.8
            : want;
  P.open.scale.y = mix(P.open.scale.y, 0.001 + w * 1.1, k * 1.5);
  P.open.visible = P.open.scale.y > 0.12;
  P.sm.forEach((s) => {
    s.visible = !P.open.visible;
  });
  for (let i = bits.length; i--;) {
    const b = bits[i],
      u = b.userData;
    u.l -= dt;
    u.v.y -= u.g * dt;
    b.position.addScaledVector(u.v, dt);
    b.material.opacity = min(1, max(0, u.l * 2)) * (u.a ?? 1);
    if (u.grow) b.scale.addScalar(u.grow * dt);
    if (u.l <= 0) {
      S.remove(b);
      b.material.dispose();
      bits.splice(i, 1);
    }
  }
  const h = idle > 2.2 && busy <= 0 && !down ? M[mode].hint?.(t) : null;
  $('hand').classList.toggle('show', !!h);
  if (h) {
    $('hand').style.left = h[0] + 'px';
    $('hand').style.top = h[1] + 'px';
  }
  drawLine(t);
  petShadow(P.g.position, size, P.rig.position.y, P.g.visible);
  if (mode === 'home') layButtons();
  if (light.shadows === 2) R.shadowMap.needsUpdate = drawn++ % 2 === 0;
  R.render(S, cam);
  document.body.dataset.s =
    mode +
    ' ' +
    (mode === 'bath'
      ? step + ' ' + prog.toFixed(2) + ' ' + foam.length
      : mode === 'sleep'
        ? song.toFixed(1) + ' ' + lineX(song).toFixed(3)
        : mode === 'play'
          ? got
          : mode === 'pet'
            ? spots +
              ' ' +
              (mark.visible ? screen(mark.getWorldPosition(V(0, 0, 0))).map((v) => v.toFixed(0)) : '-')
            : mode === 'room'
              ? room.mode.state()
              : mode === 'wand'
                ? popped
                : mode === 'math'
                  ? `${Q.kind} L${ses.at || 0} n${Q.n} c${Q.c} lock${Q.lock ? 1 : 0} order${ses.i}`
                  : mode === 'cook'
                    ? `${stage} ${kind0()} ${stir.toFixed(1)} ${heat.toFixed(1)}`
                    : mode === 'market'
                      ? `${sale?.step} n${sale?.n} due${sale?.due} lock${sale?.lock ? 1 : 0} served${opt.served}`
                      : round);
}
const fit = new ResizeObserver(layout);
fit.observe($('game'));
layout();
TOOLS.forEach((g) => {
  g.visible = false;
});
wishG.visible = false;
snaps();
S.background = null;
setPet(SAVE.cur);
go('home');
requestAnimationFrame(frame);
/* What the app may ask of the 3D side. */
export const World = {
  FACE,
  on(f) {
    cb = f;
  },
  play(k, o = {}) {
    opt = o;
    wake();
    pop();
    go(k);
  },
  home() {
    if (mode !== 'home') go('home');
  },
  /** The pet is in bed until her next turn. */
  bed() {
    if (mode !== 'bed') go('bed');
  },
  /** Her turn is nearly over. */
  yawn() {
    tone(430, 0.9, 0.12, 'triangle', 620);
    tone(620, 1.1, 0.12, 'triangle', 200, 0.7);
  },
  /** Her turn is over. A few falling notes, the same each time, so that she learns what they mean. */
  goodnight() {
    [784, 659, 523, 392].forEach((note, i) => tone(note, 1.4, 0.13, 'sine', note, i * 0.45));
  },
  /** Minutes of play left, or Infinity. The clock on the wall shows them. */
  turn(minutes) {
    house.turn(minutes);
  },
  /** How near the end of her turn is, from 0 to 1. */
  drowsy(d) {
    drowsy = d;
  },
  /** Leave a care game, as the Home button does. */
  leave,
  /** Which of her rooms home is. */
  decorate(key) {
    house.dress(key);
  },
  /** Show the playroom: which place, what stands where, and whether she is moving things. */
  room(next) {
    if (mode !== 'room') go('room');
    room.sync(next);
  },
  /** A picture of a toy, wallpaper or floor for the shop. */
  picture(key, spot) {
    if (spot === 'paper' || spot === 'carpet') return swatch(spot, key);
    const made = pictureOf(key);
    layout();
    return made;
  },
  mode: () => mode,
  pet(kind, pets) {
    SAVE.pets = pets;
    SAVE.cur = kind;
    if (P.kind !== kind) {
      setPet(kind);
      act = { k: 'hop', t: 0 };
    } else dress();
  },
  wear(w, show) {
    SAVE.wear = w;
    dress();
    if (show) {
      spr.vs = 4;
      joy = 1.4;
      act = { k: 'spin', t: 0 };
      burst('star', 12);
      tada();
    }
  },
  cheer() {
    joy = 1.4;
    act = { k: 'love', t: 0 };
    burst('heart', 12);
    tada();
  },
  pause(p) {
    if (paused && !p) pace.rest();
    paused = p;
  },
  dim(d) {
    dim = d;
  },
  tap() {
    wake();
    pop();
  },
  coin() {
    wake();
    [988, 1319].forEach((f, i) => tone(f, 0.25, 0.08, 'square', f, i * 0.08));
  },
};
