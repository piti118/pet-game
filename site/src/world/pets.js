/* The five pets: how each one is built and colored. */
import { max, V, sin, cos, T, PI, mat, blob, abs, lin } from './scene.js';

const DK = 0x3a1a26,
  shape = (d) => {
    const w = 1 + 0.13 * max(0, -d.y);
    return V(d.x * 1.12 * w, d.y * 0.9, d.z * w);
  };
const at = (yaw, pit, out = 0) =>
  shape(V(sin(yaw) * cos(pit), sin(pit), cos(yaw) * cos(pit))).multiplyScalar(1 + out);
const starG = (() => {
  const st = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const q = i % 2 ? 0.09 : 0.19,
      a = (i * PI) / 5;
    st[i ? 'lineTo' : 'moveTo'](sin(a) * q, cos(a) * q);
  }
  return new T.ExtrudeGeometry(st, {
    depth: 0.03,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    bevelSegments: 4,
  });
})();
const starM = (p, c, x, y, z, o) => {
  const m = new T.Mesh(starG, mat(c, o));
  m.position.set(x, y, z);
  m.castShadow = true;
  p.add(m);
  return m;
};
/* Each pet: colors, height of the head, and how it moves.
   grav and jump shape the star game, wall is its bounce, walk is how it crosses the room,
   poke is what a tap does, tricks are what it does when nobody asks. */
