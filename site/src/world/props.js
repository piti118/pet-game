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
const FOODS = {
  berry: {
    c: 0xf0506a,
    say: 'Strawberry love!',
    act: 'love',
    b: (g) => {
      blob(g, 0xe8344e, 0.2, 0.24, 0.2);
      leaf(g, 0x6fae58, 0.21);
    },
  },
  lemon: {
    c: 0xffd93b,
    say: 'Sooo sour!',
    act: 'sour',
    b: (g) => {
      blob(g, 0xffd93b, 0.24, 0.19, 0.19);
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
        blob(g, 0x55a344, 0.13, 0.12, 0.12, x, y, z);
    },
  },
  blue: {
    c: 0x8a6be0,
    say: 'Floaty!',
    act: 'float',
    b: (g) => {
      blob(g, 0x6a55c8, 0.22, 0.21, 0.22);
      blob(g, 0x453492, 0.08, 0.03, 0.08, 0, 0.2, 0.03);
    },
  },
  carrot: {
    c: 0xff9638,
    say: 'Flap flap!',
    act: 'spin',
    b: (g) => {
      blob(g, 0xff8a2b, 0.13, 0.28, 0.13, 0, -0.04, 0);
      leaf(g, 0x6fae58, 0.25, 4, 0.05);
    },
  },
  rice: {
    c: 0xffffff,
    say: 'Streeetchy!',
    act: 'long',
    b: (g) => {
      blob(g, 0xffffff, 0.23, 0.21, 0.13);
      blob(g, 0x2f3a34, 0.1, 0.1, 0.06, 0, -0.12, 0.09);
    },
  },
};
FOODS.treat = {
  c: 0xffc48a,
  say: 'We made this!',
  act: 'love',
  b: (g) => {
    blob(g, 0xe9a25c, 0.17, 0.14, 0.17, 0, -0.08, 0);
    blob(g, 0xffb3cf, 0.2, 0.12, 0.2, 0, 0.06, 0);
    blob(g, 0xe8344e, 0.07, 0.07, 0.07, 0, 0.18, 0);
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
  const h = new T.Mesh(new T.CylinderGeometry(0.16, 0.3, 0.16, 28), mat(0x7cc4f2, { roughness: 0.35 }));
  h.castShadow = true;
  shower.add(h);
  const p = blob(shower, 0xffffff, 0.07, 0.34, 0.07, 0.22, 0.3, 0);
  p.rotation.z = -0.7;
}
const soap = new T.Group();
blob(soap, 0xff9fb6, 0.3, 0.17, 0.16, 0, 0, 0, { roughness: 0.4 });
blob(soap, 0xffd3dd, 0.2, 0.09, 0.05, 0, 0.01, 0.13).castShadow = false;
const towel = new T.Mesh(new T.PlaneGeometry(1, 0.75, 14, 8), mat(0xffd76a, { side: T.DoubleSide }));
towel.castShadow = true;
S.add(shower, soap, towel);
const tex = (f) => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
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
const TX = {
  heart: tex((x) => {
    x.fillStyle = '#f04a68';
    x.beginPath();
    x.moveTo(32, 56);
    x.bezierCurveTo(-8, 28, 10, 4, 32, 20);
    x.bezierCurveTo(54, 4, 72, 28, 32, 56);
    x.fill();
  }),
  star: tex((x) => {
    x.lineJoin = 'round';
    x.lineWidth = 8;
    x.strokeStyle = x.fillStyle = '#ffc21f';
    starPath(x, 32, 34, 24);
    x.fill();
    x.stroke();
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
const bits = [];
const spark = (k, x, y, z, o = {}) => {
  const s = new T.Sprite(new T.SpriteMaterial({ map: TX[k], transparent: true }));
  s.position.set(x, y, z);
  s.scale.setScalar(o.s || 0.28);
  s.userData = { v: V(o.vx ?? rnd(-0.5, 0.5), o.vy ?? rnd(0.6, 1.3), 0), l: o.l || 1.3, g: o.g || 0 };
  S.add(s);
  bits.push(s);
};
const burst = (k, n = 10) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI;
    spark(k, sin(a) * 0.9, 1.2 + cos(a) * 0.8, 1, { vx: sin(a) * 1.6, vy: cos(a) * 1.4 + 0.7, g: 1 });
  }
};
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

export { jet, TX, burst, spark, FOODS, wishC, wishG, shower, soap, towel, drip, starPath, leaf, bits };
