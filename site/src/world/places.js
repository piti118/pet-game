/* Where the care games happen: a bathroom, a meadow, a night sky, a kitchen and a market street.
   Each is built the first time it is needed and stands behind the pet. The games themselves are in index.js. */
import { S, T, PI, lin, rnd, sin, surface } from './scene.js';
import { part, around } from './build.js';
import { carpetTexture, paperTexture, paintedSky } from './papers.js';
import { softPicture } from './shade.js';
import { light, realSky, underSky } from './sky.js';

const PASTEL = [0xff9fc0, 0xffc48a, 0xffe58a, 0xa9e6b0, 0x9fd4ff, 0xcdb4ff];

/* A wall and a floor with pictures on them. `size` is how big one tile of the picture is. */
const box = (g, { paper, floor, z, size = 1 }) => {
  const plane = (map, w, h) => {
    const m = surface(g, w, h, map);
    m.scale.setScalar(size);
    underSky(m.material, 'wall');
    return m;
  };
  plane(paperTexture(paper), 20, 16).position.set(0, 8 * size, z);
  if (!floor) return; // the kitchen counter hides it
  const f = plane(carpetTexture(floor), 20, 20);
  f.rotation.x = -PI / 2;
  f.position.z = z + 10 * size;
  softPicture(g, 'edge', [24, 1], [0, 0.01, z + 0.5], { turn: [-PI / 2, 0, 0], opacity: 0.3 });
};
/* The open air: a painted sky far away, and ground that runs up to it. Both go with the time of day,
   except where the sky has a picture of its own. */
const open = (g, ground, { far = -9, sky } = {}) => {
  const back = new T.Mesh(
    new T.PlaneGeometry(30, 13),
    new T.MeshBasicMaterial({ map: sky ? paintedSky(sky) : realSky }),
  );
  back.position.set(0, 3.6, far - 0.6);
  back.renderOrder = 6;
  const land = surface(g, 40, 30, null, ground);
  land.rotation.x = -PI / 2;
  land.position.z = far + 15;
  g.add(back);
  if (!sky) underSky(land.material, 'out', ground);
};
const cloud = (p, x, y, z, s, c = 0xffffff) => {
  for (const [a, b, r] of [
    [-0.95, 0, 0.55],
    [-0.3, 0.28, 0.75],
    [0.45, 0.16, 0.66],
    [1.05, -0.05, 0.45],
    [0, -0.14, 0.7],
  ])
    p.ball(c, [r * s, r * s * 0.86, r * s * 0.6], [x + a * s, y + b * s, z]);
};
const flower = (p, x, z, c, s = 1) => {
  p.tube(0x6fb85c, [0.014 * s, 0.014 * s, 0.2 * s], [x, 0.1 * s, z]);
  around(5, 0.07 * s, (a, b) => p.ball(c, [0.055 * s, 0.055 * s, 0.03 * s], [x + a, 0.22 * s + b, z]));
  p.ball(0xffc94d, [0.045 * s, 0.045 * s, 0.035 * s], [x, 0.22 * s, z + 0.025 * s]);
};

const SOFT_CLOUDS = [
  [-2.7, 0.1, -6.4, 0.95],
  [2.9, 0.2, -6.6, 1.05],
  [0.1, -0.3, -6.8, 1.1],
];
/* A big soft cushion to sleep on. */
const cushion = (g) => {
  const q = part(g, [0, 0, 0], 'velvet');
  q.ball(0xcdb8ff, [1.55, 0.3, 1.1], [0, -0.1, 0.1]);
  around(24, 1.5, (x, z) => q.ball(0xffe9a8, 0.05, [x, -0.02, 0.1 + z * 0.71]));
  q.seal();
};

