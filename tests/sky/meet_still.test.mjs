// look.js meet(): it walks past every thing in the world only when something was added, and still nothing new is drawn before it is ready. NODE_PATH=$(npm root -g) node --test tests/sky/meet_still.test.mjs
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const WEB = new URL('../../web/', import.meta.url), { chromium } = (() => { try { return createRequire(import.meta.url)('playwright'); } catch { return {}; } })();
const skip = !chromium && 'no Playwright here: NODE_PATH=$(npm root -g)', TYPE = { js: 'text/javascript', css: 'text/css', html: 'text/html', svg: 'image/svg+xml', webp: 'image/webp' };
let server, browser, page;
before(async () => {
  if (skip) return;
  server = http.createServer(async (q, s) => { const f = new URL(q.url, 'http://x').pathname; try { const b = await readFile(new URL('.' + f, WEB)); s.setHeader('content-type', TYPE[f.split('.').pop()] || 'application/octet-stream'); s.end(b); } catch { s.statusCode = 404; s.end(); } });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  page = await browser.newPage({ viewport: { width: 390, height: 844 } }); await page.goto(`http://127.0.0.1:${server.address().port}/sky/play.html?place=isles&tier=low&hour=0.4&weather=clear&lang=en&fresh=1`);
  await page.waitForFunction(() => window.__sky?.w?.scene && __sky.state !== 'load' && !__sky.w.look.waiting, null, { timeout: 180000, polling: 300 });
});
after(async () => { await browser?.close(); server?.close(); });

test('something new, also deep inside a group, waits hidden from its first picture until it is ready; standing still nobody searches', { skip, timeout: 240000 }, async () => {
  const out = await page.evaluate(async () => {
    const THREE = await import('/vendor/three-0.188.0/three-wok.min.js'), { scene, look, camera } = __sky.w, L = look, step = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    let walks = 0; const real = scene.traverse; scene.traverse = function (f) { if (f.name === 'look_') walks++; return real.call(this, f); };
    const at = f => { const g = new THREE.Group(), deep = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.ShaderMaterial({ fragmentShader: `void main() { gl_FragColor = vec4(${f}); }` })); g.add(deep); scene.add(g); L.render(0); const a = [L.isWaiting(g), m.layers.mask]; deep.add(m); L.render(0); return { g, m, empty: a[0], hidden: L.isWaiting(g) && m.layers.mask === 0 }; };
    const one = at('.1, .2, .3, 1.'), two = at('.3, .2, .1, 1.'), res = { empty: one.empty, hidden: [one.hidden, two.hidden] }; for (let i = 0; i < 900 && (L.isWaiting(one.g) || L.isWaiting(two.g)); i++) await step(); res.shown = [one.m.layers.mask, two.m.layers.mask]; scene.remove(one.g, two.g);
    const real_ = THREE.Object3D.prototype.add; let adds = 0; THREE.Object3D.prototype.add = function (...a) { adds++; return real_.apply(this, a); }; walks = 0; let n = 0; for (; n < 90; n++) L.render(0); res.walks = walks; res.adds = adds; THREE.Object3D.prototype.add = real_; delete scene.traverse; return res;
  });
  assert.equal(out.empty, false); assert.deepEqual(out.hidden, [true, true], 'new things were drawn before they were ready'); assert.deepEqual(out.shown, [1, 1], 'they never came'); assert.ok(out.walks >= 1 && out.walks <= 3 + out.adds, `${out.walks} walks in 90 pictures`);
});
