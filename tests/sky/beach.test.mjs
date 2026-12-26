// Coral Beach on Ebbstone Coast: you can walk there, the sand goes down into the sea, everything stands where it can stand, and the rally over the net.
//   node --test tests/sky/beach.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/skerry.js';
import { BEDS, BOX, CART, COURT, DEEP, FIRE, FLOOR, GRILL, HAMMOCK, OUT, PIER, SEA_Y, STAGE, TOWELS, TOWER, WAY, BEACH_TEXTS, shoreOf } from '../../web/sky/places/skerry_beach.js';
import { createRally } from '../../web/sky/echo/beach/rally.js';
import { lying, swimming } from '../../web/sky/echo/beach/play.js';
import { fresh } from '../../web/sky/echo/dances.js';
import { DEN } from '../../web/sky/places/skerry.js';
const C = makeCourse(), land = C.solids.find(s => s.kind === 'land');

test('the way from the wharf to the beach is short, flat and on the ground', () => {
  let l = 0; for (let i = 1; i < WAY.length; i++) { const [a, b] = [WAY[i - 1], WAY[i]], n = 12; l += Math.hypot(b[0] - a[0], b[1] - a[1]); for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; assert.ok(land.sd(x, z) < -1, `${x} ${z}`); assert.ok(Math.abs(C.ground(x, z)) < .35, `${x} ${z} ${C.ground(x, z)}`); } }
  assert.ok(l < 48, `${l} metres`); assert.ok(Math.hypot(WAY[0][0] - C.start.x, WAY[0][1] - C.start.z) < 3, 'it begins where you arrive');
});
test('it lies far from the shore of the giant, and the area has a name in both languages', () => {
  for (const x of [BOX.x0, BOX.x1]) for (const z of [BOX.z0, BOX.z1]) assert.ok(Math.hypot(x - DEN.x, z - DEN.z) > 60); assert.equal(C.areaAt(-60, 55).key, 'sk_beach'); assert.equal(C.areaAt(0, 40).key, 'sk_wharf');
  for (const [k, v] of Object.entries(BEACH_TEXTS)) assert.ok(v.length === 2 && v[0] && /[\u4e00-\u9fff]/.test(v[1]), k); assert.deepEqual(BEACH_TEXTS['area.sk_beach'], ['Coral Beach', '珊瑚海滩']);
});
test('from the sand into the sea: softly down, never a step, deep enough to swim, and there is ground as far as you may go', () => {
  for (let x = -84; x <= -38; x += 2) { const s = shoreOf(x); assert.ok(Math.abs(C.ground(x, s) - SEA_Y) < .12, `the line of the water at ${x}: ${C.ground(x, s)}`); let y = C.ground(x, 46); for (let z = 46; z < s + 9; z += .25) { const q = C.ground(x, z); assert.ok(Math.abs(q - y) < .14, `${x} ${z}: ${y} ${q}`); y = q; } }
  for (let x = -74; x <= -46; x += 4) assert.ok(land.sd(x, shoreOf(x) + 12) < -2, `ground under the water at ${x}`); assert.ok(C.ground(-60, shoreOf(-60) + OUT - 1) < DEEP + .1); assert.ok(land.sd(-60, shoreOf(-60) + OUT) < -2);
});
test('nothing stands in the water, in the way or over the edge', () => {
  for (const q of [CART, GRILL, STAGE, FIRE, FLOOR, TOWER, HAMMOCK, ...[...BEDS, ...TOWELS].map(([x, z]) => ({ x, z }))]) { assert.ok(land.sd(q.x, q.z) < -3, `${q.x} ${q.z} on the land`); assert.ok(q.z < shoreOf(q.x) - 2.4, `${q.x} ${q.z} dry`); assert.ok(!(Math.abs(q.x - COURT.x) < COURT.hx && Math.abs(q.z - COURT.z) < COURT.hz), 'the court is free'); }
  for (const h of C.homes || []) assert.ok(!(h.x > BOX.x0 && h.x < BOX.x1 && h.z > BOX.z0 && h.z < BOX.z1), 'no home on the beach'); for (const h of C.finds || []) assert.ok(!(h.x > BOX.x0 && h.x < BOX.x1 && h.z > BOX.z0 && h.z < BOX.z1), 'no find on the beach');
});

