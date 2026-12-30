/* Home: a real room around the pet. Everything she can use is a piece of furniture that stands here,
   and `spots` tells the app where each one is on the screen, for its button and label. */
import { S, T, V, PI, cam, lin, surface, sin, cos, max, mix } from './scene.js';
import { part, around } from './build.js';
import { carpetTexture, paperTexture } from './papers.js';
import { lettersReady, paintClock } from './clockface.js';
import { light, underSky, viewTexture } from './sky.js';
import { shadowUnder, softPicture } from './shade.js';

const WALL = -2.9;
const RAINBOW = [0xff9fc0, 0xffc48a, 0xffe58a, 0xa9e6b0, 0x9fd4ff, 0xcdb4ff];
/* The three rooms she can have. */
const STYLE = {
  plain: {
    paper: 'plain', floor: 'oak', panel: 0xfffaf3, rug: [0xff9fb2, 0xfff3f0, 0xffc6cf], curtain: 0xff8fa6,
    fridge: [0xb4e6d9, 0x86cdbb], door: [0x9d8cec, 0xffe9b8], tub: [0x86c6f2, 0xffffff], bed: [0x9d8cec, 0xffd95c],
    shelf: 0xd99c62, lamp: 0xffb52e, frame: 0xffffff, clock: 0xffa9b9,
  },
  stars: {
    paper: 'stars', floor: 'lilac', panel: 0x8a79d2, rug: [0x7a68c8, 0xffe9a0, 0x9b8ae6], curtain: 0x7f9bee,
    fridge: [0x9fb4f5, 0x7b90dd], door: [0x4f418f, 0xffe9a0], tub: [0x8fa6f7, 0xeef0ff], bed: [0x5f50ad, 0xffe07a],
    shelf: 0xb7a6f0, lamp: 0xffd24a, frame: 0xd9d0ff, clock: 0x8fa6f7,
  },
  unicorn: {
    paper: 'dream', floor: 'milk', panel: 0xffffff, rug: RAINBOW, curtain: 0xcdb4ff,
    fridge: [0xe9c9f5, 0xcfa3e8], door: [0xffb877, 0xfff3c4], tub: [0xffb3d9, 0xffffff], bed: [0xffb3d9, 0xbfe6ff],
    shelf: 0xffc7dd, lamp: 0xffd24a, frame: 0xffffff, clock: 0xc9b0ff,
  },
}; // prettier-ignore

/* Every room has the same clock on the wall. */
const clockTexture = new T.CanvasTexture(document.createElement('canvas'));
clockTexture.image.width = clockTexture.image.height = 512;
clockTexture.encoding = T.sRGBEncoding;
clockTexture.anisotropy = 8;

