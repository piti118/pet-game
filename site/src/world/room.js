/* The playroom: a 3D room where her toys stand, and where the pet plays on them with her.
   What stands where comes from the app (see decor.js). index.js lends this file the pet and the pointer. */
import { DECOR, SLOTS } from '../decor.js';
import {
  S,
  T,
  V,
  R,
  PI,
  cam,
  lin,
  surface,
  max,
  min,
  mix,
  abs,
  sin,
  rnd,
  random,
  calm,
  hypot,
  inDaylight,
} from './scene.js';
import { part, around } from './build.js';
import { carpetTexture, paperTexture, paintedSky } from './papers.js';
import { shadowUnder } from './shade.js';
import { realSky, underSky } from './sky.js';
import { TX, jet, spark, bits } from './props.js';
import { box, pop, squeak, tada, tone, water, yum } from './sound.js';
import { TOYS } from './toys.js';

const SPOTS = {
  f0: V(-1.4, 0, -1.5),
  f1: V(0, 0, -1.7),
  f2: V(1.4, 0, -1.5),
  f3: V(-1.4, 0, 0.6),
  f4: V(1.4, 0, 0.6),
  f5: V(-1.25, 0, 2.7),
  f6: V(1.25, 0, 2.7),
  w0: V(-1.35, 3.3, -2.55),
  w1: V(0, 3.75, -2.55),
  w2: V(1.35, 3.3, -2.55),
};
const HOME = V(0, 0, 1.5),
  WALL_Z = -2.7,
  PET = 0.5, // the pet is this much smaller than in the care games
  REST = 9; // seconds without a touch until the pet comes back from a toy
/* How close the camera comes to a toy. Things to play note by note need the most room for a finger. */
const NEAR = {
  piano: 0.5,
  xylophone: 0.5,
  drums: 0.55,
  chimes: 0.8,
  lights: 0.8,
  fishbowl: 0.55,
  bush: 0.6,
  balloons: 0.68,
};
const TILT = 0.42, // how far the camera looks down
  HALF = Math.tan((15 * PI) / 180);
/* The top of what hangs on the wall and the front of what stands on the floor. Both must be in reach. */
const TOP = V(0, 4.5, -2.55),
  FRONT = V(0, 0, 3.1);
const WIDE = ['ball', 'bubbler', 'butterflies', 'projector', 'train', 'rocket'];

