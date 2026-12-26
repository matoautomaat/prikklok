// The big lands: the ground, the regions and where somebody stands who was saved in the old land.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createKit } from '../../../web/sky/kit.js';
import { bigLand, settle, safe } from '../../../web/sky/places/big.js';
import { floorAt } from '../../../web/sky/sim.js';
import { LANDS } from '../../../docs/world/layout.mjs';
import { sketch } from './sketch.mjs';

import { long, RUN } from '../../../docs/world/layout.mjs';
for (const [key, L] of Object.entries(LANDS)) test(`${key}: 45 to 90 seconds on foot between two main places`, () => { for (const [a, b, pts] of L.roads) { const s = long(pts) / RUN; assert.ok(s >= 45 && s <= 90, `${a} to ${b}: ${s.toFixed(0)} s`); } });
const all = Object.entries(LANDS).map(([k, L]) => [k, L, sketch({ createKit, bigLand }, L, k)]);
for (const [key, L, C] of all) {
  test(`${key}: the quick ground is the same to the last digit as the sum of every hill`, () => {
    const s = C.sketch.land, slow = (px, pz) => { let v = s.y; for (const h of s.hills) { const a = px - s.x - h[0], b = pz - s.z - h[1], q = a * a + b * b, rr = h[2] * h[2]; if (q >= rr) continue; const u = 1 - q / rr; if (u > 0) v += h[3] * u * u * (3 - 2 * u); } return v; };
    for (let i = 0; i < 20000; i++) { const x = (i * 7.31) % 460 - 230, z = (i * 3.77) % 340 - 170; assert.equal(s.top(x, z), slow(x, z)); }
    s.hills.push([0, 0, 10, 2]); assert.equal(s.top(0, 0), slow(0, 0)); s.hills.pop();
  });
  test(`${key}: regions together make one, change slowly, and every main place has ground`, () => {
    let was = null; for (let x = -200; x <= 200; x += 1) { const l = C.big.blend(x, 0); assert.ok(Math.abs(l.reduce((a, q) => a + q.k, 0) - 1) < 1e-9); const m = Object.fromEntries(l.map(q => [q.region.key, q.k])); if (was) for (const k of new Set([...Object.keys(m), ...Object.keys(was)])) assert.ok(Math.abs((m[k] || 0) - (was[k] || 0)) < .25, k + ' jumps at ' + x); was = m; }
    for (const m of C.big.mains) if (!(L.rock && m.key === 'princess')) assert.ok(floorAt(C, m.x, m.z, 30) > -3, m.key); assert.equal(floorAt(C, C.start.x, C.start.z, C.start.y + 1), C.start.y);
  });
  test(`${key}: who was saved in the old land stands on safe ground, near the same piece`, () => {
    let far = 0; for (let x = -74; x <= 74; x += 7) for (let z = -52; z <= 52; z += 7) for (const y of [0, 6]) { const q = settle(C, { x, y, z, yaw: 1 }); assert.equal(safe(C, q.x, q.z, q.y), q.y, [x, z]); if (q.x === C.start.x && q.z === C.start.z) far++; } assert.ok(far <= 4, far + ' had to go to the start');
    for (const [, from, to] of L.moved) { if (L.rock && to[1] === L.rock[1]) continue; const q = settle(C, { x: from[0], y: 0, z: from[1] }); assert.ok(Math.hypot(q.x - to[0], q.z - to[1]) < 30, from + ' came to ' + q.x + ',' + q.z); }
  });
  test(`${key}: a spot saved in the new land stays where it is; one in the air, in rock or in water does not`, () => {
    const s = C.start, was = { x: s.x, y: s.y, z: s.z, yaw: 2, edition: 2 }; assert.deepEqual(settle(C, was), { x: s.x, y: s.y, z: s.z, yaw: 2 });
    { const p = settle(C, { x: 5, y: 50, z: s.z, edition: 2 }); assert.ok(Math.hypot(p.x - 5, p.z - s.z) < 5, 'out of the air: the ground below'); }
    const w = L.water[0], rock = C.ridges[0]; for (const q of [{ x: 900, y: 0, z: 0 }, { x: s.x, y: 300, z: s.z }, { x: w[0], y: -5, z: w[1] }, { x: rock.x, y: 1, z: rock.z }, { x: L.mark[1], y: 0, z: L.mark[2] }]) { const p = settle(C, { ...q, edition: 2 }); assert.equal(safe(C, p.x, p.z, p.y), p.y); }
  });
}

