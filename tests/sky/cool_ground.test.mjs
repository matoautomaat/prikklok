// On a phone the middle tier too looks the colour of the meadow up in one small picture (nature.js: painted), and the depth is not kept after a picture (look.js: DROP_DEPTH).
// It has to look the same, in the great lands as well; a computer and the highest tier work it out as before. NODE_PATH=$(npm root -g)      PLACES=isles,skerry for only some lands
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
const WEB = new URL('../../web/', import.meta.url), { chromium } = (() => { try { return createRequire(import.meta.url)('playwright'); } catch { return {}; } })();
const skip = !chromium && 'no Playwright here: NODE_PATH=$(npm root -g)', TYPE = { js: 'text/javascript', css: 'text/css', html: 'text/html', svg: 'image/svg+xml', webp: 'image/webp' };
const LANDS = { isles: 'place=isles', bellwater: 'place=bellwater', skerry: 'place=skerry', awake: 'place=haunt&rose=awake' }, want = (process.env.PLACES || Object.keys(LANDS).join()).split(',');
let server, browser;
before(async () => {
  if (skip) return;
  server = http.createServer(async (q, s) => { const f = new URL(q.url, 'http://x').pathname; try { const b = await readFile(new URL('.' + f, WEB)); s.setHeader('content-type', TYPE[f.split('.').pop()] || 'application/octet-stream'); s.end(b); } catch { s.statusCode = 404; s.end(); } });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
});
after(async () => { await browser?.close(); server?.close(); });
async function open(q, touch) {
  const c = await browser.newContext({ viewport: { width: 402, height: 874 }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 }), page = await c.newPage(); await page.goto(`http://127.0.0.1:${server.address().port}/sky/play.html?${q}&tier=medium&hour=.4&weather=clear&lang=en`);
  const ready = () => page.waitForFunction(() => window.__sky && __sky.state === 'play', null, { timeout: 200000, polling: 500 }); await ready(); await page.waitForTimeout(4000); await ready(); /* the awake forest starts the page once more */ return page;
}
const key = page => page.evaluate(() => { let m; __sky.w.scene.traverse(o => { if (o.name === 'land') m = o.material; }); return m.customProgramCacheKey(); });

for (const land of want) test(`${land}: on a phone the painted ground looks like the one that is worked out`, { skip, timeout: 420000 }, async () => {
  const page = await open(LANDS[land], true); assert.match(await key(page), /\|ground\|painted$/);
  const r = await page.evaluate(() => { // in one breath, so nothing moves in between; only the land and its rock
    window.requestAnimationFrame = () => 0; const w = __sky.w, r = w.renderer, gl = r.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, all = [], mats = new Set(); let error = 0; const tell = () => { const e = gl.getError(); if (e) error = e; };
    w.scene.traverse(o => { if (!o.isMesh && !o.isPoints) return; if (/^(land|cliff)$/.test(o.name)) mats.add(o.material); else { all.push([o, o.layers.mask]); o.layers.mask = 0; } });
    const shot = () => { for (const m of mats) m.needsUpdate = true; w.look.render(0); const p = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); return p; };
    const a = shot(), again = shot(), paint = w.look.paint; w.look.paint = null; const b = shot(); w.look.paint = paint; shot();
    const diff = (a, b) => { let sum = 0, far = 0, seen = 0; for (let i = 0; i < a.length; i += 4) { if (a[i] + a[i + 1] + a[i + 2] < 12) continue; seen++; const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); sum += d; if (d > 12) far++; } return { mean: sum / seen, far: far / seen, seen: seen / (W * H) }; };
    const o = diff(a, b), same = diff(a, again); w.sharpness(.1); tell(); for (let i = 0; i < 100; i++) w.look.render(1 / 30); tell(); for (const [o, m] of all) o.layers.mask = m; return { ...o, same: same.mean, error };
  });
  console.log(land, JSON.stringify(r)); assert.equal(r.error, 0, 'no error of the card after a hundred pictures'); assert.ok(r.seen > .1, `there is land in the picture: ${r.seen}`); assert.ok(r.mean > 0, 'two ways of drawing it were compared'); assert.ok(r.mean < 2, `mean ${r.mean} of 255`); assert.ok(r.far < .01, `${r.far * 100}% further off`);
  if (land === want[0]) { await page.evaluate(() => { __sky.w.setTier('high'); __sky.w.update?.length; }); assert.match(await key(page), /\|ground$/, 'the highest tier works it out'); } await page.context().close();
});
test('a computer on the middle tier works it out as before', { skip, timeout: 240000 }, async () => { const page = await open('place=isles', false); assert.match(await key(page), /\|ground$/); await page.context().close(); });