/* ---------- The room itself ---------- */
const stage = new T.Group();
stage.visible = false;
S.add(stage);
const wall = surface(stage, 20, 16);
wall.position.set(0, 8, WALL_Z);
const ground = surface(stage, 20, 20);
ground.rotation.x = -PI / 2;
ground.position.z = WALL_Z + 10;
const scenery = {};
const buildScenery = {
  play(g) {
    const p = part(g);
    p.box(0xffffff, [20, 0.22, 0.1], [0, 0.1, WALL_Z + 0.05], [0, 0, 0], 0.03);
    p.seal();
    const rug = part(g);
    rug
      .tube(0xffd9e2, [1.05, 1.05, 0.02], [0, 0.012, 1.35])
      .tube(0xfff5f7, [0.86, 0.86, 0.02], [0, 0.016, 1.35]);
    rug.seal().castShadow = false;
  },
  garden(g) {
    const p = part(g);
    for (const [x, y, s, c] of [
      [-4, -0.6, 3.4, 0x9ed98a],
      [4.2, -0.9, 3.9, 0x8fd07c],
      [0.4, -1.7, 4, 0xb4e5a0],
    ])
      p.ball(c, [s, s, 0.6], [x, y, WALL_Z - 0.3]);
    for (let i = -5; i <= 5; i++) {
      p.box(0xffffff, [0.2, 1, 0.08], [i * 0.52, 0.5, WALL_Z + 0.35], [0, 0, 0], 0.035);
      p.ball(0xffffff, [0.1, 0.1, 0.04], [i * 0.52, 1.02, WALL_Z + 0.35]);
    }
    for (const y of [0.35, 0.75]) p.box(0xffffff, [6, 0.1, 0.05], [0, y, WALL_Z + 0.33], [0, 0, 0], 0.02);
    // An arch to hang things on.
    for (const x of [-2.15, 2.15]) p.tube(0xe3b27c, [0.07, 0.08, 4.5], [x, 2.25, WALL_Z + 0.12]);
    p.tube(0xe3b27c, [0.07, 0.07, 4.6], [0, 4.4, WALL_Z + 0.12], [0, 0, PI / 2]);
    for (let i = 0; i < 15; i++) {
      p.ball(0x7cc36a, [0.2, 0.13, 0.14], [-2.2 + i * 0.315, 4.44 + (i % 2) * 0.07, WALL_Z + 0.16]);
      if (i % 2) p.ball([0xff9fc0, 0xffe58a, 0xffffff][i % 3], 0.075, [-2.2 + i * 0.315, 4.46, WALL_Z + 0.3]);
    }
    for (const [x, y] of [
      [-1.6, 5.3],
      [1.5, 5.7],
    ])
      for (const [a, b, s] of [
        [-0.35, 0, 0.27],
        [0, 0.12, 0.38],
        [0.38, 0, 0.29],
      ])
        p.ball(0xffffff, [s, s, 0.08], [x + a, y + b, WALL_Z + 0.02]);
    for (const [x, z, c] of [
      [-0.6, 3.3, 0xff9fc0],
      [0.7, 3.6, 0xffe58a],
      [-0.75, -0.6, 0xffffff],
      [0.72, -0.5, 0xcdb4ff],
      [0, 4.1, 0xffffff],
    ]) {
      around(5, 0.065, (a, b) => p.ball(c, [0.05, 0.025, 0.05], [x + a, 0.03, z + b]));
      p.ball(0xffc94d, [0.04, 0.03, 0.04], [x, 0.04, z]);
    }
    p.seal();
  },
  sky(g) {
    const p = part(g);
    [0xff8fb4, 0xffb877, 0xffe27a, 0xa5e3a4, 0x8fcbff, 0xc3a6ff].forEach((c, i) =>
      p.ring(c, [2.95 - i * 0.19, 0.1, PI], [0, 1.5, WALL_Z - 0.02]),
    );
    for (const [x, y, z, s] of [
      [-2.3, 0.4, -2.4, 0.8],
      [-1.4, 0.2, -2.7, 0.6],
      [2.3, 0.4, -2.4, 0.8],
      [1.4, 0.2, -2.7, 0.6],
      [-0.5, 0.1, -2.8, 0.5],
      [0.5, 0.1, -2.8, 0.5],
      [-2.5, 0, 1.7, 0.42],
      [2.5, 0, 1.6, 0.42],
      [-2, -0.1, 4.2, 0.6],
      [-0.8, -0.2, 4.6, 0.6],
      [0.6, -0.2, 4.6, 0.62],
      [2, -0.1, 4.2, 0.6],
    ])
      p.ball(0xffffff, [s, s * 0.8, s], [x, y, z]);
    // Little clouds to hang things on.
    for (const k of SLOTS.wall)
      for (const [a, s] of [
        [-0.35, 0.22],
        [0, 0.3],
        [0.35, 0.22],
      ])
        p.ball(0xffffff, [s, s, 0.12], [SPOTS[k].x + a, SPOTS[k].y + 0.62, WALL_Z + 0.02]);
    for (let i = 0; i < 9; i++)
      p.star(0xfff3b8, rnd(0.4, 0.8), [rnd(-2.2, 2.2), rnd(4.8, 6.4), WALL_Z + 0.03]);
    p.seal();
  },
};
const dressStage = ({ place, paper, carpet }) => {
  if (!scenery[place]) {
    scenery[place] = new T.Group();
    buildScenery[place](scenery[place]);
    stage.add(scenery[place]);
  }
  for (const k in scenery) scenery[k].visible = k === place;
  const own = place === 'play',
    maps = [
      [wall.material, own ? paperTexture(paper) : place === 'garden' ? realSky : paintedSky(place)],
      [ground.material, own ? carpetTexture(carpet) : null],
    ];
  for (const [m, map] of maps) {
    if (!!m.map !== !!map) m.needsUpdate = true;
    m.map = map;
  }
  underSky(wall.material, own ? 'wall' : place === 'garden' ? 'sky' : 'out');
  underSky(ground.material, own ? 'wall' : 'out', own ? 0xffffff : place === 'garden' ? 0xa8dc8c : 0xf7f1ff);
};

