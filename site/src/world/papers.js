/* Wallpapers and floors for the playroom, painted once into small pictures that repeat. */
import { T, PI, sin, cos, random } from './scene.js';
import { starPath } from './props.js';

const SIZE = 256;
const RAINBOW = ['#ff9fc0', '#ffc48a', '#ffe58a', '#a9e6b0', '#9fd4ff', '#cdb4ff'];

const disc = (x, color, cx, cy, r, ry = r) => {
  x.fillStyle = color;
  x.beginPath();
  x.ellipse(cx, cy, r, ry, 0, 0, 2 * PI);
  x.fill();
};
const heart = (x, color, cx, cy, s) => {
  x.fillStyle = color;
  x.beginPath();
  x.moveTo(cx, cy + s);
  x.bezierCurveTo(cx - s * 1.9, cy - s * 0.2, cx - s, cy - s * 1.4, cx, cy - s * 0.5);
  x.bezierCurveTo(cx + s, cy - s * 1.4, cx + s * 1.9, cy - s * 0.2, cx, cy + s);
  x.fill();
};
const star = (x, color, cx, cy, r) => {
  x.fillStyle = x.strokeStyle = color;
  x.lineJoin = 'round';
  x.lineWidth = r * 0.35;
  starPath(x, cx, cy, r);
  x.fill();
  x.stroke();
};
const puff = (x, color, cx, cy, s) => {
  for (const [dx, dy, r] of [
    [-1, 0.2, 0.6],
    [0, -0.2, 0.85],
    [1, 0.2, 0.6],
    [0, 0.35, 0.7],
  ])
    disc(x, color, cx + dx * s, cy + dy * s, r * s);
};
const fill = (x, color) => {
  x.fillStyle = color;
  x.fillRect(0, 0, SIZE, SIZE);
};
/* Two of the same shape on a diagonal make a pattern without seams. */
const pair = (draw) => {
  draw(64, 64, 0);
  draw(192, 192, 1);
};
/* Boards that run away from her, each with its own grain. */
const planks = (x, colors, gap) => {
  colors.forEach((c, i) => {
    const from = i * 64;
    x.save();
    x.beginPath();
    x.rect(from, 0, 64, SIZE);
    x.clip();
    fill(x, c);
    x.lineWidth = 1.6;
    for (let n = 0; n < 7; n++) {
      x.strokeStyle = n % 3 ? `${gap}30` : '#ffffff24';
      x.beginPath();
      const a = from + 5 + n * 9;
      // The same height at both ends, so that the picture repeats without a seam.
      for (let y = 0; y <= SIZE; y += 16) x.lineTo(a + sin((y / SIZE) * 2 * PI + n * 1.7 + i) * 1.4, y);
      x.stroke();
    }
    x.fillStyle = `${gap}aa`;
    x.fillRect(from, 0, 1.6, SIZE);
    x.fillRect(from, (i * 101) % SIZE, 64, 2);
    x.fillStyle = '#ffffff50';
    x.fillRect(from + 1.6, 0, 1.6, SIZE);
    x.fillRect(from, ((i * 101) % SIZE) + 2, 64, 1.6);
    x.restore();
  });
};
/* A tile with a light upper edge and a dark lower one. */
const tile = (x, color, a, b, s) => {
  x.fillStyle = color;
  x.beginPath();
  x.roundRect(a + 2, b + 2, s - 4, s - 4, 7);
  x.fill();
  const g = x.createLinearGradient(a, b, a + s, b + s);
  g.addColorStop(0, '#ffffffb0');
  g.addColorStop(0.4, '#ffffff00');
  g.addColorStop(1, '#5a9cc030');
  x.fillStyle = g;
  x.fill();
};
const checks = (x, a, b) => {
  fill(x, a);
  x.fillStyle = b;
  x.fillRect(0, 0, 128, 128);
  x.fillRect(128, 128, 128, 128);
};

