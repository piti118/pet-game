/* The face of the clock, painted on a canvas: the one on the wall at home, and the big one she can open.
   The short hand and the hours are pink, the long hand and the minutes are blue. */
import { handsOf } from '../daytime.js';

const HOUR = '#e0406a',
  MINUTE = '#2f78c8',
  INK = '#4a2030';
const TURN = 2 * Math.PI;
/** A point so far around the clock, from 0 to 1, and so far from the middle. */
const at = (around, far) => [Math.sin(around * TURN) * far, -Math.cos(around * TURN) * far];

const line = (x, color, wide, from, to) => {
  x.strokeStyle = color;
  x.lineWidth = wide;
  x.beginPath();
  x.moveTo(...from);
  x.lineTo(...to);
  x.stroke();
};
const numbers = (x, count, far, size, color, name) => {
  x.fillStyle = color;
  x.font = `900 ${size}px 'Zen Maru Gothic', 'Hiragino Maru Gothic ProN', sans-serif`;
  for (let i = 1; i <= count; i++) {
    const [a, b] = at(i / count, far);
    x.fillText(name(i), a, b + size * 0.04);
  }
};
const hand = (x, color, wide, around, long) => {
  const tip = at(around, long);
  line(x, '#ffffff', wide + 3, [0, 0], tip);
  line(x, color, wide, [0, 0], tip);
};

/** Until this is there, the numbers are painted in another letter. */
export const lettersReady = document.fonts.load("900 20px 'Zen Maru Gothic'", '1').catch(() => {});

/** `minutes` adds the numbers of the minutes, and colors the hour that the short hand is in. */
export const paintClock = (canvas, date, { minutes = false } = {}) => {
  const x = canvas.getContext('2d'),
    { hour, minute } = handsOf(date),
    rim = minutes ? 74 : 94; // where the hours end; the edge of the face is at 100
  x.setTransform(canvas.width / 200, 0, 0, canvas.height / 200, canvas.width / 2, canvas.height / 2);
  x.clearRect(-100, -100, 200, 200);
  x.lineCap = 'round';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillStyle = minutes ? '#e3f0ff' : '#fffdf8';
  x.beginPath();
  x.arc(0, 0, 100, 0, TURN);
  x.fill();
  if (minutes) {
    x.fillStyle = '#fffdf8';
    x.beginPath();
    x.arc(0, 0, rim, 0, TURN);
    x.fill();
    const passed = Math.floor(hour * 12) / 12;
    x.fillStyle = '#ffd9e3';
    x.beginPath();
    x.moveTo(0, 0);
    x.arc(0, 0, rim, (passed - 0.25) * TURN, (passed + 1 / 12 - 0.25) * TURN);
    x.fill();
    for (let i = 0; i < 60; i++)
      line(
        x,
        i % 5 ? '#8fb8e6' : MINUTE,
        i % 5 ? 0.9 : 2,
        at(i / 60, rim + 1),
        at(i / 60, rim + (i % 5 ? 4 : 6)),
      );
    numbers(x, 12, 89, 12.5, MINUTE, (i) => i * 5);
  }
  numbers(x, 12, minutes ? 60 : 74, minutes ? 21 : 33, minutes ? HOUR : INK, String);
  hand(x, HOUR, minutes ? 7.5 : 13, hour, minutes ? 38 : 42);
  hand(x, MINUTE, minutes ? 5 : 8, minute, minutes ? 72 : 80);
  x.fillStyle = INK;
  x.beginPath();
  x.arc(0, 0, minutes ? 6 : 9, 0, TURN);
  x.fill();
};
