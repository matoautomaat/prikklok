// The meadow behind the wharf of Bellwater: flowers, stepping stones and finds lie dry, on the ground and clear of the roads; the small gate says where you are.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeCourse } from '../../web/sky/places/bellwater.js';
import { LANDS } from '../../web/sky/echo/rules/lands.js';
const C = makeCourse(), wet = (x, z) => C.water.some(q => q.blobs.some(([a, b, r]) => Math.hypot(q.x + a - x, q.z + b - z) < r));
test('stones, flowers and finds lie dry, and a stone is never more than one step from the next', () => {
  const { stones, beds } = C.meadow; assert.ok(stones.length > 24 && beds.length > 80); assert.ok(new Set(beds.map(q => q[2])).size >= 5, 'bands in different colours');
  for (const [x, , z] of stones) assert.ok(!wet(x, z), `stone ${x} ${z}`); for (const [x, z] of beds) assert.ok(!wet(x, z), `flowers ${x} ${z}`);
  for (let i = 1; i < stones.length; i++) assert.ok(Math.hypot(stones[i][0] - stones[i - 1][0], stones[i][2] - stones[i - 1][2]) < 3.4, 'a gap after stone ' + i);
});
test('three small finds beside the stones, and the service knows them', () => {
  for (const id of ['bw_f14', 'bw_f15', 'bw_f16']) { const f = C.finds.find(q => q.id === id); assert.ok(f && LANDS.bellwater.FINDS.some(q => q.id === id && q.kind === f.kind), id); assert.ok(!wet(f.x, f.z), id); assert.ok([...C.meadow.stones, [C.meadow.rest.x, 0, C.meadow.rest.z]].some(q => Math.hypot(q[0] - f.x, q[2] - f.z) < 4), id + ' lies beside the stones or the seat'); }
});
test('the small gate has the name of the land on it, in both languages', () => { const s = readFileSync(new URL('../../web/sky/echo/bellwater/meadow.js', import.meta.url), 'utf8'); assert.match(s, /'钟水湾' : 'Bellwater Reach'/); assert.match(readFileSync(new URL('../../web/sky/echo/bellwater/build.js', import.meta.url), 'utf8'), /root\.add\(name\.mesh\)/); });
