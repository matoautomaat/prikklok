// Who saved star pieces before the food had to be found gets feasts and dishes for them, and is TOLD so, once, also when the service answers before the page listens.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
const { chromium } = createRequire(import.meta.url)('playwright'), WEB = new URL('../../web/', import.meta.url), T = { js: 'text/javascript', css: 'text/css', html: 'text/html', json: 'application/json', svg: 'image/svg+xml' };
test('an old save hears once what its star pieces became', { timeout: 240000 }, async () => {
  const db = memoryDb(), core = createCore(db); await core.run({ staff: 'v', action: 'start', args: { species: 'bambas', rid: 'told-start-1' }, now: Date.now() });
  const old = JSON.parse(JSON.stringify(db.dump())), P = old.players.v; delete P.bag.feasts; delete P.bag.dishes; delete P.meals; delete P.present; Object.assign(P.bag.shards, { ember: 18, stone: 17, bloom: 0 }); // as it was before
  const s = http.createServer((q, a) => { try { const f = readFileSync(new URL('.' + q.url.split('?')[0], WEB)); a.setHeader('content-type', T[q.url.split('?')[0].split('.').pop()] || 'application/octet-stream'); a.end(f); } catch { a.statusCode = 404; a.end(); } }).listen(0);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); try {
    const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); p.setDefaultTimeout(180000);
    await p.addInitScript(v => { if (!localStorage.getItem('echo.world.v')) localStorage.setItem('echo.world.v', v); window.told = []; const at = new Set(); setInterval(() => { const l = [...document.querySelectorAll('body *')].filter(e => !e.children.length && /^Cooked from what you had saved/.test(e.textContent)); for (const e of l) if (!at.has(e)) { at.add(e); told.push(e.textContent); } }, 150); }, JSON.stringify(old));
    const go = () => p.goto(`http://127.0.0.1:${s.address().port}/sky/play.html?place=isles&tier=low&me=v&hour=.4&weather=clear&lang=en&notales`);
    await go(); await p.waitForFunction(() => window.told.length, null, { polling: 300, timeout: 120000 }).catch(() => {}); const said = await p.evaluate(() => told); assert.equal(said.length, 1, 'it is told'); assert.match(said[0], /Fire hotpot feast/); assert.match(said[0], /Clay-pot rice ×2, 5 snacks$/, 'five pieces are left: a snack for each');
    await go(); await p.waitForFunction(() => window.__sky?.state === 'play', null, { polling: 300 }); await p.waitForTimeout(9000); assert.deepEqual(await p.evaluate(() => told), [], 'and not again');
  } finally { await b.close(); s.close(); }
});
