// On a low quality the colour of the meadow is painted once and then only looked up (nature.js: paint). It has to look the same. NODE_PATH=$(npm root -g)
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
const WEB = new URL('../../web/', import.meta.url), { chromium } = (() => { try { return createRequire(import.meta.url)('playwright'); } catch { return {}; } })();
const skip = !chromium && 'no Playwright here: NODE_PATH=$(npm root -g)', TYPE = { js: 'text/javascript', css: 'text/css', html: 'text/html', svg: 'image/svg+xml', webp: 'image/webp' };
let server, browser, page;
before(async () => {
  if (skip) return;
  server = http.createServer(async (q, s) => { const f = new URL(q.url, 'http://x').pathname; try { const b = await readFile(new URL('.' + f, WEB)); s.setHeader('content-type', TYPE[f.split('.').pop()] || 'application/octet-stream'); s.end(b); } catch { s.statusCode = 404; s.end(); } });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  page = await browser.newPage({ viewport: { width: 390, height: 844 } }); await page.goto(`http://127.0.0.1:${server.address().port}/sky/play.html?tier=low&fresh=1&hour=0.4&weather=clear`);
  await page.waitForFunction(() => window.__sky && __sky.state === 'play', null, { timeout: 180000 });
});
after(async () => { await browser?.close(); server?.close(); });
const land = () => page.evaluate(() => { let m; __sky.w.scene.traverse(o => { if (o.name === 'land') m = o.material; }); return { key: m.customProgramCacheKey(), wide: __sky.w.renderer.properties.get(m).uniforms.nPaint.value.image.width }; });

test('the painted meadow looks like the one that is worked out', { skip, timeout: 240000 }, async () => {
  const l = await land(); assert.match(l.key, /\|ground\|painted$/); assert.ok(l.wide > 100 && l.wide <= 513, `one small picture: ${l.wide}`);
  const { mean, far, seen } = await page.evaluate(() => { // in one breath, so nothing moves in between; only the land and its rock
    const w = __sky.w, r = w.renderer, gl = r.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, all = [], mats = new Set();
    w.scene.traverse(o => { if (!o.isMesh && !o.isPoints) return; if (/^(land|cliff)$/.test(o.name)) mats.add(o.material); else { all.push([o, o.layers.mask]); o.layers.mask = 0; } });
    const shot = () => { for (const m of mats) m.needsUpdate = true; w.look.render(0); const p = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); return p; };
    const a = shot(), paint = w.look.paint; w.look.paint = null; const b = shot(); w.look.paint = paint; shot(); for (const [o, m] of all) o.layers.mask = m;
    let sum = 0, far = 0, seen = 0; for (let i = 0; i < a.length; i += 4) { if (a[i] + a[i + 1] + a[i + 2] < 12) continue; seen++; const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); sum += d; if (d > 12) far++; } return { mean: sum / seen, far: far / seen, seen: seen / (W * H) };
  });
  assert.ok(seen > 0.2, `there is land in the picture: ${seen}`); assert.ok(mean > 0, 'two ways of drawing it were compared'); assert.ok(mean < 2, `mean ${mean} of 255`); assert.ok(far < 0.01, `${far * 100}% further off`);
});
test('it goes along when the quality changes while you play', { skip, timeout: 240000 }, async () => {
  await page.evaluate(() => __sky.w.setTier('medium')); await page.waitForTimeout(1500); assert.match((await land()).key, /\|ground$/);
  await page.evaluate(() => __sky.w.setTier('low')); await page.waitForTimeout(1500); assert.match((await land()).key, /\|painted$/);
});
