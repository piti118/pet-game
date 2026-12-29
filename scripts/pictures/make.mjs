/* Takes the small pictures of site/pictures/ from the models in models.js. Run it after changing a model, and commit
   what it writes. It needs Playwright with Chromium on the machine: `node scripts/pictures/make.mjs [name ...]`. */
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { serve } from '../serve.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const site = join(import.meta.dirname, '../../site');
const wanted = process.argv.slice(2);
const SIZE = 160;

/* Runs in the page. */
const take = async ([wanted, size]) => {
  const { T, R, V, LIGHT } = await import('/src/world/scene.js');
  const { World } = await import('/src/world/index.js');
  const { MODELS } = await import('/models.js');
  World.pause(true);
  const stage = new T.Scene(),
    cam = new T.PerspectiveCamera(16, 1, 0.1, 100),
    sun = new T.DirectionalLight(0xfff1dc, LIGHT.sun * 1.12);
  stage.add(new T.HemisphereLight(0xffffff, 0xffdbe0, LIGHT.sky * 1.08), sun);
  sun.position.set(-3, 6, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 1, far: 18 });
  const paper = document.createElement('canvas'),
    x = paper.getContext('2d');
  R.setPixelRatio(1);
  R.setClearColor(0, 0);
  const out = {};
  for (const [name, model] of Object.entries(MODELS)) {
    if (wanted.length && !wanted.includes(name)) continue;
    const g = new T.Group(),
      holder = new T.Group(),
      [turn, lift, roll = 0] = model.view,
      small = model.size || size,
      big = small * 4;
    paper.width = paper.height = small;
    R.setSize(big, big, false);
    model(g);
    g.rotation.order = 'XYZ';
    holder.rotation.set(lift, 0, roll);
    g.rotation.y = -turn;
    holder.add(g);
    stage.add(holder);
    const fit = () => {
      stage.updateMatrixWorld(true);
      const box = new T.Box3(),
        v = V(0, 0, 0);
      g.traverse((m) => {
        if (!m.isMesh || !m.visible) return;
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++)
          box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld));
      });
      return box;
    };
    const d = fit().getSize(V(0, 0, 0));
    holder.scale.setScalar(2 / Math.max(d.x, d.y));
    const c = fit().getCenter(V(0, 0, 0));
    holder.position.sub(c);
    cam.position.set(0, 0, 7.9);
    cam.lookAt(0, 0, 0);
    R.render(stage, cam);
    // Halving twice keeps the edges smooth.
    const half = document.createElement('canvas');
    half.width = half.height = big / 2;
    half.getContext('2d').drawImage(R.domElement, 0, 0, big / 2, big / 2);
    x.clearRect(0, 0, small, small);
    // A soft edge, so that white things can be seen on a white card.
    Object.assign(x, {
      imageSmoothingQuality: 'high',
      shadowColor: '#8a324a66',
      shadowBlur: 5,
      shadowOffsetY: 1.5,
    });
    x.drawImage(half, 0, 0, small, small);
    out[name] = paper.toDataURL('image/webp', 0.72).split(',')[1];
    stage.remove(holder);
  }
  return out;
};

const server = await serve(site);
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.on('pageerror', (error) => console.error(error.message));
  await page.route('**/models.js', async (route) => {
    route.fulfill({
      contentType: 'text/javascript',
      body: await readFile(join(import.meta.dirname, 'models.js')),
    });
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForSelector('body[data-ready]', { state: 'attached' });
  const pictures = await page.evaluate(take, [wanted, SIZE]);

  let bytes = 0;
  for (const [name, data] of Object.entries(pictures)) {
    const file = Buffer.from(data, 'base64');
    bytes += file.length;
    await writeFile(join(site, 'pictures', `${name}.webp`), file);
  }
  console.log(`${Object.keys(pictures).length} pictures, ${Math.round(bytes / 1024)} KB`);
} finally {
  await browser.close();
  server.close();
}
