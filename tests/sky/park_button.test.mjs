// The button "Park map" lies clear of the small map, on a phone sideways and upright. It lay on top of it: half of the map was gone and a tap on it opened the wrong one.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const { open } = createRequire(import.meta.url)('./tools/crawl.cjs');
test('Disney Park: the button of the park map does not cover the small map', async () => {
  const G = await open({ place: 'park', wait: 1500 });
  try { for (const [width, height] of [[844, 390], [390, 844]]) {
    await G.p.setViewportSize({ width, height }); await G.p.waitForFunction(() => { const r = q => document.querySelector(q)?.getBoundingClientRect().width > 20; return r('.sky-mini') && r('.dp-top [data-do=menu]'); }, null, { timeout: 40000 });
    const [a, b] = await G.p.evaluate(() => ['.sky-mini', '.dp-top [data-do=menu]'].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }));
    assert.ok(b[1] >= a[3] || b[0] >= a[2], `${width} x ${height}: map ${a.map(Math.round)}, button ${b.map(Math.round)}`); assert.ok(b[3] < height / 2 && b[2] < width, 'on the screen, clear of the thumb'); } }
  finally { await (G.close?.() ?? G.b?.close()); }
});
test('Disney Park: at a gate with a small game "Ride" lies clear of "Play"', async () => { // it lay on top of it, once the buttons of the fight were there
  const G = await open({ place: 'park', wait: 1500 });
  try { await G.p.waitForFunction(() => { if (Math.hypot(__sky.p.x - 22, __sky.p.z - 121.33) > 1) __sky.set(22, 0.1, 121.33, 3.14); return document.querySelector('.gm-ride') && document.querySelector('.sky-act.is-on .sky-do'); }, null, { timeout: 60000, polling: 800 });
    await G.p.evaluate(() => document.querySelector('.sky').classList.add('rt-arms', 'is-touch'));
    for (const [width, height] of [[844, 390], [390, 844]]) { await G.p.setViewportSize({ width, height }); await G.p.waitForTimeout(900);
      const [a, b, n, m] = await G.p.evaluate(() => ['.gm-ride', '.sky-act .sky-do', '.sky-act', '.sky-tools'].map(q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }));
      assert.ok(a[3] <= b[1] && a[3] <= n[1] + 2, `${width} x ${height}: Ride ${a}, Play ${b}, with its name ${n}`); assert.ok(a[1] >= m[3] && a[2] <= width, `on the screen, under the book ${m}: ${a}`); } }
  finally { await (G.close?.() ?? G.b?.close()); }
});
