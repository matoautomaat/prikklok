// The sleeping stone turtle in the meadow is walked on in thin slices. The lens passed through them: beside the shell you stood behind it and did not see yourself.
//   node --test tests/sky/sleeper_lens.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/isles.js';
import { oneHill } from '../../web/sky/echo/wonders.js';
import { clear } from '../../web/sky/camera.js';
import { createRace, newRunner } from '../../web/sky/sim.js';

test('the lens never looks at you through the shell of the sleeper', () => {
  const C = makeCourse({ level: 1 }); C.late?.(); createRace({ seed: 1, level: 1, runners: [newRunner('me')], countdown: 0, course: C }); const q = C.wonders.find(w => w.id === 'sleeper'); 
  assert.ok(blind(C, q) > 6, 'without it the lens goes through'); oneHill(C, q); assert.equal(blind(C, q), 0);
});
function blind(C, q) {
  let blind = 0;
  for (let i = 0; i < 36; i++) { const a = i * Math.PI / 18, s = Math.sin(a), c = Math.cos(a), x = q.x + s * 6.6, z = q.z + c * 6.6, y = 1.35; // you beside it, the lens 7.2 m behind you over the shell
    const at = u => [x - s * 7 * u, y + 1.5 * u, z - c * 7 * u], end = at(1), free = clear(C, x, y, z, ...end); // the dome: 2.8 m high, 6 m wide
    let hit = false; for (let u = 0; u < free; u += .02) { const p = at(u), r = Math.hypot(p[0] - q.x, p[2] - q.z), top = r < 6 ? 3.1 * Math.sqrt(1 - (r / 6) ** 2) : 0; if (p[1] < top - .15) hit = true; } if (hit) blind++; }
  return blind;
}
