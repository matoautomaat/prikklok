// The rhythm of the pictures (device.js), on phones made of numbers: how long a picture takes, and a screen that only changes on its own beat.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPace } from '../../web/sky/device.js';

// hz: the screen, base: ms a picture always costs, px: ms the pixels cost at full sharpness, slim: how much is left of both in the simpler picture
function phone({ hz = 60, base = 4, px = 8, slim = 0.6, tier = 1, saver = false, useTurn = true, wobble = 0.06 }) {
  let v = 1, seed = 7, ms = 1000, last = 1000, busy = 1000; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, beat = 1000 / (saver ? 30 : hz), log = [], P = { log, steps: [], get tier() { return tier; } };
  const pace = P.pace = createPace({ sharp: x => { v = x; P.steps.push(+x.toFixed(2)); }, lower: () => { if (!tier) return false; tier--; return true; } });
  P.load = (b, p) => { base = b; px = p; };
  P.run = s => { const end = ms + s * 1000; while (ms < end) { ms = Math.max(ms + beat, Math.ceil(busy / beat - 1e-6) * beat); if (useTurn && !pace.turn(ms)) continue; const dt = (ms - last) / 1000; last = ms; pace.frame(dt); log.push(dt * 1000); busy = ms + (base + px * v * v) * (tier ? 1 : slim) * (1 + (rnd() - 0.5) * wobble); } return P; };
  P.end = (n = 120) => { const l = log.slice(-n), m = l.reduce((a, b) => a + b) / n; return { m, off: l.filter(x => Math.abs(x - m) > 3).length / n, v }; }; return P;
}
test('a good phone starts sharp, stays sharp and never changes', () => { const p = phone({ base: 4, px: 8 }).run(60), e = p.end(); assert.deepEqual(p.steps, [1]); assert.ok(Math.abs(e.m - 16.7) < 0.2 && e.off === 0); });
test('a phone just too slow loses a few pixels and holds 60, evenly', () => { const p = phone({ base: 6, px: 13 }).run(90), e = p.end(); assert.ok(Math.abs(e.m - 16.7) < 0.3, String(e.m)); assert.ok(e.off < 0.03); assert.equal(p.tier, 1); assert.ok(e.v >= 0.72 && e.v < 1); });
test('it never flutters: after the first minute at most three changes in four', () => { const p = phone({ base: 6, px: 13 }).run(60), n = p.steps.length; p.run(240); assert.ok(p.steps.length - n <= 3, p.steps.join()); });
test('a screen of 120: a strong phone gets 120, one that cannot hold it an even 60 and full sharpness', () => {
  const a = phone({ hz: 120, base: 2, px: 4 }).run(30); assert.equal(a.pace.rate, 120); assert.ok(Math.abs(a.end().m - 8.33) < 0.2); assert.deepEqual([...new Set(a.steps)], [1]);
  const b = phone({ hz: 120, base: 3.5, px: 8 }).run(60), e = b.end(); assert.equal(b.pace.rate, 60); assert.ok(Math.abs(e.m - 16.7) < 0.3 && e.off < 0.03, JSON.stringify(e)); assert.equal(e.v, 1);
});
test('a weak phone: the simpler picture, and if even that is too much an even 30, never a mix', () => {
  const a = phone({ base: 9, px: 18 }).run(90), e = a.end(); assert.equal(a.tier, 0); assert.ok(Math.abs(e.m - 16.7) < 0.4 && e.off < 0.05, JSON.stringify(e));
  const b = phone({ base: 22, px: 20 }).run(120), f = b.end(); assert.equal(b.tier, 0); assert.ok(Math.abs(f.m - 33.3) < 0.6 && f.off < 0.05, JSON.stringify(f));
});
test('a phone that saves its battery at 30 keeps its pixels and its picture', () => { const p = phone({ saver: true }).run(60); assert.equal(p.tier, 1); assert.equal(p.end().v, 1); });
test('a busy moment passes and the sharpness comes back; one hiccup does nothing', () => {
  const p = phone({ base: 4, px: 8 }).run(20); p.load(8, 14); p.run(12); const low = p.end().v; assert.ok(low < 1); p.load(4, 8); p.run(150); assert.equal(p.end().v, 1, p.steps.join());
  const q = phone({ base: 4, px: 8 }).run(10); q.load(120, 0); q.run(0.05); q.load(4, 8); q.run(20); assert.deepEqual(q.steps, [1]);
});
test('without turn() in the loop it still works as before', () => { const p = phone({ base: 6, px: 13, useTurn: false }).run(90); assert.ok(Math.abs(p.end().m - 16.7) < 0.3); });
test('a heavy way in never keeps a strong phone at 30: a minute after it has passed it draws 60 again, also when there is a hiccup now and then', () => {
  for (const heavy of [8, 12, 20, 40]) {
    const p = phone({ base: 4, px: 8, tier: 0 }); p.load(62, 10); p.run(heavy); p.load(4, 8);
    for (let i = 0; i < 12; i++) { p.run(5); p.load(95, 0); p.run(0.05); p.load(4, 8); } // twelve times five seconds, each with a hiccup of 95 ms
    p.run(3); assert.equal(p.pace.rate, 60, heavy + ' s'); assert.ok(Math.abs(p.end().m - 16.7) < 0.4, heavy + ' s: ' + p.end().m);
  }
});
test('the way in does not cost the richer picture', () => { const p = phone({ base: 4, px: 8 }); p.load(62, 10); p.run(12); p.load(4, 8); p.run(60); assert.equal(p.tier, 1); assert.equal(p.pace.rate, 60); });
test('a phone that really cannot do 60 is asked less and less often', () => { const p = phone({ base: 38, px: 8, tier: 0 }).run(60), of = s => { const n = p.log.length; p.run(s); return p.log.slice(n).filter(d => d < 31).length / (p.log.length - n); }; of(240); assert.ok(of(600) < 0.02); assert.equal(p.pace.rate, 30); });
