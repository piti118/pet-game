/* Small models that the pictures on buttons, shelves and maps are taken from. Food, clothes and treats are the
   game's own models, so a strawberry on a button is the strawberry the pet eats.
   This file runs inside the game's page, see make.mjs. Each model may set `view`: [turn, lift, roll] in radians. */
import { T, PI, V, blob, cos, mat, max, min, sin } from '/src/world/scene.js';
import { part } from '/src/world/build.js';
import { FOODS } from '/src/world/props.js';
import { OUT } from '/src/world/outfits.js';
import { pet, shadeTo } from '/src/world/pets.js';
import { LEAF, MIX, TOPS, TREATS } from '/src/world/kitchen.js';

const RED = 0xf0485f,
  DEEP = 0xc92f49,
  PINK = 0xff9fb6,
  GOLD = 0xffc533,
  CREAM = 0xfff3dc,
  WHITE = 0xffffff,
  BLUE = 0x5fb0f0,
  GREEN = 0x7cc865,
  WOOD = 0xc98a4b,
  VIOLET = 0x8f7fe0;
const RAINBOW = [0xff7f9d, 0xffb066, 0xffe06b, 0x92dd95, 0x7cc4fa, 0xb79cff];

const FLAT = [-0.12, 0.08],
  ROUND = [-0.42, 0.34];
const is = (build, view = ROUND) => Object.assign(build, { view });
/** One mesh in one look: `made(g, 'gloss', (p) => p.ball(...))`. */
const made = (g, look, build, at) => {
  const p = part(g, at, look);
  build(p);
  p.seal();
  return p.g;
};
/** An outline with round corners through the points. */
const round = (points, r = 0.08) => {
  const s = new T.Shape(),
    n = points.length;
  points.forEach(([x, y], i) => {
    const [px, py] = points[(i + n - 1) % n],
      [nx, ny] = points[(i + 1) % n],
      a = Math.hypot(px - x, py - y),
      b = Math.hypot(nx - x, ny - y),
      ra = min(r, a / 2),
      rb = min(r, b / 2);
    s[i ? 'lineTo' : 'moveTo'](x + ((px - x) / a) * ra, y + ((py - y) / a) * ra);
    s.quadraticCurveTo(x, y, x + ((nx - x) / b) * rb, y + ((ny - y) / b) * rb);
  });
  s.closePath();
  return s;
};
const smooth = (points) => {
  const s = new T.Shape(
    new T.CatmullRomCurve3(
      points.map(([x, y]) => V(x, y, 0)),
      true,
    )
      .getPoints(60)
      .map((v) => new T.Vector2(v.x, v.y)),
  );
  return s;
};
const plate = (p, c, w, h, d, z = 0, r = 0.16) =>
  p.solid(
    c,
    round(
      [
        [-w / 2, -h / 2],
        [w / 2, -h / 2],
        [w / 2, h / 2],
        [-w / 2, h / 2],
      ],
      r,
    ),
    d,
    [0, 0, z],
  );
const arcs = (p, r, thick, step, at = [0, 0, 0], stretch) =>
  RAINBOW.forEach((c, i) => p.ring(c, [r - i * step, thick, PI], at, [0, 0, 0], stretch));
const cloud = (p, x, y, z, s = 1, c = WHITE) => {
  for (const [a, b, r] of [
    [-0.24, 0, 0.2],
    [0, 0.09, 0.26],
    [0.26, 0, 0.19],
    [0.02, -0.06, 0.22],
  ])
    p.ball(c, r * s, [x + a * s, y + b * s, z]);
};
const bubble = (g, x, y, z, r) => {
  const m = blob(g, 0xbfe8ff, r, r, r, x, y, z, { look: 'gloss', roughness: 0.15 });
  m.material.emissive.set(0x4a90b8);
  m.material.emissiveIntensity = 0.12;
};
const food = (k, view = [-0.3, 0.2]) => is((g) => FOODS[k].b(g), view);
const wear = (k, view = [-0.25, 0.12]) =>
  is((g) => {
    const o = OUT[k].clone();
    o.visible = true;
    o.position.set(0, 0, 0);
    g.add(o);
  }, view);
const treat = (k, top) =>
  is(
    (g) => {
      TREATS[k](g);
      const t = new T.Group();
      t.position.y = { cookies: 0.13, pancakes: 0.14, cupcakes: 0.2 }[k];
      g.add(t);
      TOPS[3](t);
      const b = new T.Group();
      b.position.y = 0.16;
      t.add(b);
      if (top !== undefined) TOPS[top](b);
    },
    [-0.3, 0.42],
  );
/** A bed-sized corner of a room, for the room styles. */
const corner = (paint) =>
  is((g) => {
    made(g, 'toy', (p) => plate(p, WHITE, 1.7, 1.5, 0.12, -0.12, 0.3));
    paint(g);
  }, FLAT);

const STAR = is(
  (g) => {
    const points = Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 ? 0.52 : 1;
      return [sin((i * PI) / 5) * r, cos((i * PI) / 5) * r];
    });
    made(g, 'gloss', (p) => p.solid(GOLD, round(points, 0.24), 0.34, [0, 0, -0.17]));
  },
  [-0.22, 0.06],
);
const PAW = (pad, under) =>
  is(
    (g) => {
      made(g, 'gloss', (p) => {
        p.ball(pad, [0.5, 0.42, 0.24], [0, -0.28, 0]);
        for (const [x, y, r] of [
          [-0.56, 0.16, 0.19],
          [-0.22, 0.48, 0.21],
          [0.22, 0.48, 0.21],
          [0.56, 0.16, 0.19],
        ])
          p.ball(under, [r, r * 1.15, 0.17], [x, y, 0]);
      });
    },
    [-0.12, 0.05],
  );
const HOUSE = is(
  (g) => {
    made(g, 'toy', (p) => {
      p.box(CREAM, [1.25, 0.9, 1], [0, -0.35, 0], [0, 0, 0], 0.12);
      p.box(RED, [0.95, 0.2, 1.3], [-0.42, 0.28, 0], [0, 0, 0.72], 0.09);
      p.box(RED, [0.95, 0.2, 1.3], [0.42, 0.28, 0], [0, 0, -0.72], 0.09);
      p.solid(
        CREAM,
        round(
          [
            [-0.6, 0],
            [0.6, 0],
            [0, 0.52],
          ],
          0.05,
        ),
        0.98,
        [0, 0.02, -0.49],
      );
      p.box(DEEP, [0.2, 0.42, 0.2], [0.42, 0.55, -0.2], [0, 0, 0], 0.05);
    });
    made(g, 'gloss', (p) => {
      p.box(0xb06f3a, [0.36, 0.56, 0.08], [0, -0.5, 0.5], [0, 0, 0], 0.03);
      p.ball(GOLD, 0.04, [0.1, -0.5, 0.56]);
      p.heart(PINK, 0.8, [0, 0.18, 0.51]);
    });
  },
  [-0.38, 0.22],
);
const DROP = (c) =>
  is(
    (g) => {
      const points = [];
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * PI;
        points.push(
          new T.Vector2(
            max(0, 0.52 * sin(a) * (1 - 0.42 * (i / 24) ** 1.6)),
            -0.5 * cos(a) + 0.42 * (i / 24) ** 3,
          ),
        );
      }
      const m = new T.Mesh(new T.LatheGeometry(points, 40), mat(c, { look: 'gloss', roughness: 0.25 }));
      g.add(m);
    },
    [-0.2, 0.1],
  );
const SOAP = (paint) =>
  is(
    (g) => {
      made(g, 'gloss', (p) => paint(p));
      bubble(g, -0.45, 0.46, 0.1, 0.2);
      bubble(g, 0.02, 0.6, 0, 0.14);
      bubble(g, 0.42, 0.45, 0.15, 0.17);
    },
    [-0.35, 0.3],
  );
