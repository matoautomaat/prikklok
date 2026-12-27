// The terrace of Chen's Garden in the real game: a dish on a table outside is drawn, also so far from the house that the rooms are not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const root = new URL('../../web/', import.meta.url), TYPE = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', wasm: 'application/wasm' };
let chromium = null; for (const from of [import.meta.url, '/opt/node22/lib/node_modules/']) try { chromium ||= createRequire(from)('playwright').chromium; } catch { /* the next place */ }

test('what stands on a table of the terrace is drawn, near the house and far from it', { skip: !chromium && 'no Playwright here', timeout: 400000 }, async () => {
  const s = createServer(async (q, r) => { const f = new URL('.' + decodeURIComponent(new URL(q.url, 'http://x').pathname), root); try { const b = await readFile(f); r.writeHead(200, { 'content-type': TYPE[f.pathname.split('.').pop()] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } }); await new Promise(ok => s.listen(0, ok));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await b.newPage({ viewport: { width: 480, height: 270 } }), bad = []; p.setDefaultTimeout(180000); p.on('pageerror', e => bad.push(e.message)); await p.goto(`http://localhost:${s.address().port}/sky/play.html?tier=low&hour=.45&weather=clear&lang=en&combat=0`); await p.waitForFunction(() => window.__sky?.state === 'play', null, { polling: 300 });
    const stand = (x, z) => p.evaluate(async ([x, z]) => { const m = await import('/sky/places/resto_plan.js'), w = m.toWorld(x, 0.2, z); __sky.w.setTier = () => false; __sky.set(w.x, w.y, w.z, 0); }, [x, z]), wait = ms => new Promise(ok => setTimeout(ok, ms));
    const look = () => p.evaluate(() => { const I = __sky.parts.resto.part('inn'), t = I.loose.children.find(q => q.name === 'dishes'); let on = true; for (let q = t; q; q = q.parent) on &&= q.visible; return { rooms: I.group.visible, on, drawn: t.geometry.drawRange.count }; });
    await stand(-12, 12.6); await p.waitForFunction(() => __sky.parts.resto?.part?.('inn') && __sky.parts.resto.part('garden') && __sky.parts.resto.part('crowd'), null, { polling: 300 });
    for (const [x, z, id, rooms] of [[-12, 12.6, 't2.0', true], [-15.4, 22.6, 't5.0', false]]) {
      await stand(x, z); await wait(3000); await p.evaluate(id => { const R = __sky.parts.resto, s = R.part('garden').seats.find(q => q.id === id); R.part('inn').food(s, 'rice', 1); }, id); await wait(1500); const a = await look();
      assert.equal(a.rooms, rooms, id); assert.ok(a.on, id + ': the dishes are drawn'); assert.ok(a.drawn > 0, id + ': there is something to draw'); // counted right before and in the pictures right after: a second later another guest may have got a plate, and that is counted too
      // the plates are one mesh, made again as a whole: when another guest's plate or the distance changed in that same picture the count says nothing, so then it is done once more
      const gone = await p.evaluate(async id => { const I = __sky.parts.resto.part('inn'), n = () => I.loose.children.find(q => q.name === 'dishes').geometry.drawRange.count, others = () => JSON.stringify([...I.served].filter(q => q[0] !== id)), pic = () => new Promise(requestAnimationFrame), dish = I.served.get(id)[0]; let was = 0, now = 0; for (let k = 0; k < 12; k++) { I.food(id, dish, 1); for (let i = 0; i < 4; i++) await pic(); const o = others(); was = n(); I.food(id, null); for (let i = 0; i < 8; i++) { await pic(); if (n() !== was) break; } now = n(); if (I.served.has(id)) return [was, was]; if (others() === o && now < was) break; if (others() === o && k > 5) break; } return [was, now]; }, id); assert.ok(gone[1] < gone[0], `${id}: taken away again, ${gone[0]} to ${gone[1]}`);
    }
    assert.deepEqual(bad, []);
  } finally { await b.close(); s.close(); }
});