test('a turtle with its middle and its wharf elsewhere; who was saved where high ground stands now comes on top of it or beside it', () => {
  const make = o => { const K = createKit({ seed: 5, level: 2 }), { C } = K; Object.assign(C, { seed: 1, open: true, texts: {}, trails: [], guards: [] }); const B = bigLand(C, K, { key: 'skerry', size: 3, regions: [{ key: 'a', x: 0, z: 0, r: 40, name: ['A', 'A'] }], moved: [], ...o }); const high = K.land({ x: 20, y: 21, z: -100, h: 23, blobs: [[0, 0, 30]] }); K.seal({ finish: { x: 0, y: 1e9, z: -900 }, sea: () => -45, wide: 400, zones: [{ key: 'skerry', z1: 400, z0: -400 }] }); return { C, B, high }; };
  const a = make({ mid: [75, -99], wharf: [170, 34], hills: [[60, -60, 20, 3]] }), t = a.C.turtle, H = a.C.harbour; assert.deepEqual([t.x, t.z, t.size], [75, -99, 3]); assert.ok(t.rim > .3 && t.rim < .5, 'a low rim'); assert.deepEqual([a.C.start.x, a.C.start.z], [170, 34]); assert.ok(a.B.at(60, -60) > 2.9, 'hills are places in the world');
  assert.ok(Math.abs(H.x - 170) < 1e-9 && Math.abs(H.gate.x - 170) < 1e-9 && Math.abs(H.ship.x - H.x) < 12 && H.z > 34 && H.z < 60, 'the harbour goes along'); assert.ok(a.B.land.sd(75 + 200, -99) < 0 && a.B.land.sd(75 - 240, -99) > 0);
  const b = make({ mid: [0, -108] }); assert.equal(b.C.start.z, 40); assert.ok(Math.abs(b.C.harbour.z - 51.8) < 1e-9, 'the southern rim stays where it was');
  for (const edition of [1, 2]) { const p = settle(b.C, { x: 20, y: 0, z: -100, yaw: 0, edition }); assert.equal(safe(b.C, p.x, p.z, p.y), p.y); assert.ok(p.y === 21 || b.high.sd(p.x, p.z) > 0, 'not in the rock'); assert.ok(Math.hypot(p.x - 20, p.z + 100) < 40); }
});

test('a signpost looks at where you start, also with the wharf elsewhere; nobody wakes up on top of a ridge', () => {
  const make = o => { const K = createKit({ seed: 5, level: 2 }), { C } = K; Object.assign(C, { seed: 1, open: true, texts: {}, trails: [], guards: [] }); const B = bigLand(C, K, { key: 'skerry', size: 3, regions: [{ key: 'a', x: 0, z: 0, r: 40, name: ['A', 'A'] }], moved: [], ...o }); K.seal({ finish: { x: 0, y: 1e9, z: -900 }, sea: () => -45, wide: 400, zones: [{ key: 'skerry', z1: 400, z0: -400 }] }); return { C, B }; };
  const { C } = make({ mid: [75, -99], wharf: [170, 34], ridges: [{ pts: [[40, -120], [40, -60]], w: 9, h: 5 }] }), s = C.harbour.signs[0];
  assert.ok(Math.abs(s.yaw - Math.atan2(C.start.x - s.x, C.start.z - s.z)) < 1e-9);
  const top = C.ridges[0].top(40, -90), p = settle(C, { x: 40, y: top, z: -90, yaw: 0, edition: 1 }); assert.ok(C.ridges[0].sd(p.x, p.z) >= .6); assert.equal(safe(C, p.x, p.z, p.y), p.y);
});
