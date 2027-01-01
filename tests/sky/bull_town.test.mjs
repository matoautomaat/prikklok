// The town of the Horned Kingdom: nothing stands on a road, on a rest place, in the gate or in another house; you can walk every street and into the forges.
//   node --test tests/sky/bull_town.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/peak.js';
import { ROADS, WALLS, GATE, RESTS, SQUARE, PARADE, RIVER, kingTop } from '../../web/sky/places/bull_land.js';
import { PLACED, FIRES, half } from '../../web/sky/places/bull_town.js';
import { floorAt } from '../../web/sky/sim.js';
const { hypot, abs, max, min } = Math, off = (x, z, [n, X, Z, q]) => { const [a, b] = half(n, q); return hypot(max(0, abs(x - X) - a), max(0, abs(z - Z) - b)); }, C = makeCourse({ level: 1 }); C.late();
const along = (pts, f) => { for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], n = Math.ceil(hypot(c - a, d - b) * 2); for (let k = 0; k <= n; k++) f(a + (c - a) * k / n, b + (d - b) * k / n); } };
test('nothing stands on a road, and there is room beside it', () => {
  const bad = []; for (const [k, r] of Object.entries(ROADS)) along(r.pts, (x, z) => { for (const p of PLACED) if (off(x, z, p) < r.w + .25) bad.push(`${p.slice(0, 3)} on ${k} at ${x.toFixed(1)},${z.toFixed(1)}: ${(off(x, z, p) - r.w).toFixed(1)}`); });
  assert.deepEqual([...new Map(bad.map(b => [b.split(' on ')[0] + b.split(' on ')[1].split(' ')[0], b])).values()], []);
});
test('the houses stand free of each other, of the wall, of the lava and of the black palisade', () => {
  const bad = []; PLACED.forEach((p, i) => { const [a, b] = half(p[0], p[3]), big = ['house', 'tall', 'barracks', 'forge', 'court'].includes(p[0]) ? .9 : 0; if (p[1] - a < 281 || p[2] - b < -82 || p[2] + b > 82 || p[1] + a > (p[2] > -42 && p[2] < 34 ? 387.5 : 391.5) || abs(p[1] - RIVER.x) < a + 6) bad.push('edge ' + p); PLACED.forEach((q, j) => { if (j <= i) return; const [c, d] = half(q[0], q[3]), B = big && ['house', 'tall', 'barracks', 'forge', 'court'].includes(q[0]) ? 1.8 : 0; if (abs(p[1] - q[1]) < a + c + B && abs(p[2] - q[2]) < b + d + B) bad.push(p + ' in ' + q); }); });
  assert.deepEqual(bad, []); assert.ok(WALLS.length && GATE);
});
test('the rest places and the middle of the parade ground are free', () => {
  for (const [id, x, z] of RESTS) for (const p of PLACED) assert.ok(off(x, z, p) > 1.6, `${p} too near ${id}`);
  for (const p of PLACED) assert.ok(!(abs(p[1] - PARADE.x) < PARADE.hx - 2 && p[2] > PARADE.z - PARADE.hz && p[2] < PARADE.z + 8), `${p} on the parade ground`); void SQUARE;
});
test('a forge is open: you can stand before its fire; the hall has a stair', () => {
  for (const f of FIRES) { const y = kingTop(f.x, f.z); const p = PLACED.find(p => p[0] === 'forge' && hypot(p[1] - f.x, p[2] - f.z) < 4), to = [[0, 1], [1, 0], [0, -1], [-1, 0]][p[3]]; for (let k = 1.1; k < 6; k += .5) assert.ok(abs(floorAt(C, f.x + to[0] * k, f.z + to[1] * k, y + 2) - y) < .2, `${p} blocked at ${k}`); }
  const [, x, z] = PLACED[0]; let y = 6; for (let q = z + 10; q > z + 5.2; q -= .1) { const n = floorAt(C, x, q, y + .7); assert.ok(n - y < .45 && n >= y - .01, `step of ${n - y}`); y = n; } assert.ok(abs(y - 7.2) < .05); void min;
});
