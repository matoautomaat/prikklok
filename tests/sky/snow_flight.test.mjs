// The flight round her palace after the song: three calm shots, nothing jumps, one tap ends it, and afterwards she stands beside you before a palace that is really drawn.
import test from 'node:test'; import assert from 'node:assert/strict';
import { SHOTS, LONG, CALM, DIP, along, eyeAt } from '../../web/sky/echo/snow/flight.js'; import { PLACES } from '../../web/sky/echo/snow/places.js'; import { WORDS } from '../../web/sky/echo/snow/texts.js'; import { solids as bridge, onBridge, highOf } from '../../web/sky/echo/snow/bridge_plan.js'; import { makeCourse } from '../../web/sky/places/skerry.js';
import { SIZES, chromium, game, press, serve, stands, story, wait } from './snow/cinema_page.mjs';
const far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

test('8 to 10 seconds; every curve touches its points; a cut is dark, and the first and the last picture too', () => {
  assert.ok(LONG >= 8 && LONG <= 10); for (const s of SHOTS) for (const p of [s.e, s.l]) p.forEach((q, i) => assert.ok(far(along(p, i / (p.length - 1)), q) < 1e-9));
  for (const t of [0, LONG / 3, LONG * 2 / 3, LONG]) assert.ok(eyeAt(t).dark > .99, 'dark at ' + t); for (let n = 0; n < 3; n++) assert.equal(eyeAt((n + .5) * LONG / 3).dark, 0); assert.ok(DIP < .3);
});
test('inside a shot the lens never jumps and never turns back', () => {
  let was = eyeAt(0); for (let t = 1 / 60; t < LONG; t += 1 / 60) { const q = eyeAt(t); if (q.n === was.n) assert.ok(far(q.e, was.e) < .75 && far(q.l, was.l) < .3 && Math.abs(q.f - was.f) < .15, 'T ' + t.toFixed(2)); else assert.equal(q.n, was.n + 1); was = q; }
});
test('the second shot shows all of it: from the water to the light on the highest tower, on a phone on its side', () => {
  const up = (e, p) => Math.atan2(p[1] - e[1], Math.hypot(p[0] - e[0], p[2] - e[2])) * 180 / Math.PI; for (let t = LONG / 3 + .01; t < LONG * 2 / 3; t += .1) { const q = eyeAt(t), mid = up(q.e, q.l), top = up(q.e, [PLACES.H.x, 61.3, PLACES.H.z - 5]) - mid, foot = up(q.e, [PLACES.H.x, 0, PLACES.H.z]) - mid; assert.ok(top < q.f / 2 - 1 && foot > -q.f / 2 + 1, `T ${t.toFixed(1)}: ${foot.toFixed(1)} to ${top.toFixed(1)} of ${q.f / 2}`); }
});
test('the lens goes through no ground, no tree and no rock on the way', () => {
  const C = makeCourse(); for (const s of bridge()) C.more(s); for (let t = 0; t <= LONG; t += .05) { const q = eyeAt(t), [x, y, z] = q.e; assert.ok(!onBridge(x, z, 2.5) || y > highOf(z) + 6, `the bridge, T ${t.toFixed(2)}`); assert.ok(y > (C.ground(x, z) ?? -9) + 2, 'T ' + t.toFixed(2)); if (q.n < 2) for (const s of C.solids) if (s.kind !== 'land' && s.h && y < (s.y ?? 0) + s.h + 9) assert.ok(Math.hypot(x - (s.x ?? s.cx), z - (s.z ?? s.cz)) > 4, `T ${t.toFixed(2)}: ${x.toFixed(0)}, ${z.toFixed(0)}`); }
});
test('less movement: one view that stands still', () => { const a = eyeAt(0, true); for (let t = 0; t < CALM; t += .2) { const q = eyeAt(t, true); assert.deepEqual([q.e, q.l, q.f], [a.e, a.l, a.f]); } assert.equal(eyeAt(CALM / 2, true).dark, 0); });

