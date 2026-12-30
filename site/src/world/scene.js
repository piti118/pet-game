/* The 3D stage: renderer, lights, floor, and small helpers for building shapes. */
import { dressUp } from './look.js';

const T = window.THREE,
  V = (x, y, z) => new T.Vector3(x, y, z),
  { sin, cos, PI, abs, min, max, random, hypot, exp, sqrt } = Math;
const mix = (a, b, k) => a + (b - a) * k,
  rnd = (a, b) => a + random() * (b - a),
  calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const R = new T.WebGLRenderer({ antialias: true, alpha: true });
R.outputEncoding = T.sRGBEncoding;
R.shadowMap.enabled = true;
R.shadowMap.type = T.PCFSoftShadowMap;
const S = new T.Scene(),
  cam = new T.PerspectiveCamera(30, 1, 0.1, 60);
const bgCol = new T.Color(0xffc9d2);
S.background = bgCol;
const LIGHT = { sky: 0.8, sun: 0.56 }; // full daylight
const hemi = new T.HemisphereLight(0xffffff, 0xffccd0, LIGHT.sky),
  sun = new T.DirectionalLight(0xffeed6, LIGHT.sun);
sun.position.set(-3, 6, 5);
sun.castShadow = true;
// A small shadow picture gives soft edges, and is quick to draw.
sun.shadow.mapSize.set(384, 384);
sun.shadow.normalBias = 0.05;
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4.5, bottom: -4.5, near: 1, far: 18 });
S.add(hemi, sun);
/** Draw something in plain daylight, whatever the time is: a picture for the shop is kept. */
const inDaylight = (draw) => {
  const kept = [hemi, sun].map((l) => [l, l.color.clone(), l.intensity]);
  hemi.color.set(0xffffff);
  sun.color.set(0xffeed6);
  hemi.intensity = LIGHT.sky;
  sun.intensity = LIGHT.sun;
  draw();
  for (const [l, color, intensity] of kept) {
    l.color.copy(color);
    l.intensity = intensity;
  }
};
const lin = (c) => new T.Color(c).convertSRGBToLinear(),
  mat = (c, { look, ...o } = {}) => {
    const m = new T.MeshStandardMaterial({ color: lin(c), roughness: 0.8, ...o });
    return look ? dressUp(m, look) : m;
  };
/** A wall or a floor. It fills the screen, so it is lit in the simplest way, and drawn after what stands before it. */
const surface = (parent, w, h, map = null, color = 0xffffff) => {
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ color: lin(color), map }));
  m.material.defines = { SOFT_END: '' };
  m.receiveShadow = true;
  m.renderOrder = 5;
  parent.add(m);
  return m;
};
const ballG = new T.SphereGeometry(1, 32, 22);
const blob = (p, c, sx, sy, sz, x = 0, y = 0, z = 0, o) => {
  const m = new T.Mesh(ballG, mat(c, o));
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  m.castShadow = true;
  p.add(m);
  return m;
};
/* In a cave the pet stands before a picture: this floor only catches its shadow. */
const floor = new T.Mesh(new T.CircleGeometry(12, 48), new T.ShadowMaterial({ opacity: 0.16 }));
floor.rotation.x = -PI / 2;
floor.receiveShadow = true;
floor.visible = false;
S.add(floor);

export {
  S,
  T,
  rnd,
  lin,
  V,
  R,
  min,
  cam,
  max,
  abs,
  random,
  calm,
  sin,
  mix,
  cos,
  hypot,
  blob,
  ballG,
  mat,
  surface,
  sqrt,
  PI,
  exp,
  bgCol,
  floor,
  LIGHT,
  hemi,
  sun,
  inDaylight,
};
