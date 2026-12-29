/* Faces: big shiny eyes that follow her finger, a cat mouth, and a smile that opens. */
import { T, V, PI, lin, blob, sin, cos, max } from './scene.js';

const DK = 0x3a1a26;
/* The head is a ball, a little wider than it is high, and wider still at the bottom. */
const shape = (d) => {
  const w = 1 + 0.13 * max(0, -d.y);
  return V(d.x * 1.12 * w, d.y * 0.9, d.z * w);
};
const at = (yaw, pit, out = 0) =>
  shape(V(sin(yaw) * cos(pit), sin(pit), cos(yaw) * cos(pit))).multiplyScalar(1 + out);
const flat = new T.Matrix4(),
  middle = V(0, 0, 0),
  up = V(0, 1, 0);
/** Lay something on the skin, facing outwards. */
const lay = (o, yaw, pit, out = 0) => {
  o.position.copy(at(yaw, pit, out));
  const { x, y, z } = o.position;
  o.quaternion.setFromRotationMatrix(flat.lookAt(V(x / 1.25, y / 0.81, z), middle, up));
};

const paint = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.encoding = T.sRGBEncoding;
  t.anisotropy = 4;
  return t;
};
/* An eye is dark on top and glows with its own color below. */
const eyePicture = (glow) =>
  paint(128, 160, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#24101a');
    g.addColorStop(0.5, '#3a1a26');
    g.addColorStop(1, glow);
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    const light = x.createRadialGradient(w * 0.55, h * 0.86, 2, w * 0.55, h * 0.86, w * 0.42);
    light.addColorStop(0, `${glow}ff`);
    light.addColorStop(1, `${glow}00`);
    x.fillStyle = light;
    x.fillRect(0, h * 0.4, w, h * 0.6);
  });
/* The front half of a ball, with the picture straight on it. */
const domeG = (() => {
  const g = new T.SphereGeometry(1, 28, 12, 0, 2 * PI, 0, PI / 2).rotateX(PI / 2),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) / 2 + 0.5, p.getY(i) / 2 + 0.5);
  return g;
})();
const plain = (color, o) => new T.MeshBasicMaterial({ color: lin(color), ...o });
const dome = (p, m, [w, h, d], x = 0, y = 0, z = 0) => {
  const q = new T.Mesh(domeG, m);
  q.scale.set(w, h, d);
  q.position.set(x, y, z);
  p.add(q);
  return q;
};
/* A curved line with round ends. */
const arc = (p, r, thick) => {
  const g = new T.Group(),
    m = plain(DK);
  g.add(new T.Mesh(new T.TorusGeometry(r, thick, 8, 24, PI), m));
  for (const s of [-1, 1]) {
    const e = new T.Mesh(domeG, m);
    e.scale.setScalar(thick);
    e.position.x = s * r;
    g.add(e);
  }
  p.add(g);
  return g;
};
const smileG = (() => {
  const s = new T.Shape();
  s.moveTo(-0.088, 0.004);
  s.quadraticCurveTo(0, -0.016, 0.088, 0.004);
  s.bezierCurveTo(0.09, -0.075, 0.045, -0.12, 0, -0.12);
  s.bezierCurveTo(-0.045, -0.12, -0.09, -0.075, -0.088, 0.004);
  return new T.ShapeGeometry(s, 14);
})();
const tongueG = (() => {
  const s = new T.Shape();
  s.moveTo(-0.055, -0.086);
  s.bezierCurveTo(-0.04, -0.055, 0.04, -0.055, 0.055, -0.086);
  s.bezierCurveTo(0.035, -0.119, -0.035, -0.119, -0.055, -0.086);
  return new T.ShapeGeometry(s, 10);
})();

/** Put a face on a head. `gaze` moves it along the skin towards what the pet looks at. */
export const makeFace = (head, { nose, glow = '#8a4a55' }) => {
  const eyes = [],
    arcs = [],
    sour = [],
    iris = new T.MeshBasicMaterial({ map: eyePicture(glow) }),
    shine = plain(0xffffff);
  for (const s of [-1, 1]) {
    const e = new T.Group();
    head.add(e);
    dome(e, iris, [0.106, 0.138, 0.04]);
    dome(e, shine, [0.038, 0.046, 0.016], -0.034, 0.056, 0.03);
    dome(e, shine, [0.017, 0.02, 0.012], 0.036, -0.05, 0.032);
    eyes.push(e);
    arcs.push(arc(head, 0.092, 0.019));
    const x = new T.Group();
    for (const q of [-1, 1]) blob(x, DK, 0.08, 0.018, 0.016, 0, q * 0.034, 0).rotation.z = q * s * 0.5;
    x.children.forEach((b) => (b.castShadow = false));
    head.add(x);
    sour.push(x);
  }
  const n = blob(head, nose, 0.05, 0.036, 0.034, 0, 0, 0, { look: 'gloss' });
  n.castShadow = false;
  const mouth = new T.Group();
  head.add(mouth);
  const sm = [-1, 1].map((s) => {
    const t = arc(mouth, 0.041, 0.0125);
    t.rotation.z = PI;
    t.position.x = s * 0.041;
    return t;
  });
  const open = new T.Group();
  open.add(new T.Mesh(smileG, plain(0x8f2a3e)), new T.Mesh(tongueG, plain(0xff8b9b)));
  open.children[1].position.z = 0.003;
  open.position.z = 0.006;
  open.scale.y = 0.001;
  mouth.add(open);
  const gaze = (x, y) => {
    for (const i of [0, 1]) {
      const yaw = (i ? 0.44 : -0.44) + x * 0.07,
        pit = -0.06 + y * 0.06;
      lay(eyes[i], yaw, pit, -0.006);
      lay(arcs[i], yaw, pit - 0.03, 0.006);
      if (arcs[i].userData.down) arcs[i].rotateZ(PI);
      lay(sour[i], yaw, pit, 0.012);
    }
    lay(n, x * 0.085, -0.14 + y * 0.06, 0.004);
    lay(mouth, x * 0.08, -0.235 + y * 0.06, 0.008);
  };
  gaze(0, 0);
  return { eyes, arcs, sour, mouth, sm, open, gaze };
};

export { at, lay, shape, DK };
