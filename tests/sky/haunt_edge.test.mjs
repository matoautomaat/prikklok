// The haunted house: you glide against the outer wall of the attic and let go of jump: you stand on the roof below it. The floor of the attic reached as far as the wall: a step you could not see, and you kept floating as long as you pushed.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { moor } from '../../web/sky/places/wharf.js'; import { createRace, newRunner } from '../../web/sky/sim.js'; import { makeCourse } from '../../web/sky/places/haunt.js';
test('the haunted house: nobody floats against the wall of the attic', () => {
  const C = makeCourse({ level: 1 }); C.late?.(); moor(C); const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false }; let n = 0;
  for (let z = -22.6; z <= -9; z += 0.8) { Object.assign(p, newRunner('me'), { x: 11, y: 9.06, z, last: { x: 11, y: 9.04, z } }); I.x = 0; I.jump = false; for (let k = 0; k < 12; k++) W.step({ me: I }); if (!p.ground || Math.abs(p.x - 11) > 0.5 || p.y < 9) continue; I.x = -1;
    W.t = 60; let up = 0; for (let k = 0; k < 230; k++) { I.jump = k > 6 && k < 150 && !(k > 22 && k < 26); W.step({ me: I }); if (k > 170 && !p.ground) up++; } if (p.x < 6) continue; n++; assert.ok(up < 20, `z ${z.toFixed(1)}: still in the air at ${[p.x, p.y, p.z].map(v => v.toFixed(2))}`); }
  assert.ok(n > 8, n + ' places');
});