const PAPER = {
  bath(x) {
    fill(x, '#b5dff2');
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) tile(x, (i * 3 + j) % 5 ? '#e3f5fd' : '#cdeaf9', i * 64, j * 64, 64);
  },
  kitchen(x) {
    fill(x, '#ffe3d2');
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) tile(x, (i + j) % 2 ? '#fffaf3' : '#ffe9dc', i * 64, j * 64, 64);
  },
  plain(x) {
    fill(x, '#ffbcc8');
    x.fillStyle = '#ffcad3';
    for (const at of [0, 128]) x.fillRect(at, 0, 64, SIZE);
    x.fillStyle = '#ffffff55';
    for (const at of [0, 64, 128, 192]) x.fillRect(at - 1, 0, 2, SIZE);
    // Tiny hearts and strawberries between the stripes.
    pair((a, b, i) => {
      heart(x, '#fff3f5', a - 32, b, 8);
      heart(x, '#ff9db0', a + 32, b + (i ? -64 : 64), 7);
    });
  },
  stars(x) {
    fill(x, '#5a4a9c');
    pair((a, b) => star(x, '#ffe9a0', a, b, 15));
    for (const [a, b] of [
      [190, 60],
      [120, 130],
      [60, 200],
    ])
      disc(x, '#cfc4ff', a, b, 5);
  },
  unicorn(x) {
    fill(x, '#eadcff');
    pair((a, b) => {
      RAINBOW.slice(0, 4).forEach((c, i) => {
        x.strokeStyle = c;
        x.lineWidth = 8;
        x.beginPath();
        x.arc(a, b + 16, 42 - i * 8, PI, 0);
        x.stroke();
      });
      puff(x, '#fff', a - 32, b + 20, 13);
      puff(x, '#fff', a + 32, b + 20, 13);
    });
    star(x, '#fff6c8', 192, 60, 11);
    star(x, '#fff6c8', 64, 188, 11);
  },
  dream(x) {
    fill(x, '#eadcff');
    pair((a, b, i) => {
      puff(x, i ? '#ffffffd0' : '#ffeaf6', a, b, 13);
      star(x, i ? '#fff3b8' : '#ffd0e6', a + 64, b + 6, 7);
    });
    for (let i = 0; i < 8; i++) disc(x, '#ffffff90', (i * 97 + 20) % SIZE, (i * 61 + 30) % SIZE, 2.2);
  },
  dots(x) {
    fill(x, '#c6f0df');
    pair((a, b) => disc(x, '#fff', a, b, 20));
    disc(x, '#ffc6d6', 192, 64, 20);
    disc(x, '#ffc6d6', 64, 192, 20);
  },
  gingham(x) {
    fill(x, '#fff8ec');
    x.fillStyle = '#ffd36b88';
    for (const at of [0, 128]) {
      x.fillRect(at, 0, 64, SIZE);
      x.fillRect(0, at, SIZE, 64);
    }
  },
  hearts(x) {
    fill(x, '#ffe3ea');
    pair((a, b) => heart(x, '#ff8fab', a, b, 22));
    heart(x, '#ffb9cb', 192, 64, 14);
    heart(x, '#ffb9cb', 64, 192, 14);
  },
  berries(x) {
    fill(x, '#fff4dc');
    pair((a, b) => {
      disc(x, '#f0506a', a - 9, b - 3, 16);
      disc(x, '#f0506a', a + 9, b - 3, 16);
      disc(x, '#f0506a', a, b + 12, 14);
      for (const s of [-1, 0, 1]) disc(x, '#6fae58', a + s * 10, b - 18, 8, 5);
      for (const [p, q] of [
        [-9, -2],
        [8, 0],
        [0, 12],
      ])
        disc(x, '#ffe2a8', a + p, b + q, 2.5);
    });
    disc(x, '#ffd0d8', 192, 64, 6);
    disc(x, '#ffd0d8', 64, 192, 6);
  },
  daisies(x) {
    fill(x, '#bfe0f7');
    pair((a, b, i) => {
      for (let k = 0; k < 7; k++)
        disc(x, i ? '#fff' : '#fff6fb', a + sin((k * 2 * PI) / 7) * 17, b + cos((k * 2 * PI) / 7) * 17, 11);
      disc(x, '#ffc94d', a, b, 11);
    });
  },
  clouds(x) {
    fill(x, '#a9d8f8');
    pair((a, b) => puff(x, '#fff', a, b, 24));
    puff(x, '#cfeaff', 192, 60, 13);
    puff(x, '#cfeaff', 64, 190, 13);
  },
  sea(x) {
    fill(x, '#7cc8ea');
    pair((a, b, i) => {
      x.fillStyle = i ? '#ffd36b' : '#ff9c8a';
      x.beginPath();
      x.moveTo(a + 14, b);
      x.lineTo(a + 34, b - 15);
      x.lineTo(a + 34, b + 15);
      x.fill();
      disc(x, i ? '#ffd36b' : '#ff9c8a', a, b, 22, 15);
      disc(x, '#3a1a26', a - 10, b - 3, 3);
    });
    for (const [a, b, r] of [
      [192, 50, 9],
      [212, 80, 5],
      [60, 190, 9],
      [44, 164, 5],
    ])
      disc(x, '#c8edfb', a, b, r);
  },
  rainbows(x) {
    RAINBOW.forEach((c, i) => {
      x.fillStyle = c;
      x.fillRect((i * SIZE) / 6, 0, SIZE / 6 + 1, SIZE);
    });
    x.fillStyle = '#ffffff55';
    x.fillRect(0, 0, SIZE, SIZE);
    pair((a, b) => star(x, '#fff', a, b, 15));
  },
};
const CARPET = {
  plain: (x) => fill(x, '#fff0d2'),
  wood: (x) => planks(x, ['#ecc08d', '#e3b17a', '#e8b984', '#deaa72'], '#b9824c'),
  oak: (x) => planks(x, ['#f8dcb4', '#f3d0a2', '#f6d7ac', '#efca98'], '#d3a26d'),
  lilac: (x) => planks(x, ['#a08fe0', '#9482d6', '#9a89db', '#8b79cd'], '#6d5bb4'),
  milk: (x) => planks(x, ['#fff4f8', '#fbe8f2', '#fdeff6', '#f7e2ee'], '#e3c3d8'),
  tiles(x) {
    fill(x, '#a9d8ee');
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) tile(x, (i + j) % 2 ? '#f4fbff' : '#d5eefa', i * 64, j * 64, 64);
  },
  checks: (x) => checks(x, '#fff5f7', '#ffc3d0'),
  grass(x) {
    fill(x, '#a8dc8c');
    for (let i = 0; i < 26; i++) {
      x.strokeStyle = i % 2 ? '#8fca74' : '#c0eaa6';
      x.lineWidth = 5;
      x.lineCap = 'round';
      const a = 14 + ((i * 71) % 228),
        b = 24 + ((i * 113) % 208);
      x.beginPath();
      x.moveTo(a - 5, b - 9);
      x.lineTo(a, b);
      x.lineTo(a + 5, b - 9);
      x.stroke();
    }
  },
  starry(x) {
    fill(x, '#b9a8ee');
    pair((a, b) => star(x, '#fff0a8', a, b, 20));
    disc(x, '#d6cbfa', 192, 64, 9);
    disc(x, '#d6cbfa', 64, 192, 9);
  },
  waves(x) {
    fill(x, '#8fd3f2');
    x.strokeStyle = '#c9ecfb';
    x.lineWidth = 9;
    for (const b of [36, 100, 164, 228]) {
      x.beginPath();
      for (let a = -8; a <= SIZE + 8; a += 8) x.lineTo(a, b + sin((a / 128) * 2 * PI) * 10);
      x.stroke();
    }
  },
  rainbow(x) {
    RAINBOW.forEach((c, i) => {
      x.fillStyle = c;
      x.fillRect(0, (i * SIZE) / 6, SIZE, SIZE / 6 + 1);
    });
  },
};
/* How the scenery of the other places is painted: they keep their own look. */
const OUTSIDE = {
  garden: ['#a8dcfb', '#e8f7ff'],
  sky: ['#cdb4ff', '#ffe0ee'],
  dusk: ['#a99af0', '#ffd6ea'],
  night: ['#231b4d', '#5b4a9a'],
  noon: ['#8fd0f7', '#eefaff'],
};