const GIFT = is(
  (g) => {
    made(g, 'cloth', (p) => {
      p.box(RED, [1.1, 0.8, 1], [0, -0.3, 0], [0, 0, 0], 0.08);
      p.box(PINK, [1.26, 0.28, 1.14], [0, 0.16, 0], [0, 0, 0], 0.08);
    });
    made(g, 'gloss', (p) => {
      p.box(GOLD, [0.24, 1.07, 1.18], [0, -0.21, 0], [0, 0, 0], 0.04);
      p.box(GOLD, [1.3, 1.07, 0.24], [0, -0.21, 0], [0, 0, 0], 0.04);
      for (const s of [-1, 1])
        p.ring(GOLD, [0.17, 0.065], [s * 0.2, 0.46, 0], [0, 0.4 * s, s * 0.6], [1.25, 0.9, 1]);
      p.ball(0xffe08a, 0.11, [0, 0.38, 0.02]);
    });
  },
  [-0.5, 0.36],
);
const WAND = is(
  (g) => {
    made(g, 'gloss', (p) => {
      p.ring(BLUE, [0.42, 0.085], [0, 0.35, 0]);
      p.tube(BLUE, [0.08, 0.08, 0.95], [0, -0.55, 0]);
      p.ball(PINK, 0.12, [0, -1.02, 0]);
      p.heart(PINK, 0.8, [0, -0.13, 0.07]);
    });
    bubble(g, 0, 0.35, 0, 0.3);
    bubble(g, 0.62, 0.72, 0, 0.2);
    bubble(g, 0.7, 0.2, 0, 0.12);
  },
  [0, 0.08, -0.5],
);
const TOOTH = is(
  (g) => {
    made(g, 'gloss', (p) => {
      p.solid(
        WHITE,
        smooth([
          [0, 0.5],
          [0.34, 0.66],
          [0.68, 0.42],
          [0.6, -0.05],
          [0.44, -0.62],
          [0.24, -0.66],
          [0, -0.26],
          [-0.24, -0.66],
          [-0.44, -0.62],
          [-0.6, -0.05],
          [-0.68, 0.42],
          [-0.34, 0.66],
        ]),
        0.4,
        [0, 0, -0.2],
      );
      p.face([0, 0.18, 0.2], 1.6, 0);
    });
  },
  [-0.24, 0.06],
);
const BOOK = is(
  (g) => {
    made(g, 'cloth', (p) => {
      for (const s of [-1, 1])
        p.box(VIOLET, [0.8, 1.05, 0.08], [s * 0.4, 0, -0.06], [0, -s * 0.32, 0], 0.035);
    });
    made(g, 'toy', (p) => {
      for (const s of [-1, 1]) {
        p.box(WHITE, [0.74, 0.94, 0.12], [s * 0.37, 0, 0.04], [0, -s * 0.32, 0], 0.05);
        for (const y of [0.22, 0.02, -0.18])
          p.box(0xd5c8ec, [0.46, 0.06, 0.02], [s * 0.4, y, 0.125], [0, -s * 0.32, 0], 0.008);
      }
      p.heart(RED, 0.8, [-0.4, 0.22, 0.14], [0, 0.32, 0]);
    });
  },
  [0, 0.42],
);
const BELL = is(
  (g) => {
    made(g, 'gloss', (p) => {
      p.tube(0xb8543f, [0.62, 0.66, 0.16], [0, -0.32, 0]);
      p.dome(GOLD, 0.55, [0, -0.24, 0], [1, 0.95, 1]);
      p.ring(0xffdf80, [0.55, 0.06], [0, -0.22, 0], [PI / 2, 0, 0]);
      p.ball(RED, [0.12, 0.09, 0.12], [0, 0.34, 0]);
    });
  },
  [-0.2, 0.3],
);

const DAISY = (c) =>
  is(
    (g) => {
      made(g, 'cloth', (p) => {
        p.pipe(
          GREEN,
          [
            [0, 0.3, 0],
            [0.04, -0.4, 0],
            [0, -1.05, 0],
          ],
          0.065,
        );
        for (const s of [-1, 1]) p.ball(GREEN, [0.32, 0.12, 0.08], [s * 0.3, -0.72, 0], [0, 0, s * 0.6]);
      });
      made(g, 'gloss', (p) => {
        for (let i = 0; i < 6; i++)
          p.ball(
            c,
            [0.24, 0.3, 0.12],
            [sin((i * PI) / 3) * 0.36, 0.45 + cos((i * PI) / 3) * 0.36, 0.04],
            [0, 0, (-i * PI) / 3],
          );
        p.ball(GOLD, [0.23, 0.23, 0.15], [0, 0.45, 0.12]);
        p.face([0, 0.47, 0.25], 0.72, 0.02);
      });
    },
    [-0.15, 0.05],
  );
const CHEST = (open) =>
  is(
    (g) => {
      made(g, 'toy', (p) => {
        p.box(0xb87238, [1.7, 0.85, 1.05], [0, -0.3, 0], [0, 0, 0], 0.09);
        for (const y of [-0.12, -0.45]) p.box(0xa3612c, [1.72, 0.035, 1.07], [0, y, 0], [0, 0, 0], 0.01);
        if (open) p.box(0xb87238, [1.7, 0.75, 0.2], [0, 0.42, -0.62], [-0.35, 0, 0], 0.09);
        else p.tube(0xc67c3c, [0.53, 0.53, 1.68], [0, 0.12, 0], [0, 0, PI / 2], [1, 1, 1]);
      });
      made(g, 'gloss', (p) => {
        for (const s of [-1, 1]) {
          p.box(GOLD, [0.2, 0.9, 1.12], [s * 0.6, -0.3, 0], [0, 0, 0], 0.05);
          if (open) p.box(GOLD, [0.2, 0.78, 0.26], [s * 0.6, 0.42, -0.62], [-0.35, 0, 0], 0.05);
          else p.tube(GOLD, [0.565, 0.565, 0.2], [s * 0.6, 0.12, 0], [0, 0, PI / 2]);
        }
        p.box(GOLD, [1.76, 0.14, 1.12], [0, 0.09, 0], [0, 0, 0], 0.05);
        p.box(0xffdf80, [0.34, 0.42, 0.14], [0, -0.02, 0.55], [0, 0, 0], 0.06);
        p.heart(RED, 0.75, [0, -0.02, 0.61]);
        if (!open) return;
        for (let i = 0; i < 22; i++) {
          const r = Math.sqrt(i / 21);
          p.tube(
            i % 3 ? GOLD : 0xffdf80,
            [0.17, 0.17, 0.06],
            [sin(i * 2.4) * r * 0.66, 0.36 - r * 0.16, cos(i * 2.4) * r * 0.36],
            [sin(i) * 0.6, 0, cos(i * 2) * 0.6],
          );
        }
        p.ball(0xf56fa0, 0.13, [-0.3, 0.42, 0.24]);
        p.ball(BLUE, 0.12, [0.34, 0.4, 0.22]);
        p.star(0xfff3c4, 0.9, [0.02, 0.5, 0.2], [-0.3, 0, 0.2]);
      });
    },
    [-0.32, 0.26],
  );
const NEIGHBOUR = (k) =>
  is(
    (g) => {
      const q = pet(k);
      q.head.position.y = q.c.base;
      for (const a of q.arcs.concat(q.sour)) a.visible = false;
      shadeTo(q, 1);
      g.add(q.g);
    },
    [0.22, 0.06],
  );
