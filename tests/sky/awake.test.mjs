// The awake garden (echo/awake/): it is morning there at every hour, and the brook and the rocks of the spring stand in nobody's way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lightOf, lightLike } from '../../web/sky/look.js';
import { makeCourse, GROVE, STONES } from '../../web/sky/places/haunt.js';
import { PLACES } from '../../web/sky/echo/rose/places.js';
import { fieldAt, deepAt } from '../../web/sky/echo/awake/awake.js';
import { WAY, FALL } from '../../web/sky/echo/awake/water.js';
const { hypot, min, max } = Math, near = (l, x, z) => min(...l.map(([a, b]) => hypot(a - x, b - z)));
const line = []; for (let i = 1; i < WAY.length; i++) for (let u = 0; u < 1; u += .05) line.push([0, 1].map(j => WAY[i - 1][j] + (WAY[i][j] - WAY[i - 1][j]) * u));
test('awake is a morning, whatever the hour', () => {
  const at = h => { const o = lightLike(); lightOf(o, lightLike(), h, { awake: 1 }); return o; }, a = at(.2);
  for (const h of [.02, .4, .6, .72, .8, .9, .97]) { const b = at(h); assert.ok(Math.abs(b.pow - a.pow) < .01 && Math.abs(b.sun.g - a.sun.g) < .01 && b.stars < .01 && b.moon < .01, `not a morning at ${h}: ${b.pow}`); }
  const o = lightLike(); lightOf(o, lightLike(), .85, { haunted: 1 }); assert.ok(o.pow < a.pow * .5, 'and the haunted garden stays dark');
});
test('the brook runs clear of trees, lanterns, monsters and what you look for', () => {
  const C = makeCourse(); for (const [x, z] of [...GROVE.map(q => [q[1], q[2]]), ...STONES]) assert.ok(near(line, x, z) > 1.5, `too close to ${x}, ${z}`);
  for (const q of [...C.discover, ...C.finds, PLACES.sleep, PLACES.moss, PLACES.meadow]) assert.ok(near(line, q.x, q.z) > 1.4, `too close to ${q.id || 'a place of the quest'} ${q.x}, ${q.z}`);
});
test('the rocks of the spring block no path, door or place', () => {
  const C = makeCourse(), [X, Z] = FALL.rocks; for (const p of C.paths) for (const [x, z] of p.pts) assert.ok(hypot(x - X, z - Z) > FALL.r + p.w / 2 + 1);
  for (const [x, z] of [...GROVE.map(q => [q[1], q[2]]), ...STONES]) assert.ok(hypot(x - X, z - Z) > FALL.r + .8, `rock on ${x}, ${z}`); for (const q of [...C.finds, ...C.discover, ...Object.values(PLACES).filter(q => q.x)]) if (q !== PLACES.pond) assert.ok(hypot(q.x - X, q.z - Z) > FALL.r + 1.2, `rock on ${q.id || q.x}`);
});
test('every kind of flower has a field', () => { const n = {}; for (let x = -60; x < 60; x += 2) for (let z = -50; z < 50; z += 2) { const k = fieldAt(x, z).kind; n[k] = (n[k] || 0) + 1; } assert.ok(max(...Object.values(n)) < 1800); for (const k of ['blue', 'yellow', 'white', 'blush', 'lupin']) assert.ok(n[k] > 100, `${k}: ${n[k]}`); });
test('the deep wood keeps to its corner: not on the path, the pond or the places of the quest', () => { const C = makeCourse(); assert.ok(deepAt(-28, -1) === 1); for (const p of C.paths) for (const [x, z] of p.pts) assert.ok(deepAt(x, z) < .05, `on the path ${x}, ${z}`); for (const k of ['pond', 'sleep', 'moss', 'meadow']) assert.equal(deepAt(PLACES[k].x, PLACES[k].z), 0, k); });
test('only the haunted garden wakes: every other land begins asleep', async () => {
  const src = await (await import('node:fs/promises')).readFile(new URL('../../web/sky/nature.js', import.meta.url), 'utf8'); assert.match(src, /nWake: \{ value: new THREE\.Vector4\(0, 0, 0, 0\)/, 'a Vector4 of its own accord has w = 1, and w is how far the whole land is awake');
});
