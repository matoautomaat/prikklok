// The Bell Spire beside the harbour of Bellwater (places/bellspire.js): a robot with the real rules walks the road, takes every jump a little early, a
// little late and a little off, goes up the wall, down both slides and falls off everywhere.
import test from 'node:test';
import assert from 'node:assert/strict';
import { C, S, DT, sure, walker } from './bellspire_walker.mjs';
import { floorAt } from '../../web/sky/sim.js';
const at = (t, k = .5) => w => { const q = S.lane(t, k); w.place(q.x, q.y, q.z); }, on = q => w => w.place(q.x, q.y, q.z), land = (t, r = 1.6) => ({ ...S.lane(t), r });

test('one road, six turns, with room for your head and the lens above you', () => {
  for (let t = 0; t <= S.END - 360; t += 5) assert.ok(S.Y(t + 360) - S.Y(t) > 4.8, `turn above ${t}`);
  for (let t = 1; t < 2100; t += 7) { if (S.PARTS.some(q => q[2] === 'gap' && t >= q[0] - 1 && t <= q[1] + 1)) continue; for (const k of [.12, .5, .88]) { const q = S.lane(t, k), f = floorAt(C, q.x, q.z, q.y + .3); assert.ok(Math.abs(f - q.y) < .45 || t > 990 && t < 1003, `floor at ${t} ${k}: ${f} for ${q.y}`); } }
});
test('from the grass over the edge of the shell to the foot', () => { const w = walker(); const X = S.PIER.x, Z = S.DZ; w.place(X, 0, 41 + Z); for (let i = 0; i < 900 && w.p.z < 76 + Z; i++) { w.run(X, 78 + Z); w.step(); assert.ok(w.p.z < 54 + Z || w.p.z > 65 + Z || w.p.y > 5); } assert.ok(w.p.z >= 76 + Z && w.p.ground); });
test('every stretch of road can be walked, the rolling stones can be passed without a hit', () => {
  for (const [a, b, o] of [[2, 122], [162, 362], [478, 757], [763, 997, { dodge: true }], [1006, 1077], [1138, 1315], [1361, 1542], [1702, 2158]]) { const w = walker(); at(a)(w); assert.ok(w.along(b, { ...o, from: a }), `${a} to ${b}: ${[w.p.x, w.p.y, w.p.z]}`); assert.equal(w.ev.filter(e => e === 'hit').length, 0); }
});
test('the log turns under you and the beam is narrow, but you get over both by walking on', () => {
  for (const [t0, t1, via] of [[120, 163], [1074, 1139, { x: S.BEAM.x - Math.cos(S.BEAM.yaw) * S.BEAM.l / 2, z: S.BEAM.z + Math.sin(S.BEAM.yaw) * S.BEAM.l / 2 }]]) { const w = walker(); at(t0, .45)(w); let ok = false; for (let i = 0; i < 700 && !ok; i++) { const g = via && w.theta(t0) < t0 + 3.9 ? via : S.lane(t1 + 5, .45); w.run(g.x, g.z); w.step(); assert.ok(w.p.y > S.Y(t0) - 2, `off at ${w.theta(t0)}`); ok = !!w.p.ground && w.theta(t1) > t1; } assert.ok(ok); }
});
test('the mushrooms: every hop works early, late and off the line; the red one throws you up to the look-out', () => {
  const c = S.CAPS; assert.equal(sure(at(362), c[0]), 1); for (const [i, j] of [[0, 1], [1, 2]]) assert.equal(sure(on(c[i]), c[j]), 1, `${i} to ${j}`); assert.equal(sure(on(c[4]), land(478)), 1); assert.equal(sure(on(c[4]), S.LOOK), 1);
  for (const to of [c[4], S.LOOK]) { const w = walker(); w.place(c[3].x, c[3].y + 1, c[3].z); let ok = false; for (let i = 0; i < 150 && !ok; i++) { w.run(to.x, to.z); w.step(); ok = !!w.p.ground && Math.abs(w.p.y - to.y) < .3 && Math.hypot(w.p.x - to.x, w.p.z - to.z) < to.r + .4; } assert.ok(ok); }
  const w = walker(); on(c[2])(w); let high = 0; for (let i = 0; i < 160; i++) { w.run(c[3].x, c[3].z); w.I.jump = i > 8 && i < 26; w.step(); high = Math.max(high, w.p.y); } assert.ok(high > c[3].y + 2, 'the third brings you onto the red one');
});
test('up the wall of roots: climb it, or take the small steps', () => {
  const w = walker(); at(990, .7)(w); let i = 0; for (; i < 600 && !(w.p.ground && w.p.y > 24.9); i++) { const g = S.lane(1010, .7); w.run(g.x, g.z); w.step(); } assert.ok(i < 400);
  assert.equal(sure(at(990, .1), { ...S.STEPS[0], r: .75 }), 1); assert.ok(sure(on(S.STEPS[0]), { ...S.STEPS[1], r: .75 }) > .85);
});
test('the rope: at most moments a jump catches it, and it lets you off on the other side', () => {
  let n = 0; for (const c of [0, 1.3, 2.6, 3.9]) for (const off of [0, .1, -.1]) { const w = walker(c); at(1314)(w); for (let i = 0; i < 200 && w.p.ground; i++) { w.run(S.VINE.x, S.VINE.z); w.I.jump = w.theta(1340) > 1318; w.step(); } if (w.rope(land(1366), { off })) n++; } assert.ok(n >= 9, `${n} of 12`);
});
test('the stones that float: every hop, at any moment', () => {
  const mv = q => t => { const s = Math.sin(t * .55 + q.ph) * .8; return { x: q.x + q.dx * s, y: q.y, z: q.z + q.dz * s, r: q.r }; }, clocks = [0, 4, 8], D = S.DRIFT, from = q => w => { const g = mv(q)(w.W.t); w.place(g.x, g.y + .3, g.z); };
  assert.equal(sure(at(1541), mv(D[0]), { clocks }), 1); for (let i = 1; i < D.length; i++) assert.equal(sure(from(D[i - 1]), mv(D[i]), { clocks }), 1, `stone ${i}`); assert.equal(sure(from(D.at(-1)), land(1704), { clocks }), 1);
});
test('for who dares: the lonely stone behind the top, and the needle with its way back', () => {
  let a = { ...S.spot(60 - S.A0, 7), y: S.TOPY }; for (const q of [...S.LONELY.stones, S.LONELY]) { assert.equal(sure(on(a), q), 1); a = q; }
  assert.equal(sure(on(S.NEEDLE), S.NEEDLE.step), 1); assert.equal(sure(on(S.NEEDLE.step), land(690, 1.5)), 1);
});
test('the slide through the rock comes out in the light, the long one ends on the grass by the harbour', () => {
  const X = S.MID.x, Z = S.DZ; let w = walker(); w.place(X, 29.2, 103 + Z); for (let i = 0; i < 400 && !(w.p.z < 77.6 + Z && w.p.ground); i++) { w.I.x = 0; w.I.z = -1; w.step(); } assert.ok(w.p.z < 78 + Z && w.p.y > 14 && w.p.ground, `${[w.p.x, w.p.y, w.p.z]}`);
  w = walker(); w.place(X, 45, 86 + Z); for (let i = 0; i < 900 && !(w.p.z < 43 + Z && w.p.ground && w.p.y < 3); i++) { w.I.x = 0; w.I.z = -1; w.step(); assert.ok(!(w.p.dead > 0)); } assert.ok(w.p.z < 43 + Z && w.p.ground && w.t < 9);
});
test('who falls off lands one, two or three turns lower, hardly ever in the clouds', () => {
  let sea = 0, near = 0, n = 0; for (let t = 375; t < 2150; t += 15) { if (S.PARTS.some(q => q[2] === 'gap' && t >= q[0] && t <= q[1])) continue; const w = walker(), q = S.spot(t, 60); at(t, .25)(w); const y0 = w.p.y; n++; for (let i = 0; i < 480; i++) { if (i < 40) w.run(q.x, q.z); else w.I.x = w.I.z = 0; w.step(); if (w.p.dead > 0 || w.p.ground && w.p.y < y0 - 2) break; } if (w.p.dead > 0) sea++; else { const d = (t - S.turnAt(w.p.x, w.p.z, w.p.y)) / 360; assert.ok(d < 3.6, `from ${t}: ${d}`); if (d < 2.6) near++; } }
  assert.ok(sea / n < .04, `${sea} of ${n} in the clouds`); assert.ok(near / n > .9, `${near} of ${n}`);
});
test('the cannon: one bow, clear of the rock, that ends beside the eighth bell', () => {
  for (let t = 0; t < 2.35; t += .02) { const q = S.flight(t); assert.ok(S.rockAt(q.x, q.z, q.y) > .6, `rock at ${t}`); }
  const w = walker(), f = S.flight(0); Object.assign(w.p, { x: f.x, y: f.y, z: f.z, ground: null, jumps: 2 }); let t = 0, done = false; for (; t < 4 && !done;) { done = S.guide(w.p, t += DT, DT); w.step(); } for (let i = 0; i < 40; i++) w.step();
  const b = C.spire.bells[S.CANNON.bell]; assert.ok(w.p.ground && Math.abs(w.p.y - b.y) < .3 && Math.hypot(w.p.x - b.x, w.p.z - b.z) < 3.1, `${[w.p.x, w.p.y, w.p.z]}`);
});
test('nine bells in order on firm ground; the finds and the homes lie on something; every text in two languages', () => {
  C.spire.bells.reduce((a, b) => { assert.ok(b.y >= a); return b.y; }, 0); assert.equal(C.spire.bells.length, 9);
  for (const b of C.spire.bells) { const w = walker(); w.place(b.x, b.y, b.z); assert.ok(w.p.ground && !w.p.ground.move, `bell ${b.i}`); assert.ok(Math.abs(w.p.y - b.y) < .3); }
  for (const f of [...C.finds.slice(6), ...C.homes.filter(h => /spire/.test(h.id))]) assert.ok(Math.abs(floorAt(C, f.x, f.z, f.y + .5) - f.y) < .35, f.id);
  for (const [k, v] of Object.entries(S.TEXTS)) assert.ok(v.length === 2 && v[0] && /[\u4e00-\u9fff]/.test(v[1]), k);
  const q = C.spire.princess; for (let i = 0; i < 12; i++) { const x = q.x + Math.sin(i) * q.r * .9, z = q.z + Math.cos(i) * q.r * .9; assert.equal(floorAt(C, x, z, q.y + .5), q.y, 'her place is flat'); }
});
