// In a ride of the fair "Get off" and the button of the view lie clear of each other, also once the buttons of the fight are there. The view lay on top of "Get off": you kept going round.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const { open } = createRequire(import.meta.url)('./tools/crawl.cjs');
test('the fair: you can always press "Get off"', async () => {
  const G = await open({ place: 'fair', wait: 1500 });
  try {
    // stand at the carousel and press "Get on" (it can go away for a moment while the land is still coming in)
    await G.p.waitForFunction(() => { if (document.querySelector('.sky.is-ride')) return true; const q = __sky.p; if (Math.hypot(q.x + 20, q.z - 5) > 1) __sky.set(-20, 0.2, 5, 0); const b = document.querySelector('.sky-act.is-on .sky-do'); if (b) for (const k of ['pointerdown', 'pointerup', 'click']) b.dispatchEvent(k === 'click' ? new MouseEvent(k, { bubbles: true }) : new PointerEvent(k, { bubbles: true, pointerId: 5 })); return false; }, null, { timeout: 60000, polling: 700 });
    await G.p.waitForFunction(() => document.querySelector('.sky.is-ride .fr-see.is-on'), null, { timeout: 40000 }); await G.p.evaluate(() => document.querySelector('.sky').classList.add('rt-arms')); // the buttons of the fight have come
    for (const [width, height, touch] of [[844, 390, true], [390, 844, true], [1280, 720, false]]) {
      await G.p.setViewportSize({ width, height }); await G.p.evaluate(t => document.querySelector('.sky').classList.toggle('is-touch', t), touch); await G.p.waitForTimeout(900);
      const [a, b, hit] = await G.p.evaluate(() => { const r = q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }, a = r('.sky-act .sky-do'); return [a, r('.fr-see'), !!document.elementFromPoint((a[0] + a[2]) / 2, (a[1] + a[3]) / 2)?.closest('.sky-do')]; });
      assert.ok(b[3] <= a[1] || b[1] >= a[3], `${width} x ${height}: Get off ${a}, view ${b}`); assert.ok(hit, 'the middle of Get off is Get off'); assert.ok(a[3] < height && a[2] < width, 'on the screen');
    }
  } finally { await (G.close?.() ?? G.b?.close()); }
});
