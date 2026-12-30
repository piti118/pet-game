/* The sky and the light of the real time of day. The room, the places outside and the view from the window
   all follow it, a little every minute. */
import { hoursOf, pathAt, skiesAt } from '../daytime.js';
import { T, PI, lin, mix, sin } from './scene.js';

/* sky, hills and sun: what the window shows. beam: what falls in through it, glow: how strong that is.
   air and lamp: the light from everywhere and the one that casts shadows, with how strong they are.
   wall: what it does to walls and floors, out: to a meadow. */
const SKIES = {
  night: {
    sky: ['#2b2a63', '#6a5aa8'], hills: ['#4a4a8a', '#3d3c78'], sun: ['#ffc070'], beam: 0xa9b4ff, glow: 0.16,
    air: 0xd6d6ff, airy: 0.88, lamp: 0xffdfb4, bright: 1, wall: 0x9f9cd8, out: 0x8a93cf,
  },
  dawn: {
    sky: ['#8fc3ee', '#ffd0bd'], hills: ['#a9d79a', '#8cc78a'], sun: ['#ffe7a0'], beam: 0xffcfae, glow: 0.5,
    air: 0xffecea, airy: 0.96, lamp: 0xffdcc0, bright: 1, wall: 0xffe6dc, out: 0xfff2ee,
  },
  day: {
    sky: ['#7cc7f5', '#d9f2ff'], hills: ['#a4dc8c', '#86cb78'], sun: ['#fff0a0'], beam: 0xfff0c8, glow: 0.5,
    air: 0xffffff, airy: 1, lamp: 0xffeed6, bright: 1, wall: 0xffffff, out: 0xffffff,
  },
  sunset: {
    sky: ['#8f8fdc', '#ffbf9c'], hills: ['#a8b07c', '#7f9a74'], sun: ['#ffd080'], beam: 0xffa56e, glow: 0.62,
    air: 0xffe3d2, airy: 0.93, lamp: 0xffc48c, bright: 1.05, wall: 0xffdcc6, out: 0xfff0ea,
  },
}; // prettier-ignore
const COLORS = ['beam', 'air', 'lamp', 'wall', 'out'],
  AMOUNTS = ['glow', 'airy', 'bright'];

/** The light right now. Its colors stay the same objects, so they can be kept. `night` goes from 0 to 1. */
export const light = {
  night: 0,
  sky: new T.Color(),
  ...Object.fromEntries(COLORS.map((key) => [key, new T.Color()])),
};

const W = 256;
const canvas = document.createElement('canvas');
canvas.width = canvas.height = W;
/** The open sky over a meadow or a market. */
export const realSky = new T.CanvasTexture(document.createElement('canvas'));
realSky.image.width = 8;
realSky.image.height = W;
realSky.encoding = T.sRGBEncoding;
/** The view, painted on one small canvas that every window shares. */
export const viewTexture = new T.CanvasTexture(canvas);
viewTexture.encoding = T.sRGBEncoding;
const disc = (x, color, a, b, r) => {
  x.fillStyle = color;
  x.beginPath();
  x.arc(a, b, r, 0, 2 * PI);
  x.fill();
};
const cloud = (x, a, b, s) => {
  disc(x, '#fff', a - s, b + s * 0.2, s * 0.62);
  disc(x, '#fff', a, b - s * 0.15, s * 0.86);
  disc(x, '#fff', a + s, b + s * 0.2, s * 0.62);
  disc(x, '#fff', a, b + s * 0.3, s * 0.6);
};
const fill = (x, w, h, colors) => {
  const g = x.createLinearGradient(0, 0, 0, h * 0.85);
  colors.forEach((color, i) => g.addColorStop(i, color));
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
};
const paintView = (hours, { a, b, part }) => {
  const x = canvas.getContext('2d'),
    blend = (kind, i) =>
      `#${new T.Color(SKIES[a][kind][i]).lerp(new T.Color(SKIES[b][kind][i]), part).getHexString()}`,
    colors = [blend('sky', 0), blend('sky', 1)];
  fill(x, W, W, colors);
  fill(realSky.image.getContext('2d'), 8, W, colors);
  realSky.needsUpdate = true;
  x.globalAlpha = light.night;
  for (let i = 0; i < 26; i++) disc(x, '#fff3c4', (i * 89) % W, (i * 53) % 170, 1 + (i % 3) * 0.8);
  // The sun, and at night a full moon, come up on the left and go down behind the hills on the right.
  const { isDay, along } = pathAt(hours),
    [px, py] = [mix(38, W - 38, along), 206 - sin(along * PI) * 126];
  x.globalAlpha = 1;
  for (const [r, o] of [
    [54, '26'],
    [39, '40'],
  ])
    disc(x, `#fff6d0${o}`, px, py, r);
  disc(x, isDay ? blend('sun', 0) : '#fff6d6', px, py, 25);
  if (!isDay)
    for (const [i, j, r] of [
      [-8, -6, 6],
      [9, 2, 4.5],
      [-3, 11, 4],
    ])
      disc(x, '#ecdcae', px + i, py + j, r);
  x.globalAlpha = mix(0.85, 0.16, light.night);
  cloud(x, 62, 78, 19);
  cloud(x, 214, 116, 14);
  cloud(x, 196, 40, 10);
  x.globalAlpha = 1;
  for (const i of [0, 1]) {
    x.fillStyle = blend('hills', i);
    x.beginPath();
    x.moveTo(0, W);
    for (let q = 0; q <= W; q += 8) x.lineTo(q, 182 + i * 26 + sin(q / 40 + i * 2.3) * 15);
    x.lineTo(W, W);
    x.fill();
  }
  viewTexture.needsUpdate = true;
};

/* Walls, floors and skies that change color with the light: material to [its own color, 'wall', 'out' or 'sky']. */
const followers = new Map();
const color = (material, [own, kind]) => material.color.copy(own).multiply(light[kind]);
/** Let a surface follow the time of day. Ask again to give it another color of its own. */
export const underSky = (material, kind, own = 0xffffff) => {
  followers.set(material, [lin(own), kind]);
  color(material, followers.get(material));
};

let shown = -1;
/** Bring everything to the time it is. Returns whether a minute has passed since the last time. */
export const followTime = (date = new Date()) => {
  const minute = Math.floor(date / 6e4);
  if (minute === shown) return false;
  shown = minute;
  const hours = hoursOf(date),
    skies = skiesAt(hours),
    [a, b] = [SKIES[skies.a], SKIES[skies.b]];
  for (const key of COLORS) light[key].copy(lin(a[key])).lerp(lin(b[key]), skies.part);
  // The real sky already has its color: on a wall, take away what the light adds to it.
  light.sky.setRGB(1 / light.air.r, 1 / light.air.g, 1 / light.air.b);
  for (const key of AMOUNTS) light[key] = mix(a[key], b[key], skies.part);
  light.night = mix(+(skies.a === 'night'), +(skies.b === 'night'), skies.part);
  paintView(hours, skies);
  for (const [material, own] of followers) color(material, own);
  return true;
};
followTime();