const BUILD = {
  bathroom(g) {
    box(g, { paper: 'bath', floor: 'tiles', z: -3.4 });
    const p = part(g, [0, 0, -3.4], 'shiny');
    p.box(0xffffff, [20, 0.16, 0.12], [0, 1.72, 0.05], [0, 0, 0], 0.05);
    p.box(0xffffff, [20, 0.2, 0.12], [0, 0.1, 0.05], [0, 0, 0], 0.05);
    // A round window with bubbles of light.
    p.ring(0xffffff, [0.62, 0.09], [1.02, 3.05, 0.08]);
    p.ball(0x9fdcff, [0.58, 0.58, 0.03], [1.02, 3.05, 0.02]);
    cloud(p, 1.0, 2.9, 0.06, 0.24);
    // A shelf with bottles.
    p.box(0xffffff, [1.35, 0.09, 0.42], [-1.05, 2.42, 0.2], [0, 0, 0], 0.04);
    [
      [-1.5, 0xff9fb6, 0.42],
      [-1.2, 0xffd36b, 0.32],
      [-0.55, 0x9b8cf0, 0.36],
    ].forEach(([x, c, h]) => {
      p.tube(c, [0.1, 0.12, h], [x, 2.47 + h / 2, 0.2]).tube(0xffffff, [0.045, 0.045, 0.1], [x, 2.52 + h, 0.2]);
      p.ball(0xffffff, [0.07, 0.07, 0.02], [x, 2.45 + h / 2, 0.31]);
    });
    p.ball(0xffd84a, [0.16, 0.12, 0.13], [-0.87, 2.58, 0.2]).ball(0xffd84a, 0.1, [-0.79, 2.72, 0.2]);
    p.ball(0xff9a3c, [0.055, 0.025, 0.045], [-0.69, 2.71, 0.23]).ball(0x3a1a26, 0.016, [-0.75, 2.75, 0.285]);
    p.seal();
    const m = part(g, [0, 0, 0.35], 'plush');
    m.tube(0xffffff, [1.62, 1.66, 0.05], [0, 0.03, 0], [0, 0, 0], [1, 1, 0.62]);
    m.tube(0xffc3d2, [1.36, 1.36, 0.05], [0, 0.05, 0], [0, 0, 0], [1, 1, 0.62]);
    m.seal().castShadow = false;
  },
  meadow(g) {
    open(g, 0xa9df94);
    const p = part(g);
    for (const [x, y, z, s, c] of [
      [-4.6, -1.3, -8.4, 3.6, 0x9fd6b4],
      [4.4, -1.7, -8.2, 4.1, 0x93cda9],
      [0.4, -3.1, -7.6, 4.2, 0xb1e2a2],
      [-3.4, -1.7, -6, 2.5, 0xa1da92],
      [3.6, -1.9, -5.6, 2.6, 0x9ad68b],
    ])
      p.ball(c, [s, s, s * 0.35], [x, y, z]);
    cloud(p, -1.9, 4.4, -8.6, 0.62);
    cloud(p, 2.1, 5.3, -8.6, 0.5, 0xfff0f8);
    cloud(p, 1.5, 2.9, -8.8, 0.36, 0xffe9f4);
    // Round trees and a picket fence.
    for (const [x, z, s] of [
      [-2.35, -4.6, 1],
      [2.5, -4.9, 1.15],
    ]) {
      p.tube(0xc98f63, [0.09 * s, 0.13 * s, 0.9 * s], [x, 0.45 * s, z]);
      p.ball(0x86cb78, [0.62 * s, 0.6 * s, 0.55 * s], [x, 1.3 * s, z]).ball(0x98d888, [0.4 * s, 0.38 * s, 0.4 * s], [x - 0.3 * s, 1.55 * s, z + 0.2]);
      for (const [a, b] of [[-0.2, 1.2], [0.25, 1.45], [0.1, 1.05]]) p.ball(0xff8fab, 0.07 * s, [x + a * s, b * s, z + 0.53 * s]);
    }
    for (let i = -7; i <= 7; i++) p.box(0xffffff, [0.16, 0.62, 0.07], [i * 0.42, 0.31, -3.6], [0, 0, 0], 0.03).ball(0xffffff, [0.08, 0.08, 0.035], [i * 0.42, 0.64, -3.6]);
    for (const y of [0.22, 0.46]) p.box(0xffffff, [7, 0.07, 0.04], [0, y, -3.65], [0, 0, 0], 0.015);
    for (const [x, z, c, s] of [
      [-1.6, -1.6, 0xffffff, 1.2], [1.75, -1.9, 0xffb3cf, 1.3], [-1.25, 1.7, 0xffb3cf, 0.9], [1.2, 1.5, 0xffffff, 0.9],
      [-0.6, 2.7, 0xffe58a, 0.8], [0.85, 2.9, 0xcdb4ff, 0.8], [2, -0.4, 0xffe58a, 1.1], [-2, -0.2, 0xcdb4ff, 1.1],
    ]) flower(p, x, z, c, s);
    for (let i = 0; i < 34; i++) {
      const x = ((i * 0.77) % 4.6) - 2.3, z = ((i * 1.31) % 6.4) - 3;
      for (const q of [-1, 0, 1]) p.ball(0x8ccf7a, [0.018, 0.07, 0.018], [x + q * 0.035, 0.05, z], [0, 0, -q * 0.45]);
    }
    p.seal();
  },
  night(g) {
    open(g, 0x5a4a94, { sky: 'night' });
    const p = part(g);
    for (const [x, y, z, s] of SOFT_CLOUDS) cloud(p, x, y, z, s, 0x8f80cf);
    cloud(p, -2, 3.2, -8.4, 0.4, 0x7a6bbb);
    p.seal();
    const moon = new T.Mesh(new T.SphereGeometry(0.5, 32, 20), new T.MeshBasicMaterial({ color: lin(0xfff0bc) }));
    moon.position.set(1.75, 1.95, -8);
    g.add(moon);
    softPicture(g, 'glow', [4.4, 4.4], [1.75, 1.95, -8.3], { color: 0xffe9b0, opacity: 0.5, add: true });
    cushion(g);
  },
  /* Where the pet sleeps while it is light outside. */
  nap(g) {
    open(g, 0xe6defa);
    const p = part(g);
    for (const [x, y, z, s] of SOFT_CLOUDS) cloud(p, x, y, z, s);
    cloud(p, -2, 3.6, -8.4, 0.45);
    cloud(p, 2, 4.3, -8.4, 0.4);
    p.seal();
    cushion(g);
  },
  kitchen(g) {
    box(g, { paper: 'kitchen', z: -3.2 });
    const p = part(g, [0, 0, -3.2], 'shiny');
    for (const [y, x, w] of [[2.75, -1.2, 1.5], [2.75, 1.25, 1.5]]) {
      p.box(0xe2aa70, [w, 0.09, 0.44], [x, y, 0.22], [0, 0, 0], 0.035);
      for (const s of [-1, 1]) p.box(0xd1965b, [0.07, 0.22, 0.26], [x + s * w * 0.36, y - 0.14, 0.14], [0, 0, 0], 0.03);
    }
    // Jars, cups and a plant.
    for (const [x, c, h] of [[-1.72, 0xffb3c4, 0.34], [-1.36, 0xffe08a, 0.28], [-1.02, 0xa9e0c8, 0.38]]) {
      p.tube(0xffffff, [0.14, 0.14, h], [x, 2.8 + h / 2, 0.24]).tube(c, [0.145, 0.145, h * 0.55], [x, 2.8 + h * 0.3, 0.24]);
      p.tube(c, [0.15, 0.15, 0.06], [x, 2.83 + h, 0.24]).ball(c, 0.045, [x, 2.89 + h, 0.24]);
    }
    for (const [x, c] of [[0.78, 0x9fd4ff], [1.14, 0xffa8bc]]) p.tube(c, [0.13, 0.1, 0.22], [x, 2.91, 0.24]).ring(c, [0.065, 0.02], [x + 0.14, 2.91, 0.24]);
    p.tube(0xf2a07c, [0.15, 0.1, 0.22], [1.62, 2.91, 0.24]);
    around(7, 0.1, (a, b) => p.ball(0x7cc36a, [0.07, 0.15, 0.05], [1.62 + a, 3.12, 0.24 + b], [b * 4, 0, -a * 4]));
    p.pipe(0xd1965b, [[-1.1, 1.98, 0.1], [0, 1.98, 0.1], [1.1, 1.98, 0.1]], 0.03);
    [[-0.9, 0xff9fb4], [0.95, 0x8fcbff]].forEach(([x, c]) => p.tube(c, [0.02, 0.02, 0.4], [x, 1.76, 0.14]).ball(c, [0.12, 0.14, 0.04], [x, 1.5, 0.14]));
    p.seal();
  },
  market(g) {
    open(g, 0xf3dcb8, { far: -7 });
    const p = part(g);
    for (const [x, y, s, c] of [[-3.2, -1.2, 2.6, 0xa6dc94], [3.3, -1.3, 2.8, 0x98d488], [0, -2, 2.9, 0xb5e4a2]]) p.ball(c, [s, s, 0.7], [x, y, -6.6]);
    // Little houses.
    [[-1.75, 0xffd0b0, 0xe8788a], [-0.72, 0xfff1d6, 0x8f9fe8], [0.72, 0xffdbe3, 0xf0a95c], [1.75, 0xdff0ff, 0xe8788a]].forEach(([x, wall, roof], i) => {
      const h = 1.05 + (i % 2) * 0.22;
      p.box(wall, [0.86, h, 0.7], [x, h / 2, -4.6], [0, 0, 0], 0.07);
      p.tube(roof, [0.02, 0.74, 0.55], [x, h + 0.24, -4.6], [0, PI / 4, 0]);
      p.ball(0xfff3c0, [0.13, 0.15, 0.03], [x - 0.18, h * 0.64, -4.24]).ball(0xfff3c0, [0.13, 0.15, 0.03], [x + 0.18, h * 0.64, -4.24]);
      p.box(roof, [0.22, 0.4, 0.05], [x, 0.2, -4.24], [0, 0, 0], 0.02);
    });
    // Flags on a string.
    const line = [];
    for (let i = 0; i <= 14; i++) {
      const x = -2.4 + i * 0.343, y = 2.28 - sin((i / 14) * 2 * PI + 0.6) ** 2 * 0.2;
      line.push([x, y, -2.6]);
      if (i % 1 === 0) p.heart(PASTEL[i % 6], 0.62, [x, y - 0.13, -2.6]);
    }
    p.pipe(0xffffff, line, 0.016);
    for (let i = 0; i < 40; i++) p.ball(i % 2 ? 0xead0a8 : 0xf8e8cc, [0.17, 0.018, 0.12], [((i * 0.83) % 4.4) - 2.2, 0, ((i * 0.57) % 4.4) - 2.6]);
    p.seal();
  },
}; // prettier-ignore

