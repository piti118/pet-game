/* What is outside the window: the sky goes with the time of day where she is. */
import { T, PI, lin, sin } from './scene.js';

/* sky: top and bottom, light: what falls into the room, how strong it is, and the color of the hills. */
const HOURS = {
  night: { sky: ['#2b2a63', '#6a5aa8'], light: 0xa9b4ff, glow: 0.16, hills: ['#4a4a8a', '#3d3c78'] },
  dawn: { sky: ['#8fc3ee', '#ffd9c4'], light: 0xffd9b8, glow: 0.42, hills: ['#a9d79a', '#8cc78a'] },
  day: { sky: ['#7cc7f5', '#d9f2ff'], light: 0xfff0c8, glow: 0.5, hills: ['#a4dc8c', '#86cb78'] },
  sunset: { sky: ['#8f8fdc', '#ffb48c'], light: 0xffb98a, glow: 0.52, hills: ['#a8b07c', '#7f9a74'] },
};
export const hourOf = (date = new Date()) => {
  const h = date.getHours() + date.getMinutes() / 60;
  return h < 5.5 || h >= 19 ? 'night' : h < 8 ? 'dawn' : h < 16.5 ? 'day' : 'sunset';
};

const W = 256;
const canvas = document.createElement('canvas');
canvas.width = canvas.height = W;
/** The view, painted on one small canvas that every window shares. */
export const viewTexture = new T.CanvasTexture(canvas);
viewTexture.encoding = T.sRGBEncoding;
const disc = (x, color, a, b, r) => {
  x.fillStyle = color;
  x.beginPath();
  x.arc(a, b, r, 0, 2 * PI);
  x.fill();
};
const cloud = (x, color, a, b, s) => {
  disc(x, color, a - s, b + s * 0.2, s * 0.62);
  disc(x, color, a, b - s * 0.15, s * 0.86);
  disc(x, color, a + s, b + s * 0.2, s * 0.62);
  disc(x, color, a, b + s * 0.3, s * 0.6);
};
export const paintView = (hour) => {
  const { sky, light, glow, hills } = HOURS[hour],
    x = canvas.getContext('2d'),
    g = x.createLinearGradient(0, 0, 0, W * 0.85);
  sky.forEach((c, i) => g.addColorStop(i, c));
  x.fillStyle = g;
  x.fillRect(0, 0, W, W);
  if (hour === 'night') {
    for (let i = 0; i < 26; i++) disc(x, '#fff3c4', (i * 89) % W, (i * 53) % 170, 1 + (i % 3) * 0.8);
    disc(x, '#fff3c430', 176, 62, 40);
    disc(x, '#fff3c4', 176, 62, 25);
    disc(x, sky[0], 187, 54, 21);
  } else {
    const [a, b] = hour === 'day' ? [190, 54] : [176, 128];
    for (const [r, o] of [
      [56, '22'],
      [40, '44'],
    ])
      disc(x, `#fff6d0${o}`, a, b, r);
    disc(x, hour === 'sunset' ? '#ffe0a0' : '#fff0a8', a, b, 23);
    cloud(x, '#ffffffe8', 70, 74, 21);
    cloud(x, '#ffffffc0', 214, 104, 14);
    cloud(x, '#ffffffa0', 118, 38, 10);
  }
  hills.forEach((c, i) => {
    x.fillStyle = c;
    x.beginPath();
    x.moveTo(0, W);
    for (let a = 0; a <= W; a += 8) x.lineTo(a, 182 + i * 26 + sin(a / 40 + i * 2.3) * 15);
    x.lineTo(W, W);
    x.fill();
  });
  viewTexture.needsUpdate = true;
  return { light: lin(light), glow };
};
