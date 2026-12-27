// PARTY PLAZA in a real page: the second and the third game begin just like the first. (Once they were over in a few seconds: the clock of the game before was still in it.) NODE_PATH=$(npm root -g)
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
  page = await browser.newPage({ viewport: { width: 390, height: 844 } }); await page.goto(`http://127.0.0.1:${server.address().port}/sky/play.html?place=park&tier=low&fresh=1&hour=0.4&weather=clear&lang=en`);
  await page.waitForFunction(() => window.__sky && __sky.state === 'play' && __sky.parts.resto?.games, null, { timeout: 180000 });
});
after(async () => { await browser?.close(); server?.close(); });
// opens a gate and writes down what is shown, until the thumbs may play; then the game is made short and played to its end
const play = g => page.evaluate(async g => {
  const G = __sky.parts.resto.games, s = G.spots.find(q => q.game === g), seen = [], T0 = performance.now(); __sky.set(s.x, 0.4, s.z + 1, 0); await new Promise(r => setTimeout(r, 300)); G.open(s); let first = null;
  await new Promise((ok, no) => { const look = () => { const R = G.party?.R, k = R?.phase; if (k && k !== 'wheel' && seen.at(-1) !== k) { seen.push(k); if (k === 'play') first = R.M.s.t; } if (k === 'end') return ok(); if (k === 'play' && R.M.s.end - R.M.s.t > 40) R.M.s.end = R.M.s.t + 30; if (performance.now() - T0 > 100000) return no(new Error('stuck: ' + seen)); requestAnimationFrame(look); }; look(); });
  return { seen, first };
}, g);
test('every game has its line and its 3-2-1, also the second and the third after the page was loaded', { skip, timeout: 400000 }, async () => {
  for (const g of ['photo', 'sleep', 'photo']) {
    const { seen, first } = await play(g); assert.deepEqual(seen, ['rule', 'count', 'play', 'end'], g); assert.ok(first <= 45, `${g}: it began at step ${first}`);
    await page.locator('.pt-out').tap().catch(() => page.evaluate(() => document.querySelector('.pt-out').click())); await page.waitForFunction(() => !document.querySelector('.pt'), null, { timeout: 10000 });
  }
});
