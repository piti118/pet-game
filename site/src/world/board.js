/* The puzzle board under the pet: draws a question, lets her tap or drag, and gives help.
   What is right or wrong is decided in puzzles/. Nothing here knows about coins or saves. */
import { $ } from '../dom.js';
import { MOST_BLOCKS, RULER, TICKS, clueFits, clueText, hopsReach, neighbours } from '../puzzles/boards.js';
import { erased, typed } from '../puzzles/cross.js';
import { askHelp, freshTurn, miss } from '../puzzles/help.js';
import { play, usesTiles } from '../puzzles/index.js';
import { goodParts, showSteps } from '../puzzles/show.js';
import { broken } from '../puzzles/tiles.js';
import { ICON } from '../art.js';
import { PICTURE_VIEW } from './pictures.js';
import { Guide } from './guide.js';
import { pop, tone } from './sound.js';

/* b: the question on screen. turn: her tries and help for this torch. on: what the game wants to hear about. */
let b = null;
let turn = freshTurn();
let on = {};
let faces = () => '';
const PICTURE = { berry: ICON.berry, cookie: ICON.cookies, star: ICON.star, drop: ICON.drop };
const BULB = ICON.bulb;
const minus = (text) => String(text).replaceAll('-', '−');
const times = (n, make) => Array.from({ length: n }, (_, i) => make(i)).join('');

/* In an example, `b.light` is the step she is watching: what it lights up, and what is already right. */
const isLit = (what, value) => (b.light?.[what] === value ? 'lit' : '');
const partClass = (part) => {
  if (b.bad.includes(part)) return 'bad';
  if (b.good.includes(part)) return 'good';
  return b.light?.parts?.includes(part) ? 'lit' : '';
};

/* ---------- Tiles ---------- */
const labelOf = (kind, t) => {
  if (kind === 'lineup') return `<img src="${faces(t.v)}" alt="">`;
  return PICTURE[t.t] || minus(t.t);
};
const nameFor = (kind, t) => (kind === 'lineup' ? `Friend ${t.v + 1}` : t.t);
const tileHtml = (i, slot = null) => {
  const { q } = b;
  const t = q.tiles[i];
  const note = b.light?.notes?.[i];
  return `<button class="tile ${b.fresh === i ? 'new' : ''} ${isLit('tile', i)}" data-tile="${i}" ${slot === null ? '' : `data-from="${slot}"`} aria-label="${nameFor(q.kind, t)}">${labelOf(q.kind, t)}${note === undefined ? '' : `<em>${note}</em>`}</button>`;
};
const cell = (i) => {
  const c = b.q.cells[i];
  const bad = b.bad.some((p) => p.cells.includes(i)) ? 'bad' : b.light?.cells?.includes(i) ? 'lit' : '';
  if (c.slot === undefined) return `<b class="cell ${bad}">${PICTURE[c.t] || minus(c.t)}</b>`;
  const at = b.state[c.slot];
  return `<span class="slot ${bad}" data-slot="${c.slot}" role="group" aria-label="Place ${c.slot + 1}">${at === null ? '' : tileHtml(at, c.slot)}</span>`;
};
const TILE_VIEW = {
  grid: ({ size, parts }) =>
    `<div class="sumgrid" style="--n:${size + 1}">${times(size, (r) => times(size, (c) => cell(r * size + c)) + `<i class="total ${partClass(parts[r])}">${parts[r].total}</i>`)}${times(size, (c) => `<i class="total ${partClass(parts[size + c])}">${parts[size + c].total}</i>`)}</div>`,
  tower: ({ rows }) => {
    let at = 0;
    return `<div class="tower">${times(rows, (r) => `<div>${times(r + 1, () => cell(at++))}</div>`)}</div>`;
  },
  corners: ({ cells, parts, op }) => {
    const at =
      cells.length === 3
        ? [
            [50, 14],
            [86, 84],
            [14, 84],
          ]
        : [
            [16, 16],
            [84, 16],
            [84, 84],
            [16, 84],
          ];
    const place = ([x, y]) => `left:${x}%;top:${y}%`;
    const half = (i) => {
      const [p, r] = [at[i], at[(i + 1) % at.length]];
      return [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2];
    };
    return `<div class="corners"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${at.map((p) => p.join(' ')).join('L')}Z"/></svg>${cells.map((_, i) => `<div style="${place(at[i])}">${cell(i)}</div>`).join('')}${parts.map((p, i) => `<div style="${place(half(i))}"><i class="total ${partClass(p)}">${op === 'take' ? '↔ ' : ''}${p.total}</i></div>`).join('')}</div>`;
  },
  equation: ({ tokens }) =>
    `<div class="sentence">${tokens
      .map((t) =>
        t.op
          ? `<i>${minus(t.op)}</i>`
          : t.cells
            ? `<span class="digits">${t.cells.map(cell).join('')}</span>`
            : `<b class="cell">${t.n}</b>`,
      )
      .join('')}</div>`,
  pattern: ({ cells }) =>
    `<div class="sentence train ${cells.length > 7 ? 'long' : ''}">${cells.map((_, i) => cell(i)).join('')}</div>`,
  order: ({ cells, to, down }) =>
    `<div class="row">${to === null ? '' : `<b class="flag">${to}</b>`}${cells.map((_, i) => (i ? `<i class="then">${to === null ? (down ? '&gt;' : '&lt;') : '·'}</i>` : '') + cell(i)).join('')}</div>`,
  secret: ({ cells, names, parts }) =>
    `<div class="lines">${parts.map((p) => `<div class="${partClass(p)}">${p.cells.map((c, i) => (i ? `<i>${p.signs?.[i] < 0 ? '−' : '+'}</i>` : '') + PICTURE[names[c]]).join('')}<i>=</i><b>${p.total}</b></div>`).join('')}</div><div class="row">${cells.map((_, i) => `<span class="named">${PICTURE[names[i]]}<i>=</i>${cell(i)}</span>`).join('')}</div>`,
  lineup: ({ cells, parts }) => {
    const face = (k) => `<img src="${faces(k)}" alt="Friend ${k + 1}">`;
    const says = {
      first: (p) => `${face(p.a)} is first`,
      last: (p) => `${face(p.a)} is last`,
      left: (p) => `${face(p.a)} is somewhere before ${face(p.b)}`,
      next: (p) => `${face(p.a)} is next to ${face(p.b)}`,
      apart: (p) => `${face(p.a)} is not next to ${face(p.b)}`,
    };
    return `<div class="clues">${parts.map((p) => `<p class="${partClass(p)}">${says[p.rule](p)}</p>`).join('')}</div><div class="row queue"><i>1st</i>${cells.map((_, i) => cell(i)).join('')}</div>`;
  },
};
const drawTiles = () => {
  const { q, state } = b;
  const small = !q.pictures && q.tiles.some((t) => t.t.length > 4) ? 'words' : '';
  const free = q.tiles
    .map((_, i) => (state.includes(i) ? '<span class="gone"></span>' : tileHtml(i)))
    .join('');
  return `<div class="is-${q.kind} ${small}">${TILE_VIEW[q.kind](q)}<div class="tray2" data-tray>${free}</div></div>`;
};
/** Put a tile in a place. What lay there goes back, or swaps when the tile came from another place. */
const place = (tile, slot) => {
  const at = [...b.state];
  const from = at.indexOf(tile);
  const there = at[slot];
  if (from >= 0) at[from] = there;
  at[slot] = tile;
  change(at, tile);
};
const takeOut = (slot) => change(b.state.map((t, i) => (i === slot ? null : t)));

