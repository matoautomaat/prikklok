// Who saved star pieces before the food had to be found gets feasts and dishes for them, and is TOLD so, once, also when the service answers before the page listens.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
const { chromium } = createRequire(import.meta.url)('playwright'), WEB = new URL('../../web/', import.meta.url), T = { js: 'text/javascript', css: 'text/css', html: 'text/html', json: 'application/json', svg: 'image/svg+xml' };
const START = ['start', { species: 'bambas', rid: 'told-start-1' }], as = data => { const db = memoryDb(data && { data }), core = createCore(db); return { run: (action, args = {}) => core.run({ staff: 'v', action, args, now: Date.now() }), dump: () => JSON.parse(JSON.stringify(db.dump())) }; };
async function before() { // a save as it was before: star pieces, no feasts
  const g = as(); await g.run(...START); const d = g.dump(), P = d.players.v; delete P.bag.feasts; delete P.bag.dishes; delete P.meals; delete P.present; Object.assign(P.bag.shards, { ember: 18, stone: 17, bloom: 0 }); return d;
}
async function phone(data, f) { // one phone; f gets open(): opens the page, waits for the line and a while longer -> every time it was said
  const s = http.createServer((q, a) => { try { const f = readFileSync(new URL('.' + q.url.split('?')[0], WEB)); a.setHeader('content-type', T[q.url.split('?')[0].split('.').pop()] || 'application/octet-stream'); a.end(f); } catch { a.statusCode = 404; a.end(); } }).listen(0);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); try {
    const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); p.setDefaultTimeout(180000);
    await p.addInitScript(v => { if (!localStorage.getItem('echo.world.v')) localStorage.setItem('echo.world.v', v); window.told = []; const at = new Set(); setInterval(() => { const l = [...document.querySelectorAll('body *')].filter(e => !e.children.length && /^Cooked from what you had saved/.test(e.textContent)); for (const e of l) if (!at.has(e)) { at.add(e); told.push(e.textContent); } }, 150); }, JSON.stringify(data));
    await f(async () => { await p.goto(`http://127.0.0.1:${s.address().port}/sky/play.html?place=isles&tier=low&me=v&hour=.4&weather=clear&lang=en&notales`); await p.waitForFunction(() => window.__sky?.state === 'play', null, { polling: 300 }); await p.waitForFunction(() => told.length, null, { polling: 300, timeout: 9000 }).catch(() => {}); await p.waitForTimeout(5000); return p.evaluate(() => told); });
  } finally { await b.close(); s.close(); }
}
const right = said => { assert.equal(said.length, 1, 'told, once'); assert.match(said[0], /Fire hotpot feast/); assert.match(said[0], /Clay-pot rice ×2, 5 snacks$/, 'five pieces are left: a snack for each'); };
test('an old save hears what its star pieces became, and never again: not from the service, not from the page itself', { timeout: 240000 }, async () => {
  await phone(await before(), async open => { right(await open()); assert.deepEqual(await open(), []); });
});
test('an old page that was still open swallowed the word of the service: the new page says it by itself, once on this phone', { timeout: 240000 }, async () => {
  const g = as(await before()); assert.ok((await g.run('hello')).present, 'that was the only time the service says it'); await phone(g.dump(), async open => { right(await open()); assert.deepEqual(await open(), []); });
});
test('a new player without star pieces hears nothing of it', { timeout: 240000 }, async () => {
  const g = as(); await g.run(...START); await g.run('hello'); const d = g.dump(); assert.ok(Object.values(d.players.v.bag.shards).every(n => !n)); await phone(d, async open => assert.deepEqual(await open(), []));
});