/* Painted at twice the size, then given a little grain so that a big wall doesn't look like plastic. */
const canvas = (draw) => {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE * 2;
  const x = c.getContext('2d');
  x.scale(2, 2);
  draw(x);
  const picture = x.getImageData(0, 0, c.width, c.height),
    { data } = picture;
  for (let i = 0; i < data.length; i += 4) {
    const n = (random() - 0.5) * 7;
    for (const j of [0, 1, 2]) data[i + j] += n;
  }
  x.putImageData(picture, 0, 0);
  return c;
};
const made = {};
const texture = (id, draw, across, down) => {
  if (made[id]) return made[id];
  const t = new T.CanvasTexture(canvas(draw));
  t.encoding = T.sRGBEncoding;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(across, down);
  t.anisotropy = 8;
  return (made[id] = t);
};
export const paperTexture = (key) => texture(`paper-${key}`, PAPER[key], 10, 8);
/* The boards at home are narrower than those of the playroom, where she looks from further away. */
const NARROW = ['oak', 'lilac', 'milk'];
export const carpetTexture = (key) => {
  const n = NARROW.includes(key) ? 11 : 7;
  return texture(`carpet-${key}`, CARPET[key], n, n);
};
export const skyTexture = (place) =>
  texture(
    `sky-${place}`,
    (x) => {
      const g = x.createLinearGradient(0, 0, 0, SIZE);
      OUTSIDE[place].forEach((c, i) => g.addColorStop(i, c));
      x.fillStyle = g;
      x.fillRect(0, 0, SIZE, SIZE);
    },
    1,
    1,
  );
/** A small picture of a wallpaper or floor, for the shop. */
const pictures = {};
export const swatch = (spot, key) =>
  (pictures[spot + key] =
    pictures[spot + key] || canvas((spot === 'paper' ? PAPER : CARPET)[key]).toDataURL('image/jpeg', 0.85));
