/* Everything a pet can wear. */
import { T, blob, mat, PI, sin, cos, abs } from './scene.js';
import { at, starM } from './pets.js';

const OUT = {};
{
  const add = (k) => {
      const g = new T.Group();
      g.visible = false;
      return (OUT[k] = g);
    },
    put = (m, p) => {
      m.castShadow = true;
      p.add(m);
      return m;
    };
  const b = add('bow');
  b.position.copy(at(-0.5, 0.95, 0.06));
  b.rotation.set(-0.5, -0.25, 0.35);
  for (const s of [-1, 1]) blob(b, 0xe8344e, 0.2, 0.15, 0.08, s * 0.18, 0, 0).rotation.z = s * 0.35;
  blob(b, 0xffb3c0, 0.08, 0.08, 0.09);
  const g = add('specs');
  for (const s of [-1, 1]) {
    const e = new T.Group();
    e.position.copy(at(s * 0.44, -0.06, 0.04));
    e.rotation.y = s * 0.35;
    g.add(e);
    put(new T.Mesh(new T.TorusGeometry(0.18, 0.026, 12, 36), mat(0x6a4fb0, { roughness: 0.35 })), e);
    const l = new T.Mesh(
      new T.CircleGeometry(0.17, 30),
      mat(0xcbe8ff, { transparent: true, opacity: 0.22, roughness: 0.1 }),
    );
    e.add(l);
  }
  const n = put(
    new T.Mesh(new T.TorusGeometry(0.3, 0.024, 10, 24, PI), mat(0x6a4fb0, { roughness: 0.35 })),
    g,
  );
  n.position.copy(at(0, -0.06, 0.045));
  n.scale.y = 0.22;
  const c = add('scarf'),
    ring = put(new T.Mesh(new T.TorusGeometry(1, 0.12, 14, 64), mat(0x3fa08a)), c);
  ring.rotation.x = PI / 2;
  ring.scale.set(1.0, 0.92, 1);
  c.position.y = -0.56;
  const t = blob(c, 0x3fa08a, 0.13, 0.3, 0.07, 0.42, -0.18, 0.9);
  t.rotation.z = 0.12;
  blob(c, 0xffffff, 0.135, 0.03, 0.075, 0.45, -0.32, 0.9).rotation.z = 0.12;
  const k = add('crown');
  k.position.y = 0.86;
  put(
    new T.Mesh(
      new T.CylinderGeometry(0.36, 0.32, 0.18, 32, 1, true),
      mat(0xffc21f, { roughness: 0.35, side: T.DoubleSide }),
    ),
    k,
  );
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 2 * PI,
      m = put(new T.Mesh(new T.ConeGeometry(0.1, 0.22, 12), mat(0xffc21f, { roughness: 0.35 })), k);
    m.position.set(sin(a) * 0.34, 0.18, cos(a) * 0.34);
    blob(k, i % 2 ? 0xe8344e : 0x3f9be0, 0.04, 0.04, 0.04, sin(a) * 0.34, 0.31, cos(a) * 0.34);
  }
}
{
  const add = (k) => {
    const g = new T.Group();
    g.visible = false;
    return (OUT[k] = g);
  };
  const a = add('star1');
  a.position.copy(at(-0.55, 0.75, 0.05));
  a.rotation.set(-0.5, -0.45, 0.25);
  starM(a, 0xffd34d, 0, 0, 0, { emissive: 0xffb800, emissiveIntensity: 0.3 });
  const h = add('sailor');
  h.position.set(0.1, 0.9, 0.05);
  h.rotation.z = -0.16;
  const c1 = new T.Mesh(new T.CylinderGeometry(0.42, 0.4, 0.16, 32), mat(0x3f7fd0));
  c1.castShadow = true;
  h.add(c1);
  blob(h, 0xffffff, 0.5, 0.17, 0.5, 0, 0.15, 0);
  starM(h, 0xffd34d, 0, -0.01, 0.42).scale.setScalar(0.4);
  const w = add('wings');
  for (const s of [-1, 1])
    for (const [x, y, q, z] of [
      [1.2, 0.42, 0.5, -0.75],
      [1.12, -0.2, 0.34, 0.5],
    ]) {
      const m = blob(w, 0xd9b8f7, 0.24, q, 0.05, s * x, y, -0.35, {
        transparent: true,
        opacity: 0.85,
        roughness: 0.3,
      });
      m.rotation.z = s * z;
    }
  const f = add('flower');
  for (let i = 0; i < 9; i++) {
    const an = (i / 9) * 2 * PI,
      q = new T.Group();
    q.position.set(sin(an) * 0.7, 0.72, cos(an) * 0.63);
    q.lookAt(q.position.x * 3, 2.4, q.position.z * 3);
    for (let j = 0; j < 5; j++)
      blob(
        q,
        [0xff9ab8, 0xffffff, 0xffd36b][i % 3],
        0.06,
        0.06,
        0.03,
        sin(j * 1.257) * 0.07,
        cos(j * 1.257) * 0.07,
        0,
      );
    blob(q, i % 3 === 2 ? 0xff8a5c : 0xffc21f, 0.045, 0.045, 0.04, 0, 0, 0.02);
    f.add(q);
  }
}
{
  // Unicorn things: a pearly horn with a rainbow mane, and a rainbow tutu.
  const add = (k) => {
      const g = new T.Group();
      g.visible = false;
      return (OUT[k] = g);
    },
    PASTEL = [0xff9fc0, 0xffc48a, 0xffe58a, 0xa9e6b0, 0x9fd4ff, 0xcdb4ff],
    pearl = { roughness: 0.3, emissive: 0xffd9ec, emissiveIntensity: 0.18 };
  const h = add('horn');
  {
    const c = new T.Group();
    c.position.set(0, 0.8, 0.42);
    c.rotation.x = 0.42;
    h.add(c);
    const cone = new T.Mesh(new T.ConeGeometry(0.13, 0.62, 28), mat(0xfff0c4, pearl));
    cone.position.y = 0.31;
    cone.castShadow = true;
    c.add(cone);
    for (let i = 0; i < 5; i++) {
      const q = 0.1 + i * 0.105,
        t = new T.Mesh(
          new T.TorusGeometry(0.128 * (1 - q / 0.62) + 0.008, 0.017, 8, 26),
          mat(0xffc94d, { roughness: 0.3 }),
        );
      t.position.y = q;
      t.rotation.set(PI / 2 + 0.22, 0, 0);
      c.add(t);
    }
    PASTEL.forEach((k, i) => {
      const a = -0.95 + i * 0.38,
        b = blob(h, k, 0.17, 0.21, 0.17, sin(a) * 0.62, 0.84 - abs(a) * 0.2, 0.06);
      b.rotation.z = -a * 0.7;
      const d = blob(h, k, 0.15, 0.2, 0.15, sin(a) * 0.6, 0.8 - abs(a) * 0.18, -0.3);
      d.rotation.z = -a * 0.7;
    });
    for (const s of [-1, 1]) {
      const e = blob(h, 0xffffff, 0.11, 0.2, 0.06, s * 0.5, 0.98, 0.1);
      e.rotation.z = -s * 0.35;
      const f = blob(h, 0xffb3cf, 0.06, 0.12, 0.04, s * 0.5, 0.97, 0.14);
      f.rotation.z = -s * 0.35;
    }
  }
  const d = add('dress');
  [
    [0.02, -0.34, 0.95],
    [0.1, -0.5, 1.06],
    [0.18, -0.66, 1.13],
  ].forEach(([, y, rad], row) => {
    const n = 24;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI + ((row % 2) * PI) / n,
        b = blob(d, PASTEL[(i + row * 2) % 6], 0.17, 0.13, 0.1, sin(a) * rad, y, cos(a) * rad * 0.96);
      b.rotation.y = a;
      b.rotation.x = 0.25;
    }
  });
  {
    const b = new T.Group();
    b.position.set(0, -0.36, 1.06);
    d.add(b);
    for (const s of [-1, 1]) blob(b, 0xffffff, 0.13, 0.1, 0.06, s * 0.12, 0, 0, pearl).rotation.z = s * 0.35;
    blob(b, 0xffc94d, 0.055, 0.055, 0.055, 0, 0, 0.04);
  }
}

export { OUT };