/* ---------- Boards of their own ---------- */
const cards = (mark) =>
  `<div class="cards">${b.q.cards.map((n, i) => `<button data-card="${i}" aria-pressed="${b.state[i]}" class="${mark} ${b.badCard === i ? 'bad' : ''} ${isLit('card', i)}">${n}</button>`).join('')}</div>`;

const PIECE = ['hundred', 'ten', 'one'];
/* Room on the line for every stop, with a little to spare. */
const lineFor = (q, way) => {
  let at = q.start;
  const stops = [q.start, ...way.map((h) => (at += h))];
  const all = [...stops, q.target];
  const low = Math.min(...all);
  const high = Math.max(...all);
  const room = Math.max(4, (high - low) * 0.12);
  return { stops, x: (n) => 20 + ((n - low + room) / (high - low + 2 * room)) * 300 };
};
const hand = (angle, length, width, colour) =>
  `<line x1="100" y1="100" x2="${100 + Math.sin(angle) * length}" y2="${100 - Math.cos(angle) * length}" stroke="${colour}" stroke-width="${width}" stroke-linecap="round"/>`;
const SLIDE = {
  ribbon: { count: RULER, left: 16, gap: 20.5, grip: 50 },
  spot: { count: TICKS, left: 20, gap: 15, grip: 40 },
};
const slideX = (kind, n) => SLIDE[kind].left + n * SLIDE[kind].gap;
const fromSvg = (el, x, y) => {
  const r = el.getBoundingClientRect();
  const view = el.viewBox.baseVal;
  return [r.left + (x / view.width) * r.width, r.top + (y / view.height) * r.height];
};
/* Two rows of keys, with the one that takes a digit back at the end. */
const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
const ERASE =
  '<svg viewBox="0 0 40 30" aria-hidden="true"><path d="M13 3h22a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H13L2 15z"/><path d="m18 10 10 10m0-10L18 20"/></svg>';
const numberKeys = () =>
  `<div class="keys">${KEYS.map((n) => `<button data-digit="${n}">${n}</button>`).join('')}<button data-erase aria-label="Take a digit back">${ERASE}</button></div>`;