test('the pier: dry from the sand to its end, no step on the way, open water to jump into and to swim under', () => {
  let y = C.ground(PIER.x, PIER.ramp - 1); for (let z = PIER.ramp - 1; z < PIER.z0; z += .2) { const k = Math.max(0, (z - PIER.ramp) / (PIER.z0 - PIER.ramp)), a = C.ground(PIER.x, PIER.ramp), q = Math.max(C.ground(PIER.x, z), a + (PIER.y - a) * k * (z > PIER.ramp)); assert.ok(Math.abs(q - y) < .2, `${z}`); y = q; }
  assert.ok(PIER.y > SEA_Y + .5); const far = PIER.z1 + PIER.end * 2 + 1.2; assert.ok(C.ground(PIER.x, far) < -1.4, `${C.ground(PIER.x, far)}`); assert.ok(land.sd(PIER.x, far) < 0, 'ground under who jumps'); assert.ok(land.sd(PIER.x, PIER.z1 + PIER.end * 2) < -1);
});

const run = (G, s, each = () => {}, me) => { for (let t = 0; t < s; t += 1 / 60) { G.update(1 / 60, me); each(t); } };
test('the rally: the ball goes on for minutes, over the net and back, and everybody stays on his own side', () => {
  const G = createRally({ court: COURT, ground: () => 0 }), seen = new Set(); let n = 0, cross = 0, last = 0; G.on.touch = k => { n++; seen.add(k); };
  run(G, 180, () => { const b = G.ball; assert.ok([b.x, b.y, b.z].every(Number.isFinite)); assert.ok(b.y > 0 && b.y < 6 && Math.abs(b.x - COURT.x) < COURT.hx + 1.5 && Math.abs(b.z - COURT.z) < COURT.hz + 1.5, JSON.stringify(b)); const s = Math.sign(b.x - COURT.x); if (s && s !== last) { if (last) { cross++; assert.ok(b.y > 2.0, 'over the net: ' + b.y); } last = s; } for (const p of G.players) assert.ok((p.x - COURT.x) * p.side > .3); });
  assert.ok(n > 80, `${n} touches`); assert.ok(cross > 35, `${cross} times over`); for (const k of ['bbump', 'bset', 'bspike', 'bdive']) assert.ok(seen.has(k), k); assert.equal(G.row, 0, 'without you nothing is counted');
});
test('you join by standing there: the ball comes to you, a tap in time keeps it up, a miss is saved and only starts the row again', () => {
  const G = createRally({ court: COURT, ground: () => 0 }), me = { x: COURT.x - 3, y: 0, z: COURT.z }, rows = [], drops = [], saves = []; G.on.row = n => rows.push(n); G.on.drop = n => drops.push(n); G.on.touch = k => k === 'save' && saves.push(k); let mine = 0;
  run(G, 60, () => { if (G.mine >= 0 && G.left < .3 && G.hit()) mine++; }, me); assert.ok(mine > 8, `${mine} times to you in a minute`); assert.ok(rows.includes(12), rows.join()); assert.equal(saves.length, 0); assert.ok(G.row > 12);
  run(G, 12, () => {}, me); assert.ok(saves.length >= 1 && drops.length === 1); run(G, 3, () => {}, { x: 0, y: 0, z: 0 }); assert.equal(G.inside, false); assert.equal(G.mine, -1);
});
test('nobody of the team walks or dives through you or your friend', () => {
  const G = createRally({ court: COURT, ground: () => 0 }), me = { x: COURT.x - 3, y: 0, z: COURT.z + .4 }, mate = { x: COURT.x + 3.4, y: 0, z: COURT.z - .6 }; let low = 9;
  for (let t = 0; t < 90; t += 1 / 60) { G.update(1 / 60, me, [mate]); if (G.mine >= 0 && G.left < .3 && t % 20 < 14) G.hit(); for (const p of G.players) for (const q of [me, mate]) low = Math.min(low, Math.hypot(p.x - q.x, p.z - q.z)); } assert.ok(low > .9, `${low}`);
});
test('a tap too early does nothing, a little late still counts, and you may walk while the ball is on its way', () => {
  const G = createRally({ court: COURT, ground: () => 0 }), me = { x: COURT.x - 3, y: 0, z: COURT.z }; let got = 0; G.on.touch = k => { if (k === 'me') got++; };
  const until = f => { for (let i = 0; i < 4000 && !f(); i++) G.update(1 / 60, me); }; until(() => G.mine >= 0 && G.left > 1); assert.equal(G.hit(), false); me.z += 1.2; until(() => G.left < -.05); assert.equal(G.hit(), true); G.update(1 / 60, me); assert.equal(got, 1);
});
test('the bodies: on the back with the head low, and in the water with the head above it', () => {
  const P = lying(fresh(), 1, .1); assert.ok(P.tip < -1.4); assert.ok(P.y + .865 < .3); const Q = swimming(fresh(), 1, 1.22, 1); assert.ok(Math.abs(Q.y + .865 - 1.13) < .12, 'the back at the water'); const S = swimming(fresh(), 1, 1.22, 0); assert.ok(S.y + .865 + .5 > 1.22 && S.y + .865 < 1.22, 'shoulders out');
});