const again = async p => { await p.evaluate(({ x, z }) => __sky.set(x, .3, z, Math.PI), PLACES.lantern); await press(p, WORDS.b_replay[0]); await story(p); await wait(1200); await p.evaluate(() => __sky.parts.snow.conductor.film.skip()); await p.waitForFunction(() => __sky.parts.snow.conductor.film?.flight && __sky.parts.snow.conductor.film.shot >= 0, null, { timeout: 60000 }); };
for (const size of SIZES) test(`after a skipped film: the whole flight, within what a small phone can draw, and she is beside you, at ${size.join('x')}`, { skip: !chromium && 'no Playwright', timeout: 600000 }, async () => {
  const S = await serve(); let g; try {
    g = await game(S, size, 'day'); const { p } = g; await again(p);
    const r = await p.evaluate(() => new Promise(ok => { const C = __sky.parts.snow.conductor, I = __sky.w.renderer.info.render, m = C.parts.castle.mesh, out = { tri: 0, calls: 0, shots: new Set(), waits: 0, bare: 0 }; let front = 0; m.front.onBeforeRender = () => { front++; }; const f = () => { const F = C.film; if (!F?.flight) { m.front.onBeforeRender = () => {}; return ok({ ...out, shots: [...out.shots] }); } if (F.T > .1) { out.tri = Math.max(out.tri, I.triangles); out.calls = Math.max(out.calls, I.calls); out.shots.add(F.shot); if (__sky.w.look.isWaiting(C.parts.castle.root)) out.waits++; if (F.shot < 2 && !front) out.bare++; } front = 0; requestAnimationFrame(f); }; f(); }));
    assert.deepEqual(r.shots, [0, 1, 2]); assert.equal(r.waits, 0, 'nothing of it is still coming'); assert.equal(r.bare, 0, 'no picture without the palace'); assert.ok(r.tri <= 130000 && r.calls <= 90, JSON.stringify(r));
    await stands(p, 'after the flight'); await g.shot('beside'); assert.equal(await p.locator('.snowfly').count(), 0); const e = await p.evaluate(() => { const q = __sky.parts.snow.conductor.figures.e.B.root.position; return [q.x, q.z]; }); assert.ok(Math.hypot(e[0] - PLACES.player.x, e[1] - PLACES.player.z) < 2, 'she stands beside you');
    await p.evaluate(({ x, z }) => __sky.set(x, 1, z, Math.PI), { x: PLACES.player.x, z: PLACES.player.z - 9 }); await p.waitForFunction(() => { const C = __sky.parts.snow.conductor, h = C.parts.castle.point('eira'), q = C.figures.e.B?.root.position; return q && Math.hypot(q.x - h.x, q.z - h.z) < .5; }, null, { timeout: 180000 }); /* she walks there */ assert.deepEqual(g.bad, []);
  } finally { await g?.b.close(); S.end(); }
});
test('one tap in the middle ends it, and with less movement the lens stands still', { skip: !chromium && 'no Playwright', timeout: 600000 }, async () => {
  const S = await serve(); let g; try {
    g = await game(S, SIZES[0], 'day'); const { p } = g; await again(p); await p.waitForFunction(() => __sky.parts.snow.conductor.film?.T > .8, null, { timeout: 30000 }); await p.touchscreen.tap(300, 200); await p.waitForFunction(() => !__sky.parts.snow.conductor.film, null, { timeout: 6000 }); await stands(p, 'after the tap');
    await p.emulateMedia({ reducedMotion: 'reduce' }); /* the game asks for it once, when it opens */ await p.reload(); await p.waitForFunction(() => window.__sky && __sky.state === 'play' && __sky.parts.snow?.conductor, null, { timeout: 170000 }); await again(p); assert.equal(await p.evaluate(() => __sky.parts.snow.conductor.K.still), true); const at = () => p.evaluate(() => __sky.w.camera.position.toArray()), a = await at(); await wait(1200); await g.shot('still'); assert.deepEqual(await at(), a); await stands(p, 'less movement'); assert.deepEqual(g.bad, []);
  } finally { await g?.b.close(); S.end(); }
});