const box = (i) => {
  const { slot } = b.q.cells[i];
  if (slot === undefined) return cell(i);
  const n = b.state[slot];
  const bad = b.bad.some((p) => p.cells.includes(i)) ? 'bad' : b.light?.cells?.includes(i) ? 'lit' : '';
  return `<button class="box ${bad}" data-box="${slot}" aria-pressed="${(b.light?.box ?? b.box) === slot}" aria-label="Box ${slot + 1}, ${n ?? 'empty'}">${n ?? ''}</button>`;
};
/* The desk of a story: bags she can push together, and a pencil. All of it is scratch work and never judged. */
const freshDesk = () => ({ moved: {}, ink: [], pencil: false });
const inkLine = (points) => `<polyline points="${points.map((p) => p.join(',')).join(' ')}"/>`;
const bagHtml = (n, i) => {
  const [x, y] = b.desk.moved[i] || [0, 0];
  const lit = b.light?.bags?.includes(i) ? 'lit' : '';
  const colour = b.q.rule === 'ways' ? ['red', 'blue'][i] : '';
  return `<span class="bag ${lit} ${colour}" data-bag="${i}" style="translate:${x}px ${y}px">${n}${b.q.rule === 'small' ? '' : ICON[b.q.picture]}</span>`;
};
const nudge = (label) =>
  `<div class="nudge"><button data-by="-1" aria-label="${label[0]}">−</button><button data-by="1" aria-label="${label[1]}">+</button></div>`;