/* ---------- Toys ---------- */
const makeToy = (key) => {
  const def = TOYS[key],
    g = new T.Group(),
    inner = new T.Group(),
    parts = [];
  g.add(inner);
  const built = def.build((at, look) => {
    const p = part(inner, at, look);
    parts.push(p);
    return p;
  });
  for (const p of parts) p.seal();
  const size = def.size || 1;
  inner.scale.setScalar(size);
  const t = { small: def.small, ...built, key, def, g: inner, root: g, born: 9 };
  def.after?.(t);
  g.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(inner),
    wide = bounds.getSize(V(0, 0, 0)).max(V(0.9, 0.8, 0.5)),
    touch = new T.Mesh(new T.BoxGeometry(wide.x, wide.y, wide.z));
  bounds.getCenter(touch.position);
  touch.visible = false;
  g.add(touch);
  // What stands on the floor darkens it a little.
  if (DECOR[key].spot === 'floor')
    t.under = shadowUnder(g, touch.position, [wide.x * 1.35, max(0.7, wide.z) * 1.35], 0.4);
  t.touch = touch;
  t.bounds = bounds;
  return t;
};
const throwAway = (t) => {
  t.root.traverse((o) => {
    if (o.isMesh && o.geometry !== undefined && o.material?.vertexColors) o.geometry.dispose();
  });
};
/** A picture of every toy for the shop, drawn from the toy itself the first time it is needed. */
const pictures = {};
const sheetCam = new T.PerspectiveCamera(20, 1, 0.1, 60);
export const pictureOf = (key) => {
  if (pictures[key]) return pictures[key];
  const t = makeToy(key),
    shown = S.children.filter((o) => o.visible && !o.isLight),
    bg = S.background,
    middle = t.bounds.getCenter(V(0, 0, 0)),
    reach = t.bounds.getSize(V(0, 0, 0)).length() / 2;
  shown.forEach((o) => {
    o.visible = false;
  });
  S.add(t.root);
  if (t.under) t.under.visible = false;
  S.background = null;
  const far = (reach * 0.93) / Math.tan((10 * PI) / 180);
  sheetCam.position.set(middle.x - far * 0.2, middle.y + far * 0.3, middle.z + far * 0.93);
  sheetCam.lookAt(middle);
  R.setPixelRatio(1);
  R.setSize(220, 220, false);
  inDaylight(() => R.render(S, sheetCam));
  pictures[key] = R.domElement.toDataURL('image/png');
  S.remove(t.root);
  S.background = bg;
  shown.forEach((o) => {
    o.visible = true;
  });
  throwAway(t);
  return pictures[key];
};

