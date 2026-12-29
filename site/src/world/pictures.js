/* Drawings for the puzzles in puzzles/pictures.js. Nothing here needs reading. */
import { HOLE_BOARD, LONGEST } from '../puzzles/pictures.js';
import { IC } from './icons.js';

const PAINT = { red: '#e8344e', blue: '#3f8fe0', yellow: '#f5b800', green: '#4fa34a' };
const times = (n, make) => Array.from({ length: n }, (_, i) => make(i)).join('');
/* The berry icon without its own frame, to place in a larger drawing. */
const BERRY = IC.feed.replace(/^<svg[^>]*>|<\/svg>$/g, '');
const berry = (x, y, size, extra = '') =>
  `<g transform="translate(${x - size / 2} ${y - size / 2}) scale(${size / 32})" fill="#e8344e">${BERRY}${extra}</g>`;
const number = (x, y, n) =>
  `<circle cx="${x}" cy="${y + 2}" r="8" fill="#fff"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-size="13" font-weight="900" fill="#4a2030">${n}</text>`;
const svg = (wide, high, body, label) =>
  `<svg viewBox="0 0 ${wide} ${high}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${body}</svg>`;

/* Berries on 4 by 3 places, each a little off its place so they don't look like rows. */
const group = (spots, { size = 26, count = false } = {}) =>
  svg(
    136,
    104,
    spots
      .map((spot, i) => {
        const x = 20 + (spot % 4) * 32 + ((spot * 7) % 5) - 2;
        const y = 18 + Math.floor(spot / 4) * 34 + ((spot * 5) % 7) - 3;
        return berry(x, y, size) + (count ? number(x, y, i + 1) : '');
      })
      .join(''),
  );
/* Rows of five in frames of ten. Shows which are new, gone or still missing. */
const frames = (n, { places = 10, second = n, gone = 0, count = false } = {}) =>
  svg(
    170,
    Math.ceil(places / 10) * 74,
    times(places, (i) => {
      const x = 17 + (i % 5) * 34;
      const y = 17 + Math.floor(i / 5) * 34 + Math.floor(i / 10) * 6;
      const box = `<rect x="${x - 16}" y="${y - 16}" width="32" height="32" rx="7" fill="${i >= second && i < n ? '#cfe5fb' : '#fff'}" stroke="#e3c3b0" stroke-width="2"/>`;
      if (i >= n) return box + (count ? number(x, y, i - n + 1) : '');
      const out = i >= n - gone;
      const cross = `<path d="M${x - 12} ${y - 12}l24 24m0-24-24 24" stroke="#4a2030" stroke-width="4" stroke-linecap="round"/>`;
      return `${box}<g opacity="${out ? 0.45 : 1}">${berry(x, y, 26)}</g>${out ? cross : count ? number(x, y, i + 1) : ''}`;
    }),
  );
const sticks = (n, count) =>
  svg(
    300,
    104,
    times(Math.floor(n / 10), (i) => {
      const x = 12 + i * 22;
      return `${times(10, (j) => `<circle cx="${x}" cy="${9 + j * 8.5}" r="4.600" fill="#e8344e"/>`)}<rect x="${x - 7}" y="2" width="14" height="92" rx="7" fill="none" stroke="#b9793f" stroke-width="2"/>${count ? `<text x="${x}" y="103" text-anchor="middle" font-size="10" font-weight="900" fill="#4a2030">${(i + 1) * 10}</text>` : ''}`;
    }) + times(n % 10, (i) => berry(224 + (i % 3) * 28, 18 + Math.floor(i / 3) * 32, 24)),
  );

const points = (n, r, turn = 0) =>
  times(n, (i) => {
    const a = ((i + 0.5) / n) * Math.PI * 2 + (turn * Math.PI) / 180;
    return `${50 + Math.sin(a) * r},${50 + Math.cos(a) * r} `;
  });
const STAR = 'm50 8 12 27 30 3-22 20 6 30-26-15-26 15 6-30-22-20 30-3z';
const outline = (name, r) =>
  ({
    circle: `<circle cx="50" cy="50" r="${r}"/>`,
    triangle: `<polygon points="${points(3, r)}"/>`,
    square: `<polygon points="${points(4, r)}"/>`,
    rectangle: `<rect x="${50 - r}" y="${50 - r / 2.2}" width="${r * 2}" height="${r / 1.1}"/>`,
    pentagon: `<polygon points="${points(5, r)}"/>`,
    hexagon: `<polygon points="${points(6, r)}"/>`,
    star: `<path d="${STAR}" transform="translate(${50 - r} ${50 - r}) scale(${r / 50})"/>`,
  })[name];
const shape = ({ name, colour, turn = 0, big, size }) =>
  svg(
    100,
    100,
    `<g fill="${PAINT[colour] || '#fff'}" stroke="#4a2030" stroke-width="3" stroke-linejoin="round" transform="rotate(${turn} 50 50)">${outline(name, big || size === 'big' ? 44 : 25)}</g>`,
  );
const nameOf = (t) => [t.size || (t.big ? 'big' : 'small'), t.colour, t.name].join(' ');

const squares = (cells, wide, high, colour) =>
  cells
    .map(
      ([x, y]) =>
        `<rect x="${x * 24 + 2 + wide}" y="${y * 24 + 2 + high}" width="24" height="24" fill="${colour}" stroke="#4a2030" stroke-width="2"/>`,
    )
    .join('');
