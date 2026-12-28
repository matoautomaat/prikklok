// Your palace of ice stands and you open the game on its coast: its files are asked for in the first second, and it is in the very first picture. Whoever has no palace fetches nothing of it.
import test from 'node:test'; import assert from 'node:assert/strict'; import { serve, game, chromium } from './snow/cinema_page.mjs'; import { standsHere } from '../../web/sky/echo/snow.js';
test('only on this coast, and only while it stands', () => { const now = 5e9; assert.ok(standsHere('skerry', { until: now + 1000 }, now)); for (const [l, s] of [['skerry', { until: now - 1 }], ['skerry', undefined], ['skerry', { until: 0 }], ['isles', { until: now + 1000 }], ['peak', { until: now + 1000 }]]) assert.equal(standsHere(l, s, now), false, l); });
test('the first picture has the palace; without one nothing is fetched early', { skip: !chromium, timeout: 420000 }, async () => {
  const S = await serve(), g = await game(S, [844, 390], 'day'), { p } = g; try {
    let asked = new Set(); p.on('request', q => { const f = /echo\/snow\/(run|far|land|castle)\.js/.exec(q.url())?.[1]; if (f) asked.add(f); });
    await p.addInitScript(() => { window.__first = null; performance.setResourceTimingBufferSize(2000); /* the browser keeps 250 files, this coast has more than 300 */ const look = () => { const s = window.__sky; if (s?.state === 'play') { const c = s.parts.snow?.conductor, q = c?.parts, n = c?.stands; window.__first = { part: !!c, stands: !!n, far: q?.far?.calls || 0, up: q?.far?.root.position.y > -1, solid: c?.solids.length || 0 }; } else requestAnimationFrame(look); }; requestAnimationFrame(look); });
    const open = async u => { asked = new Set(); await p.goto(u); await p.waitForFunction(() => window.__first, null, { timeout: 170000 }); return p.evaluate(() => window.__first); }, url = p.url().replace('&snow=day', '');
    const r = await open(url), n = await p.evaluate(() => { const l = performance.getEntriesByType('resource'), t = n => l.find(e => e.name.includes(n))?.startTime ?? 1e9; return { main: t('sky/main.js'), palace: Math.max(...['run', 'far', 'land', 'castle'].map(k => t(`echo/snow/${k}.js`))), now: performance.now() }; });
    assert.ok(r.stands && (r.far && r.up || r.solid > 100), 'in the first picture: ' + JSON.stringify(r)); console.log(`asked for ${Math.round(n.palace - n.main)} ms after the game itself, the first picture came at ${Math.round(n.now - n.main)}`);
    assert.ok(n.palace - n.main < Math.max(1000, (n.now - n.main) / 3), 'asked for in the first second (a slow machine: in the first third)');
    // a file that never comes: the game opens all the same
    await p.route('**/snow/far.js', () => {}); const t = Date.now(), q = await open(url); assert.equal(q.far, 0); console.log(`without it after ${Date.now() - t} ms`); await p.unrouteAll({ behavior: 'ignoreErrors' });
    assert.equal((await open(url.replace('place=skerry', 'place=isles'))).part, false, 'another land'); assert.equal(asked.size, 0, 'and nothing of it');
    assert.equal((await open(url + '&fresh=1')).part, false, 'no palace'); assert.ok(!asked.has('castle') && !asked.has('far')); assert.deepEqual(g.bad, []);
  } finally { await g.b.close(); S.end(); }
});
