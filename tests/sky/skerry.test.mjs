// Ebbstone Coast: both ways to the shore can be walked, the shore is flat with three humps you can walk up, and nothing stands in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse, WEST, EAST, DEN, ROCKS, STACKS, POOLS, STAND, TEXTS } from '../../web/sky/places/skerry.js';
import { HUMP, TIDE } from '../../web/sky/combat/rt_skerrok.js';
import { newRunner, createRace, DT } from '../../web/sky/sim.js';
const C = makeCourse();
const world = o => { const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); W.online = true; Object.assign(p, o); return { p, step: q => W.step({ me: q }) }; };
function walk(pts) {
  const from = pts[0], { p, step } = world({ x: from[0], y: C.ground(...from) + .05, z: from[1] }); let i = 1, n = 0, stuck = 0, low = 9;
  while (i < pts.length && n < 9000) { const [x, z] = pts[i], d = Math.hypot(x - p.x, z - p.z); if (d < 1) { i++; stuck = 0; continue; } const a = p.x, b = p.z; step({ x: (x - p.x) / d, z: (z - p.z) / d }); n++; low = Math.min(low, p.y); if (Math.hypot(p.x - a, p.z - b) < .02 && ++stuck > 40) return { ok: false, at: [p.x, p.y, p.z], to: pts[i] }; }
  return { ok: i >= pts.length, s: n * DT, y: p.y, low };
}
test('from the wharf to the shore along the basalt and along the pools, and back, each within half a minute', () => {
  for (const way of [WEST, EAST]) for (const pts of [way, [...way].reverse()]) { const r = walk([...pts]); assert.ok(r.ok, JSON.stringify(r)); assert.ok(r.s < 30, r.s + ' s'); assert.ok(r.low > -.5, 'dry feet ' + r.low); }
});
test('the shore: flat, three humps high enough for the wave, each reached on foot well before it comes', () => {
  for (let a = 0; a < 6.28; a += .2) for (const r of [2, 5, 9, 13]) { const x = DEN.x + Math.sin(a) * r, z = DEN.z + Math.cos(a) * r, y = C.ground(x, z); assert.ok(y > -.3 && y < HUMP.h + .05, `${x} ${z} ${y}`); if (ROCKS.every(q => Math.hypot(q.x - x, q.z - z) > q.r)) assert.ok(Math.abs(y) < .3, `${x} ${z} ${y}`); }
  for (const q of ROCKS) { assert.ok(C.ground(q.x, q.z) > TIDE.dry + .4); for (let a = 0; a < 6.28; a += .5) assert.ok(C.ground(q.x + Math.sin(a) * 1.4, q.z + Math.cos(a) * 1.4) > TIDE.dry, 'room to stand'); }
  for (let a = 0; a < 6.28; a += .4) for (const r of [4, 9]) { const from = [DEN.x + Math.sin(a) * r, DEN.z + Math.cos(a) * r], q = ROCKS.slice().sort((m, n) => Math.hypot(m.x - from[0], m.z - from[1]) - Math.hypot(n.x - from[0], n.z - from[1]))[0], w = walk([from, [q.x, q.z]]); assert.ok(w.ok && w.s < TIDE.sign - .2, `${from}: ${w.s} s`); }
});
test('nothing stands on the shore but the giant, and its slide is free', () => {
  for (const s of C.solids) if (s.kind !== 'land' && Math.hypot(s.x - DEN.x, s.z - DEN.z) < 15) assert.fail(`${s.name} at ${s.x} ${s.z}`);
  for (const [x, z, r] of [...STACKS, ...POOLS]) assert.ok(Math.hypot(x - DEN.x, z - DEN.z) - r > 15.5, `${x} ${z}`); assert.ok(C.checkpoints.every(c => Math.hypot(c.x - DEN.x, c.z - DEN.z) > 15)); assert.ok(Math.hypot(STAND.x - DEN.x, STAND.z - DEN.z) > 15);
});
test('homes and finds lie on solid ground beside the ways; every text is there twice', () => {
  for (const q of [...C.homes, ...C.finds]) { assert.ok(Math.abs(C.ground(q.x, q.z) + .05 - q.y) < .12, q.id); assert.ok([...POOLS].every(([x, z, r]) => Math.hypot(q.x - x, q.z - z) > r), q.id); assert.ok(STACKS.every(([x, z, r]) => Math.hypot(q.x - x, q.z - z) > r + .8), q.id); assert.ok(Math.hypot(q.x - DEN.x, q.z - DEN.z) > 18, q.id); } assert.ok(C.homes.length >= 9); assert.deepEqual(C.finds.map(f => f.id), ['sk_f1', 'sk_f3', 'sk_f4', 'sk_f5'], 'the second was a star piece: its number stays empty');
  for (const [k, v] of Object.entries(TEXTS)) assert.ok(v.length === 2 && /[一-鿿]/.test(v[1]), k);
});