/** Bigger pictures. */
const SCENERY = {
  tree: is(
    (g) => {
      made(g, 'toy', (p) => {
        p.tube(WOOD, [0.13, 0.2, 0.8], [0, -0.6, 0]);
        for (const s of [-1, 1]) p.tube(WOOD, [0.06, 0.08, 0.4], [s * 0.14, -0.25, 0.05], [0, 0, -s * 0.7]);
      });
      made(g, 'plush', (p) => {
        for (const [x, y, z, r] of [
          [0, 0.48, 0, 0.5],
          [-0.42, 0.14, 0, 0.4],
          [0.42, 0.14, 0, 0.4],
          [0, 0.1, 0.22, 0.42],
        ])
          p.ball(0x8ed07a, r, [x, y, z]);
      });
      made(g, 'gloss', (p) => {
        for (const [x, y, z] of [
          [-0.26, 0.55, 0.42],
          [0.28, 0.4, 0.46],
          [-0.42, 0.06, 0.4],
          [0.44, 0.02, 0.4],
          [0.03, 0.1, 0.65],
        ])
          p.ball(RED, 0.1, [x, y, z]);
      });
    },
    [-0.2, 0.08],
  ),
  'daisy-pink': DAISY(0xff8fb0),
  'daisy-violet': DAISY(0xa995ee),
  'daisy-orange': DAISY(0xffa565),
  palm: is(
    (g) => {
      made(g, 'toy', (p) => {
        for (let i = 0; i < 7; i++)
          p.tube(
            i % 2 ? 0xd9a268 : WOOD,
            [0.12, 0.15, 0.24],
            [0.02 * i * i * 0.4, -0.95 + i * 0.21, 0],
            [0, 0, -i * 0.05],
          );
        for (const [x, z] of [
          [0.18, 0.16],
          [0.42, 0.14],
          [0.3, 0.22],
        ])
          p.ball(0x9a5f2e, 0.11, [x, 0.38, z]);
      });
      made(g, 'cloth', (p) => {
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * 2 * PI;
          for (const [d, y, t] of [
            [0.28, 0.56, 0.25],
            [0.62, 0.46, -0.5],
          ])
            p.ball(
              i % 2 ? GREEN : 0x92d67c,
              [0.27, 0.07, 0.13],
              [0.3 + cos(a) * d, y, sin(a) * d],
              [0, -a, t],
            );
        }
      });
    },
    [0, 0.12],
  ),
  shell: is(
    (g) => {
      made(g, 'gloss', (p) => {
        for (let i = -3; i <= 3; i++)
          p.ball(
            i % 2 ? 0xffc0b0 : 0xff9d8a,
            [0.13, 0.52 - Math.abs(i) * 0.035, 0.15],
            [sin(i * 0.33) * 0.46, cos(i * 0.33) * 0.46, 0],
            [0, 0, -i * 0.33],
          );
        p.ball(0xff8a75, [0.26, 0.13, 0.13], [0, -0.02, 0.03]);
        p.face([0, 0.42, 0.14], 1, 0.02);
      });
    },
    [-0.1, 0.05],
  ),
  mesa: is(
    (g) => {
      made(g, 'baked', (p) => {
        [
          [0.75, 0.9, 0.4, 0xd98d52],
          [0.66, 0.74, 0.28, 0xe8a869],
          [0.55, 0.65, 0.4, 0xd98d52],
          [0.45, 0.54, 0.24, 0xf0b97c],
        ].reduce((y, [a, b, h, c]) => {
          p.tube(c, [a, b, h], [0, y + h / 2, 0]);
          return y + h - 0.01;
        }, -0.7);
      });
      made(g, 'cloth', (p) => {
        p.ball(GREEN, [0.12, 0.3, 0.12], [0.62, -0.32, 0.62]);
        for (const s of [-1, 1]) p.ball(GREEN, [0.06, 0.14, 0.06], [0.62 + s * 0.16, -0.24, 0.62]);
        p.ball(PINK, 0.06, [0.62, 0.0, 0.62]);
      });
    },
    [-0.2, 0.16],
  ),
  dial: is(
    (g) => {
      made(g, 'gloss', (p) => {
        p.tube(0xc98f45, [0.8, 0.8, 0.26], [0, 0, 0], [PI / 2, 0, 0]);
        p.tube(CREAM, [0.66, 0.66, 0.28], [0, 0, 0], [PI / 2, 0, 0]);
        p.ring(GOLD, [0.72, 0.09], [0, 0, 0.11]);
        for (const s of [-1, 1]) {
          p.ball(GOLD, [0.22, 0.17, 0.2], [s * 0.45, 0.76, 0], [0, 0, -s * 0.5]);
          p.ball(0xc98f45, 0.12, [s * 0.45, -0.76, 0]);
        }
        p.box(0x4a2030, [0.08, 0.42, 0.05], [0, 0.18, 0.18], [0, 0, 0], 0.02);
        p.box(RED, [0.08, 0.32, 0.05], [0.12, -0.07, 0.18], [0, 0, 1.05], 0.02);
        p.ball(GOLD, 0.07, [0, 0, 0.2]);
      });
    },
    [-0.2, 0.06],
  ),
  crystal: is(
    (g) => {
      made(g, 'gloss', (p) => {
        for (const [x, z, h, r, t, c] of [
          [0, 0, 1.5, 0.27, 0, 0x7fd0f0],
          [-0.36, 0.12, 0.95, 0.2, 0.3, 0xb79cff],
          [0.38, 0.08, 1.05, 0.21, -0.28, 0xa5e4f7],
          [0.1, 0.34, 0.6, 0.16, -0.1, 0xffa8cf],
        ]) {
          const up = (d) => [x - sin(t) * d, -0.7 + cos(t) * d, z];
          p.tube(c, [r, r * 0.8, h * 0.7], up(h * 0.35), [0, 0, t]);
          p.tube(c, [0.01, r, h * 0.3], up(h * 0.85), [0, 0, t]);
        }
      });
      made(g, 'baked', (p) => {
        for (const [x, z, r] of [
          [-0.4, 0.2, 0.24],
          [0.1, 0.38, 0.28],
          [0.5, 0.15, 0.22],
        ])
          p.ball(0x7f93a8, [r, r * 0.55, r], [x, -0.72, z]);
      });
    },
    [-0.2, 0.12],
  ),
  tower: is(
    (g) => {
      made(g, 'toy', (p) => {
        p.tube(0xa48be0, [0.42, 0.5, 1.5], [0, -0.35, 0]);
        p.tube(0xbba6ee, [0.52, 0.44, 0.24], [0, 0.42, 0]);
        for (let i = 0; i < 8; i++)
          p.box(
            0xbba6ee,
            [0.2, 0.2, 0.16],
            [sin((i * PI) / 4) * 0.44, 0.6, cos((i * PI) / 4) * 0.44],
            [0, (i * PI) / 4, 0],
            0.04,
          );
        p.box(0x7a5cc8, [0.34, 0.5, 0.1], [0, -0.85, 0.46], [0, 0, 0], 0.05);
      });
      made(g, 'cloth', (p) => {
        p.tube(PINK, [0.02, 0.42, 0.75], [0, 0.95, 0]);
        p.solid(
          GOLD,
          round(
            [
              [0, 0],
              [0.4, 0.13],
              [0, 0.26],
            ],
            0.04,
          ),
          0.05,
          [0.02, 1.34, 0],
        );
      });
      made(g, 'gloss', (p) => {
        p.box(0xffe08a, [0.22, 0.36, 0.1], [0, 0.02, 0.43], [0, 0, 0], 0.05);
        p.ball(GOLD, 0.07, [0, 1.33, 0]);
        p.ball(GOLD, 0.04, [0.1, -0.85, 0.52]);
      });
    },
    [-0.2, 0.12],
  ),
  chest: CHEST(false),
  'chest-open': CHEST(true),
};
for (const model of Object.values(SCENERY)) model.size = 256;

/* The friend behind the locks in Crystal Mines. It is shown big, so its picture is too. */
const WINGS = [0xff9fc0, 0xffc48a, 0xffe58a, 0xa9e6b0, 0x9fd4ff, 0xcdb4ff];
const bigUnicorn = (g) => {
  const s = part(g, [0, 0, 0], 'toy');
  // wings behind
  for (const k of [-1, 1])
    WINGS.forEach((c, i) =>
      s.ball(
        c,
        [0.5 - i * 0.045, 0.13, 0.07],
        [k * (0.95 + cos(i * 0.33) * 0.22), 0.35 + 0.62 - i * 0.2, -0.35],
        [0, k * 0.2, k * (0.95 - i * 0.3)],
      ),
    );
  // body, legs, tail
  s.ball(WHITE, [0.78, 0.72, 0.66], [0, -0.1, 0]);
  s.ball(0xfff0f5, [0.5, 0.48, 0.2], [0, -0.14, 0.52]);
  for (const k of [-1, 1]) {
    s.ball(WHITE, [0.24, 0.3, 0.26], [k * 0.42, -0.66, 0.42]);
    s.ball(0xffb3cf, [0.2, 0.13, 0.21], [k * 0.42, -0.84, 0.48]);
    s.ball(WHITE, [0.17, 0.28, 0.18], [k * 0.5, -0.12, 0.52], [0, 0, k * 0.5]);
  }
  WINGS.forEach((c, i) =>
    s.ball(c, [0.17, 0.2, 0.15], [0.72 + sin(i * 0.5) * 0.28, -0.72 + i * 0.13, -0.25]),
  );
  // head
  s.ball(WHITE, [0.74, 0.66, 0.62], [0, 0.92, 0.12]);
  s.ball(0xffe3ec, [0.34, 0.22, 0.2], [0, 0.72, 0.62]);
  for (const k of [-1, 1]) {
    s.ball(0x3a1a26, [0.075, 0.11, 0.05], [k * 0.31, 0.95, 0.68]);
    s.ball(WHITE, [0.028, 0.035, 0.02], [k * 0.31 + 0.025, 1, 0.728]);
    s.ball(0xff9fb0, [0.12, 0.07, 0.04], [k * 0.47, 0.77, 0.6], [0, k * 0.6, 0]);
    s.ball(0xe88aa5, [0.03, 0.02, 0.02], [k * 0.1, 0.76, 0.815]);
    s.ball(WHITE, [0.13, 0.24, 0.08], [k * 0.5, 1.5, 0.05], [0, 0, -k * 0.35]);
    s.ball(0xffb3cf, [0.07, 0.15, 0.04], [k * 0.5, 1.49, 0.11], [0, 0, -k * 0.35]);
  }
  // mane and horn
  WINGS.forEach((c, i) => {
    const a = -0.95 + i * 0.38;
    s.ball(c, [0.19, 0.22, 0.18], [sin(a) * 0.58, 1.5 - Math.abs(a) * 0.14, 0.2], [0, 0, -a * 0.7]);
  });
  [0, 1, 2, 3].forEach((i) => {
    s.ball(WINGS[i], [0.17, 0.21, 0.17], [-0.7 - 0.04 * i, 1.2 - i * 0.25, 0.1]);
    s.ball(WINGS[5 - i], [0.17, 0.21, 0.17], [0.7 + 0.04 * i, 1.2 - i * 0.25, 0.1]);
  });
  const h = part(g, [0, 1.58, 0.34], 'gloss');
  h.tube(0xfff0c4, [0.005, 0.14, 0.72], [0, 0.3, 0]);
  for (let i = 0; i < 5; i++) {
    const q = i * 0.12;
    h.ring(0xffc94d, [0.135 * (1 - q / 0.72) + 0.006, 0.018], [0, -0.02 + q, 0], [PI / 2 + 0.2, 0, 0]);
  }
  h.seal();
  s.seal();
};