const BODY = {
  moko: {
    c: 0xfff1ee,
    ear: 0xffb3c0,
    nose: 0xf0788c,
    base: 0.92,
    grav: 9,
    jump: 1,
    wall: 0.8,
    walk: [0.35, 0.06],
    stiff: 120,
    v: [1, 'triangle'],
    poke: 'squish',
    tricks: ['hop', 'love', 'long', 'spin'],
    hint: 'Pull Moko down and let go',
    build(p) {
      for (const s of [-1, 1]) {
        p.ear(s, 0.78, 0.5, 0, 0.19, 0.36, 0.13, -2.35);
        p.foot(s * 0.42, 0.1, 0.8, 0.2, 0.12, 0.26);
        p.arm(s);
      }
      for (const q of [-0.75, 0, 0.75]) {
        const l = new T.Group();
        l.position.set(0, 0.86, 0);
        l.rotation.z = q;
        blob(l, 0x7fbf6a, 0.07, 0.17, 0.035, 0, 0.13, 0);
        p.head.add(l);
      }
    },
  },
  kumo: {
    c: 0xe4f1ff,
    ear: 0xbcd9ff,
    nose: 0x7fa8e0,
    base: 1.12,
    hover: 1,
    grav: 3.6,
    jump: 0.68,
    wall: 0.5,
    walk: [0.22, 0],
    stiff: 60,
    v: [1.45, 'sine'],
    poke: 'puff',
    tricks: ['float', 'rain', 'float'],
    hint: 'Moko floats! Launch, then drag to drift',
    build(p) {
      for (const s of [-1, 1]) p.ear(s, 0.55, 0.66, 0, 0.2, 0.26, 0.13, -0.3, 1);
      for (const [x, y, z, q] of [
        [-1.05, -0.35, -0.1, 0.45],
        [1.05, -0.35, -0.1, 0.45],
        [-0.75, -0.6, 0.35, 0.4],
        [0.75, -0.6, 0.35, 0.4],
        [0, -0.68, 0.5, 0.36],
        [-0.62, 0.45, -0.5, 0.5],
        [0.62, 0.45, -0.5, 0.5],
        [0, -0.4, -0.8, 0.55],
      ])
        blob(p.head, p.c.c, q, q, q, x, y, z);
      starM(p.head, 0xffd34d, 1.38, 0.25, -0.1, {
        emissive: 0xffb800,
        emissiveIntensity: 0.3,
      }).rotation.z = -0.3;
    },
  },
  nori: {
    c: 0xdde6f0,
    ear: 0xc3d0de,
    nose: 0x4d5a70,
    base: 0.88,
    grav: 9,
    jump: 1,
    wall: 1.05,
    floor: 0.62,
    walk: [1.1, 0],
    stiff: 120,
    v: [0.62, 'triangle'],
    poke: 'clap',
    tricks: ['clap', 'slide', 'clap', 'spin'],
    hint: 'Moko bounces like a ball!',
    build(p) {
      for (const s of [-1, 1]) {
        const a = new T.Group();
        a.position.set(s * 0.92, 0.42, 0.45);
        blob(a, p.c.ear, 0.13, 0.38, 0.09, 0, -0.26, 0);
        a.rotation.z = s * 0.75;
        a.userData = { rz: s * 0.75, s };
        p.rig.add(a);
        p.flip.push(a);
        blob(p.rig, p.c.ear, 0.3, 0.07, 0.2, s * 0.26, 0.62, -1.75).rotation.y = s * 0.5;
        for (const q of [-0.02, 0.05, 0.12]) {
          const w = blob(p.head, 0x8493a8, 0.016, 0.016, 0.01);
          w.position.copy(at(s * (0.2 + q), -0.2 - abs(q - 0.05) * 0.5, 0.004));
          w.castShadow = false;
        }
        const b = blob(p.head, 0x8493a8, 0.045, 0.022, 0.01);
        b.position.copy(at(s * 0.34, 0.17, 0.004));
        b.castShadow = false;
      }
      blob(p.rig, p.c.c, 0.68, 0.46, 1.1, 0, 0.5, -0.75);
      starM(p.head, 0xff9a5c, 0.42, 0.72, 0.42).rotation.set(-0.6, 0.3, 0.3);
    },
  },
  mint: {
    c: 0xbdeed9,
    ear: 0xffc6d6,
    nose: 0x4fa98c,
    base: 1.16,
    grav: 9,
    jump: 1,
    wall: 0.8,
    flap: 3,
    walk: [0.45, 0.1],
    stiff: 120,
    v: [0.85, 'square'],
    poke: 'sneeze',
    tricks: ['sneeze', 'hop', 'flap', 'spin'],
    hint: 'Tap in the air to flap',
    build(p) {
      for (const s of [-1, 1]) {
        p.ear(s, 0.86, 0.2, -0.45, 0.3, 0.42, 0.07, -0.95);
        p.foot(s * 0.34, 0.1, 0.35, 0.2, 0.12, 0.26);
        const h = blob(p.head, 0xfff0cf, 0.09, 0.17, 0.09, s * 0.42, 0.86, 0.12);
        h.rotation.z = -s * 0.35;
        p.arm(s);
      }
      for (const [y, z, q] of [
        [0.9, 0.05, 0.13],
        [0.82, -0.42, 0.15],
        [0.56, -0.78, 0.14],
      ])
        blob(p.head, 0xffd36b, 0.05, q, q, 0, y, z);
      blob(p.rig, p.c.c, 0.52, 0.42, 0.5, 0, 0.44, -0.15);
      blob(p.rig, 0xfff3da, 0.36, 0.32, 0.3, 0, 0.42, 0.14);
      const t = new T.Group();
      t.position.set(0.62, 0.28, -0.55);
      t.rotation.z = -0.9;
      blob(t, p.c.c, 0.13, 0.42, 0.13, 0, 0.2, 0);
      for (const s of [-1, 1]) blob(t, 0xff8fa3, 0.13, 0.19, 0.08, s * 0.08, 0.7, 0).rotation.z = s * 0.6;
      p.rig.add(t);
    },
  },
  pim: {
    c: 0xe9b27c,
    ear: 0xf6d3b0,
    nose: 0x6b3a2c,
    base: 1.34,
    grav: 9,
    jump: 1.12,
    wall: 0.8,
    walk: [0.6, 0.2],
    stiff: 190,
    v: [1.2, 'triangle'],
    poke: 'hop',
    tricks: ['prance', 'hop', 'prance', 'spin'],
    hint: 'Moko jumps extra high!',
    build(p) {
      for (const s of [-1, 1]) {
        p.ear(s, 0.82, 0.42, -0.05, 0.21, 0.42, 0.1, -1.05, 1);
        blob(p.head, 0xb87a48, 0.06, 0.11, 0.06, s * 0.3, 0.92, 0.05);
        for (const z of [0.12, -0.55]) {
          blob(p.rig, p.c.c, 0.12, 0.28, 0.12, s * 0.27, 0.28, z);
          p.foot(s * 0.27, 0.07, z + 0.02, 0.125, 0.08, 0.135, 0x7a4a35);
        }
      }
      for (const [x, y] of [
        [-0.2, 0.66],
        [0.2, 0.66],
        [0, 0.52],
      ]) {
        const d = blob(p.head, 0xfff3df, 0.05, 0.05, 0.02);
        d.position.copy(at(x, y, 0.003));
        d.castShadow = false;
      }
      blob(p.rig, p.c.c, 0.48, 0.36, 0.6, 0, 0.58, -0.25);
      blob(p.rig, 0xfff3df, 0.11, 0.11, 0.11, 0, 0.74, -0.86);
    },
  },
};
function makePet(kind) {
  const c = BODY[kind],
    g = new T.Group(),
    rig = new T.Group(),
    head = new T.Group();
  g.add(rig);
  rig.add(head);
  const u = { uT: { value: V(0, 9, 0) }, uP: { value: 0 } };
  const geo = new T.SphereGeometry(1, 72, 54),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = shape(V(p.getX(i), p.getY(i), p.getZ(i)));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const m = mat(c.c);
  // Dent the skin where a finger presses.
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader =
      'uniform vec3 uT;uniform float uP;\n' +
      s.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          'vec3 q=position-uT;float e=exp(-dot(q,q)/.12)*uP;vec3 objectNormal=normalize(normal-q*e*9.);',
        )
        .replace('#include <begin_vertex>', 'vec3 transformed=position-normal*e*.3;');
    s.fragmentShader = s.fragmentShader.replace(
      '#include <dithering_fragment>',
      'gl_FragColor.rgb+=vec3(1.,.72,.74)*pow(1.-abs(dot(normalize(vViewPosition),normal)),3.)*.16;',
    );
  };
  const body = new T.Mesh(geo, m);
  body.castShadow = body.receiveShadow = true;
  head.add(body);
  const eyes = [],
    arcs = [],
    sour = [],
    cheeks = [],
    ears = [],
    feet = [],
    flip = [];
  for (const s of [-1, 1]) {
    const e = new T.Group();
    e.position.copy(at(s * 0.44, -0.06, -0.015));
    e.rotation.y = s * 0.35;
    head.add(e);
    blob(e, DK, 0.085, 0.115, 0.045, 0, 0, 0, { roughness: 0.3 }).castShadow = false;
    blob(e, 0xffffff, 0.028, 0.034, 0.02, -0.025, 0.045, 0.036, {
      emissive: 0xffffff,
      emissiveIntensity: 0.6,
    }).castShadow = false;
    eyes.push(e);
    const a = new T.Mesh(new T.TorusGeometry(0.085, 0.017, 10, 24, PI), mat(DK));
    a.position.copy(at(s * 0.44, -0.06, 0.012));
    a.rotation.y = s * 0.35;
    head.add(a);
    arcs.push(a);
    const x = new T.Group();
    x.position.copy(at(s * 0.44, -0.06, 0.012));
    x.rotation.y = s * 0.35;
    for (const q of [-1, 1]) {
      const b = blob(x, DK, 0.075, 0.016, 0.016, 0, q * 0.03, 0);
      b.rotation.z = q * s * 0.5;
      b.castShadow = false;
    }
    head.add(x);
    sour.push(x);
    const k = blob(head, 0xff8fa3, 0.13, 0.075, 0.03, 0, 0, 0, { transparent: true, opacity: 0.6 });
    k.castShadow = false;
    k.position.copy(at(s * 0.7, -0.26, -0.005));
    k.rotation.y = s * 0.7;
    cheeks.push(k);
  }
  const n = blob(head, c.nose, 0.042, 0.03, 0.03);
  n.position.copy(at(0, -0.14, 0.005));
  n.castShadow = false;
  const mouth = new T.Group();
  mouth.position.copy(at(0, -0.24, 0.006));
  head.add(mouth);
  const sm = [-1, 1].map((s) => {
    const t = new T.Mesh(new T.TorusGeometry(0.036, 0.011, 8, 16, PI), mat(DK));
    t.rotation.z = PI;
    t.position.x = s * 0.036;
    mouth.add(t);
    return t;
  });
  const open = blob(mouth, 0xb5324a, 0.09, 0.001, 0.03, 0, -0.01, 0);
  open.castShadow = false;
  const q = {
    kind,
    c,
    g,
    rig,
    head,
    body,
    m,
    u,
    eyes,
    arcs,
    sour,
    cheeks,
    ears,
    feet,
    flip,
    mouth,
    sm,
    open,
    skin: lin(c.c),
    shade: 1,
    ear(s, x, y, z, sx, sy, sz, rz, inner) {
      const e = new T.Group();
      e.position.set(s * x, y, z);
      e.rotation.z = s * rz;
      head.add(e);
      blob(e, inner ? c.c : c.ear, sx, sy, sz, 0, sy * 0.8, 0);
      if (inner) blob(e, c.ear, sx * 0.6, sy * 0.68, sz * 0.6, 0, sy * 0.78, sz * 0.55).castShadow = false;
      e.userData = { rz: s * rz, s };
      ears.push(e);
    },
    foot(x, y, z, a, b, d, col = c.c) {
      const f = blob(rig, col, a, b, d, x, y, z);
      f.userData.y = y;
      feet.push(f);
    },
    arm(s) {
      blob(head, c.c, 0.12, 0.17, 0.12, s * 0.62, -0.38, 0.82);
    },
  };
  c.build(q);
  // Remember the real colors, so a friend can start as a shadow and fill in.
  rig.traverse((o) => {
    if (o.isMesh && o.material.color) o.userData.c = o.material.color.clone();
  });
  return q;
}
const DARK = lin(0x5d4f86),
  shadeTo = (q, a) => {
    q.shade = a;
    q.rig.traverse((o) => {
      if (o.userData.c && o !== q.body) o.material.color.copy(DARK).lerp(o.userData.c, a);
    });
    q.m.color.copy(DARK).lerp(q.skin, a);
  };
const made = {},
  pet = (k) => (made[k] = made[k] || makePet(k));

export { pet, shadeTo, at, starM, starG, DK, BODY, DARK };
