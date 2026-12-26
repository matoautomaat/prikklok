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
