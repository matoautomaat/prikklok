// The small park of every land (wish 28): level, free, near the ship, and never in the training camp, wherever one of the two is moved to.   node --test tests/sky/parks.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { PARK } from '../../web/sky/kit.js';
import { CAMPS, RADIUS } from '../../web/sky/echo/camp/plan.js';
import { createNav } from '../../web/sky/echo/nav.js';

for (const land of Object.keys(CAMPS)) test(land + ': one park, clear of the camp, and you can walk up to every stool', async () => {
  const C = (await import(`../../web/sky/places/${land}.js`)).makeCourse(); C.late?.(); const l = C.discover.filter(q => q.kind === 'park'); if (land === 'peak' && !l.length) return; /* it comes with the wider mountain (claude/w31-mountain) */ assert.equal(l.length, 1); const P = l[0], s = Math.sin(P.yaw), c = Math.cos(P.yaw), at = (x, z) => [P.x + x * c + z * s, P.z - x * s + z * c], nav = createNav(C), ship = C.arrive || C.harbour?.arrive || C.start;
  for (const [x, z] of [...PARK.trees, ...PARK.lights, ...PARK.benches, ...PARK.tables.map(t => [t.x, t.z])].map(q => at(q[0], q[1]))) assert.ok(Math.hypot(x - CAMPS[land].at[0], z - CAMPS[land].at[1]) > RADIUS + 2, `${x.toFixed(1)}, ${z.toFixed(1)} stands in the camp`);
  assert.ok(Math.hypot(P.x - ship.x, P.z - ship.z) < 50, 'far from the ship');
  for (const t of PARK.tables) for (const q of PARK.stools(t)) { const dx = q.x - t.x, dz = q.z - t.z, d = Math.hypot(dx, dz), [x, z] = at(q.x + dx / d * .75, q.z + dz / d * .75), y = nav.floor(x, z, P.y + 1.2); assert.ok(Math.abs(y - P.y) < .45 && nav.free(x, y, z, .3), `${t.g}: nobody can stand at ${x.toFixed(1)}, ${z.toFixed(1)} (${(y - P.y).toFixed(2)})`); }
});