const VIEW = {
  ...PICTURE_VIEW,
  // Numbers stand on every other place, with the signs between them.
  cross: () =>
    `<div class="crossing">${times(25, (i) => {
      const [x, y] = [i % 5, Math.floor(i / 5)];
      if (x % 2 && y % 2) return '<i class="stone"></i>';
      if (x % 2 || y % 2) return `<i>${Math.max(x % 2 ? x : 0, y % 2 ? y : 0) === 1 ? '+' : '='}</i>`;
      return box((y / 2) * 3 + x / 2);
    })}</div>${numberKeys()}`,
  story: ({ q, state, desk, light }) =>
    `<div class="story"><p class="${b.demo ? '' : voice() ? 'two' : 'one'}">${q.lines.join(' ')} <b>${q.ask}</b></p><div class="desk ${desk.pencil ? 'pencil' : ''}" data-desk>${q.bags.map(bagHtml).join('')}<svg aria-hidden="true">${desk.ink.map(inkLine).join('')}</svg></div><div class="reply"><button data-pencil aria-pressed="${desk.pencil}" aria-label="Pencil">${ICON.write}</button><button class="box ${b.rung ? 'bad' : ''}" data-box="0" aria-pressed="${light?.box === 0 || b.box === 0}" aria-label="Your answer, ${state[0] ?? 'empty'}">${state[0] ?? '?'}</button><button data-wipe aria-label="Clean the desk" ${desk.ink.length || Object.keys(desk.moved).length ? '' : 'disabled'}>${ICON.help}</button></div></div>${numberKeys()}`,
  basket: ({ q, state }) =>
    `<div class="sumline"><b>${q.total}</b> = ${
      q.cards
        .filter((_, i) => state[i])
        .map((n) => `<span>${n}</span>`)
        .join(' + ') || '<em>?</em>'
    }</div>${cards('pick1')}`,
  mystery: ({ q }) =>
    `<div class="clues">${q.clues.map((c) => `<p class="${b.badCard !== null && !clueFits(c, q.cards[b.badCard]) ? 'bad' : ''} ${isLit('clue', c)}">${clueText(c)}</p>`).join('')}</div>${cards('cross')}`,
  path: ({ q, state }) => {
    const middle = (i) => `${(i % q.size) * 60 + 30},${Math.floor(i / q.size) * 60 + 30}`;
    const inside = (i) => {
      const thing =
        i === q.end
          ? ICON.home
          : q.berries?.includes(i)
            ? ICON.berry
            : q.puddles?.includes(i)
              ? ICON.drop
              : '';
      const paw = i === q.start ? ICON['red-paw'] : '';
      return q.cells ? `${paw || (i === q.end ? ICON.home : '')}<b>${q.cells[i]}</b>` : paw || thing;
    };
    const kindOf = (i) =>
      [
        state.includes(i) && 'on',
        i === state.at(-1) && 'head',
        q.puddles?.includes(i) && 'wet',
        (i === q.start || i === q.end) && 'door',
      ]
        .filter(Boolean)
        .join(' ');
    const count =
      q.rule === 'visit'
        ? `<div class="sumline">Steps: <b>${state.length - 1}</b> of ${q.steps}</div>`
        : q.rule === 'sum'
          ? `<div class="sumline"><b>${q.total}</b> = ${state.map((i) => q.cells[i]).join(' + ')}</div>`
          : '';
    return `${count}<div class="walk" style="--n:${q.size}" data-walk>${times(q.size * q.size, (i) => `<button data-cell="${i}" class="${kindOf(i)}" aria-label="Square ${i + 1}${q.cells ? ', ' + q.cells[i] : ''}">${inside(i)}</button>`)}<svg viewBox="0 0 ${q.size * 60} ${q.size * 60}" aria-hidden="true"><polyline points="${state.map(middle).join(' ')}"/></svg></div>`;
  },
  blocks: ({ q, state }) => {
    const from = 3 - q.places;
    const used = state.reduce((x, y) => x + y, 0);
    return `<div class="sumline"><b>${q.total}</b>${q.count ? `<span>${used} of ${q.count} blocks</span>` : ''}</div><div class="blocks">${PIECE.map((name, i) => (i < from ? '' : `<div><div class="heap ${name}">${times(state[i], () => '<i></i>')}</div><div class="nudge"><button data-block="${i}:-1" aria-label="One ${name} less" ${state[i] ? '' : 'disabled'}>−</button><em>${[100, 10, 1][i]}</em><button data-block="${i}:1" aria-label="One ${name} more" ${state[i] < MOST_BLOCKS[i] ? '' : 'disabled'}>+</button></div></div>`)).join('')}</div>`;
  },
  hops: ({ q, state }) => {
    const { stops, x } = lineFor(q, state);
    const now = stops.at(-1);
    const arcs = state.map((h, i) => {
      const [from, to] = [x(stops[i]), x(stops[i + 1])];
      const high = 72 - Math.min(48, 14 + Math.abs(to - from) * 0.4);
      return `<path d="M${from} 74Q${(from + to) / 2} ${high - 16} ${to} 74" class="${h < 0 ? 'back' : ''}"/>`;
    });
    // Labels sit on two rows, so a flag close by stays readable.
    const mark = (n, y, name) =>
      `<g class="${name}"><path d="M${x(n)} 68v12"/><text x="${x(n)}" y="${y}">${n}</text></g>`;
    return `<svg class="line" viewBox="0 0 340 118" role="img" aria-label="At ${now}, going to ${q.target}"><path class="base" d="M6 74h328"/>${arcs.join('')}${mark(q.target, 112, 'goal')}${now === q.target ? '' : mark(now, 94, 'now')}<circle cx="${x(now)}" cy="74" r="7"/></svg><div class="left">${times(q.most, (i) => `<i class="${i < state.length ? 'used' : ''}">${ICON['red-paw']}</i>`)}</div><div class="hops">${[1, -1].map((sign) => `<div>${q.sizes.map((h) => `<button data-hop="${h * sign}" ${state.length >= q.most || now + h * sign < 0 ? 'disabled' : ''}>${sign > 0 ? '+' : '−'}${h}</button>`).join('')}</div>`).join('')}<button data-undo ${state.length ? '' : 'disabled'}>Take back</button></div>`;
  },
  clock: ({ q, state }) => {
    const turn = Math.PI * 2;
    return `<div class="clock"><svg viewBox="0 0 200 200" data-clock role="img" aria-label="Clock"><circle cx="100" cy="100" r="95"/>${times(
      60,
      (i) => {
        const a = (i / 60) * turn;
        const inner = i % 5 ? 90 : 86;
        return `<path d="M${100 + Math.sin(a) * inner} ${100 - Math.cos(a) * inner}L${100 + Math.sin(a) * 94} ${100 - Math.cos(a) * 94}"/>`;
      },
    )}${times(12, (i) => `<text x="${100 + Math.sin(((i + 1) / 12) * turn) * 72}" y="${107 - Math.cos(((i + 1) / 12) * turn) * 72}">${i + 1}</text>`)}${hand((state / 720) * turn, 42, 11, '#d9263f')}${hand(((state % 60) / 60) * turn, 68, 7, '#2b5fa8')}<circle class="pin" cx="100" cy="100" r="7"/></svg><div class="nudge tall"><button data-turn="60" class="hour">+1 hour</button><button data-turn="${q.snap}" class="minute">+${q.snap} min</button><button data-turn="${-q.snap}" class="minute">−${q.snap} min</button></div></div>`;
  },
  ribbon: ({ q, state }) => {
    const x = (n) => slideX('ribbon', n);
    const other = q.other
      ? `<rect x="${x(q.other.from)}" y="8" width="${x(q.other.length) - x(0)}" height="22" rx="5" fill="#f58aa6"/>`
      : '';
    return `<svg class="line drag" viewBox="0 0 340 118" data-slide role="img" aria-label="Ribbon from ${q.from} to ${state} on the ruler">${other}<rect x="${x(q.from)}" y="38" width="${Math.max(3, x(state) - x(q.from))}" height="24" rx="5" fill="#7fb2f0"/><circle class="grip" cx="${x(state)}" cy="50" r="13"/><rect class="ruler" x="4" y="72" width="332" height="40" rx="6"/>${times(RULER + 1, (i) => `<path d="M${x(i)} 72v12"/><text x="${x(i)}" y="103">${i}</text>`)}</svg>${nudge(['Shorter', 'Longer'])}`;
  },
  spot: ({ q, state }) => {
    const x = (n) => slideX('spot', n);
    const label = (i) => `<text x="${x(i)}" y="110">${q.start + i * q.unit}</text>`;
    const ends = (b.clue || b.demo) && q.between ? q.between.map((n) => (n - q.start) / q.unit) : [];
    return `<svg class="line drag" viewBox="0 0 340 118" data-slide role="img" aria-label="Marker on step ${state} of ${TICKS}"><path class="base" d="M8 78h324"/>${times(TICKS + 1, (i) => `<path d="M${x(i)} ${i % 10 ? (i % 5 ? 72 : 68) : 62}V${i % 10 ? (i % 5 ? 84 : 88) : 94}"/>`)}${[0, 10, 20].map(label).join('')}${ends.map((i) => `<circle class="end" cx="${x(i)}" cy="78" r="7"/>`).join('')}<path class="pointer" d="M${x(state)} 74l-15-26a17 17 0 1 1 30 0z"/><circle cx="${x(state)}" cy="38" r="6" fill="#fff"/></svg>${nudge(['Back', 'On'])}`;
  },
};

