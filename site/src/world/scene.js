/* The 3D stage: renderer, lights, floor, and small helpers for building shapes. */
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
const hemi = new T.HemisphereLight(0xffffff, 0xffc4cc, 0.72),
  sun = new T.DirectionalLight(0xfff2dd, 0.55);
sun.position.set(-3, 6, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.radius = 6;
S.add(hemi, sun);
const lin = (c) => new T.Color(c).convertSRGBToLinear(),
  mat = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: lin(c), roughness: 0.8 }, o));
const ballG = new T.SphereGeometry(1, 32, 22);
const blob = (p, c, sx, sy, sz, x = 0, y = 0, z = 0, o) => {
  const m = new T.Mesh(ballG, mat(c, o));
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  m.castShadow = true;
  p.add(m);
  return m;
};
const floor = new T.Mesh(new T.CircleGeometry(12, 96), mat(0xfff0d2, { roughness: 1 }));
floor.rotation.x = -PI / 2;
floor.position.z = 8.6;
floor.receiveShadow = true;
S.add(floor);
const floorM = floor.material,
  shadeM = new T.ShadowMaterial({ opacity: 0.16 }),
  hills = [];
for (const [x, y, r] of [
  [-5.5, -2.4, 4],
  [4.8, -2.8, 4.4],
  [0, -4.6, 5],
]) {
  const h = blob(S, 0xffb0be, r, r, 1.2, x, y, -8);
  h.castShadow = false;
  hills.push(h);
}
const moon = blob(S, 0xfff0b8, 0.5, 0.5, 0.2, 1.6, 9, -8, {
  emissive: 0xffe08a,
  emissiveIntensity: 0.7,
});
moon.castShadow = false;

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
  sqrt,
  PI,
  exp,
  bgCol,
  floor,
  shadeM,
  floorM,
  moon,
  hills,
  hemi,
  sun,
};
