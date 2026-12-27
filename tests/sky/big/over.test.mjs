// Nobody walks over the hedge and off the world without a jump. A dune or a meadow that ends against the hedge is a ramp over it, and hedge.test.mjs does not see that: the hedge is there, only lower than the ground.
// From 6, 14 and 24 m before the hedge outwards, in three directions, all round. Next to an opening (harbour, beach, sea) the hedge runs down to the ground: there it is open anyway.
import test from 'node:test'; import assert from 'node:assert/strict';
import { moor } from '../../../web/sky/places/wharf.js'; import { rimAt } from '../../../web/sky/places/rim.js'; import { createRace, newRunner } from '../../../web/sky/sim.js';
const { sin, cos, PI, max, hypot } = Math;
for (const land of ['skerry', 'bellwater']) test(`${land}: without a jump you do not get over the hedge and off the world`, async () => {
  const { makeCourse } = await import(`../../../web/sky/places/${land}.js`), C = makeCourse({ level: 1 }); C.late?.(); moor(C); const T = C.turtle, bad = []; let n = 0;
  const wall = deg => { const a = deg * PI / 180; for (let r = 60; r < 330; r += .5) if (rimAt(C, T.x + sin(a) * r, T.z + cos(a) * r) < 0) return r; return 0; };
  for (let i = 0; i < 360; i += 1.5) { const r = wall(i), a = i * PI / 180; if (!r || !wall(i - 3) || !wall(i + 3)) continue;
    for (const back of [6, 14, 24]) for (const turn of [-.6, 0, .6]) { const x = T.x + sin(a) * (r - back), z = T.z + cos(a) * (r - back); let y = -99; for (const q of C.near(x, z)) if (q.kind === 'land' && !q.gone && !q.ridge && !q.wall && q.sd(x, z) < 0) y = max(y, q.top(x, z)); if (y < -3) continue;
      const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false }; Object.assign(p, { x, y: y + .1, z, last: { x, y, z } }); for (let k = 0; k < 20; k++) W.step({ me: I }); if (!p.ground || hypot(p.x - x, p.z - z) > 1) continue; n++; let on = ''; I.x = sin(a + turn); I.z = cos(a + turn);
      for (let k = 0; k < 420; k++) { C.tend?.(p); W.step({ me: I }); if (p.ground?.name === 'rim') on ||= `${p.x.toFixed(0)},${p.z.toFixed(0)}`; if (on && (p.y < -4 || p.dead > 0)) { bad.push(`${i} degrees, from ${x.toFixed(0)},${z.toFixed(0)} over ${on}`); break; } } } }
  assert.ok(n > 400, `${n} tries`); assert.deepEqual(bad, []);
});