/* ---------- Reading out loud ----------
   Only with a voice that is on the phone itself: others would send the words to a server. */
const voice = () =>
  window.speechSynthesis?.getVoices().find((v) => v.localService && v.lang.toLowerCase().startsWith('en'));
const readOut = (text) => {
  const words = new SpeechSynthesisUtterance(text.replaceAll(' - ', ' minus '));
  words.voice = voice();
  words.lang = words.voice.lang;
  words.rate = 0.9;
  speechSynthesis.cancel();
  speechSynthesis.speak(words);
};
/* In lands for a child who can't read yet, everything on the board is said out loud too. */
const tellHer = (text, more = '') => {
  on.say(minus(text));
  if (on.aloud() && voice()) readOut(`${text} ${more}`);
};
/* An iPhone only speaks by itself after it has spoken once at a tap. */
window.addEventListener('click', () => voice() && speechSynthesis.speak(new SpeechSynthesisUtterance('')), {
  once: true,
});
const SPEAKER = ICON.sound;

/* ---------- Drawing ---------- */
const draw = () => {
  const { q, state, lock, demo } = b;
  $('order').innerHTML = demo
    ? `<p class="how">${minus(play.how(q))}${b.steps.some((step) => step.say) ? `<b class="step">${minus(b.light?.say || '')}</b>` : ''}</p>`
    : `${voice() ? `<button id="read" aria-label="Read it to me">${SPEAKER}</button>` : ''}<button id="tell" aria-label="Show me how">?</button>`;
  $('math').classList.toggle('reading', q.kind === 'story');
  $('work').innerHTML = usesTiles(q.kind) ? drawTiles() : VIEW[q.kind](b);
  $('acts').innerHTML = demo
    ? `<button id="again" ${lock ? 'disabled' : ''}>Watch again</button><button id="serve">My turn!</button>`
    : `<button id="hint" ${lock || turn.tryFirst ? 'disabled' : ''}>${BULB}${turn.tryFirst ? 'You try' : 'Help'}</button><button id="serve" ${lock || b.rung || !play.ready(q, state) ? 'disabled' : ''}>${ICON.bell}Ding!</button>`;
  $('math').classList.toggle('demo', demo);
  on.drawn();
  b.fresh = null;
};
const change = (state, fresh = null) => {
  b.state = state;
  b.fresh = fresh;
  b.rung = false;
  b.bad = [];
  b.badCard = null;
  tone(440, 0.12, 0.1, 'triangle', 560);
  draw();
};

