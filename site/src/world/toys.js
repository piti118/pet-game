/* The toys of the playroom: how each one is built, and what it does when she touches it.

   build(part) makes the shapes around [0, 0, 0], standing on the floor (wall toys hang from their middle). It returns
   whatever the toy wants to move later.
   play(t, r) returns what happens: tap() on a touch, drag() while a finger moves, up() when it lifts, tick(dt) every
   frame while the toy is in use, idle(dt) every frame always, leave() when the pet goes away.
   t is the toy itself; r is the room (see room.js): sound, sparks, light, and the pet as r.pet. */
import { T, V, PI, sin, cos, abs, min, max, mix, rnd, random } from './scene.js';
import { around, glass } from './build.js';

const PASTEL = [0xff9fc0, 0xffc48a, 0xffe58a, 0xa9e6b0, 0x9fd4ff, 0xcdb4ff];
const BRIGHT = [0xff6f91, 0xffa94d, 0xffd43b, 0x69c97a, 0x4dabf7, 0x9775fa, 0xf783ac];
const GOLD = 0xffc94d,
  WHITE = 0xffffff,
  WOOD = 0xd9a56c,
  RED = 0xe8506a;
/* Five notes that sound good in any order. */
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
const note = (i) => SCALE[((i % SCALE.length) + SCALE.length) % SCALE.length];
const WALTZ = [523, 659, 784, 659, 523, 784, 880, 1047, 880, 784, 659, 587];
const swell = (g, to, k) => g.scale.setScalar(mix(g.scale.x, to, k));

/* ---------- Ways to play that more than one toy shares ---------- */

/* Pull it back and let go, or tap to push. The pet rides along. */
const swinging = ({ axis, pull, speed, high, calmTo = 0.12 }) =>
  function play(t, r) {
    let turn = 0,
      push = 0,
      held = false,
      side = 0;
    return {
      tap() {
        if (r.pet.isOn(t)) push += (push < 0 ? -1 : 1) * speed * 0.3;
        else r.pet.hop(t, t.seat, () => r.pet.sit(t.seat, { turn: true }));
        r.creak();
      },
      drag(dx, dy) {
        held = true;
        turn = max(-high, min(high, turn + (axis === 'x' ? dy : dx) * pull));
        push = 0;
      },
      up() {
        if (held && abs(turn) > 0.2) r.whoosh();
        held = false;
      },
      idle(dt) {
        if (!held) {
          push += (-turn * speed * speed - push * calmTo * 2) * dt;
          turn += push * dt;
        }
        turn = max(-high, min(high, turn));
        t.sway.rotation[axis] = turn;
        const now = Math.sign(push);
        if (now !== side && abs(turn) > 0.18 && r.pet.isOn(t)) {
          r.box(note(Math.round(abs(turn) * 8)), 0.06);
          if (abs(turn) > high * 0.7) {
            r.pet.joy();
            r.spark('heart', r.pet.pos(0, 1.1, 0.3));
          }
        }
        side = now;
      },
    };
  };

/* Keys to play. Sliding a finger over them plays them all, and the pet dances to it. */
const music = ({ sound, sink = 0.05, turns = 0 }) =>
  function play(t, r) {
    let last = -1,
      count = 0;
    const strike = (i) => {
      if (i < 0 || i === last) return;
      last = i;
      sound(r, i, t);
      t.keys[i].hit = 1;
      r.spark('note', r.at(t.keys[i].g, 0, 0.2, 0.1), { s: 0.24, vy: 1 });
      r.pet.dance(i / t.keys.length - 0.5);
      if (++count % 12 === 0) {
        r.pet.mood('love');
        r.tada();
      }
    };
    return {
      tap() {
        last = -1;
        if (!r.pet.isAt(t)) r.pet.beside(t);
        strike(r.pick(t.keys));
      },
      drag() {
        strike(r.pick(t.keys));
      },
      idle(dt) {
        for (const key of t.keys) {
          key.rest = key.rest ?? key.g.position.y;
          key.hit = max(0, (key.hit || 0) - dt * 5);
          key.g.position.y = key.rest - key.hit * sink;
          if (turns) key.g.rotation.z = sin(key.hit * 9) * turns * key.hit;
        }
      },
    };
  };

/* Something she hides the pet in. It peeks out, and she catches it. */
const hiding = ({ calls = 1 }) =>
  function play(t, r) {
    let inside = false,
      wait = 0,
      shown = -1,
      found = 0;
    const peek = () => {
      const next =
        t.doors.length > 1 ? (shown + 1 + ((random() * (t.doors.length - 1)) | 0)) % t.doors.length : 0;
      shown = next;
      wait = 1.8;
      r.pet.hide(false);
      r.pet.sit(t.doors[next], { size: t.small || 1 });
      r.pet.mood('hop');
      r.squeak(1.5);
    };
    const hide = (s) => {
      r.pet.hide(true);
      wait = s;
      t.wiggle = 1;
      r.pop();
    };
    return {
      tap() {
        if (!inside)
          return r.pet.hop(t, t.doors[0], () => {
            inside = true;
            shown = -1;
            found = 0;
            hide(1);
          });
        if (r.pet.hidden()) {
          // Tapping the hiding place calls the pet out.
          wait = min(wait, 0.15);
          t.wiggle = 1;
          r.tone(300, 0.08, 0.1, 'triangle', 500);
          return;
        }
        if (!r.pet.isOn(t)) return;
        found++;
        r.pet.mood('squish');
        r.burst('heart', r.pet.pos(0, 0.6, 0.4), 5);
        r.squeak(1 + found * 0.15);
        if (found >= calls * t.doors.length) {
          found = 0;
          r.pet.mood('love');
          r.tada();
          r.burst('star', r.pet.pos(0, 0.8, 0.4), 12);
          wait = 2.4;
        } else wait = 0.5;
      },
      tick(dt) {
        if (!inside || (wait -= dt) > 0) return;
        if (r.pet.hidden()) peek();
        else hide(rnd(0.9, 1.6));
      },
      idle(dt) {
        t.wiggle = max(0, (t.wiggle || 0) - dt * 1.4);
        t.shell.rotation.z = sin(r.time * 26) * 0.05 * t.wiggle;
      },
      leave() {
        inside = false;
        r.pet.hide(false);
      },
    };
  };

