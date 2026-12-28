// WOLKENTUIN, the race to the sky castle with friends: how far you are, that you fall, and who is first. A walker with the real rules
// climbs all of it (castle_human.mjs); every step he took is laid along race_way.js again.
//   node tests/sky/race_way.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { C, W, p, DT } from './castle_walker.mjs';
import { climb } from './castle_human.mjs';
import { createWay, placeOf, DEEP } from '../../web/sky/echo/race_way.js';
import { poseCourse } from '../../web/sky/kit.js';

const Y = createWay(C, C.race.finish), log = [];
{ // what he did, without the tries he took back: the time of the land goes back with them
  const real = W.step; W.step = I => { while (log.length && log.at(-1).t > W.t + 1e-6) log.pop(); real(I); log.push({ t: W.t, x: p.x, y: p.y, z: p.z, ground: p.ground, vine: p.vine, lift: p.lift }); };
  try { const r = climb(2); assert.equal(r.stuck, null); } finally { W.step = real; }
}
const from = log.findIndex(q => q.ground === C.way[0].s);
const M = [...C.way].slice(0, Y.n), rope = C.way.find(q => q.vine).s, stand = (s, sec = 0.3, o = {}) => { let r = false; for (let i = 0; i < sec / DT; i++) r = Y.update({ x: s.cx, y: s.cy, z: s.cz, ground: s, vine: null, lift: null, ...o }, DT) || r; return r; }, air = (x, y, z, sec = DT) => stand({ cx: x, cy: y, cz: z }, sec, { ground: null }), grass = (sec = 0.5) => stand({ cx: 0, cy: 0, cz: 3, kind: 'land' }, sec);
test('the whole way up: never called a fall, always further, and at the gate all of it', () => {
  Y.reset(); let was = 0, back = 0, most = 0; for (const q of log) { poseCourse(C, q.t); assert.equal(Y.update(q, DT), false, `no fall at ${q.x.toFixed(1)} ${q.y.toFixed(1)} ${q.z.toFixed(1)}, ${Y.at}`); assert.ok(!Y.falling); if (Y.at < was - 1.01) back++; was = Y.at; most = Math.max(most, was); if (was >= Y.n) break; }
  assert.equal(most, Y.n); assert.equal(back, 0); assert.ok(from > 0);
});
test('from every ledge of the way: who drops falls, once, and on the grass he is at the foot again; nobody is put anywhere', () => {
  let n = 0; const seen = new Set(); Y.reset(); for (const q of log) {
    poseCourse(C, q.t); Y.update(q, DT); if (Y.at >= Y.n) break; const k = Math.floor(Y.at); if (k < 5 || seen.has(k) || !q.ground || q.y < DEEP + 1) continue; seen.add(k); n++;
    const Z = createWay(C, C.race.finish); let fell = 0; for (const v of log) { poseCourse(C, v.t); Z.update(v, DT); if (v === q) break; } const p = { x: q.x, y: q.y, z: q.z, ground: null }; while (p.y > 0) { p.y -= 12 * DT; if (Z.update(p, DT)) fell++; } assert.equal(fell, 1, `ledge ${k}`); assert.ok(Z.falling);
    for (let i = 0; i < 0.5 / DT; i++) assert.equal(Z.update({ x: 0, y: 0, z: 3, ground: C.solids[0] }, DT), false); assert.ok(!Z.falling); assert.ok(Z.at < 1, `ledge ${k}: ${Z.at}`);
  }
  assert.ok(n >= Y.n - 12, `${n} of ${Y.n}`);
});
test('a little under the ledge is a jump; who lands on a lower ledge is as far as that one; on the rope never a fall', () => {
  poseCourse(C, 5); Y.reset(); const s = M[4].s, low = M[1].s; assert.equal(air(0, -9, 0), false, 'before the first ledge you are at the foot'); stand(s); assert.ok(Y.at >= 5 && Y.at < 6);
  const deep = Math.min(s.cy, [].concat(M[5].s)[0].cy) - DEEP; assert.equal(air(s.cx, deep + 0.3, s.cz), false); assert.equal(air(s.cx, deep - 0.3, s.cz), true); assert.ok(Y.falling); assert.equal(air(s.cx, deep - 1, s.cz), false, 'said once'); assert.equal(stand(low), false); assert.ok(!Y.falling && Y.at >= 2 && Y.at < 3, String(Y.at));
  stand(s); assert.equal(stand(low), true, 'a short drop over more than one ledge is a fall too'); stand(s); assert.equal(stand(M[3].s), false, 'a step back is none'); assert.ok(Y.at >= 4 && Y.at < 5); assert.equal(grass(0.2), false); assert.equal(grass(), true); assert.ok(Y.at < 1); assert.equal(stand({ cx: 0, cy: -50, cz: 0 }, 1, { ground: null, vine: rope }), false); assert.ok(!Y.falling);
});
test('touching a stone and sliding off is not standing on it', () => { poseCourse(C, 5); Y.reset(); stand(M[0].s, 0.2); stand(M[1].s, 0.03); assert.ok(Y.at < 2); });
test('who is first: the time, then who is higher; who stopped is passed', () => {
  assert.equal(placeOf({ s: null, at: 5 }, [{ s: null, at: 4 }]), 1); assert.equal(placeOf({ s: null, at: 5 }, [{ s: null, at: 5.1 }]), 1); assert.equal(placeOf({ s: null, at: 5 }, [{ s: null, at: 6 }]), 2); assert.equal(placeOf({ s: null, at: 5 }, [{ s: null, at: 6, out: true }]), 1);
  assert.equal(placeOf({ s: null, at: 40 }, [{ s: 90, at: 0 }]), 2); assert.equal(placeOf({ s: 90, at: 50 }, [{ s: null, at: 49 }]), 1); assert.equal(placeOf({ s: 90, at: 50 }, [{ s: 90, at: 50 }]), 1, 'the same time: both first'); assert.equal(placeOf({ s: 91, at: 50 }, [{ s: 90 }, { s: 80 }]), 3);
});
test('a hill in the grass is no ledge: who lands on it is at the foot again', () => {
  poseCourse(C, 5); for (const y of [0, 1.2, 2, 3]) { const Z = createWay(C, C.race.finish), q = { x: M[4].s.cx ?? M[4].s[0].cx, y: 9, z: 0, ground: [].concat(M[4].s)[0] }; for (let i = 0; i < 0.3 / DT; i++) Z.update(q, DT); assert.ok(Z.at >= 5); for (let i = 0; i < 0.5 / DT; i++) Z.update({ x: -34, y, z: -14, ground: C.solids[0] }, DT); assert.ok(Z.at < 1, `${y}: ${Z.at}`); }
});
