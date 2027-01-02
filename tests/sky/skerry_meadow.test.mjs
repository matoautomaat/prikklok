// Ebbstone Coast, what grows along the way in the salt grass, by the wharf and on the Gull Cliffs: never on a way or in a body, near a way most of all, on all three grounds, and light on a small phone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse, HUTS } from '../../web/sky/places/skerry.js';
import { maker } from '../../web/sky/echo/skerry/build.js';
import { laySmall } from '../../web/sky/echo/skerry/small.js';
import { layMeadow } from '../../web/sky/echo/skerry/meadow.js';
const C = makeCourse(), paints = { stone: {}, flat: {}, wood: {} };
const lay = low => { const made = {}, part = (name, f) => { const M = maker(); f(M); made[name] = M; }, help = laySmall({ C, part: () => {}, paints, low, mixed: a => a }), spots = layMeadow({ C, part, paints, low, ...help }); return { spots, help, made }; };
for (const low of [true, false]) test(`the meadow, ${low ? 'small phone' : 'large'}`, () => {
  const { spots, help, made } = lay(low), of = k => spots.filter(q => q.k === k);
  for (const [k, n] of [['wharf', 20], ['salt', 60], ['cliff', 60]]) assert.ok(of(k).length > n, `${k}: ${of(k).length}`);
  for (const q of spots) { assert.ok(!C.bare.some(h => Math.hypot(h.x - q.x, h.z - q.z) < h.r), `where nothing grows: ${q.x} ${q.z}`); assert.ok(help.road(q.x, q.z) >= 1.1, `on a way: ${q.x} ${q.z}`); assert.ok(help.free(q.x, q.z, 1), `in a body: ${q.x} ${q.z}`); }
  assert.ok(spots.filter(q => q.d < 10).length > spots.length * .5, 'most of it where you walk');
  let most = 0; for (const a of spots) most = Math.max(most, spots.filter(b => Math.hypot(a.x - b.x, a.z - b.z) < 42).length); // all you can have round you at once
  const each = made.meadow.count / 3 / spots.length; assert.ok(!low || most * each < 16000, `${most} spots of ${each | 0} triangles`); assert.ok(made.meadow.count > 0 && made.pots.count > HUTS.length * 100);
});
