/* Foods, bath tools, the wish bubble and particles. */
import { PI, blob, sin, cos, T, S, mat, V, rnd } from './scene.js';

const leaf = (g, c, y, n = 5, r = 0.09) => {
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * PI) / n,
      l = blob(g, c, 0.045, 0.1, 0.025, sin(a) * r, y, cos(a) * r);
    l.rotation.z = -sin(a) * 1.1;
    l.rotation.x = cos(a) * 1.1;
  }
};
const GLOSS = { look: 'gloss', roughness: 0.35 };
const FOODS = {
  berry: {
    c: 0xf0506a,
    say: 'Strawberry love!',
    act: 'love',
    b: (g) => {
      blob(g, 0xf0405a, 0.2, 0.24, 0.2, 0, 0, 0, GLOSS);
      // Seeds, so that it is a strawberry from every side.
      for (let i = 0; i < 22; i++) {
        const y = 0.72 - i * 0.069,
          r = Math.sqrt(1 - y * y);
        blob(g, 0xffe08a, 0.013, 0.02, 0.013, sin(i * 2.4) * r * 0.197, y * 0.236, cos(i * 2.4) * r * 0.197);
      }
      leaf(g, 0x7cc36a, 0.21);
    },
  },
  lemon: {
    c: 0xffd93b,
    say: 'Sooo sour!',
    act: 'sour',
    b: (g) => {
      blob(g, 0xffdc48, 0.24, 0.19, 0.19, 0, 0, 0, { look: 'glaze', roughness: 0.5 });
      blob(g, 0xffd93b, 0.06, 0.05, 0.05, 0.24);
      blob(g, 0xffd93b, 0.06, 0.05, 0.05, -0.24);
    },
  },
  broc: {
    c: 0x6dbb58,
    say: 'Super strong!',
    act: 'big',
    b: (g) => {
      blob(g, 0xb5d98c, 0.07, 0.16, 0.07, 0, -0.12, 0);
      for (const [x, y, z] of [
        [-0.12, 0.04, 0],
        [0.12, 0.04, 0],
        [0, 0.14, 0],
        [0, 0.05, 0.1],
      ])
        blob(g, 0x6bbb58, 0.13, 0.12, 0.12, x, y, z, { look: 'baked' });
    },
  },
  blue: {
    c: 0x8a6be0,
    say: 'Floaty!',
    act: 'float',
    b: (g) => {
      blob(g, 0x7560d8, 0.22, 0.21, 0.22, 0, 0, 0, GLOSS);
      for (let i = 0; i < 5; i++)
        blob(g, 0x4b3a9c, 0.035, 0.03, 0.045, sin(i * 1.257) * 0.06, 0.2, cos(i * 1.257) * 0.06);
    },
  },
  carrot: {
    c: 0xff9638,
    say: 'Flap flap!',
    act: 'spin',
    b: (g) => {
      blob(g, 0xff9540, 0.13, 0.28, 0.13, 0, -0.04, 0, { look: 'glaze', roughness: 0.55 });
      for (const [y, a] of [
        [0.08, 0.4],
        [-0.03, -0.5],
        [-0.14, 0.3],
      ])
        blob(g, 0xe9752a, 0.05, 0.008, 0.012, sin(a) * 0.125, y, cos(a) * 0.122);
      leaf(g, 0x6fae58, 0.25, 4, 0.05);
    },
  },
  rice: {
    c: 0xffffff,
    say: 'Streeetchy!',
    act: 'long',
    b: (g) => {
      blob(g, 0xffffff, 0.23, 0.21, 0.13, 0, 0, 0, { look: 'baked' });
      blob(g, 0x2f3a34, 0.1, 0.1, 0.06, 0, -0.12, 0.09);
    },
  },
};
FOODS.treat = {
  c: 0xffc48a,
  say: 'We made this!',
  act: 'love',
  b: (g) => {
    blob(g, 0xe9a25c, 0.17, 0.14, 0.17, 0, -0.08, 0, { look: 'baked' });
    blob(g, 0xffb3cf, 0.2, 0.12, 0.2, 0, 0.06, 0, { look: 'glaze' });
    blob(g, 0xf0405a, 0.07, 0.07, 0.07, 0, 0.18, 0, GLOSS);
  },
};
const wishG = new T.Group();
S.add(wishG);
for (const [x, y, r] of [
  [0, 0, 0.38],
  [-0.36, -0.42, 0.1],
  [-0.5, -0.62, 0.06],
]) {
  const c = new T.Mesh(new T.CircleGeometry(r, 40), new T.MeshBasicMaterial({ color: 0xffffff }));
  c.position.set(x, y, 0);
  wishG.add(c);
}
const wishC = new T.Mesh(new T.CircleGeometry(0.25, 40), new T.MeshBasicMaterial());
wishC.position.z = 0.01;
wishG.add(wishC);
const wishR = new T.Mesh(new T.RingGeometry(0.25, 0.28, 40), new T.MeshBasicMaterial({ color: 0xe3cdd3 }));
wishR.position.z = 0.02;
wishG.add(wishR);
const shower = new T.Group();
{
  const h = new T.Mesh(new T.CylinderGeometry(0.16, 0.3, 0.16, 28), mat(0x7cc4f2, GLOSS));
  h.castShadow = true;
  shower.add(h);
  const p = blob(shower, 0xffffff, 0.07, 0.34, 0.07, 0.22, 0.3, 0, GLOSS);
  p.rotation.z = -0.7;
}
const soap = new T.Group();
blob(soap, 0xff9fb6, 0.3, 0.17, 0.16, 0, 0, 0, GLOSS);
blob(soap, 0xffd3dd, 0.2, 0.09, 0.05, 0, 0.01, 0.13).castShadow = false;
const towel = new T.Mesh(
  new T.PlaneGeometry(1, 0.75, 14, 8),
  mat(0xffdc7c, { side: T.DoubleSide, look: 'cloth' }),
);
towel.castShadow = true;
S.add(shower, soap, towel);
const tex = (f, fine = 1) => {
  const c = document.createElement('canvas');
  c.width = c.height = 128 * fine;
  const x = c.getContext('2d');
  x.scale(2 * fine, 2 * fine);
  // Not quite clear, so that the edge of a drawing fades to white and not to black.
  x.fillStyle = '#ffffff01';
  x.fillRect(0, 0, 64, 64);
  f(x);
  const q = new T.CanvasTexture(c);
  q.encoding = T.sRGBEncoding;
  return q;
};
const starPath = (x, cx, cy, r) => {
  x.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5,
      q = i % 2 ? r * 0.48 : r;
    x.lineTo(cx + sin(a) * q, cy - cos(a) * q);
  }
  x.closePath();
};
/* Colors that get deeper towards the bottom, and a white glint. */
const glaze = (x, top, bottom) => {
  const g = x.createLinearGradient(0, 8, 0, 58);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  return g;
};
const shine = (x, cx, cy) => {
  x.fillStyle = '#ffffffb0';
  x.beginPath();
  x.ellipse(cx, cy, 6, 3.6, -0.6, 0, 7);
  x.fill();
};
const TX = {
  heart: tex((x) => {
    x.fillStyle = glaze(x, '#ff7d96', '#ee4668');
    x.beginPath();
    x.moveTo(32, 56);
    x.bezierCurveTo(-8, 28, 10, 4, 32, 20);
    x.bezierCurveTo(54, 4, 72, 28, 32, 56);
    x.fill();
    shine(x, 19, 23);
  }),
  star: tex((x) => {
    x.lineJoin = 'round';
    x.lineWidth = 11;
    x.strokeStyle = x.fillStyle = glaze(x, '#ffdf6b', '#ffb51c');
    starPath(x, 32, 34, 21);
    x.fill();
    x.stroke();
    shine(x, 25, 24);
  }),
  z: tex((x) => {
    x.fillStyle = '#fff';
    x.font = '900 52px system-ui';
    x.textAlign = 'center';
    x.fillText('z', 32, 46);
  }),
  swirl: tex((x) => {
    x.fillStyle = '#ffb3c0';
    x.beginPath();
    x.arc(32, 32, 31, 0, 7);
    x.fill();
    x.strokeStyle = '#e8344e';
    x.lineWidth = 6;
    x.lineCap = 'round';
    x.beginPath();
    for (let a = 0; a < 15; a += 0.2) x.lineTo(32 + Math.cos(a) * a * 1.6, 32 + Math.sin(a) * a * 1.6);
    x.stroke();
  }),
  note: tex((x) => {
    x.fillStyle = x.strokeStyle = '#9775fa';
    x.beginPath();
    x.ellipse(22, 48, 11, 8, -0.4, 0, 7);
    x.fill();
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(31, 46);
    x.lineTo(31, 10);
    x.quadraticCurveTo(48, 14, 48, 32);
    x.stroke();
  }),
  petal: tex((x) => {
    x.fillStyle = '#ff9fc0';
    x.beginPath();
    x.ellipse(32, 32, 14, 26, 0.6, 0, 7);
    x.fill();
  }),
  puff: tex((x) => {
    const g = x.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0, '#fff');
    g.addColorStop(1, '#fff0');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
  }),
};
/* A soap bubble: clear in the middle, all colors at the edge. */
TX.bubble = tex((x) => {
  const g = x.createRadialGradient(32, 32, 10, 32, 32, 30);
  [
    [0, '#ffffff14'],
    [0.55, '#dff3ff30'],
    [0.76, '#b9e6ff8c'],
    [0.86, '#e3c8ffbf'],
    [0.94, '#ffc6e6e6'],
    [1, '#ffffff00'],
  ].forEach(([at, c]) => g.addColorStop(at, c));
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#ffffffeb';
  for (const [cx, cy, w, h] of [
    [20, 19, 6.5, 3.6],
    [45, 46, 3, 1.8],
  ]) {
    x.beginPath();
    x.ellipse(cx, cy, w, h, -0.75, 0, 7);
    x.fill();
  }
}, 2);
/* A twinkle with four points. */
TX.gleam = tex((x) => {
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.3, '#fff6c8');
  g.addColorStop(1, '#ffe88a00');
  x.fillStyle = g;
  x.beginPath();
  x.moveTo(32, 2);
  for (const [ax, ay] of [
    [62, 32],
    [32, 62],
    [2, 32],
    [32, 2],
  ])
    x.quadraticCurveTo(32, 32, ax, ay);
  x.fill();
});
const bits = [];
/* `a` is how solid it is, `grow` how much bigger it gets in a second. */
const spark = (k, x, y, z, o = {}) => {
  const s = new T.Sprite(new T.SpriteMaterial({ map: TX[k], transparent: true }));
  s.position.set(x, y, z);
  s.scale.setScalar(o.s || 0.28);
  s.userData = {
    v: V(o.vx ?? rnd(-0.5, 0.5), o.vy ?? rnd(0.6, 1.3), 0),
    l: o.l || 1.3,
    g: o.g || 0,
    a: o.a ?? 1,
    grow: o.grow || 0,
  };
  S.add(s);
  bits.push(s);
};
const burst = (k, n = 10) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI;
    spark(k, sin(a) * 0.9, 1.2 + cos(a) * 0.8, 1, { vx: sin(a) * 1.6, vy: cos(a) * 1.4 + 0.7, g: 1 });
  }
};
/* Steam from something warm. */
const steam = (x, y, z, s = 0.3) =>
  spark('puff', x + rnd(-0.06, 0.06), y, z, {
    s,
    vx: rnd(-0.08, 0.08),
    vy: rnd(0.3, 0.45),
    l: 1.4,
    a: 0.5,
    grow: 0.25,
  });
const floatBubble = (x, y, z, s = rnd(0.07, 0.16)) =>
  spark('bubble', x, y, z, { s, vx: rnd(-0.1, 0.1), vy: rnd(0.2, 0.36), l: 3.2 });
const drip = (x, y) => {
  const m = blob(S, 0x7cc9f5, 0.035, 0.075, 0.035, x, y, 1.15, {
    transparent: true,
    opacity: 0.85,
    roughness: 0.2,
  });
  m.castShadow = false;
  m.userData = { v: V(0, -3.4, 0), l: 0.55, g: 4 };
  bits.push(m);
};
/* A colored drop that flies and falls, for fountains and fireworks. */
const jet = (at, color, o) => {
  const m = blob(S, color, o.s || 0.05, o.s || 0.05, o.s || 0.05, at.x, at.y, at.z, {
    transparent: true,
    emissive: color,
    emissiveIntensity: 0.35,
  });
  m.castShadow = false;
  m.userData = { v: V(o.vx, o.vy, o.vz), l: o.l, g: o.g };
  bits.push(m);
};

export {
  steam,
  floatBubble,
  jet,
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
  starPath,
  leaf,
  bits,
};