const build = {
  shell(g, c) {
    const wall = surface(g, 20, 16, paperTexture(c.paper));
    wall.position.set(0, 8, WALL);
    const floor = surface(g, 20, 20, carpetTexture(c.floor));
    floor.rotation.x = -PI / 2;
    floor.position.z = WALL + 10;
    for (const { material } of [wall, floor]) underSky(material, 'wall');
    // Panels along the bottom of the wall, and the shade where wall and floor meet.
    const p = part(g);
    p.box(c.panel, [20, 0.95, 0.05], [0, 0.48, WALL + 0.03], [0, 0, 0], 0.02);
    p.box(c.panel, [20, 0.1, 0.13], [0, 0.98, WALL + 0.06], [0, 0, 0], 0.045);
    p.box(c.panel, [20, 0.17, 0.12], [0, 0.08, WALL + 0.06], [0, 0, 0], 0.04);
    for (let i = -6; i <= 6; i++)
      p.box(c.panel, [0.52, 0.56, 0.05], [i * 0.66, 0.55, WALL + 0.055], [0, 0, 0], 0.025);
    p.seal();
    softPicture(g, 'edge', [20, 0.7], [0, 0.008, WALL + 0.35], { turn: [-PI / 2, 0, 0], opacity: 0.3 });
    softPicture(g, 'edge', [20, 1.6], [0, 5.2, WALL + 0.02], { turn: [0, 0, 0], opacity: 0.12 });
  },
  rug(g, c) {
    const p = part(g, [0, 0, 0.25], 'cloth'),
      n = c.rug.length;
    c.rug.forEach((color, i) => {
      const r = 1.32 - i * (n > 3 ? 0.17 : 0.2);
      p.tube(color, [r, r + 0.02, 0.03], [0, 0.012 + i * 0.006, 0]);
    });
    around(44, 1.34, (x, z) => p.ball(n > 3 ? 0xffffff : c.rug[1], [0.05, 0.025, 0.05], [x, 0.018, z]));
    p.seal().castShadow = false;
  },
  window(g, c) {
    const w = new T.Group();
    w.position.set(0, 2.72, WALL + 0.05);
    w.scale.set(0.84, 0.94, 1);
    g.add(w);
    const view = new T.Mesh(new T.PlaneGeometry(1.3, 1.36), new T.MeshBasicMaterial({ map: viewTexture }));
    view.position.z = 0.05;
    w.add(view);
    const p = part(w);
    for (const s of [-1, 1]) {
      p.box(c.frame, [0.11, 1.5, 0.12], [s * 0.66, 0, 0.04], [0, 0, 0], 0.04);
      p.box(c.frame, [1.42, 0.11, 0.12], [0, s * 0.69, 0.04], [0, 0, 0], 0.04);
    }
    p.box(c.frame, [0.06, 1.36, 0.07], [0, 0, 0.03], [0, 0, 0], 0.025);
    p.box(c.frame, [1.3, 0.06, 0.07], [0, 0.08, 0.03], [0, 0, 0], 0.025);
    p.box(c.frame, [1.62, 0.09, 0.3], [0, -0.76, 0.12], [0, 0, 0], 0.04);
    p.tube(0xd9a066, [0.03, 0.03, 1.95], [0, 0.88, 0.2], [0, 0, PI / 2]);
    for (const s of [-1, 1]) p.ball(0xffcf5c, 0.065, [s * 0.98, 0.88, 0.2]);
    // Two little pots on the sill.
    for (const [x, leaf] of [
      [-0.42, 0x7cc36a],
      [0.44, 0x8fd07c],
    ]) {
      p.tube(0xf2a07c, [0.09, 0.065, 0.13], [x, -0.65, 0.16]);
      around(5, 0.05, (a, b, t) =>
        p.ball(leaf, [0.05, 0.085, 0.03], [x + a, -0.53, 0.16 + b], [cos(t) * 0.5, 0, -sin(t) * 0.5]),
      );
      p.ball(x < 0 ? 0xff8fab : 0xffd95c, 0.045, [x, -0.45, 0.18]);
    }
    p.seal();
    const cloth = part(w, [0, 0, 0.16], 'cloth');
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const x = s * (0.94 - i * 0.105),
          long = 1.56 - i * 0.05;
        cloth.ball(c.curtain, [0.085, long / 2, 0.055], [x, 0.85 - long / 2, 0]);
      }
    for (const s of [-1, 1]) cloth.ball(0xffcf5c, [0.21, 0.035, 0.07], [s * 0.79, -0.12, 0.02]);
    for (let i = 0; i < 9; i++) cloth.ball(c.curtain, [0.14, 0.15, 0.06], [-0.92 + i * 0.23, 0.79, 0.05]);
    cloth.seal();
  },
  fridge(g, c) {
    const p = part(g, [-1.13, 0, -2.42], 'shiny'),
      [body, side] = c.fridge;
    p.box(body, [0.82, 1.6, 0.62], [0, 0.84, 0], [0, 0, 0], 0.15);
    p.box(side, [0.72, 0.022, 0.02], [0, 1.08, 0.305], [0, 0, 0], 0.008);
    for (const [y, h] of [
      [1.3, 0.2],
      [0.76, 0.34],
    ])
      p.box(0xffffff, [0.055, h, 0.07], [-0.27, y, 0.33], [0, 0, 0], 0.025);
    for (const x of [-0.27, 0.27]) p.tube(side, [0.06, 0.05, 0.08], [x, 0.04, 0.16]);
    p.star(0xffd34d, 0.62, [0.12, 1.33, 0.31]);
    p.heart(0xff8fab, 0.36, [0.21, 0.86, 0.31], [0, 0, 0.2]);
    p.box(0xffffff, [0.2, 0.24, 0.012], [0.06, 0.66, 0.312], [0, 0, -0.08], 0.005);
    if (c.paper === 'dream') {
      for (let i = 0; i < 5; i++)
        p.tube(
          i % 2 ? 0xffc94d : 0xfff0c4,
          [0.07 - i * 0.014, 0.084 - i * 0.014, 0.085],
          [0, 1.68 + i * 0.08, 0.05],
        );
      for (const s of [-1, 1]) {
        p.ball(0xffffff, [0.08, 0.16, 0.05], [s * 0.27, 1.72, 0.02], [0, 0, -s * 0.3]);
        p.ball(0xffb3cf, [0.045, 0.1, 0.03], [s * 0.27, 1.71, 0.05], [0, 0, -s * 0.3]);
      }
    }
    p.seal();
    return p.g;
  },
  door(g, c) {
    const p = part(g, [1.1, 0, WALL + 0.06]),
      half = new T.Shape();
    const arch = (w, h, d, color, z) => {
      const s = new T.Shape();
      s.moveTo(-w, 0);
      s.lineTo(-w, h);
      s.absarc(0, h, w, PI, 0, true);
      s.lineTo(w, 0);
      p.solid(color, s, d, [0, 0, z]);
    };
    arch(0.5, 1.13, 0.09, c.frame, 0);
    arch(0.4, 1.12, 0.07, c.door[0], 0.06);
    half.moveTo(-0.28, 0);
    half.absarc(0, 0, 0.28, PI, 0, true);
    p.solid(c.door[1], half, 0.03, [0, 1.12, 0.14]);
    p.star(0xff8fab, 0.62, [0, 1.24, 0.17]);
    for (const x of [-0.17, 0.17]) p.box(c.door[0], [0.27, 0.72, 0.05], [x, 0.56, 0.15], [0, 0, 0], 0.022);
    p.ball(0xffcf5c, 0.055, [0.28, 0.98, 0.2]);
    p.seal();
    return p.g;
  },
  tub(g, c) {
    const t = new T.Group();
    t.position.set(-0.76, 0, 1.6);
    t.rotation.y = 0.3;
    t.scale.setScalar(0.84);
    g.add(t);
    const p = part(t, [0, 0, 0], 'shiny');
    p.dome(c.tub[0], 1, [0, 0.43, 0], [0.46, 0.36, 0.32], [PI, 0, 0]);
    p.tube(0xeaf7ff, [0.4, 0.4, 0.02], [0, 0.4, 0], [0, 0, 0], [1.1, 1, 0.75]);
    p.ring(c.tub[1], [0.4, 0.045], [0, 0.42, 0], [PI / 2, 0, 0], [1.12, 0.76, 1]);
    for (const x of [-0.24, 0.24]) for (const z of [-0.12, 0.14]) p.ball(0xffcf5c, 0.06, [x, 0.05, z]);
    p.pipe(
      0xc3cfe0,
      [
        [0.42, 0.4, -0.12],
        [0.44, 0.66, -0.1],
        [0.34, 0.74, -0.06],
        [0.25, 0.64, -0.02],
      ],
      0.028,
    );
    p.ball(0xff8fab, 0.04, [0.44, 0.6, -0.02]);
    p.seal();
    const f = part(t, [0, 0, 0], 'cloud');
    for (const [x, y, z, s] of [
      [-0.26, 0.47, 0, 0.14],
      [-0.08, 0.5, 0.05, 0.17],
      [0.12, 0.48, 0.02, 0.15],
      [0.27, 0.46, 0.04, 0.1],
      [-0.16, 0.47, 0.14, 0.11],
      [0.05, 0.46, 0.16, 0.11],
      [0, 0.48, -0.12, 0.14],
    ])
      f.ball(0xffffff, [s, s * 0.8, s], [x, y, z]);
    f.seal();
    // A duck looks out of the foam.
    const d = part(t, [-0.12, 0.66, 0.08], 'shiny');
    d.ball(0xffd84a, [0.09, 0.07, 0.08])
      .ball(0xffd84a, 0.062, [0.05, 0.085, 0.01])
      .ball(0xff9a3c, [0.035, 0.017, 0.03], [0.115, 0.08, 0.02]);
    d.ball(0x3a1a26, 0.011, [0.085, 0.1, 0.055]).seal();
    return t;
  },
  bed(g, c) {
    const t = new T.Group();
    t.position.set(0.76, 0, 1.6);
    t.rotation.y = -0.3;
    t.scale.setScalar(0.84);
    g.add(t);
    const p = part(t, [0, 0, 0], 'velvet');
    p.ring(c.bed[0], [0.36, 0.13], [0, 0.15, 0], [PI / 2, 0, 0], [1.08, 0.84, 1.1]);
    p.tube(c.bed[0], [0.38, 0.4, 0.1], [0, 0.06, 0], [0, 0, 0], [1, 1, 0.82]);
    p.seal();
    const q = part(t, [0, 0, 0], 'cloth');
    q.ball(0xffffff, [0.33, 0.12, 0.25], [0, 0.17, 0]);
    q.ball(c.bed[1], [0.3, 0.12, 0.2], [0.03, 0.21, 0.07]);
    q.ball(0xffffff, [0.17, 0.085, 0.1], [-0.05, 0.28, -0.12], [0.3, 0.1, 0]);
    q.star(0xffffff, 0.42, [0.05, 0.31, 0.12], [-1.1, 0, 0.2]);
    q.seal();
    return t;
  },
  chest(g, c) {
    // The toys sit on a shelf.
    const t = new T.Group();
    t.position.set(-1.21, 2.36, WALL + 0.24);
    t.scale.setScalar(0.86);
    g.add(t);
    const p = part(t);
    p.box(c.shelf, [0.86, 0.075, 0.42], [0, 0, 0], [0, 0, 0], 0.03);
    for (const x of [-0.28, 0.28]) p.box(c.shelf, [0.06, 0.2, 0.22], [x, -0.12, -0.08], [0, 0, 0], 0.028);
    p.seal();
    const b = part(t, [-0.2, 0.2, 0.05], 'shiny');
    b.ball(0xffb52e, 0.165).ring(0xffffff, [0.152, 0.022], [0, 0.03, 0], [1.2, 0.2, 0]).seal();
    const teddy = part(t, [0.17, 0.17, 0.04], 'plush');
    teddy.ball(0xe0a672, [0.13, 0.13, 0.11]).ball(0xe0a672, [0.12, 0.105, 0.1], [0, 0.18, 0.01]);
    for (const s of [-1, 1]) {
      teddy
        .ball(0xe0a672, 0.045, [s * 0.09, 0.265, 0])
        .ball(0xe0a672, [0.05, 0.045, 0.07], [s * 0.09, -0.1, 0.09]);
      teddy.ball(0xe0a672, [0.04, 0.07, 0.04], [s * 0.125, 0.03, 0.05], [0, 0, s * 0.5]);
      teddy.ball(0x3a1a26, 0.013, [s * 0.04, 0.195, 0.106]);
    }
    teddy.ball(0xfbe3c6, [0.05, 0.04, 0.03], [0, 0.155, 0.095]).ball(0x3a1a26, 0.013, [0, 0.168, 0.123]);
    teddy.heart(0xff6f8c, 0.22, [0, 0.02, 0.1]).seal();
    const x = part(t, [-0.005, 0.12, 0.13], 'shiny');
    x.box(0x7fc5f2, [0.13, 0.13, 0.13], [0, -0.01, 0], [0, 0.4, 0], 0.03)
      .star(0xffffff, 0.24, [0.025, 0, 0.055], [0, 0.4, 0])
      .seal();
    return t;
  },
  brush(g, c) {
    // The brush hangs from a peg.
    const t = new T.Group();
    t.position.set(1.2, 2.62, WALL + 0.12);
    t.scale.setScalar(0.86);
    g.add(t);
    const p = part(t);
    p.box(c.shelf, [0.8, 0.13, 0.07], [0, 0.32, -0.06], [0, 0, 0], 0.03);
    for (const x of [-0.24, 0.05, 0.3])
      p.tube(0xffcf5c, [0.03, 0.022, 0.12], [x, 0.31, 0.02], [PI / 2, 0, 0]).ball(0xffcf5c, 0.038, [
        x,
        0.31,
        0.08,
      ]);
    p.seal();
    const b = part(t, [-0.12, 0.02, 0.05], 'gloss');
    b.box(0xe2a15f, [0.13, 0.4, 0.07], [0, 0.06, 0], [0, 0, 0], 0.03);
    b.ball(0xe2a15f, [0.17, 0.2, 0.05], [0, -0.2, 0]).ball(0xffb3c4, [0.135, 0.165, 0.03], [0, -0.2, 0.035]);
    for (let i = 0; i < 13; i++)
      b.ball(
        0xffffff,
        [0.016, 0.016, 0.04],
        [sin(i * 2.4) * 0.028 * Math.sqrt(i), -0.2 + cos(i * 2.4) * 0.036 * Math.sqrt(i), 0.075],
      );
    b.seal();
    const s = part(t, [0.22, -0.02, 0.05], 'cloth');
    s.box(0xffe08a, [0.3, 0.5, 0.05], [0, 0, 0], [0, 0, 0], 0.022)
      .box(0xffffff, [0.305, 0.06, 0.056], [0, -0.16, 0], [0, 0, 0], 0.02)
      .seal();
    return t;
  },
  clock(g, c) {
    const t = new T.Group();
    t.position.set(-1.2, 3.36, WALL + 0.12);
    g.add(t);
    const p = part(t, [0, 0, 0], 'shiny');
    p.tube(c.clock, [0.37, 0.37, 0.12], [0, 0, 0], [PI / 2, 0, 0]);
    p.ring(c.clock, [0.35, 0.04], [0, 0, 0.05]);
    // Round ears, so that it looks like one of the toys.
    for (const s of [-1, 1])
      p.ball(c.clock, [0.12, 0.12, 0.06], [s * 0.26, 0.31, -0.01]).ball(
        0xffffff,
        [0.065, 0.065, 0.03],
        [s * 0.26, 0.31, 0.04],
      );
    p.seal();
    const face = surface(t, 0.68, 0.68, clockTexture);
    face.geometry = new T.CircleGeometry(0.34, 48);
    face.position.z = 0.075;
    return t;
  },
  lamp(g, c) {
    const t = new T.Group();
    t.position.set(0, 3.46, -1.1);
    g.add(t);
    const p = part(t, [0, 0, 0], 'shiny');
    p.tube(0x7a4a5a, [0.012, 0.012, 3], [0, 1.6, 0]);
    p.dome(c.lamp, 0.33, [0, -0.1, 0], [1, 0.85, 1]).ball(c.lamp, [0.07, 0.06, 0.07], [0, 0.19, 0]);
    p.ring(0xffffff, [0.325, 0.022], [0, -0.1, 0], [PI / 2, 0, 0]);
    p.seal();
    const bulb = new T.Mesh(new T.SphereGeometry(0.11, 20, 14), new T.MeshBasicMaterial({ color: 0xfff4c4 }));
    bulb.position.y = -0.13;
    t.add(bulb);
    t.userData.bulb = bulb;
    t.userData.halo = softPicture(t, 'glow', [2.1, 2.1], [0, -0.16, 0.2], {
      color: 0xffe2a0,
      opacity: 0.5,
      add: true,
    });
    t.userData.pool = softPicture(g, 'glow', [4.4, 3.4], [0, 0.03, 0.3], {
      color: 0xffe2a0,
      opacity: 0,
      add: true,
      turn: [-PI / 2, 0, 0],
    });
    return t;
  },
  extras(g, c) {
    const p = part(g);
    if (c.paper === 'dream') {
      // A rainbow over the window, standing on clouds.
      RAINBOW.forEach((color, i) => p.ring(color, [1.62 - i * 0.085, 0.045, PI], [0, 1.9, WALL - 0.01]));
      for (const s of [-1, 1])
        for (const [a, b, q] of [
          [-0.2, 0, 0.16],
          [0.02, 0.06, 0.22],
          [0.24, 0, 0.16],
        ])
          p.ball(0xffffff, [q, q * 0.85, 0.09], [s * 1.42 + a, 1.9 + b, WALL + 0.1]);
    }
    if (c.paper === 'stars')
      for (const [x, y, s] of [
        [-0.62, 4.2, 0.7],
        [0.66, 4.3, 0.55],
        [-1.62, 4.1, 0.6],
        [1.5, 3.6, 0.75],
      ]) {
        p.tube(0xd9d0ff, [0.006, 0.006, 3], [x, y + 1.6, WALL + 0.35]);
        p.star(0xffe27a, s, [x, y, WALL + 0.35]);
      }
    p.seal();
  },
};

