/* Soft pictures of light and shade that lie in the room: under feet, in corners, below a window. */
import { S, T, PI, lin } from './scene.js';

const SIZE = 128;
const DRAW = {
  spot(x) {
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 63);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.45, '#ffffffa0');
    g.addColorStop(0.75, '#ffffff38');
    g.addColorStop(1, '#ffffff00');
    x.fillStyle = g;
    x.fillRect(0, 0, SIZE, SIZE);
  },
  glow(x) {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 63);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.25, '#ffffff80');
    g.addColorStop(0.6, '#ffffff24');
    g.addColorStop(1, '#ffffff00');
    x.fillStyle = g;
    x.fillRect(0, 0, SIZE, SIZE);
  },
  edge(x) {
    const g = x.createLinearGradient(0, 0, 0, SIZE);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.35, '#ffffff60');
    g.addColorStop(1, '#ffffff00');
    x.fillStyle = g;
    x.fillRect(0, 0, SIZE, SIZE);
  },
  panes(x) {
    // Only the shadow is on the picture: that blurs on every phone.
    x.shadowColor = '#ffffffd8';
    x.shadowBlur = 9;
    x.shadowOffsetX = SIZE * 2;
    for (const [a, b] of [
      [18, 14],
      [68, 14],
      [18, 66],
      [68, 66],
    ]) {
      x.fillStyle = '#fff';
      x.beginPath();
      x.roundRect(a - SIZE * 2, b, 42, 46, 5);
      x.fill();
    }
  },
  beam(x) {
    const g = x.createLinearGradient(0, 0, 0, SIZE);
    g.addColorStop(0, '#fff');
    g.addColorStop(1, '#ffffff00');
    for (const [a, w] of [
      [26, 30],
      [66, 34],
    ])
      for (let i = 0; i < 10; i++) {
        x.fillStyle = g;
        x.globalAlpha = 0.09;
        x.fillRect(a + i * 1.6, 0, w - i * 3.2, SIZE);
      }
  },
};
const made = {};
const picture = (kind) => {
  if (made[kind]) return made[kind];
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  DRAW[kind](c.getContext('2d'));
  return (made[kind] = new T.CanvasTexture(c));
};
const sheet = new T.PlaneGeometry(1, 1);
/** Lay one of the pictures down. `add` makes it light instead of shade. */
export const softPicture = (
  parent,
  kind,
  [w, h],
  at,
  { color = 0x6a2f45, opacity, add, turn = [0, 0, 0] },
) => {
  const m = new T.Mesh(
    sheet,
    new T.MeshBasicMaterial({
      color: lin(color),
      map: picture(kind),
      transparent: true,
      opacity,
      depthWrite: false,
      blending: add ? T.AdditiveBlending : T.NormalBlending,
    }),
  );
  m.scale.set(w, h, 1);
  m.position.set(...at);
  m.rotation.set(...turn);
  parent.add(m);
  return m;
};
/** The soft dark patch where something stands on the floor. */
export const shadowUnder = (parent, { x, z }, size, opacity = 0.42) =>
  softPicture(parent, 'spot', size, [x, 0.022, z], { opacity, turn: [-PI / 2, 0, 0] });

/** The one under the pet. It shrinks and fades while the pet is in the air. */
const under = shadowUnder(S, { x: 0, z: 0 }, [1, 1]);
under.position.y = 0.05;
under.renderOrder = 1;
export const petShadow = (p, size, lift, visible) => {
  const high = Math.max(0, p.y + lift * size),
    near = 1 / (1 + high * 1.5);
  under.visible = visible;
  under.position.x = p.x;
  under.position.z = p.z + 0.1 * size;
  under.scale.set(2.7 * size * (0.55 + near * 0.45), 1.9 * size * (0.55 + near * 0.45), 1);
  under.material.opacity = 0.5 * near;
};