export const MODELS = {
  ...SCENERY,
  // Things she cooks with and cooks.
  ...Object.fromEntries(Object.keys(MIX).map((k) => [k, is((g) => MIX[k].b(g), [-0.35, 0.24])])),
  cookies: is(
    (g) => {
      TREATS.cookies(g);
    },
    [-0.2, 0.9],
  ),
  pancakes: treat('pancakes', 0),
  cupcakes: treat('cupcakes', 0),
  berry: food('berry'),
  rice: food('rice', [-0.3, 0.1]),
  lemon: food('lemon', [-0.3, 0.2, 0.35]),
  broc: food('broc'),
  blue: food('blue', [-0.3, 0.45]),
  carrot: food('carrot', [-0.3, 0.1, 0.5]),

  // Clothes.
  bow: is((g) => {
    made(g, 'cloth', (p) => {
      for (const s of [-1, 1]) {
        p.ball(0xf04560, [0.42, 0.32, 0.17], [s * 0.42, 0.04, 0], [0, 0, s * 0.3]);
        p.ball(DEEP, [0.17, 0.12, 0.08], [s * 0.42, 0.03, 0.12], [0, 0, s * 0.3]);
        p.ball(0xf04560, [0.13, 0.3, 0.1], [s * 0.2, -0.32, -0.04], [0, 0, s * 0.45]);
      }
      p.ball(0xffb3c0, [0.17, 0.17, 0.2], [0, 0.02, 0.06]);
    });
  }, FLAT),
  specs: is((g) => {
    made(g, 'gloss', (p) => {
      for (const s of [-1, 1]) {
        p.ring(0x7a5cc8, [0.4, 0.095], [s * 0.52, 0, 0]);
        p.tube(0xd8efff, [0.38, 0.38, 0.05], [s * 0.52, 0, 0], [PI / 2, 0, 0]);
        p.box(WHITE, [0.09, 0.3, 0.02], [s * 0.52 - 0.12, 0.08, 0.04], [0, 0, -0.6], 0.008);
      }
      p.ring(0x7a5cc8, [0.13, 0.07, PI], [0, 0.05, 0]);
    });
  }, FLAT),
  hearts2: is((g) => {
    made(g, 'gloss', (p) => {
      for (const s of [-1, 1]) {
        p.heart(PINK, 3.1, [s * 0.52, 0, -0.1]);
        p.heart(RED, 2.2, [s * 0.52, 0, 0.04]);
        p.box(WHITE, [0.08, 0.2, 0.02], [s * 0.52 - 0.2, 0.16, 0.24], [0, 0, -0.6], 0.008);
      }
      p.ring(PINK, [0.14, 0.07, PI], [0, 0.05, 0]);
    });
  }, FLAT),
  scarf: is(
    (g) => {
      made(g, 'cloth', (p) => {
        for (const [x, z, turn, long] of [
          [-0.12, 0.62, -0.28, 0.95],
          [0.2, 0.72, 0.16, 1.15],
        ]) {
          p.box(0x4db59c, [0.4, long, 0.17], [x, -0.1 - long / 2, z], [0, 0, turn], 0.07);
          for (const y of [0.14, 0.3])
            p.box(
              WHITE,
              [0.41, 0.09, 0.185],
              [x + sin(turn) * (long / 2 - y), -0.1 - long + y, z],
              [0, 0, turn],
              0.03,
            );
        }
        p.ring(0x5cc4aa, [0.62, 0.25], [0, 0.1, 0], [PI / 2, 0, 0], [1, 0.85, 1]);
        p.ball(0x5cc4aa, [0.27, 0.25, 0.2], [0.05, 0.02, 0.68]);
      });
    },
    [-0.12, 0.42],
  ),
  crown: wear('crown', [0, 0.28]),
  sailor: wear('sailor', [-0.25, 0.14, 0.16]),
  wings: is((g) => {
    made(g, 'jelly', (p) => {
      for (const s of [-1, 1]) {
        p.ball(0xcfa8f5, [0.34, 0.62, 0.09], [s * 0.42, 0.28, 0], [0, 0, -s * 0.72]);
        p.ball(0xe2c8fb, [0.26, 0.42, 0.09], [s * 0.36, -0.38, 0.02], [0, 0, s * 0.6]);
        p.ball(0xf3e6ff, [0.13, 0.32, 0.05], [s * 0.48, 0.34, 0.07], [0, 0, -s * 0.72]);
      }
    });
  }, FLAT),
  flower: is(
    (g) => {
      made(g, 'cloth', (p) => p.ring(GREEN, [0.72, 0.06], [0, 0, 0], [PI / 2, 0, 0]));
      made(g, 'gloss', (p) => {
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * 2 * PI,
            x = sin(a) * 0.74,
            z = cos(a) * 0.74;
          for (let j = 0; j < 5; j++)
            p.ball(
              [0xff9ab8, WHITE, 0xffd36b][i % 3],
              [0.115, 0.115, 0.08],
              [x + cos(a) * sin(j * 1.257) * 0.13, cos(j * 1.257) * 0.13, z - sin(a) * sin(j * 1.257) * 0.13],
            );
          p.ball(i % 3 === 2 ? 0xff8a5c : GOLD, 0.08, [x * 1.1, 0, z * 1.1]);
        }
      });
    },
    [0, 0.62],
  ),
  horn: wear('horn', [-0.2, 0.05]),
  dress: is(
    (g) => {
      made(g, 'cloth', (p) => {
        p.box(WHITE, [0.62, 0.5, 0.36], [0, 0.55, 0], [0, 0, 0], 0.15);
        RAINBOW.slice(0, 5).forEach((c, i) =>
          p.tube(
            c,
            [0.34 + i * 0.12, 0.47 + i * 0.12, 0.2],
            [0, 0.26 - i * 0.17, 0],
            [0, 0, 0],
            [1, 1, 0.75],
          ),
        );
        for (const s of [-1, 1]) {
          p.ball(0xcdb4ff, [0.2, 0.14, 0.08], [s * 0.18, 0.36, 0.34], [0, 0, s * 0.3]);
          p.ball(WHITE, [0.13, 0.12, 0.13], [s * 0.32, 0.74, 0]);
        }
        p.ball(GOLD, 0.08, [0, 0.36, 0.38]);
      });
    },
    [-0.2, 0.1],
  ),
  tie: wear('tie', FLAT),
  party: wear('party', [-0.2, 0.1]),
  ears: is((g) => {
    made(g, 'plush', (p) => {
      p.ring(PINK, [0.7, 0.09, PI], [0, -0.75, 0]);
      for (const s of [-1, 1]) {
        p.ball(WHITE, [0.24, 0.62, 0.13], [s * 0.34, 0.36, 0], [0, 0, -s * 0.14]);
        p.ball(PINK, [0.13, 0.44, 0.06], [s * 0.34, 0.33, 0.1], [0, 0, -s * 0.14]);
      }
    });
  }, FLAT),
  phones: is(
    (g) => {
      made(g, 'gloss', (p) => {
        p.ring(VIOLET, [0.72, 0.11, PI], [0, 0, 0]);
        for (const s of [-1, 1]) {
          p.ball(VIOLET, [0.2, 0.38, 0.36], [s * 0.74, -0.18, 0]);
          p.ball(0xffd3dd, [0.15, 0.33, 0.31], [s * 0.6, -0.18, 0]);
          p.star(GOLD, 0.8, [s * 0.92, -0.18, 0], [0, (s * PI) / 2, 0]);
        }
      });
    },
    [-0.5, 0.1],
  ),
  cape: is((g) => {
    made(g, 'cloth', (p) => {
      p.solid(
        RED,
        smooth([
          [-0.32, 0.72],
          [0.32, 0.72],
          [0.5, 0.1],
          [0.74, -0.62],
          [0.3, -0.7],
          [0, -0.62],
          [-0.3, -0.7],
          [-0.74, -0.62],
          [-0.5, 0.1],
        ]),
        0.18,
        [0, 0, -0.1],
      );
      p.ball(GOLD, [0.42, 0.13, 0.17], [0, 0.72, 0.02]);
    });
    made(g, 'gloss', (p) => p.star(GOLD, 1.35, [0, 0.05, 0.1]));
  }, FLAT),
  rwings: is((g) => {
    made(g, 'gloss', (p) => {
      for (const s of [-1, 1])
        RAINBOW.forEach((c, i) => {
          const a = 0.35 + i * 0.33,
            long = 0.5 - i * 0.045;
          p.ball(
            c,
            [0.15, long, 0.09],
            [s * (0.1 + sin(a) * long), 0.05 + cos(a) * long, i * 0.03],
            [0, 0, -s * a],
          );
        });
    });
  }, FLAT),
  tiara: is(
    (g) => {
      made(g, 'gloss', (p) => {
        p.ring(GOLD, [0.76, 0.07], [0, -0.2, 0], [PI / 2, 0, 0]);
        for (let i = 0; i < 5; i++) {
          const a = (i - 2) * 0.52,
            tall = [1.05, 1.35, 1.9, 1.35, 1.05][i];
          p.star(
            RAINBOW[[0, 1, 2, 3, 4][i]],
            tall,
            [sin(a) * 0.78, -0.12 + tall * 0.16, cos(a) * 0.78],
            [0, a, 0],
          );
        }
      });
    },
    [0, 0.16],
  ),

  // Rooms and places.
  plainroom: corner((g) => {
    made(g, 'cloth', (p) => {
      plate(p, 0xffb9c8, 1.5, 1.3, 0.1, 0, 0.22);
      for (const [x, y] of [
        [-0.42, 0.32],
        [0.42, 0.32],
        [0, 0],
        [-0.42, -0.32],
        [0.42, -0.32],
      ])
        p.heart(0xfff0f3, 1, [x, y, 0.1]);
    });
  }),
  stars: corner((g) => {
    made(g, 'cloth', (p) => plate(p, 0x5f4fa8, 1.5, 1.3, 0.1, 0, 0.22));
    made(g, 'gloss', (p) => {
      p.star(GOLD, 1.5, [-0.24, 0.1, 0.13]);
      p.ball(0xfff0b8, [0.2, 0.2, 0.08], [0.42, 0.3, 0.12]);
      p.star(0xfff0b8, 0.6, [0.42, -0.32, 0.12]);
      p.star(0xfff0b8, 0.4, [-0.5, -0.42, 0.12]);
    });
  }),
  unicorn: corner((g) => {
    made(g, 'cloth', (p) => plate(p, 0xe6d3ff, 1.5, 1.3, 0.1, 0, 0.22));
    made(g, 'gloss', (p) => arcs(p, 0.56, 0.045, 0.075, [0, -0.28, 0.12]));
    made(g, 'cloud', (p) => {
      cloud(p, -0.42, -0.32, 0.2, 0.6);
      cloud(p, 0.42, -0.32, 0.2, 0.6);
    });
  }),
  play: is(
    (g) => {
      made(g, 'gloss', (p) => {
        p.box(BLUE, [0.62, 0.62, 0.62], [-0.36, -0.32, 0], [0, 0.2, 0], 0.09);
        p.box(GOLD, [0.62, 0.62, 0.62], [0.38, -0.32, 0], [0, -0.2, 0], 0.09);
        p.box(RED, [0.58, 0.58, 0.58], [0, 0.3, 0], [0, 0.35, 0], 0.09);
        p.star(WHITE, 0.72, [0.1, 0.3, 0.28], [0, 0.35, 0]);
        p.heart(WHITE, 1.1, [-0.3, -0.32, 0.3], [0, 0.2, 0]);
        p.ball(WHITE, [0.14, 0.14, 0.03], [0.32, -0.32, 0.31], [0, -0.2, 0]);
      });
    },
    [-0.1, 0.25],
  ),
  garden: is(
    (g) => {
      made(g, 'plush', (p) => {
        p.ball(0x8fd17a, [0.85, 0.2, 0.7], [0, -0.68, 0]);
        for (const [x, y, z, r] of [
          [0, 0.35, 0, 0.42],
          [-0.3, 0.12, 0.1, 0.32],
          [0.3, 0.12, 0.1, 0.32],
          [0, 0.08, 0.25, 0.3],
        ])
          p.ball(GREEN, r, [x, y, z]);
      });
      made(g, 'toy', (p) => p.tube(WOOD, [0.13, 0.17, 0.55], [0, -0.38, 0]));
      made(g, 'gloss', (p) => {
        for (const [x, y, z] of [
          [-0.3, 0.3, 0.36],
          [0.22, 0.45, 0.36],
          [0.3, 0.04, 0.4],
          [-0.08, 0.02, 0.54],
        ])
          p.ball(RED, 0.085, [x, y, z]);
      });
    },
    [-0.2, 0.2],
  ),
  sky: is((g) => {
    made(g, 'gloss', (p) => arcs(p, 0.8, 0.06, 0.1, [0, -0.2, 0]));
    made(g, 'cloud', (p) => {
      cloud(p, -0.52, -0.32, 0.12, 1);
      cloud(p, 0.52, -0.32, 0.12, 1);
    });
  }, FLAT),
  move: is((g) => {
    made(g, 'gloss', (p) => {
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2;
        p.box(BLUE, [0.2, 0.5, 0.18], [sin(a) * 0.32, cos(a) * 0.32, 0], [0, 0, -a], 0.06);
        p.solid(
          BLUE,
          round(
            [
              [-0.3, 0],
              [0.3, 0],
              [0, 0.36],
            ],
            0.07,
          ),
          0.18,
          [sin(a) * 0.5, cos(a) * 0.5, -0.08],
          [0, 0, -a],
        );
      }
      p.ball(WHITE, 0.17, [0, 0, 0.06]);
    });
  }, FLAT),
  bag: is(
    (g) => {
      made(g, 'cloth', (p) => {
        p.box(RED, [1.1, 0.95, 0.6], [0, -0.22, 0], [0, 0, 0], 0.17);
        p.ring(DEEP, [0.28, 0.06, PI], [0, 0.22, 0.12], [0, 0, 0], [1, 1.3, 1]);
      });
      made(g, 'gloss', (p) => p.star(GOLD, 1.1, [0, -0.22, 0.31]));
    },
    [-0.25, 0.18],
  ),
  paper: is(
    (g) => {
      made(g, 'cloth', (p) => {
        p.tube(0xcdb4ff, [0.24, 0.24, 1.1], [0, 0.42, 0], [0, 0, PI / 2]);
        p.box(0xcdb4ff, [1.1, 1.05, 0.05], [0, -0.12, 0.22], [0, 0, 0], 0.02);
        for (const [x, y] of [
          [-0.32, 0.1],
          [0.32, 0.1],
          [0, -0.14],
          [-0.32, -0.4],
          [0.32, -0.4],
        ])
          p.heart(WHITE, 0.75, [x, y, 0.24]);
      });
      made(g, 'toy', (p) => p.tube(WHITE, [0.13, 0.13, 1.2], [0, 0.42, 0], [0, 0, PI / 2]));
    },
    [-0.35, 0.12],
  ),
  carpet: is(
    (g) => {
      made(g, 'plush', (p) => {
        p.box(0xffb3c6, [1.5, 0.1, 1.05], [0, 0, 0], [0, 0, 0], 0.045);
        p.box(0xfff0f4, [1.14, 0.1, 0.74], [0, 0.02, 0], [0, 0, 0], 0.045);
        p.box(0xff8fab, [0.78, 0.1, 0.44], [0, 0.04, 0], [0, 0, 0], 0.045);
        for (const s of [-1, 1])
          for (let i = 0; i < 7; i++) p.ball(0xff8fab, [0.09, 0.04, 0.045], [s * 0.8, 0, -0.42 + i * 0.14]);
      });
    },
    [-0.35, 0.7],
  ),
  ticket: is(
    (g) => {
      const s = new T.Shape(),
        [w, h, bite] = [1, 0.56, 0.2];
      s.moveTo(-w, h);
      s.lineTo(w, h);
      for (const side of [1, -1]) {
        s.lineTo(side * w, side * bite);
        s.absarc(side * w, 0, bite, (side * PI) / 2, (-side * PI) / 2, side > 0);
        s.lineTo(side * w, -side * h);
        s.lineTo(-side * w, -side * h);
      }
      made(g, 'gloss', (p) => {
        p.solid(0xff9a3d, s, 0.16, [0, 0, -0.08]);
        p.box(0xfff3dc, [1.2, 0.74, 0.1], [0, 0, 0.07], [0, 0, 0], 0.045);
      });
      const leaf = made(g, 'gloss', LEAF, [0.02, 0, 0.16]);
      leaf.scale.setScalar(0.32);
      leaf.rotation.z = -0.5;
    },
    [-0.15, 0.08, 0.28],
  ),
  leaf: is((g) => made(g, 'gloss', LEAF), [-0.2, 0.05, -0.5]),
  bunny: NEIGHBOUR('bunny'),
  chick: NEIGHBOUR('chick'),
  bear: NEIGHBOUR('bear'),
  frog: NEIGHBOUR('frog'),
  mouse: NEIGHBOUR('mouse'),
  market: is(
    (g) => {
      made(g, 'cloth', (p) => {
        for (let i = 0; i < 6; i++)
          p.box(i % 2 ? WHITE : RED, [0.27, 0.14, 0.8], [-0.625 + i * 0.25, 0.46, 0.16], [0.42, 0, 0], 0.06);
        for (let i = 0; i < 6; i++)
          p.ball(i % 2 ? WHITE : RED, [0.13, 0.12, 0.06], [-0.625 + i * 0.25, 0.27, 0.53]);
      });
      made(g, 'toy', (p) => {
        for (const s of [-1, 1]) p.box(WOOD, [0.09, 1.1, 0.09], [s * 0.66, -0.02, 0.3], [0, 0, 0], 0.03);
        p.box(0xf0bd85, [1.55, 0.14, 0.62], [0, -0.3, 0.22], [0, 0, 0], 0.05);
        p.box(PINK, [1.4, 0.42, 0.5], [0, -0.55, 0.2], [0, 0, 0], 0.07);
      });
      for (const [x, k] of [
        [-0.42, 'cupcakes'],
        [0, 'cookies'],
        [0.42, 'cupcakes'],
      ]) {
        const c = new T.Group();
        c.position.set(x, -0.15, 0.32);
        if (k === 'cookies') c.rotation.x = 1.1;
        TREATS[k](c);
        g.add(c);
      }
    },
    [-0.25, 0.14],
  ),
  shop: is(
    (g) => {
      made(g, 'toy', (p) => {
        p.box(CREAM, [1.4, 1.1, 0.8], [0, -0.2, -0.1], [0, 0, 0], 0.09);
        p.box(0x9bd8f5, [0.5, 0.42, 0.06], [-0.36, -0.22, 0.3], [0, 0, 0], 0.02);
        p.box(WOOD, [0.4, 0.68, 0.06], [0.34, -0.38, 0.3], [0, 0, 0], 0.02);
        p.ball(GOLD, 0.045, [0.22, -0.38, 0.36]);
      });
      made(g, 'cloth', (p) => {
        for (let i = 0; i < 6; i++) {
          const c = i % 2 ? WHITE : BLUE;
          p.box(c, [0.27, 0.12, 0.66], [-0.625 + i * 0.25, 0.32, 0.4], [0.5, 0, 0], 0.05);
          p.ball(c, [0.13, 0.11, 0.05], [-0.625 + i * 0.25, 0.13, 0.7]);
        }
        p.box(RED, [0.95, 0.3, 0.12], [0, 0.62, 0.25], [0, 0, 0], 0.05);
      });
      made(g, 'gloss', (p) => p.star(GOLD, 0.8, [0, 0.63, 0.34]));
    },
    [-0.3, 0.14],
  ),
  home: HOUSE,
  map: is(
    (g) => {
      made(g, 'cloth', (p) => {
        [-0.52, 0, 0.52].forEach((x, i) =>
          p.box(
            i === 1 ? 0xbfe3a0 : 0xffeccb,
            [0.56, 1.1, 0.07],
            [x, 0, i === 1 ? 0.07 : 0.07],
            [0, i === 1 ? 0 : i ? -0.42 : 0.42, 0],
            0.025,
          ),
        );
      });
      made(g, 'gloss', (p) => {
        for (const [x, y, z] of [
          [-0.6, -0.34, 0.12],
          [-0.4, -0.18, 0.18],
          [-0.16, -0.12, 0.13],
          [0.04, 0.02, 0.13],
        ])
          p.ball(0xf08a4b, [0.055, 0.055, 0.03], [x, y, z]);
        p.ball(RED, 0.2, [0.32, 0.5, 0.3]);
        p.tube(RED, [0.17, 0.01, 0.36], [0.32, 0.26, 0.3]);
        p.ball(WHITE, [0.09, 0.09, 0.06], [0.32, 0.51, 0.47]);
      });
    },
    [-0.15, 0.2],
  ),

  // At the shop.
  brush: is(
    (g) => {
      made(g, 'gloss', (p) => {
        p.box(WOOD, [1.2, 0.22, 0.5], [0, 0.18, 0], [0, 0, 0], 0.1);
        p.heart(PINK, 1, [0, 0.32, 0.02], [-PI / 2, 0, 0]);
      });
      made(g, 'toy', (p) => {
        for (let i = 0; i < 9; i++)
          for (const z of [-0.15, 0, 0.15]) p.tube(0xffb3c6, [0.05, 0.06, 0.32], [-0.48 + i * 0.12, -0.1, z]);
      });
    },
    [-0.4, 0.2],
  ),
  money: is(
    (g) => {
      const coin =
        (x, y, z, turn = [PI / 2, 0, 0]) =>
        (p) => {
          p.tube(0xf0a51a, [0.4, 0.4, 0.13], [x, y, z], turn);
        };
      made(g, 'gloss', (p) => {
        for (let i = 0; i < 4; i++) {
          coin(-0.3, -0.5 + i * 0.15, -0.1, [0, 0, 0])(p);
          p.ring(0xffd75c, [0.37, 0.045], [-0.3, -0.44 + i * 0.15, -0.1], [PI / 2, 0, 0]);
        }
        p.tube(GOLD, [0.48, 0.48, 0.14], [0.3, -0.05, 0.28], [PI / 2, 0, 0]);
        p.ring(0xffdf80, [0.44, 0.055], [0.3, -0.05, 0.36]);
        p.star(0xfff3c4, 1.05, [0.3, -0.05, 0.36]);
      });
    },
    [-0.15, 0.28],
  ),
  soap: SOAP((p) => {
    p.box(0xff9fb6, [1.2, 0.46, 0.75], [0, -0.05, 0], [0, 0, 0], 0.21);
    p.box(0xffd3dd, [0.72, 0.1, 0.4], [0, 0.17, 0], [0, 0, 0], 0.045);
    p.heart(0xff7f9d, 0.9, [0, 0.21, 0.02], [-PI / 2, 0, 0]);
  }),
  rain: SOAP((p) =>
    RAINBOW.forEach((c, i) =>
      p.box(
        c,
        [0.24, 0.5 - Math.abs(i - 2.5) * 0.03, 0.74 - Math.abs(i - 2.5) * 0.06],
        [-0.5 + i * 0.2, -0.05, 0],
        [0, 0, 0],
        0.1,
      ),
    ),
  ),
  power: is(
    (g) => {
      made(g, 'gloss', (p) =>
        p.solid(
          GOLD,
          round(
            [
              [0.22, 0.95],
              [-0.52, -0.08],
              [-0.06, -0.08],
              [-0.24, -0.95],
              [0.54, 0.2],
              [0.06, 0.2],
            ],
            0.1,
          ),
          0.26,
          [0, 0, -0.13],
        ),
      );
    },
    [-0.35, 0.08],
  ),
  bubbles: WAND,

  // Learning, habits and small signs.
  math: is(
    (g) => {
      made(g, 'gloss', (p) => {
        p.box(VIOLET, [1.4, 1.4, 0.36], [0, 0, 0], [0, 0, 0], 0.17);
        const z = 0.2,
          bar = (x, y, a, l = 0.4) => p.box(WHITE, [l, 0.11, 0.09], [x, y, z], [0, 0, a], 0.04);
        bar(-0.32, 0.32, 0);
        bar(-0.32, 0.32, PI / 2);
        bar(0.32, 0.32, 0);
        bar(-0.32, -0.32, PI / 4);
        bar(-0.32, -0.32, -PI / 4);
        bar(0.32, -0.23, 0);
        bar(0.32, -0.41, 0);
      });
    },
    [-0.3, 0.2],
  ),
  read: BOOK,
  write: is(
    (g) => {
      made(g, 'gloss', (p) => {
        p.tube(GOLD, [0.19, 0.19, 1.15], [0, 0.05, 0]);
        p.tube(0xffe0b8, [0.19, 0.05, 0.34], [0, -0.69, 0]);
        p.tube(0x4a2030, [0.06, 0.005, 0.12], [0, -0.88, 0]);
        p.tube(0xc9d3e0, [0.2, 0.2, 0.14], [0, 0.68, 0]);
        p.tube(PINK, [0.17, 0.19, 0.2], [0, 0.84, 0]);
      });
    },
    [-0.2, 0.1, -0.6],
  ),
  tidy: is(
    (g) => {
      made(g, 'toy', (p) => {
        p.box(0xe0a865, [1.3, 0.55, 0.75], [0, -0.35, 0], [0, 0, 0], 0.07);
        p.box(0xf3c98c, [1.4, 0.16, 0.85], [0, -0.1, 0], [0, 0, 0], 0.06);
        p.box(0xc98a4b, [0.42, 0.14, 0.05], [0, -0.36, 0.39], [0, 0, 0], 0.02);
      });
      made(g, 'plush', (p) => {
        p.ball(CREAM, 0.31, [-0.28, 0.24, 0]);
        for (const s of [-1, 1]) p.ball(CREAM, 0.12, [-0.28 + s * 0.22, 0.47, 0]);
        p.face([-0.28, 0.24, 0.3], 0.9);
      });
      made(g, 'gloss', (p) => {
        p.ball(BLUE, 0.28, [0.32, 0.15, 0]);
        p.ring(WHITE, [0.275, 0.04], [0.32, 0.15, 0], [PI / 2.4, 0, 0]);
      });
    },
    [-0.25, 0.24],
  ),
  help: is(
    (g) => {
      made(g, 'toy', (p) => p.tube(WOOD, [0.07, 0.07, 1.1], [0, 0.5, 0]));
      made(g, 'cloth', (p) => {
        p.tube(RED, [0.17, 0.24, 0.2], [0, -0.1, 0]);
        for (let i = -3; i <= 3; i++)
          p.ball(i % 2 ? 0xffce5c : GOLD, [0.13, 0.42, 0.17], [i * 0.115, -0.48, 0], [0, 0, i * 0.11]);
      });
    },
    [-0.2, 0.1, -0.5],
  ),
  shirt: is(
    (g) => {
      made(g, 'cloth', (p) => {
        p.solid(
          0x6fb6f0,
          round(
            [
              [-0.3, 0.66],
              [-0.9, 0.36],
              [-0.72, -0.1],
              [-0.46, 0.04],
              [-0.46, -0.72],
              [0.46, -0.72],
              [0.46, 0.04],
              [0.72, -0.1],
              [0.9, 0.36],
              [0.3, 0.66],
              [0, 0.5],
            ],
            0.12,
          ),
          0.24,
          [0, 0, -0.12],
        );
      });
      made(g, 'gloss', (p) => p.heart(WHITE, 1.7, [0, 0, 0.1]));
    },
    [-0.22, 0.06],
  ),
  bath: is(
    (g) => {
      made(g, 'gloss', (p) => {
        p.dome(0x7cbff0, 0.8, [0, 0.05, 0], [1, 0.85, 0.72], [PI, 0, 0]);
        p.ring(WHITE, [0.8, 0.07], [0, 0.05, 0], [PI / 2, 0, 0], [1, 0.72, 1]);
        for (const s of [-1, 1]) p.ball(GOLD, 0.1, [s * 0.4, -0.65, 0.2]);
        p.pipe(
          0xc3cfdd,
          [
            [0.68, 0.05, -0.1],
            [0.72, 0.5, -0.1],
            [0.55, 0.62, -0.05],
            [0.42, 0.5, 0],
          ],
          0.055,
        );
        p.ball(GOLD, [0.16, 0.13, 0.13], [0.12, 0.28, 0.2]);
        p.ball(GOLD, 0.11, [0.05, 0.43, 0.22]);
        p.ball(0xff8a3c, [0.07, 0.03, 0.05], [-0.06, 0.42, 0.25]);
      });
      made(g, 'cloud', (p) => {
        for (let i = 0; i < 12; i++)
          p.ball(WHITE, 0.17 + (i % 3) * 0.03, [
            sin(i * 2.4) * 0.5 * Math.sqrt(i / 11),
            0.1,
            cos(i * 2.4) * 0.36 * Math.sqrt(i / 11),
          ]);
        p.ball(WHITE, 0.2, [-0.38, 0.22, 0]);
      });
    },
    [-0.25, 0.24],
  ),
  star: STAR,
  teeth: TOOTH,
  check: is((g) => {
    made(g, 'gloss', (p) => {
      p.tube(0x5fb34c, [0.8, 0.8, 0.26], [0, 0, 0], [PI / 2, 0, 0]);
      p.box(WHITE, [0.42, 0.18, 0.12], [-0.25, -0.1, 0.16], [0, 0, -0.8], 0.06);
      p.box(WHITE, [0.82, 0.18, 0.12], [0.14, 0.03, 0.16], [0, 0, 0.87], 0.06);
    });
  }, FLAT),
  plus: is((g) => {
    made(g, 'gloss', (p) => {
      p.tube(RED, [0.8, 0.8, 0.26], [0, 0, 0], [PI / 2, 0, 0]);
      p.box(WHITE, [0.9, 0.2, 0.12], [0, 0, 0.16], [0, 0, 0], 0.06);
      p.box(WHITE, [0.2, 0.9, 0.12], [0, 0, 0.16], [0, 0, 0], 0.06);
    });
  }, FLAT),
  list: is(
    (g) => {
      made(g, 'toy', (p) => {
        p.box(BLUE, [1.15, 1.45, 0.14], [0, 0, 0], [0, 0, 0], 0.06);
        p.box(WHITE, [0.95, 1.18, 0.08], [0, -0.05, 0.07], [0, 0, 0], 0.03);
        p.box(0xc9d3e0, [0.5, 0.2, 0.18], [0, 0.68, 0.06], [0, 0, 0], 0.06);
        for (const y of [0.24, -0.08, -0.4]) {
          p.ball(GREEN, [0.1, 0.1, 0.04], [-0.28, y, 0.12]);
          p.box(0xd9ccd2, [0.42, 0.08, 0.03], [0.12, y, 0.12], [0, 0, 0], 0.012);
        }
      });
    },
    [-0.25, 0.12],
  ),
  price: is(
    (g) => {
      made(g, 'gloss', (p) => {
        p.solid(
          GOLD,
          round(
            [
              [-0.55, -0.95],
              [0.55, -0.95],
              [0.55, 0.4],
              [0, 0.95],
              [-0.55, 0.4],
            ],
            0.16,
          ),
          0.2,
          [0, 0, -0.1],
        );
        p.ring(WHITE, [0.13, 0.055], [0, 0.45, 0.11]);
        p.star(0xfff3c4, 1, [0, -0.3, 0.1]);
      });
    },
    [-0.2, 0.08, -0.6],
  ),
  gift: GIFT,
  paw: PAW(WHITE, WHITE),

  // Used in the games.
  'red-paw': PAW(RED, RED),
  gear: is(
    (g) => {
      made(g, 'gloss', (p) => {
        p.ring(VIOLET, [0.56, 0.24], [0, 0, 0]);
        for (let i = 0; i < 8; i++) {
          const a = (i * PI) / 4;
          p.box(VIOLET, [0.34, 0.34, 0.36], [cos(a) * 0.86, sin(a) * 0.86, 0], [0, 0, a], 0.1);
        }
      });
    },
    [-0.25, 0.12],
  ),
  hourglass: is((g) => {
    made(g, 'gloss', (p) => {
      for (const s of [-1, 1]) {
        p.tube(0xd98a4e, [0.66, 0.66, 0.17], [0, s * 0.94, 0]);
        p.tube(WOOD, [0.055, 0.055, 1.8], [s * 0.55, 0, 0.12]);
      }
      // Two drops of glass, the upper one still half full.
      p.ball(0xd6ecff, [0.43, 0.43, 0.4], [0, 0.42, 0]).ball(0xd6ecff, [0.43, 0.43, 0.4], [0, -0.42, 0]);
      p.tube(0xd6ecff, [0.13, 0.13, 0.3], [0, 0, 0]);
      p.ball(VIOLET, [0.37, 0.25, 0.36], [0, 0.32, 0.075]).ball(
        VIOLET,
        [0.38, 0.23, 0.36],
        [0, -0.58, 0.075],
      );
      p.tube(VIOLET, [0.045, 0.045, 0.5], [0, -0.18, 0.16]);
    });
  }, FLAT),
  // A small hand gives a phone to a big one.
  give: is((g) => {
    const hand = (sleeve, side, s, at, tilt) => {
      const h = new T.Group();
      h.position.set(...at);
      h.rotation.z = tilt;
      h.scale.set(side * s, s, s);
      g.add(h);
      made(h, 'cloth', (p) => {
        p.tube(sleeve, [0.3, 0.38, 0.62], [-0.72, 0, 0], [0, 0, PI / 2]);
        p.tube(WHITE, [0.33, 0.33, 0.14], [-0.4, 0, 0], [0, 0, PI / 2]);
      });
      made(h, 'toy', (p) => {
        p.ball(0xffd9bd, [0.36, 0.27, 0.27], [-0.06, 0, 0]);
        for (let i = 0; i < 3; i++) p.ball(0xffd9bd, [0.2, 0.09, 0.1], [0.24, 0.14 - i * 0.14, 0.2]);
        p.ball(0xffd9bd, [0.1, 0.22, 0.12], [0.02, 0.26, 0.2], [0, 0, -0.5]);
      });
    };
    made(g, 'gloss', (p) => {
      p.box(VIOLET, [0.74, 1.3, 0.16], [0, 0.22, 0], [0, 0, -0.12], 0.07);
      p.box(0xd8f1ff, [0.6, 1.06, 0.06], [0, 0.22, 0.07], [0, 0, -0.12], 0.025);
      p.star(GOLD, 0.9, [0.02, 0.3, 0.1], [0, 0, -0.12]);
    });
    hand(PINK, 1, 0.72, [-0.52, -0.22, 0.1], 0.25);
    hand(BLUE, -1, 1.1, [0.66, 0.02, 0.05], -0.2);
  }, FLAT),
  coin: is((g) => {
    made(g, 'gloss', (p) => {
      p.tube(0xf0a51a, [0.84, 0.84, 0.24], [0, 0, 0], [PI / 2, 0, 0]);
      p.tube(GOLD, [0.7, 0.7, 0.26], [0, 0, 0], [PI / 2, 0, 0]);
      p.ring(0xffdf80, [0.76, 0.09], [0, 0, 0.12]);
      p.star(0xfff6d6, 1.75, [0, 0, 0.1]);
    });
  }, FLAT),
  tilt: is((g) => {
    made(g, 'gloss', (p) => {
      p.box(VIOLET, [0.82, 1.45, 0.16], [0, 0, 0], [0, 0, -0.35], 0.07);
      p.box(0xd8f1ff, [0.66, 1.18, 0.06], [0, 0, 0.07], [0, 0, -0.35], 0.025);
      p.star(GOLD, 1, [0.02, 0.03, 0.1], [0, 0, -0.35]);
      for (const s of [-1, 1]) p.ring(PINK, [1.02, 0.07, 0.6], [0, 0, 0], [0, 0, s < 0 ? PI - 0.62 : -0.62]);
    });
  }, FLAT),
  blow: is((g) => {
    made(g, 'cloud', (p) => cloud(p, -0.35, 0.05, 0, 1.6));
    made(g, 'toy', (p) => p.face([-0.25, 0.06, 0.4], 1.3, 0));
    made(g, 'gloss', (p) => {
      p.pipe(
        BLUE,
        [
          [0.35, 0.28, 0],
          [0.75, 0.3, 0],
          [0.98, 0.44, 0],
          [0.86, 0.62, 0],
          [0.7, 0.52, 0],
        ],
        0.055,
      );
      p.pipe(
        BLUE,
        [
          [0.38, 0.05, 0.1],
          [0.8, 0.04, 0.1],
          [1.2, 0.04, 0.1],
        ],
        0.055,
      );
      p.pipe(
        BLUE,
        [
          [0.35, -0.18, 0],
          [0.7, -0.2, 0],
          [0.92, -0.34, 0],
          [0.8, -0.5, 0],
          [0.66, -0.42, 0],
        ],
        0.055,
      );
    });
  }, FLAT),
  bulb: is((g) => {
    made(g, 'gloss', (p) => {
      p.ball(GOLD, [0.56, 0.58, 0.56], [0, 0.25, 0]);
      p.tube(GOLD, [0.42, 0.26, 0.4], [0, -0.32, 0]);
      for (let i = 0; i < 3; i++) p.ring(0xb9c5d6, [0.23, 0.07], [0, -0.56 - i * 0.12, 0], [PI / 2, 0, 0]);
      p.ball(0x8a97ab, [0.14, 0.1, 0.14], [0, -0.88, 0]);
      p.face([0, 0.2, 0.54], 1.4, 0.05);
    });
  }, FLAT),
  sound: is(
    (g) => {
      made(g, 'gloss', (p) => {
        p.box(VIOLET, [0.42, 0.6, 0.42], [-0.62, 0, 0], [0, 0, 0], 0.12);
        p.tube(VIOLET, [0.62, 0.22, 0.6], [-0.2, 0, 0], [0, 0, -PI / 2]);
        p.ring(0xcfc5f5, [0.58, 0.09], [0.12, 0, 0], [0, PI / 2, 0]);
        for (const r of [0.42, 0.72]) p.ring(PINK, [r, 0.075, 1.5], [0.28, 0, 0], [0, 0, -0.75]);
      });
    },
    [-0.35, 0.1],
  ),
  drop: DROP(BLUE),
  torch: is(
    (g) => {
      made(g, 'toy', (p) => {
        p.tube(WOOD, [0.27, 0.17, 0.62], [0, -0.62, 0]);
        p.ring(GOLD, [0.27, 0.08], [0, -0.32, 0], [PI / 2, 0, 0]);
      });
      const flame = (c, s, z) => {
        const d = new T.Group();
        DROP(c)(d);
        d.scale.set(s * 1.25, s * 1.2, s);
        d.position.set(0, 0.16 - (1 - s) * 0.42, z);
        d.children[0].material.emissive.set(c);
        d.children[0].material.emissiveIntensity = 0.35;
        g.add(d);
      };
      flame(0xff8a2a, 0.85, 0);
      flame(0xffd84a, 0.52, 0.28);
    },
    [-0.1, 0.05],
  ),
  bell: BELL,
  itch: is((g) => {
    const turns = [];
    for (let i = 0; i <= 40; i++) {
      const a = i * 0.32;
      turns.push([cos(a) * (0.08 + i * 0.017), sin(a) * (0.08 + i * 0.017), 0]);
    }
    made(g, 'gloss', (p) => {
      g.add(
        new T.Mesh(
          new T.TubeGeometry(new T.CatmullRomCurve3(turns.map((v) => V(...v))), 120, 0.1, 14),
          mat(RED, { look: 'gloss', roughness: 0.32 }),
        ),
      );
      p.ball(RED, 0.1, turns[0]);
      p.ball(RED, 0.1, turns[40]);
    });
  }, FLAT),
  shower: is(
    (g) => {
      made(g, 'gloss', (p) => {
        p.tube(BLUE, [0.2, 0.52, 0.32], [0, 0.2, 0]);
        p.tube(WHITE, [0.5, 0.5, 0.07], [0, 0.02, 0]);
        p.pipe(
          WHITE,
          [
            [0, 0.34, 0],
            [0.08, 0.62, 0],
            [0.42, 0.8, 0],
            [0.8, 0.82, 0],
          ],
          0.1,
        );
        for (const [x, y, z] of [
          [-0.32, -0.3, 0.1],
          [0, -0.38, 0.2],
          [0.32, -0.3, 0.1],
          [-0.18, -0.66, 0.1],
          [0.18, -0.66, 0.1],
        ])
          p.ball(0x7cc9f5, [0.07, 0.13, 0.07], [x, y, z]);
      });
    },
    [-0.2, 0.05],
  ),
  towel: is(
    (g) => {
      made(g, 'cloth', (p) => {
        for (let i = 0; i < 3; i++) {
          p.box(
            [0xffdc7c, 0xffb3c6, 0x9fd4ff][i],
            [1.25, 0.3, 0.9],
            [0, -0.35 + i * 0.32, 0],
            [0, 0, 0],
            0.14,
          );
          p.box(WHITE, [0.16, 0.305, 0.905], [0.36, -0.35 + i * 0.32, 0], [0, 0, 0], 0.13);
        }
      });
    },
    [-0.4, 0.25],
  ),
  bigunicorn: Object.assign(is(bigUnicorn, [-0.12, 0.06]), { size: 320 }),
  key: is(
    (g) => {
      made(g, 'gloss', (p) => {
        p.ring(0xffc53d, [0.36, 0.13], [0, 0.62, 0]);
        p.tube(0xffc53d, [0.12, 0.12, 1.3], [0, -0.3, 0]);
        p.ring(0xe79a12, [0.13, 0.05], [0, 0.16, 0], [PI / 2, 0, 0]);
        p.box(0xffc53d, [0.42, 0.18, 0.18], [0.22, -0.82, 0], [0, 0, 0], 0.07);
        p.box(0xffc53d, [0.3, 0.18, 0.18], [0.17, -0.5, 0], [0, 0, 0], 0.07);
      });
    },
    [-0.3, 0.05, -0.6],
  ),
};
