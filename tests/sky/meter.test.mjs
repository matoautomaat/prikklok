// The small honest meter (echo/meter.js) and the calm rhythm that saves the battery (device.js: pace.calm).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMeter, forget } from '../../web/sky/echo/meter.js';
import { createPace } from '../../web/sky/device.js';

test('the meter: pictures a second, the slowest second, the longest picture and what was going on, under 1 kB', () => {
  forget(); const m = createMeter({ about: () => ({ tier: 'medium', step: 1, w: 844, h: 390, dpr: 3 }) }); assert.equal(m.report(), null, 'nothing to tell yet');
  for (let i = 0; i < 600; i++) m.frame(1 / 60, 'camp'); m.frame(0.21, 'battle'); for (let i = 0; i < 40; i++) m.frame(1 / 25, 'meadow'); for (let i = 0; i < 60; i++) m.frame(1 / 30, 'book', 1); m.frame(90, 'away'); m.lost('lost'); m.loaded(7.2);
  const r = m.report(); assert.equal(r.at, 'battle'); assert.equal(r.long, 210); assert.ok(r.fps > 40 && r.fps < 60); assert.ok(r.low < 27 && r.low > 10); assert.ok(r.late > 0.05 && r.late < 0.07, '30 a second by choice is not late: ' + r.late); assert.equal(r.lost, 1); assert.equal(r.load, 7.2); assert.ok(r.min < 1, 'the hour the phone lay in a pocket does not count'); assert.ok(JSON.stringify(r).length < 1000);
  assert.equal(createMeter().report().lost, 1, 'the game that built itself again goes on counting');
});

// a screen of hz with pictures that cost `ms`
function run(pace, { hz = 60, s = 10, ms = 5, from = 1000 }) { let t = from, last = from, n = 0, busy = 0; const end = from + s * 1000, beat = 1000 / hz; while (t < end) { t = Math.max(t + beat, Math.ceil(busy / beat - 1e-6) * beat); if (!pace.turn(t)) continue; pace.frame((t - last) / 1000); last = t; n++; busy = t + (typeof ms === 'function' ? ms((t - from) / 1000) : ms); } return { fps: n / s, t }; }
test('standing still: 30 a second on every screen, and at once 60 again with the same sharpness', () => {
  for (const hz of [60, 90, 120]) { const steps = [], pace = createPace({ sharp: v => steps.push(v), lower: () => false }); let a = run(pace, { hz, s: 6 }); const full = a.fps; pace.calm(1); a = run(pace, { hz, s: 20, from: a.t }); assert.ok(Math.abs(a.fps - 30) < 1.5, hz + ': ' + a.fps); pace.calm(0); assert.equal(pace.turn(a.t + 1000 / hz), true, 'the first picture after a touch comes at once'); a = run(pace, { hz, s: 6, from: a.t + 1000 / hz }); assert.ok(a.fps > full * 0.95, hz + ' back: ' + a.fps); assert.deepEqual([...new Set(steps)], [1]); }
});
test('saving the battery: 30, a little less sharp, and it stays that way until it is switched off', () => {
  const steps = [], pace = createPace({ sharp: v => steps.push(v), lower: () => false }); pace.calm(2); let a = run(pace, { s: 200 }); assert.ok(Math.abs(a.fps - 30) < 0.5); assert.equal(steps.at(-1), 0.77); pace.calm(0); a = run(pace, { s: 5, from: a.t }); assert.ok(a.fps > 57); assert.equal(steps.at(-1), 1);
});
test('a phone that gets warm: first 30 a second, and the picture stays as beautiful as it was', () => {
  let hot = 0, lower = 0; const pace = createPace({ sharp() {}, lower: () => { lower++; return true; }, hot: () => { hot++; pace.calm(2); return true; } }); run(pace, { s: 420, ms: t => 9 + Math.min(15, Math.max(0, t - 200) * 0.12) }); assert.equal(hot, 1); assert.equal(lower, 0); assert.equal(pace.rate, 30);
});
test('too heavy from the first minute is not warmth: then the picture gets simpler', () => { let hot = 0, lower = 0; const pace = createPace({ sharp() {}, lower: () => ++lower < 2, hot: () => { hot++; return true; } }); run(pace, { s: 60, ms: 25 }); assert.equal(hot, 0); assert.ok(lower >= 1); });

test('a lap tells how smooth the last minute was and nothing about who plays', async () => {
  const { createMeter, forget } = await import('../../web/sky/echo/meter.js'), { speedOf } = await import('../../supabase/functions/echo/server.js'); forget();
  const m = createMeter({ about: () => ({ tier: 'medium', step: 2, px: 1700 }) }); assert.equal(m.lap(), null);
  for (let i = 0; i < 120; i++) { m.frame(1 / 60, 'play'); m.work(6); } const a = m.lap(); assert.equal(a.fps, 60); assert.equal(a.js, 6); assert.equal(a.late, 0); assert.equal(m.lap(), null, 'nothing new since');
  for (let i = 0; i < 60; i++) { m.frame(.05, 'fight'); m.work(20); } const b = m.lap(); assert.equal(b.fps, 20); assert.equal(b.js, 20); assert.equal(b.late, 1);
  assert.deepEqual(JSON.parse(speedOf({ ...b, land: 'isles', name: 'Somebody', token: 'abc', ph: 'fight', staff: 12 })), { fps: 20, late: 1, js: 20, long: 50, step: 2, tier: 'medium', px: 1700, sec: 5, idle: 0, mps: 0, land: 'isles', ph: 'fight' }); forget();
});

test('the way in is told once: making the land, the first drawing, and whether the files were there already', async () => {
  const { kept } = await import('../../web/sky/echo/meter.js'), { speedOf } = await import('../../supabase/functions/echo/server.js'), run = m => { for (let i = 0; i < 90; i++) m.frame(1 / 60, 'play'); };
  forget(); const m = createMeter({ about: () => ({ tier: 'low' }) }); m.loaded(7.1, { build: 1.432, draw: 4.31 }); run(m); const a = m.lap(); assert.equal(a.build, 1.4); assert.equal(a.draw, 4.3); run(m); const b = m.lap(); assert.ok(!('build' in b) && !('draw' in b) && !('again' in b), 'once');
  assert.deepEqual(JSON.parse(speedOf({ build: 1.4, draw: 4.3, again: 1, name: 'Somebody' })), { build: 1.4, draw: 4.3, again: 1 });
  const e = (transferSize, encodedBodySize = 1000, name = 'https://x/sky/a.js') => ({ name, transferSize, encodedBodySize }); assert.equal(kept([e(1300), e(1300), e(0)]), 0); assert.equal(kept([e(0), e(0), e(1300)]), 1); assert.equal(kept([e(300), e(300)]), 1, 'only asked whether it is still the same'); assert.equal(kept([]), undefined); assert.equal(kept([e(9000, 9000, 'https://x/app.js')]), undefined); assert.equal(kept([{ name: 'https://x/sky/a.js', encodedBodySize: 5 }]), undefined, 'a browser that does not tell it'); forget();
});