/* ---------- Help, checking and the worked example ---------- */
const showWrong = () => {
  const { q, state } = b;
  if (q.parts) b.bad = broken(q, state);
  if (q.options) b.badCard = state;
  // Only what she tapped by mistake. What she missed is for her to find.
  if (q.kind === 'mystery' || q.kind === 'gather') b.badCard = state.findIndex((x, i) => x && !q.answer[i]);
};
const begin = (q, { steps = null, state = play.start(q), marks = [], desk = freshDesk() } = {}) => {
  Guide.hide();
  b = {
    q,
    steps, // an example, played by itself
    demo: !!steps,
    state,
    marks,
    desk, // where she pushed things, and what she drew
    bad: [],
    good: [],
    light: null,
    badCard: null,
    fresh: null,
    clue: false,
    box: null, // the box she types in, and whether the next digit starts a new number there
    over: false,
    rung: false, // this answer was wrong: change it before ringing again
    lock: !!steps,
  };
  tellHer(play.ask(q), steps ? play.how(q) : '');
  draw();
};
/* Seconds: to look at a step, and for the hand to get there. The small steps in a row go quicker. */
const LOOK = 1.6;
const QUICK_LOOK = 0.35;
const WALK = 0.5;
const QUICK_WALK = 0.2;
const CARRY = 0.55;
const onBoard = (selector) => document.querySelector(`#work ${selector}`);
/* Where the hand goes for a step. Clocks and lines are drawings, so there it is a place inside them. */
const placeOf = ({ touch, state }) => {
  const { kind } = b.q;
  if (touch.slide !== undefined)
    return fromSvg(onBoard('[data-slide]'), slideX(kind, touch.slide), SLIDE[kind].grip);
  if (touch.clock) {
    const [part, length] = touch.clock === 'hour' ? [state / 720, 42] : [(state % 60) / 60, 68];
    const angle = part * Math.PI * 2;
    return fromSvg(onBoard('[data-clock]'), 100 + Math.sin(angle) * length, 100 - Math.cos(angle) * length);
  }
  const [what] = Object.keys(touch);
  return onBoard(`[data-${what}="${touch[what]}"]`);
};
const handTo = (step, then) => {
  Guide.drop();
  if (!step.touch) return then();
  if (!Guide.moves()) return on.after(QUICK_WALK, then);
  const seconds = step.quick ? QUICK_WALK : WALK;
  Guide.goTo(placeOf(step), seconds);
  const mine = b;
  on.after(seconds, () => {
    if (b !== mine) return;
    const { tile, slot } = step.touch;
    if (tile === undefined) return then();
    Guide.carry(onBoard(`.tray2 [data-tile="${tile}"]`), onBoard(`[data-slot="${slot}"]`), CARRY);
    on.after(CARRY, then);
  });
};
/* The game solves one like it, a step at a time, then hands over. */
const showHow = (sample, after) => {
  const steps = showSteps(sample);
  begin(sample, { steps });
  const mine = b;
  mine.next = after;
  const show = (i) => {
    if (b !== mine) return;
    const step = steps[i];
    if (!step) {
      Guide.hide();
      b.light = { say: steps.at(-1).say }; // the last words stay up
      b.lock = false;
      draw();
      return;
    }
    // The words come first, unless the hand is about to answer the question that is up.
    if (step.touch && !step.quick && (steps[i - 1]?.touch || !i)) {
      b.light = step;
      draw();
    }
    handTo(step, () => {
      if (b !== mine) return;
      Guide.drop();
      b.light = step;
      if (step.state !== undefined) {
        b.good = goodParts(sample, step.state);
        change(step.state);
      } else draw();
      on.after(step.quick ? QUICK_LOOK : LOOK, () => show(i + 1));
    });
  };
  on.after(LOOK, () => show(0));
};
/* An example with other numbers. Her own work waits for her. */
const example = () => {
  const { q, state, marks, desk } = b;
  showHow(on.another(q), () => begin(q, { state, marks, desk }));
};
const goOn = ({ next, example: show }) => {
  if (next === 'same') {
    b.lock = false;
    if (show) example();
    else draw();
    return;
  }
  const { q, showFirst } = next === 'easier' ? on.easier() : { q: on.another(b.q) };
  if (show || showFirst) showHow(on.another(q), () => begin(q));
  else begin(q);
};
const check = () => {
  const { q, state } = b;
  tone(1568, 0.7, 0.1);
  b.lock = true;
  if (play.right(q, state)) {
    draw();
    on.right(turn.missed);
    return;
  }
  const then = miss(turn, q);
  on.wrong();
  tellHer(play.tell(q, state));
  b.rung = true;
  showWrong();
  draw();
  const mine = b;
  // Time to look at what was wrong before going on.
  on.after(then.next === 'same' && !then.example ? 0.8 : 2.6, () => {
    if (b === mine) goOn(then);
  });
};
const help = () => {
  if (askHelp(turn, !on.aloud() || !!voice()) === 'example') return example();
  b.clue = true;
  tellHer(play.how(b.q));
  draw();
};

export const Board = {
  /** `api`: say, after, aloud(), drawn(), right(missed), wrong(), shown(), and for new questions another(q) and
      easier(). `face(k)`: a picture of friend k. */
  setUp(api, face) {
    on = api;
    faces = face;
  },
  /** Ask a question, for a new torch. With a sample, that one is played out first. */
  ask(q, sample = null) {
    turn = freshTurn();
    if (sample) showHow(sample, () => begin(q));
    else begin(q);
  },
  close() {
    b = null;
    Guide.hide();
    window.speechSynthesis?.cancel();
    $('math').classList.remove('puzzle', 'demo');
  },
  /** What the browser tests may look at. */
  peek: () => b,
};

