// THE DREAM CLIMB (echo/dream): someone made of the real rules climbs it from the grass to the last door with one ordinary jump at a time,
// at any moment of the clock; what moves is only a function of that clock; and the land is as it was when the dream is over.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/haunt.js';
import { createRace, newRunner, DT } from '../../web/sky/sim.js';
import { layout, hang, moveOf, spinOf, doorOf, FROM, SONG, TEXTS } from '../../web/sky/echo/dream/plan.js';
import { climber } from '../../web/sky/echo/dream/climber.js';

const world = () => { const C = makeCourse({ level: 2 }), y0 = Math.max(...C.solids.filter(s => s.kind === 'land' && s.sd(FROM.x, FROM.z) < 0).map(s => s.top(FROM.x, FROM.z))), P = layout(y0); return { C, P, H: hang(C, P), y0 }; };
function climb(t0, o = {}) {
  const { C, P, H, y0 } = world(), p = newRunner('me', {}), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); W.clock = 0; W.t = t0; p.x = FROM.x - Math.sin(FROM.h); p.z = FROM.z - Math.cos(FROM.h); p.y = y0;
  for (const l of H.of) for (const s of l) if (s.dream != null && s.part === 'leaf') s.gone = true;
  const go = climber(P, H.of, o), inp = { x: 0, z: 0, jump: false, slide: false, use: false }; let n = 0, jumps = 0, second = 0, top = -1, t = 0;
  while (t < 300 && top < P.length - 1) { go(p, W.t, inp); W.step({ me: inp }); for (const e of W.ev) { if (e.type === 'jump') jumps++; if (e.type === 'jump2') second++; } W.ev.length = 0; const q = P.findIndex((_, i) => H.of[i][0] === p.ground); if (q > top) { assert.ok(q <= top + 2, `from ${top} at once to ${q}`); top = q; } if (p.y < P[Math.max(0, top)].low - 5) return { fell: top, t, W }; t += DT; n++; }
  return { top, t, jumps, second, W, H, C, P };
}
test('from the grass to the last door with single jumps, whenever you come', () => {
  for (const t0 of [0, 3.1, 7.7, 101.3, 640.9, 1200.5]) { const r = climb(t0); assert.equal(r.fell, undefined, `from ${t0}: fell after piece ${r.fell}`); assert.equal(r.top, r.P.length - 1, `from ${t0}: stopped at ${r.top}`); assert.equal(r.second, 0, 'a second jump is never needed'); assert.ok(r.t > 40 && r.t < 150, `${r.t.toFixed(0)} s without looking round`); }
});
test('somebody who jumps early, late or a little beside it gets there too', () => { let ok = 0; for (let i = 0; i < 8; i++) { const r = climb(i * 13.7, { sloppy: i + 1 }); if (r.top === r.P.length - 1) ok++; } assert.ok(ok >= 6, `${ok} of 8`); });
test('every place is a function of the clock alone', () => {
  const A = layout(0), B = layout(0), o = {}, u = {}; for (let i = 0; i < A.length; i++) { assert.deepEqual({ ...A[i] }, { ...B[i] }); const f = moveOf(A[i]), g = moveOf(B[i]); if (!f) continue; for (const t of [0, 5.5, 1439.9]) { Object.assign(o, { x: 0, y: 0, z: 0 }); Object.assign(u, o); f(t + 7, u); Object.assign(u, { x: 0, y: 0, z: 0 }); f(t, o); g(t, u); assert.deepEqual(o, u); } assert.ok(Math.abs(1440 / A[i].period % 1) < 1e-9, 'the clock of the isles starts again after 1440 s'); }
  for (const q of A) if (spinOf(q)) assert.ok(Math.abs(1440 / q.turn % 1) < 1e-9);
});
test('no trunk, wall or roof stands in the way, and nothing hangs low over a piece', () => {
  const C = makeCourse({ level: 2 }), P = layout(0); for (const q of P) for (const s of C.solids) { if (s.kind === 'land' || s.y < q.low - .8 || s.y - s.h > q.y + 3.2) continue; const d = Math.hypot(s.x - q.x, s.z - q.z), e = s.kind === 'cyl' ? s.r : Math.hypot(s.hx, s.hz); if (d < Math.max(q.hx, q.hz) + e) { const dx = Math.max(0, Math.abs(s.x - q.x) - (s.hx ?? s.r)), dz = Math.max(0, Math.abs(s.z - q.z) - (s.hz ?? s.r)); assert.ok(Math.hypot(dx, dz) > Math.max(q.hx, q.hz), `${q.i} ${q.kind} at ${q.x.toFixed(1)}, ${q.z.toFixed(1)} meets ${s.name || s.look}`); } }
  for (const a of P) for (const b of P) if (b.i > a.i + 1 && Math.hypot(a.x - b.x, a.z - b.z) < Math.max(a.hx, a.hz) + Math.max(b.hx, b.hz) && b.y > a.y) assert.ok(b.y - a.y > 6, `${b.i} hangs over ${a.i}`);
});
test('when the dream is over the land is as it was', () => {
  const { C, H } = world(), n = C.solids.length, m = C.movers.length; H.away(); const D = makeCourse({ level: 2 }); assert.equal(C.solids.length, D.solids.length); assert.equal(C.movers.length, D.movers.length); assert.ok(n > D.solids.length && m > D.movers.length); assert.ok(!C.near(FROM.x, FROM.z).some(s => s.name === 'dream'));
});
test('a rest at least every seven pieces, a note for each, words in English and Chinese', () => {
  const P = layout(0); let run = 0; for (const q of P) { run = q.kind === 'garden' ? 0 : run + 1; assert.ok(run <= 6, `${q.i}`); } assert.equal(SONG.length, P.length); for (const [k, v] of Object.entries(TEXTS)) assert.ok(v.length === 2 && /[a-z]/.test(v[0]) && /[\u4e00-\u9fff]/.test(v[1]), k);
  const q = P.at(-1), d = doorOf(q); assert.ok(q.last && Math.hypot(d.x - q.x, d.z - q.z) < q.r); assert.ok(q.y > 25);
});
test('who falls is back on the last piece that stood still, the door halfway opens by itself, the last one asks', async () => {
  const THREE = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), { createDream } = await import('../../web/sky/echo/dream/dream.js'), C = makeCourse({ level: 2 }), p = newRunner('me', {}), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), said = []; W.clock = 0;
  const w = { scene: new THREE.Scene(), look: { toon: () => new THREE.MeshBasicMaterial() } }, D = createDream({ w, C, W, p, t: Object.assign(k => k, { add() {} }), ui: { say: k => said.push(k) }, cam: { yaw: 0, hands: 0 } }), P = D.plan, idle = { x: 0, z: 0, jump: false };
  const run = n => { for (let i = 0; i < n; i++) { W.step({ me: idle }); W.ev.length = 0; D.update(DT); } }, put = (x, y, z) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.ground = null; run(1); };
  D.open(); assert.ok(D.on); for (const k of [7, 8, 9]) { put(P[k].x, P[k].y + .1, P[k].z); run(20); assert.equal(D.at, k); } const q = P[10], c = P[9], sway = D.solids[10][0]; put(sway.cx, q.y + .1, sway.cz); run(20); assert.equal(p.ground, sway); assert.equal(D.at, 9, 'one that sways is no place to come back to');
  p.x += Math.cos(q.h) * 3.4; p.z -= Math.sin(q.h) * 3.4; p.ground = null; run(240); assert.ok(Math.hypot(p.x - c.x, p.z - c.z) < 1 && Math.abs(p.y - c.y) < .1, `back at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`); assert.equal(D.at, 9); put(FROM.x, 1, FROM.z); run(20); assert.equal(D.at, -1, 'taken elsewhere: the dream lets go of you');
  const h = P.find(q => q.door), late = D.solids[h.i + 1][0], leaf = D.solids[h.i].find(s => s.part === 'leaf'); assert.ok(late.gone && !leaf.gone); put(h.x + Math.sin(h.h), h.y + .1, h.z + Math.cos(h.h)); run(20); assert.ok(!late.gone && leaf.gone); assert.ok(said.includes('dream.half'));
  const l = P.at(-1), d = D.door; let asked = 0; put(l.x, l.y + .1, l.z); run(20); put(d.x - Math.sin(d.h) * 1.5, d.y + .1, d.z - Math.cos(d.h) * 1.5); run(20); assert.equal(D.near?.id, 'dream.open'); D.onTop = () => asked++; D.near.use(); assert.equal(asked, 1); D.unlock(); run(120); assert.ok(D.solids[l.i].find(s => s.part === 'last').gone);
  D.close(); assert.ok(!D.on && !D.near && !C.solids.some(s => s.name === 'dream')); D.open(); assert.equal(D.solids.length, P.length); D.dispose(); assert.ok(!w.scene.children.length);
});
