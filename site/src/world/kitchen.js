/* What she cooks with, what she cooks, and what goes on top. */
import { T, PI, blob, mat, sin, cos } from './scene.js';
import { part } from './build.js';
import { starM } from './pets.js';
import { leaf } from './props.js';

const MIX = {
  flour: {
    n: 'flour',
    b: (g) => {
      const m = new T.Mesh(new T.CylinderGeometry(0.24, 0.27, 0.42, 4, 1), mat(0xfffaf2, { look: 'cloth' }));
      m.rotation.y = PI / 4;
      m.scale.z = 0.8;
      m.castShadow = true;
      const h = new T.Group();
      h.add(m);
      g.add(h);
      const c = new T.Mesh(new T.BoxGeometry(0.35, 0.08, 0.32), mat(0xf0d3b0));
      c.position.y = 0.2;
      g.add(c);
      blob(g, 0xff9fb4, 0.1, 0.1, 0.03, 0, -0.02, 0.18);
    },
  },
  egg: {
    n: 'egg',
    b: (g) => {
      blob(g, 0xffe6cb, 0.15, 0.2, 0.15, 0, 0, 0, { look: 'mochi' });
    },
  },
  butter: {
    n: 'butter',
    b: (g) => {
      const p = part(g, [0, 0, 0], 'glaze');
      p.box(0xffe07a, [0.38, 0.18, 0.24], [0, 0, 0], [0, 0, 0], 0.05);
      p.box(0xfff6da, [0.1, 0.185, 0.245], [0.02, 0, 0], [0, 0, 0], 0.045).seal();
    },
  },
  milk: {
    n: 'milk',
    b: (g) => {
      const m = new T.Mesh(
        new T.CylinderGeometry(0.13, 0.13, 0.34, 24),
        mat(0xffffff, { look: 'gloss', roughness: 0.3 }),
      );
      m.castShadow = true;
      g.add(m);
      blob(g, 0x7fb2f0, 0.09, 0.07, 0.09, 0, 0.2, 0);
      blob(g, 0x7fb2f0, 0.135, 0.05, 0.135, 0, -0.04, 0);
    },
  },
};
const SHINY = { look: 'gloss', roughness: 0.3 };
const TOPS = [
  (g) => {
    blob(g, 0xf0405a, 0.07, 0.08, 0.07, 0, 0, 0, SHINY);
    leaf(g, 0x6fae58, 0.07, 4, 0.03);
  },
  (g) => blob(g, 0x7560d8, 0.07, 0.065, 0.07, 0, 0, 0, SHINY),
  (g) => {
    starM(g, 0xffd34d, 0, 0, 0, SHINY).scale.setScalar(0.5);
  },
  (g) => {
    // Whipped cream.
    blob(g, 0xffffff, 0.1, 0.045, 0.1, 0, -0.01, 0, { look: 'cloud' });
    blob(g, 0xffffff, 0.07, 0.045, 0.07, 0, 0.04, 0, { look: 'cloud' });
    blob(g, 0xffffff, 0.035, 0.045, 0.035, 0, 0.085, 0, { look: 'cloud' });
  },
];
const BAKED = { look: 'baked' };
const TREATS = {
  cookies: (g) => {
    const m = blob(g, 0xe6a862, 0.24, 0.09, 0.24, 0, 0, 0, BAKED);
    m.userData.dough = 1;
    for (let i = 0; i < 6; i++)
      blob(g, 0x6b3a2c, 0.028, 0.02, 0.028, sin(i * 2.4) * 0.13, 0.08, cos(i * 2.4) * 0.13);
  },
  pancakes: (g) => {
    for (const y of [-0.05, 0.05]) blob(g, 0xefb56e, 0.25, 0.06, 0.25, 0, y, 0, BAKED).userData.dough = 1;
  },
  cupcakes: (g) => {
    const c = new T.Mesh(new T.CylinderGeometry(0.17, 0.12, 0.18, 24), mat(0xff9fc0));
    c.position.y = -0.04;
    c.castShadow = true;
    g.add(c);
    blob(g, 0xe9a862, 0.19, 0.11, 0.19, 0, 0.07, 0, BAKED).userData.dough = 1;
  },
};

/* The pretend money of the play market, and the hat of who pays with it. */
const LEAF = (p) => {
  const s = new T.Shape();
  s.moveTo(0, -0.8);
  s.bezierCurveTo(-0.85, -0.45, -0.8, 0.45, 0, 1);
  s.bezierCurveTo(0.8, 0.45, 0.85, -0.45, 0, -0.8);
  p.solid(0x6cc25a, s, 0.2, [0, 0, -0.1]);
  const vein = (points, r) => p.pipe(0xd5f2b4, points, r);
  const stem = [
    [0.12, -1.12, 0],
    [0, -0.78, 0.1],
    [0, 0, 0.13],
    [0, 0.72, 0.1],
  ];
  vein(stem, 0.055);
  for (const y of [-0.4, 0.02])
    for (const side of [-1, 1])
      vein(
        [
          [0, y, 0.12],
          [side * 0.2, y + 0.16, 0.13],
          [side * 0.36, y + 0.36, 0.11],
        ],
        0.04,
      );
};

export { LEAF, MIX, SHINY, TOPS, TREATS };