/* ---------- Taps ---------- */
const slideBy = (by) => {
  const low = b.q.kind === 'ribbon' ? b.q.from : 0;
  change(Math.max(low, Math.min(SLIDE[b.q.kind].count, b.state + by)));
};
const walkTo = (i) => {
  const { q, state } = b;
  const at = state.indexOf(i);
  if (at >= 0) {
    if (at < state.length - 1) change(state.slice(0, at + 1));
  } else if (neighbours(q.size, state.at(-1), i) && !q.puddles?.includes(i) && state.at(-1) !== q.end)
    change([...state, i]);
};
const pickBox = (slot) => {
  b.box = slot;
  b.over = true;
  pop();
  draw();
};
const typeDigit = (digit) => {
  const slot = b.box ?? b.state.indexOf(null);
  if (slot < 0) return;
  const n = typed(b.state[slot], digit, b.over);
  b.box = slot;
  b.over = false;
  change(b.state.map((old, i) => (i === slot ? n : old)));
};
const eraseDigit = () => {
  if (b.box === null) return;
  b.over = false;
  change(b.state.map((n, i) => (i === b.box ? erased(n) : n)));
};
const usePencil = (pencil) => {
  b.desk.pencil = pencil;
  pop();
  draw();
};
const tapTile = (d) => {
  if (d.from !== undefined) return takeOut(+d.from);
  const slot = b.state.indexOf(null);
  if (slot >= 0) place(+d.tile, slot);
};
/* Touching a berry ticks it off, so she can keep count herself. */
const markOff = (i) => {
  b.marks = b.marks.includes(i) ? b.marks.filter((x) => x !== i) : [...b.marks, i];
  pop();
  draw();
};
$('math').addEventListener('click', (e) => {
  const el = e.target.closest('button');
  const spot = e.target.closest('[data-mark]');
  if (b && spot && !el && !b.lock) return markOff(+spot.dataset.mark);
  if (!b || !el || el.disabled) return;
  if (el.id === 'serve') {
    if (b.demo) {
      on.shown();
      b.next();
    } else check();
    return;
  }
  if (el.id === 'again') return showHow(b.q, b.next);
  if (b.lock || b.demo) return;
  const d = el.dataset;
  if (el.id === 'hint') help();
  else if (el.id === 'tell') example();
  else if (el.id === 'read') readOut(play.aloud(b.q));
  else if (d.option) change(+d.option);
  else if (d.card) change(b.state.map((x, i) => (i === +d.card ? !x : x)));
  else if (d.block) {
    const [i, by] = d.block.split(':').map(Number);
    change(b.state.map((n, j) => (j === i ? n + by : n)));
  } else if (d.hop) change([...b.state, +d.hop]);
  else if (d.undo !== undefined) change(b.state.slice(0, -1));
  else if (d.turn) change((b.state + +d.turn + 720) % 720);
  else if (d.by) slideBy(+d.by);
  else if (d.box) pickBox(+d.box);
  else if (d.digit) typeDigit(+d.digit);
  else if (d.erase !== undefined) eraseDigit();
  else if (d.pencil !== undefined) usePencil(!b.desk.pencil);
  else if (d.wipe !== undefined) {
    b.desk = { ...freshDesk(), pencil: b.desk.pencil };
    pop();
    draw();
  }
  // Fingers go through the pointer events below. These two are for a keyboard or a screen reader.
  else if (d.tile && !e.detail) tapTile(d);
  else if (d.cell && !e.detail) walkTo(+d.cell);
});