/** The playroom mode. `own` lends the pet, the pointer and a way to report back; see index.js. */
export const createRoom = (own) => {
  const toys = {}, // the toys on show, by slot
    markers = {};
  let now = null, // what the app asked to show
    active = null,
    quiet = 0,
    dark = 0,
    held = null, // the toy under her finger
    lift = null, // the toy she is moving
    bare = false, // her finger went down on nothing at all
    zoom = 1,
    view = null, // how far the camera is, and how far the picture is pushed down
    fitted = null, // the view that shows every spot between the buttons
    fittedFor = '',
    time = 0,
    told = 0;
  const focus = V(0, 0, 0),
    flick = { x: 0, y: 0 },
    tmp = V(0, 0, 0);
  const at = (o, x = 0, y = 0, z = 0) => {
    o.updateWorldMatrix(true, false);
    return o.localToWorld(V(x, y, z));
  };

  /* ----- the pet ----- */
  const me = {
    from: V(0, 0, 0),
    to: V(0, 0, 0),
    t: 1,
    high: 0.5,
    then: null,
    seat: null,
    seatIs: {},
    toy: null,
    near: null,
  };
  let turn = 0,
    size = 1,
    roam = 3,
    trick = 6,
    dreaming = false;
  const body = () => own.pet().g;
  const spotBy = (t) => {
    const p = t.root.position;
    if (DECOR[t.key].spot === 'wall') return V(p.x * 0.45, 0, 1);
    const s = p.x > 0.5 ? -1 : p.x < -0.5 ? 1 : p.x + body().position.x > 0 ? 1 : -1;
    return V(p.x + s * (t.bounds.max.x + 0.5), 0, p.z + 0.45);
  };
  const jump = (to, then, high = 0.55) => {
    const g = body();
    me.from.copy(g.position);
    me.to.copy(to);
    me.t = 0;
    me.high = max(high, to.y - g.position.y + 0.35);
    me.then = then;
    me.seat = me.aim = me.stroll = null;
    dreaming = false;
    size = 1;
    const dx = to.x - g.position.x;
    turn = abs(dx) > 0.3 ? Math.sign(dx) * 0.6 : 0;
    squeak(1.2);
  };
  const pet = {
    hop(t, target, then) {
      me.toy = t;
      me.near = null;
      const seat = target.isVector3 ? null : target;
      jump(seat ? at(seat) : target, then);
      me.aim = seat;
    },
    beside(t, then) {
      if (me.near === t) return void then?.();
      me.toy = null;
      me.near = t;
      me.aim = null;
      jump(spotBy(t), then);
    },
    under: (t, then) => pet.beside(t, then),
    spot: spotBy,
    claim(t) {
      me.toy = t;
    },
    home() {
      me.toy = me.near = me.aim = null;
      if (body().position.distanceTo(HOME) > 0.5) jump(HOME);
      else {
        me.seat = null;
        size = 1;
      }
    },
    sit(o, how = {}) {
      me.seat = o;
      me.seatIs = how;
      size = how.size || 1;
      if (!how.turn) turn = how.face || 0;
    },
    isOn: (t) => me.toy === t && me.t >= 1,
    on: (t) => me.toy === t,
    isAt: (t) => me.near === t || me.toy === t,
    pos: (x, y, z) =>
      body()
        .position.clone()
        .add(V(x, y * size, z)),
    mouth: () => own.pet().mouth.getWorldPosition(V(0, 0, 0)),
    mood: (k, soft) => own.act(k, soft),
    joy: () => own.joy(),
    chew: () => own.chew(),
    sleep: (on) => own.sleep((dreaming = on)),
    look(v) {
      const g = body();
      own.look((v.x - g.position.x) / 1.4, (v.y - g.position.y - 0.7) / 1.6);
    },
    dance: (v) => own.dance(v),
    hide(on) {
      body().visible = !on;
    },
    hidden: () => !body().visible,
    chase(v, dt) {
      const g = body(),
        d = V(v.x - g.position.x, 0, v.z - g.position.z),
        far = d.length();
      if (me.t < 1 || far < 0.25) return;
      me.toy = active;
      g.position.addScaledVector(d.normalize(), min(far, 1.9 * dt));
      g.position.y = abs(sin(time * 11)) * 0.12;
      turn = max(-0.9, min(0.9, d.x * 0.9));
    },
  };
  const movePet = (dt, k) => {
    const g = body();
    if (me.t < 1) {
      me.t = min(1, me.t + dt / 0.55);
      if (me.aim) me.to.copy(at(me.aim));
      g.position.lerpVectors(me.from, me.to, me.t);
      g.position.y += sin(me.t * PI) * me.high * 0.8;
      if (me.t === 1) {
        own.land();
        turn = 0;
        const f = me.then;
        me.then = null;
        f?.();
      }
    } else if (me.seat) {
      me.seat.updateWorldMatrix(true, false);
      me.seat.getWorldPosition(g.position);
    } else if (!me.toy && !me.near && !now.edit) wander(dt);
    if (me.seat && me.seatIs.turn) {
      me.seat.getWorldQuaternion(g.quaternion);
      if (me.seatIs.face) g.rotateY(me.seatIs.face);
    } else {
      g.rotation.x = g.rotation.z = 0;
      g.rotation.y = mix(g.rotation.y, turn, k);
    }
    own.scale(size);
  };
  /* Nobody is playing: it potters about, and now and then looks at one of the toys. */
  const wander = (dt) => {
    const g = body();
    turn = 0;
    if (calm) return;
    if ((roam -= dt) < 0) {
      roam = rnd(3, 6);
      const t = Object.values(toys)[(random() * Object.keys(toys).length) | 0];
      if (t && random() < 0.6) pet.look(at(t.g, 0, 0.8, 0));
      me.stroll = V(rnd(-0.55, 0.55), 0, HOME.z + rnd(-0.5, 0.5));
    }
    if ((trick -= dt) < 0) {
      trick = rnd(6, 10);
      own.trick();
    }
    if (me.stroll) {
      const d = me.stroll.clone().sub(g.position).setY(0);
      if (d.length() < 0.04) {
        me.stroll = null;
        g.position.y = 0;
      } else {
        g.position.addScaledVector(d.clone().normalize(), min(d.length(), 0.7 * dt));
        g.position.y = abs(sin(time * 9)) * 0.06;
        turn = max(-0.7, min(0.7, d.x * 1.5));
      }
    } else g.position.y = mix(g.position.y, 0, min(1, dt * 8));
  };

  /* ----- what toys may ask for ----- */
  const sprite = (kind) =>
    new T.Sprite(new T.SpriteMaterial({ map: TX[kind], transparent: true, depthWrite: false }));
  const r = {
    scene: S,
    pet,
    at,
    sprite,
    jet,
    tone,
    box,
    tada,
    pop,
    yum,
    water,
    squeak,
    get time() {
      return time;
    },
    whoosh: () => tone(260, 0.28, 0.07, 'sine', 760),
    creak: () => tone(210, 0.12, 0.06, 'triangle', 260),
    spark(kind, v, o) {
      spark(kind, v.x, v.y, v.z, o);
    },
    burst(kind, v, n) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * PI;
        spark(kind, v.x, v.y, v.z, { vx: sin(a) * 1.4, vy: Math.cos(a) * 1.3 + 0.6, g: 1.2, s: 0.22 });
      }
    },
    drop(v) {
      jet(v, 0x7cc9f5, { s: 0.035, vx: 0, vy: -2.6, vz: 0, g: 4, l: 0.6 });
    },
    /** A round light on a toy. Call the result with a color, or null to put it out. */
    glow(o, s, forward = 0.1) {
      const g = sprite('puff');
      g.material.blending = T.AdditiveBlending;
      g.material.opacity = 0.5;
      g.scale.setScalar(s);
      g.position.z = forward;
      g.visible = false;
      o.add(g);
      return (color) => {
        g.visible = color !== null;
        if (color !== null) g.material.color.copy(lin(color));
      };
    },
    shade(v) {
      dark = v;
    },
    tell(text) {
      own.tell(text);
      told = 1.6;
    },
    stay(on = true) {
      if (on) quiet = min(quiet, REST - 2);
    },
    side: (t) => (own.px.x > own.screen(at(t.g))[0] ? -1 : 1),
    held: (t) => own.down() && !lift && (!t || held === t),
    finger(z) {
      return onPlane(new T.Plane(V(0, 0, 1), -z));
    },
    touches(v, reach) {
      const [x, y] = own.screen(v),
        [x2] = own.screen(tmp.copy(v).setX(v.x + reach));
      return hypot(own.px.x - x, own.px.y - y) < max(24, abs(x2 - x) * 1.3);
    },
    /** Which of these parts is under her finger. Small ones count from a little further away. */
    pick(keys) {
      const hit = own.ray().intersectObjects(
        keys.map((k) => k.g),
        true,
      )[0];
      if (hit) return keys.findIndex((k) => k.g === hit.object.parent);
      let best = -1,
        near = 30;
      keys.forEach((k, i) => {
        const [x, y] = own.screen(
          k.g.children[0].getWorldPosition(V(0, 0, 0)).setY(k.g.getWorldPosition(tmp).y),
        );
        const d = hypot(own.px.x - x, own.px.y - y);
        if (d < near) {
          near = d;
          best = i;
        }
      });
      return best;
    },
  };
  const onPlane = (plane) => own.ray().ray.intersectPlane(plane, V(0, 0, 0)) || V(0, 0, 0);

  /* ----- using a toy ----- */
  const letGo = () => {
    if (!active) return;
    active.play.leave?.();
    active = null;
    dark = 0;
    body().visible = true;
    pet.sleep(false);
    if (told) own.tell('');
    pet.home();
  };
  const use = (t) => {
    if (active !== t) {
      const wasPlaying = !!active;
      if (wasPlaying) {
        active.play.leave?.();
        dark = 0;
        body().visible = true;
        pet.sleep(false);
        me.seat = null;
        me.then = null;
        me.toy = me.near = null;
        size = 1;
        if (me.t < 1) me.t = 1;
      }
      active = t;
      own.played(t.key);
    }
    quiet = 0;
  };
  const toyUnder = () => {
    const list = Object.values(toys),
      hit = own.ray().intersectObjects(list.map((t) => t.touch))[0];
    return hit ? { t: list.find((t) => t.touch === hit.object), far: hit.distance } : null;
  };

  /* She tapped the bare floor: the pet comes there, off whatever it was playing on. */
  const come = () => {
    const v = onPlane(new T.Plane(V(0, 1, 0), 0));
    if (v.z < -2 || v.z > 4 || abs(v.x) > 2.3) return;
    if (active) letGo();
    me.toy = me.near = null;
    jump(v.setZ(min(3.4, v.z)), null, 0.4);
    roam = 5;
  };

  /* ----- moving toys about ----- */
  const markerFor = (slot) => {
    if (markers[slot]) return markers[slot];
    const g = new T.Group(),
      m = new T.Mesh(
        new T.RingGeometry(0.4, 0.5, 40),
        new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }),
      );
    const plus = [
      [0.34, 0.08],
      [0.08, 0.34],
    ].map(([w, h]) => {
      const b = new T.Mesh(new T.PlaneGeometry(w, h), m.material);
      g.add(b);
      return b;
    });
    g.add(m, ...plus);
    g.position.copy(SPOTS[slot]);
    if (slot[0] === 'f') {
      g.rotation.x = -PI / 2;
      g.position.y = 0.04;
    } else g.position.z = WALL_Z + 0.06;
    stage.add(g);
    return (markers[slot] = g);
  };
  const showMarkers = () => {
    for (const slot in SPOTS) {
      const m = markerFor(slot);
      m.visible =
        !!now?.edit &&
        (!toys[slot] || toys[slot] === lift) &&
        (!lift || SLOTS[DECOR[lift.key].spot].includes(slot));
    }
  };
  const nearestSlot = (t) =>
    SLOTS[DECOR[t.key].spot]
      .map((slot) => {
        const [x, y] = own.screen(SPOTS[slot]);
        const d = t.root.position.distanceTo(SPOTS[slot]);
        return { slot, d, x, y };
      })
      .sort((a, b) => a.d - b.d)[0].slot;

  /* Step back until every spot fits between the buttons, then push the picture down or up to put it there. */
  const fit = () => {
    const { top, low, W, H } = own.free();
    const height = (p, d) => {
      const y = p.y - 1.5;
      const up = y * Math.cos(TILT) - p.z * sin(TILT);
      return (H / 2) * (1 - up / ((d - y * sin(TILT) - p.z * Math.cos(TILT)) * HALF));
    };
    let far = max(2.5 / (HALF * (W / H)), 4.4 / HALF);
    while (far < 60 && height(FRONT, far) - height(TOP, far) > low - top) far += 0.25;
    return { far, push: min(max(0, top - height(TOP, far)), low - height(FRONT, far)) };
  };

  /** Show what the app has saved: only what changed is built again. */
  const sync = (next) => {
    const fresh = now?.place !== next.place;
    if (fresh || (next.edit && !now?.edit)) letGo();
    if (fresh || now.paper !== next.paper || now.carpet !== next.carpet) dressStage(next);
    const have = {};
    for (const slot in toys) {
      have[toys[slot].key] = toys[slot];
      delete toys[slot];
    }
    for (const [slot, key] of Object.entries(next.toys)) {
      const t = have[key] || makeToy(key);
      delete have[key];
      if (!t.play) {
        t.play = t.def.play(t, r);
        t.root.position.copy(SPOTS[slot]);
        if (!fresh) {
          t.born = 0;
          tone(700, 0.18, 0.08, 'sine', 300);
        }
        stage.add(t.root);
      }
      t.slot = slot;
      toys[slot] = t;
    }
    for (const key in have) {
      if (active === have[key]) letGo();
      have[key].play.leave?.();
      stage.remove(have[key].root);
      throwAway(have[key]);
    }
    now = next;
    showMarkers();
  };

  /* ----- the mode, as index.js runs it ----- */
  const mode = {
    go() {
      stage.visible = true;
      quiet = 0;
      dark = 0;
      zoom = 1;
      view = null;
      Object.assign(me, { t: 1, then: null, seat: null, toy: null, near: null, aim: null, stroll: null });
      size = 1;
      turn = 0;
      body().position.copy(HOME);
      focus.set(0, 0, 0);
      own.enter();
    },
    end() {
      if (active) letGo();
      lift = null;
      me.t = 1;
      stage.visible = false;
      cam.clearViewOffset();
      for (let i = bits.length; i--;) bits[i].userData.l = 0;
      const g = body();
      g.visible = true;
      g.rotation.set(0, 0, 0);
      g.position.set(0, 0, 0);
      own.leave();
    },
    down(onPet) {
      bare = false;
      flick.x = flick.y = 0;
      const hit = toyUnder(),
        petFirst = onPet && body().visible && (!hit || own.petDistance() < hit.far);
      if (now.edit) {
        if (hit) {
          lift = held = hit.t;
          pop();
          showMarkers();
        }
        return;
      }
      // While the pet is on a toy, touching the pet is touching the toy.
      if (petFirst && !(active && me.toy === active)) {
        held = null;
        if (!active) own.act('', false, true);
        own.joy();
        r.spark('heart', pet.pos(0, 1, 0.4));
        quiet = 0;
        return;
      }
      held = petFirst ? active : hit?.t || null;
      if (held) {
        use(held);
        held.play.tap?.(true);
      } else if (active?.play.far) {
        quiet = 0;
        active.play.tap?.(false);
      } else {
        bare = true;
      }
    },
    move() {
      if (!own.down()) return;
      flick.x = flick.x * 0.6 + own.px.dx;
      flick.y = flick.y * 0.6 + own.px.dy;
      if (lift) return;
      if (active) {
        quiet = 0;
        if (held || active.play.far || me.toy === active) active.play.drag?.(own.px.dx, own.px.dy);
      }
    },
    up() {
      if (lift) {
        const t = lift;
        lift = null;
        if (own.px.mv < 14) own.stow(t.key);
        else own.move(t.key, nearestSlot(t));
        showMarkers();
      } else if (held) held.play.up?.(flick);
      else if (bare && own.px.mv < 14) come();
      held = null;
    },
    tick(dt, t, k) {
      time = t;
      if (!now) return;
      for (const slot in toys) {
        const toy = toys[slot],
          root = toy.root;
        toy.born = min(9, toy.born + dt);
        const b = toy.born;
        const drop = b < 0.9 ? abs(Math.cos(min(1, b / 0.8) * PI * 1.5)) * (1 - b / 0.9) * 1.6 : 0;
        if (toy === lift) {
          const wallToy = DECOR[toy.key].spot === 'wall',
            v = wallToy
              ? onPlane(new T.Plane(V(0, 0, 1), -SPOTS.w0.z - 0.4))
              : onPlane(new T.Plane(V(0, 1, 0), -0.35));
          if (own.px.mv > 14) {
            if (wallToy)
              root.position.lerp(
                tmp.set(max(-1.9, min(1.9, v.x)), max(2, min(4.6, v.y)), v.z),
                min(1, dt * 18),
              );
            else
              root.position.lerp(
                tmp.set(max(-1.9, min(1.9, v.x)), 0.35, max(-2, min(3.2, v.z))),
                min(1, dt * 18),
              );
          }
        } else {
          root.position.lerp(tmp.copy(SPOTS[slot]), min(1, dt * 10));
          if (drop) root.position.y = SPOTS[slot].y + drop;
        }
        root.scale.setScalar(min(1, 0.2 + b * 4) * (toy === lift ? 1.1 : 1));
        root.rotation.z = now.edit && toy !== lift && !calm ? sin(t * 9 + root.position.x * 5) * 0.025 : 0;
        toy.play.idle?.(dt);
      }
      if (active) {
        quiet += own.down() ? 0 : dt;
        active.play.tick?.(dt);
        if (quiet > REST) letGo();
      }
      if (told && (told = max(0, told - dt)) === 0) own.tell('');
      movePet(dt, k);
      if (dreaming) own.look(0, 0);
      for (const slot in markers) markers[slot].scale.setScalar(1 + sin(t * 4) * 0.06);
    },
    camera(dt) {
      const near = active && !now.edit ? (WIDE.includes(active.key) ? 1 : NEAR[active.key] || 0.74) : 1,
        k = 1 - Math.exp(-dt * 4);
      zoom = mix(zoom, near, k);
      if (near < 1) {
        const p = active.root.position;
        tmp.set(p.x * 0.72, DECOR[active.key].spot === 'wall' ? 2.4 : 0.95, p.z * 0.75);
      } else tmp.set(0, 1.5, 0);
      if (focus.lengthSq() === 0) focus.copy(tmp);
      focus.lerp(tmp, k);
      const { W, H } = own.size(),
        key = [W, H, now.edit].join();
      if (fittedFor !== key) {
        fitted = fit();
        fittedFor = key;
      }
      view ??= { ...fitted };
      view.far = mix(view.far, fitted.far, k);
      view.push = mix(view.push, near < 1 ? 0 : fitted.push, k);
      const d = view.far * zoom;
      cam.position.set(focus.x, focus.y + sin(TILT) * d, focus.z + Math.cos(TILT) * d);
      cam.lookAt(focus);
      cam.setViewOffset(W, H, 0, -view.push, W, H);
      cam.updateProjectionMatrix();
    },
    /** For the tests: which toy is in use, and where each one is on screen. */
    state: () =>
      `${active?.key || '-'} ${me.toy ? 'on' : me.near ? 'near' : 'free'} ${JSON.stringify(
        Object.fromEntries(
          Object.values(toys).map((t) => [
            t.key,
            own.screen(t.touch.getWorldPosition(V(0, 0, 0))).map(Math.round),
          ]),
        ),
      )}`,
  };
  return { mode, sync, dark: () => dark, size: PET };
};
