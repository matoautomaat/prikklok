// The giants' mountain is spread out (the owner, 29-12: "everything is too cramped together"): every giant its own ground, a walk between two places, and who saved in an old place stands in the new one.
//   node --test tests/sky/peak_spread.test.mjs        the picture from above: docs/peak/SPREAD.md
import test from 'node:test'; import assert from 'node:assert/strict';
import { makeCourse, TERRACE, YARD } from '../../web/sky/places/peak.js';
import { ROADS as EAST, PIT } from '../../web/sky/places/peak_east.js';
import { ROADS as KING, WALLS, GATE, RIVER, kingTop } from '../../web/sky/places/bull_land.js';
import { MOVED_TO, out, view } from '../../web/sky/places/peak_turn.js';
import { createRace, newRunner, floorAt, DT } from '../../web/sky/sim.js';
import { lairSpot } from '../../web/sky/combat/profile_open.js';
const { hypot, abs } = Math, course = () => { const C = makeCourse({ level: 1 }); C.late(); return C; }; let C = course(); test.beforeEach(() => { C = course(); }); // whoever falls out of the world takes the land along into the caves
const walk = (pts, start = 140) => { const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); Object.assign(p, { x: pts[0][0], z: pts[0][1], y: floorAt(C, pts[0][0], pts[0][1], start) + .05 }); p.last = { x: p.x, y: p.y, z: p.z }; let t = 0;
  for (const [x, z] of pts.slice(1)) { const d0 = hypot(x - p.x, z - p.z); let at = 0; while (hypot(x - p.x, z - p.z) > .8) { const l = hypot(x - p.x, z - p.z); W.step({ me: { x: (x - p.x) / l, z: (z - p.z) / l, jump: false } }); W.ev.length = 0; C.tend(p); at += DT; assert.ok(at < 4 + d0 / 2.5 && !(p.dead > 0), `stuck at ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)} on the way to ${x},${z}`); } t += at; } return { p, t }; };

