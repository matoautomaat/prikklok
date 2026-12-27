// Disney Park: what is drawn as a house or a rock stops you, and nothing stands on a road, a gate or a place of rest. You walked through the seven houses of Parcel Dash and stood in the first: a picture with only a wall.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { createRace, newRunner } from '../../web/sky/sim.js'; import { clear } from '../../web/sky/camera.js'; import { makeCourse, visits, byId } from '../../web/sky/places/park.js'; import { moor } from '../../web/sky/places/wharf.js';
const C = makeCourse({ level: 1 }); C.late?.(); moor(C); const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C });
const go = (x, z, dx, dz, n) => { Object.assign(p, newRunner('me'), { x, y: 0.05, z, last: { x, y: 0, z } }); W.t = 10; const I = { x: 0, z: 0, jump: false }; for (let k = 0; k < 15; k++) W.step({ me: I }); I.x = dx; I.z = dz; for (let k = 0; k < n; k++) W.step({ me: I }); return p; };
const { x, z } = byId.parcel;
test('the houses under the track, the rocks and the hall stop you', () => {
  for (let i = 1; i < 7; i++) { const q = go(x - 8, z - i * 11, 1, 0, 200); assert.ok(q.x < x - 3, `house ${i}: walked to ${q.x.toFixed(1)}`); }
  for (const [a, b, r] of [[-150.7, 31.6, 4.7], [-124.8, 90.2, 3.3], [-134.6, -119.1, 2.3], [-181.4, -29.1, 4.8]]) { const q = go(a, b + r + 3, 0, -1, 200); assert.ok(Math.hypot(q.x - a, q.z - b) > r, `rock ${a}, ${b}: walked into it`); }
  for (const [a, b, dx, dz] of [[134, 27, 1, 0], [196, 27, -1, 0], [165, 5, 0, 1], [175, 49.5, 0, -1]]) { const q = go(a, b, dx, dz, 200); assert.ok(!(q.x > 138 && q.x < 192 && q.z > 9.3 && q.z < 45.3), `the hall from ${a}, ${b}`); }
});
test('the road runs on under the gate of Parcel Dash', () => { const q = go(-14, z, -1, 0, 300); assert.ok(q.x < -30, `stopped at ${q.x.toFixed(1)}`); });
test('nothing stands on a gate, and there is a clear view of you there', () => {
  for (const g of visits) for (const s of C.near(g.x, g.z)) if (s.wall && !s.gone && s.kind !== 'land') { const d = s.kind === 'cyl' ? Math.hypot(g.x - s.cx, g.z - s.cz) - s.r : Math.max(Math.abs(g.x - s.cx) - s.hx, Math.abs(g.z - s.cz) - s.hz); assert.ok(d > 0.42 || s.turns, `${g.id}: a wall at ${d.toFixed(2)} m`); }
  assert.equal(clear(C, x, 1.35, z, x, 2.9, z + 6.6), 1);
});
test('no road is blocked', () => { // the ring road has always run half through the east wall of the hall: the outer half stays free
  const near = (X, Z) => { let d = 9; for (const s of C.near(X, Z)) if (s.wall && !s.gone && s.kind !== 'land') d = Math.min(d, s.kind === 'cyl' ? Math.hypot(X - s.cx, Z - s.cz) - s.r : s.turns ? 9 : Math.max(Math.abs(X - s.cx) - s.hx, Math.abs(Z - s.cz) - s.hz)); return d; }, bad = new Set();
  for (const o of C.park.routes) for (let i = 1; i < o.pts.length; i++) { const [ax, az] = o.pts[i - 1], [bx, bz] = o.pts[i], l = Math.hypot(bx - ax, bz - az) || 1, n = Math.ceil(l); for (let k = 0; k < n; k++) { const X = ax + (bx - ax) * k / n, Z = az + (bz - az) * k / n; let free = false; for (let q = -o.w / 2 + 0.5; q <= o.w / 2 - 0.5; q += 0.5) if (near(X - (bz - az) / l * q, Z + (bx - ax) / l * q) > 0.7) free = true; if (!free) bad.add(`${X.toFixed(0)},${Z.toFixed(0)}`); } }
  assert.deepEqual([...bad], []); const q = go(195, 50, 0, -1, 500); assert.ok(q.z < 0, `along the hall: stopped at ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`);
});