const TWINKLES = 16;
/* Where stars come out at night, and how low. */
const STARRY = { night: 1.2, nap: 2.4, meadow: 3.1, market: 2.9 };
export const createPlaces = (star) => {
  const made = {};
  let now = '';
  const twinkle = [];
  return {
    /** Show one of the places, or none. */
    show(name) {
      now = name;
      if (name && !made[name]) {
        made[name] = new T.Group();
        BUILD[name](made[name]);
        S.add(made[name]);
        if (name in STARRY)
          for (let i = 0; i < TWINKLES; i++) {
            const m = new T.Sprite(new T.SpriteMaterial({ map: star, transparent: true }));
            m.position.set(rnd(-3.4, 3.4), rnd(STARRY[name], 5), -7.5);
            m.userData.size = rnd(0.12, 0.3);
            m.userData.place = name;
            twinkle.push(m);
            made[name].add(m);
          }
      }
      for (const k in made) made[k].visible = k === name;
    },
    tick(t) {
      twinkle.forEach((m, i) => {
        if (m.userData.place !== now) return;
        m.material.opacity = now === 'night' ? 1 : light.night * 0.7;
        m.visible = m.material.opacity > 0.02;
        m.scale.setScalar(m.userData.size * (1 + sin(t * 1.7 + i * 2.1) * 0.22));
      });
    },
    get now() {
      return now;
    },
  };
};
