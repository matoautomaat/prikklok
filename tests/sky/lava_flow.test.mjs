// The lava runs: the map of its current goes round every stone, is the same every time, and the picture stays small enough for a phone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RIVER, SPRING, VOLCANO } from '../../web/sky/echo/demon/scenery.js';
import { LAKE, LAVA } from '../../web/sky/places/demon.js';
import { createFlow, cut, SPEED } from '../../web/sky/echo/keep/flow.js';
import { createLava } from '../../web/sky/echo/keep/lava.js';

const lake = { x: -10, y: -7, z: 4, hx: 40, hz: 30 }, box = (x, z, a, b) => [x - a, z - b, x + a, z - b, x + a, z - b, x + a, z + b, x + a, z + b, x - a, z + b, x - a, z + b, x - a, z - b], walls = [...box(-12, 4, 7, 7), ...box(12, -10, 2, 2)];
const make = o => createFlow(lake, { walls, ...o }).all();
test('nothing runs through a stone, everything else moves, and nothing is faster than the picture can show', () => {
  const F = make(); let still = 0, open = 0; assert.ok(F.solid[Math.floor((4 - lake.z + 30)) * F.W + Math.floor(-12 - lake.x + 40)], 'the middle of a stone is stone');
  for (let i = 0; i < F.vx.length; i++) { const v = Math.hypot(F.vx[i], F.vz[i]); assert.ok(Number.isFinite(v) && v <= SPEED + .01); assert.ok(F.hot[i] >= 0 && F.hot[i] <= 1); if (F.solid[i]) { const deep = [-F.W - 1, -F.W, -F.W + 1, -1, 1, F.W - 1, F.W, F.W + 1].every(j => F.solid[i + j]); if (deep) assert.equal(v, 0); /* the outer row carries the speed of its neighbours: the picture is read between the points */ } else { open++; if (v < .02) still++; } } assert.ok(still < open * .02, `${still} of ${open} stand still`);
});
test('it goes from west to east, round the stone: beside it faster than behind it', () => {
  const F = make(), mean = (x0, x1, z0, z1) => { let s = 0, n = 0; const o = {}; for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) { F.at(x, z, o); if (o.near > 0) { s += o.x; n++; } } return s / n; };
  assert.ok(mean(-48, 28, -24, 32) > .2); assert.ok(Math.max(mean(-18, -6, 12, 17), mean(-18, -6, -9, -4)) > mean(-4, -1, 1, 7));
});
test('about a third is a river; the same stones give the same map; a spring makes it hotter there', () => {
  const F = make(), G = make(), l = [...F.hot].filter((h, i) => !F.solid[i]), hot = l.filter(h => h > .45).length / l.length; assert.ok(hot > .2 && hot < .5, String(hot)); assert.deepEqual(F.pack(), G.pack());
  const S = make({ springs: [{ x: -30, z: 20, r: 3, q: 3 }] }), a = {}, b = {}; F.at(-26, 20, a); S.at(-26, 20, b); assert.ok(b.hot >= a.hot);
});
test('where a shape goes through the lake is found from its triangles', () => {
  const l = cut([0, -9, 0, 2, -5, 0, 0, -5, 2], -7); assert.equal(l.length, 4); assert.deepEqual(cut([0, -5, 0, 2, -5, 0, 0, -5, 2], -7), []);
});
test('small enough for a phone: two things to draw, under 4000 triangles, three looks into a picture', () => {
  const v = { value: 0 }, look = { U: { fogN: v, fogCol: v, glow: v, sunDir: v } }, L = createLava(look, [{ x: -150, y: -7, z: -6, hx: 90, hz: 72 }], [{ x: -150, y: 4, z: 1, foot: -7, a: .5, wide: .8 }, { x: -150, y: 4, z: 9, foot: -7, a: .5, wide: .8 }], { edge: 13 });
  while (!L.work()); for (let i = 0; i < 200; i++) L.update(i / 20, { x: -120, z: 0 }); const drift = L.mesh.children[0], tris = L.mesh.geometry.index.count / 3 + drift.geometry.index.count / 3 * drift.geometry.instanceCount; assert.ok(drift.geometry.instanceCount > 10); assert.ok(tris < 4000, String(tris)); assert.equal(L.mesh.children.length, 1);
  const lakeText = L.mesh.material.fragmentShader.replace(/#ifdef RICH[\s\S]*?#endif/, ''), inLake = lakeText.slice(lakeText.indexOf('} else {')); assert.equal(inLake.match(/texture2D/g).length, 3);
  for (const x of drift.geometry.attributes.at.array) assert.ok(Number.isFinite(x)); const before = [...drift.geometry.attributes.at.array]; L.update(199 / 20, { x: -120, z: 0 }); assert.deepEqual([...drift.geometry.attributes.at.array], before, 'when time stands still, so does the lava'); L.dispose();
});
test('one stream from the crater to the lake: the river only goes down, ends in the lake where its spring is', () => {
  for (let i = 1; i < RIVER.length; i++) assert.ok(RIVER[i][1] < RIVER[i - 1][1]); const end = RIVER.at(-1); assert.ok(end[1] < LAVA && Math.hypot(end[0] - SPRING.x, end[2] - SPRING.z) < SPRING.r && Math.abs(end[0] - LAKE.x) < LAKE.hx && Math.abs(end[2] - LAKE.z) < LAKE.hz); assert.ok(Math.hypot(RIVER[0][0] - VOLCANO.x, RIVER[0][2] - VOLCANO.z) < 20);
  const v = { value: 0 }, L = createLava({ U: { fogN: v, fogCol: v, glow: v, sunDir: v } }, [{ ...LAKE, y: LAVA }], [], { rivers: [RIVER] }), F = L.mesh.geometry.attributes.fall; let late = 0, n = 0; for (let i = 0; i < F.count; i++) { if (F.getY(i) < 2.4 || F.getY(i) > 3) continue; n++; assert.ok(F.getZ(i) >= late - 1e-6); late = F.getZ(i); } assert.ok(n > 100 && late > 10 && late < 60); L.dispose();
});

test('the Slag Yard: a flat floor to stand on, lava between the slabs, and every stream begins inside the rock', async () => {
  const { stoneOf, STREAMS } = await import('../../web/sky/echo/peak_yard_art.js'), { YARD } = await import('../../web/sky/places/peak.js');
  for (const low of [true, false]) { const g = stoneOf(low), p = g.attributes.position; assert.ok(p.count / 3 < (low ? 4600 : 5400), String(p.count / 3)); for (let i = 0; i < p.count; i++) { assert.ok(Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))); if (Math.hypot(p.getX(i), p.getZ(i)) < 12.4) assert.ok(p.getY(i) < .06, 'nothing stands in the way on the floor'); } }
  assert.equal(STREAMS.length, 6); for (const l of STREAMS) { const r = l.map(q => Math.hypot(q[0] - YARD.x, q[2] - YARD.z)); assert.ok(r[0] > 12.9 && Math.min(...r) > 12.8, 'not over the floor you fight on'); assert.ok(l.at(-1)[3] > l[0][3], 'it widens'); }
});
