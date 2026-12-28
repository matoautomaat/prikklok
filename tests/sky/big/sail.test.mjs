// The great ship from one big land to the other and back, in the real page. Afterwards nothing may hold on to the lands you left:
// one shared umbrella once kept every land in memory, about 40 MB a crossing.   NODE_PATH=$(npm root -g) node --test tests/sky/big/sail.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../web'), TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml' };
let chromium = null; try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { /* no browser here */ }

test('the sail between the two big lands arrives, and the lands you left are let go', { skip: !chromium && 'needs Playwright', timeout: 240000 }, async () => {
  const server = http.createServer((q, r) => { try { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])), b = readFileSync(f); r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
  await new Promise(r => server.listen(0, r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--expose-gc'] });
  try {
    const p = await b.newPage({ viewport: { width: 844, height: 390 } }), wrong = []; p.on('pageerror', e => wrong.push(e.message));
    await p.goto(`http://localhost:${server.address().port}/sky/play.html?place=skerry&tier=low&hour=.4&weather=clear&lang=en&notales`);
    const ready = () => p.waitForFunction(() => { const T = window.__sky?.parts?.travel; return window.__sky?.state === 'play' && T?.boat?.ship && !T.busy; }, null, { timeout: 90000 });
    await ready(); await p.evaluate(async () => { const { STARTERS } = await import('/sky/echo/rules/species.js').then(m => m.STARTERS ? m : import('/sky/echo/rules/core.js')), S = window.__sky; if (!S.store.state.started) await S.store.do('start', { species: STARTERS[0] }); window.left = []; });
    for (const to of ['bellwater', 'skerry', 'bellwater']) {
      await p.evaluate(k => { const S = window.__sky; window.left.push(new WeakRef(S.C)); S.parts.travel.fly(k); }, to);
      await p.waitForFunction(() => window.__sky?.C && window.__sky.C !== window.left.at(-1).deref(), null, { timeout: 90000 }); await ready();
      assert.equal(await p.evaluate(() => window.__sky.C.big?.key), to);
    }
    const kept = await p.evaluate(async () => { for (let i = 0; i < 5; i++) { window.gc(); await new Promise(r => setTimeout(r, 400)); } return window.left.map(r => !!r.deref()); });
    assert.deepEqual(kept.slice(0, 2), [false, false], 'a land you left is still in memory'); assert.deepEqual(wrong, []);
  } finally { await b.close(); server.close(); }
});