/* ---------- The toys ---------- */
export const TOYS = {
  /* ----- little ----- */
  ball: {
    build(part) {
      const b = part([0, 0.3, 0], 'shiny');
      b.ball(0xff8fab, 0.3);
      around(5, 0.21, (x, z) => b.ball(WHITE, 0.1, [x, 0.13, z]));
      b.ball(GOLD, [0.1, 0.05, 0.1], [0, 0.275, 0]);
      return { ball: b.g };
    },
    /* Flick it anywhere. The pet runs after it and heads it back. */
    play(t, r) {
      const v = V(0, 0, 0);
      let kicks = 0,
        still = 0;
      const kick = (x, y, z) => {
        v.set(x, y, z);
        still = 0;
        r.tone(240, 0.12, 0.13, 'sine', 420);
      };
      return {
        up(flick) {
          kicks = 5;
          const wild = abs(flick.x) + abs(flick.y) > 60;
          kick(wild ? flick.x * 0.006 : rnd(-1, 1), 4.2, wild ? flick.y * 0.007 : rnd(-1, 1.2));
        },
        tick(dt) {
          if (!kicks) return;
          const p = t.ball.position,
            w = r.at(t.ball);
          r.pet.look(w);
          r.pet.chase(w, dt);
          const gap = w.clone().sub(r.pet.pos(0, 0, 0));
          if (v.y < 0 && w.y < 1.1 && Math.hypot(gap.x, gap.z) < 0.62 && kicks > 0) {
            kicks--;
            r.pet.mood('hop');
            r.squeak(1.3);
            r.spark('heart', w);
            kick(rnd(-1.6, 1.6), rnd(3.6, 4.8), rnd(-1.4, 1.4));
            if (!kicks) {
              v.multiplyScalar(0.5);
              r.pet.joy();
            }
          }
          still += dt;
          if (still > 4) kicks = 0;
          p.y = max(0.3, p.y);
        },
        idle(dt) {
          const p = t.ball.position,
            w = r.at(t.ball);
          v.y -= 9 * dt;
          p.addScaledVector(v, dt);
          if (p.y < 0.3) {
            p.y = 0.3;
            if (v.y < -1) r.tone(190, 0.08, 0.07, 'sine', 120);
            v.y = v.y < -1 ? -v.y * 0.72 : 0;
            v.x *= 0.9;
            v.z *= 0.9;
          }
          if ((w.x > 2 && v.x > 0) || (w.x < -2 && v.x < 0)) v.x *= -0.85;
          if ((w.z > 3 && v.z > 0) || (w.z < -2.2 && v.z < 0)) v.z *= -0.85;
          t.ball.rotation.z -= v.x * dt * 3;
          t.ball.rotation.x += v.z * dt * 3;
        },
        leave() {
          kicks = 0;
          v.set(0, 0, 0);
          t.ball.position.set(0, 0.3, 0);
        },
      };
    },
  },
  cushion: {
    build(part) {
      const c = part([0, 0, 0]);
      c.ball(0xffb3cf, [0.62, 0.2, 0.52], [0, 0.18, 0]);
      around(4, 0.62, (x, z, a, i) => c.ball(PASTEL[(i + 2) % 6], 0.1, [x * 0.98, 0.18, z * 0.8]));
      c.heart(WHITE, 1.1, [0, 0.34, 0.2], [-1.2, 0, 0]);
      const seat = part([0, 0.32, 0]);
      return { soft: c.g, seat: seat.g };
    },
    /* Tap to flop onto it, stroke to send the pet to sleep. */
    play(t, r) {
      let calm = 0,
        squash = 0;
      return {
        tap() {
          squash = 1;
          r.tone(190, 0.25, 0.12, 'sine', 90);
          if (r.pet.isOn(t)) r.pet.mood('squish');
          else r.pet.hop(t, t.seat, () => ((squash = 1), r.pet.sit(t.seat)));
        },
        drag() {
          if (!r.pet.isOn(t)) return;
          calm = min(3, calm + 0.03);
          if (random() < 0.05) r.spark('heart', r.pet.pos(0, 1, 0.3));
        },
        tick(dt) {
          calm = max(0, calm - dt * 0.35);
          const asleep = calm > 1;
          r.pet.sleep(asleep);
          r.shade(asleep ? 0.5 : 0);
          if (asleep && random() < dt * 1.3)
            r.spark('z', r.pet.pos(0.4, 1.1, 0.3), { vx: 0.25, vy: 0.5, l: 1.8 });
        },
        idle(dt) {
          squash = max(0, squash - dt * 2.5);
          const s = sin(squash * PI * 2.5) * squash * 0.35;
          t.soft.scale.set(1 + s * 0.4, 1 - s, 1 + s * 0.4);
        },
        leave() {
          calm = 0;
          r.pet.sleep(false);
          r.shade(0);
        },
      };
    },
  },
  flowerpot: {
    build(part) {
      const pot = part([0, 0, 0]);
      pot
        .tube(0xff9c7a, [0.36, 0.26, 0.42], [0, 0.21, 0])
        .ring(0xffb59a, [0.35, 0.05], [0, 0.42, 0], [PI / 2, 0, 0]);
      pot.ball(0x8a5a3c, [0.32, 0.06, 0.32], [0, 0.42, 0]).face([0, 0.26, 0.34], 0.85, 0.05);
      const stem = part([0, 0.44, 0]);
      stem.tube(0x6fae58, [0.035, 0.045, 0.8], [0, 0.4, 0]);
      for (const s of [-1, 1]) stem.ball(0x7fbf6a, [0.17, 0.05, 0.09], [s * 0.15, 0.3, 0], [0, 0, s * 0.5]);
      stem.seal();
      const head = part([0, 1.28, 0]),
        petals = [];
      head.ball(GOLD, [0.15, 0.15, 0.1]);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 2 * PI,
          p = part([sin(a) * 0.23, cos(a) * 0.23, 0]);
        p.ball(PASTEL[i % 6], [0.13, 0.15, 0.06]);
        head.g.add(p.g);
        petals.push(p.g);
      }
      head.face([0, 0.01, 0.1], 0.62, 0.02);
      const can = part([-0.6, 1.5, 0.35]);
      can.tube(0x6fb6ea, [0.17, 0.2, 0.32]).ring(0x4a9fcf, [0.13, 0.028], [-0.2, 0.02, 0]);
      can
        .tube(0x4a9fcf, [0.03, 0.05, 0.36], [0.27, 0.06, 0], [0, 0, -0.95])
        .ball(0x4a9fcf, [0.05, 0.09, 0.09], [0.41, 0.16, 0]);
      can.g.visible = false;
      return { stem: stem.g, head: head.g, petals, can: can.g };
    },
    /* Hold to water it. When it blooms, tap to blow the petals away. */
    play(t, r) {
      let grown = 1,
        pouring = false,
        petals = 1;
      return {
        tap() {
          if (!r.pet.isAt(t)) r.pet.beside(t);
          if (grown >= 1 && petals >= 1) {
            petals = 0;
            grown = 0;
            r.pet.mood('sneeze');
            for (let i = 0; i < 9; i++)
              r.spark('petal', r.at(t.head), {
                vx: rnd(-1.4, 1.4),
                vy: rnd(0.4, 1.8),
                g: 1.2,
                l: 1.8,
                s: 0.24,
              });
          }
          pouring = true;
          r.water(true);
        },
        up() {
          pouring = false;
          r.water(false);
        },
        tick(dt) {
          t.can.visible = pouring;
          t.can.rotation.z = mix(t.can.rotation.z, pouring ? -0.5 : 0, dt * 8);
          if (!pouring || grown >= 1) return;
          if (random() < dt * 26) r.drop(r.at(t.can, 0.42, 0.05, 0));
          const was = grown;
          grown = min(1, grown + dt / 1.7);
          if (Math.floor(was * 6) !== Math.floor(grown * 6)) r.box(note(Math.floor(grown * 6)), 0.08);
          if (grown >= 1) {
            petals = 1;
            r.tada();
            r.burst('star', r.at(t.head), 9);
            r.pet.mood('love');
          }
        },
        idle(dt) {
          const k = min(1, dt * 9);
          t.stem.scale.set(1, mix(t.stem.scale.y, 0.15 + grown * 0.85, k), 1);
          t.head.position.y = 0.44 + t.stem.scale.y * 0.84;
          swell(t.head, 0.35 + grown * 0.65, k);
          t.head.rotation.z = sin(r.time * 1.6) * 0.09;
          for (const p of t.petals) swell(p, max(0.01, petals), k);
        },
        leave() {
          pouring = false;
          t.can.visible = false;
          grown = petals = 1;
          r.water(false);
        },
      };
    },
  },
  pinwheel: {
    build(part) {
      part([0, 0, 0])
        .tube(WHITE, [0.04, 0.05, 1.05], [0, 0.55, 0])
        .ball(0xff9fc0, [0.3, 0.1, 0.3], [0, 0.07, 0]);
      const wheel = part([0, 1.12, 0.1]);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 2 * PI;
        wheel.ball(PASTEL[i], [0.13, 0.25, 0.05], [sin(a) * 0.28, cos(a) * 0.28, 0], [0, 0.5, -a - 0.5]);
      }
      wheel.star(GOLD, 0.75, [0, 0, 0.05]);
      return { wheel: wheel.g };
    },
    /* Swipe to spin it. Fast enough, and it throws stars and lifts the pet off its feet. */
    play(t, r) {
      let speed = 0,
        clicks = 0;
      return {
        tap() {
          speed += 5;
          r.whoosh();
          r.pet.beside(t, () => r.pet.mood('sneeze'));
        },
        drag(dx, dy) {
          speed += (abs(dx) + abs(dy)) * 0.045;
          speed = min(26, speed);
        },
        tick(dt) {
          if (speed > 14) {
            if (random() < dt * 14)
              r.spark('star', r.at(t.wheel), { vx: rnd(-2, 2), vy: rnd(-0.4, 2), g: 1, s: 0.2 });
            r.pet.mood('float', true);
          }
        },
        idle(dt) {
          speed *= 1 - dt * 0.55;
          t.wheel.rotation.z -= speed * dt;
          const c = Math.floor(-t.wheel.rotation.z / (PI / 3));
          if (c !== clicks && speed > 1.5) r.tone(500 + speed * 35, 0.03, 0.03, 'triangle');
          clicks = c;
        },
      };
    },
  },
  blocks: {
    build(part) {
      const base = part([0, 0, 0]);
      base.ball(0xffe9c9, [0.5, 0.05, 0.45], [0, 0.04, 0]);
      const blocks = BRIGHT.map((c, i) => {
        const b = part([0, 0.22 + i * 0.28, 0]);
        b.box(c, [0.4 - i * 0.012, 0.28, 0.36], [0, 0, 0], [0, 0, 0], 0.06);
        if (i % 3 === 0) b.heart(WHITE, 0.7, [0, 0, 0.16]);
        else if (i % 3 === 1) b.star(WHITE, 0.55, [0, 0, 0.16]);
        else b.face([0, 0.03, 0.18], 0.6, 0.01);
        return b.g;
      });
      return { blocks };
    },
    /* Tap to stack one more, up to seven. Swipe, and the tower comes down. */
    play(t, r) {
      let high = 3;
      const fly = t.blocks.map(() => null);
      const home = (i) => 0.22 + i * 0.28;
      t.blocks.forEach((b, i) => {
        b.visible = i < high;
      });
      const topple = () => {
        r.tone(180, 0.35, 0.16, 'square', 60);
        r.pet.mood('spin');
        for (let i = 0; i < high; i++) {
          fly[i] = { v: V(rnd(-1.6, 1.6), rnd(1, 3.2), rnd(0.2, 1.8)), s: rnd(-7, 7), left: 1.7 };
          r.tone(note(i), 0.12, 0.07, 'triangle', note(i) * 0.7, i * 0.05);
        }
        high = 0;
      };
      return {
        tap() {
          if (!r.pet.isAt(t)) r.pet.beside(t);
          if (fly.some(Boolean)) return;
          if (high === t.blocks.length) return topple();
          const b = t.blocks[high];
          b.visible = true;
          b.position.set(rnd(-0.03, 0.03), home(high) + 1.2, 0);
          b.rotation.set(0, rnd(-0.12, 0.12), 0);
          r.box(note(high), 0.1);
          high++;
          r.pet.mood(high === t.blocks.length ? 'love' : 'hop');
          if (high === t.blocks.length) r.tada();
        },
        drag(dx, dy) {
          if (high > 1 && abs(dx) + abs(dy) > 16) topple();
        },
        idle(dt) {
          t.blocks.forEach((b, i) => {
            const f = fly[i];
            if (f) {
              f.v.y -= 9 * dt;
              b.position.addScaledVector(f.v, dt);
              b.rotation.z += f.s * dt;
              if (b.position.y < 0.15) {
                b.position.y = 0.15;
                f.v.set(f.v.x * 0.6, abs(f.v.y) * 0.4, f.v.z * 0.6);
                f.s *= 0.6;
              }
              if ((f.left -= dt) < 0) {
                fly[i] = null;
                b.visible = false;
                b.rotation.set(0, 0, 0);
              }
              return;
            }
            if (!b.visible) return;
            b.position.y = max(home(i), b.position.y - dt * 5);
            b.position.z = 0;
            b.position.x = mix(b.position.x, sin(r.time * 2.2) * 0.0035 * i * high, dt * 5);
          });
        },
      };
    },
  },
  balloons: {
    build(part) {
      const w = part([0, 0, 0]);
      w.box(0xff8fab, [0.34, 0.3, 0.34], [0, 0.15, 0]).box(WHITE, [0.36, 0.3, 0.08], [0, 0.155, 0]);
      const keys = [];
      const spots = [
        [-0.42, 1.25, 0],
        [0, 1.6, -0.1],
        [0.42, 1.25, 0],
        [-0.2, 0.95, 0.2],
        [0.24, 0.92, 0.2],
      ];
      spots.forEach((s, i) => {
        w.pipe(0xe6cdd4, [[0, 0.3, 0], [s[0] * 0.5, s[1] * 0.55, s[2]], s], 0.008);
        const b = part(s, 'shiny');
        b.ball(PASTEL[i], [0.22, 0.26, 0.22]).ball(WHITE, [0.04, 0.06, 0.02], [-0.09, 0.1, 0.18]);
        if (i === 1) b.face([0, 0, 0.215], 0.8, 0.03);
        keys.push({ g: b.g, home: V(...s), full: 1 });
      });
      return { keys };
    },
    /* Pop them all, and they blow up again one by one. */
    play(t, r) {
      let popped = 0,
        again = 0;
      const burst = (i) => {
        const b = t.keys[i];
        if (!b || b.full < 0.9) return;
        b.full = 0;
        swell(b.g, 0.01, 1);
        r.tone(900, 0.07, 0.2, 'square', 160);
        r.box(note(popped), 0.08);
        for (let n = 0; n < 6; n++)
          r.spark(n % 2 ? 'star' : 'heart', r.at(b.g), {
            vx: rnd(-1.6, 1.6),
            vy: rnd(-0.6, 1.8),
            g: 2,
            s: 0.18,
            l: 0.8,
          });
        r.pet.mood('hop');
        if (++popped === t.keys.length) {
          again = 1.2;
          r.tada();
          r.pet.mood('love');
        }
      };
      return {
        tap() {
          if (!r.pet.isAt(t)) r.pet.beside(t);
          burst(r.pick(t.keys));
        },
        drag() {
          burst(r.pick(t.keys));
        },
        idle(dt) {
          if (popped === t.keys.length && (again -= dt) < 0) {
            const next = t.keys.find((b) => !b.full);
            if (next) {
              next.full = 0.3;
              again = 0.22;
              r.tone(260, 0.2, 0.07, 'sine', 620);
            } else popped = 0;
          }
          t.keys.forEach((b, i) => {
            if (b.full) b.full = min(1, b.full + dt * 2);
            swell(b.g, max(0.01, b.full), min(1, dt * 9));
            b.g.position.x = b.home.x + sin(r.time * 1.1 + i) * 0.04;
            b.g.position.y = b.home.y + sin(r.time * 1.5 + i * 2) * 0.03;
          });
        },
        leave() {
          popped = 0;
          for (const b of t.keys) b.full = 1;
        },
      };
    },
  },
  chimes: {
    build(part) {
      part([0, 0, 0])
        .tube(WOOD, [0.05, 0.05, 1.5], [0, 0.45, 0], [0, 0, PI / 2])
        .ball(GOLD, 0.09, [-0.75, 0.45, 0])
        .ball(GOLD, 0.09, [0.75, 0.45, 0]);
      const keys = [];
      for (let i = 0; i < 5; i++) {
        const long = 0.95 - i * 0.12,
          k = part([(i - 2) * 0.3, 0.42, 0.03], 'shiny');
        k.tube(WHITE, [0.01, 0.01, long * 0.5], [0, -long * 0.25, 0]);
        if (i % 2) k.heart(PASTEL[i], 0.95, [0, -long * 0.62, 0]);
        else k.star(PASTEL[i], 0.95, [0, -long * 0.62, 0]);
        keys.push({ g: k.g });
      }
      return { keys };
    },
    play: music({
      sink: 0,
      turns: 0.35,
      sound: (r, i) => {
        r.tone(note(i + 4) * 2, 1.4, 0.05);
        r.tone(note(i + 4), 1.8, 0.08);
      },
    }),
  },

  /* ----- medium ----- */
  lamp: {
    build(part) {
      part([0, 0, 0])
        .tube(WHITE, [0.05, 0.06, 0.8], [0, 0.45, 0])
        .ball(0xcdb4ff, [0.36, 0.1, 0.36], [0, 0.07, 0]);
      const moon = part([0, 1.12, 0], 'shiny');
      moon.ball(0xfff0b8, [0.44, 0.44, 0.34]).face([0, 0, 0.335], 1.25, 0.05);
      moon
        .ball(0xf6dd90, [0.07, 0.07, 0.03], [-0.24, 0.22, 0.24])
        .ball(0xf6dd90, [0.05, 0.05, 0.03], [0.26, 0.24, 0.21]);
      const cap = part([0.12, 1.52, 0]);
      cap.tube(0x9fb8ff, [0.02, 0.26, 0.42], [0, 0.05, 0], [0, 0, -0.35]).ball(WHITE, 0.08, [0.1, 0.27, 0]);
      cap.ring(WHITE, [0.25, 0.055], [-0.06, -0.13, 0], [PI / 2, 0.35, 0]);
      return { moon: moon.g };
    },
    /* Each tap is another colored light. The pet gets sleepy or starry-eyed. */
    play(t, r) {
      const lights = [0xfff0b0, 0xffa8cf, 0x9fd8ff, 0xb8f0b0, 0xd0b0ff, null];
      let at = lights.length - 1;
      const glow = r.glow(t.moon, 3.4, 0.5);
      return {
        tap() {
          at = (at + 1) % lights.length;
          const c = lights[at];
          glow(c);
          r.shade(c ? 0.85 : 0);
          r.box(c ? note(at) : 262, 0.12);
          r.pet.beside(t, () => r.pet.mood(c ? 'float' : 'hop'));
          t.pulse = 1;
        },
        idle(dt) {
          t.pulse = max(0, (t.pulse || 0) - dt * 2);
          t.moon.scale.setScalar(1 + sin(t.pulse * PI) * 0.12);
        },
        leave() {
          at = lights.length - 1;
          glow(null);
          r.shade(0);
        },
      };
    },
  },
  lights: {
    build(part) {
      const wire = [];
      for (let i = 0; i <= 8; i++) wire.push([(i - 4) * 0.24, 0.3 - sin((i / 8) * PI) * 0.4, 0]);
      const w = part([0, 0, 0]);
      w.pipe(0x8a6bb8, wire, 0.018);
      for (const s of [-1, 1]) w.star(GOLD, 0.7, [s * 0.98, 0.32, 0]);
      const keys = [];
      for (let i = 0; i < 7; i++) {
        const [x, y] = wire[i + 1],
          b = part([x, y - 0.13, 0.03], 'shiny');
        b.ball(BRIGHT[i], [0.095, 0.125, 0.095]).tube(0x8a6bb8, [0.05, 0.05, 0.07], [0, 0.13, 0]);
        keys.push({ g: b.g, on: false });
      }
      return { keys };
    },
    /* Every bulb has its own note. All seven lit starts a light show. */
    play(t, r) {
      let last = -1,
        show = 0,
        beat = 0;
      const glows = t.keys.map((k) => r.glow(k.g, 0.8, 0.15));
      const light = (i, on) => {
        t.keys[i].on = on;
        glows[i](on ? BRIGHT[i] : null);
      };
      const flip = (i) => {
        if (i < 0 || i === last || show > 0) return;
        last = i;
        light(i, !t.keys[i].on);
        r.box(note(i), 0.1);
        r.shade(t.keys.some((k) => k.on) ? 0.8 : 0);
        r.pet.dance(i / 6 - 0.5);
        if (t.keys.every((k) => k.on)) {
          show = 4;
          r.tada();
          r.pet.mood('spin');
        }
      };
      return {
        tap() {
          last = -1;
          if (!r.pet.isAt(t)) r.pet.beside(t);
          flip(r.pick(t.keys));
        },
        drag() {
          flip(r.pick(t.keys));
        },
        tick(dt) {
          if (show <= 0) return;
          show -= dt;
          const now = Math.floor(show * 6);
          if (now !== beat) {
            beat = now;
            t.keys.forEach((_, i) => light(i, (i + now) % 3 === 0));
            r.tone(note(abs(now) % 7), 0.12, 0.05, 'triangle');
            r.pet.dance(now % 2 ? 0.5 : -0.5);
          }
          if (show <= 0) {
            t.keys.forEach((_, i) => light(i, false));
            r.shade(0);
            r.pet.mood('love');
          }
        },
        leave() {
          show = 0;
          t.keys.forEach((_, i) => light(i, false));
          r.shade(0);
        },
      };
    },
  },
  jack: {
    build(part) {
      const b = part([0, 0, 0]);
      b.box(0x9775fa, [0.78, 0.66, 0.7], [0, 0.34, 0], [0, 0, 0], 0.08);
      b.star(0xffd43b, 1.35, [-0.02, 0.36, 0.34]);
      const lid = part([0, 0.68, -0.34]);
      lid
        .box(0xff8fab, [0.84, 0.12, 0.76], [0, 0.04, 0.34], [0, 0, 0], 0.05)
        .ball(GOLD, 0.06, [0, 0.13, 0.34]);
      const crank = part([0.42, 0.36, 0]);
      crank
        .tube(GOLD, [0.035, 0.035, 0.16], [0.05, 0, 0], [0, 0, PI / 2])
        .tube(GOLD, [0.03, 0.03, 0.28], [0.12, 0.12, 0]);
      crank.ball(RED, 0.08, [0.16, 0.26, 0]);
      const doll = part([0, 0.6, 0]);
      for (let i = 0; i < 5; i++) doll.ring(0xffd43b, [0.15, 0.03], [0, -0.05 + i * 0.09, 0], [PI / 2, 0, 0]);
      doll.ball(WHITE, 0.27, [0, 0.62, 0]).face([0, 0.62, 0.27], 0.95, 0.04);
      for (const s of [-1, 1])
        doll
          .ball(WHITE, [0.075, 0.24, 0.05], [s * 0.13, 1, 0], [0, 0, -s * 0.18])
          .ball(0xffb3cf, [0.04, 0.16, 0.03], [s * 0.13, 1, 0.04], [0, 0, -s * 0.18]);
      doll
        .ball(0xff6f91, [0.12, 0.07, 0.05], [-0.1, 0.36, 0.2])
        .ball(0xff6f91, [0.12, 0.07, 0.05], [0.1, 0.36, 0.2]);
      return { lid: lid.g, crank: crank.g, doll: doll.g };
    },
    /* Turn the handle: the tune plays note by note, and at the end the bunny jumps out. */
    play(t, r) {
      const TUNE = [523, 523, 587, 587, 659, 784, 659, 523, 523, 523, 587, 659, 587];
      let wound = 0,
        at = 0,
        out = 0,
        spring = 0,
        speed = 0;
      const wind = (by) => {
        if (out > 0) return;
        wound += by;
        t.crank.rotation.x += by * 5;
        while (wound > 0.42) {
          wound -= 0.42;
          if (at < TUNE.length) r.box(TUNE[at++], 0.12);
          else {
            at = 0;
            out = 2.6;
            speed = 9;
            r.tone(330, 0.5, 0.18, 'square', 1300);
            r.burst('star', r.at(t.g, 0, 1.4, 0.2), 12);
            r.pet.mood('long');
            r.squeak(1.8);
          }
        }
      };
      return {
        tap() {
          if (!r.pet.isAt(t)) r.pet.beside(t);
          if (out > 0) {
            speed += 5;
            r.squeak(1.5);
          } else wind(0.45);
        },
        drag(dx, dy) {
          wind((abs(dx) + abs(dy)) * 0.011);
        },
        idle(dt) {
          out = max(0, out - dt);
          const goal = out > 0 ? 1 : 0;
          speed += ((goal - spring) * 130 - speed * 5) * dt;
          spring = max(0, spring + speed * dt);
          t.doll.scale.set(1, max(0.02, spring), 1);
          t.doll.visible = spring > 0.05;
          t.doll.rotation.z = sin(r.time * 7) * 0.16 * min(1, abs(speed) * 0.3) * goal;
          t.lid.rotation.x = mix(t.lid.rotation.x, goal ? -1.9 : 0, min(1, dt * 14));
        },
        leave() {
          out = at = wound = 0;
        },
      };
    },
  },
  dominoes: {
    build(part) {
      part([0, 0, 0]).box(0xfff5f7, [1.3, 0.06, 0.7], [0, 0.03, 0], [0, 0, 0], 0.03);
      const tiles = [];
      for (let i = 0; i < 9; i++) {
        const p = part([(i - 4) * 0.135, 0.06, cos((i / 8) * PI * 2) * 0.12]);
        p.box(BRIGHT[i % 7], [0.05, 0.46, 0.24], [0, 0.23, 0], [0, 0, 0], 0.02).ball(
          WHITE,
          [0.01, 0.04, 0.04],
          [0.026, 0.3, 0],
        );
        p.ball(WHITE, [0.01, 0.04, 0.04], [0.026, 0.15, 0]);
        tiles.push(p.g);
      }
      return { tiles };
    },
    /* A tap knocks the first one over, and the row runs up the scale. The next tap stands them up. */
    play(t, r) {
      let down = false,
        run = -1,
        from = 1;
      const last = t.tiles.length - 1;
      return {
        tap() {
          if (!r.pet.isAt(t)) r.pet.beside(t);
          if (run >= 0) return;
          run = 0;
          down = !down;
          if (down) from = r.side(t);
          r.pet.mood('hop');
        },
        tick(dt) {
          if (run < 0) return;
          const was = Math.floor(run);
          run += dt * 11;
          const now = min(last, Math.floor(run));
          for (let i = was; i < now || (i === 0 && was === 0 && run < 0.4); i++) {
            r.box(note(down ? i : last - i), 0.09);
            if (i === 0) break;
          }
          if (run > last + 3) {
            run = -1;
            if (down) {
              r.tada();
              r.pet.mood('clap');
              r.burst('star', r.at(t.g, from * 0.5, 0.5, 0.2), 8);
            }
          }
        },
        idle(dt) {
          t.tiles.forEach((d, n) => {
            const i = from > 0 ? n : last - n,
              fallen = run < 0 ? down : down ? run > i : run < i;
            const goal = fallen ? -from * (i === last ? 1.45 : 1.18) : 0;
            d.rotation.z = mix(d.rotation.z, goal, min(1, dt * 13));
          });
        },
        leave() {
          down = false;
          run = -1;
        },
      };
    },
  },
  bush: {
    build(part) {
      const b = part([0, 0, 0]);
      b.tube(0xf2c9a0, [0.44, 0.34, 0.34], [0, 0.17, 0]).ring(
        0xfadfc2,
        [0.43, 0.04],
        [0, 0.34, 0],
        [PI / 2, 0, 0],
      );
      const leaves = part([0, 0.4, 0]);
      for (const [x, y, z, s] of [
        [0, 0.28, 0, 0.42],
        [-0.32, 0.16, 0.08, 0.3],
        [0.32, 0.16, 0.08, 0.3],
        [0, 0.6, -0.05, 0.3],
      ])
        leaves.ball(0x86cb70, s, [x, y, z]);
      const keys = [
        [-0.34, 0.24, 0.36],
        [0.02, 0.18, 0.44],
        [0.36, 0.26, 0.34],
        [-0.12, 0.56, 0.34],
        [0.18, 0.72, 0.22],
      ].map((s) => {
        const k = part([s[0], s[1] + 0.4, s[2]], 'shiny');
        k.ball(0xf0405c, [0.11, 0.13, 0.11]).ball(0x5d9c4a, [0.09, 0.035, 0.09], [0, 0.12, 0]);
        for (const q of [-1, 1]) k.ball(0xffe2a8, 0.012, [q * 0.04, 0.02, 0.105]);
        return { g: k.g, home: V(s[0], s[1] + 0.4, s[2]), ripe: 1, fly: 0 };
      });
      return { leaves: leaves.g, keys };
    },
    /* Pick a berry, and the pet catches it in its mouth. New ones grow. */
    play(t, r) {
      let shake = 0;
      const pickOne = (i) => {
        const b = t.keys[i];
        if (!b || b.ripe < 0.9 || b.fly) return;
        b.fly = 0.001;
        shake = 1;
        r.pop();
      };
      return {
        tap() {
          if (!r.pet.isAt(t)) r.pet.beside(t);
          const i = r.pick(t.keys);
          pickOne(i >= 0 ? i : t.keys.findIndex((b) => b.ripe >= 0.9 && !b.fly));
        },
        drag() {
          pickOne(r.pick(t.keys));
        },
        idle(dt) {
          shake = max(0, shake - dt * 2);
          t.leaves.rotation.z = sin(r.time * 24) * 0.05 * shake;
          for (const b of t.keys) {
            if (b.fly) {
              b.fly = min(1, b.fly + dt * 1.6);
              const to = t.g.worldToLocal(r.pet.mouth());
              b.g.position.lerpVectors(b.home, to, b.fly);
              b.g.position.y += sin(b.fly * PI) * 0.7;
              if (b.fly === 1) {
                b.fly = b.ripe = 0;
                b.g.position.copy(b.home);
                r.yum();
                r.pet.chew();
                r.spark('heart', r.pet.pos(0, 1.1, 0.3));
              }
            } else b.ripe = min(1, b.ripe + dt * 0.35);
            swell(b.g, max(0.01, b.ripe), 1);
          }
        },
      };
    },
  },
  xylophone: {
    build(part) {
      const f = part([0, 0, 0]);
      for (const z of [-0.2, 0.2]) f.tube(WOOD, [0.05, 0.05, 1.3], [0, 0.3, z], [0, 0, PI / 2]);
      for (const x of [-0.55, 0.55])
        for (const z of [-0.2, 0.2]) f.tube(WOOD, [0.04, 0.05, 0.3], [x, 0.15, z]);
      const keys = [];
      for (let i = 0; i < 6; i++) {
        const k = part([(i - 2.5) * 0.21, 0.4, 0], 'shiny');
        k.box(BRIGHT[i], [0.175, 0.07, 0.86 - i * 0.07], [0, 0, 0], [0, 0, 0], 0.03);
        for (const s of [-1, 1]) k.ball(WHITE, [0.03, 0.02, 0.03], [0, 0.035, s * (0.34 - i * 0.03)]);
        k.g.rotation.x = 0.12;
        keys.push({ g: k.g });
      }
      return { keys };
    },
    play: music({
      sound: (r, i) => {
        r.tone(note(i) * 2, 0.45, 0.12, 'triangle');
        r.tone(note(i) * 4, 0.12, 0.05);
      },
    }),
  },
  butterflies: {
    build(part) {
      const w = part([0, 0, 0]);
      w.pipe(
        0x8fca74,
        [
          [-0.75, -0.1, 0],
          [-0.3, 0.18, 0],
          [0.25, -0.05, 0],
          [0.78, 0.16, 0],
        ],
        0.03,
      );
      for (const [x, y, i] of [
        [-0.6, 0.02, 0],
        [-0.1, 0.1, 2],
        [0.42, 0, 5],
      ])
        around(5, 0.075, (a, b) => w.ball(PASTEL[i], [0.055, 0.055, 0.03], [x + a, y + b, 0.04]));
      const flies = [
        [-0.45, 0.4, 0.06],
        [0.08, 0.5, 0.06],
        [0.55, 0.42, 0.06],
      ].map((s, i) => {
        const b = part(s);
        b.ball(0x6a4a6a, [0.025, 0.1, 0.025]).seal();
        const wings = [-1, 1].map((q) => {
          const p = part([0, 0, 0]);
          p.ball(PASTEL[(i * 2 + 5) % 6], [0.13, 0.11, 0.015], [q * 0.13, 0.06, 0]);
          p.ball(PASTEL[(i * 2 + 1) % 6], [0.09, 0.08, 0.015], [q * 0.1, -0.08, 0]);
          b.g.add(p.g);
          return p.g;
        });
        return { g: b.g, wings, home: V(...s) };
      });
      return { flies };
    },
    /* They leave the wall and follow her finger. When she stops, they land on the pet. */
    play(t, r) {
      let out = 0;
      return {
        far: true, // they follow her finger anywhere in the room
        tap() {
          if (out <= 0) r.pet.home();
          out = 9;
          r.box(note(5), 0.08);
          r.box(note(7), 0.06);
        },
        drag() {
          out = 9;
          if (random() < 0.12) r.spark('star', r.at(t.flies[0].g), { s: 0.14, l: 0.7 });
        },
        tick() {
          r.pet.look(r.at(t.flies[1].g));
        },
        idle(dt) {
          out = max(0, out - dt);
          t.flies.forEach((f, i) => {
            const goal = V(0, 0, 0);
            let near = false;
            if (out > 0) {
              const on = r.held() ? r.finger(0.8) : r.pet.pos(0, 1.25, 0.35);
              goal.copy(t.g.worldToLocal(on));
              goal.x += sin(r.time * 2.3 + i * 2.1) * (r.held() ? 0.35 : 0.3) + (i - 1) * 0.12;
              goal.y += cos(r.time * 3.1 + i * 1.7) * 0.2;
              near = !r.held() && f.g.position.distanceTo(goal) < 0.35;
            } else goal.copy(f.home);
            f.g.position.lerp(goal, min(1, dt * (2.4 - i * 0.4)));
            const beat = out > 0 ? (near ? 5 : 16) : 2;
            f.wings.forEach((w, q) => {
              w.rotation.y = (q ? -1 : 1) * (0.5 + sin(r.time * beat + i) * 0.5);
            });
            if (near && random() < dt * 0.5) r.pet.joy();
          });
        },
        leave() {
          out = 0;
        },
      };
    },
  },
  bubbler: {
    build(part) {
      const b = part([0, 0, 0]);
      b.box(0x9fd4ff, [0.76, 0.5, 0.6], [0, 0.32, 0], [0, 0, 0], 0.2).face([0, 0.33, 0.3], 1.15, 0.03);
      for (const x of [-0.24, 0.24]) b.ball(0x5aa9e6, [0.11, 0.08, 0.2], [x, 0.06, 0.06]);
      const horn = part([0, 0.58, 0]);
      horn
        .tube(0xffb3cf, [0.24, 0.09, 0.32], [0, 0.14, 0])
        .ring(0xff8fab, [0.24, 0.035], [0, 0.3, 0], [PI / 2, 0, 0]);
      return { horn: horn.g };
    },
    /* A tap blows a cloud of bubbles. She and the pet pop them. */
    play(t, r) {
      const bubbles = [];
      let blow = 0,
        next = 0,
        count = 0;
      const burst = (b, mine) => {
        r.scene.remove(b.m);
        b.m.material.dispose();
        bubbles.splice(bubbles.indexOf(b), 1);
        r.tone(note(count % 9), 0.09, 0.09, 'sine', note(count % 9) * 1.6);
        r.spark('star', b.m.position, { s: 0.2, l: 0.6 });
        if (mine) count++;
      };
      const popUnder = () => {
        const b = bubbles.find((b) => r.touches(b.m.position, b.r + 0.12));
        if (b) burst(b, true);
        return b;
      };
      return {
        far: true, // she touches the bubbles, not the machine
        tap(onToy) {
          if (popUnder()) return;
          if (!onToy) return;
          blow = 2.2;
          r.pet.home();
        },
        drag() {
          popUnder();
        },
        tick(dt) {
          if (blow > 0) {
            blow -= dt;
            if ((next -= dt) < 0 && bubbles.length < 16) {
              next = 0.16;
              const s = rnd(0.13, 0.24),
                m = glass(r.scene, PASTEL[(random() * 6) | 0], s, r.at(t.horn, 0, 0.4, 0).toArray(), 0.5);
              bubbles.push({
                m,
                r: s,
                v: V(rnd(-0.5, 0.5) - r.at(t.g).x * 0.35, rnd(0.6, 1.1), rnd(0.1, 0.6)),
                left: rnd(5, 8),
              });
              r.tone(rnd(400, 700), 0.06, 0.04, 'sine', 900);
            }
          }
          for (const b of bubbles.slice()) {
            b.left -= dt;
            b.v.y = mix(b.v.y, b.m.position.y > 2.6 ? -0.15 : 0.22, dt);
            b.m.position.addScaledVector(b.v, dt);
            b.m.position.x += sin(r.time * 1.7 + b.r * 40) * 0.25 * dt;
            if (abs(b.m.position.x) > 2) b.v.x *= -1;
            if (b.m.position.distanceTo(r.pet.pos(0, 0.6, 0)) < 0.65) {
              r.pet.mood('hop');
              burst(b);
            } else if (b.left < 0) burst(b);
          }
          if (bubbles[0]) {
            r.pet.look(bubbles[0].m.position);
            r.stay();
          }
        },
        idle(dt) {
          const s = blow > 0 ? 1 + sin(r.time * 22) * 0.09 : 1;
          t.horn.scale.set(s, mix(t.horn.scale.y, 2 - s, dt * 20), s);
        },
        leave() {
          for (const b of bubbles.slice()) {
            r.scene.remove(b.m);
            b.m.material.dispose();
          }
          bubbles.length = blow = 0;
        },
      };
    },
  },
  fishbowl: {
    build(part) {
      const b = part([0, 0, 0]);
      b.box(0xffffff, [0.8, 0.34, 0.6], [0, 0.17, 0], [0, 0, 0], 0.08).box(
        0xffd6e2,
        [0.6, 0.2, 0.04],
        [0, 0.17, 0.3],
        [0, 0, 0],
        0.02,
      );
      b.ball(0xffe2a8, [0.36, 0.08, 0.36], [0, 0.48, 0])
        .ball(0x6fcf97, [0.04, 0.18, 0.04], [-0.2, 0.62, -0.12])
        .ball(0x6fcf97, [0.04, 0.24, 0.04], [-0.12, 0.66, -0.18]);
      b.ball(0xff9fb0, [0.08, 0.06, 0.06], [0.2, 0.55, 0.05]);
      const fish = [0xff9c5a, 0xffd43b, 0xff8fc0].map((c, i) => {
        const f = part([(i - 1) * 0.14, 0.76 + i * 0.13, 0.1], 'shiny');
        f.ball(c, [0.12, 0.085, 0.06]).ball(c, [0.06, 0.08, 0.02], [-0.14, 0, 0]);
        for (const z of [-1, 1]) f.ball(0x3a1a26, 0.014, [0.07, 0.02, z * 0.05]);
        return { g: f.g, a: i * 2 };
      });
      return { fish, root: b.g };
    },
    after(t) {
      glass(t.g, 0x9fdcff, 0.52, [0, 0.9, 0], 0.32);
    },
    /* The fish follow her finger. A tap drops food, and they race for it. */
    play(t, r) {
      let food = null;
      const center = V(0, 0.9, 0);
      return {
        tap() {
          if (!r.pet.isAt(t)) r.pet.beside(t);
          if (food) return;
          food = V(rnd(-0.15, 0.15), 1.25, 0);
          r.tone(700, 0.12, 0.09, 'sine', 300);
          r.spark('puff', r.at(t.g, food.x, 1.35, 0.1), { s: 0.2, l: 0.5 });
        },
        tick(dt) {
          r.pet.look(r.at(t.fish[0].g));
          if (!food) return;
          food.y -= dt * 0.22;
          const fast = t.fish.find((f) => f.g.position.distanceTo(food) < 0.13);
          if (fast || food.y < 0.55) {
            if (fast) {
              fast.full = 1;
              r.yum();
              r.spark('heart', r.at(fast.g, 0, 0.1, 0.3), { s: 0.2 });
              r.pet.mood('clap');
            }
            food = null;
          }
        },
        idle(dt) {
          t.fish.forEach((f, i) => {
            f.a += dt * (0.7 + i * 0.25);
            const goal = V(sin(f.a) * 0.27, 0.85 + sin(f.a * 1.7 + i) * 0.14, cos(f.a) * 0.15);
            if (food) goal.copy(food);
            else if (r.held(t)) goal.copy(t.g.worldToLocal(r.finger(r.at(t.g).z + 0.2)));
            const off = goal.clone().sub(center);
            off.z = max(-0.2, min(0.2, off.z));
            off.clampLength(0, 0.34);
            goal.copy(center).add(off);
            const p = f.g.position,
              dx = goal.x - p.x;
            p.lerp(goal, min(1, dt * (food || r.held(t) ? 4 - i * 0.8 : 2)));
            f.g.rotation.y = mix(f.g.rotation.y, dx < 0 ? PI : 0, min(1, dt * 7));
            f.full = max(0, (f.full || 0) - dt);
            f.g.scale.setScalar(1 + sin(f.full * PI) * 0.4);
          });
        },
      };
    },
  },
  clock: {
    build(part) {
      const h = part([0, 0, 0]);
      h.box(0xf6c98f, [0.84, 0.86, 0.22], [0, 0, 0], [0, 0, 0], 0.08);
      for (const s of [-1, 1])
        h.box(0xff8fab, [0.74, 0.13, 0.36], [s * 0.27, 0.56, 0.02], [0, 0, -s * 0.72], 0.05);
      h.ball(WHITE, [0.3, 0.3, 0.05], [0, -0.1, 0.1]);
      around(12, 0.24, (x, y, a, i) =>
        h.ball(i % 3 ? 0xffc9d8 : RED, i % 3 ? 0.014 : 0.026, [x, y - 0.1, 0.15]),
      );
      h.ball(0x7a4a5a, [0.14, 0.14, 0.03], [0, 0.4, 0.1]);
      const hand = (long, thick, color) => {
        const p = part([0, -0.1, 0.165]);
        p.box(color, [thick, long, 0.02], [0, long / 2, 0], [0, 0, 0], 0.008);
        return p.g;
      };
      const hour = hand(0.14, 0.036, RED),
        minute = hand(0.21, 0.026, 0x5a4a9c);
      const bird = part([0, 0.4, 0.02], 'shiny');
      bird
        .ball(0xffe27a, [0.12, 0.12, 0.13])
        .ball(0xff9a3c, [0.035, 0.025, 0.06], [0, -0.01, 0.14])
        .ball(0xffc21f, [0.03, 0.06, 0.03], [0, 0.13, 0]);
      for (const s of [-1, 1]) bird.ball(0x3a1a26, 0.018, [s * 0.05, 0.03, 0.11]);
      const bob = part([0, -0.42, 0]);
      bob.tube(GOLD, [0.015, 0.015, 0.4], [0, -0.2, 0]).heart(RED, 0.95, [0, -0.44, 0.01]);
      return { hour, minute, bird: bird.g, bob: bob.g };
    },
    /* It shows the real time. A tap calls the bird, which counts the hour out loud. */
    play(t, r) {
      let left = 0,
        said = 0,
        beat = 0;
      return {
        tap() {
          if (left > 0) return;
          left = new Date().getHours() % 12 || 12;
          said = 0;
          beat = 0.2;
          r.pet.beside(t);
        },
        tick(dt) {
          if (left <= 0 || (beat -= dt) > 0) return;
          said++;
          left--;
          beat = 0.62;
          t.jump = 1;
          r.tell(`${said}`);
          r.tone(880, 0.16, 0.13, 'triangle', 860);
          r.tone(698, 0.24, 0.13, 'triangle', 690, 0.2);
          r.pet.dance(said % 2 ? 0.5 : -0.5);
          if (!left) {
            r.tell(`${said} o'clock`);
            r.pet.mood('love');
          }
          r.stay();
        },
        idle(dt) {
          const now = new Date(),
            m = now.getMinutes() + now.getSeconds() / 60;
          t.minute.rotation.z = (-m / 60) * 2 * PI;
          t.hour.rotation.z = (-((now.getHours() % 12) + m / 60) / 12) * 2 * PI;
          t.bob.rotation.z = sin(r.time * 3.2) * 0.22;
          t.jump = max(0, (t.jump || 0) - dt * 2);
          t.bird.position.z = 0.02 + sin(t.jump * PI) * 0.3;
        },
        leave() {
          left = 0;
        },
      };
    },
  },
  tent: {
    small: 0.86,
    build(part) {
      const s = part([0, 0, -0.1]);
      around(6, 0.52, (x, z, a, i) => {
        s.pipe(
          0xfff0d2,
          [
            [x * 1.1, 0, z * 1.1],
            [x * 0.55, 0.75, z * 0.55],
            [-x * 0.1, 1.55, -z * 0.1],
          ],
          0.025,
        );
      });
      s.tube(0xffb3cf, [0.05, 0.66, 1.3], [0, 0.66, -0.02]).star(GOLD, 0.8, [0, 1.62, 0]);
      for (const [y, r1] of [
        [0.32, 0.575],
        [0.62, 0.43],
        [0.9, 0.3],
      ])
        s.ring(WHITE, [r1, 0.028], [0, y, -0.02], [PI / 2, 0, 0]);
      s.ball(0x8a4a66, [0.27, 0.45, 0.13], [0, 0.32, 0.45], [-0.42, 0, 0]);
      for (const q of [-1, 1])
        s.ball(WHITE, [0.07, 0.42, 0.08], [q * 0.27, 0.33, 0.52], [-0.42, 0, -q * 0.3]);
      const door = part([0, 0.02, 0.85]);
      return { shell: s.g, doors: [door.g] };
    },
    play: hiding({ calls: 4 }),
  },
  drums: {
    build(part) {
      const keys = [];
      const drum = (x, y, z, rad, tall, c) => {
        const d = part([x, y, z]);
        d.tube(c, [rad, rad * 0.92, tall]).ball(0xfffaf0, [rad * 0.96, 0.05, rad * 0.96], [0, tall / 2, 0]);
        for (const s of [-1, 1]) d.ring(GOLD, [rad, 0.028], [0, (s * tall) / 2, 0], [PI / 2, 0, 0]);
        keys.push({ g: d.g });
      };
      drum(0, 0.3, 0.05, 0.38, 0.5, 0xff6f91);
      drum(-0.42, 0.66, -0.2, 0.22, 0.24, 0xffd43b);
      drum(0.42, 0.66, -0.2, 0.22, 0.24, 0x69c97a);
      const stand = part([0, 0, 0]);
      for (const x of [-0.42, 0.42]) stand.tube(GOLD, [0.025, 0.025, 0.56], [x, 0.28, -0.2]);
      stand.tube(GOLD, [0.02, 0.02, 1.05], [0, 0.55, -0.36]);
      const c = part([0, 1.08, -0.36], 'shiny');
      c.ball(0xffe27a, [0.32, 0.035, 0.32]).ball(GOLD, 0.05, [0, 0.03, 0]);
      c.g.rotation.x = 0.3;
      keys.push({ g: c.g });
      return { keys };
    },
    play: music({
      sink: 0.06,
      turns: 0.1,
      sound: (r, i, t) => {
        t.keys[i].g.scale.setScalar(1.08);
        setTimeout(() => t.keys[i].g.scale.setScalar(1), 90);
        if (i === 3) for (const f of [3100, 4300, 5200]) r.tone(f, 0.5, 0.025, 'square');
        else r.tone([130, 260, 330][i], 0.22, 0.24, 'triangle', [55, 150, 190][i]);
      },
    }),
  },
  rocker: {
    build(part) {
      const s = part([0, 0, 0]);
      for (const z of [-0.24, 0.24])
        s.ring(0xffc48a, [1.05, 0.045, 1.25], [0, 1.08, z], [0, 0, -PI / 2 - 0.625]);
      for (const x of [-0.3, 0.3])
        for (const z of [-0.19, 0.19]) s.tube(WHITE, [0.08, 0.07, 0.42], [x, 0.3, z], [0, 0, x * 0.4]);
      s.ball(WHITE, [0.48, 0.25, 0.27], [0, 0.6, 0]).ball(
        WHITE,
        [0.17, 0.32, 0.16],
        [0.42, 0.83, 0],
        [0, 0, -0.45],
      );
      s.ball(WHITE, [0.25, 0.18, 0.18], [0.64, 1.08, 0]).ball(0xffd6e2, [0.09, 0.09, 0.13], [0.82, 1.02, 0]);
      s.tube(GOLD, [0.005, 0.055, 0.32], [0.68, 1.36, 0], [0, 0, -0.3]);
      for (const z of [-1, 1]) {
        s.ball(0x3a1a26, [0.028, 0.038, 0.02], [0.68, 1.12, z * 0.165]).ball(
          0xff9fb0,
          [0.05, 0.03, 0.02],
          [0.76, 1.03, z * 0.135],
        );
        s.ball(WHITE, [0.05, 0.1, 0.04], [0.53, 1.27, z * 0.1]);
      }
      PASTEL.forEach((c, i) => {
        s.ball(c, [0.11, 0.11, 0.1], [0.47 - i * 0.055, 1.24 - i * 0.1, 0]);
        s.ball(c, [0.09, 0.12, 0.07], [-0.47 - sin(i * 0.55) * 0.11, 0.74 - i * 0.085, 0]);
      });
      s.ball(0xff8fab, [0.22, 0.05, 0.28], [-0.05, 0.83, 0]);
      const seat = part([-0.05, 0.82, 0]);
      s.g.add(seat.g);
      return { sway: s.g, seat: seat.g };
    },
    size: 0.8,
    play: swinging({ axis: 'z', pull: -0.006, speed: 3.4, high: 0.42 }),
  },

  /* ----- big ----- */
  cloud: {
    build(part) {
      const c = part([0, 0, 0.15]);
      for (const [x, y, s] of [
        [-0.42, -0.02, 0.27],
        [0.42, -0.02, 0.27],
        [-0.16, 0.16, 0.34],
        [0.2, 0.12, 0.32],
        [0, -0.08, 0.3],
      ])
        c.ball(WHITE, [s, s, s * 0.72], [x, y, 0]);
      c.face([0, 0, 0.23], 1.35, 0.04);
      const bow = part([0, -0.28, 0.02], 'shiny');
      BRIGHT.slice(0, 6).forEach((k, i) => bow.ring(k, [0.92 - i * 0.075, 0.04, PI], [0, 0, 0]));
      bow.g.rotation.z = PI;
      bow.g.scale.setScalar(0.01);
      return { cloud: c.g, bow: bow.g };
    },
    /* Each tap brings other weather down on the pet: rain, snow, a rainbow, falling stars. */
    play(t, r) {
      const WEATHER = ['rain', 'snow', 'rainbow', 'stars'];
      let at = -1,
        left = 0;
      return {
        tap() {
          at = (at + 1) % WEATHER.length;
          left = 4.5;
          t.puffed = 1;
          r.box([262, 784, 523, 1047][at], 0.12);
          r.pet.under(t, () => r.pet.mood(['shake', 'float', 'love', 'spin'][at]));
          if (WEATHER[at] === 'rainbow') r.tada();
          r.shade(WEATHER[at] === 'stars' ? 0.7 : WEATHER[at] === 'rain' ? 0.25 : 0);
          r.water(WEATHER[at] === 'rain');
        },
        tick(dt) {
          const was = left;
          left = max(0, left - dt);
          if (!left) {
            if (was) {
              r.shade(0);
              r.water(false);
            }
            return;
          }
          const from = r.pet.pos(rnd(-0.75, 0.75), 2.6, rnd(-0.2, 0.5)),
            w = WEATHER[at];
          if (w === 'rain' && random() < dt * 40) r.drop(from);
          if (w === 'snow' && random() < dt * 12)
            r.spark('puff', from, { vx: rnd(-0.2, 0.2), vy: -0.8, l: 2.8, s: 0.2 });
          if (w === 'stars' && random() < dt * 9) {
            r.spark('star', from, { vx: rnd(-0.4, 0.1), vy: -1.6, l: 1.5, s: rnd(0.16, 0.32) });
            r.box(note((random() * 9) | 0), 0.03);
          }
        },
        idle(dt) {
          t.puffed = max(0, (t.puffed || 0) - dt * 2);
          t.cloud.position.y = sin(r.time * 1.3) * 0.04;
          t.cloud.scale.setScalar(1 + sin(t.puffed * PI) * 0.12);
          swell(t.bow, left && WEATHER[at] === 'rainbow' ? 1 : 0.01, min(1, dt * 5));
        },
        leave() {
          left = 0;
          at = -1;
          r.shade(0);
          r.water(false);
        },
      };
    },
  },
  hoop: {
    build(part) {
      const b = part([0, 0.1, 0]);
      b.box(WHITE, [1.05, 0.8, 0.08], [0, 0.25, 0], [0, 0, 0], 0.035).star(0xffe27a, 1.7, [0, 0.34, 0.03]);
      const rim = part([0, -0.05, 0.34]);
      rim.ring(0xff6f91, [0.28, 0.035], [0, 0, 0], [PI / 2, 0, 0]);
      around(10, 0.26, (x, z) =>
        rim.tube(WHITE, [0.012, 0.012, 0.32], [x * 0.85, -0.16, z * 0.85], [-z * 0.6, 0, x * 0.6]),
      );
      const ball = part([0, 0, 0], 'shiny');
      ball
        .ball(0xffa94d, 0.19)
        .ring(0x7a4a35, [0.19, 0.009], [0, 0, 0])
        .ring(0x7a4a35, [0.19, 0.009], [0, 0, 0], [0, PI / 2, 0]);
      return { rim: rim.g, ball: ball.g };
    },
    /* Tap or flick up: the pet throws. It always goes in, the way there differs. Count the points. */
    play(t, r) {
      let fly = 0,
        score = 0,
        style = 0,
        from = V(0, 0, 0);
      const rest = () => t.g.worldToLocal(r.pet.pos(0, r.pet.on(t) ? 1.15 : 0, 0.35));
      const ground = V(0, 0, 0);
      const shoot = () => {
        if (fly) return;
        fly = 0.001;
        style = (random() * 3) | 0;
        from.copy(t.ball.position);
        r.pet.mood('hop');
        r.whoosh();
      };
      return {
        tap() {
          if (!r.pet.on(t)) {
            r.pet.under(t, () => r.pet.claim(t));
            return;
          }
          shoot();
        },
        tick(dt) {
          if (!fly) return;
          fly += dt * 1.25;
          const p = t.ball.position,
            top = t.rim.position;
          if (fly < 1) {
            p.lerpVectors(from, top, fly);
            p.y += sin(fly * PI) * (style === 1 ? 2 : 1.1) * (1 - fly * 0.25);
            if (style === 2) p.x += sin(fly * PI * 2) * 0.6;
            t.ball.rotation.x -= dt * 9;
          } else if (fly < 1.9) {
            if (!t.in) {
              t.in = 1;
              score++;
              r.tell(`${score}`);
              r.box(note(score), 0.14);
              r.box(note(score + 2), 0.1);
              r.burst('star', r.at(t.rim), score % 5 ? 5 : 16);
              if (score % 5 === 0) r.tada();
              r.pet.mood(score % 5 ? 'hop' : 'love');
            }
            p.lerpVectors(top, rest(), min(1, (fly - 1) / 0.9));
            p.y -= sin(((fly - 1) / 0.9) * PI) * 0.2;
          } else {
            fly = 0;
            t.in = 0;
          }
        },
        idle(dt) {
          if (fly) return;
          if (r.pet.on(t)) return void t.ball.position.lerp(rest(), min(1, dt * 9));
          // Waits on top of the board until somebody plays.
          ground.set(0.36, 0.95, 0.04);
          t.ball.position.lerp(ground, min(1, dt * 6));
        },
        leave() {
          fly = score = t.in = 0;
        },
      };
    },
  },
  trampoline: {
    build(part) {
      const f = part([0, 0, 0]);
      f.ring(0xff8fab, [0.66, 0.09], [0, 0.38, 0], [PI / 2, 0, 0]);
      around(6, 0.62, (x, z, a, i) =>
        f.tube(PASTEL[i], [0.045, 0.055, 0.38], [x, 0.19, z]).ball(WHITE, 0.07, [x, 0.03, z]),
      );
      around(6, 0.66, (x, z, a, i) => f.star(i % 2 ? WHITE : GOLD, 0.5, [x, 0.46, z], [-1.2, 0, 0]));
      const mat = part([0, 0.38, 0]);
      mat.ball(0x9fd4ff, [0.6, 0.035, 0.6]).ball(0xcfeaff, [0.4, 0.037, 0.4]).ball(WHITE, [0.2, 0.039, 0.2]);
      const seat = part([0, 0.4, 0]);
      return { mat: mat.g, seat: seat.g };
    },
    /* Tap as the pet lands, and it goes higher each time. */
    play(t, r) {
      let v = 0,
        y = 0,
        level = 0,
        last = -9,
        on = false,
        dent = 0;
      return {
        tap() {
          last = r.time;
          if (on) return;
          r.pet.hop(t, t.seat, () => {
            on = true;
            y = 0;
            v = 4;
            level = 0;
            r.pet.sit(t.seat);
          });
        },
        tick(dt) {
          if (!on) return;
          v -= 11 * dt;
          y += v * dt;
          if (y <= 0) {
            y = 0;
            const timed = r.time - last < 0.5;
            level = timed ? min(7, level + 1) : max(0, level - 1);
            v = 2.9 + level * 0.72;
            dent = 1;
            r.tone(240 + level * 90, 0.16, 0.13, 'sine', 420 + level * 130);
            if (timed) r.spark('heart', r.pet.pos(0, 0.9, 0.4));
            if (level >= 5) {
              r.pet.mood('spin');
              r.burst('star', r.pet.pos(0, 0.8, 0.3), 7);
            }
          }
          t.seat.position.y = 0.4 + y - sin(dent * PI) * 0.12;
        },
        idle(dt) {
          dent = max(0, dent - dt * 4);
          t.mat.position.y = 0.38 - sin(dent * PI) * 0.16;
        },
        leave() {
          on = false;
          t.seat.position.y = 0.4;
        },
      };
    },
  },
  swing: {
    size: 0.9,
    build(part) {
      const f = part([0, 0, 0]);
      for (const x of [-0.72, 0.72]) {
        for (const z of [-0.42, 0.42])
          f.pipe(
            0xf6c98f,
            [
              [x, 0, z],
              [x, 1, z * 0.45],
              [x, 2, 0],
            ],
            0.055,
          );
        f.ball(0xff9fc0, 0.1, [x, 2.02, 0]);
      }
      f.tube(0xf6c98f, [0.055, 0.055, 1.44], [0, 2, 0], [0, 0, PI / 2]);
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 0.2;
        f.ball(0x86cb70, [0.11, 0.07, 0.09], [x + 0.08, 2.05, 0.02]);
        for (let j = 0; j < 5; j++)
          f.ball(PASTEL[i % 6], 0.042, [x + sin(j * 1.257) * 0.055, 2.05 + cos(j * 1.257) * 0.055, 0.1]);
        f.ball(GOLD, 0.03, [x, 2.05, 0.13]);
      }
      const s = part([0, 1.98, 0]);
      for (const x of [-0.42, 0.42]) s.tube(0xfff0d2, [0.018, 0.018, 1.5], [x, -0.75, 0]);
      s.box(0xff8fab, [0.98, 0.09, 0.4], [0, -1.5, 0], [0, 0, 0], 0.04);
      const seat = part([0, -1.46, 0]);
      s.g.add(seat.g);
      return { sway: s.g, seat: seat.g };
    },
    play: swinging({ axis: 'x', pull: -0.008, speed: 2.9, high: 0.85, calmTo: 0.1 }),
  },
  mushroom: {
    small: 0.5,
    build(part) {
      const s = part([0, 0, 0]);
      s.ball(0xfff0dc, [0.62, 0.7, 0.52], [0, 0.55, -0.1]).ball(0xff6f7f, [0.92, 0.5, 0.74], [0, 1.28, -0.1]);
      s.ball(0xffe3d4, [0.8, 0.1, 0.62], [0, 1.03, -0.08]);
      for (const [x, y, z, q] of [
        [-0.5, 1.45, 0.4, 0.13],
        [0.1, 1.68, 0.28, 0.16],
        [0.56, 1.36, 0.42, 0.12],
        [-0.12, 1.32, 0.63, 0.09],
      ])
        s.ball(WHITE, [q, q, q * 0.6], [x, y, z], [-0.5, 0, 0]);
      const doors = [
        [0, 0.02, 0.46],
        [-0.42, 0.56, 0.3],
        [0.42, 0.56, 0.3],
      ].map(([x, y, z], i) => {
        s.ball(
          0x7a4a5a,
          i ? [0.17, 0.18, 0.1] : [0.2, 0.32, 0.1],
          [x * 0.88, i ? 0.74 : 0.26, z - 0.1 + (i ? 0.03 : 0)],
          [0, x, 0],
        );
        s.ring(
          GOLD,
          [i ? 0.18 : 0.21, 0.035, i ? 2 * PI : PI],
          [x * 0.9, i ? 0.74 : 0.34, z - 0.05],
          [0, x, 0],
        );
        return part([x, y, z + 0.12]).g;
      });
      s.ball(0x86cb70, [0.16, 0.12, 0.12], [-0.62, 0.08, 0.25]).ball(
        0x86cb70,
        [0.16, 0.12, 0.12],
        [0.62, 0.08, 0.25],
      );
      return { shell: s.g, doors };
    },
    play: hiding({ calls: 2 }),
  },
  projector: {
    build(part) {
      const b = part([0, 0, 0]);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * 2 * PI + 0.5;
        b.tube(
          0x7a68c8,
          [0.035, 0.045, 0.62],
          [sin(a) * 0.24, 0.28, cos(a) * 0.24],
          [cos(a) * -0.45, 0, sin(a) * 0.45],
        );
      }
      const head = part([0, 0.86, 0], 'shiny');
      head.ball(0x8f7fe0, 0.36).ring(GOLD, [0.36, 0.035], [0, 0, 0], [PI / 2 - 0.3, 0, 0]);
      head.face([0, -0.02, 0.36], 1, 0.06);
      around(5, 0.2, (x, z) => head.star(0xfff0a8, 0.42, [x, 0.26, z], [-1, 0, 0]));
      return { head: head.g };
    },
    /* The room goes dark and stars turn on the walls. She spins them, and catches falling ones. */
    play(t, r) {
      let on = false,
        spin = 0.25,
        beat = 0;
      const stars = [],
        dome = new T.Group();
      const glow = r.glow(t.head, 2.4, 0.45);
      const light = () => {
        on = true;
        r.shade(1);
        glow(0xfff0a8);
        dome.position.set(0, 2.2, 0.4);
        for (let i = 0; i < 34; i++) {
          const s = r.sprite(i % 6 ? 'star' : 'heart'),
            a = (i / 34) * 2 * PI + rnd(0, 0.3);
          s.position.set(sin(a) * 2.4, rnd(-1.4, 2.4), cos(a) * 2.4);
          s.userData.s = rnd(0.16, 0.36);
          dome.add(s);
          stars.push(s);
        }
        r.scene.add(dome);
        r.tada();
        r.pet.beside(t, () => r.pet.mood('float'));
      };
      const dark = () => {
        on = false;
        r.shade(0);
        glow(null);
        for (const s of stars) s.material.dispose();
        dome.clear();
        stars.length = 0;
        r.scene.remove(dome);
      };
      return {
        far: true, // once it is dark, she may touch the stars
        tap(onToy) {
          if (!on) {
            if (onToy) light();
            return;
          }
          if (onToy) return dark();
          const s = stars.find((s) => s.userData.s && r.touches(r.at(s), 0.3));
          if (!s) return;
          s.userData.s = 0;
          r.box(note(beat++), 0.1);
          r.burst('star', r.at(s), 5);
          r.pet.mood('hop');
          if (stars.every((s) => !s.userData.s || r.at(s).z > 1)) stars.forEach((s) => (s.userData.s = 0.28));
        },
        drag(dx) {
          spin = max(-3, min(3, spin + dx * 0.012));
        },
        tick(dt) {
          if (!on) return;
          spin = mix(spin, 0.25, dt * 0.5);
          dome.rotation.y += spin * dt;
          t.head.rotation.y += spin * dt;
          stars.forEach((s, i) => {
            const near = r.at(s).z > 1.4; // never between her and the room
            swell(
              s,
              near ? 0.001 : max(0.001, s.userData.s * (1 + sin(r.time * 3 + i) * 0.2)),
              min(1, dt * 8),
            );
          });
          if (random() < dt * 0.4)
            r.spark('star', V(rnd(-1.8, 1.8), 4.6, -1.5), { vx: rnd(-1, 1), vy: -1.7, l: 1.8 });
        },
        leave() {
          if (on) dark();
          t.head.rotation.y = 0;
        },
      };
    },
  },
  slide: {
    build(part) {
      const s = part([0, 0, 0]),
        track = [
          [-0.5, 1.5, -0.35],
          [-0.2, 1.36, -0.3],
          [0.25, 0.98, -0.1],
          [0.42, 0.62, 0.25],
          [0.2, 0.3, 0.6],
          [-0.15, 0.14, 0.9],
        ];
      PASTEL.forEach((c, i) => {
        const o = (i - 2.5) * 0.105;
        s.pipe(
          c,
          track.map(([x, y, z], n) => [
            x + o * [0.1, 0.25, 0.6, 0.98, 0.9, 0.7][n],
            y,
            z + o * [1, 0.95, 0.75, 0.15, -0.4, -0.7][n],
          ]),
          0.062,
        );
      });
      for (const z of [-0.6, -0.12])
        s.tube(0xfff0d2, [0.04, 0.045, 1.9], [-0.62, 0.95, z]).ball(GOLD, 0.08, [-0.62, 1.93, z]);
      for (let i = 0; i < 5; i++)
        s.tube(0xff9fc0, [0.032, 0.032, 0.48], [-0.62, 0.25 + i * 0.27, -0.36], [PI / 2, 0, 0]);
      s.box(0xffe27a, [0.36, 0.07, 0.56], [-0.5, 1.46, -0.36], [0, 0, 0], 0.03).ball(
        WHITE,
        [0.4, 0.09, 0.3],
        [-0.25, 0.05, 1.05],
      );
      for (const x of [-0.55, 0.05]) s.ball(WHITE, 0.15, [x, 0.07, 1.05]);
      s.tube(0xfff0d2, [0.04, 0.045, 0.8], [0.42, 0.36, 0.1]);
      const seat = part([-0.5, 1.55, -0.35]);
      return { seat: seat.g, track: new T.CatmullRomCurve3(track.map((p) => V(p[0], p[1] + 0.06, p[2]))) };
    },
    /* Up the ladder and down the rainbow, each time another way. */
    play(t, r) {
      const WAYS = ['sit', 'belly', 'back', 'twirl'];
      let step = 'off',
        at = 0,
        way = -1,
        again = false,
        rung = 0;
      const climb = () => {
        step = 'climb';
        at = 0;
        rung = 0;
        way = (way + 1) % WAYS.length;
        again = false;
        t.seat.rotation.set(0, 0, 0);
        t.seat.position.set(-0.95, 0.05, -0.2);
        r.pet.sit(t.seat, { turn: true, size: 0.85 });
      };
      return {
        tap() {
          if (step === 'off') {
            step = 'walk';
            r.pet.hop(t, r.at(t.g, -0.95, 0, 0), climb);
          } else again = true;
        },
        tick(dt) {
          const s = t.seat;
          if (step === 'climb') {
            at += dt * (again ? 1.7 : 1.1);
            const q = min(1, at);
            s.position.set(mix(-0.9, -0.5, max(0, q * 2 - 1)), 0.05 + q * 1.5, -0.35);
            s.position.y += abs(sin(q * PI * 5)) * 0.07;
            const now = Math.floor(q * 5);
            if (now !== rung) r.box(note((rung = now)), 0.09);
            if (q === 1) {
              step = 'slide';
              at = 0;
              r.pet.joy();
              r.tone(1300, 1, 0.1, 'sine', 300);
              r.squeak(1.7);
            }
          } else if (step === 'slide') {
            at = min(1, at + dt * (0.35 + at * 1.3));
            t.track.getPointAt(at, s.position);
            const w = WAYS[way];
            if (w === 'belly') s.rotation.x = 0.9;
            if (w === 'back') s.rotation.y = PI;
            if (w === 'twirl') s.rotation.y = at * 4 * PI;
            if (random() < dt * 16) r.spark('star', r.pet.pos(0, 0.5, 0), { s: 0.18, l: 0.6 });
            if (at === 1) {
              step = 'land';
              at = 0;
              s.rotation.set(0, 0, 0);
              for (let i = 0; i < 8; i++)
                r.spark('puff', r.pet.pos(rnd(-0.4, 0.4), 0.1, 0.2), { s: 0.4, l: 0.6 });
              r.tone(170, 0.2, 0.15, 'sine', 90);
              r.pet.mood(way % 2 ? 'spin' : 'love');
            }
          } else if (step === 'land' && (at += dt) > 0.8 && again) {
            step = 'walk';
            r.pet.hop(t, r.at(t.g, -0.95, 0, 0), climb);
          }
        },
        leave() {
          step = 'off';
          t.seat.rotation.set(0, 0, 0);
        },
      };
    },
  },
  piano: {
    build(part) {
      const b = part([0, 0, 0]);
      b.box(0xffb3cf, [1.4, 0.9, 0.42], [0, 0.6, -0.22], [0, 0, 0], 0.09).box(
        0xff93b9,
        [1.5, 0.1, 0.5],
        [0, 1.07, -0.22],
        [0, 0, 0],
        0.045,
      );
      b.box(0xff93b9, [1.42, 0.14, 0.5], [0, 0.46, 0.16], [0, 0, 0], 0.05);
      for (const x of [-0.6, 0.6]) b.tube(0xff93b9, [0.06, 0.045, 0.42], [x, 0.21, 0.3]);
      for (const x of [-1, 1]) b.heart(WHITE, 1, [x * 0.4, 0.83, 0]);
      b.star(GOLD, 1, [0, 0.83, 0])
        .ball(0xcdb4ff, [0.1, 0.14, 0.1], [-0.5, 1.2, -0.2])
        .ball(WHITE, 0.07, [-0.5, 1.38, -0.2]);
      const keys = [];
      for (let i = 0; i < 7; i++) {
        const k = part([(i - 3) * 0.185, 0.55, 0.19], 'shiny');
        k.box(
          i % 2 ? WHITE : [0xffd6e2, 0xfff0a8, 0xc6f0df, 0xd6ebff][i / 2],
          [0.165, 0.08, 0.4],
          [0, 0, 0],
          [0, 0, 0],
          0.025,
        );
        k.g.rotation.x = 0.1;
        keys.push({ g: k.g });
      }
      return { keys };
    },
    play: music({ sound: (r, i) => r.box(note(i), 0.17) }),
  },
  train: {
    size: 0.82,
    build(part) {
      const track = part([0, 0, 0]);
      track.ball(0xe9d6ff, [0.72, 0.03, 0.5], [0, 0.02, 0]);
      const wheels = (p, n = 2) => {
        for (const z of [-0.19, 0.19])
          for (let i = 0; i < n; i++)
            p.tube(0x6a5bc0, [0.11, 0.11, 0.06], [(i - (n - 1) / 2) * 0.32, 0.11, z], [PI / 2, 0, 0]);
      };
      const e = part([0.3, 0, 0]);
      e.box(0xff6f91, [0.62, 0.3, 0.4], [0, 0.3, 0], [0, 0, 0], 0.1).tube(
        0x4dabf7,
        [0.17, 0.17, 0.3],
        [0.22, 0.42, 0],
        [0, 0, PI / 2],
      );
      e.tube(GOLD, [0.09, 0.05, 0.2], [0.26, 0.66, 0]).ball(0xfff3c4, 0.07, [0.4, 0.42, 0]);
      for (const z of [-1, 1]) e.ball(0x3a1a26, [0.02, 0.035, 0.03], [0.38, 0.49, z * 0.09]);
      wheels(e);
      const cars = [0xffd43b, 0x69c97a].map((c, i) => {
        const p = part([-0.32 - i * 0.55, 0, 0]);
        p.box(c, [0.46, 0.24, 0.38], [0, 0.27, 0], [0, 0, 0], 0.07);
        if (i) for (const x of [-0.12, 0.1]) p.ball(0xf0405c, 0.11, [x, 0.42, 0]);
        else
          p.heart(WHITE, 0.7, [0, 0.26, 0.18])
            .ball(0xcdb4ff, 0.13, [-0.08, 0.42, 0])
            .ball(0x9fd4ff, 0.11, [0.11, 0.42, 0.03]);
        wheels(p);
        return p.g;
      });
      const seat = part([-0.12, 0.42, 0]);
      e.g.add(seat.g);
      return { all: [e.g, ...cars], seat: seat.g, stack: e.g };
    },
    /* The pet drives it right around the room. Each tap is a toot and a bit more steam. */
    play(t, r) {
      let on = 0,
        run = false,
        speed = 0,
        way = 0,
        chug = 0;
      const homes = t.all.map((c) => c.position.clone());
      /* An egg-shaped lap around the middle of the room. */
      const lap = (a, out) => t.g.worldToLocal(out.set(sin(a) * 0.95, 0, 1.05 - cos(a) * 1.5));
      const a = V(0, 0, 0),
        b = V(0, 0, 0);
      return {
        tap() {
          for (const f of [440, 554, 659]) r.tone(f, 0.45, 0.06, 'square', f * 0.99);
          speed = min(2.6, speed + 0.6);
          if (!run && !r.pet.on(t))
            r.pet.hop(t, t.seat, () => {
              r.pet.sit(t.seat, { size: 0.62, turn: true });
              run = true;
              way = 0;
            });
        },
        tick(dt) {
          if (!run) return;
          speed = max(0.9, speed - dt * 0.12);
          way += speed * dt;
          r.stay(way < 2 * PI * 3);
          if ((chug -= dt * speed) < 0) {
            chug = 0.34;
            r.tone(150, 0.06, 0.07, 'square', 90);
            r.spark('puff', r.at(t.stack, 0.26, 0.85, 0), { s: 0.34, vx: 0, vy: 0.7, l: 0.9 });
          }
          if (random() < dt * 0.5) r.pet.joy();
        },
        idle(dt) {
          on = mix(on, run ? 1 : 0, min(1, dt * 2.2));
          t.all.forEach((c, i) => {
            const p = way - i * 0.42;
            lap(p, a);
            lap(p + 0.05, b);
            c.position.lerpVectors(homes[i], a, on);
            const turn = -Math.atan2(b.z - a.z, b.x - a.x);
            c.rotation.y = on > 0.02 ? turn * min(1, on * 1.4) : 0;
          });
        },
        leave() {
          run = false;
          speed = 0;
        },
      };
    },
  },

  /* ----- dream ----- */
  fountain: {
    size: 1.15,
    build(part) {
      const s = part([0, 0, 0]);
      s.tube(0xf4e6ff, [0.7, 0.6, 0.24], [0, 0.12, 0]).ring(
        WHITE,
        [0.68, 0.06],
        [0, 0.25, 0],
        [PI / 2, 0, 0],
      );
      s.ball(0x9fe0ff, [0.62, 0.04, 0.62], [0, 0.23, 0]).tube(0xf4e6ff, [0.1, 0.16, 0.5], [0, 0.45, 0]);
      s.tube(WHITE, [0.36, 0.14, 0.14], [0, 0.72, 0]).ball(0x9fe0ff, [0.32, 0.03, 0.32], [0, 0.79, 0]);
      around(8, 0.69, (x, z, a, i) => s.heart(PASTEL[i % 6], 0.42, [x, 0.13, z], [0, a, 0]));
      // A little unicorn sits on top.
      s.ball(WHITE, [0.14, 0.16, 0.13], [0, 0.94, 0])
        .ball(WHITE, [0.15, 0.14, 0.14], [0, 1.16, 0.02])
        .face([0, 1.16, 0.155], 0.55, 0.02);
      s.tube(GOLD, [0.004, 0.032, 0.18], [0, 1.36, 0.05]);
      PASTEL.slice(0, 4).forEach((c, i) => s.ball(c, 0.06, [-0.12 + i * 0.03, 1.28 - i * 0.09, -0.05]));
      const top = part([0, 1.45, 0]);
      return { top: top.g };
    },
    /* Her finger leads the water: up is higher, sideways bends it. The pet runs through it. */
    play(t, r) {
      let on = false,
        power = 0,
        bend = 0,
        n = 0,
        next = 0;
      return {
        tap() {
          if (!on) {
            on = true;
            power = 1;
            r.water(true);
            r.tada();
            r.pet.beside(t, () => r.pet.mood('love'));
            return;
          }
          power = min(2, power + 0.5);
          r.box(note(Math.round(power * 4)), 0.1);
          r.pet.mood(power > 1.6 ? 'spin' : 'shake');
        },
        drag(dx, dy) {
          if (!on) return;
          power = max(0.4, min(2, power - dy * 0.012));
          bend = max(-1.6, min(1.6, bend + dx * 0.02));
          if (random() < 0.1) r.box(note(Math.round(power * 4)), 0.05);
        },
        tick(dt) {
          if (!on) return;
          bend = mix(bend, 0, dt * 0.6);
          power = mix(power, 1, dt * 0.25);
          if ((next -= dt) > 0) return;
          next = 0.035;
          n++;
          const a = (n * 2.4) % (2 * PI);
          r.jet(r.at(t.top), PASTEL[n % 6], {
            vx: sin(a) * 0.7 + bend,
            vy: 2 + power * 1.5,
            vz: cos(a) * 0.7,
            g: 6,
            l: 0.75 + power * 0.35,
          });
        },
        leave() {
          on = false;
          r.water(false);
        },
      };
    },
  },
  carousel: {
    size: 1.1,
    build(part) {
      const s = part([0, 0, 0]);
      s.tube(0xffe3ee, [0.82, 0.86, 0.14], [0, 0.07, 0]).ring(
        GOLD,
        [0.83, 0.035],
        [0, 0.14, 0],
        [PI / 2, 0, 0],
      );
      const turn = part([0, 0.14, 0]);
      turn.tube(0xfff0c4, [0.1, 0.1, 1.5], [0, 0.75, 0]);
      const roof = part([0, 1.62, 0]);
      roof
        .tube(0xffb3cf, [0.08, 0.92, 0.46], [0, 0.22, 0])
        .star(GOLD, 0.9, [0, 0.62, 0])
        .ring(WHITE, [0.9, 0.05], [0, 0, 0], [PI / 2, 0, 0]);
      around(12, 0.9, (x, z, a, i) => roof.ball(PASTEL[i % 6], 0.09, [x, -0.05, z]));
      turn.g.add(roof.g);
      const horses = [];
      around(3, 0.55, (x, z, a, i) => {
        const h = part([x, 0.35, z]);
        h.tube(GOLD, [0.018, 0.018, 1.3], [0, 0.45, 0]);
        h.ball(WHITE, [0.22, 0.12, 0.12])
          .ball(WHITE, [0.08, 0.15, 0.08], [0.2, 0.12, 0], [0, 0, -0.5])
          .ball(WHITE, [0.12, 0.085, 0.085], [0.3, 0.24, 0]);
        h.tube(GOLD, [0.003, 0.025, 0.15], [0.32, 0.38, 0], [0, 0, -0.3]);
        for (const q of [-1, 1]) {
          h.ball(0x3a1a26, 0.015, [0.33, 0.26, q * 0.075]);
          for (const p of [-1, 1]) h.ball(WHITE, [0.035, 0.11, 0.035], [p * 0.13, -0.14, q * 0.06]);
        }
        for (let n = 0; n < 4; n++)
          h.ball(PASTEL[(n + i * 2) % 6], 0.055, [0.2 - n * 0.04, 0.3 - n * 0.08, 0]).ball(
            PASTEL[(n + i * 2 + 1) % 6],
            0.045,
            [-0.23 - n * 0.02, 0.05 - n * 0.06, 0],
          );
        h.g.rotation.y = a;
        turn.g.add(h.g);
        horses.push(h.g);
      });
      const seat = part([0, 0.1, 0]);
      horses[0].add(seat.g);
      return { turn: turn.g, horses, seat: seat.g };
    },
    /* A real music box: it plays only while it turns, faster when she swipes. */
    play(t, r) {
      let speed = 0,
        beat = 0;
      return {
        tap() {
          speed = min(3.4, speed + 1.1);
          if (!r.pet.on(t))
            r.pet.hop(t, t.seat, () => r.pet.sit(t.seat, { size: 0.55, turn: true, face: PI / 2 }));
        },
        drag(dx) {
          speed = min(4, max(-4, speed + dx * 0.014));
        },
        idle(dt) {
          speed *= 1 - dt * 0.13;
          if (abs(speed) < 0.12) speed = 0;
          t.turn.rotation.y += speed * dt;
          t.horses.forEach((h, i) => {
            h.position.y = 0.38 + sin(t.turn.rotation.y * 2 + i * 2.1) * 0.11;
          });
          const now = Math.floor(t.turn.rotation.y / 0.5);
          if (now === beat) return;
          beat = now;
          r.box(WALTZ[((now % 12) + 12) % 12], 0.1);
          if (abs(speed) > 2.4) r.spark('star', r.at(t.turn, rnd(-0.8, 0.8), 1.7, 0.6), { s: 0.2 });
          if (now % 6 === 0 && r.pet.on(t)) r.pet.joy();
          if (speed) r.stay(abs(speed) > 0.4);
        },
      };
    },
  },
  rocket: {
    size: 1.1,
    build(part) {
      part([0, 0, 0])
        .tube(0xdcd2f7, [0.6, 0.68, 0.12], [0, 0.06, 0])
        .ring(GOLD, [0.6, 0.03], [0, 0.12, 0], [PI / 2, 0, 0]);
      const b = part([0, 0.12, 0], 'shiny');
      b.ball(WHITE, [0.44, 0.86, 0.44], [0, 0.98, 0]).ball(0xff6f91, [0.31, 0.34, 0.31], [0, 1.62, 0]);
      b.ring(0x4dabf7, [0.41, 0.05], [0, 0.6, 0], [PI / 2, 0, 0]).tube(
        0x8a7fc0,
        [0.24, 0.32, 0.18],
        [0, 0.17, 0],
      );
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * 2 * PI + PI / 3;
        b.ball(
          0xff6f91,
          [0.09, 0.34, 0.2],
          [sin(a) * 0.42, 0.34, cos(a) * 0.42],
          [0.25 * cos(a), a, -0.25 * sin(a)],
        );
      }
      b.ring(GOLD, [0.27, 0.045], [0, 1.08, 0.43]).ball(0x5a4a8c, [0.26, 0.26, 0.1], [0, 1.08, 0.4]);
      const chute = part([0, 1.95, 0]);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 2 * PI;
        chute.ball(PASTEL[i], [0.36, 0.3, 0.36], [sin(a) * 0.36, 0.75, cos(a) * 0.36]);
        chute.tube(
          WHITE,
          [0.01, 0.01, 0.75],
          [sin(a) * 0.28, 0.35, cos(a) * 0.28],
          [cos(a) * 0.6, 0, -sin(a) * 0.6],
        );
      }
      b.g.add(chute.g);
      chute.g.scale.setScalar(0.01);
      const seat = part([0, 0.88, 0.42]);
      b.g.add(seat.g);
      return { ship: b.g, chute: chute.g, seat: seat.g };
    },
    /* Hold to count down, let go to lift off. It comes back under a rainbow parachute. */
    play(t, r) {
      let step = 'off',
        charge = 0,
        y = 0,
        v = 0,
        said = 0;
      return {
        tap() {
          if (step === 'off') {
            step = 'board';
            r.pet.hop(t, t.seat, () => {
              r.pet.sit(t.seat, { size: 0.38 });
              step = 'ready';
              charge = said = 0;
            });
          }
        },
        up() {
          if (step === 'ready' && charge > 0.3) charge = max(charge, 0.3);
        },
        tick(dt) {
          const ship = t.ship;
          if (step === 'ready') {
            // Counts down by itself, twice as fast while she holds it.
            charge += dt * (r.held() ? 1.6 : 0.9);
            const n = 3 - Math.floor(charge / 0.7);
            if (n !== said && n > 0) {
              said = n;
              r.tell(`${n}`);
              r.tone(300 + (3 - n) * 110, 0.2, 0.14, 'square');
            }
            ship.position.x = sin(r.time * 50) * 0.012 * charge;
            if (random() < dt * 20 * charge)
              r.spark('puff', r.at(t.g, rnd(-0.4, 0.4), 0.15, 0.4), {
                s: 0.4,
                vy: 0.2,
                vx: rnd(-1, 1),
                l: 0.8,
              });
            if (n <= 0) {
              step = 'up';
              v = 0.4;
              y = 0;
              r.tell('');
              r.tone(120, 1.8, 0.2, 'sawtooth', 900);
              r.pet.joy();
            }
          } else if (step === 'up') {
            v += dt * 5.5;
            y += v * dt;
            r.stay();
            for (let i = 0; i < 2; i++)
              r.spark(i ? 'star' : 'puff', r.at(ship, rnd(-0.15, 0.15), 0, 0.1), {
                s: 0.4,
                vy: -1.6,
                vx: rnd(-0.5, 0.5),
                l: 0.7,
              });
            if (y > 7) {
              step = 'space';
              v = 1.6;
              r.shade(1);
              for (let i = 0; i < 22; i++)
                r.spark(i % 4 ? 'star' : 'heart', V(rnd(-2, 2), rnd(1, 5), rnd(-1.5, 1)), {
                  vx: rnd(-0.2, 0.2),
                  vy: rnd(-0.1, 0.3),
                  l: rnd(1.4, 2.4),
                  s: rnd(0.16, 0.4),
                });
              r.tada();
            }
          } else if (step === 'space') {
            r.stay();
            if ((v -= dt) < 0) {
              step = 'down';
              r.shade(0);
            }
          } else if (step === 'down') {
            r.stay();
            y = max(0, y - dt * (1 + min(1.8, y * 0.5)));
            ship.position.x = sin(y * 1.4) * 0.35 * min(1, y);
            ship.rotation.z = -sin(y * 1.4) * 0.12 * min(1, y);
            if (y === 0) {
              step = 'landed';
              r.tone(150, 0.25, 0.16, 'sine', 80);
              r.burst('star', r.at(t.g, 0, 1, 0.5), 14);
              r.tada();
              r.pet.hop(t, r.pet.spot(t), () => {
                r.pet.mood('love');
                step = 'off';
              });
            }
          }
          ship.position.y = 0.12 + y;
          swell(t.chute, step === 'down' && y > 0.05 ? 1 : 0.01, min(1, dt * 6));
        },
        leave() {
          step = 'off';
          y = 0;
          t.ship.position.set(0, 0.12, 0);
          t.ship.rotation.z = 0;
          t.chute.scale.setScalar(0.01);
          r.shade(0);
        },
      };
    },
  },
  /* Won from a super boss. The pet rides on its back, and every tap is a beat of its wings. */
  bigunicorn: {
    size: 1.05,
    build(part) {
      const s = part([0, 0, 0]);
      for (const x of [-0.42, 0.34])
        for (const z of [-0.23, 0.23]) {
          s.tube(WHITE, [0.15, 0.14, 0.5], [x, 0.34, z]);
          s.ball(0xffb3cf, [0.16, 0.11, 0.16], [x, 0.11, z]);
        }
      s.ball(WHITE, [0.74, 0.44, 0.45], [-0.02, 0.8, 0]).ball(
        WHITE,
        [0.3, 0.46, 0.3],
        [0.52, 1.14, 0],
        [0, 0, -0.4],
      );
      s.ball(WHITE, [0.44, 0.38, 0.38], [0.74, 1.56, 0]).ball(0xffe3ec, [0.19, 0.18, 0.25], [1.08, 1.44, 0]);
      for (const z of [-1, 1]) {
        s.ball(0x3a1a26, [0.05, 0.075, 0.035], [0.93, 1.62, z * 0.315]);
        s.ball(WHITE, [0.018, 0.024, 0.014], [0.95, 1.65, z * 0.348]);
        s.ball(0xff9fb0, [0.07, 0.045, 0.03], [0.98, 1.47, z * 0.29]);
        s.ball(WHITE, [0.07, 0.16, 0.06], [0.58, 1.95, z * 0.2], [z * 0.25, 0, 0.2]);
      }
      PASTEL.forEach((c, i) => {
        s.ball(c, [0.19, 0.17, 0.17], [0.72 - i * 0.1, 1.94 - i * 0.17 - (i > 3 ? 0.02 : 0), 0]);
        s.ball(c, [0.16, 0.17, 0.13], [-0.74 - sin(i * 0.6) * 0.16, 0.98 - i * 0.13, 0]);
      });
      const horn = part([0.86, 1.88, 0], 'gloss');
      horn.tube(0xfff0c4, [0.005, 0.085, 0.5], [0, 0.22, 0]);
      for (let i = 0; i < 4; i++)
        horn.ring(GOLD, [0.08 * (1 - i * 0.2), 0.014], [0, 0.02 + i * 0.1, 0], [PI / 2, 0, 0]);
      horn.g.rotation.z = -0.35;
      s.g.add(horn.g);
      const wings = [-1, 1].map((side) => {
        const w = part([0.08, 1.02, side * 0.36]);
        PASTEL.forEach((c, i) =>
          w.ball(
            c,
            [0.44 - i * 0.045, 0.1, 0.06],
            [-0.3 + i * 0.02, 0.42 - i * 0.1, side * 0.05],
            [0, 0, -0.75 + i * 0.16],
          ),
        );
        s.g.add(w.g);
        return w.g;
      });
      s.ball(0xff8fab, [0.3, 0.06, 0.34], [-0.08, 1.22, 0]);
      const seat = part([-0.08, 1.24, 0]);
      s.g.add(seat.g);
      s.g.rotation.y = -0.35;
      return { unicorn: s.g, wings, seat: seat.g };
    },
    play(t, r) {
      let high = 0,
        speed = 0,
        beat = 0,
        song = 0;
      return {
        tap() {
          if (!r.pet.isOn(t)) return r.pet.hop(t, t.seat, () => r.pet.sit(t.seat, { size: 0.72, face: 0.3 }));
          speed = min(3.4, speed + 2.4);
          beat = 1;
          r.whoosh();
          r.box(note(song++), 0.08);
          for (let i = 0; i < 10; i++)
            r.jet(r.at(t.unicorn, rnd(-0.9, -0.5), rnd(0.5, 1.1), rnd(-0.2, 0.2)), PASTEL[i % 6], {
              ...{ vx: rnd(-1.6, -0.5), vy: rnd(-0.6, 0.5), vz: 0, g: 0.5, l: 1.3, s: 0.05 },
            });
          r.spark('star', r.at(t.unicorn, 0.86, 2.3, 0));
          r.pet.joy();
        },
        idle(dt) {
          speed -= 4.2 * dt;
          high += speed * dt;
          if (high < 0) high = speed = 0;
          if (high > 1.5) {
            high = 1.5;
            speed = min(0, speed);
          }
          beat = max(0, beat - dt * 0.9);
          t.unicorn.position.y = high;
          t.unicorn.rotation.z = speed * 0.05;
          const flap = sin(r.time * (high ? 13 : 2)) * (high ? 0.55 : 0.07) + beat * 0.2;
          t.wings.forEach((w, i) => (w.rotation.x = (i ? 1 : -1) * (0.3 + flap)));
        },
      };
    },
  },
  castle: {
    size: 1.1,
    build(part) {
      const s = part([0, 0, 0]);
      const tower = (x, z, h, w, c) => {
        s.tube(0xfff3fa, [w, w * 1.06, h], [x, h / 2, z]).tube(c, [0.01, w * 1.35, w * 2.1], [x, h + w, z]);
        s.ring(GOLD, [w * 1.02, 0.025], [x, h, z], [PI / 2, 0, 0]).ball(
          0x9f86d8,
          [w * 0.35, w * 0.5, 0.04],
          [x, h * 0.72, z + w * 0.98],
        );
      };
      tower(-0.66, -0.42, 1.3, 0.2, 0xff9fc0);
      tower(0.66, -0.42, 1.3, 0.2, 0x9fd4ff);
      tower(-0.3, -0.52, 1.62, 0.15, 0xcdb4ff);
      tower(0.3, -0.52, 1.62, 0.15, 0xffd97a);
      s.box(0xffe3ee, [1.3, 0.95, 0.16], [0, 0.6, -0.45], [0, 0, 0], 0.06).heart(
        0xff8fab,
        1.6,
        [0, 0.93, -0.38],
      );
      s.box(0xf6d2e4, [1.3, 0.3, 1.25], [0, 0.22, 0.1], [0, 0, 0], 0.1).box(
        WHITE,
        [1.2, 0.16, 1.15],
        [0, 0.42, 0.1],
        [0, 0, 0],
        0.07,
      );
      s.box(WHITE, [0.7, 0.16, 0.3], [0, 0.55, -0.22], [0, 0, 0], 0.075);
      PASTEL.forEach((c, i) =>
        s.box(c, [1.26, 0.1, 0.17], [0, 0.49 - (i === 5 ? 0.03 : 0), 0.06 + i * 0.125], [0, 0, 0], 0.045),
      );
      for (const x of [-0.6, 0.6]) s.ball(GOLD, 0.09, [x, 0.42, 0.72]);
      const flags = [-0.66, 0.66, -0.3, 0.3].map((x, i) => {
        const f = part([x, [1.3, 1.3, 1.62, 1.62][i] + [0.42, 0.42, 0.31, 0.31][i], i < 2 ? -0.42 : -0.52]);
        f.star(GOLD, 0.62, [0, 0.06, 0]);
        return { g: f.g };
      });
      const seat = part([0, 0.52, 0.1]);
      return { flags, seat: seat.g };
    },
    /* Bedtime for a princess: night falls, a lullaby plays, and each tap is a firework over the towers. */
    play(t, r) {
      const LULLABY = [659, 659, 784, 659, 659, 784, 659, 784, 1047, 988, 880, 880, 784];
      let on = false,
        beat = 0,
        at = 0,
        awake = 0;
      const glows = t.flags.map((f) => r.glow(f.g, 0.9));
      return {
        tap() {
          if (!on) {
            r.pet.hop(t, t.seat, () => {
              on = true;
              at = 0;
              beat = 1;
              r.pet.sit(t.seat, { size: 0.86 });
              r.shade(1);
              glows.forEach((g, i) => g(PASTEL[i]));
            });
            return;
          }
          const f = t.flags[(random() * 4) | 0],
            up = r.at(f.g, rnd(-0.3, 0.3), 0.9, 0.2),
            c = PASTEL[(random() * 6) | 0];
          awake = 1.6;
          r.tone(400, 0.4, 0.07, 'sine', 1500);
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * 2 * PI,
              q = i % 2 ? 1.5 : 0.9;
            r.jet(up, i % 3 ? c : 0xfff0a8, {
              vx: sin(a) * q,
              vy: cos(a) * q + 0.5,
              vz: 0,
              g: 1.3,
              l: 1.2,
              s: 0.055,
            });
          }
          r.pet.joy();
        },
        tick(dt) {
          if (!on) return;
          awake = max(0, awake - dt);
          r.pet.sleep(!awake);
          r.stay(at < LULLABY.length * 2);
          if (!awake && random() < dt * 1.2)
            r.spark('z', r.pet.pos(0.4, 1, 0.3), { vx: 0.25, vy: 0.5, l: 1.8 });
          if ((beat -= dt) < 0) {
            beat = 0.55;
            r.box(LULLABY[at++ % LULLABY.length] / 2, 0.09);
          }
        },
        leave() {
          on = false;
          r.pet.sleep(false);
          r.shade(0);
          glows.forEach((g) => g(null));
        },
      };
    },
  },
};
