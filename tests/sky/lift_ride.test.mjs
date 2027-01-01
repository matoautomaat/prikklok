// The ride in the chain lift beside the long road: it brings you there, it can be cut short, and nobody is left in the air. node --test tests/sky/lift_ride.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { createLiftRide, RIDE, OUT, hang, along } from '../../web/sky/echo/peak_liftride.js'; import { LIFT, LAVA } from '../../web/sky/places/peak_road.js'; import { makeCourse as world } from '../../web/sky/places/peak.js'; import { homeCourse } from './bull_home.mjs'; const makeCourse = o => homeCourse(world(o)); // the plates in the numbers of home
const { hypot } = Math, wait = () => new Promise(r => setImmediate(r));
function rider(way, { cloud = 20, refuse = false } = {}) { // cloud: after so many steps you are at the other side
  const from = way === 'up' ? LIFT.low : LIFT.high, p = { x: from.x + 1.2, y: 0, z: from.z - .8, vx: 0, vy: 0, vz: 0 }; let ask = null, n = 0; const hops = []; const L = createLiftRide({ p, lift: LIFT, hop: q => { hops.push(q); n = cloud; return new Promise(r => { ask = { q, r }; }); } });
  return { p, L, hops, async step(r = {}) { L.hands(r); if (ask && n-- <= 0) { const { q, r: done } = ask; ask = null; if (!refuse) Object.assign(p, { x: q.x, y: q.y, z: q.z }); L.hands(r); done(); await wait(); } } };
}
for (const way of ['up', 'down']) test(`${way}: about three and a half seconds, never a jump except the cloud, and you stand on the other plate`, async () => {
  const w = rider(way), to = way === 'up' ? LIFT.high : LIFT.low; assert.ok(w.L.go(way)); assert.ok(!w.L.go(way), 'not twice'); let n = 0, top = 0, jumps = 0; let o = { ...w.p };
  while (w.L.on && n < 1000) { await w.step(); n++; const d = hypot(w.p.x - o.x, w.p.y - o.y, w.p.z - o.z); if (d > .6) jumps++; assert.ok(d < .6 || d > 100, 'a jolt of ' + d); top = Math.max(top, w.p.y); assert.ok(w.p.y > LAVA + 3); o = { ...w.p }; }
  assert.equal(jumps, 1); assert.ok(top > 6); assert.ok(n / 60 > 3 && n / 60 < 4.3, n / 60 + ' s'); assert.deepEqual([w.p.x, w.p.y, w.p.z], [to.x, 0, to.z]); assert.deepEqual(w.p.last, { x: to.x, y: 0, z: to.z }); assert.equal(w.hops.length, 1); for (const k of ['low', 'high']) assert.deepEqual([w.L.bowls[k].x, w.L.bowls[k].y, w.L.bowls[k].z], [LIFT[k].x, 0, LIFT[k].z], 'the bowls hang where they were');
});
test('whoever walks on is there at once, but the thumb that still lies on the stick is not a wish', async () => {
  const w = rider('up'); w.L.go('up'); for (let i = 0; i < 40; i++) await w.step({ x: 0, z: 1 }); assert.equal(w.L.leg, 'up', 'held from before'); await w.step(); let n = 0; while (w.L.on && n < 300) { await w.step({ x: 0, z: 1 }); n++; } assert.ok(n < 30, n + ' steps'); assert.equal(w.p.x, LIFT.high.x); assert.equal(w.p.y, 0);
  const v = rider('down'); v.L.go('down'); while (v.L.leg !== 'down') await v.step(); assert.ok(v.p.y > 5); await v.step({ jump: true }); assert.ok(!v.L.on); assert.deepEqual([v.p.x, v.p.y], [LIFT.low.x, 0]);
});
test('no cloud (a fight, a scene, another journey): you stand where you were, and it can be asked again', async () => {
  const w = rider('up', { refuse: true }); w.L.go('up'); let n = 0; while (w.L.on && n++ < 900) await w.step(); assert.deepEqual([w.p.x, w.p.y, w.p.z], [LIFT.low.x, 0, LIFT.low.z]); assert.ok(w.L.go('up'));
  const v = rider('up', { cloud: 1e9 }); v.L.go('up'); n = 0; while (v.L.on && n++ < 900) await v.step(); assert.ok(n < 60 * 8, 'never longer than eight seconds'); assert.equal(v.p.y, 0);
  const u = rider('down'); u.L.go('down'); for (let i = 0; i < 50; i++) await u.step(); u.L.stop(); assert.ok(!u.L.on); assert.equal(u.p.y, 0); assert.equal(u.p.x, LIFT.high.x); u.L.hands({ x: 1 }); assert.equal(u.p.x, LIFT.high.x);
});
test('with the real rules: after every picture and every step you are somewhere, and at the end you stand on the plate', async () => {
  const { createRace, newRunner } = await import('../../web/sky/sim.js'), { moor } = await import('../../web/sky/places/wharf.js'), C = makeCourse({ level: 1 }); C.late(); moor(C);
  const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false }; Object.assign(p, { x: LIFT.low.x, y: 0, z: LIFT.low.z, last: { x: LIFT.low.x, y: 0, z: LIFT.low.z } }); W.t = 10; W.step({ me: I });
  const L = createLiftRide({ p, lift: LIFT, hop: async q => { await wait(); Object.assign(p, { x: q.x, y: q.y, z: q.z, ground: null, last: null }); L.hands(); } }), sees = {}; L.go('up'); let n = 0;
  for (; n < 420; n++) { if (L.on) L.hands(); W.step({ me: I }); W.ev.length = 0; L.pose(sees); if (L.on) assert.equal(sees.ground, p.ground); await wait(); assert.ok(Number.isFinite(p.x + p.y + p.z + p.vy), 'lost at step ' + n); }
  assert.ok(!L.on); assert.ok(p.ground && p.ground.name !== 'bowl'); assert.ok(hypot(p.x - LIFT.high.x, p.y, p.z - LIFT.high.z) < .1); assert.ok(!(p.dead > 0));
});
test('nothing stands in the way of the bowl', () => {
  const C = makeCourse({ level: 1 }); C.late(); const gap = (s, q) => hypot(Math.max(0, Math.abs(q.x - s.x) - (s.r ?? s.hx ?? 0)), Math.max(0, Math.abs(q.z - s.z) - (s.r ?? s.hz ?? 0)));
  for (const n of ['low', 'high']) for (let k = .1; k <= 1; k += .05) { const q = hang(LIFT[n], OUT[n], k); for (const s of C.near(q.x, q.z)) { if (s.gone || !Number.isFinite(s.h) || s.kind === 'land' || s.y <= q.y + .1 || s.y - s.h >= q.y + 2) continue; assert.ok(gap(s, q) >= Math.min(1.6, gap(s, LIFT[n]) - .05), `${n} at ${k.toFixed(2)}: ${s.name || s.kind} at ${s.x},${s.z} top ${s.y}`); } } // a heap of slag lies beside the low plate: never nearer to it than where the bowl hangs
});
test('a friend who rides takes the bowl along on your screen; who stands, jumps or flies beside it does not', () => {
  const w = rider('up'); for (const n of ['low', 'high']) { for (let k = .15; k <= 1; k += .05) { const q = hang(LIFT[n], OUT[n], k), m = { x: q.x, y: q.y + RIDE.edge, z: q.z }; if (m.y < .35) continue; w.L.mates([{ x: 0, y: 0, z: 0 }, m]); const b = w.L.bowls[n]; assert.ok(hypot(b.x - m.x, b.z - m.z) < .01 && Math.abs(b.y + RIDE.edge - m.y) < .01, n + k); }
    w.L.mates([{ x: LIFT[n].x, y: 0, z: LIFT[n].z }]); assert.deepEqual([w.L.bowls[n].x, w.L.bowls[n].y, w.L.bowls[n].z], [LIFT[n].x, 0, LIFT[n].z]); w.L.mates([{ x: LIFT[n].x + 6, y: 3, z: LIFT[n].z + 6 }]); assert.equal(w.L.bowls[n].y, 0); assert.equal(along(LIFT[n], OUT[n], { x: LIFT[n].x + 4, y: 1, z: LIFT[n].z }), 0); }
  const o = rider('up'); o.L.go('up'); for (let i = 0; i < 50; i++) o.L.hands({}); const own = { ...o.L.bowls.low }; o.L.mates([{ x: LIFT.low.x, y: 1, z: LIFT.low.z }]); assert.deepEqual({ ...o.L.bowls.low }, own, 'your own bowl stays yours');
});
