// Ebbstone Coast: the four ways of the great round and the spokes to the light can be walked, nobody gets from one main place to the next in less than 45 s, the shore is flat with three humps you can walk up, and nothing stands in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse, DEN, ROCKS, STACKS, POOLS, STAND, TEXTS } from '../../web/sky/places/skerry.js';
import { WAYS, SPOKES, WALLS } from '../../web/sky/places/skerry_plan.js';
import { CLIMBS } from '../../web/sky/places/skerry_climb.js';
import { walk as measure } from './tools/measure_lands.mjs';
import { HUMP, TIDE } from '../../web/sky/combat/rt_skerrok.js';
import { settle } from '../../web/sky/places/big.js';
import { newRunner, createRace, DT } from '../../web/sky/sim.js';
const C = makeCourse();
const world = o => { const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }); W.online = true; Object.assign(p, o); return { p, step: q => W.step({ me: q }) }; };
function walk(pts) {
  const from = pts[0], { p, step } = world({ x: from[0], y: C.ground(...from) + .05, z: from[1] }); let i = 1, n = 0, stuck = 0, low = 9;
  while (i < pts.length && n < 9000) { const [x, z] = pts[i], d = Math.hypot(x - p.x, z - p.z); if (d < 1) { i++; stuck = 0; continue; } const a = p.x, b = p.z; step({ x: (x - p.x) / d, z: (z - p.z) / d }); n++; low = Math.min(low, p.y); if (Math.hypot(p.x - a, p.z - b) < .02 && ++stuck > 40) return { ok: false, at: [p.x, p.y, p.z], to: pts[i] }; }
  return { ok: i >= pts.length, s: n * DT, y: p.y, low };
}
test('the great round, there and back: every way can be walked with dry feet, and takes 45 to 90 seconds', () => {
  for (const k in WAYS) for (const pts of [WAYS[k], [...WAYS[k]].reverse()]) { const r = walk([...pts]); assert.ok(r.ok, k + JSON.stringify(r)); assert.ok(r.s >= 45 && r.s <= 90, `${k}: ${r.s} s`); if (k !== 'dunes' && k !== 'cliffs') assert.ok(r.low > -.5, `${k}: dry feet ${r.low}`); else assert.ok(r.low > -1.2, `${k}: ${r.low}`); }
  for (const k in SPOKES) for (const pts of [SPOKES[k], [...SPOKES[k]].reverse()]) { const r = walk([...pts]); assert.ok(r.ok, k + JSON.stringify(r)); assert.ok(r.low > -.5, k); }
});
test('whoever cuts every corner still needs 45 seconds from one main place to the next', () => {
  const P = { wharf: C.start, beach: { x: -60, y: 0, z: 45 }, palace: { x: -76, y: 0, z: -192 }, skerrok: { ...STAND, y: 0 } }, l = Object.keys(P);
  for (let i = 0; i < l.length - 1; i++) { const W = measure(C, P[l[i]]); for (let j = i + 1; j < l.length; j++) { const s = W.to(P[l[j]], 1.5) / 7; assert.ok(s >= 45 && s < 90, `${l[i]} to ${l[j]}: ${s} s`); } }
});
test('no ridge lies on a way, on a home or on a find', () => {
  const free = (x, z, m, n) => { for (const r of C.ridges) assert.ok(r.sd(x, z) > m, `${n} ${x} ${z}: ${r.name} ${r.sd(x, z)}`); }; assert.equal(C.ridges.length, WALLS.length + 1);
  for (const [k, w] of [...Object.entries(WAYS), ...Object.entries(SPOKES)]) for (let i = 1; i < w.length; i++) for (let t = 0; t < 1; t += .25) free(w[i - 1][0] + (w[i][0] - w[i - 1][0]) * t, w[i - 1][1] + (w[i][1] - w[i - 1][1]) * t, 1.6, k); for (const h of C.homes) free(h.x, h.z, 3.4, h.id); for (const f of C.finds) free(f.x, f.z, 1, f.id);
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
  for (const q of [...C.homes, ...C.finds]) { const c = CLIMBS.find(k => k.id === q.id); assert.ok(Math.abs(C.ground(q.x, q.z) + (c ? c.steps.at(-1)[3] : 0) + .05 - q.y) < .12, q.id); /* on a climb: on its last step */ assert.ok([...POOLS].every(([x, z, r]) => Math.hypot(q.x - x, q.z - z) > r), q.id); assert.ok(STACKS.every(([x, z, r]) => Math.hypot(q.x - x, q.z - z) > r + .8), q.id); assert.ok(Math.hypot(q.x - DEN.x, q.z - DEN.z) > 18, q.id); } assert.ok(C.homes.length >= 23); assert.equal(C.finds.length, 8 + 4 /* dishes for the animals */); assert.ok(CLIMBS.every(c => C.finds.some(f => f.id === c.id))); for (const id of ['sk_dune', 'sk_pools', 'sk_stones', 'sk_palms', 'sk_hill', 'sk_east', 'sk_wharf', 'sk_rime1', 'sk_rime2']) assert.ok(C.homes.some(h => h.id === id), 'the old homes keep their names'); for (const i of [3, 5]) assert.ok(C.finds.some(f => f.id === 'sk_f' + i)); for (const i of [1, 2, 4]) assert.ok(!C.finds.some(f => f.id === 'sk_f' + i), 'a loose dumpling or a star piece: its number stays empty');
  for (const [k, v] of Object.entries(TEXTS)) assert.ok(v.length === 2 && /[一-鿿]/.test(v[1]), k);
});
test('an old save stands on the same piece of the new coast, on solid ground', () => {
  for (const [x, z, X, Z] of [[0, 40, C.start.x, C.start.z], [-4.5, -10.5, STAND.x, STAND.z], [-60, 50, -60, 50], [-50, -21, -79, -200]]) { const p = settle(C, { x, y: C.ground(X, Z), z, yaw: 1 }); assert.ok(Math.hypot(p.x - X, p.z - Z) < 9, `${x} ${z} -> ${p.x} ${p.z}`); assert.ok(Math.abs(p.y - C.ground(p.x, p.z)) < .5 || p.y > C.ground(p.x, p.z)); }
  for (let x = -70; x <= 70; x += 14) for (let z = -45; z <= 45; z += 15) { const p = settle(C, { x, y: 0, z, yaw: 0 }); assert.ok(C.solids[0].sd(p.x, p.z) < 0 && p.y > -1.3 && C.ridges.every(r => r.sd(p.x, p.z) > .5), `${x} ${z} -> ${p.x} ${p.y} ${p.z}`); }
  const q = settle(C, { x: 80, y: C.ground(80, -61.5), z: -61.5, yaw: 0, edition: 2 }); assert.deepEqual([q.x, q.z], [80, -61.5], 'a new save stays where it is');
});
