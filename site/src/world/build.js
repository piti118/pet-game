/* Building toys out of soft shapes. Every shape of a part ends up in one mesh, so a room full of toys
   stays light on the phone: `part` collects shapes, `seal` joins them. */
import { T, V, PI, lin, mat, max, sin, cos } from './scene.js';
import { starG } from './pets.js';

const BALL = new T.SphereGeometry(1, 20, 14);
const HEART = (() => {
  const s = new T.Shape();
  s.moveTo(0, -0.17);
  s.bezierCurveTo(-0.34, 0.06, -0.16, 0.26, 0, 0.1);
  s.bezierCurveTo(0.16, 0.26, 0.34, 0.06, 0, -0.17);
  return new T.ExtrudeGeometry(s, { depth: 0.03, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 });
})();
const ROUGH = { matte: 0.75, shiny: 0.32, glow: 0.6, gloss: 0.32 },
  LOOK = { matte: 'toy', shiny: 'gloss', glow: 'toy' };
const materials = {};
const material = (look) =>
  (materials[look] =
    materials[look] ||
    mat(0xffffff, { look: LOOK[look] || look, vertexColors: true, roughness: ROUGH[look] || 0.85 }));

/* A box with round corners: every point is pushed out from a smaller box inside it. */
const roundBox = (w, h, d, r) => {
  const g = new T.BoxGeometry(w, h, d, 6, 6, 6),
    p = g.attributes.position,
    n = g.attributes.normal,
    q = V(0, 0, 0),
    inner = V(w / 2 - r, h / 2 - r, d / 2 - r);
  for (let i = 0; i < p.count; i++) {
    q.fromBufferAttribute(p, i);
    // Spread the points so that the corners get enough of them to look round.
    for (const a of ['x', 'y', 'z']) {
      const half = inner[a] + r,
        u = q[a] / half;
      q[a] = half * Math.sign(u) * Math.abs(u) ** 0.55;
    }
    const c = q.clone().clamp(inner.clone().negate(), inner),
      out = q.sub(c).normalize();
    p.setXYZ(i, c.x + out.x * r, c.y + out.y * r, c.z + out.z * r);
    n.setXYZ(i, out.x, out.y, out.z);
  }
  return g;
};

const join = (bag) => {
  let points = 0,
    corners = 0;
  for (const { geo } of bag) {
    points += geo.attributes.position.count;
    corners += (geo.index || geo.attributes.position).count;
  }
  const pos = new Float32Array(points * 3),
    nor = new Float32Array(points * 3),
    col = new Float32Array(points * 3),
    idx = new Uint32Array(corners);
  let at = 0,
    to = 0;
  for (const { geo, color } of bag) {
    const { position, normal } = geo.attributes;
    pos.set(position.array, at * 3);
    nor.set(normal.array, at * 3);
    for (let i = 0; i < position.count; i++) col.set([color.r, color.g, color.b], (at + i) * 3);
    const n = (geo.index || position).count;
    for (let i = 0; i < n; i++) idx[to + i] = at + (geo.index ? geo.index.array[i] : i);
    at += position.count;
    to += n;
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(pos, 3));
  out.setAttribute('normal', new T.BufferAttribute(nor, 3));
  out.setAttribute('color', new T.BufferAttribute(col, 3));
  out.setIndex(new T.BufferAttribute(idx, 1));
  return out;
};

/** A movable part of a toy. Positions, sizes and turns are [x, y, z]. */
export const part = (parent, [x, y, z] = [0, 0, 0], look = 'matte') => {
  const g = new T.Group(),
    bag = [];
  g.position.set(x, y, z);
  parent.add(g);
  const add = (geo, color, size, at = [0, 0, 0], turn = [0, 0, 0]) => {
    const o = new T.Object3D();
    o.position.set(...at);
    o.rotation.set(...turn);
    o.scale.set(...size);
    o.updateMatrix();
    bag.push({ geo: geo.clone().applyMatrix4(o.matrix), color: lin(color) });
    return self;
  };
  const one = [1, 1, 1];
  const self = {
    g,
    ball: (c, size, at, turn) => add(BALL, c, typeof size === 'number' ? [size, size, size] : size, at, turn),
    box: (c, [w, h, d], at, turn, r = Math.min(w, h, d) * 0.35) =>
      add(roundBox(w, h, d, r), c, one, at, turn),
    tube: (c, [top, bottom, h], at, turn, stretch = one) =>
      add(new T.CylinderGeometry(top, bottom, h, max(top, bottom) > 0.6 ? 56 : 24), c, stretch, at, turn),
    ring: (c, [r, thick, arc = 2 * PI], at, turn, stretch = one) =>
      add(new T.TorusGeometry(r, thick, 10, 30, arc), c, stretch, at, turn),
    /** The upper half of a ball, open below. */
    dome: (c, r, at, stretch = one, turn) =>
      add(new T.SphereGeometry(r, 28, 12, 0, 2 * PI, 0, PI / 2), c, stretch, at, turn),
    /** A flat outline with a thickness and soft edges. */
    solid: (c, outline, depth, at, turn) => {
      const bevel = Math.min(0.025, depth / 3);
      const o = { depth: depth - bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 };
      return add(new T.ExtrudeGeometry(outline, o), c, one, at, turn);
    },
    star: (c, s, at, turn) => add(starG, c, [s, s, s], at, turn),
    heart: (c, s, at, turn) => add(HEART, c, [s, s, s], at, turn),
    pipe: (c, points, r) =>
      add(
        new T.TubeGeometry(new T.CatmullRomCurve3(points.map((v) => V(...v))), 26, r, 10),
        c,
        one,
        [0, 0, 0],
      ),
    /** Two eyes, a smile and rosy cheeks. */
    face: ([fx, fy, fz], s = 1, curve = 0.03) => {
      for (const q of [-1, 1]) {
        self.ball(0x3a1a26, [0.032 * s, 0.042 * s, 0.018 * s], [fx + q * 0.13 * s, fy, fz]);
        self.ball(
          0xffffff,
          [0.011 * s, 0.013 * s, 0.01 * s],
          [fx + q * 0.13 * s - 0.01 * s, fy + 0.018 * s, fz + 0.014 * s],
        );
        self.ball(
          0xff9fb0,
          [0.045 * s, 0.026 * s, 0.012 * s],
          [fx + q * 0.21 * s, fy - 0.06 * s, fz - curve * s],
        );
      }
      return self.ring(0x3a1a26, [0.034 * s, 0.009 * s, PI], [fx, fy - 0.03 * s, fz], [0, 0, PI]);
    },
    /** Join the shapes collected so far into one mesh. */
    seal: () => {
      if (!bag.length) return null;
      const m = new T.Mesh(join(bag), material(look));
      m.castShadow = m.receiveShadow = look !== 'glow';
      g.add(m);
      for (const { geo } of bag) geo.dispose();
      bag.length = 0;
      return m;
    },
  };
  return self;
};

/** Points on a circle, for petals, bulbs and horses. */
export const around = (n, r, f) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * PI;
    f(sin(a) * r, cos(a) * r, a, i);
  }
};
/** A soft see-through ball, such as a bubble or glass. It keeps its own material, so it can fade. */
export const glass = (parent, color, r, at = [0, 0, 0], opacity = 0.3) => {
  const m = new T.Mesh(
    BALL,
    new T.MeshStandardMaterial({
      color: lin(color),
      transparent: true,
      opacity,
      roughness: 0.1,
      depthWrite: false,
    }),
  );
  m.scale.setScalar(r);
  m.position.set(...at);
  parent.add(m);
  return m;
};