test('above the ground no fight reaches the ground of another giant: at least forty metres between their edges, and each has room', () => {
  const own = { empress: TERRACE, ashyoke: YARD, nian: PIT }, top = C.guards.filter(g => g.giant && g.y > -4); assert.equal(top.length, 4);
  for (const a of top) for (const b of top) if (a !== b) { const A = lairSpot(a), B = lairSpot(b), edge = hypot(A.x - B.x, A.z - B.z) - (own[a.id]?.r || 12) - (own[b.id]?.r || 12); assert.ok(edge > 40, `${a.id} and ${b.id}: ${edge.toFixed(0)} m`); }
  for (const q of Object.values(own)) { assert.ok(q.r >= 15); for (let a = 0; a < 6.28; a += .2) for (const k of [0, 5, 10, 13]) assert.ok(abs(floorAt(C, q.x + k * Math.sin(a), q.z + k * Math.cos(a), (q.y || 0) + 1.5) - (q.y || 0)) < .35, `uneven at ${q.x},${q.z}: ${k} m`); }
});
test('from the camp along the valley over the pass into the kingdom, without one jump, and it is a walk of some length', () => {
  const a = walk(EAST.valley); assert.ok(a.t > 20, a.t + ' s'); const c = walk([EAST.valley.at(-1), ...EAST.shore]); assert.ok(c.t > 15); const b = walk([EAST.shore.at(-1), ...EAST.pass, [GATE.x + 6, GATE.z - 1]]); assert.ok(b.p.ground && abs(b.p.y - 6) < .3, 'in the town');
});
test('the way to the Old Nian and every road of the kingdom can be walked', () => {
  const a = walk(EAST.pit); assert.ok(hypot(a.p.x - PIT.x, a.p.z - PIT.z) < PIT.r); for (const k in KING) { const r = KING[k].pts; walk(r.slice(0, k === 'main' ? -1 : undefined)); walk(r.slice(0, k === 'main' ? -1 : undefined).reverse()); }
});
test('the wall of the kingdom holds, also with two jumps, and the lava of its river is lava', () => {
  for (const [x, z, hx, hz] of WALLS) { const y = kingTop(x, z), s = C.near(x, z).find(q => q.kind === 'box' && abs(q.cx - x) < 2 && q.cy >= 12); assert.ok(s && s.cy - y > 6, `${x},${z} ${hx} ${hz}`); }
  const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); Object.assign(p, { x: RIVER.x, y: 4, z: 20, last: { x: 324, y: kingTop(324, 20), z: 20 } }); let hurt = false; for (let i = 0; i < 240; i++) { W.step({ me: { x: 0, z: 0, jump: false } }); C.tend(p); hurt ||= p.dead > 0; } assert.ok(hurt); assert.ok(p.ground && abs(p.x - 324) < 3, 'back to where you stood');
});
test('who saved in an old place stands on firm ground in the new one', () => {
  for (const q of MOVED_TO) { assert.deepEqual(q.to, out(...q.from)); } for (const [x, z] of [[-98, -18], [-188, 34], [-222, -30], [-248, -30]]) { const [a, b] = out(x, z); assert.ok(abs(floorAt(C, a, b, 2)) < 1.3, `${x},${z}`); }
  const o = { x: 1, y: 2, z: 3, yaw: .5 }, v = view(o); assert.deepEqual([v.x, v.z], out(1, 3)); v.x = v.x; v.yaw = v.yaw; assert.ok(abs(o.x - 1) < 1e-9 && abs(o.yaw - .5) < 1e-9); assert.equal(view(v), v);
});
test('beside the ship there is a flat place of sixteen by sixteen metres, off the road, for the training camp', () => {
  let lo = 9, hi = -9; for (let x = 3; x <= 19; x++) for (let z = 50; z <= 66; z++) { const y = floorAt(C, x, z, 8); lo = Math.min(lo, y); hi = Math.max(hi, y); } assert.ok(hi - lo < 1, `${lo} to ${hi}`);
  assert.ok(!C.homes.some(h => h.x > 1 && h.x < 21 && h.z > 48 && h.z < 68)); assert.ok(C.solids.filter(s => s.kind !== 'land' && s.cx > 3 && s.cx < 19 && s.cz > 50 && s.cz < 66 && s.cy < 20 && s.cy > -1).length < 2);
});

test('the small park has its level place west of the ship, and the ropes back to the kingdom hang where you can stand', async () => {
  const { makeCourse } = await import('../../web/sky/places/peak.js'), { createNav } = await import('../../web/sky/echo/nav.js'), K = makeCourse(); K.late(); const P = [-24, 56], own = s => s.name === 'discover' && Math.hypot(s.cx - P[0], s.cz - P[1]) < 8; assert.equal(K.discover.filter(q => q.kind === 'park' && q.x === P[0] && q.z === P[1]).length, 1); assert.ok(K.solids.some(own)); const near = K.near; K.near = (x, z) => near(x, z).filter(s => !own(s)); const nav = createNav(K); /* the ground itself, without the tables and trees of the park */ let lo = 1e9, hi = -1e9;
  for (let r = 0; r <= 8; r += .8) for (let a = 0; a < 24; a++) { const x = P[0] + Math.sin(a * Math.PI / 12) * r, z = P[1] + Math.cos(a * Math.PI / 12) * r, y = nav.floor(x, z, 4); assert.ok(nav.free(x, y, z, .4), `free at ${x}, ${z}`); lo = Math.min(lo, y); hi = Math.max(hi, y); } assert.ok(hi - lo < .3, `level: ${hi - lo}`);
  for (const h of K.homes) assert.ok(Math.hypot(h.x - P[0], h.z - P[1]) > 14, h.id);
  for (const k of ['king', 'yoke']) { const q = K.plan.lifts[k], x = q.x + Math.sin(q.yaw) * 1.3, z = q.z + Math.cos(q.yaw) * 1.3, y = nav.floor(x, z, 8); assert.ok(Math.abs(y - q.y) < .3 && nav.free(x, y, z, .5), k); assert.equal(K.texts['pk.to.' + k].length, 2); }
});