const piece = (cells, colour = '#7fb2f0') => {
  const [w, h] = [0, 1].map((i) => (Math.max(...cells.map((c) => c[i])) + 1) * 24);
  return svg(100, 100, squares(cells, (96 - w) / 2, (96 - h) / 2, colour));
};
const hole = (cells) => {
  const all = Array.from({ length: HOLE_BOARD * 4 }, (_, i) => [i % HOLE_BOARD, Math.floor(i / HOLE_BOARD)]);
  const isHole = ([x, y]) => cells.some((c) => c[0] === x && c[1] === y);
  return svg(
    HOLE_BOARD * 24 + 4,
    100,
    squares(
      all.filter((c) => !isHole(c)),
      0,
      0,
      '#ffd36b',
    ),
  );
};

/* What to look for, as a picture: the bigger or the smaller one is the red one. */
const cue = (one, other) => `<div class="scene cue">${svg(110, 40, one + other)}</div>`;
const heap = (x, n, on) =>
  times(
    n,
    (i) =>
      `<circle cx="${x + (i % 3) * 13}" cy="${12 + Math.floor(i / 3) * 14}" r="5.500" fill="${on ? '#e8344e' : '#d8c6cb'}"/>`,
  );
const bar = (y, long, on) =>
  `<rect x="10" y="${y}" width="${long}" height="11" rx="4" fill="${on ? '#e8344e' : '#d8c6cb'}"/>`;

const choices = (b, name, draw, label) =>
  `<div class="choices ${name}">${b.q.options.map((option, i) => `<button data-option="${i}" aria-pressed="${b.state === i}" class="${b.badCard === i ? 'bad' : ''}" aria-label="${label(option, i)}">${draw(option, i)}</button>`).join('')}</div>`;
const scene = (picture) => `<div class="scene">${picture}</div>`;
const nth = (_, i) => `Picture ${i + 1}`;

const HOWMANY = {
  see: ({ q, helped }) =>
    q.look === 'sticks'
      ? sticks(q.n, helped)
      : q.look === 'frame'
        ? frames(q.n, { places: 20, count: helped })
        : group(q.spots, { count: helped }),
  ten: ({ q, helped }) => frames(q.n, { count: helped }),
  both: ({ q, helped }) => frames(q.n, { second: q.part, count: helped }),
  away: ({ q, helped }) => frames(q.n, { gone: q.part, count: helped }),
};
/* `b` is the question on the board, see world/board.js. */
export const PICTURE_VIEW = {
  howmany: (b) =>
    b.q.rule === 'find'
      ? `<div class="scene">${b.q.n}</div>${choices(b, 'pictures', (spots) => group(spots, { count: b.helped }), nth)}`
      : scene(HOWMANY[b.q.rule](b)) + choices(b, '', String, String),
  most: (b) => {
    const more = b.q.rule === 'more';
    return (
      cue(heap(10, 6, more), heap(72, 2, !more)) +
      choices(
        b,
        `pictures ${b.q.options.length === 2 ? 'two' : ''}`,
        ({ spots, big }) =>
          group(spots, { size: big ? 32 : b.q.options.some((o) => o.big) ? 18 : 26, count: b.helped }),
        nth,
      )
    );
  },
  long: (b) => {
    const longest = b.q.rule === 'longest';
    return (
      cue(bar(4, 90, longest), bar(24, 36, !longest)) +
      choices(
        b,
        'ribbons',
        ({ from, length }, i) =>
          svg(
            LONGEST * 24 + 8,
            30,
            `<rect x="${4 + from * 24}" y="4" width="${length * 24}" height="22" rx="5" fill="${['#f58aa6', '#7fb2f0', '#8fd17a'][i]}"/>`,
          ),
        nth,
      )
    );
  },
  shape: (b) => {
    const { rule, target, options, answer } = b.q;
    // The corners to look for, as dots. A name is only said and written.
    const { name } = options[answer];
    const dots = { triangle: 3, square: 4, rectangle: 4, pentagon: 5, hexagon: 6 }[name];
    const head =
      rule === 'corners' ? `<div class="scene">${dots}</div>` : `<div class="scene">${target}</div>`;
    return head + choices(b, `pictures ${options.length === 4 ? 'four' : ''}`, shape, nameOf);
  },
  turn: (b) =>
    scene(b.q.rule === 'hole' ? hole(b.q.target) : piece(b.q.target, '#ffd36b')) +
    choices(b, 'pictures', (cells) => piece(cells), nth),
  odd: (b) => choices(b, 'pictures four bare', shape, nameOf),
  gather: ({ q, state, badCard }) => {
    const { colour, name, size } = q.want;
    // What to look for, in one picture: only what counts is filled in.
    const sample = shape({ colour, name: name || 'circle', size: size || 'big' });
    const cross =
      '<path d="M14 14l72 72m0-72-72 72" stroke="#e8344e" stroke-width="10" stroke-linecap="round"/>';
    const sign = q.rule === 'not' ? sample.replace('</svg>', `${cross}</svg>`) : sample;
    return `<div class="scene cue">${sign}</div><div class="choices things">${q.cards.map((card, i) => `<button data-card="${i}" aria-pressed="${state[i]}" class="${badCard === i ? 'bad' : ''}" aria-label="${nameOf(card)}">${shape(card)}</button>`).join('')}</div>`;
  },
};
