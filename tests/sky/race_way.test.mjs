// WOLKENTUIN, the race to the sky castle with friends: the last ledge you stood on, how far you are, and who is first. A walker with the real rules
// climbs all of it (castle_human.mjs); every step he took is laid along race_way.js again.
//   node tests/sky/race_way.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { C, W, p, step, place, DT } from './castle_walker.mjs';
import { climb } from './castle_human.mjs';
import { createWay, placeOf, DEEP } from '../../web/sky/echo/race_way.js';
import { poseCourse } from '../../web/sky/kit.js';
import { floorAt } from '../../web/sky/sim.js';

const Y = createWay(C, C.race.finish), log = [];
{ // what he did, without the tries he took back: the time of the land goes back with them
  const real = W.step; W.step = I => { while (log.length && log.at(-1).t > W.t + 1e-6) log.pop(); real(I); log.push({ t: W.t, x: p.x, y: p.y, z: p.z, ground: p.ground, vine: p.vine, lift: p.lift }); };
  try { const r = climb(2); assert.equal(r.stuck, null); } finally { W.step = real; }
}
const from = log.findIndex(q => q.ground === C.way[0].s);
test('the whole way up: never called a fall, always further, and at the gate all of it', () => {
  Y.reset(); let was = 0, back = 0, most = 0; for (const q of log) { poseCourse(C, q.t); assert.equal(Y.update(q, DT), null, `no fall at ${q.x.toFixed(1)} ${q.y.toFixed(1)} ${q.z.toFixed(1)}, ledge ${JSON.stringify(Y.ledge)}`); if (Y.at < was - 1.01) back++; was = Y.at; most = Math.max(most, was); if (was >= Y.n) break; }
  assert.equal(most, Y.n); assert.equal(back, 0); assert.ok(from > 0);
});
test('who falls stands on his last ledge again, on every ledge of the way, and stays standing there', () => {
  let n = 0; const seen = new Set(); Y.reset(); for (const q of log) {
    poseCourse(C, q.t); Y.update(q, DT); if (Y.at >= Y.n) break; const k = Math.floor(Y.at), l = Y.ledge; if (!l || seen.has(k) || !q.ground || Math.hypot(l.x - q.x, l.z - q.z) > 7) continue; /* he only just jumped on */ seen.add(k); n++;
    const keep = [W.t, W.clock]; W.t = q.t; W.clock = q.t; place(l.x, l.y + 0.02, l.z); assert.ok(p.ground && Math.abs(p.y - l.y) < 2.2, `ledge ${k}: he stands (${p.y} ${l.y})`); [W.t, W.clock] = keep;
  }
  assert.ok(n >= Y.n - 6, `${n} of ${Y.n}: not the rope, the steam, the gate and the two halves of one floor`);
});
test('there is floor under every ledge, also where the game itself looks for it (main.js set), all along the path and when you stood on its edge', () => {
  const ok = l => { const y = floorAt(C, l.x, l.z, l.y + 1); assert.ok(y > l.y - 0.6 && y < l.y + 1.1, `${JSON.stringify(l)}: ${y}`); }; Y.reset(); for (const q of log) { poseCourse(C, q.t); Y.update(q, DT); if (Y.ledge) ok(Y.ledge); if (Y.at >= Y.n) break; }
  const L = C.plan.path, own = C.way.find(q => q.along).s; for (const r of [L.r0 - 0.3, L.r1 + 0.4]) for (let k = 0; k <= 1.001; k += 0.02) { Y.reset(); const a = (L.a0 + (L.a1 - L.a0) * k) * Math.PI / 180; for (let i = 0; i < 20; i++) Y.update({ x: L.x + r * Math.sin(a), z: L.z + r * Math.cos(a), y: L.y0 + (L.y1 - L.y0) * k, ground: own || { kind: 'land' } }, DT); assert.ok(Y.ledge, 'a ledge'); ok(Y.ledge); }
});
test('a fall: a little under the ledge is a jump, deeper is a fall; the grass below too; on the rope never', () => {
  poseCourse(C, 5); Y.reset(); const s = C.way[2].s, at = (o, sec = 0.3) => { let r = null; for (let i = 0; i < sec / DT && !r; i++) r = Y.update({ x: s.cx, y: s.cy, z: s.cz, ground: null, vine: null, lift: null, ...o }, DT); return r; };
  assert.equal(at({ y: -9 }), null, 'before the first ledge you are at the foot'); assert.equal(at({ ground: s }), null); assert.ok(Y.at >= 3 && Y.at < 4); assert.equal(at({ y: s.cy - DEEP + 0.3 }), null); const r = at({ y: s.cy - DEEP - 0.3 }); assert.ok(Math.hypot(r.x - s.cx, r.z - s.cz) < 0.01 && Math.abs(r.y - s.cy) < 0.01);
  assert.equal(at({ ground: { kind: 'land' }, y: 0 }, 0.2), null); assert.ok(at({ ground: { kind: 'land' }, y: 0 }, 0.5)); assert.ok(Y.at >= 3, 'nothing is lost'); const v = C.way.find(q => q.vine).s; assert.equal(at({ vine: v, y: -50 }, 1), null);
  const w = C.way[1].s; Y.update({ x: w.cx, y: w.cy, z: w.cz, ground: w }, 0.3); assert.ok(Y.at >= 3, 'a step back is no new ledge');
});
test('touching a stone and sliding off is not standing on it', () => { poseCourse(C, 5); Y.reset(); const [a, b] = [C.way[0].s, C.way[1].s], on = (s, dt) => Y.update({ x: s.cx, y: s.cy, z: s.cz, ground: s }, dt); on(a, 0.2); on(b, 0.03); assert.ok(Y.at < 2); assert.ok(Math.abs(Y.ledge.x - a.cx) < 0.01); });
test('who is first: the time, then who is higher; who stopped is passed', () => {
  assert.equal(placeOf({ s: null, at: 5 }, [{ s: null, at: 4 }]), 1); assert.equal(placeOf({ s: null, at: 5 }, [{ s: null, at: 5.1 }]), 1); assert.equal(placeOf({ s: null, at: 5 }, [{ s: null, at: 6 }]), 2); assert.equal(placeOf({ s: null, at: 5 }, [{ s: null, at: 6, out: true }]), 1);
  assert.equal(placeOf({ s: null, at: 40 }, [{ s: 90, at: 0 }]), 2); assert.equal(placeOf({ s: 90, at: 50 }, [{ s: null, at: 49 }]), 1); assert.equal(placeOf({ s: 90, at: 50 }, [{ s: 90, at: 50 }]), 1, 'the same time: both first'); assert.equal(placeOf({ s: 91, at: 50 }, [{ s: 90 }, { s: 80 }]), 3);
});