/** The home room. `screen` turns a point of the 3D world into a point on the screen. */
export const createHome = (screen) => {
  const stage = new T.Group(),
    rooms = {};
  stage.visible = false;
  S.add(stage);
  let now = null,
    shows = '', // what the clock on the wall shows
    left = Infinity; // minutes of play
  lettersReady.then(() => (shows = ''));
  const make = (key) => {
    const g = new T.Group(),
      c = STYLE[key],
      things = {};
    for (const k in build) things[k] = build[k](g, c);
    shadowUnder(g, things.fridge.position, [1.25, 0.95]);
    // What stands nearest to her makes room when a game comes closer.
    const front = [
      things.tub,
      things.bed,
      things.lamp,
      things.lamp.userData.pool,
      shadowUnder(g, things.tub.position, [1.15, 0.85]),
      shadowUnder(g, things.bed.position, [1.2, 0.95]),
    ];
    // Sunlight through the window, lying on the floor.
    const patch = softPicture(g, 'panes', [1.6, 2.3], [0.1, 0.05, -0.6], {
      color: 0xffffff,
      opacity: 0.4,
      add: true,
      turn: [-PI / 2, 0, 0.16],
    });
    const beam = softPicture(g, 'beam', [2.1, 3.5], [0.16, 1.65, -1.8], {
      color: 0xffffff,
      opacity: 0.2,
      add: true,
      turn: [-0.62, 0, 0.06],
    });
    g.updateMatrixWorld(true);
    const spots = {};
    for (const [k, name] of Object.entries({
      fridge: 'fridge',
      door: 'play',
      tub: 'tub',
      bed: 'bed',
      chest: 'chest',
      brush: 'brush',
      clock: 'clock',
      lamp: 'lamp',
    })) {
      const b = new T.Box3();
      things[k].traverse((o) => {
        if (o.isMesh && o.geometry.attributes.color) b.expandByObject(o);
      });
      if (k === 'lamp') b.max.y = b.min.y + 0.5;
      spots[name] = [b.min, b.max].flatMap((p, i, all) =>
        [0, 1, 2, 3].map((n) => V(all[n & 1].x, p.y, all[n >> 1].z)),
      );
    }
    stage.add(g);
    return { g, things, front, spots, patch, beam };
  };
  const look = (key) => {
    if (!rooms[key]) rooms[key] = make(key);
    now = rooms[key];
    for (const k in rooms) rooms[k].g.visible = k === key;
  };
  let place = 'plain';
  return {
    stage,
    dress(key) {
      place = STYLE[key] ? key : 'plain';
      if (stage.visible) look(place);
    },
    show(on, { size = 1, front = true } = {}) {
      stage.visible = on;
      if (!on) return;
      look(place);
      stage.scale.setScalar(size);
      for (const o of now.front) o.visible = front;
    },
    turn(minutes) {
      left = minutes;
    },
    /** `dark` goes from 0 to 1 when the electricity is out or she sleeps. */
    tick(dark) {
      if (!stage.visible) return;
      const date = new Date(),
        wanted = `${date.getMinutes()} ${left}`;
      if (wanted !== shows) {
        shows = wanted;
        paintClock(clockTexture.image, date, { left });
        clockTexture.needsUpdate = true;
      }
      now.patch.material.color.copy(light.beam);
      now.beam.material.color.copy(light.beam);
      const on = max(0, 1 - dark * 3),
        { bulb, halo, pool } = now.things.lamp.userData;
      now.patch.material.opacity = light.glow * 0.8;
      now.beam.material.opacity = light.glow * 0.34;
      bulb.material.color.copy(lin(0x8a7a6a)).lerp(lin(0xfff4c4), on);
      halo.material.opacity = on * mix(0.22, 0.62, light.night);
      pool.material.opacity = on * mix(0, 0.42, light.night);
      halo.visible = halo.material.opacity > 0.02;
    },
    /** Shows the whole room between the bars of the app. `top` and `bottom` are how much of the height those take,
        from 0 to 1. A short phone looks from further away. */
    camera(aspect, top, bottom) {
      const tilt = 0.2,
        high = now ? now.spots.lamp[0] : V(0, 3, -1.1),
        low = now ? now.spots.tub[2] : V(0, 0, 1.6),
        heightOf = (v) => (1 - v.clone().project(cam).y) / 2;
      let from = 0,
        to = 1;
      cam.clearViewOffset();
      for (let d = max(8.6, 5 / Math.min(aspect, 1)), i = 0; i < 40; i++, d *= 1.03) {
        cam.position.set(0, 1.26 + sin(tilt) * d, cos(tilt) * d);
        cam.lookAt(0, 1.26, 0);
        cam.updateMatrixWorld();
        from = heightOf(high);
        to = heightOf(low);
        if (to - from <= 1 - top - bottom) break;
      }
      const up = Math.min(0, from - top) + max(0, to - 1 + bottom);
      if (up) cam.setViewOffset(aspect, 1, 0, up, aspect, 1);
    },
    /** Where each thing is on the screen: [left, top, right, bottom]. */
    spots() {
      if (!now) return {};
      return Object.fromEntries(
        Object.entries(now.spots).map(([k, corners]) => {
          const at = corners.map((v) => screen(v)),
            xs = at.map((a) => a[0]),
            ys = at.map((a) => a[1]);
          return [k, [Math.min(...xs), Math.min(...ys), max(...xs), max(...ys)]];
        }),
      );
    },
  };
};