/* ---------- Drags ---------- */
let drag = null;
const under = (e, what) => document.elementFromPoint(e.clientX, e.clientY)?.closest(what);
const inSvg = (el, e) => {
  const r = el.getBoundingClientRect();
  const view = el.viewBox.baseVal;
  return [((e.clientX - r.left) / r.width) * view.width, ((e.clientY - r.top) / r.height) * view.height];
};
const slideTo = (e) => {
  const { kind, from } = b.q;
  const [x] = inSvg(document.querySelector('#work [data-slide]'), e);
  const low = kind === 'ribbon' ? from : 0;
  const n = Math.max(low, Math.min(SLIDE[kind].count, Math.round((x - SLIDE[kind].left) / SLIDE[kind].gap)));
  if (n !== b.state) change(n);
};
const angleAt = (e) => {
  const [x, y] = inSvg(document.querySelector('#work [data-clock]'), e);
  const angle = Math.atan2(x - 100, 100 - y) / (Math.PI * 2);
  return { part: (angle + 1) % 1, far: Math.hypot(x - 100, y - 100) };
};
/* Which hand did she take? The one her finger is on, or the long one when she touches further out. */
const handAt = (e) => {
  const { part, far } = angleAt(e);
  const off = (p) => Math.min(Math.abs(part - p), 1 - Math.abs(part - p));
  if (far > 58) return 'minute';
  return off(b.state / 720) <= off((b.state % 60) / 60) ? 'hour' : 'minute';
};
const turnTo = (e) => {
  const { part } = angleAt(e);
  const minutes = b.state % 60;
  const hour = Math.floor(b.state / 60);
  const next =
    drag.hand === 'hour'
      ? (Math.round(part * 12 - minutes / 60 + 12) % 12) * 60 + minutes
      : hour * 60 + ((Math.round((part * 60) / b.q.snap) * b.q.snap) % 60);
  if (next !== b.state) change(next);
};
/* On the desk of a story a finger draws with the pencil, or pushes a bag. Neither draws the board again. */
const onDesk = (e) => {
  const r = onBoard('[data-desk]').getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top].map(Math.round);
};
const startDesk = (e, start) => {
  if (b.desk.pencil) {
    drag = { ...start, what: 'ink', points: [onDesk(e)] };
    b.desk.ink.push(drag.points);
    onBoard('[data-desk] svg').insertAdjacentHTML('beforeend', inkLine(drag.points));
    return;
  }
  const bag = e.target.closest('[data-bag]');
  if (!bag) return;
  const i = +bag.dataset.bag;
  const desk = onBoard('[data-desk]').getBoundingClientRect();
  const r = bag.getBoundingClientRect();
  drag = {
    ...start,
    what: 'bag',
    i,
    bag,
    from: b.desk.moved[i] || [0, 0],
    // How far it can go before it leaves the desk.
    low: [desk.left - r.left, desk.top - r.top],
    high: [desk.right - r.right, desk.bottom - r.bottom],
  };
};
const pushBag = (e) => {
  const by = [e.clientX - drag.x, e.clientY - drag.y];
  const to = by.map((n, k) => Math.round(drag.from[k] + Math.max(drag.low[k], Math.min(drag.high[k], n))));
  b.desk.moved[drag.i] = to;
  drag.bag.style.translate = `${to[0]}px ${to[1]}px`;
};
const inkTo = (e) => {
  drag.points.push(onDesk(e));
  onBoard('[data-desk] svg').lastElementChild.setAttribute(
    'points',
    drag.points.map((p) => p.join(',')).join(' '),
  );
};
const lift = (e, tile) => {
  const r = tile.getBoundingClientRect();
  const ghost = tile.cloneNode(true);
  ghost.classList.add('ghost');
  ghost.style.width = `${r.width}px`;
  ghost.style.height = `${r.height}px`;
  $('math').append(ghost);
  tile.classList.add('lifted');
  drag.ghost = ghost;
};
const carry = (e) => {
  drag.ghost.style.left = `${e.clientX}px`;
  drag.ghost.style.top = `${e.clientY}px`;
  for (const s of document.querySelectorAll('#work .slot'))
    s.classList.toggle('over', s === under(e, '.slot'));
};
$('math').addEventListener('pointerdown', (e) => {
  if (!b || b.lock || b.demo || drag) return;
  const tile = e.target.closest('[data-tile]');
  const start = { id: e.pointerId, x: e.clientX, y: e.clientY, board: b };
  if (tile && !tile.disabled) drag = { ...start, what: 'tile', data: { ...tile.dataset }, tile };
  else if (e.target.closest('[data-walk]')) {
    drag = { ...start, what: 'walk' };
    const c = e.target.closest('[data-cell]');
    if (c) walkTo(+c.dataset.cell);
  } else if (e.target.closest('[data-slide]')) {
    drag = { ...start, what: 'slide' };
    slideTo(e);
  } else if (e.target.closest('[data-desk]')) startDesk(e, start);
  else if (e.target.closest('[data-clock]')) drag = { ...start, what: 'clock', hand: handAt(e) };
  if (!drag) return;
  e.preventDefault();
  $('math').setPointerCapture(e.pointerId);
});
/* The board is drawn again while she drags, so the panel holds on to the finger, not the thing she touched. */
window.addEventListener('pointermove', (e) => {
  if (drag?.id !== e.pointerId) return;
  if (b !== drag.board || b.lock) return;
  if (drag.what === 'tile') {
    if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) lift(e, drag.tile);
    if (drag.ghost) carry(e);
  } else if (drag.what === 'walk') {
    const c = under(e, '[data-cell]');
    if (c) walkTo(+c.dataset.cell);
  } else if (drag.what === 'slide') slideTo(e);
  else if (drag.what === 'bag') pushBag(e);
  else if (drag.what === 'ink') inkTo(e);
  else turnTo(e);
});
const drop = (e) => {
  if (drag?.id !== e.pointerId) return;
  const { ghost, data, what, board } = drag;
  drag = null;
  ghost?.remove();
  if ((what === 'bag' || what === 'ink') && b === board) return draw();
  if (what !== 'tile' || b !== board || b.lock) return;
  if (e.type === 'pointercancel') return draw();
  if (!ghost) {
    pop();
    return tapTile(data);
  }
  const slot = under(e, '[data-slot]');
  if (slot) place(+data.tile, +slot.dataset.slot);
  else if (!slot && data.from !== undefined) takeOut(+data.from);
  else draw();
};
window.addEventListener('pointerup', drop);
window.addEventListener('pointercancel', drop);
